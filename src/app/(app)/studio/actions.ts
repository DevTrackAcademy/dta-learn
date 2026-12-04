"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import YAML from "yaml";
import { z } from "zod";
import { requireAdmin, requireStaff } from "@/lib/auth";
import { audit } from "@/lib/events";
import { enroll } from "@/lib/access";
import { createAdminClient } from "@/lib/supabase/server";
import { estimateReadingMinutes, parseBlocks } from "@/lib/blocks/schema";
import { COMPILE_LAB_TEMPLATE, TERMINAL_LAB_TEMPLATE, WEB_LAB_TEMPLATE, parseLabYaml, type LabSpec } from "@/lib/labs/spec";
import { CHALLENGE_GENERATORS } from "@/lib/labs/challenges";
import { getCompiler } from "@/lib/compile/provider";
import { StudioError, articlesUsingInteractive, assertCourseEditor, assertInteractiveEditor, assertLabEditor, courseIdForItem, courseIdForSection, sessionsUsingInteractive, uniqueSlug } from "@/lib/studio";
import { emptyScene, parseScenes, sessionSettingsSchema } from "@/lib/sessions/schema";
import { SESSION_STARTER_FILES } from "@/lib/interactives/session-starter";
import { BUNDLE_LIMITS, STARTER_FILES, aspectSchema, bundleContentType, codeFilesSchema, filePathSchema, packagesSchema, propsSchema } from "@/lib/interactives/document";
import { deletePrefix, presignUpload } from "@/lib/s3";
import { slugify } from "@/lib/utils";
import { razorpay } from "@/lib/billing/razorpay";
import { serverEnv } from "@/lib/env";
import { getSessionsSettings, saveAppSetting } from "@/lib/settings";
import { PERIOD_UNITS, parseDomainList } from "@/lib/promotions";
import type { InteractiveVersion, ItemKind } from "@/lib/types";

export type ActionResult<T = void> = { ok: true; data?: T } | { ok: false; error: string; errors?: string[] };

async function guard<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    if (e instanceof StudioError) return { ok: false, error: e.message };
    if (e instanceof z.ZodError) return { ok: false, error: e.issues.map((i) => `${i.path.join(".") || "input"}: ${i.message}`).join("; ") };
    if (e && typeof e === "object" && "digest" in e) throw e; // let redirect()/notFound() through
    console.error(e);
    return { ok: false, error: e instanceof Error ? e.message : "Something went wrong" };
  }
}

function revalidateCourse(courseId?: string) {
  revalidatePath("/studio", "layout");
  revalidatePath("/courses", "layout");
  if (courseId) revalidatePath(`/studio/courses/${courseId}`);
}

const list = (s: FormDataEntryValue | null) =>
  String(s ?? "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 20);

// ═══ Courses ════════════════════════════════════════════════════════════════
export async function createCourse(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  const title = String(formData.get("title") ?? "").trim() || "Untitled course";
  const slug = await uniqueSlug("courses", slugify(title));
  const { data, error } = await createAdminClient()
    .from("courses")
    .insert({ title, slug, owner_id: viewer.user.id, status: "draft" })
    .select("id")
    .single<{ id: string }>();
  if (error || !data) throw new Error(error?.message ?? "Could not create course");
  await createAdminClient().from("sections").insert({ course_id: data.id, title: "Getting started", position: 0 });
  await audit({ actorId: viewer.user.id, action: "course.create", resourceType: "course", resourceId: data.id, after: { title, slug } });
  revalidateCourse();
  redirect(`/studio/courses/${data.id}`);
}

const courseSchema = z.object({
  title: z.string().trim().min(1).max(160),
  slug: z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Slug must be lowercase words separated by dashes"),
  subtitle: z.string().trim().max(300).optional(),
  description: z.string().max(20000).optional(),
  cover_image_url: z.string().trim().max(1000).optional(),
  level: z.enum(["beginner", "intermediate", "advanced"]),
  estimated_hours: z.string().optional(),
  is_free: z.boolean(),
  price_rupees: z.string().optional(),
});

export async function updateCourse(courseId: string, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireStaff();
    const before = await assertCourseEditor(viewer, courseId);
    const input = courseSchema.parse({
      title: formData.get("title"),
      slug: formData.get("slug"),
      subtitle: formData.get("subtitle") ?? undefined,
      description: formData.get("description") ?? undefined,
      cover_image_url: formData.get("cover_image_url") ?? undefined,
      level: formData.get("level"),
      estimated_hours: formData.get("estimated_hours") ?? undefined,
      is_free: formData.get("is_free") === "on",
      price_rupees: formData.get("price_rupees") ?? undefined,
    });
    if (input.slug !== before.slug) {
      const { data: clash } = await createAdminClient().from("courses").select("id").eq("slug", input.slug).neq("id", courseId).maybeSingle();
      if (clash) throw new StudioError("Another course already uses that slug");
    }
    const hours = input.estimated_hours ? Number(input.estimated_hours) : null;
    const price = input.price_rupees ? Math.round(Number(input.price_rupees) * 100) : null;
    const patch = {
      title: input.title,
      slug: input.slug,
      subtitle: input.subtitle || null,
      description: input.description || null,
      cover_image_url: input.cover_image_url || null,
      level: input.level,
      tags: list(formData.get("tags")).map((t) => t.toLowerCase()),
      skills: list(formData.get("skills")),
      estimated_hours: hours !== null && Number.isFinite(hours) ? hours : null,
      is_free: input.is_free,
      price_paise: input.is_free ? null : price !== null && Number.isFinite(price) ? price : null,
    };
    const { error } = await createAdminClient().from("courses").update(patch).eq("id", courseId);
    if (error) throw new StudioError(error.message);
    await audit({ actorId: viewer.user.id, action: "course.update", resourceType: "course", resourceId: courseId, before, after: patch });
    revalidateCourse(courseId);
  });
}

export async function setCourseStatus(courseId: string, status: "draft" | "published" | "archived"): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireStaff();
    const course = await assertCourseEditor(viewer, courseId);
    if (status === "published") {
      const { count } = await createAdminClient().from("items").select("id", { count: "exact", head: true }).eq("course_id", courseId);
      if (!count) throw new StudioError("Add at least one item before publishing");
    }
    const { error } = await createAdminClient()
      .from("courses")
      .update({ status, published_at: status === "published" ? course.published_at ?? new Date().toISOString() : course.published_at })
      .eq("id", courseId);
    if (error) throw new StudioError(error.message);
    await audit({ actorId: viewer.user.id, action: `course.${status}`, resourceType: "course", resourceId: courseId, before: { status: course.status }, after: { status } });
    revalidateCourse(courseId);
  });
}

export async function deleteCourse(courseId: string): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireStaff();
    const course = await assertCourseEditor(viewer, courseId);
    if (course.status === "published") throw new StudioError("Unpublish or archive the course before deleting it");
    const { error } = await createAdminClient().from("courses").delete().eq("id", courseId);
    if (error) throw new StudioError(error.message);
    await audit({ actorId: viewer.user.id, action: "course.delete", resourceType: "course", resourceId: courseId, before: course });
    revalidateCourse();
  });
}

