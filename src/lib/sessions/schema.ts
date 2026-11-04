import { z } from "zod";
import { parseBlocks, type Block } from "@/lib/blocks/schema";

/**
 * Interactive sessions (course item kind "session"), see course-design.md §8.6.
 *
 * A session is an ordered list of scenes:
 *   interactive  an animation from the Studio library on a large stage. It reports
 *                what the learner did through the bridge (DTA.session.*), and the
 *                author's feedback for that outcome is shown.
 *   explain      a short piece of article content (the existing block types).
 *   check        one question graded on the server, with feedback per option.
 *
 * Pure and shared: the learner player, the API routes, Studio and the tests all
 * use these schemas and reducers, so client and server agree on the rules.
 */

export const SESSION_LIMITS = { scenes: 40, stateBytes: 16_384, outcomes: 20, hints: 10, feedback: 40 };

/** Outcome keys an animation reports: "correct", "merged-wrong-way", "opt:b". */
export const OUTCOME_KEY = /^[a-z0-9][a-z0-9:_.-]{0,63}$/;
export const SCENE_ID = /^[a-z0-9][a-z0-9_-]{0,39}$/;
const ASPECT = /^\d+(\.\d+)?\s*\/\s*\d+(\.\d+)?$/;

export const feedbackSchema = z.object({
  tone: z.enum(["correct", "incorrect", "neutral"]).default("neutral"),
  md: z.string().max(5000).default(""),
  hint: z.string().max(2000).optional(),
});
export type Feedback = z.infer<typeof feedbackSchema>;

const sceneBase = {
  id: z.string().trim().regex(SCENE_ID, "scene ids use lowercase letters, digits, - and _"),
  title: z.string().trim().max(160).optional(),
  /** One or two lines: what to do. Kept short on purpose; the stage does the teaching. */
  prompt_md: z.string().max(4000).optional(),
  required: z.boolean().default(true),
  /** Groups scenes on the completion screen ("fast-forward", "staging"). */
  concept: z.string().trim().max(60).optional(),
  takeaway_md: z.string().max(2000).optional(),
  hints: z.array(z.string().max(2000)).max(SESSION_LIMITS.hints).default([]),
  feedback: z
    .record(z.string(), feedbackSchema)
    .superRefine((f, ctx) => {
      for (const key of Object.keys(f)) {
        if (!OUTCOME_KEY.test(key)) ctx.addIssue({ code: "custom", message: `"${key}": outcome keys use lowercase letters, digits and - _ . :` });
      }
      if (Object.keys(f).length > SESSION_LIMITS.feedback) ctx.addIssue({ code: "custom", message: `at most ${SESSION_LIMITS.feedback} outcomes` });
    })
    .default({}),
};

export const interactiveSceneSchema = z.object({
  ...sceneBase,
  type: z.literal("interactive"),
  interactive_id: z.string().uuid("pick an animation"),
  props: z.record(z.string(), z.unknown()).default({}),
  /** stage: prompt above a large stage · split: prompt beside the stage on wide screens. */
  layout: z.enum(["stage", "split"]).default("stage"),
  aspect: z.string().regex(ASPECT, 'must look like "16/9"').optional(),
  height: z.number().int().min(160).max(2000).optional(),
  /** panel: the player shows feedback · inline: the animation shows its own. */
  feedback_display: z.enum(["panel", "inline"]).default("panel"),
  /** complete: the animation calls DTA.session.complete() · correct: the first correct attempt completes the scene. */
  complete_on: z.enum(["complete", "correct"]).default("complete"),
});

export const explainSceneSchema = z.object({
  ...sceneBase,
  type: z.literal("explain"),
  blocks: z.array(z.unknown()).default([]),
});

export const checkQuestionSchema = z.object({
  type: z.enum(["single", "multiple", "text"]),
  prompt: z.string().trim().min(1, "the question needs a prompt").max(5000),
  code: z.string().max(5000).optional(),
  code_language: z.string().max(40).optional(),
  options: z
    .array(z.object({ id: z.string().regex(/^[a-z0-9_-]{1,20}$/i, "option ids use letters, digits, - and _"), text: z.string().trim().min(1, "options cannot be empty").max(1000) }))
    .max(10)
    .default([]),
  // ── answer key: never sent to the browser (see toPublicScene) ──
  correct: z.array(z.string()).default([]),
  accepted: z.array(z.string().max(500)).max(20).default([]),
  case_sensitive: z.boolean().default(false),
  explanation: z.string().max(5000).optional(),
});

