"use client";

import { useEffect, useRef } from "react";
import { ArrowRight, Award, CircleDashed, Lightbulb, RotateCcw, Sparkles, Sprout, Trophy } from "lucide-react";
import { Markdown } from "@/components/markdown";
import type { Mastery, SessionSummary } from "@/lib/sessions/schema";
import { cn } from "@/lib/utils";

const MASTERY: Record<Mastery, { label: string; tone: string; icon: typeof Sparkles }> = {
  solid: { label: "Understood", tone: "bg-mint", icon: Sparkles },
  growing: { label: "Getting there", tone: "bg-yellow", icon: Sprout },
  revisit: { label: "Worth revisiting", tone: "bg-sky/50", icon: CircleDashed },
};

/**
 * The end of a session: what the learner discovered and where to look again.
 * It celebrates learning, not marks: no percentage, just what went well.
 */
export function SessionComplete({
  summary,
  finished,
  celebrate,
  saving,
  error,
  nextHref,
  onReplay,
  onReview,
  onNext,
}: {
  summary: SessionSummary;
  finished: boolean;
  celebrate: boolean;
  saving: boolean;
  error: string | null;
  nextHref: string | null;
  onReplay: () => void;
  onReview: (sceneId: string) => void;
  onNext: () => void;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus({ preventScroll: true }), []);

  const headline = !finished
    ? "Almost there"
    : summary.graded && summary.firstTry === summary.graded
      ? "Flawless run"
      : "Session complete";
  const sub = !finished
    ? `You've finished ${summary.finished} of ${summary.total} scenes. Finish the rest to complete this session.`
    : summary.graded
      ? `You solved ${summary.firstTry} of ${summary.graded} challenges on your first try${summary.hintsUsed ? `, with ${summary.hintsUsed} hint${summary.hintsUsed === 1 ? "" : "s"} along the way` : " without a single hint"}.`
      : "You worked through every scene.";

  return (
    <section className="space-y-8" aria-labelledby="session-done-title">
      <div className="relative overflow-hidden rounded-3xl border-4 border-ink bg-yellow p-6 shadow-brut md:p-10">
        {finished && celebrate && <Confetti />}
        <div className="relative flex flex-col gap-5 md:flex-row md:items-center">
          <span className="animate-pop grid size-16 shrink-0 place-items-center rounded-2xl border-4 border-ink bg-white shadow-brut-sm">
            {finished ? <Trophy className="size-8" aria-hidden /> : <Award className="size-8" aria-hidden />}
          </span>
          <div className="min-w-0 flex-1 space-y-2">
            <p className="eyebrow !text-ink">Interactive session</p>
            <h2 id="session-done-title" ref={headingRef} tabIndex={-1} className="text-h3 font-extrabold focus:outline-none">
              {headline}
            </h2>
            <p className="text-ink/80">{sub}</p>
          </div>
        </div>
      </div>

      {summary.concepts.length > 0 && (
        <div className="space-y-3">
          <p className="eyebrow">What you explored</p>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {summary.concepts.map((c) => {
              const m = MASTERY[c.mastery];
              return (
                <li key={c.concept} className="card-brut flex items-center gap-3 p-4">
                  <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl border-[3px] border-ink", m.tone)}>
                    <m.icon className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display font-bold">{c.concept}</span>
                    <span className="text-sm text-ink/70">{m.label}</span>
                  </span>
                  {c.mastery !== "solid" && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => onReview(c.scenes[0])}>
                      Review
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {summary.takeaways.length > 0 && (
        <div className="space-y-3">
          <p className="eyebrow">Takeaways</p>
          <ol className="space-y-3">
            {summary.takeaways.map((t, i) => (
              <li key={t.sceneId} className="flex gap-3 rounded-2xl border-[3px] border-ink bg-white p-4">
                <span className="grid size-7 shrink-0 place-items-center rounded-lg border-[3px] border-ink bg-mint font-mono text-xs font-bold">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  {t.title && <p className="font-display text-sm font-bold">{t.title}</p>}
                  <Markdown compact>{t.md}</Markdown>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      {summary.unfinished.length > 0 && (
        <div className="space-y-3">
          <p className="eyebrow flex items-center gap-1.5">
            <Lightbulb className="size-3.5" /> Still to explore
          </p>
          <div className="flex flex-wrap gap-2">
            {summary.unfinished.map((u) => (
              <button key={u.sceneId} type="button" className="btn btn-secondary btn-sm" onClick={() => onReview(u.sceneId)}>
                {u.title ?? "Untitled scene"}
              </button>
            ))}
          </div>
        </div>
      )}

      {error && <p className="rounded-xl border-[3px] border-ink bg-[#FFE3E9] px-4 py-2 text-sm font-semibold">{error}</p>}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" className="btn btn-ghost" onClick={onReplay}>
          <RotateCcw className="size-4" /> Replay session
        </button>
        {finished && nextHref && (
          <button type="button" className="btn btn-primary" onClick={onNext} disabled={saving}>
            Next lesson <ArrowRight className="size-4" />
          </button>
        )}
      </div>
    </section>
  );
}

/** A short CSS confetti burst (hidden for reduced motion by the global rule). */
function Confetti() {
  const colors = ["#FF6B35", "#4EA8FF", "#6EE7B7", "#FF5C7A", "#FFFFFF"];
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 motion-reduce:hidden">
      {Array.from({ length: 28 }, (_, i) => {
        const left = (i * 37) % 100;
        const delay = (i % 7) * 60;
        const rot = ((i * 53) % 360) - 180;
        return (
          <span
            key={i}
            className="session-confetti absolute top-[-12px] block h-3 w-2 rounded-sm border-2 border-ink"
            style={{ left: `${left}%`, background: colors[i % colors.length], animationDelay: `${delay}ms`, ["--rot" as string]: `${rot}deg` }}
          />
        );
      })}
    </div>
  );
}