// ═══ Sections ═══════════════════════════════════════════════════════════════
export async function addSection(courseId: string, title: string): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireStaff();
    await assertCourseEditor(viewer, courseId);
    const admin = createAdminClient();
    const { data: last } = await admin.from("sections").select("position").eq("course_id", courseId).order("position", { ascending: false }).limit(1).maybeSingle<{ position: number }>();
    const { error } = await admin.from("sections").insert({ course_id: courseId, title: title.trim() || "New section", position: (last?.position ?? -1) + 1 });
    if (error) throw new StudioError(error.message);
    revalidateCourse(courseId);
  });
}

export async function updateSection(sectionId: string, patch: { title?: string; description?: string | null }): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireStaff();
    const courseId = await courseIdForSection(sectionId);
    await assertCourseEditor(viewer, courseId);
    const clean: Record<string, unknown> = {};
    if (patch.title !== undefined) clean.title = patch.title.trim().slice(0, 160) || "Untitled section";
    if (patch.description !== undefined) clean.description = patch.description?.trim() || null;
    const { error } = await createAdminClient().from("sections").update(clean).eq("id", sectionId);
    if (error) throw new StudioError(error.message);
    revalidateCourse(courseId);
  });
}

export async function deleteSection(sectionId: string): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireStaff();
    const courseId = await courseIdForSection(sectionId);
    await assertCourseEditor(viewer, courseId);
    const { error } = await createAdminClient().from("sections").delete().eq("id", sectionId);
    if (error) throw new StudioError(error.message);
    await audit({ actorId: viewer.user.id, action: "section.delete", resourceType: "section", resourceId: sectionId });
    revalidateCourse(courseId);
  });
}

async function swapPositions(table: "sections" | "items", rows: { id: string; position: number }[], id: string, direction: -1 | 1) {
  const sorted = [...rows].sort((a, b) => a.position - b.position);
  const i = sorted.findIndex((r) => r.id === id);
  const j = i + direction;
  if (i < 0 || j < 0 || j >= sorted.length) return;
  [sorted[i], sorted[j]] = [sorted[j], sorted[i]];
  const admin = createAdminClient();
  await Promise.all(sorted.map((r, idx) => admin.from(table).update({ position: idx }).eq("id", r.id)));
}

export async function moveSection(sectionId: string, direction: -1 | 1): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireStaff();
    const courseId = await courseIdForSection(sectionId);
    await assertCourseEditor(viewer, courseId);
    const { data } = await createAdminClient().from("sections").select("id, position").eq("course_id", courseId);
    await swapPositions("sections", data ?? [], sectionId, direction);
    revalidateCourse(courseId);
  });
}

// ═══ Items ══════════════════════════════════════════════════════════════════
export async function addItem(sectionId: string, kind: ItemKind, title: string): Promise<ActionResult<{ id: string }>> {
  return guard(async () => {
    const viewer = await requireStaff();
    const courseId = await courseIdForSection(sectionId);
    await assertCourseEditor(viewer, courseId);
    if (kind === "session" && !(await getSessionsSettings()).enabled) throw new StudioError("Interactive sessions are switched off. An admin can turn them on in Studio → Settings.");
    const admin = createAdminClient();
    const { data: last } = await admin.from("items").select("position").eq("section_id", sectionId).order("position", { ascending: false }).limit(1).maybeSingle<{ position: number }>();
    const defaultTitle = kind === "article" ? "New article" : kind === "quiz" ? "Quick check" : kind === "session" ? "Interactive session" : "Hands-on lab";
    const { data: item, error } = await admin
      .from("items")
      .insert({ course_id: courseId, section_id: sectionId, kind, title: title.trim() || defaultTitle, position: (last?.position ?? -1) + 1 })
      .select("id")
      .single<{ id: string }>();
    if (error || !item) throw new StudioError(error?.message ?? "Could not add item");
    if (kind === "article") await admin.from("articles").insert({ item_id: item.id, blocks: [{ id: "intro", type: "markdown", v: 1, data: { md: "Write your article here." } }] });
    if (kind === "quiz") await admin.from("quizzes").insert({ item_id: item.id });
    if (kind === "session") {
      const intro = emptyScene("explain", "intro");
      const { error: sessionError } = await admin.from("sessions").insert({ item_id: item.id, scenes: [intro], settings: sessionSettingsSchema.parse({}) });
      if (sessionError) {
        await admin.from("items").delete().eq("id", item.id);
        throw new StudioError(`Could not create the session (${sessionError.message}). Has the interactive sessions migration been run?`);
      }
    }
    await audit({ actorId: viewer.user.id, action: "item.create", resourceType: "item", resourceId: item.id, after: { kind, sectionId } });
    revalidateCourse(courseId);
    return { id: item.id };
  });
}

const itemPatchSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  summary: z.string().trim().max(500).nullable().optional(),
  required: z.boolean().optional(),
  is_preview: z.boolean().optional(),
  estimated_minutes: z.number().int().min(0).max(600).nullable().optional(),
  lab_id: z.string().uuid().nullable().optional(),
  section_id: z.string().uuid().optional(),
});

export async function updateItem(itemId: string, patch: z.infer<typeof itemPatchSchema>): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireStaff();
    const courseId = await courseIdForItem(itemId);
    await assertCourseEditor(viewer, courseId);
    const clean = itemPatchSchema.parse(patch);
    const admin = createAdminClient();
    if (clean.section_id) {
      const target = await courseIdForSection(clean.section_id);
      if (target !== courseId) throw new StudioError("Items can only move within the same course");
      const { data: last } = await admin.from("items").select("position").eq("section_id", clean.section_id).order("position", { ascending: false }).limit(1).maybeSingle<{ position: number }>();
      Object.assign(clean, { position: (last?.position ?? -1) + 1 });
    }
    const { error } = await admin.from("items").update(clean).eq("id", itemId);
    if (error) throw new StudioError(error.message);
    revalidateCourse(courseId);
  });
}

export async function deleteItem(itemId: string): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireStaff();
    const courseId = await courseIdForItem(itemId);
    await assertCourseEditor(viewer, courseId);
    const { error } = await createAdminClient().from("items").delete().eq("id", itemId);
    if (error) throw new StudioError(error.message);
    await audit({ actorId: viewer.user.id, action: "item.delete", resourceType: "item", resourceId: itemId });
    revalidateCourse(courseId);
  });
}

export async function moveItem(itemId: string, direction: -1 | 1): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireStaff();
    const courseId = await courseIdForItem(itemId);
    await assertCourseEditor(viewer, courseId);
    const admin = createAdminClient();
    const { data: item } = await admin.from("items").select("section_id").eq("id", itemId).single<{ section_id: string }>();
    const { data } = await admin.from("items").select("id, position").eq("section_id", item!.section_id);
    await swapPositions("items", data ?? [], itemId, direction);
    revalidateCourse(courseId);
  });
}

