import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { InteractiveEditor } from "@/components/studio/interactive-editor";
import { requireStaff } from "@/lib/auth";
import { StudioError, articlesUsingInteractive, assertInteractiveEditor, sessionsUsingInteractive } from "@/lib/studio";
import { createAdminClient } from "@/lib/supabase/server";
import type { InteractiveVersion } from "@/lib/types";

export const metadata: Metadata = { title: "Studio · Animation" };

export default async function InteractiveEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireStaff();
  const { id } = await params;
  let interactive;
  try {
    interactive = await assertInteractiveEditor(viewer, id);
  } catch (e) {
    if (e instanceof StudioError) notFound();
    throw e;
  }
  const admin = createAdminClient();
  const [{ data: versions }, usedByArticles, usedBySessions] = await Promise.all([
    admin.from("interactive_versions").select("*").eq("interactive_id", id).order("version", { ascending: false }),
    articlesUsingInteractive(id),
    sessionsUsingInteractive(id),
  ]);
  const usedBy = [...usedByArticles, ...usedBySessions];
  const courseIds = [...new Set(usedBy.map((u) => u.courseId))];
  const { data: courses } = courseIds.length ? await admin.from("courses").select("id, slug").in("id", courseIds) : { data: [] };
  const slugBy = new Map(((courses ?? []) as { id: string; slug: string }[]).map((c) => [c.id, c.slug]));

  return (
    <div className="space-y-6 p-4 md:p-8">
      <div className="space-y-3">
        <Link href="/studio/interactives" className="eyebrow hover:underline">← Animations</Link>
        <PageHeader
          title={interactive.title}
          description={`${interactive.kind === "code" ? "Written in Studio" : "Uploaded build"} · slug ${interactive.slug} · id ${interactive.id}`}
        />
      </div>
      <InteractiveEditor
        interactive={interactive}
        versions={(versions ?? []) as InteractiveVersion[]}
        usedBy={usedBy.map((u) => ({ itemId: u.itemId, title: u.title, courseSlug: slugBy.get(u.courseId) ?? "" }))}
      />
    </div>
  );
}
