"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Lightbulb, RefreshCw } from "lucide-react";
import { Markdown } from "@/components/markdown";
import { ArticleBody } from "@/components/blocks/block-renderer";
import { TutorChat } from "@/components/ai/tutor-chat";
import { api } from "@/lib/api-client";
import {
  SCENE_LABELS,
  feedbackFor,
  gradeCheck,
  isSceneDone,
  isSessionComplete,
  sceneReducers,
  summarize,
  type CheckResult,
  type FrameMessage,
  type PublicScene,
  type Scene,
  type SceneStates,
  type SessionSettings,
} from "@/lib/sessions/schema";
import { cn } from "@/lib/utils";
import { CheckScene, type CheckOutcome } from "./check-scene";
import { FeedbackPanel, type ShownFeedback } from "./feedback-panel";
import { SceneStage, type SceneStageHandle } from "./scene-stage";
import { SessionComplete } from "./session-complete";
import { SessionProgress } from "./session-progress";

/**
 * The interactive-session player (course-design.md §8.6).
 *
 * Modes:
 *   learner  enrolled: progress is saved through /api/sessions/<itemId>/…
 *   preview  not enrolled (free preview or staff): nothing is saved; checks are still graded on the server
 *   studio   Studio's live preview: nothing leaves the page; checks are graded locally from `studioScenes`
 *
 * The reducers in lib/sessions/schema.ts run here optimistically and again on
 * the server, so the two agree; /complete re-checks the rule on the server.
 */

export type PlayerMode = "learner" | "preview" | "studio";

export type PlayerEvent =
  | { kind: "attempt"; sceneId: string; outcome: string; correct: boolean; hasFeedback: boolean }
  | { kind: "complete"; sceneId: string; outcome: string | null }
  | { kind: "progress"; sceneId: string; value: number }
  | { kind: "save"; sceneId: string; bytes: number };

interface CompleteResponse {
  courseCompleted: boolean;
  certificateCode: string | null;
}

