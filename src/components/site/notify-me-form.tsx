"use client";

import { useState } from "react";
import { Bell, Check, Loader2 } from "lucide-react";
import { api } from "@/lib/api-client";

/** Email capture for one upcoming course (POST /api/waitlist). */
export function NotifyMeForm({ topic, title, defaultEmail }: { topic: string; title: string; defaultEmail?: string }) {
  const [email, setEmail] = useState(defaultEmail ?? "");
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  if (state === "done") {
    return (
      <p className="flex items-center gap-2 text-sm font-semibold" role="status">
        <Check className="size-4" /> We&apos;ll email you when {title} launches.
      </p>
    );
  }

  return (
    <form
      className="space-y-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("busy");
        setError(null);
        try {
          await api("/api/waitlist", { body: { topic, email, website } });
          setState("done");
        } catch (err) {
          setError((err as Error).message);
          setState("idle");
        }
      }}
    >
      <div className="flex gap-2">
        <label htmlFor={`notify-${topic}`} className="sr-only">Email for {title}</label>
        <input
          id={`notify-${topic}`}
          type="email"
          required
          maxLength={254}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
          className="input-brut min-w-0 flex-1 !py-2 text-sm"
        />
        <button type="submit" className="btn btn-dark btn-sm shrink-0" disabled={state === "busy"}>
          {state === "busy" ? <Loader2 className="size-4 animate-spin" /> : <Bell className="size-4" />} Notify me
        </button>
      </div>
      {/* Honeypot, hidden from people and screen readers. */}
      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" value={website} onChange={(e) => setWebsite(e.target.value)} name="website" />
      {error && <p className="text-xs font-semibold text-coral">{error}</p>}
    </form>
  );
}
