/**
 * Seed demo content: lab specs from labs/<slug>/lab.yaml, demo animations from
 * content/interactives/<slug>/ and the courses in content/courses.ts.
 *
 *   npm run seed                    # create what's missing (safe to re-run)
 *   npm run seed -- --force         # delete and recreate the demo courses (learner progress on them is lost)
 *   npm run seed -- --sync-sessions # only add/update interactive-session items in courses that already
 *                                   # exist (and their animations); nothing else is touched
 *
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (read from .env.local).
 * Optional: SEED_OWNER_EMAIL — the instructor who owns the demo content.
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { parseLabYaml, type LabSpec } from "../src/lib/labs/spec";
import { estimateReadingMinutes, parseBlocks } from "../src/lib/blocks/schema";
import { codeFilesSchema, packagesSchema, propsSchema } from "../src/lib/interactives/document";
import { parseScenes, sessionSettingsSchema } from "../src/lib/sessions/schema";
import { courses, type SeedCourse } from "../content/courses";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first.");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });
const force = process.argv.includes("--force");
const syncSessions = process.argv.includes("--sync-sessions");

function check<T>(res: { data: T; error: { message: string } | null }, what: string): T {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  return res.data;
}

async function ownerId(): Promise<string | null> {
  const email = process.env.SEED_OWNER_EMAIL;
  if (!email) return null;
  const { data } = await db.from("profiles").select("id").eq("email", email).maybeSingle();
  if (!data) console.warn(`  ! SEED_OWNER_EMAIL ${email} has no profile yet (sign up first); content will have no owner.`);
  return (data as { id: string } | null)?.id ?? null;
}

async function imageIdFor(spec: LabSpec): Promise<string | null> {
  if (spec.runtime.type !== "terminal") return null;
  const [slug, version] = spec.runtime.image.split(":");
  let q = db.from("sandbox_images").select("id").eq("slug", slug);
  q = version ? q.eq("version", Number(version)) : q.order("version", { ascending: false });
  const { data } = await q.limit(1).maybeSingle();
  if (!data) throw new Error(`Sandbox image "${spec.runtime.image}" is not registered (run the migrations first).`);
  return (data as { id: string }).id;
}

async function seedLabs(owner: string | null): Promise<Map<string, string>> {
  const dir = path.join(process.cwd(), "labs");
  const slugs = (await readdir(dir, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);
  const ids = new Map<string, string>();

  for (const slug of slugs) {
    const yaml = await readFile(path.join(dir, slug, "lab.yaml"), "utf8");
    const parsed = parseLabYaml(yaml);
    if (!parsed.ok) throw new Error(`labs/${slug}/lab.yaml is invalid:\n  ${parsed.errors.join("\n  ")}`);
    const spec = parsed.spec;
    if (spec.metadata.slug !== slug) throw new Error(`labs/${slug}: metadata.slug must equal the folder name`);

    let { data: lab } = await db.from("labs").select("id, current_version_id").eq("slug", slug).maybeSingle<{ id: string; current_version_id: string | null }>();
    if (!lab) {
      lab = check(
        await db.from("labs").insert({ slug, title: spec.metadata.title, runtime_type: spec.runtime.type, owner_id: owner }).select("id, current_version_id").single(),
        `insert lab ${slug}`,
      ) as { id: string; current_version_id: string | null };
    }
    const { data: latest } = await db.from("lab_versions").select("id, version, spec_yaml").eq("lab_id", lab.id).order("version", { ascending: false }).limit(1).maybeSingle<{ id: string; version: number; spec_yaml: string }>();

    if (latest && latest.spec_yaml === yaml) {
      console.log(`  = lab ${slug} v${latest.version} (unchanged)`);
    } else {
      const version = (latest?.version ?? 0) + 1;
      const row = check(
        await db
          .from("lab_versions")
          .insert({
            lab_id: lab.id,
            version,
            spec_yaml: yaml,
            spec,
            runtime_type: spec.runtime.type,
            language: spec.runtime.type === "compile" ? spec.runtime.language : null,
            sandbox_image_id: await imageIdFor(spec),
            created_by: owner,
          })
          .select("id")
          .single(),
        `insert lab version ${slug}`,
      ) as { id: string };
      check(await db.from("labs").update({ current_version_id: row.id, title: spec.metadata.title }).eq("id", lab.id), "set current version");
      console.log(`  + lab ${slug} v${version}`);
    }
    ids.set(slug, lab.id);
  }
  return ids;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function listFiles(dir: string, base = ""): Promise<string[]> {
  const out: string[] = [];
  for (const d of await readdir(path.join(dir, base), { withFileTypes: true })) {
    const rel = base ? `${base}/${d.name}` : d.name;
    if (d.isDirectory()) out.push(...(await listFiles(dir, rel)));
    else out.push(rel);
  }
  return out;
}

/**
 * Demo animations: content/interactives/<slug>/interactive.json (title, description,
 * entry, packages, tailwind, default_props, default_aspect) plus the page's files.
 * Seeded as Studio-written ("code") animations; a new version only when something changed.
 */