// ═══ Articles ═══════════════════════════════════════════════════════════════
export async function saveArticle(itemId: string, blocks: unknown): Promise<ActionResult<{ readingMinutes: number }>> {
  return guard(async () => {
    const viewer = await requireStaff();
    const courseId = await courseIdForItem(itemId);
    await assertCourseEditor(viewer, courseId);
    const parsed = parseBlocks(blocks);
    if (parsed.errors.length) throw new StudioError(parsed.errors.join("; "));
    const readingMinutes = estimateReadingMinutes(parsed.blocks);
    const admin = createAdminClient();
    const { error } = await admin.from("articles").upsert({ item_id: itemId, blocks: parsed.blocks, reading_minutes: readingMinutes });
    if (error) throw new StudioError(error.message);
    await admin.from("items").update({ estimated_minutes: readingMinutes }).eq("id", itemId).is("estimated_minutes", null);
    revalidateCourse(courseId);
    return { readingMinutes };
  });
}

// ═══ Interactive sessions ═══════════════════════════════════════════════════
export async function saveSession(itemId: string, input: { scenes: unknown; settings: unknown }): Promise<ActionResult<{ scenes: number }>> {
  return guard(async () => {
    const viewer = await requireStaff();
    const courseId = await courseIdForItem(itemId);
    await assertCourseEditor(viewer, courseId);
    const admin = createAdminClient();
    const { data: item } = await admin.from("items").select("kind").eq("id", itemId).single<{ kind: ItemKind }>();
    if (item?.kind !== "session") throw new StudioError("This item isn't an interactive session");
    const { scenes, errors } = parseScenes(input.scenes);
    if (errors.length) throw new StudioError(errors.join("; "));
    const settings = sessionSettingsSchema.parse(input.settings ?? {});
    const ids = [...new Set(scenes.flatMap((s) => (s.type === "interactive" ? [s.interactive_id] : [])))];
    if (ids.length) {
      const { data: found } = await admin.from("interactives").select("id, current_version_id").in("id", ids);
      const ok = new Set(((found ?? []) as { id: string; current_version_id: string | null }[]).filter((f) => f.current_version_id).map((f) => f.id));
      const missing = scenes.filter((s) => s.type === "interactive" && !ok.has(s.interactive_id));
      if (missing.length) throw new StudioError(`Pick a published animation for: ${missing.map((s) => s.title || s.id).join(", ")}`);
    }
    const { error } = await admin.from("sessions").upsert({ item_id: itemId, scenes, settings });
    if (error) throw new StudioError(error.message);
    await audit({ actorId: viewer.user.id, action: "session.save", resourceType: "item", resourceId: itemId, after: { scenes: scenes.length } });
    revalidateCourse(courseId);
    return { scenes: scenes.length };
  });
}

export async function updateSessionsSettings(input: { enabled: boolean }): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireAdmin();
    const clean = z.object({ enabled: z.boolean() }).parse(input);
    await saveAppSetting("sessions", clean, viewer.user.id);
    await audit({ actorId: viewer.user.id, action: "sessions.settings", resourceType: "app_settings", resourceId: "sessions", after: clean });
    revalidatePath("/studio", "layout");
  });
}

// ═══ Quizzes ════════════════════════════════════════════════════════════════
const questionInput = z.object({
  id: z.string().uuid().optional(),
  type: z.enum(["single", "multiple", "text", "code_output"]),
  prompt: z.string().trim().min(1, "Every question needs a prompt").max(5000),
  code: z.string().max(5000).nullable().optional(),
  code_language: z.string().max(40).nullable().optional(),
  options: z.array(z.object({ id: z.string().min(1).max(40), text: z.string().trim().min(1, "Options cannot be empty").max(1000) })).max(10),
  points: z.number().int().min(1).max(100),
  correct: z.array(z.string()).default([]),
  accepted: z.array(z.string()).default([]),
  caseSensitive: z.boolean().default(false),
  explanation: z.string().max(5000).nullable().optional(),
});

const quizInput = z.object({
  pass_score: z.number().int().min(0).max(100),
  shuffle_questions: z.boolean(),
  max_attempts: z.number().int().min(1).max(100).nullable(),
  show_answers: z.boolean(),
  questions: z.array(questionInput).max(100),
});

export type QuizInput = z.input<typeof quizInput>;

export async function saveQuiz(itemId: string, input: QuizInput): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireStaff();
    const courseId = await courseIdForItem(itemId);
    await assertCourseEditor(viewer, courseId);
    const quiz = quizInput.parse(input);
    quiz.questions.forEach((q, i) => {
      if ((q.type === "single" || q.type === "multiple") && q.options.length < 2) throw new StudioError(`Question ${i + 1}: add at least two options`);
      if (q.type === "single" && q.correct.length !== 1) throw new StudioError(`Question ${i + 1}: pick exactly one correct option`);
      if (q.type === "multiple" && q.correct.length < 1) throw new StudioError(`Question ${i + 1}: pick at least one correct option`);
      if ((q.type === "text" || q.type === "code_output") && !q.accepted.filter((a) => a.trim()).length) throw new StudioError(`Question ${i + 1}: add at least one accepted answer`);
    });

    const admin = createAdminClient();
    await admin.from("quizzes").upsert({
      item_id: itemId,
      pass_score: quiz.pass_score,
      shuffle_questions: quiz.shuffle_questions,
      max_attempts: quiz.max_attempts,
      show_answers: quiz.show_answers,
    });

    const { data: existing } = await admin.from("questions").select("id").eq("item_id", itemId);
    const keep = new Set(quiz.questions.map((q) => q.id).filter(Boolean));
    const remove = (existing ?? []).map((q: { id: string }) => q.id).filter((id) => !keep.has(id));
    if (remove.length) await admin.from("questions").delete().in("id", remove);

    for (const [position, q] of quiz.questions.entries()) {
      const row = {
        item_id: itemId,
        position,
        type: q.type,
        prompt: q.prompt,
        code: q.code || null,
        code_language: q.code_language || null,
        options: q.type === "single" || q.type === "multiple" ? q.options : [],
        points: q.points,
      };
      const { data: saved, error } = q.id
        ? await admin.from("questions").update(row).eq("id", q.id).select("id").single<{ id: string }>()
        : await admin.from("questions").insert(row).select("id").single<{ id: string }>();
      if (error || !saved) throw new StudioError(error?.message ?? "Could not save a question");
      const answer =
        q.type === "single" || q.type === "multiple"
          ? { correct: q.correct.filter((c) => q.options.some((o) => o.id === c)) }
          : { accepted: q.accepted.map((a) => a.trim()).filter(Boolean), caseSensitive: q.caseSensitive };
      await admin.from("question_keys").upsert({ question_id: saved.id, answer, explanation: q.explanation || null });
    }
    await audit({ actorId: viewer.user.id, action: "quiz.save", resourceType: "item", resourceId: itemId, after: { questions: quiz.questions.length } });
    revalidateCourse(courseId);
  });
}

