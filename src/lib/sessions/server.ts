import "server-only";
import { createAdminClient } from "@/lib/supabase/server";
import { parseSceneStates, parseScenes, parseSettings, type Scene, type SceneState, type SceneStates, type SessionSettings } from "@/lib/sessions/schema";
import type { Item, SessionProgress } from "@/lib/types";

/** Server helpers for interactive sessions (tables `sessions` and `session_progress`). */

export interface LoadedSession {
  scenes: Scene[];
  settings: SessionSettings;
  /** Problems found in stored scenes (shown to staff; invalid scenes are skipped). */
  errors: string[];
}

export async function loadSession(itemId: string): Promise<LoadedSession | null> {
  const { data, error } = await createAdminClient().from("sessions").select("scenes, settings").eq("item_id", itemId).maybeSingle<{ scenes: unknown; settings: unknown }>();
  if (error || !data) return null;
  const { scenes, errors } = parseScenes(data.scenes);
  return { scenes, settings: parseSettings(data.settings), errors };
}

export interface LoadedProgress {
  currentScene: string | null;
  states: SceneStates;
  completedAt: string | null;
}

export async function loadSessionProgress(userId: string, itemId: string): Promise<LoadedProgress> {
  const { data } = await createAdminClient()
    .from("session_progress")
    .select("current_scene, scene_states, completed_at")
    .eq("user_id", userId)
    .eq("item_id", itemId)
    .maybeSingle<Pick<SessionProgress, "current_scene" | "scene_states" | "completed_at">>();
  return { currentScene: data?.current_scene ?? null, states: parseSceneStates(data?.scene_states), completedAt: data?.completed_at ?? null };
}

/**
 * Read-modify-write one learner's session state. The player sends its updates
 * one at a time, so a plain upsert is enough here.
 */
export async function updateSessionProgress(
  userId: string,
  item: Pick<Item, "id" | "course_id">,
  change: (p: LoadedProgress) => { currentScene?: string | null; states?: SceneStates; completedAt?: string | null },
): Promise<LoadedProgress> {
  const current = await loadSessionProgress(userId, item.id);
  const patch = change(current);
  const next: LoadedProgress = {
    currentScene: patch.currentScene !== undefined ? patch.currentScene : current.currentScene,
    states: patch.states ?? current.states,
    completedAt: patch.completedAt !== undefined ? patch.completedAt : current.completedAt,
  };
  const { error } = await createAdminClient()
    .from("session_progress")
    .upsert(
      {
        user_id: userId,
        item_id: item.id,
        course_id: item.course_id,
        current_scene: next.currentScene,
        scene_states: next.states,
        completed_at: next.completedAt,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,item_id" },
    );
  if (error) throw new Error(error.message);
  return next;
}

export function withScene(states: SceneStates, sceneId: string, next: SceneState): SceneStates {
  return { ...states, [sceneId]: next };
}

/** Per-scene numbers for Studio's insights panel. */
export interface SceneInsight {
  sceneId: string;
  reached: number;
  completed: number;
  avgAttempts: number | null;
  firstTryRate: number | null;
  hintRate: number | null;
  topWrong: { outcome: string; count: number }[];
}

export async function sessionInsights(itemId: string, scenes: Scene[]): Promise<{ learners: number; finished: number; scenes: SceneInsight[] } | null> {
  const { data, error } = await createAdminClient().from("session_progress").select("scene_states, completed_at").eq("item_id", itemId).limit(5000);
  if (error) return null;
  const rows = (data ?? []) as { scene_states: unknown; completed_at: string | null }[];
  const all = rows.map((r) => parseSceneStates(r.scene_states));
  return {
    learners: rows.length,
    finished: rows.filter((r) => r.completed_at).length,
    scenes: scenes.map((s) => {
      const states = all.map((a) => a[s.id]).filter((x): x is SceneState => Boolean(x));
      const done = states.filter((x) => x.status === "completed");
      const wrong = new Map<string, number>();
      for (const st of states) {
        // Outcomes are a short log; count only the wrong ones a learner hit (once per learner).
        for (const o of new Set(st.outcomes.filter((o) => o !== "correct"))) wrong.set(o, (wrong.get(o) ?? 0) + 1);
      }
      const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : null);
      return {
        sceneId: s.id,
        reached: states.length,
        completed: done.length,
        avgAttempts: done.length ? Math.round((done.reduce((n, x) => n + x.attempts, 0) / done.length) * 10) / 10 : null,
        firstTryRate: pct(done.filter((x) => x.wrong === 0).length, done.length),
        hintRate: pct(states.filter((x) => x.hintsUsed > 0).length, states.length),
        topWrong: [...wrong.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([outcome, count]) => ({ outcome, count })),
      };
    }),
  };
}