async function seedInteractives(owner: string | null): Promise<Map<string, string>> {
  const dir = path.join(process.cwd(), "content", "interactives");
  const ids = new Map<string, string>();
  const slugs = (await readdir(dir, { withFileTypes: true }).catch(() => [])).filter((d) => d.isDirectory()).map((d) => d.name);
  for (const slug of slugs) {
    const meta = JSON.parse(await readFile(path.join(dir, slug, "interactive.json"), "utf8")) as {
      title: string;
      description?: string;
      entry?: string;
      packages?: Record<string, string>;
      tailwind?: boolean;
      default_props?: Record<string, unknown>;
      default_aspect?: string;
    };
    const paths = (await listFiles(path.join(dir, slug))).filter((f) => f !== "interactive.json").sort();
    const files = codeFilesSchema.parse(await Promise.all(paths.map(async (f) => ({ path: f, content: await readFile(path.join(dir, slug, f), "utf8") }))));
    const version = {
      entry: meta.entry ?? "index.html",
      files,
      packages: packagesSchema.parse(meta.packages ?? {}),
      tailwind: meta.tailwind ?? false,
      default_props: propsSchema.parse(meta.default_props ?? {}),
      default_aspect: meta.default_aspect ?? null,
    };

    let { data: row } = await db.from("interactives").select("id, kind").eq("slug", slug).maybeSingle<{ id: string; kind: string }>();
    if (!row) {
      row = check(
        await db.from("interactives").insert({ slug, title: meta.title, description: meta.description ?? null, kind: "code", owner_id: owner }).select("id, kind").single(),
        `insert animation ${slug}`,
      ) as { id: string; kind: string };
    }
    if (row.kind !== "code") {
      console.log(`  = animation ${slug} is an uploaded bundle in the database; left alone`);
      ids.set(slug, row.id);
      continue;
    }
    const { data: latest } = await db
      .from("interactive_versions")
      .select("version, entry, files, packages, tailwind, default_props, default_aspect")
      .eq("interactive_id", row.id)
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle<typeof version & { version: number }>();
    const same =
      latest &&
      JSON.stringify([latest.entry, latest.files, latest.packages, latest.tailwind, latest.default_props, latest.default_aspect]) ===
        JSON.stringify([version.entry, version.files, version.packages, version.tailwind, version.default_props, version.default_aspect]);
    if (same) {
      console.log(`  = animation ${slug} v${latest.version} (unchanged)`);
    } else {
      const next = (latest?.version ?? 0) + 1;
      const v = check(
        await db.from("interactive_versions").insert({ ...version, interactive_id: row.id, version: next, created_by: owner }).select("id").single(),
        `insert animation version ${slug}`,
      ) as { id: string };
      check(await db.from("interactives").update({ current_version_id: v.id, title: meta.title, description: meta.description ?? null }).eq("id", row.id), "set current version");
      console.log(`  + animation ${slug} v${next}`);
    }
    ids.set(slug, row.id);
  }
  return ids;
}

/** Article blocks may name an animation by slug (content/interactives or one made in Studio). */
async function resolveInteractiveIds(blocks: { type: string; data: unknown }[], interactiveIds: Map<string, string>, where: string) {
  for (const b of blocks) {
    if (b.type !== "interactive") continue;
    const data = b.data as { interactive_id?: string };
    const ref = data.interactive_id ?? "";
    if (UUID.test(ref)) continue;
    let id = interactiveIds.get(ref);
    if (!id) {
      const { data: row } = await db.from("interactives").select("id").eq("slug", ref).maybeSingle<{ id: string }>();
      if (!row) throw new Error(`${where} uses unknown animation "${ref}" (create it in Studio → Animations or content/interactives/)`);
      id = row.id;
      interactiveIds.set(ref, id);
    }
    data.interactive_id = id;
  }
}

type SeedSession = Extract<SeedCourse["sections"][number]["items"][number], { kind: "session" }>;