// ═══ Labs ═══════════════════════════════════════════════════════════════════
async function validateRefs(spec: LabSpec): Promise<string[]> {
  const admin = createAdminClient();
  const errors: string[] = [];
  if (spec.runtime.type === "compile") {
    const { data } = await admin.from("compile_languages").select("slug").eq("slug", spec.runtime.language).maybeSingle();
    if (!data) errors.push(`runtime.language: "${spec.runtime.language}" is not a configured language`);
  } else if (spec.runtime.type === "terminal") {
    const [slug, version] = spec.runtime.image.split(":");
    let q = admin.from("sandbox_images").select("id").eq("slug", slug);
    if (version) q = q.eq("version", Number(version));
    const { data } = await q.limit(1).maybeSingle();
    if (!data) errors.push(`runtime.image: "${spec.runtime.image}" is not a registered sandbox image`);
    for (const step of spec.steps) {
      for (const c of step.checks) {
        if (c.type === "challenge.answer" && !CHALLENGE_GENERATORS.includes(c.generator)) {
          errors.push(`steps.${step.id}: unknown challenge generator "${c.generator}" (available: ${CHALLENGE_GENERATORS.join(", ")})`);
        }
      }
    }
  }
  return errors;
}

async function resolveImageId(spec: LabSpec): Promise<string | null> {
  if (spec.runtime.type !== "terminal") return null;
  const [slug, version] = spec.runtime.image.split(":");
  let q = createAdminClient().from("sandbox_images").select("id").eq("slug", slug).eq("status", "active");
  q = version ? q.eq("version", Number(version)) : q.order("version", { ascending: false });
  const { data } = await q.limit(1).maybeSingle<{ id: string }>();
  return data?.id ?? null;
}

export async function createLab(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  const requested = formData.get("runtime");
  const runtime = requested === "compile" || requested === "web" ? requested : "terminal";
  const title =
    String(formData.get("title") ?? "").trim() || (runtime === "compile" ? "New coding exercise" : runtime === "web" ? "New web page lab" : "New terminal lab");
  const slug = await uniqueSlug("labs", slugify(title));
  const template = runtime === "compile" ? COMPILE_LAB_TEMPLATE : runtime === "web" ? WEB_LAB_TEMPLATE : TERMINAL_LAB_TEMPLATE;
  const doc = YAML.parseDocument(template);
  doc.setIn(["metadata", "slug"], slug);
  doc.setIn(["metadata", "title"], title);
  const yaml = doc.toString();
  const parsed = parseLabYaml(yaml);
  if (!parsed.ok) throw new Error(parsed.errors.join("; "));

  const admin = createAdminClient();
  const { data: lab, error } = await admin.from("labs").insert({ slug, title, runtime_type: runtime, owner_id: viewer.user.id }).select("id").single<{ id: string }>();
  if (error || !lab) throw new Error(error?.message ?? "Could not create lab");
  const { data: version } = await admin
    .from("lab_versions")
    .insert({
      lab_id: lab.id,
      version: 1,
      spec_yaml: yaml,
      spec: parsed.spec,
      runtime_type: runtime,
      language: parsed.spec.runtime.type === "compile" ? parsed.spec.runtime.language : null,
      sandbox_image_id: await resolveImageId(parsed.spec),
      created_by: viewer.user.id,
    })
    .select("id")
    .single<{ id: string }>();
  if (version) await admin.from("labs").update({ current_version_id: version.id }).eq("id", lab.id);
  await audit({ actorId: viewer.user.id, action: "lab.create", resourceType: "lab", resourceId: lab.id, after: { slug, runtime } });

  const itemId = String(formData.get("itemId") ?? "");
  if (itemId) {
    const courseId = await courseIdForItem(itemId);
    await assertCourseEditor(viewer, courseId);
    await admin.from("items").update({ lab_id: lab.id }).eq("id", itemId);
  }
  revalidatePath("/studio", "layout");
  redirect(`/studio/labs/${lab.id}`);
}

export async function saveLabVersion(labId: string, yaml: string): Promise<ActionResult<{ version: number }>> {
  const viewer = await requireStaff();
  let lab;
  try {
    lab = await assertLabEditor(viewer, labId);
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
  if (yaml.length > 500_000) return { ok: false, error: "The lab spec is too large (500 KB max)" };
  const parsed = parseLabYaml(yaml);
  if (!parsed.ok) return { ok: false, error: "The lab spec has errors", errors: parsed.errors };
  const spec = parsed.spec;
  const errors: string[] = [];
  if (spec.metadata.slug !== lab.slug) errors.push(`metadata.slug must stay "${lab.slug}"`);
  if (spec.runtime.type !== lab.runtime_type) errors.push(`runtime.type must stay "${lab.runtime_type}" (create a new lab to switch runtimes)`);
  errors.push(...(await validateRefs(spec)));
  if (errors.length) return { ok: false, error: "The lab spec has errors", errors };

  return guard(async () => {
    const admin = createAdminClient();
    const { data: last } = await admin.from("lab_versions").select("version").eq("lab_id", labId).order("version", { ascending: false }).limit(1).maybeSingle<{ version: number }>();
    const nextVersion = (last?.version ?? 0) + 1;
    const { data: version, error } = await admin
      .from("lab_versions")
      .insert({
        lab_id: labId,
        version: nextVersion,
        spec_yaml: yaml,
        spec,
        runtime_type: spec.runtime.type,
        language: spec.runtime.type === "compile" ? spec.runtime.language : null,
        sandbox_image_id: await resolveImageId(spec),
        created_by: viewer.user.id,
      })
      .select("id")
      .single<{ id: string }>();
    if (error || !version) throw new StudioError(error?.message ?? "Could not save the version");
    await admin.from("labs").update({ current_version_id: version.id, title: spec.metadata.title }).eq("id", labId);
    await audit({ actorId: viewer.user.id, action: "lab.publish_version", resourceType: "lab", resourceId: labId, after: { version: nextVersion } });
    revalidatePath("/studio", "layout");
    return { version: nextVersion };
  });
}

export async function setLabVersion(labId: string, versionId: string): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireStaff();
    await assertLabEditor(viewer, labId);
    const admin = createAdminClient();
    const { data: v } = await admin.from("lab_versions").select("id, version, spec").eq("id", versionId).eq("lab_id", labId).maybeSingle<{ id: string; version: number; spec: LabSpec }>();
    if (!v) throw new StudioError("Version not found");
    await admin.from("labs").update({ current_version_id: v.id, title: v.spec.metadata.title }).eq("id", labId);
    await audit({ actorId: viewer.user.id, action: "lab.rollback", resourceType: "lab", resourceId: labId, after: { version: v.version } });
    revalidatePath("/studio", "layout");
  });
}

export async function deleteLab(labId: string): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireAdmin();
    const lab = await assertLabEditor(viewer, labId);
    const { error } = await createAdminClient().from("labs").delete().eq("id", labId);
    if (error) throw new StudioError(error.message);
    await audit({ actorId: viewer.user.id, action: "lab.delete", resourceType: "lab", resourceId: labId, before: lab });
    revalidatePath("/studio", "layout");
  });
}

