import type { Metadata } from "next";
import Link from "next/link";
import { Code2, FolderUp, Plus, Sparkles } from "lucide-react";
import { Chip, EmptyState, PageHeader } from "@/components/ui";
import { requireStaff } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { relativeTime } from "@/lib/utils";
import type { Interactive } from "@/lib/types";
import { createInteractive } from "../actions";

export const metadata: Metadata = { title: "Studio · Animations" };

export default async function StudioInteractives() {
  await requireStaff();
  const admin = createAdminClient();
  const { data } = await admin.from("interactives").select("*").order("updated_at", { ascending: false });
  const interactives = (data ?? []) as Interactive[];
  const ids = interactives.map((i) => i.current_version_id).filter((id): id is string => Boolean(id));
  const { data: versions } = ids.length ? await admin.from("interactive_versions").select("id, version").in("id", ids) : { data: [] };
  const versionOf = new Map(((versions ?? []) as { id: string; version: number }[]).map((v) => [v.id, v.version]));

  return (
    <div className="space-y-8 p-4 md:p-8">
      <PageHeader
        eyebrow="Studio"
        title="Interactive animations"
        description="A library of custom animations that articles embed with an Interactive animation block. Write one in Studio with HTML, CSS, JavaScript, npm packages and Tailwind, or upload a folder built with any tool. Each runs in a sandboxed frame and every save is a new version."
      />
      <div className="grid gap-4 md:grid-cols-2">
        {(
          [
            { kind: "code", label: "Write in Studio", hint: "HTML, CSS and JS with live preview. npm packages load from a CDN.", icon: Code2 },
            { kind: "bundle", label: "Upload a build", hint: "A built folder (Vite, Svelte, Three.js, p5.js…) with its own packages.", icon: FolderUp },
          ] as const
        ).map((k) => (
          <form key={k.kind} action={createInteractive} className="card-brut flex flex-col gap-3 p-5 sm:flex-row sm:items-end">
            <input type="hidden" name="kind" value={k.kind} />
            <div className="flex-1 space-y-1">
              <label className="label-brut flex items-center gap-1.5" htmlFor={`new-${k.kind}`}>
                <k.icon className="size-4" /> {k.label}
              </label>
              <input id={`new-${k.kind}`} name="title" placeholder="Title" className="input-brut input-sm" />
              <p className="text-xs text-ink/60">{k.hint}</p>
              {k.kind === "code" && (
                <label className="flex items-center gap-2 pt-1 text-xs font-semibold">
                  <input type="checkbox" name="starter" value="session" className="accent-[#1B1F3B]" /> Start from the interactive-session starter
                </label>
              )}
            </div>
            <button type="submit" className="btn btn-primary btn-sm"><Plus className="size-4" /> Create</button>
          </form>
        ))}
      </div>

      {interactives.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {interactives.map((i) => {
            const version = i.current_version_id ? versionOf.get(i.current_version_id) : undefined;
            return (
              <Link key={i.id} href={`/studio/interactives/${i.id}`} className="card-brut card-hover space-y-3 p-5">
                <div className="flex items-center gap-2">
                  <Sparkles className="size-5 shrink-0" />
                  <span className="min-w-0 flex-1 truncate font-display text-lg font-bold">{i.title}</span>
                </div>
                {i.description && <p className="line-clamp-2 text-sm text-ink/70">{i.description}</p>}
                <div className="flex flex-wrap gap-1.5">
                  <Chip tone={i.kind === "code" ? "mint" : "sky"}>{i.kind === "code" ? "studio code" : "uploaded"}</Chip>
                  <Chip tone={version ? "sunk" : "coral"}>{version ? `v${version}` : "not published"}</Chip>
                </div>
                <p className="font-mono text-[11px] text-ink/60">{i.slug} · updated {relativeTime(i.updated_at)}</p>
              </Link>
            );
          })}
        </div>
      ) : (
        <EmptyState title="No animations yet" description="Create one above, then add it to an article with an Interactive animation block." />
      )}
    </div>
  );
}
