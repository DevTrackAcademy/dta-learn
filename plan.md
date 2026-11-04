# Interactive Sessions: implementation plan

Plan for the "learn by doing" experience described in [learnbydoing.md](learnbydoing.md): a new kind of course item, built on the existing interactive animations system, added without changing how articles, labs or quizzes work today.

---

## 1. Is it possible?

Yes. About half of what it needs is already in the codebase.

| Need from learnbydoing.md | What already exists | Gap |
| --- | --- | --- |
| No fixed templates. Any concept can be any experience. | **Interactive animations** ([course-design.md §8.4](course-design.md)): arbitrary HTML/CSS/JS (`code`) or any built bundle (`bundle`), stored as data, versioned, edited in Studio → Animations, with no deploy needed. | None. This is the foundation. |
| Rich animations | npm packages through an import map (`motion`, GSAP, d3, three, p5…), Tailwind, uploaded Vite builds | A shared look and helpers, so sessions feel consistent (§6). |
| Safe to run author code | Sandboxed iframe with an opaque origin ([interactive-block.tsx](src/components/interactives/interactive-block.tsx)), served by [/embed/interactives](src/app/embed/interactives/[id]/[[...path]]/route.ts) | None |
| Page ↔ interaction communication | Bridge in [document.ts](src/lib/interactives/document.ts): `DTA.props`, `DTA.onProps`, auto-resize | The bridge only sends props in and height out. It needs **events out** (attempt, complete, progress, save) and **state in** (restore, hint). |
| Progressive, multi-step experience | Articles stack blocks; quizzes have steps | A **step-by-step player** (scene → scene, gated progress, transitions). |
| Feedback that explains mistakes | Quiz explanations per question | **Feedback per outcome**: the interaction reports *what* the learner did, and the author's explanation and hint for that outcome are shown. |
| Progress, completion, certificates | `item_progress`, `completeItem()` with `evidence: server/client/self`, course completion and certificates ([progress.ts](src/lib/progress.ts)) | A new item kind that plugs into this. |
| Sense of achievement | Course completion, certificates | A completion screen per session: takeaways, concepts mastered, where to improve. |
| Authoring | Studio course editor, article block editor, animation editor with live preview | A session editor (scene list + feedback editor). |
| Content as code | `npm run seed`, `content/interactives/<slug>/`, Markdown `::interactive[slug]` directive | A `kind: "session"` seed item. |

**Conclusion:** add one new item kind, **`session`**, whose content is an ordered list of **scenes**. Each scene is usually an existing interactive animation, plus author-written instructions, feedback, hints and a takeaway. The interactive decides *what the experience is*. The platform supplies everything around it: the stage, progress, feedback, hints, saving, completion and rewards. This keeps the "concept decides the experience" rule from learnbydoing.md, because the platform never limits what a scene can be.

---

## 2. Principles for not disrupting the project

1. **Only add, never change.** No existing table, column, route, block type or component changes behaviour. The one schema edit widens the `items.kind` check constraint.
2. **Bridge v1 stays the same.** `DTA.props`, `DTA.onProps` and `DTA.resize` keep working exactly as they do now. The new API lives under `DTA.session.*` and does nothing when an animation is embedded in an article. The same animation then works in both places, so existing animations need no edits.
3. **The new kind is isolated.** Session code lives in its own folders (`src/lib/sessions/`, `src/components/session/`, `src/app/api/sessions/`). Shared files only get a new `case "session"` branch.
4. **Feature flag.** A `sessions.enabled` setting (in the existing settings store, [settings.ts](src/lib/settings.ts)) hides "Add interactive session" in Studio until you turn it on. Learners only see sessions that authors have added.
5. **Ship in phases.** Each phase below can be merged and deployed on its own, and each leaves the app working.

---

## 3. Concepts and vocabulary

- **Interactive session**: a course item (`items.kind = 'session'`), shown in the outline like an article, lab or quiz. Label: "Interactive". (The name `interactive` is already taken by animations, so the kind is `session`.)
- **Scene**: one step of a session. Types:
  - `interactive`: an animation from the library, shown on a large stage. This is the main type.
  - `explain`: a short piece of content made from the existing article blocks (Markdown, image, video, callout, even an inline interactive). Use it sparingly, between hands-on scenes.
  - `check`: one quick question rendered natively (reuses the quiz question shapes), with **feedback per option** so each wrong choice can name its misconception.