/** A session's scenes with animation slugs resolved and blocks given ids, validated. */
async function sessionRow(it: SeedSession, interactiveIds: Map<string, string>) {
  // Scenes name animations by slug; explain scenes hold article-style blocks.
  const scenes = structuredClone(it.scenes) as Record<string, unknown>[];
  for (const [si, scene] of scenes.entries()) {
    if (scene.type === "interactive") await resolveInteractiveIds([{ type: "interactive", data: scene }], interactiveIds, `Session "${it.title}" scene ${si + 1}`);
    if (scene.type === "explain" && Array.isArray(scene.blocks)) {
      const blocks = (scene.blocks as { type: string; data: unknown }[]).map((b, bi) => ({ ...b, data: { ...(b.data as object) }, id: `b${bi + 1}`, v: 1 }));
      await resolveInteractiveIds(blocks, interactiveIds, `Session "${it.title}" scene ${si + 1}`);
      scene.blocks = blocks;
    }
  }
  const parsed = parseScenes(scenes);
  if (parsed.errors.length) throw new Error(`Session "${it.title}": ${parsed.errors.join("; ")}`);
  return { scenes: parsed.scenes, settings: sessionSettingsSchema.parse(it.settings ?? {}) };
}

/**
 * --sync-sessions: bring a course that's already in the database up to date with
 * the session items in its seed, without recreating it. Existing sessions (matched
 * by section + title) get their scenes updated; new ones are inserted just before
 * the item that follows them in the seed (usually the section quiz). Other items,
 * enrollments and learner progress are left alone, and settings changed in Studio
 * (required, preview) are kept.
 */
async function syncCourseSessions(c: SeedCourse, interactiveIds: Map<string, string>) {
  const sessionsInSeed = c.sections.flatMap((s) => s.items.filter((i) => i.kind === "session"));
  if (!sessionsInSeed.length) return;
  const { data: course } = await db.from("courses").select("id").eq("slug", c.slug).maybeSingle<{ id: string }>();
  if (!course) {
    console.log(`  = course ${c.slug} isn't in the database yet; run npm run seed to create it`);
    return;
  }
  const { data: sections } = await db.from("sections").select("id, title").eq("course_id", course.id);
  for (const s of c.sections) {
    if (!s.items.some((i) => i.kind === "session")) continue;
    const section = ((sections ?? []) as { id: string; title: string }[]).find((x) => x.title === s.title);
    if (!section) {
      console.warn(`  ! ${c.slug}: no section titled "${s.title}" (renamed in Studio?); its sessions were skipped`);
      continue;
    }
    for (const [ii, it] of s.items.entries()) {
      if (it.kind !== "session") continue;
      const { data: rows } = await db.from("items").select("id, kind, title, position").eq("section_id", section.id).order("position");
      const items = (rows ?? []) as { id: string; kind: string; title: string; position: number }[];
      const row = await sessionRow(it, interactiveIds);
      const found = items.find((x) => x.kind === "session" && x.title === it.title);
      if (found) {
        check(await db.from("sessions").upsert({ item_id: found.id, ...row }), "update session");
        check(await db.from("items").update({ summary: it.summary ?? null, estimated_minutes: it.minutes ?? null }).eq("id", found.id), "update session item");
        console.log(`  ~ ${c.slug} › ${it.title} (scenes updated)`);
        continue;
      }
      // Insert before the next seed item that exists in this section (e.g. the quiz), else at the end.
      const later = s.items.slice(ii + 1);
      const anchor = items.find((x) => later.some((l) => l.kind === x.kind && l.title === x.title));
      const at = anchor ? items.indexOf(anchor) : items.length;
      const item = check(
        await db
          .from("items")
          .insert({
            course_id: course.id,
            section_id: section.id,
            kind: "session",
            title: it.title,
            summary: it.summary ?? null,
            position: items.length,
            required: it.required ?? true,
            is_preview: Boolean(it.preview),
            estimated_minutes: it.minutes ?? null,
          })
          .select("id")
          .single(),
        "insert session item",
      ) as { id: string };
      check(await db.from("sessions").insert({ item_id: item.id, ...row }), "insert session");
      const order = [...items.map((x) => x.id)];
      order.splice(at, 0, item.id);
      for (const [pos, id] of order.entries()) {
        const before = items.find((x) => x.id === id)?.position;
        if (before !== pos) check(await db.from("items").update({ position: pos }).eq("id", id), "reorder items");
      }
      console.log(`  + ${c.slug} › ${s.title} › ${it.title}`);
    }
  }
}

/** Interactive sessions need their migration; a course that uses them is skipped (not half-created) without it. */
let sessionsReady: boolean | null = null;
async function sessionsTableExists(): Promise<boolean> {
  if (sessionsReady === null) sessionsReady = !(await db.from("sessions").select("item_id").limit(1)).error;
  return sessionsReady;
}