// ═══ Interactive animations ═════════════════════════════════════════════════
// A library of custom animations articles embed by id. Every save is a new
// immutable version (like labs), so edits never break an article mid-read.

const interactiveSettings = z.object({
  default_props: propsSchema.default({}),
  default_aspect: aspectSchema.nullable().default(null),
});

const HTML_PAGE = /\.html?$/i;

async function insertInteractiveVersion(interactiveId: string, userId: string, row: Omit<InteractiveVersion, "id" | "interactive_id" | "version" | "created_at">) {
  const admin = createAdminClient();
  const { data: last } = await admin.from("interactive_versions").select("version").eq("interactive_id", interactiveId).order("version", { ascending: false }).limit(1).maybeSingle<{ version: number }>();
  const version = (last?.version ?? 0) + 1;
  const { data, error } = await admin
    .from("interactive_versions")
    .insert({ ...row, interactive_id: interactiveId, version, created_by: userId })
    .select("id")
    .single<{ id: string }>();
  if (error || !data) throw new StudioError(error?.message ?? "Could not save the version");
  await admin.from("interactives").update({ current_version_id: data.id }).eq("id", interactiveId);
  revalidatePath("/studio", "layout");
  return version;
}

export async function createInteractive(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  const kind = formData.get("kind") === "bundle" ? "bundle" : "code";
  const title = String(formData.get("title") ?? "").trim().slice(0, 200) || (kind === "code" ? "New animation" : "New uploaded animation");
  const slug = await uniqueSlug("interactives", slugify(title));
  const admin = createAdminClient();
  const { data, error } = await admin.from("interactives").insert({ slug, title, kind, owner_id: viewer.user.id }).select("id").single<{ id: string }>();
  if (error || !data) throw new Error(error?.message ?? "Could not create the animation");
  if (kind === "code") {
    await insertInteractiveVersion(data.id, viewer.user.id, {
      entry: "index.html",
      files: formData.get("starter") === "session" ? SESSION_STARTER_FILES : STARTER_FILES,
      packages: {},
      tailwind: false,
      storage_prefix: null,
      manifest: null,
      default_props: {},
      default_aspect: null,
    });
  }
  await audit({ actorId: viewer.user.id, action: "interactive.create", resourceType: "interactive", resourceId: data.id, after: { slug, kind } });
  revalidatePath("/studio", "layout");
  redirect(`/studio/interactives/${data.id}`);
}

export async function updateInteractiveMeta(interactiveId: string, input: { title: string; description: string }): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireStaff();
    await assertInteractiveEditor(viewer, interactiveId);
    const parsed = z.object({ title: z.string().trim().min(1, "Title is required").max(200), description: z.string().trim().max(2000) }).parse(input);
    await createAdminClient().from("interactives").update({ title: parsed.title, description: parsed.description || null }).eq("id", interactiveId);
    revalidatePath("/studio", "layout");
  });
}

const codeVersionInput = interactiveSettings.extend({
  files: codeFilesSchema,
  entry: filePathSchema,
  packages: packagesSchema.default({}),
  tailwind: z.boolean().default(false),
});

export async function saveInteractiveCode(interactiveId: string, input: z.input<typeof codeVersionInput>): Promise<ActionResult<{ version: number }>> {
  return guard(async () => {
    const viewer = await requireStaff();
    const interactive = await assertInteractiveEditor(viewer, interactiveId);
    if (interactive.kind !== "code") throw new StudioError("This animation is an uploaded bundle");
    const v = codeVersionInput.parse(input);
    if (!v.files.some((f) => f.path === v.entry)) throw new StudioError(`The entry page ${v.entry} is not one of the files`);
    if (!HTML_PAGE.test(v.entry)) throw new StudioError("The entry page must be an .html file");
    const version = await insertInteractiveVersion(interactiveId, viewer.user.id, { ...v, storage_prefix: null, manifest: null });
    await audit({ actorId: viewer.user.id, action: "interactive.publish_version", resourceType: "interactive", resourceId: interactiveId, after: { version } });
    return { version };
  });
}

const bundleFileList = z
  .array(z.object({ path: filePathSchema, size: z.number().int().min(0).max(BUNDLE_LIMITS.fileBytes, "files are limited to 25 MB each") }))
  .min(1, "Choose a folder or files to upload")
  .max(BUNDLE_LIMITS.files, `A bundle can hold at most ${BUNDLE_LIMITS.files} files`)
  .superRefine((files, ctx) => {
    const seen = new Set<string>();
    for (const f of files) {
      if (seen.has(f.path)) ctx.addIssue({ code: "custom", message: `${f.path} appears twice` });
      seen.add(f.path);
      if (!bundleContentType(f.path)) ctx.addIssue({ code: "custom", message: `${f.path}: this file type isn't supported in bundles` });
    }
    if (files.reduce((n, f) => n + f.size, 0) > BUNDLE_LIMITS.totalBytes) ctx.addIssue({ code: "custom", message: "A bundle is limited to 100 MB" });
  });

/** Step 1 of a bundle upload: presigned PUTs into a fresh, private S3 prefix. */
export async function presignInteractiveBundle(
  interactiveId: string,
  files: { path: string; size: number }[],
): Promise<ActionResult<{ uploadId: string; uploads: { path: string; url: string; contentType: string }[] }>> {
  return guard(async () => {
    const viewer = await requireStaff();
    const interactive = await assertInteractiveEditor(viewer, interactiveId);
    if (interactive.kind !== "bundle") throw new StudioError("This animation is written in Studio, not uploaded");
    if (!serverEnv.s3Configured()) throw new StudioError("File storage is not configured. Set S3_BUCKET and S3_REGION.");
    const list = bundleFileList.parse(files);
    const uploadId = crypto.randomUUID();
    const uploads = await Promise.all(
      list.map(async (f) => {
        const contentType = bundleContentType(f.path)!;
        return { path: f.path, contentType, url: await presignUpload(`interactives/${interactiveId}/${uploadId}/${f.path}`, contentType, f.size) };
      }),
    );
    return { uploadId, uploads };
  });
}

const bundleVersionInput = interactiveSettings.extend({
  entry: filePathSchema,
  upload: z.object({ id: z.string().uuid(), files: bundleFileList }).optional(),
});