- **Outcome**: a short key the interaction reports, such as `"correct"`, `"merged-wrong-way"` or `"off-by-one"`. The author attaches feedback (Markdown, tone, hint) to each key in Studio. The code reports *what happened*, and editable text explains *why*. Authors can rewrite explanations without touching code.
- **Concept tag**: an optional label on a scene (such as "fast-forward"). The completion screen groups results by concept: "understood" vs "worth revisiting".

---

## 4. Data model (one new migration)

`supabase/migrations/20261104000000_interactive_sessions.sql`

```sql
-- 1. Allow the new item kind (the inline check is named items_kind_check; confirm with \d items).
alter table public.items drop constraint items_kind_check;
alter table public.items add constraint items_kind_check
  check (kind in ('article', 'lab', 'quiz', 'session'));

-- 2. Session content: one row per session item (like articles / quizzes).
create table public.sessions (
  item_id     uuid primary key references public.items(id) on delete cascade,
  scenes      jsonb not null default '[]',   -- validated by src/lib/sessions/schema.ts
  settings    jsonb not null default '{}',   -- { allowSkip, completion: "required_scenes" | "all_scenes", celebrate }
  updated_at  timestamptz not null default now()
);

-- 3. Per-learner state, so a session resumes where they left off.
create table public.session_progress (
  user_id        uuid not null references public.profiles(id) on delete cascade,
  item_id        uuid not null references public.items(id) on delete cascade,
  course_id      uuid not null references public.courses(id) on delete cascade,
  current_scene  text,
  scene_states   jsonb not null default '{}',
  -- { "<sceneId>": { status: "seen"|"completed", attempts, hintsUsed, outcomes: [..], score, state } }
  started_at     timestamptz not null default now(),
  completed_at   timestamptz,
  updated_at     timestamptz not null default now(),
  primary key (user_id, item_id)
);

alter table public.sessions          enable row level security;  -- service role only, like articles
alter table public.session_progress  enable row level security;
create policy session_progress_select on public.session_progress
  for select using (user_id = auth.uid() or public.is_staff());
```

Completion still goes through the existing `item_progress` and `completeItem()`, so the course percentage, dashboard, course completion and certificates work with no changes. `session_progress` only holds the detailed per-scene state.

Add `Session` and `SessionProgress` interfaces to [types.ts](src/lib/types.ts), and `"session"` to `ItemKind`.

---

## 5. Scene schema

`src/lib/sessions/schema.ts` (zod, mirrors [blocks/schema.ts](src/lib/blocks/schema.ts)):

```ts
const feedback = z.object({
  tone: z.enum(["correct", "incorrect", "neutral"]),
  md: z.string(),                    // why it works / what went wrong
  hint: z.string().optional(),       // nudge toward the right idea
});

const base = {
  id: z.string().min(1),
  title: z.string().optional(),
  prompt_md: z.string().optional(),  // one or two lines: what to do (kept short on purpose)
  required: z.boolean().default(true),
  concept: z.string().optional(),
  takeaway_md: z.string().optional(),// shown on the completion screen
  hints: z.array(z.string()).default([]),  // progressive hints, revealed one by one
  feedback: z.record(z.string(), feedback).default({}), // outcome key → feedback
};

export const sceneSchema = z.discriminatedUnion("type", [
  z.object({ ...base, type: z.literal("interactive"),
    interactive_id: z.string().uuid(), props: z.record(z.string(), z.unknown()).default({}),
    layout: z.enum(["stage", "split"]).default("stage"),  // split = prompt left, stage right
    aspect: aspectSchema.optional(), height: z.number().int().min(160).max(2000).optional(),
    feedback_display: z.enum(["panel", "inline"]).default("panel"), // inline = animation renders its own
  }),
  z.object({ ...base, type: z.literal("explain"), blocks: z.array(blockSchema) }),
  z.object({ ...base, type: z.literal("check"),
    question: /* single | multiple | text, like SeedQuestion */,
    // per-option feedback keys: "opt:0", "opt:2" → feedback map above
  }),
]);
```

`check` answer keys are stored in the `scenes` JSON but **stripped before reaching the browser**. They are graded by `/api/sessions/.../check`, the same trust model as quizzes.

---

## 6. Bridge v2 (backward compatible) and the optional kit

### 6.1 Bridge additions ([document.ts](src/lib/interactives/document.ts))

These are added to the injected `BRIDGE` script. When the frame isn't inside a session player, `DTA.session.available` is `false` and every call does nothing.

