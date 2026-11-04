-- ═══════════════════════════════════════════════════════════════════════════
-- Interactive sessions: a fourth course item kind ("session") made of scenes.
-- Each scene is usually an interactive animation from the Studio library,
-- with author-written instructions, hints, feedback per outcome and a
-- takeaway. See plan.md and course-design.md §8.6.
--
-- Additive only: articles, labs and quizzes are untouched. The one change to
-- an existing table widens the items.kind check so 'session' is allowed.
-- Safe to run more than once.
-- ═══════════════════════════════════════════════════════════════════════════

-- 1. Allow the new item kind.
alter table public.items drop constraint if exists items_kind_check;
alter table public.items add constraint items_kind_check
  check (kind in ('article', 'lab', 'quiz', 'session'));

-- 2. Session content: one row per session item (like articles and quizzes).
--    scenes    [{ id, type: "interactive" | "explain" | "check", … }]
--              validated by src/lib/sessions/schema.ts. `check` answer keys live
--              here too and are stripped before anything reaches the browser.
--    settings  { allowSkip, completion: "required_scenes" | "all_scenes", celebrate }
create table if not exists public.sessions (
  item_id     uuid primary key references public.items(id) on delete cascade,
  scenes      jsonb not null default '[]',
  settings    jsonb not null default '{}',
  updated_at  timestamptz not null default now()
);
drop trigger if exists sessions_touch on public.sessions;
create trigger sessions_touch before update on public.sessions
  for each row execute function public.touch_updated_at();

-- 3. Per-learner state, so a session resumes where they left off.
--    scene_states { "<sceneId>": { status, attempts, wrong, hintsUsed, outcomes, firstTry, state, completedAt } }
--    Completion itself is still recorded in item_progress by completeItem().
create table if not exists public.session_progress (
  user_id        uuid not null references public.profiles(id) on delete cascade,
  item_id        uuid not null references public.items(id) on delete cascade,
  course_id      uuid not null references public.courses(id) on delete cascade,
  current_scene  text,
  scene_states   jsonb not null default '{}',
  started_at     timestamptz not null default now(),
  completed_at   timestamptz,
  updated_at     timestamptz not null default now(),
  primary key (user_id, item_id)
);
create index if not exists session_progress_item_idx on public.session_progress (item_id);
drop trigger if exists session_progress_touch on public.session_progress;
create trigger session_progress_touch before update on public.session_progress
  for each row execute function public.touch_updated_at();

-- Service role only for content (like articles); learners may read their own progress.
alter table public.sessions          enable row level security;
alter table public.session_progress  enable row level security;
drop policy if exists session_progress_select on public.session_progress;
create policy session_progress_select on public.session_progress
  for select using (user_id = auth.uid() or public.is_staff());