/** Step 2: record the uploaded files as a new version. Without `upload`, reuses the current files (a settings-only change). */
export async function saveInteractiveBundle(interactiveId: string, input: z.input<typeof bundleVersionInput>): Promise<ActionResult<{ version: number }>> {
  return guard(async () => {
    const viewer = await requireStaff();
    const interactive = await assertInteractiveEditor(viewer, interactiveId);
    if (interactive.kind !== "bundle") throw new StudioError("This animation is written in Studio, not uploaded");
    const v = bundleVersionInput.parse(input);
    let storage_prefix: string;
    let manifest: NonNullable<InteractiveVersion["manifest"]>;
    if (v.upload) {
      storage_prefix = `interactives/${interactiveId}/${v.upload.id}/`;
      manifest = v.upload.files.map((f) => ({ path: f.path, size: f.size, content_type: bundleContentType(f.path)! }));
    } else {
      const { data: current } = interactive.current_version_id
        ? await createAdminClient()
            .from("interactive_versions")
            .select("storage_prefix, manifest")
            .eq("id", interactive.current_version_id)
            .maybeSingle<Pick<InteractiveVersion, "storage_prefix" | "manifest">>()
        : { data: null };
      if (!current?.storage_prefix || !current.manifest) throw new StudioError("Upload the animation's files first");
      storage_prefix = current.storage_prefix;
      manifest = current.manifest;
    }
    if (!manifest.some((f) => f.path === v.entry)) throw new StudioError(`The entry page ${v.entry} is not in the upload`);
    if (!HTML_PAGE.test(v.entry)) throw new StudioError("The entry page must be an .html file");
    const version = await insertInteractiveVersion(interactiveId, viewer.user.id, {
      entry: v.entry,
      files: null,
      packages: {},
      tailwind: false,
      storage_prefix,
      manifest,
      default_props: v.default_props,
      default_aspect: v.default_aspect,
    });
    await audit({ actorId: viewer.user.id, action: "interactive.publish_version", resourceType: "interactive", resourceId: interactiveId, after: { version, files: manifest.length } });
    return { version };
  });
}

export async function setInteractiveVersion(interactiveId: string, versionId: string): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireStaff();
    await assertInteractiveEditor(viewer, interactiveId);
    const admin = createAdminClient();
    const { data: v } = await admin.from("interactive_versions").select("id, version").eq("id", versionId).eq("interactive_id", interactiveId).maybeSingle<{ id: string; version: number }>();
    if (!v) throw new StudioError("Version not found");
    await admin.from("interactives").update({ current_version_id: v.id }).eq("id", interactiveId);
    await audit({ actorId: viewer.user.id, action: "interactive.rollback", resourceType: "interactive", resourceId: interactiveId, after: { version: v.version } });
    revalidatePath("/studio", "layout");
  });
}

/** Removes the animation, its versions and its uploaded files. Refused while an article still embeds it. */
export async function deleteInteractive(interactiveId: string): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireStaff();
    const interactive = await assertInteractiveEditor(viewer, interactiveId);
    const usedBy = await articlesUsingInteractive(interactiveId);
    if (usedBy.length) {
      throw new StudioError(`Still used in ${usedBy.length} article${usedBy.length === 1 ? "" : "s"}: ${usedBy.map((u) => u.title).join(", ")}. Remove those blocks first.`);
    }
    const usedBySessions = await sessionsUsingInteractive(interactiveId);
    if (usedBySessions.length) {
      throw new StudioError(`Still used in ${usedBySessions.length} interactive session${usedBySessions.length === 1 ? "" : "s"}: ${usedBySessions.map((u) => u.title).join(", ")}. Remove those scenes first.`);
    }
    if (interactive.kind === "bundle" && serverEnv.s3Configured()) await deletePrefix(`interactives/${interactiveId}/`);
    const { error } = await createAdminClient().from("interactives").delete().eq("id", interactiveId);
    if (error) throw new StudioError(error.message);
    await audit({ actorId: viewer.user.id, action: "interactive.delete", resourceType: "interactive", resourceId: interactiveId, before: interactive });
    revalidatePath("/studio", "layout");
  });
}

// ═══ Learners & access (admin) ══════════════════════════════════════════════
export async function setUserRole(userId: string, role: "student" | "instructor" | "admin"): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireAdmin();
    if (userId === viewer.user.id && role !== "admin") throw new StudioError("You cannot remove your own admin role");
    const admin = createAdminClient();
    const { data: before } = await admin.from("profiles").select("role").eq("id", userId).maybeSingle();
    const { error } = await admin.from("profiles").update({ role }).eq("id", userId);
    if (error) throw new StudioError(error.message);
    await audit({ actorId: viewer.user.id, action: "user.set_role", resourceType: "profile", resourceId: userId, before, after: { role } });
    revalidatePath("/studio/learners");
  });
}

export async function grantAccess(userId: string, scope: "course" | "catalog", courseId: string | null, endsAt: string | null, note: string): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireAdmin();
    if (scope === "course" && !courseId) throw new StudioError("Pick a course");
    const admin = createAdminClient();
    const row = {
      user_id: userId,
      scope_type: scope,
      course_id: scope === "course" ? courseId : null,
      source: "admin_grant",
      ends_at: endsAt ? new Date(endsAt).toISOString() : null,
      note: note.trim() || null,
      granted_by: viewer.user.id,
    };
    const { error } = await admin.from("entitlements").insert(row);
    if (error) throw new StudioError(error.message);
    if (scope === "course" && courseId) await enroll(userId, courseId, "admin_grant");
    await audit({ actorId: viewer.user.id, action: "entitlement.grant", resourceType: "profile", resourceId: userId, after: row });
    revalidatePath("/studio/learners");
  });
}

export async function revokeEntitlement(entitlementId: string): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireAdmin();
    const { error } = await createAdminClient().from("entitlements").update({ status: "revoked" }).eq("id", entitlementId);
    if (error) throw new StudioError(error.message);
    await audit({ actorId: viewer.user.id, action: "entitlement.revoke", resourceType: "entitlement", resourceId: entitlementId });
    revalidatePath("/studio/learners");
  });
}

// ═══ Platform settings (admin) ══════════════════════════════════════════════
export async function updateLanguage(slug: string, patch: { provider_language_id: number; enabled: boolean; label: string; default_limits: { cpuSeconds: number; wallSeconds: number; memoryMiB: number } }): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireAdmin();
    const clean = z
      .object({
        provider_language_id: z.number().int().positive(),
        enabled: z.boolean(),
        label: z.string().trim().min(1).max(80),
        default_limits: z.object({ cpuSeconds: z.number().positive().max(15), wallSeconds: z.number().positive().max(20), memoryMiB: z.number().int().positive().max(256) }),
      })
      .parse(patch);
    const { error } = await createAdminClient().from("compile_languages").update(clean).eq("slug", slug);
    if (error) throw new StudioError(error.message);
    await audit({ actorId: viewer.user.id, action: "language.update", resourceType: "compile_language", resourceId: slug, after: clean });
    revalidatePath("/studio/settings");
  });
}

export async function fetchProviderLanguages(): Promise<ActionResult<{ id: number; name: string }[]>> {
  return guard(async () => {
    await requireAdmin();
    return (await getCompiler().languages()).sort((a, b) => a.name.localeCompare(b.name));
  });
}

export async function addSandboxImage(input: { slug: string; version: number; url: string; image_type: "cloud" | "bytes" | "github"; sha256?: string; notes?: string }): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireAdmin();
    const clean = z
      .object({
        slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
        version: z.number().int().positive(),
        url: z.string().regex(/^(https|wss):\/\/|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//, "URL must start with https:// or wss:// (http://localhost for local testing)"),
        image_type: z.enum(["cloud", "bytes", "github"]),
        sha256: z.string().regex(/^[a-f0-9]{64}$/i).optional().or(z.literal("")),
        notes: z.string().max(500).optional(),
      })
      .parse(input);
    const { error } = await createAdminClient().from("sandbox_images").insert({ ...clean, sha256: clean.sha256 || null });
    if (error) throw new StudioError(error.message.includes("duplicate") ? "That slug and version already exist — images are immutable, bump the version" : error.message);
    await audit({ actorId: viewer.user.id, action: "sandbox_image.add", resourceType: "sandbox_image", resourceId: `${clean.slug}:${clean.version}`, after: clean });
    revalidatePath("/studio/settings");
  });
}