```js
DTA.session.available            // true inside a session player
DTA.session.state                // state saved earlier for this scene (JSON, ≤ 16 KB), or null
DTA.session.save(state)          // persist scene state (debounced by the player)
DTA.session.attempt({ outcome, correct, detail })   // show feedback for `outcome`, count the attempt
DTA.session.progress(0.6)        // fill the scene's progress ring
DTA.session.complete({ outcome, score })            // scene done → unlocks Continue
DTA.session.onHint(fn)           // player asks the scene to show a hint visually (optional)
DTA.session.onReset(fn)          // learner pressed "Try again"
```

Messages, using the same `dta:` prefix and source-window matching as now:

| Direction | Message |
| --- | --- |
| page → frame | `dta:props` (exists), `dta:session-init { state, attempt, hintsUsed }`, `dta:hint { index }`, `dta:reset` |
| frame → page | `dta:ready`, `dta:resize` (both exist), `dta:save`, `dta:attempt`, `dta:progress`, `dta:complete` |

The page validates every inbound message with zod, caps sizes, and drops messages from any window other than the scene's own iframe. The current [interactive-block.tsx](src/components/interactives/interactive-block.tsx) ignores the new message types, so articles are unaffected.

Bridge v1 is one line of ES5 injected without shifting line numbers. Keep that format. Update [tests/interactive.test.ts](tests/interactive.test.ts) so it checks that v1 behaviour is unchanged.

### 6.2 Optional session kit (consistency without templates)

learnbydoing.md asks for "consistent interaction patterns" **and** "no predefined templates". The answer is a toolkit that authors **can** use and never **have** to.

- Served at `/embed/kit/v1/kit.js` and `kit.css`, immutable and versioned. Opt in from an animation with `<script type="module" src="/embed/kit/v1/kit.js">`, or add `"@dta/kit"` to the import map automatically when `packages` includes it.
- Contents:
  - **Design tokens** that match the site (ink borders, brut shadows, brand palette, Space Grotesk / Inter / JetBrains Mono through the self-hosted fonts), light and dark.
  - **Feedback motion**: `kit.celebrate(el)`, `kit.shake(el)`, `kit.pulse(el)`, `kit.highlight(el)`, all respecting `prefers-reduced-motion`.
  - **Primitives**: draggable, sortable list, snap-to-slot, slider with live readout, choice cards, toggle switch, step-through timeline (generalised from `tcp-handshake`), node/edge graph (generalised from `git-branch-graph`).
  - `kit.a11y`: keyboard handling for drag and sort, live-region announcements.
- It's a library, not a layout. A scene can use one primitive, all of them, or none.

---

## 7. Learner experience: the session player

Route: the existing [learn page](src/app/(app)/learn/[slug]/[itemId]/page.tsx) gets a `session` branch that renders `<SessionPlayer>`. No new route is needed, so the sidebar, access checks, prev/next and enrollment all keep working.

`src/components/session/`

