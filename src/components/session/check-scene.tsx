"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { Markdown } from "@/components/markdown";
import type { PublicCheckQuestion } from "@/lib/sessions/schema";
import { cn } from "@/lib/utils";

export interface CheckOutcome {
  correct: boolean;
  correctOptionIds: string[] | null;
  chosen: string[];
}

/**
 * A quick question inside a session. Grading happens elsewhere (the API, or
 * Studio's local preview); this only collects the answer and shows the verdict
 * on the options. A wrong answer clears so the learner can think again.
 */
export function CheckScene({
  question,
  done,
  onSubmit,
}: {
  question: PublicCheckQuestion;
  done: boolean;
  onSubmit: (answer: string[]) => Promise<CheckOutcome | null>;
}) {
  const [answer, setAnswer] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<CheckOutcome | null>(null);
  const locked = done || Boolean(last?.correct);

  const toggle = (id: string) => {
    setLast((l) => (l && !l.correct ? null : l));
    setAnswer((a) => (question.type === "multiple" ? (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]) : [id]));
  };

  async function submit() {
    setBusy(true);
    try {
      const res = await onSubmit(answer);
      if (res) setLast(res);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="card-brut space-y-5 p-5 md:p-7"
      onSubmit={(e) => {
        e.preventDefault();
        if (!locked && answer.some((a) => a.trim())) void submit();
      }}
    >
      <Markdown>{question.prompt}</Markdown>
      {question.code && <Markdown compact>{"```" + (question.code_language ?? "") + "\n" + question.code + "\n```"}</Markdown>}
      {question.type === "multiple" && !locked && <p className="eyebrow">Select all that apply</p>}

      {question.type === "text" ? (
        <input
          className="input-brut font-mono"
          placeholder="Your answer"
          value={answer[0] ?? ""}
          disabled={locked}
          onChange={(e) => {
            setLast(null);
            setAnswer([e.target.value]);
          }}
          aria-label="Your answer"
        />
      ) : (
        <div className="grid gap-2.5" role={question.type === "single" ? "radiogroup" : "group"}>
          {question.options.map((o) => {
            const selected = answer.includes(o.id);
            const right = last?.correctOptionIds?.includes(o.id);
            const wrong = last && !last.correct && last.chosen.includes(o.id);
            return (
              <button
                key={o.id}
                type="button"
                role={question.type === "single" ? "radio" : "checkbox"}
                aria-checked={selected}
                disabled={locked}
                onClick={() => toggle(o.id)}
                className={cn(
                  "flex items-start gap-3 rounded-2xl border-[3px] border-ink bg-white px-4 py-3 text-left text-sm transition-transform",
                  !locked && "hover:-translate-y-0.5",
                  selected && !last && "bg-brand/25 shadow-brut-xs",
                  right && "bg-mint/70",
                  wrong && "bg-[#FFE3E9]",
                )}
              >
                <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center border-[3px] border-ink", question.type === "single" ? "rounded-full" : "rounded-md", selected && "bg-ink")}>
                  {selected && <span className={cn("size-1.5 bg-paper", question.type === "single" ? "rounded-full" : "rounded-sm")} />}
                </span>
                <span className="min-w-0 flex-1">
                  <Markdown compact className="[&_p]:m-0">{o.text}</Markdown>
                </span>
                {right && <CheckCircle2 className="size-5 shrink-0" aria-label="Correct" />}
              </button>
            );
          })}
        </div>
      )}

      {!locked && (
        <div className="flex justify-end">
          <button type="submit" className="btn btn-primary" disabled={busy || !answer.some((a) => a.trim())}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Check
          </button>
        </div>
      )}
    </form>
  );
}