export function SessionPlayer({
  itemId,
  scenes,
  settings,
  initial,
  completed: initiallyCompleted,
  mode,
  nextHref,
  studioScenes,
  tutor = false,
  onEvent,
}: {
  itemId: string;
  scenes: PublicScene[];
  settings: SessionSettings;
  initial: { currentScene: string | null; states: SceneStates };
  completed: boolean;
  mode: PlayerMode;
  nextHref: string | null;
  studioScenes?: Scene[];
  tutor?: boolean;
  onEvent?: (e: PlayerEvent) => void;
}) {
  const router = useRouter();
  const persist = mode === "learner";
  const [states, setStates] = useState<SceneStates>(initial.states);
  const statesRef = useRef(states);
  statesRef.current = states;

  const firstOpen = useMemo(() => {
    const at = scenes.findIndex((s) => s.id === initial.currentScene);
    if (at >= 0) return at;
    const unfinished = scenes.findIndex((s) => !isSceneDone(s, initial.states[s.id]));
    return unfinished >= 0 ? unfinished : 0;
  }, [scenes, initial]);
  const [index, setIndex] = useState(firstOpen);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [view, setView] = useState<"scenes" | "summary">(() => (initiallyCompleted && isSessionComplete(scenes, settings, initial.states) ? "summary" : "scenes"));
  const [fractions, setFractions] = useState<Record<string, number>>({});
  const [shown, setShown] = useState<ShownFeedback | null>(null);
  const [frameKeys, setFrameKeys] = useState<Record<string, number>>({});
  const [itemCompleted, setItemCompleted] = useState(initiallyCompleted);
  const [finishing, setFinishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncError, setSyncError] = useState(false);
  const stage = useRef<SceneStageHandle>(null);
  const seq = useRef(0);

  const clamped = Math.min(index, Math.max(0, scenes.length - 1));
  const scene = scenes[clamped];
  const sceneState = scene ? states[scene.id] : undefined;
  const sceneDone = scene ? isSceneDone(scene, sceneState) : false;
  const isLast = clamped === scenes.length - 1;
  const canContinue = Boolean(scene) && (sceneDone || !scene.required || settings.allowSkip);

  // ── Saving: one request at a time, in order; state saves are debounced. ──
  const queue = useRef(Promise.resolve());
  const send = useCallback(
    (path: string, body: unknown) => {
      if (!persist) return;
      queue.current = queue.current.then(() =>
        api(`/api/sessions/${itemId}/${path}`, { body })
          .then(() => setSyncError(false))
          .catch(() => setSyncError(true)),
      );
    },
    [persist, itemId],
  );
  const saveTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  useEffect(() => {
    const timers = saveTimers.current;
    return () => Object.values(timers).forEach(clearTimeout);
  }, []);

  const update = useCallback((sceneId: string, fn: (s: SceneStates[string] | undefined) => SceneStates[string]) => {
    setStates((all) => ({ ...all, [sceneId]: fn(all[sceneId]) }));
  }, []);

  // Mark each scene seen when it opens (explain scenes are done once seen).
  const sceneId = scene?.id;
  useEffect(() => {
    if (!sceneId || view !== "scenes") return;
    update(sceneId, (s) => sceneReducers.seen(s));
    send("progress", { op: "seen", scene_id: sceneId });
  }, [sceneId, view, update, send]);

  const show = useCallback((sceneId: string, feedback: ShownFeedback["feedback"], correct: boolean, explanation?: string | null) => {
    seq.current += 1;
    setShown({ sceneId, feedback, correct, explanation, seq: seq.current });
  }, []);

  // ── Messages from the scene's animation ──
  const onFrameMessage = useCallback(
    (m: FrameMessage) => {
      if (!scene || scene.type !== "interactive") return;
      const id = scene.id;
      switch (m.type) {
        case "dta:attempt": {
          const hasFeedback = Boolean(scene.feedback[m.outcome]);
          onEvent?.({ kind: "attempt", sceneId: id, outcome: m.outcome, correct: m.correct, hasFeedback });
          update(id, (s) => {
            const next = sceneReducers.attempt(s, m);
            return m.correct && scene.complete_on === "correct" ? sceneReducers.complete(next) : next;
          });
          send("attempt", { scene_id: id, outcome: m.outcome, correct: m.correct });
          if (scene.feedback_display === "panel") show(id, feedbackFor(scene, m.outcome, m.correct), m.correct);
          return;
        }
        case "dta:complete": {
          onEvent?.({ kind: "complete", sceneId: id, outcome: m.outcome });
          const already = statesRef.current[id]?.status === "completed";
          update(id, (s) => sceneReducers.complete(s));
          setFractions((f) => ({ ...f, [id]: 1 }));
          send("progress", { op: "complete", scene_id: id });
          // Celebrate with the author's words for this outcome, unless an attempt just did.
          if (!already && scene.feedback_display === "panel") {
            const fb = (m.outcome && scene.feedback[m.outcome]) || scene.feedback.correct;
            setShown((cur) => (cur && cur.sceneId === id && cur.correct ? cur : fb ? { sceneId: id, feedback: fb, correct: true, seq: ++seq.current } : cur));
          }
          return;
        }
        case "dta:progress":
          onEvent?.({ kind: "progress", sceneId: id, value: m.value });
          setFractions((f) => ({ ...f, [id]: m.value }));
          return;
        case "dta:save": {
          update(id, (s) => sceneReducers.save(s, m.state));
          onEvent?.({ kind: "save", sceneId: id, bytes: JSON.stringify(m.state ?? null).length });
          clearTimeout(saveTimers.current[id]);
          saveTimers.current[id] = setTimeout(() => send("progress", { op: "save", scene_id: id, state: m.state }), 700);
          return;
        }
      }
    },
    [scene, update, send, show, onEvent],
  );

  // ── Check scenes ──
  const submitCheck = useCallback(
    async (answer: string[]): Promise<CheckOutcome | null> => {
      if (!scene || scene.type !== "check") return null;
      let result: CheckResult;
      try {
        if (mode === "studio") {
          const full = studioScenes?.find((s) => s.id === scene.id);
          if (!full || full.type !== "check") return null;
          result = gradeCheck(full, answer);
        } else {
          result = await api<CheckResult>(`/api/sessions/${itemId}/check`, { body: { scene_id: scene.id, answer } });
        }
      } catch (e) {
        setError((e as Error).message);
        return null;
      }
      setError(null);
      onEvent?.({ kind: "attempt", sceneId: scene.id, outcome: result.outcome, correct: result.correct, hasFeedback: true });
      update(scene.id, (s) => {
        const next = sceneReducers.attempt(s, { outcome: result.outcome, correct: result.correct });
        return result.correct ? sceneReducers.complete(next) : next;
      });
      show(scene.id, result.feedback, result.correct, result.explanation);
      return { correct: result.correct, correctOptionIds: result.correctOptionIds, chosen: answer };
    },
    [scene, mode, studioScenes, itemId, update, show, onEvent],
  );

  // ── Hints ──
  const hintsUsed = sceneState?.hintsUsed ?? 0;
  const revealHint = () => {
    if (!scene || hintsUsed >= scene.hints.length) return;
    update(scene.id, (s) => sceneReducers.hint(s, scene.hints.length));
    send("progress", { op: "hint", scene_id: scene.id });
    stage.current?.hint(hintsUsed, scene.hints[hintsUsed]);
  };

  // ── Navigation ──
  const go = useCallback(
    (to: number) => {
      if (to < 0 || to >= scenes.length) return;
      setDirection(to >= clamped ? 1 : -1);
      setShown(null);
      setIndex(to);
      setView("scenes");
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [scenes.length, clamped],
  );

  const finish = useCallback(async () => {
    setShown(null);
    setView("summary");
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (!persist || !isSessionComplete(scenes, settings, statesRef.current)) return;
    setFinishing(true);
    setError(null);
    try {
      await queue.current; // let pending saves land first
      const res = await api<CompleteResponse>(`/api/sessions/${itemId}/complete`, { body: {} });
      setItemCompleted(true);
      if (res.certificateCode) router.push(`/verify/${res.certificateCode}?new=1`);
      else router.refresh();
    } catch (e) {
      setError(`${(e as Error).message} Your progress is saved; try finishing again in a moment.`);
    } finally {
      setFinishing(false);
    }
  }, [persist, scenes, settings, itemId, router]);

  const next = useCallback(() => {
    if (!canContinue) return;
    if (isLast) void finish();
    else go(clamped + 1);
  }, [canContinue, isLast, finish, go, clamped]);

  const canJump = (i: number) => {
    if (settings.allowSkip || i <= clamped) return true;
    // Forward only across finished (or optional) scenes.
    return scenes.slice(0, i).every((s) => !s.required || isSceneDone(s, states[s.id]));
  };

  useEffect(() => {
    if (view !== "scenes") return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.altKey || e.ctrlKey || e.metaKey || (t && (t.closest("input, textarea, select, [contenteditable=true]") || t.isContentEditable))) return;
      if (e.key === "ArrowRight" && canContinue) {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft" && clamped > 0) {
        e.preventDefault();
        go(clamped - 1);
      } else if (e.key === "Escape") {
        setShown(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, canContinue, next, go, clamped]);

  const replay = () => {
    setStates({});
    setFractions({});
    setFrameKeys((k) => Object.fromEntries(scenes.map((s) => [s.id, (k[s.id] ?? 0) + 1])));
    send("progress", { op: "reset" });
    go(0);
  };

  const startOver = () => {
    if (!scene) return;
    update(scene.id, (s) => sceneReducers.save(s, undefined));
    send("progress", { op: "save", scene_id: scene.id, state: null });
    setFractions((f) => ({ ...f, [scene.id]: 0 }));
    setShown(null);
    setFrameKeys((k) => ({ ...k, [scene.id]: (k[scene.id] ?? 0) + 1 }));
  };

  if (!scenes.length) {
    return <p className="rounded-2xl border-4 border-dashed border-ink/30 p-8 text-center text-ink/60">This session has no scenes yet.</p>;
  }

  const summary = summarize(scenes, states);
  const tutorContext = () => ({ stepId: scene?.id });

  return (
    <div className="space-y-6">
      {view === "summary" ? (
        <SessionComplete
          summary={summary}
          finished={isSessionComplete(scenes, settings, states)}
          celebrate={settings.celebrate}
          saving={finishing}
          error={error}
          nextHref={nextHref}
          onReplay={replay}
          onReview={(id) => go(Math.max(0, scenes.findIndex((s) => s.id === id)))}
          onNext={() => nextHref && router.push(nextHref)}
        />
      ) : (
        <>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink/60">
                Scene {clamped + 1} of {scenes.length} · {SCENE_LABELS[scene.type]}
              </p>
              <span className="flex items-center gap-2">
                {syncError && <span className="font-mono text-[11px] font-bold uppercase text-[#C2183A]">Not saved · retrying on next step</span>}
                {itemCompleted && (
                  <span className="chip bg-mint text-[10px]">
                    <Check className="size-3" /> Completed
                  </span>
                )}
              </span>
            </div>
            <SessionProgress scenes={scenes} states={states} fractions={fractions} index={clamped} canJump={canJump} onJump={go} />
          </div>

          <div key={scene.id} className="animate-scene space-y-4" style={{ ["--scene-from" as string]: `${direction * 24}px` }}>
            <SceneBody
              scene={scene}
              hintsUsed={hintsUsed}
              stageNode={
                scene.type === "interactive" ? (
                  <div className="relative">
                    <SceneStage
                      key={frameKeys[scene.id] ?? 0}
                      handle={stage}
                      scene={scene}
                      savedState={sceneState?.state}
                      hintsUsed={hintsUsed}
                      onMessage={onFrameMessage}
                    />
                    {shown && shown.sceneId === scene.id && (
                      <FeedbackPanel shown={shown} canContinue={canContinue} isLast={isLast} onContinue={next} onDismiss={() => setShown(null)} />
                    )}
                  </div>
                ) : scene.type === "check" ? (
                  <div className="relative">
                    <CheckScene key={frameKeys[scene.id] ?? 0} question={scene.question} done={sceneDone} onSubmit={submitCheck} />
                    {shown && shown.sceneId === scene.id && (
                      <FeedbackPanel shown={shown} canContinue={canContinue} isLast={isLast} onContinue={next} onDismiss={() => setShown(null)} />
                    )}
                  </div>
                ) : (
                  <div className="card-brut p-5 md:p-8">
                    <ArticleBody blocks={scene.blocks} itemId={itemId} />
                  </div>
                )
              }
            />
          </div>

          {error && <p className="rounded-xl border-[3px] border-ink bg-[#FFE3E9] px-4 py-2 text-sm font-semibold">{error}</p>}

          <div className="flex flex-wrap items-center gap-2 border-t-4 border-ink pt-4">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => go(clamped - 1)} disabled={clamped === 0} aria-label="Previous scene">
              <ArrowLeft className="size-4" /> Back
            </button>
            {scene.hints.length > 0 && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={revealHint} disabled={hintsUsed >= scene.hints.length}>
                <Lightbulb className="size-4" /> {hintsUsed >= scene.hints.length ? "No more hints" : `Hint (${scene.hints.length - hintsUsed} left)`}
              </button>
            )}
            {scene.type === "interactive" && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={startOver}>
                <RefreshCw className="size-4" /> Start over
              </button>
            )}
            <span className="ml-auto flex items-center gap-3">
              {!canContinue && <span className="hidden text-sm text-ink/60 sm:inline">{scene.type === "check" ? "Answer to continue" : "Finish the challenge to continue"}</span>}
              <button type="button" className={cn("btn", sceneDone ? "btn-primary" : "btn-secondary")} onClick={next} disabled={!canContinue}>
                {isLast ? "Finish" : "Continue"} <ArrowRight className="size-4" />
              </button>
            </span>
          </div>
        </>
      )}
      {tutor && <TutorChat itemId={itemId} kind="session" getContext={tutorContext} />}
    </div>
  );
}