| Component | Job |
| --- | --- |
| `session-player.tsx` | Client state machine: current scene, statuses, Continue / Back, resume, keyboard (←/→, Enter). Saves to the API with debouncing. |
| `scene-stage.tsx` | Large, focused stage. Wraps the existing `Frame` iframe logic (extract `Frame` from interactive-block.tsx into a shared file instead of copying it). Handles bridge v2 messages. |
| `session-progress.tsx` | Segmented progress bar (one segment per scene, filled by `DTA.session.progress`). It should not look like an exam timer. |
| `feedback-panel.tsx` | Slides up from the stage with the author's feedback for the reported outcome. Correct → "why it works". Incorrect → what went wrong, the hint, and "Try again". A neutral tone is used so mistakes don't feel like failure. |
| `hint-button.tsx` | Reveals `hints[]` one at a time and tells the scene (`dta:hint`) so it can highlight something on screen. |
| `check-scene.tsx` | Native rendering of a `check` scene (reuses QuizPlayer's option UI), with feedback per option. |
| `session-complete.tsx` | Completion screen: takeaways, concepts understood vs worth revisiting (from attempts, hints and outcomes per concept), a gentle stat ("solved 5 of 6 on the first try"), Replay, and Next item. It focuses on learning, not marks. |

UX details from learnbydoing.md:

- **Focus mode**: the learn sidebar collapses by default for sessions, and the stage uses the full `@container` width (the `wide`/`full` breakout logic already exists). Text around the stage is kept to a minimum.
- **Transitions**: scene-to-scene uses the View Transitions API, with a CSS fallback, and respects reduced motion.
- **Gating**: Continue unlocks when a `required` scene calls `complete()`. With `allowSkip`, learners can move ahead and the scene stays "not finished" on the completion screen.
- **Resume**: reopening a session goes to `current_scene`, and each iframe gets its saved `state`.
- **Mobile**: `split` layouts stack vertically, the stage keeps a minimum height (like the 18rem rule), and the feedback panel becomes a bottom sheet.
- **AI tutor**: the tutor ([context.ts](src/lib/ai/context.ts)) gets the current scene's prompt, hints and the learner's last outcome, so "why is this wrong?" gets an answer about the actual mistake. This comes in phase 4.

---

## 8. API (new, under `src/app/api/sessions/[itemId]/`)

All routes follow the pattern in the [complete route](src/app/api/items/[itemId]/complete/route.ts): `handle()`, `assertSameOrigin()`, `getViewer()`, `loadItemForViewer()`, and an enrollment check.

| Route | Purpose |
| --- | --- |
| `POST progress` | Upsert the `session_progress` scene state (`current_scene`, `scene_states[id]`). Size-capped and rate-limited. |
| `POST attempt` | Record an outcome (counts attempts, logs a `logEvent` for analytics). |
| `POST check` | Grade a `check` scene on the server. Returns correctness and the option's feedback. |
| `POST complete` | Verify the completion rule against `session_progress`, then call `completeItem(userId, item, { evidence, score })`. |

**Trust.** Results from an iframe come from the client, like terminal labs today, so `evidence: "client"`. A session made only of `check` scenes can be `"server"`. A score, if any, is the share of scenes completed without hints on the first try. This is informational and never blocks completion. This matches the existing evidence ranking in `completeItem()`.

Also update the [complete route](src/app/api/items/[itemId]/complete/route.ts) error message to say sessions complete on their own. That route already rejects anything that isn't an article, so behaviour is unchanged.

---

## 9. Studio authoring

| Change | Where |
| --- | --- |
| "Add interactive session" next to Article / Lab / Quiz (behind the flag) | [course-editor.tsx](src/components/studio/course-editor.tsx), `addItem()` in [studio/actions.ts](src/app/(app)/studio/actions.ts) (insert a `sessions` row like it does for articles and quizzes) |
| Session editor: scene list (add / reorder / delete), each with prompt, required, concept, hints, takeaway, and an **outcome → feedback** table | new `src/components/studio/session-editor.tsx`, rendered by [studio/items/[id]/page.tsx](src/app/(app)/studio/items/[id]/page.tsx) |
| Pick animations for scenes | reuse the animation picker from the article editor's interactive block |
| Edit `explain` scenes | reuse [article-editor.tsx](src/components/studio/article-editor.tsx) block editing for a scene's `blocks` |
| **Live preview** | Play the session in Studio with an in-memory store (no progress written). An outcome log shows every `DTA.session.*` call, so authors can see which outcome keys their code sends and which ones lack feedback ("2 outcomes with no feedback"). |
| "Used in" for animations | Extend the existing check so an animation used in a session can't be deleted ([actions.ts](src/app/(app)/studio/actions.ts) around the delete-interactive action). |
| Starter animation | A "Session starter" option in `STARTER_FILES` that shows `DTA.session.attempt` / `complete` and the kit. |

---

## 10. Content as code (seed)

- `SeedItem` in [content/courses.ts](content/courses.ts) gets `{ kind: "session"; title; summary?; minutes?; preview?; settings?; scenes: SeedScene[] }`, where `interactive_id` is an **animation slug**, resolved by the existing `resolveInteractiveIds()` logic in [scripts/seed.ts](scripts/seed.ts).
- Sessions can live as YAML next to a course (`content/github-foundations/sessions/merge-it.yaml`), loaded the same way `load-article.ts` loads Markdown. The `yaml` package is already a dependency.
- Example animations to build as session-ready versions: `content/interactives/merge-playground/` (from `git-branch-graph`), `content/interactives/staging-area-sorter/` (drag files between working dir / stage / repo).

---

## 11. Files touched outside the new folders

These are the only existing files that change. Each change is a new `case` or field, not new behaviour for current items.

| File | Change |
| --- | --- |
| [src/lib/types.ts](src/lib/types.ts) | `ItemKind` + `"session"`, new interfaces |
| [src/components/course/item-icon.tsx](src/components/course/item-icon.tsx) | `KIND_META.session`, icon (e.g. `Sparkles` / `MousePointerClick`) |
| [src/app/(app)/learn/[slug]/[itemId]/page.tsx](src/app/(app)/learn/[slug]/[itemId]/page.tsx) | `session` branch → `<SessionPlayer>`; Chip tone; tutor rule |
| [src/components/learn/learn-sidebar.tsx](src/components/learn/learn-sidebar.tsx) | Icon for the new kind; collapse by default for sessions |
| [src/app/(site)/courses/[slug]/page.tsx](src/app/(site)/courses/[slug]/page.tsx), [dashboard/page.tsx](src/app/(site)/dashboard/page.tsx) | Label and icon for the new kind |
| [src/lib/interactives/document.ts](src/lib/interactives/document.ts) | Bridge v2 additions (v1 unchanged) |
| [src/components/interactives/interactive-block.tsx](src/components/interactives/interactive-block.tsx) | Move `Frame` into a shared module (no behaviour change) |
| [src/app/(app)/studio/actions.ts](src/app/(app)/studio/actions.ts), [course-editor.tsx](src/components/studio/course-editor.tsx), [studio/items/[id]/page.tsx](src/app/(app)/studio/items/[id]/page.tsx) | Add / save / edit sessions |
| [src/app/api/ai/chat/route.ts](src/app/api/ai/chat/route.ts), [src/lib/ai/context.ts](src/lib/ai/context.ts), [tutor-chat.tsx](src/components/ai/tutor-chat.tsx) | Session context (phase 4) |
| [scripts/seed.ts](scripts/seed.ts), [content/courses.ts](content/courses.ts) | Seed sessions |
| [course-design.md](course-design.md) | New §8.6 "Interactive sessions" |

---

## 12. Phases

Each phase can be deployed on its own.

**Phase 0: groundwork (no visible change)**
- Read the Next 16 docs in `node_modules/next/dist/docs/` for route handlers, `after()`, async `params` and View Transitions before writing code (required by [AGENTS.md](AGENTS.md)).
- Migration, types, `src/lib/sessions/schema.ts` and tests.
- Move `Frame` into a shared module. Bridge v2, with tests showing v1 is unchanged.

**Phase 1: playable sessions (MVP)**
- `session` kind end to end: Studio "add" behind the flag, a basic JSON scene editor, the learn-page branch, `SessionPlayer` with `interactive` + `explain` scenes, progress, feedback panel, hints, resume, and completion through `completeItem()`.
- One real session in GitHub Foundations (e.g. "Merge it yourself" built from `git-branch-graph`) to prove the full flow.

**Phase 2: authoring and polish**
- Full session editor with outcome → feedback table, live preview and outcome log.
- `check` scenes with server grading.
- Completion screen with concepts and takeaways; transitions; mobile layouts; focus mode.

**Phase 3: the kit**
- `/embed/kit/v1`: tokens, feedback motion, primitives (drag/sort/slider/timeline/graph), accessibility helpers.
- Session starter template; 2–3 more example sessions that each use a different pattern (simulation, construction puzzle, decision scenario) to show there are no fixed templates.

**Phase 4: intelligence and insight**
- AI tutor aware of the scene and the learner's last outcome.
- Studio insights: per-scene completion, most frequent wrong outcomes (common misconceptions), hint usage, drop-off. Built from the `logEvent` data recorded by `attempt`.
- Light rewards: milestone badges per course section ("All sessions first-try"), always secondary to learning.

---

## 13. Testing

- **Vitest**: scene schema (valid/invalid), stripping answer keys from `check` scenes, bridge v1 unchanged plus v2 message shapes, completion rule evaluation, size caps.
- **Playwright** ([e2e/](e2e/)): `session-flow.spec.ts`. A learner opens a session, gets a scene wrong and sees the feedback and hint, gets it right, continues, reloads (resume), finishes, sees the completion screen, and the course progress goes up. A Studio flow creates a session and previews it.
- **Regression**: run the existing `learner-flow` and `studio-flow` specs plus `npm run typecheck` and `npm test` each phase, to confirm articles, labs and quizzes didn't change.

---

## 14. Risks and decisions

| Risk / decision | Approach |
| --- | --- |
| Learners can fake iframe-reported completion | Accepted, same as terminal labs (`evidence: "client"`). Use `check` scenes (server-graded) where it matters, such as before a certificate. |
| Authors write inconsistent or inaccessible interactions | The kit, the session starter, the Studio outcome log ("missing feedback"), and an accessibility checklist in course-design.md. |
| Heavy animations on low-end phones | Load only the current and next scene (lazy iframes), unmount past ones (their state is saved), and respect reduced motion. |
| Naming clash between "interactive" (animation) and "Interactive session" | Kind is `session` in code; the UI says "Interactive" for sessions and "Animation" in the Studio library, which Studio already calls Animations. |
| Scope creep | Phase 1 needs only `interactive` + `explain` scenes and bridge v2; everything else is additive later. |