export const checkSceneSchema = z.object({
  ...sceneBase,
  type: z.literal("check"),
  question: checkQuestionSchema,
});

export const sceneSchema = z.discriminatedUnion("type", [interactiveSceneSchema, explainSceneSchema, checkSceneSchema]);

export type InteractiveScene = z.infer<typeof interactiveSceneSchema>;
export type ExplainScene = Omit<z.infer<typeof explainSceneSchema>, "blocks"> & { blocks: Block[] };
export type CheckScene = z.infer<typeof checkSceneSchema>;
export type Scene = InteractiveScene | ExplainScene | CheckScene;
export type SceneType = Scene["type"];

export const SCENE_LABELS: Record<SceneType, string> = { interactive: "Hands-on", explain: "Explain", check: "Quick check" };

export const sessionSettingsSchema = z.object({
  /** Let learners move past a required scene they haven't finished. */
  allowSkip: z.boolean().default(false),
  completion: z.enum(["required_scenes", "all_scenes"]).default("required_scenes"),
  celebrate: z.boolean().default(true),
});
export type SessionSettings = z.infer<typeof sessionSettingsSchema>;

export function parseSettings(raw: unknown): SessionSettings {
  const parsed = sessionSettingsSchema.safeParse(raw && typeof raw === "object" ? raw : {});
  return parsed.success ? parsed.data : sessionSettingsSchema.parse({});
}

/** Validate a session's scenes. Returns every valid scene plus readable errors. */
export function parseScenes(raw: unknown): { scenes: Scene[]; errors: string[] } {
  const errors: string[] = [];
  if (!Array.isArray(raw)) return { scenes: [], errors: ["scenes must be a list"] };
  if (raw.length > SESSION_LIMITS.scenes) errors.push(`at most ${SESSION_LIMITS.scenes} scenes`);
  const scenes: Scene[] = [];
  const ids = new Set<string>();
  raw.slice(0, SESSION_LIMITS.scenes).forEach((s, i) => {
    const where = `Scene ${i + 1}`;
    const parsed = sceneSchema.safeParse(s);
    if (!parsed.success) {
      errors.push(...parsed.error.issues.map((iss) => `${where}: ${iss.path.join(".") || "scene"} ${iss.message}`));
      return;
    }
    const scene = parsed.data;
    if (ids.has(scene.id)) errors.push(`${where}: the id "${scene.id}" is used twice`);
    ids.add(scene.id);
    if (scene.type === "explain") {
      const blocks = parseBlocks(scene.blocks);
      errors.push(...blocks.errors.map((e) => `${where}: ${e}`));
      // Private downloads are authorised against article blocks only; keep them in articles.
      if (blocks.blocks.some((b) => b.type === "file")) errors.push(`${where}: file downloads aren't supported in sessions; put them in an article`);
      scenes.push({ ...scene, blocks: blocks.blocks });
      return;
    }
    if (scene.type === "check") {
      const q = scene.question;
      const optionIds = new Set(q.options.map((o) => o.id));
      if (q.type !== "text") {
        if (q.options.length < 2) errors.push(`${where}: add at least two options`);
        if (optionIds.size !== q.options.length) errors.push(`${where}: option ids must be unique`);
        const correct = q.correct.filter((c) => optionIds.has(c));
        if (q.type === "single" && correct.length !== 1) errors.push(`${where}: pick exactly one correct option`);
        if (q.type === "multiple" && correct.length < 1) errors.push(`${where}: pick at least one correct option`);
      } else if (!q.accepted.some((a) => a.trim())) {
        errors.push(`${where}: add at least one accepted answer`);
      }
    }
    scenes.push(scene);
  });
  return { scenes, errors };
}

