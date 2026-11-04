"use client";

import { useState } from "react";
import { Loader2, MousePointerClick } from "lucide-react";
import { Alert } from "@/components/ui";
import { useAction } from "./use-action";
import { updateSessionsSettings } from "@/app/(app)/studio/actions";
import type { SessionsSettings } from "@/lib/settings";

/** Studio → Settings: the switch that offers "Interactive session" in course outlines. */
export function SessionsPanel({ settings }: { settings: SessionsSettings }) {
  const { run, pending, error } = useAction();
  const [enabled, setEnabled] = useState(settings.enabled);

  return (
    <div className="card-brut space-y-3 p-5">
      <label className="flex items-center gap-3 font-semibold">
        <input
          type="checkbox"
          className="size-5 accent-[#1B1F3B]"
          checked={enabled}
          disabled={pending}
          onChange={(e) => {
            const next = e.target.checked;
            setEnabled(next);
            run(() => updateSessionsSettings({ enabled: next }), { onSuccess: () => undefined });
          }}
        />
        <MousePointerClick className="size-5" aria-hidden /> Let instructors add interactive sessions
        {pending && <Loader2 className="size-4 animate-spin" />}
      </label>
      <p className="text-sm text-ink/60">
        Needs the <code className="font-mono">20261104000000_interactive_sessions.sql</code> migration. Build scene animations in Studio → Animations (tick “Start from the interactive-session starter”).
      </p>
      {error && <Alert tone="danger">{error}</Alert>}
    </div>
  );
}