async function seedCourse(c: SeedCourse, labIds: Map<string, string>, interactiveIds: Map<string, string>, owner: string | null) {
  if (c.sections.some((s) => s.items.some((i) => i.kind === "session")) && !(await sessionsTableExists())) {
    console.warn(`  ! course ${c.slug} skipped: it has interactive sessions; run supabase/migrations/20261104000000_interactive_sessions.sql first`);
    return;
  }
  const { data: existing } = await db.from("courses").select("id").eq("slug", c.slug).maybeSingle<{ id: string }>();
  if (existing && !force) {
    console.log(`  = course ${c.slug} exists (use --force to recreate)`);
    return;
  }
  if (existing) check(await db.from("courses").delete().eq("id", existing.id), "delete course");

  const course = check(
    await db
      .from("courses")
      .insert({
        slug: c.slug,
        title: c.title,
        subtitle: c.subtitle,
        description: c.description.trim(),
        level: c.level,
        tags: c.tags,
        skills: c.skills,
        estimated_hours: c.hours,
        is_free: c.isFree,
        price_paise: c.isFree ? null : c.pricePaise ?? null,
        status: "published",
        published_at: new Date().toISOString(),
        owner_id: owner,
      })
      .select("id")
      .single(),
    `insert course ${c.slug}`,
  ) as { id: string };

  for (const [si, s] of c.sections.entries()) {
    const section = check(
      await db.from("sections").insert({ course_id: course.id, title: s.title, description: s.description ?? null, position: si }).select("id").single(),
      "insert section",
    ) as { id: string };

    for (const [ii, it] of s.items.entries()) {
      const labId = it.kind === "lab" ? labIds.get(it.lab) : null;
      if (it.kind === "lab" && !labId) throw new Error(`Course ${c.slug} references unknown lab "${it.lab}"`);
      const item = check(
        await db
          .from("items")
          .insert({
            course_id: course.id,
            section_id: section.id,
            kind: it.kind,
            title: it.title,
            summary: it.summary ?? null,
            position: ii,
            required: it.kind === "lab" || it.kind === "session" ? it.required ?? true : true,
            is_preview: "preview" in it ? Boolean(it.preview) : false,
            estimated_minutes: "minutes" in it ? it.minutes ?? null : null,
            lab_id: labId ?? null,
          })
          .select("id")
          .single(),
        "insert item",
      ) as { id: string };

      if (it.kind === "article") {
        const blocks = it.blocks.map((b, bi) => ({ ...b, data: { ...b.data }, id: `b${bi + 1}`, v: 1 }));
        await resolveInteractiveIds(blocks, interactiveIds, `Article "${it.title}"`);
        const parsed = parseBlocks(blocks);
        if (parsed.errors.length) throw new Error(`Article "${it.title}": ${parsed.errors.join("; ")}`);
        check(await db.from("articles").insert({ item_id: item.id, blocks: parsed.blocks, reading_minutes: estimateReadingMinutes(parsed.blocks) }), "insert article");
      }

      if (it.kind === "session") {
        check(await db.from("sessions").insert({ item_id: item.id, ...(await sessionRow(it, interactiveIds)) }), "insert session");
      }

      if (it.kind === "quiz") {
        check(
          await db.from("quizzes").insert({
            item_id: item.id,
            pass_score: it.passScore ?? 70,
            shuffle_questions: it.shuffle ?? false,
            max_attempts: it.maxAttempts ?? null,
            show_answers: it.showAnswers ?? true,
          }),
          "insert quiz",
        );
        for (const [qi, q] of it.questions.entries()) {
          const options = q.type === "single" || q.type === "multiple" ? q.options.map((text, oi) => ({ id: String.fromCharCode(97 + oi), text })) : [];
          const question = check(
            await db
              .from("questions")
              .insert({ item_id: item.id, position: qi, type: q.type, prompt: q.prompt, code: q.code ?? null, code_language: q.codeLanguage ?? null, options })
              .select("id")
              .single(),
            "insert question",
          ) as { id: string };
          const answer =
            "correct" in q
              ? { correct: q.correct.map((i) => options[i].id) }
              : { accepted: q.accepted, caseSensitive: q.caseSensitive ?? false };
          check(await db.from("question_keys").insert({ question_id: question.id, answer, explanation: q.explanation ?? null }), "insert answer key");
        }
      }
    }
  }
  console.log(`  + course ${c.slug}`);
}

async function main() {
  if (syncSessions) {
    console.log("Syncing interactive sessions into existing courses…");
    if (!(await sessionsTableExists())) throw new Error("Run supabase/migrations/20261104000000_interactive_sessions.sql first.");
    const owner = await ownerId();
    console.log("Animations:");
    const interactiveIds = await seedInteractives(owner);
    console.log("Sessions:");
    for (const c of courses) await syncCourseSessions(c, interactiveIds);
    console.log("Done.");
    return;
  }
  console.log("Seeding DevTrackAcademy Learn demo content…");
  const owner = await ownerId();
  console.log("Labs:");
  const labIds = await seedLabs(owner);
  console.log("Animations:");
  const interactiveIds = await seedInteractives(owner);
  console.log("Courses:");
  for (const c of courses) await seedCourse(c, labIds, interactiveIds, owner);
  console.log("Done.");
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