/** Prompt, revealed hints and the scene itself, in a stacked or split layout. */
function SceneBody({ scene, hintsUsed, stageNode }: { scene: PublicScene; hintsUsed: number; stageNode: React.ReactNode }) {
  const split = scene.type === "interactive" && scene.layout === "split";
  const intro =
    scene.title || scene.prompt_md || hintsUsed > 0 ? (
      <div className="space-y-3">
        {scene.title && <h2 className="text-h3 font-extrabold">{scene.title}</h2>}
        {scene.prompt_md && <Markdown className="text-ink/85">{scene.prompt_md}</Markdown>}
        {hintsUsed > 0 && (
          <ol className="space-y-2" aria-label="Hints">
            {scene.hints.slice(0, hintsUsed).map((h, i) => (
              <li key={i} className="animate-pop flex gap-2 rounded-xl border-[3px] border-ink bg-yellow/50 px-3 py-2 text-sm">
                <Lightbulb className="mt-0.5 size-4 shrink-0" aria-hidden />
                <Markdown compact className="[&_p]:m-0">{h}</Markdown>
              </li>
            ))}
          </ol>
        )}
      </div>
    ) : null;

  if (split) {
    return (
      <div className="grid gap-5 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start">
        <div className="lg:sticky lg:top-[88px]">{intro}</div>
        {stageNode}
      </div>
    );
  }
  return (
    <>
      {intro}
      {stageNode}
    </>
  );
}