// ── What the browser gets ────────────────────────────────────────────────────

export type PublicCheckQuestion = Omit<CheckScene["question"], "correct" | "accepted" | "case_sensitive" | "explanation">;
export type PublicScene = InteractiveScene | ExplainScene | (Omit<CheckScene, "question" | "feedback"> & { question: PublicCheckQuestion; feedback: Record<string, never> });

/** Strip answer keys (and per-option feedback, which would reveal them) from check scenes. */
export function toPublicScene(scene: Scene): PublicScene {
  if (scene.type !== "check") return scene;
  const { correct: _c, accepted: _a, case_sensitive: _cs, explanation: _e, ...question } = scene.question;
  return { ...scene, question, feedback: {} };
}

// ── Grading `check` scenes (server, and Studio's local preview) ────────────────

export interface CheckResult {
  correct: boolean;
  outcome: string;
  feedback: Feedback;
  explanation: string | null;
  /** Only revealed once the learner gets it right, so a wrong answer invites another try. */
  correctOptionIds: string[] | null;
}

const norm = (s: string, caseSensitive: boolean) => {
  const t = s.trim().replace(/\s+/g, " ");
  return caseSensitive ? t : t.toLowerCase();
};

export function gradeCheck(scene: CheckScene, answer: string[]): CheckResult {
  const q = scene.question;
  const chosen = [...new Set(answer.map(String))];
  let correct: boolean;
  let outcome: string;
  if (q.type === "text") {
    const given = norm(chosen[0] ?? "", q.case_sensitive);
    correct = given !== "" && q.accepted.some((a) => norm(a, q.case_sensitive) === given);
    outcome = correct ? "correct" : "incorrect";
  } else {
    const key = new Set(q.correct);
    correct = chosen.length === key.size && chosen.every((c) => key.has(c));
    const wrongPick = chosen.find((c) => !key.has(c));
    outcome = correct ? (chosen.length === 1 ? `opt:${chosen[0]}` : "correct") : wrongPick ? `opt:${wrongPick}` : "incorrect";
  }
  return {
    correct,
    outcome,
    feedback: feedbackFor(scene, outcome, correct),
    explanation: correct ? q.explanation ?? null : null,
    correctOptionIds: correct && q.type !== "text" ? q.correct : null,
  };
}

const DEFAULT_FEEDBACK: Record<"correct" | "incorrect", Feedback> = {
  correct: { tone: "correct", md: "That's it." },
  incorrect: { tone: "incorrect", md: "Not quite yet. Look at what happened and give it another go." },
};

/** The author's feedback for an outcome, falling back to their generic correct/incorrect text. */
export function feedbackFor(scene: Pick<Scene, "feedback">, outcome: string, correct: boolean): Feedback {
  return scene.feedback[outcome] ?? scene.feedback[correct ? "correct" : "incorrect"] ?? DEFAULT_FEEDBACK[correct ? "correct" : "incorrect"];
}

export function normalizeOutcome(outcome: unknown, correct: boolean): string {
  const o = typeof outcome === "string" ? outcome.trim().toLowerCase().slice(0, 64) : "";
  return OUTCOME_KEY.test(o) ? o : correct ? "correct" : "incorrect";
}

// ── Per-learner scene state (session_progress.scene_states) ─────────────────────

export const sceneStateSchema = z.object({
  status: z.enum(["seen", "completed"]).default("seen"),
  attempts: z.number().int().min(0).default(0),
  wrong: z.number().int().min(0).default(0),
  hintsUsed: z.number().int().min(0).default(0),
  outcomes: z.array(z.string()).default([]),
  /** true when the first attempt was correct (null until the first attempt). */
  firstTry: z.boolean().nullable().default(null),
  /** Whatever the animation saved with DTA.session.save() (≤ 16 KB). */
  state: z.unknown().optional(),
  completedAt: z.string().nullable().default(null),
});
export type SceneState = z.infer<typeof sceneStateSchema>;
export type SceneStates = Record<string, SceneState>;

export const emptySceneState = (): SceneState => sceneStateSchema.parse({});