export async function setImageStatus(id: string, status: "active" | "retired"): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireAdmin();
    const { error } = await createAdminClient().from("sandbox_images").update({ status }).eq("id", id);
    if (error) throw new StudioError(error.message);
    await audit({ actorId: viewer.user.id, action: `sandbox_image.${status}`, resourceType: "sandbox_image", resourceId: id });
    revalidatePath("/studio/settings");
  });
}

// ═══ Billing and AI tutor (admin) ═══════════════════════════════════════════
/**
 * Put a monthly or yearly all-access plan on sale. Either creates a new
 * Razorpay Plan (plans are immutable there, so a price change is a new plan)
 * or links one made in the Razorpay Dashboard. Existing subscribers stay on
 * their plan. Only a plan priced at ALL_ACCESS_*_RUPEES is sold to learners.
 */
export async function setBillingPlan(
  input: { mode: "create"; interval: "month" | "year"; name: string; amountRupees: number } | { mode: "link"; interval: "month" | "year"; planId: string },
): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireAdmin();
    if (!serverEnv.razorpayConfigured()) throw new StudioError("Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET first.");
    const interval = z.enum(["month", "year"]).parse(input.interval);
    const period = interval === "year" ? "yearly" : "monthly";
    let plan: { id: string; name: string; amountPaise: number };
    if (input.mode === "create") {
      const clean = z.object({ name: z.string().trim().min(2).max(80), amountRupees: z.number().int().min(1).max(100000) }).parse(input);
      const remote = await razorpay.createPlan({ name: clean.name, amountPaise: clean.amountRupees * 100, period, description: `Every course, billed ${period}` });
      plan = { id: remote.id, name: clean.name, amountPaise: remote.item.amount };
    } else {
      const planId = z.string().trim().regex(/^plan_[A-Za-z0-9]+$/, "Razorpay plan ids look like plan_XXXXXXXX").parse(input.planId);
      const remote = await razorpay.fetchPlan(planId);
      if (remote.period !== period || remote.interval !== 1) throw new StudioError(`That plan isn't billed every ${interval}.`);
      if (remote.item.currency !== "INR") throw new StudioError("Only INR plans are supported.");
      plan = { id: remote.id, name: remote.item.name, amountPaise: remote.item.amount };
    }
    const admin = createAdminClient();
    await admin.from("billing_plans").update({ active: false }).eq("active", true).eq("interval", interval);
    const { error } = await admin.from("billing_plans").upsert(
      { provider_plan_id: plan.id, name: plan.name, amount_paise: plan.amountPaise, interval, active: true, created_by: viewer.user.id },
      { onConflict: "provider,provider_plan_id" },
    );
    if (error) throw new StudioError(error.message);
    await audit({ actorId: viewer.user.id, action: "billing_plan.activate", resourceType: "billing_plan", resourceId: plan.id, after: { ...plan, interval } });
    revalidatePath("/studio/settings");
    revalidatePath("/pricing");
  });
}

export async function stopSellingPlan(interval: "month" | "year"): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireAdmin();
    const clean = z.enum(["month", "year"]).parse(interval);
    await createAdminClient().from("billing_plans").update({ active: false }).eq("active", true).eq("interval", clean);
    await audit({ actorId: viewer.user.id, action: "billing_plan.deactivate", resourceType: "billing_plan", after: { interval: clean } });
    revalidatePath("/studio/settings");
    revalidatePath("/pricing");
  });
}

export async function updateAiTutorSettings(input: { enabled: boolean; dailyLimit: number }): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireAdmin();
    const clean = z.object({ enabled: z.boolean(), dailyLimit: z.number().int().min(0).max(1000) }).parse(input);
    await saveAppSetting("ai_tutor", clean, viewer.user.id);
    await audit({ actorId: viewer.user.id, action: "ai_tutor.settings", resourceType: "app_settings", resourceId: "ai_tutor", after: clean });
    revalidatePath("/studio/settings");
  });
}

// ═══ Student promotions (admin) ═════════════════════════════════════════════
const promotionInput = z.object({
  id: z.guid().nullable(),
  name: z.string().trim().min(1, "Give the promotion a name").max(120),
  domains: z.string().max(20000),
  courseIds: z.array(z.guid()).min(1, "Pick at least one course").max(500),
  startsAt: z.iso.datetime({ offset: true }),
  endsAt: z.iso.datetime({ offset: true }),
  active: z.boolean(),
  /** null = free until endsAt; otherwise free for this long from each student's claim. */
  accessPeriod: z.object({ value: z.number().int().min(1).max(1000), unit: z.enum(PERIOD_UNITS) }).nullable(),
});
export type PromotionInput = z.input<typeof promotionInput>;

function revalidatePromotions() {
  revalidatePath("/studio/promotions");
  revalidatePath("/courses", "layout");
}

export async function savePromotion(input: PromotionInput): Promise<ActionResult<{ id: string }>> {
  return guard(async () => {
    const viewer = await requireAdmin();
    const clean = promotionInput.parse(input);
    const { domains, invalid } = parseDomainList(clean.domains);
    if (invalid.length) throw new StudioError(`Not an email domain: ${invalid.slice(0, 5).join(", ")}`);
    if (!domains.length) throw new StudioError("Add at least one college email domain, e.g. @iitb.ac.in");
    if (domains.length > 200) throw new StudioError("At most 200 domains per promotion");
    if (new Date(clean.endsAt) <= new Date(clean.startsAt)) throw new StudioError("The end must be after the start");

    const admin = createAdminClient();
    const { count } = await admin.from("courses").select("id", { count: "exact", head: true }).in("id", clean.courseIds);
    if (count !== clean.courseIds.length) throw new StudioError("One of the selected courses no longer exists");

    const row = {
      name: clean.name,
      email_domains: domains,
      starts_at: clean.startsAt,
      ends_at: clean.endsAt,
      active: clean.active,
      access_period_value: clean.accessPeriod?.value ?? null,
      access_period_unit: clean.accessPeriod?.unit ?? null,
    };
    let id = clean.id;
    let before: unknown = null;
    if (id) {
      const { data: prev } = await admin.from("promotions").select("*").eq("id", id).maybeSingle();
      if (!prev) throw new StudioError("Promotion not found");
      before = prev;
      const { error } = await admin.from("promotions").update(row).eq("id", id);
      if (error) throw new StudioError(error.message);
      const { error: delError } = await admin.from("promotion_courses").delete().eq("promotion_id", id).not("course_id", "in", `(${clean.courseIds.join(",")})`);
      if (delError) throw new StudioError(delError.message);
    } else {
      const { data, error } = await admin.from("promotions").insert({ ...row, created_by: viewer.user.id }).select("id").single<{ id: string }>();
      if (error || !data) throw new StudioError(error?.message ?? "Could not create the promotion");
      id = data.id;
    }
    const { error: linkError } = await admin
      .from("promotion_courses")
      .upsert(clean.courseIds.map((course_id) => ({ promotion_id: id, course_id })), { onConflict: "promotion_id,course_id", ignoreDuplicates: true });
    if (linkError) throw new StudioError(linkError.message);

    await audit({ actorId: viewer.user.id, action: clean.id ? "promotion.update" : "promotion.create", resourceType: "promotion", resourceId: id, before, after: { ...row, course_ids: clean.courseIds } });
    revalidatePromotions();
    return { id: id! };
  });
}

