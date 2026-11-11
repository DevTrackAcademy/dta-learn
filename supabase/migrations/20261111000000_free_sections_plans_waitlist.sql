-- ═══════════════════════════════════════════════════════════════════════════
-- 1. Free sections: the first two sections of every published course are open
--    to any signed-in learner, labs and quizzes included.
--    Mirrors FREE_SECTIONS_PER_COURSE in src/lib/free-access.ts. Change both together.
--    The app enforces this on the server (src/lib/access.ts → resolveItemAccess);
--    this keeps the row-level-security view of articles/quizzes in step with it.
-- ═══════════════════════════════════════════════════════════════════════════
create or replace function public.is_free_section_item(p_item uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.items i
    where i.id = p_item
      and i.section_id in (
        select s.id from public.sections s
        where s.course_id = i.course_id
        order by s.position
        limit 2
      )
  )
$$;

create or replace function public.can_access_item(p_item uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.items i
    join public.courses c on c.id = i.course_id
    where i.id = p_item
      and (
        public.is_staff()
        or (
          c.status = 'published'
          and (
            i.is_preview
            or (auth.uid() is not null and public.is_free_section_item(i.id))
            or public.has_course_access(c.id)
          )
        )
      )
  )
$$;

-- ═══════════════════════════════════════════════════════════════════════════
-- 2. All-access plans: one monthly AND one yearly plan may be on sale at once.
-- ═══════════════════════════════════════════════════════════════════════════
drop index if exists public.billing_plans_one_active;
create unique index billing_plans_one_active_per_interval on public.billing_plans (interval) where active;

-- ═══════════════════════════════════════════════════════════════════════════
-- 3. "Notify me" sign-ups for upcoming courses. Written only by the server
--    (service role); learners never read the list.
-- ═══════════════════════════════════════════════════════════════════════════
create table public.course_waitlist (
  id          uuid primary key default gen_random_uuid(),
  topic       text not null check (topic ~ '^[a-z0-9-]{2,40}$'),
  email       text not null check (char_length(email) between 3 and 254),
  user_id     uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  unique (topic, email)
);
create index course_waitlist_topic_idx on public.course_waitlist (topic, created_at desc);
alter table public.course_waitlist enable row level security;
create policy course_waitlist_admin_select on public.course_waitlist for select using (public.is_admin());
