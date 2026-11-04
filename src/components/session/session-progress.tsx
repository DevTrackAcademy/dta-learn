"use client";

import { Check } from "lucide-react";
import type { PublicScene, SceneStates } from "@/lib/sessions/schema";
import { isSceneDone } from "@/lib/sessions/schema";
import { cn } from "@/lib/utils";

/**
 * One segment per scene. A segment fills as the scene reports progress and is
 * solid once the scene is done. Reachable segments are buttons.
 */
export function SessionProgress({
  scenes,
  states,
  fractions,
  index,
  canJump,
  onJump,
}: {
  scenes: PublicScene[];
  states: SceneStates;
  fractions: Record<string, number>;
  index: number;
  canJump: (i: number) => boolean;
  onJump: (i: number) => void;
}) {
  return (
    <ol className="flex items-center gap-1.5" aria-label="Session progress">
      {scenes.map((s, i) => {
        const done = isSceneDone(s, states[s.id]);
        const fill = done ? 100 : Math.round((fractions[s.id] ?? 0) * 100);
        const current = i === index;
        const label = `Scene ${i + 1}${s.title ? `: ${s.title}` : ""}${done ? " (done)" : ""}`;
        return (
          <li key={s.id} className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => onJump(i)}
              disabled={!canJump(i) || current}
              aria-current={current ? "step" : undefined}
              aria-label={label}
              title={label}
              className={cn(
                "group relative block h-3 w-full overflow-hidden rounded-full border-[3px] border-ink bg-white transition-transform disabled:cursor-default",
                current && "h-4 shadow-brut-xs",
                !current && canJump(i) && "hover:-translate-y-0.5",
              )}
            >
              <span
                className={cn("absolute inset-y-0 left-0 transition-[width] duration-500 ease-[var(--ease-brut)]", done ? "bg-mint" : "bg-brand")}
                style={{ width: `${fill}%` }}
              />
              {done && current && <Check className="absolute inset-0 m-auto size-3" aria-hidden />}
            </button>
          </li>
        );
      })}
    </ol>
  );
}