export async function setPromotionActive(promotionId: string, active: boolean): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireAdmin();
    const id = z.guid().parse(promotionId);
    const { error } = await createAdminClient().from("promotions").update({ active: z.boolean().parse(active) }).eq("id", id);
    if (error) throw new StudioError(error.message);
    await audit({ actorId: viewer.user.id, action: active ? "promotion.resume" : "promotion.pause", resourceType: "promotion", resourceId: id });
    revalidatePromotions();
  });
}

export async function deletePromotion(promotionId: string): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireAdmin();
    const id = z.guid().parse(promotionId);
    const admin = createAdminClient();
    const { data: before } = await admin.from("promotions").select("*").eq("id", id).maybeSingle();
    const { error } = await admin.from("promotions").delete().eq("id", id);
    if (error) throw new StudioError(error.message);
    await audit({ actorId: viewer.user.id, action: "promotion.delete", resourceType: "promotion", resourceId: id, before });
    revalidatePromotions();
  });
}

// ═══ Student verification requests (admin) ══════════════════════════════════
const approveInput = z.object({
  requestId: z.guid(),
  courseIds: z.array(z.guid()).min(1, "Pick at least one course").max(500),
  /** Fixed mode: access ends here. Period mode: the student can claim until here. */
  endsAt: z.iso.datetime({ offset: true }),
  /** null = fixed end date (courses unlock now); otherwise free for this long from each claim. */
  accessPeriod: z.object({ value: z.number().int().min(1).max(1000), unit: z.enum(PERIOD_UNITS) }).nullable(),
  note: z.string().trim().max(500),
});

export async function approveStudentRequest(input: z.input<typeof approveInput>): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireAdmin();
    const clean = approveInput.parse(input);
    const endsAt = new Date(clean.endsAt);
    if (endsAt.getTime() <= Date.now()) throw new StudioError(clean.accessPeriod ? "The claim deadline must be in the future" : "The free period must end in the future");
    const period = clean.accessPeriod;
    const admin = createAdminClient();
    const { count } = await admin.from("courses").select("id", { count: "exact", head: true }).in("id", clean.courseIds);
    if (count !== clean.courseIds.length) throw new StudioError("One of the selected courses no longer exists");

    // Claim the request first so two admins can't approve it twice.
    const { data: request, error } = await admin
      .from("student_verification_requests")
      .update({
        status: "approved",
        granted_course_ids: clean.courseIds,
        access_ends_at: period ? null : endsAt.toISOString(),
        access_period_value: period?.value ?? null,
        access_period_unit: period?.unit ?? null,
        claim_deadline: period ? endsAt.toISOString() : null,
        review_note: clean.note || null,
        reviewed_by: viewer.user.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", clean.requestId)
      .eq("status", "pending")
      .select("id, user_id, college_name")
      .maybeSingle<{ id: string; user_id: string; college_name: string }>();
    if (error) throw new StudioError(error.message);
    if (!request) throw new StudioError("This request was already reviewed");

    // Period mode: nothing is granted yet; the student claims each course (src/lib/claims.ts).
    const rows = (period ? [] : clean.courseIds).map((course_id) => ({
      user_id: request.user_id,
      scope_type: "course",
      course_id,
      source: "student_verification",
      ends_at: endsAt.toISOString(),
      note: `Student verification · ${request.college_name}`.slice(0, 200),
      granted_by: viewer.user.id,
      student_request_id: request.id,
    }));
    const { error: grantError } = rows.length ? await admin.from("entitlements").insert(rows) : { error: null };
    if (grantError) {
      await admin.from("student_verification_requests").update({ status: "pending", reviewed_by: null, reviewed_at: null }).eq("id", request.id);
      throw new StudioError(grantError.message);
    }
    if (!period) for (const courseId of clean.courseIds) await enroll(request.user_id, courseId, "student_verification");

    // Remember the choice as the default for the next approval.
    const days = Math.max(1, Math.round((endsAt.getTime() - Date.now()) / 86_400_000));
    await saveAppSetting("student_verification", { courseIds: clean.courseIds, days, period }, viewer.user.id);
    await audit({ actorId: viewer.user.id, action: "student_request.approve", resourceType: "student_request", resourceId: request.id, after: { course_ids: clean.courseIds, ends_at: endsAt.toISOString(), period } });
    revalidatePath("/studio/student-requests");
    revalidatePath("/studio/learners");
    revalidatePath("/student");
  });
}

export async function rejectStudentRequest(requestId: string, note: string): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireAdmin();
    const id = z.guid().parse(requestId);
    const reason = z.string().trim().min(1, "Tell the student why, so they can fix it").max(500).parse(note);
    const { data, error } = await createAdminClient()
      .from("student_verification_requests")
      .update({ status: "rejected", review_note: reason, reviewed_by: viewer.user.id, reviewed_at: new Date().toISOString() })
      .eq("id", id)
      .eq("status", "pending")
      .select("id")
      .maybeSingle();
    if (error) throw new StudioError(error.message);
    if (!data) throw new StudioError("This request was already reviewed");
    await audit({ actorId: viewer.user.id, action: "student_request.reject", resourceType: "student_request", resourceId: id, after: { note: reason } });
    revalidatePath("/studio/student-requests");
    revalidatePath("/student");
  });
}

export async function revokeStudentRequest(requestId: string): Promise<ActionResult> {
  return guard(async () => {
    const viewer = await requireAdmin();
    const id = z.guid().parse(requestId);
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("student_verification_requests")
      .update({ status: "revoked", reviewed_by: viewer.user.id, reviewed_at: new Date().toISOString() })
      .eq("id", id)
      .eq("status", "approved")
      .select("id")
      .maybeSingle();
    if (error) throw new StudioError(error.message);
    if (!data) throw new StudioError("Only approved requests can be revoked");
    const { error: revokeError } = await admin.from("entitlements").update({ status: "revoked" }).eq("student_request_id", id).eq("status", "active");
    if (revokeError) throw new StudioError(revokeError.message);
    await audit({ actorId: viewer.user.id, action: "student_request.revoke", resourceType: "student_request", resourceId: id });
    revalidatePath("/studio/student-requests");
    revalidatePath("/studio/learners");
    revalidatePath("/student");
  });
}
