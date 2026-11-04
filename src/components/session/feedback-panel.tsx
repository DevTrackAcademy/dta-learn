"use client";

import { useEffect, useRef } from "react";
import { ArrowRight, Lightbulb, RotateCcw, Sparkles, X } from "lucide-react";
import { Markdown } from "@/components/markdown";
import type { Feedback } from "@/lib/sessions/schema";
import { cn } from "@/lib/utils";

export interface ShownFeedback {
  sceneId: string;
  feedback: Feedback;
  correct: boolean;
  explanation?: string | null;
  /** Bumped on every attempt so the same feedback animates in again. */
  seq: number;
}

const TONE = {
  correct: { box: "bg-mint", label: "Nice. Here's why it works", icon: Sparkles },
  incorrect: { box: "bg-[#FFE3E9]", label: "Not quite yet", icon: Lightbulb },
  neutral: { box: "bg-sky/40", label: "Notice this", icon: Lightbulb },
} as const;

/**
 * The author's feedback for what the learner just did, shown right below the
 * stage so it never covers the animation's own controls. It is announced
 * (aria-live) without taking keyboard focus away from the scene. Wrong answers
 * get the explanation, a hint and "Try again", never a red failure screen.
 */
export function FeedbackPanel({
  shown,
  canContinue,
  isLast,
  onContinue,
  onDismiss,
}: {
  shown: ShownFeedback;
  canContinue: boolean;
  isLast: boolean;
  onContinue: () => void;
  onDismiss: () => void;
}) {
  const tone = TONE[shown.feedback.tone];
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [shown.seq]);

  return (
    <div
      key={shown.seq}
      ref={ref}
      role="status"
      aria-live="polite"
      className={cn("animate-pop mt-4 scroll-mb-4 rounded-2xl border-4 border-ink p-4 shadow-brut-sm md:p-5", tone.box)}
    >
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl border-[3px] border-ink bg-white">
          <tone.icon className="size-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1 space-y-2">
          <p className="eyebrow !text-ink">{tone.label}</p>
          {shown.feedback.md.trim() && <Markdown compact>{shown.feedback.md}</Markdown>}
          {shown.explanation && shown.explanation !== shown.feedback.md && <Markdown compact>{shown.explanation}</Markdown>}
          {!shown.correct && shown.feedback.hint && (
            <div className="flex gap-1.5 rounded-xl border-[3px] border-ink bg-white/70 px-3 py-2 text-sm">
              <span className="font-bold">Hint:</span>
              <Markdown compact className="[&_p]:m-0">{shown.feedback.hint}</Markdown>
            </div>
          )}
        </div>
        <button type="button" onClick={onDismiss} className="btn btn-ghost btn-sm -mr-2 -mt-1" aria-label="Close feedback">
          <X className="size-4" />
        </button>
      </div>
      <div className="mt-3 flex flex-wrap justify-end gap-2">
        {shown.correct || shown.feedback.tone === "neutral" ? (
          canContinue ? (
            <button type="button" className="btn btn-primary btn-sm" onClick={onContinue}>
              {isLast ? "Finish" : "Continue"} <ArrowRight className="size-4" />
            </button>
          ) : (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onDismiss}>
              Keep going
            </button>
          )
        ) : (
          <button type="button" className="btn btn-secondary btn-sm" onClick={onDismiss}>
            <RotateCcw className="size-4" /> Try again
          </button>
        )}
      </div>
    </div>
  );
}
