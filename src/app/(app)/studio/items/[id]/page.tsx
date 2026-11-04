import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { Alert, Chip, Eyebrow, PageHeader } from "@/components/ui";
import { KIND_META } from "@/components/course/item-icon";
import { ItemSettings } from "@/components/studio/item-settings";
import { ArticleEditor } from "@/components/studio/article-editor";
import { QuizEditor, type EditableQuiz } from "@/components/studio/quiz-editor";
import { LabPicker } from "@/components/studio/lab-picker";
import { SessionEditor } from "@/components/studio/session-editor";
import { SessionInsights } from "@/components/studio/session-insights";
import { loadSession, sessionInsights } from "@/lib/sessions/server";
import { parseSettings } from "@/lib/sessions/schema";
import { requireStaff } from "@/lib/auth";
import { StudioError, assertCourseEditor } from "@/lib/studio";
import { createAdminClient } from "@/lib/supabase/server";
import { parseBlocks } from "@/lib/blocks/schema";
import type { Interactive, Item, Question, QuestionKey, Quiz } from "@/lib/types";

export const metadata: Metadata = { title: "Studio · Edit item" };

export default async function ItemEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireStaff();
  const { id } = await params;
  const admin = createAdminClient();
  const { data: item } = await admin.from("items").select("*").eq("id", id).maybeSingle<Item>();
  if (!item) notFound();
  let course;
  try {
    course = await assertCourseEditor(viewer, item.course_id);
  } catch (e) {
    if (e instanceof StudioError) notFound();
    throw e;
  }

  /** The animation library, for the article block picker and session scenes. */
  async function loadLibrary() {
    const { data: library } = await admin
      .from("interactives")
      .select("id, title, slug, description, current_version_id")
      .order("title")
      .returns<Pick<Interactive, "id" | "title" | "slug" | "description" | "current_version_id">[]>();
    const currentIds = (library ?? []).map((i) => i.current_version_id).filter((v): v is string => Boolean(v));
    const { data: aspects } = currentIds.length ? await admin.from("interactive_versions").select("id, default_aspect").in("id", currentIds) : { data: [] };
    const aspectBy = new Map(((aspects ?? []) as { id: string; default_aspect: string | null }[]).map((v) => [v.id, v.default_aspect]));
    return (library ?? []).map((i) => ({
      id: i.id,
      title: i.title,
      slug: i.slug,
      description: i.description,
      default_aspect: i.current_version_id ? aspectBy.get(i.current_version_id) ?? null : null,
      published: Boolean(i.current_version_id),
    }));
  }

  let editor: React.ReactNode = null;
  let extra: React.ReactNode = null;
  if (item.kind === "article") {
    const [{ data }, interactives] = await Promise.all([admin.from("articles").select("blocks").eq("item_id", id).maybeSingle<{ blocks: unknown }>(), loadLibrary()]);
    editor = <ArticleEditor itemId={id} initial={parseBlocks(data?.blocks ?? []).blocks} interactives={interactives} />;
  } else if (item.kind === "session") {
    const [session, interactives] = await Promise.all([loadSession(id), loadLibrary()]);
    editor = session ? (
      <div className="space-y-4">
        {session.errors.length > 0 && (
          <Alert tone="warning" title="Some stored scenes don't validate and were left out">
            {session.errors.join("; ")}. Saving will remove them.
          </Alert>
        )}
        <SessionEditor itemId={id} initial={session.scenes} initialSettings={session.settings ?? parseSettings({})} interactives={interactives} />
      </div>
    ) : (
      <p className="rounded-2xl border-4 border-dashed border-ink/30 p-6 text-sm text-ink/70">
        This session has no content row. Run the interactive sessions migration, then delete and re-add the item.
      </p>
    );
    extra = session ? (
      <section className="space-y-3">
        <Eyebrow>Insights</Eyebrow>
        <SessionInsights insights={await sessionInsights(id, session.scenes)} scenes={session.scenes} />
      </section>
    ) : null;
  } else if (item.kind === "quiz") {
    const [{ data: quiz }, { data: questions }] = await Promise.all([
      admin.from("quizzes").select("*").eq("item_id", id).maybeSingle<Quiz>(),
      admin.from("questions").select("*").eq("item_id", id).order("position").returns<Question[]>(),
    ]);
    const ids = (questions ?? []).map((q) => q.id);
    const { data: keys } = ids.length ? await admin.from("question_keys").select("*").in("question_id", ids).returns<QuestionKey[]>() : { data: [] as QuestionKey[] };
    const keyBy = new Map((keys ?? []).map((k) => [k.question_id, k]));
    const initial: EditableQuiz = {
      pass_score: quiz?.pass_score ?? 70,
      shuffle_questions: quiz?.shuffle_questions ?? false,
      max_attempts: quiz?.max_attempts ?? null,
      show_answers: quiz?.show_answers ?? true,
      questions: (questions ?? []).map((q) => {
        const k = keyBy.get(q.id);
        return {
          id: q.id,
          type: q.type,
          prompt: q.prompt,
          code: q.code ?? "",
          code_language: q.code_language ?? "",
          options: q.options,
          points: q.points,
          correct: k?.answer.correct ?? [],
          accepted: k?.answer.accepted ?? [],
          caseSensitive: Boolean(k?.answer.caseSensitive),
          explanation: k?.explanation ?? "",
        };
      }),
    };
    editor = <QuizEditor itemId={id} initial={initial} />;
  } else {
    let labsQuery = admin.from("labs").select("id, title, slug, runtime_type").order("updated_at", { ascending: false });
    if (viewer.profile.role !== "admin") labsQuery = labsQuery.or(`owner_id.eq.${viewer.user.id},id.eq.${item.lab_id ?? "00000000-0000-0000-0000-000000000000"}`);
    const { data: labs } = await labsQuery;
    editor = <LabPicker itemId={id} currentLabId={item.lab_id} labs={(labs ?? []) as { id: string; title: string; slug: string; runtime_type: "terminal" | "compile" }[]} />;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 p-4 md:p-8">
      <div className="space-y-4">
        <Link href={`/studio/courses/${course.id}`} className="eyebrow hover:underline">← {course.title}</Link>
        <PageHeader
          title={item.title}
          eyebrow={<Chip tone={item.kind === "quiz" ? "yellow" : item.kind === "lab" ? "sky" : item.kind === "session" ? "mint" : "default"}>{KIND_META[item.kind].label}</Chip>}
          actions={
            <Link href={`/learn/${course.slug}/${item.id}`} target="_blank" className="btn btn-secondary btn-sm">
              View as learner <ExternalLink className="size-3.5" />
            </Link>
          }
        />
      </div>
      <section className="space-y-3">
        <Eyebrow>Settings</Eyebrow>
        <ItemSettings item={item} />
      </section>
      <section className="space-y-3">
        <Eyebrow>Content</Eyebrow>
        {editor}
      </section>
      {extra}
    </div>
  );
}