export function parseSceneStates(raw: unknown): SceneStates {
  const out: SceneStates = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [id, value] of Object.entries(raw)) {
    const parsed = sceneStateSchema.safeParse(value);
    if (parsed.success) out[id] = parsed.data;
  }
  return out;
}

export function jsonBytes(value: unknown): number {
  try {
    return new TextEncoder().encode(JSON.stringify(value ?? null)).length;
  } catch {
    return Infinity;
  }
}

/** Reducers: the player applies them optimistically, the API applies them for real. */
export const sceneReducers = {
  seen(s: SceneState | undefined): SceneState {
    return s ?? emptySceneState();
  },
  attempt(s: SceneState | undefined, a: { outcome: string; correct: boolean }): SceneState {
    const cur = s ?? emptySceneState();
    return {
      ...cur,
      attempts: cur.attempts + 1,
      wrong: cur.wrong + (a.correct ? 0 : 1),
      firstTry: cur.firstTry ?? (cur.status === "completed" ? null : a.correct),
      outcomes: [...cur.outcomes, a.outcome].slice(-SESSION_LIMITS.outcomes),
    };
  },
  hint(s: SceneState | undefined, max: number): SceneState {
    const cur = s ?? emptySceneState();
    return { ...cur, hintsUsed: Math.min(max, cur.hintsUsed + 1) };
  },
  save(s: SceneState | undefined, state: unknown): SceneState {
    return { ...(s ?? emptySceneState()), state };
  },
  complete(s: SceneState | undefined, now = new Date().toISOString()): SceneState {
    const cur = s ?? emptySceneState();
    if (cur.status === "completed") return cur;
    return { ...cur, status: "completed", completedAt: now, firstTry: cur.firstTry ?? (cur.wrong === 0) };
  },
};

/** Explain scenes count as done once seen. */
export function isSceneDone(scene: Pick<Scene, "type">, s: SceneState | undefined): boolean {
  if (!s) return false;
  return scene.type === "explain" || s.status === "completed";
}

/** Which scenes must be finished for the session to count as complete. */
export function scenesToFinish(scenes: Pick<Scene, "type" | "required" | "id">[], settings: SessionSettings) {
  return scenes.filter((s) => settings.completion === "all_scenes" || s.required);
}

export function isSessionComplete(scenes: Pick<Scene, "type" | "required" | "id">[], settings: SessionSettings, states: SceneStates): boolean {
  if (!scenes.length) return false;
  return scenesToFinish(scenes, settings).every((s) => isSceneDone(s, states[s.id]));
}

/** % of hands-on and check scenes solved on the first try without hints. Informational only. */
export function sessionScore(scenes: Pick<Scene, "type" | "id">[], states: SceneStates): number | null {
  const graded = scenes.filter((s) => s.type !== "explain");
  if (!graded.length) return null;
  const clean = graded.filter((s) => {
    const st = states[s.id];
    return st?.status === "completed" && st.wrong === 0 && st.hintsUsed === 0;
  }).length;
  return Math.round((clean / graded.length) * 100);
}

export type Mastery = "solid" | "growing" | "revisit";

export interface SessionSummary {
  finished: number;
  total: number;
  firstTry: number;
  graded: number;
  hintsUsed: number;
  concepts: { concept: string; mastery: Mastery; scenes: string[] }[];
  takeaways: { sceneId: string; title: string | null; md: string }[];
  unfinished: { sceneId: string; title: string | null }[];
}

export function sceneMastery(scene: Pick<Scene, "type">, s: SceneState | undefined): Mastery {
  if (!isSceneDone(scene, s)) return "revisit";
  if (scene.type === "explain") return "solid";
  if (s!.wrong === 0 && s!.hintsUsed === 0) return "solid";
  if (s!.wrong >= 3 || s!.hintsUsed >= 2) return "revisit";
  return "growing";
}

const RANK: Record<Mastery, number> = { solid: 0, growing: 1, revisit: 2 };

