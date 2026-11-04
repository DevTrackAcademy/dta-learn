import { AppWindow, BookOpenText, CircleHelp, MousePointerClick, SquareTerminal, Code2 } from "lucide-react";
import type { ItemKind, RuntimeType } from "@/lib/types";
import { cn } from "@/lib/utils";

export const KIND_META: Record<ItemKind, { label: string; tone: string }> = {
  article: { label: "Article", tone: "bg-white" },
  lab: { label: "Lab", tone: "bg-sky" },
  quiz: { label: "Quiz", tone: "bg-yellow" },
  session: { label: "Interactive", tone: "bg-mint" },
};

/** One icon per lab runtime, shared by the course outline, sidebar, dashboard and studio. */
export const RUNTIME_ICONS: Record<RuntimeType, typeof Code2> = { terminal: SquareTerminal, compile: Code2, web: AppWindow };
export const RUNTIME_LABELS: Record<RuntimeType, string> = { terminal: "terminal", compile: "coding", web: "web page" };

export function RuntimeIcon({ runtime, className = "size-5" }: { runtime: RuntimeType; className?: string }) {
  const Icon = RUNTIME_ICONS[runtime];
  return <Icon className={className} aria-hidden />;
}

export function ItemIcon({ kind, runtime, className }: { kind: ItemKind; runtime?: RuntimeType | null; className?: string }) {
  const Icon = kind === "article" ? BookOpenText : kind === "quiz" ? CircleHelp : kind === "session" ? MousePointerClick : RUNTIME_ICONS[runtime ?? "terminal"];
  return (
    <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg border-[3px] border-ink", KIND_META[kind].tone, className)}>
      <Icon className="size-4" aria-hidden />
    </span>
  );
}
