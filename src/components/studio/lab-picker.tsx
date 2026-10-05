"use client";

import Link from "next/link";
import { useState } from "react";
import { ExternalLink, Loader2 } from "lucide-react";
import { RUNTIME_LABELS, RuntimeIcon } from "@/components/course/item-icon";
import type { RuntimeType } from "@/lib/types";
import { Alert } from "@/components/ui";
import { useAction } from "./use-action";
import { createLab, updateItem } from "@/app/(app)/studio/actions";

interface LabOption {
  id: string;
  title: string;
  slug: string;
  runtime_type: RuntimeType;
}

export function LabPicker({ itemId, currentLabId, labs }: { itemId: string; currentLabId: string | null; labs: LabOption[] }) {
  const { run, pending, error } = useAction();
  const [selected, setSelected] = useState(currentLabId ?? "");
  const current = labs.find((l) => l.id === currentLabId);

  return (
    <div className="space-y-6">
      <div className="card-brut space-y-4 p-5">
        <p className="eyebrow">Attached lab</p>
        {current ? (
          <div className="flex flex-wrap items-center gap-3">
            <RuntimeIcon runtime={current.runtime_type} />
            <span className="font-display text-lg font-bold">{current.title}</span>
            <span className="font-mono text-xs text-ink/60">{current.runtime_type} · {current.slug}</span>
            <Link href={`/studio/labs/${current.id}`} className="btn btn-secondary btn-sm ml-auto">
              Edit lab spec <ExternalLink className="size-3.5" />
            </Link>
          </div>
        ) : (
          <p className="text-sm text-ink/60">No lab attached yet. Pick an existing lab or create a new one.</p>
        )}
        <div className="flex flex-wrap gap-2">
          <select value={selected} onChange={(e) => setSelected(e.target.value)} className="input-brut input-sm max-w-md" aria-label="Choose a lab">
            <option value="">— Choose a lab —</option>
            {labs.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title} ({l.runtime_type})
              </option>
            ))}
          </select>
          <button type="button" className="btn btn-primary btn-sm" disabled={pending || selected === (currentLabId ?? "")} onClick={() => run(() => updateItem(itemId, { lab_id: selected || null }))}>
            {pending && <Loader2 className="size-4 animate-spin" />} {selected ? "Attach" : "Detach"}
          </button>
        </div>
        {error && <Alert tone="danger">{error}</Alert>}
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {(["terminal", "compile", "web"] as const).map((runtime) => (
          <form key={runtime} action={createLab} className="card-brut space-y-3 p-5">
            <input type="hidden" name="runtime" value={runtime} />
            <input type="hidden" name="itemId" value={itemId} />
            <div className="flex items-center gap-2">
              <RuntimeIcon runtime={runtime} />
              <p className="font-display font-bold">New {RUNTIME_LABELS[runtime]} lab</p>
            </div>
            <p className="text-sm text-ink/65">
              {runtime === "terminal"
                ? "Linux, bash and git in the learner's browser, with step checks."
                : runtime === "web"
                  ? "HTML, CSS and JavaScript in an IDE-style editor with a live preview and DOM checks."
                  : "Code in Python, Java, C/C++, Go, SQL… graded on hidden tests via Judge0."}
            </p>
            <input name="title" placeholder="Lab title" className="input-brut input-sm" aria-label="Lab title" />
            <button type="submit" className="btn btn-secondary btn-sm">Create & attach</button>
          </form>
        ))}
      </div>
    </div>
  );
}