/** What the completion screen shows: learning progress, not marks. */
export function summarize(scenes: Pick<Scene, "type" | "id" | "title" | "concept" | "takeaway_md">[], states: SceneStates): SessionSummary {
  const graded = scenes.filter((s) => s.type !== "explain");
  const byConcept = new Map<string, { mastery: Mastery; scenes: string[] }>();
  for (const s of scenes) {
    if (!s.concept) continue;
    const m = sceneMastery(s, states[s.id]);
    const cur = byConcept.get(s.concept) ?? { mastery: "solid" as Mastery, scenes: [] };
    cur.scenes.push(s.id);
    if (RANK[m] > RANK[cur.mastery]) cur.mastery = m;
    byConcept.set(s.concept, cur);
  }
  return {
    finished: scenes.filter((s) => isSceneDone(s, states[s.id])).length,
    total: scenes.length,
    graded: graded.length,
    firstTry: graded.filter((s) => states[s.id]?.status === "completed" && states[s.id]?.wrong === 0).length,
    hintsUsed: scenes.reduce((n, s) => n + (states[s.id]?.hintsUsed ?? 0), 0),
    concepts: [...byConcept.entries()].map(([concept, v]) => ({ concept, ...v })),
    takeaways: scenes.filter((s) => s.takeaway_md?.trim()).map((s) => ({ sceneId: s.id, title: s.title ?? null, md: s.takeaway_md! })),
    unfinished: scenes.filter((s) => !isSceneDone(s, states[s.id])).map((s) => ({ sceneId: s.id, title: s.title ?? null })),
  };
}

// ── Bridge messages from a scene's iframe (see lib/interactives/document.ts) ─────

export type FrameMessage =
  | { type: "dta:save"; state: unknown }
  | { type: "dta:attempt"; outcome: string; correct: boolean; detail?: unknown }
  | { type: "dta:progress"; value: number }
  | { type: "dta:complete"; outcome: string | null; score: number | null };

const frameMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("dta:save"), state: z.unknown() }),
  z.object({ type: z.literal("dta:attempt"), outcome: z.unknown().optional(), correct: z.boolean().default(false), detail: z.unknown().optional() }),
  z.object({ type: z.literal("dta:progress"), value: z.number() }),
  z.object({ type: z.literal("dta:complete"), outcome: z.unknown().optional(), score: z.number().nullable().optional() }),
]);

/** Validate and normalise a postMessage payload. Returns null for anything else (resize, ready, junk). */
export function parseFrameMessage(data: unknown): FrameMessage | null {
  const parsed = frameMessageSchema.safeParse(data);
  if (!parsed.success) return null;
  const m = parsed.data;
  switch (m.type) {
    case "dta:save":
      return jsonBytes(m.state) <= SESSION_LIMITS.stateBytes ? { type: m.type, state: m.state } : null;
    case "dta:attempt":
      return { type: m.type, outcome: normalizeOutcome(m.outcome, m.correct), correct: m.correct, detail: jsonBytes(m.detail) <= 2048 ? m.detail : undefined };
    case "dta:progress":
      return Number.isFinite(m.value) ? { type: m.type, value: Math.min(1, Math.max(0, m.value)) } : null;
    case "dta:complete":
      return {
        type: m.type,
        outcome: typeof m.outcome === "string" && m.outcome.trim() ? normalizeOutcome(m.outcome, true) : null,
        score: typeof m.score === "number" && Number.isFinite(m.score) ? Math.min(100, Math.max(0, m.score)) : null,
      };
  }
}

/** A new scene with sensible defaults (Studio's "Add scene"). */
export function emptyScene(type: SceneType, id: string): Scene {
  const base = { id, required: true, hints: [], feedback: {} };
  switch (type) {
    case "interactive":
      return { ...base, type, interactive_id: "", props: {}, layout: "stage", feedback_display: "panel", complete_on: "complete", prompt_md: "" } as InteractiveScene;
    case "explain":
      return { ...base, type, required: false, blocks: [{ id: "b1", type: "markdown", v: 1, data: { md: "" } }] };
    case "check":
      return {
        ...base,
        type,
        question: {
          type: "single",
          prompt: "",
          options: [
            { id: "a", text: "" },
            { id: "b", text: "" },
          ],
          correct: [],
          accepted: [],
          case_sensitive: false,
        },
      };
  }
}
