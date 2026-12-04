-- ═══════════════════════════════════════════════════════════════════════════
-- Student promotions: selected courses are free, for a set time window, to
-- learners whose VERIFIED email ends in one of the promotion's domains
-- (e.g. iitb.ac.in matches a@iitb.ac.in and a@cse.iitb.ac.in).
--
-- Access is evaluated live (no entitlement rows), so editing, pausing or
-- ending a promotion takes effect immediately. Mirrors src/lib/promotions.ts
-- (matching) and src/lib/access.ts → getPromoGrant(). Change both together.
-- Written only by the server (service role) from Studio → Promotions.
-- ═══════════════════════════════════════════════════════════════════════════
create table public.promotions (
  id             uuid primary key default gen_random_uuid(),
  name           text not null check (char_length(name) between 1 and 120),
  email_domains  text[] not null check (cardinality(email_domains) between 1 and 200),
  starts_at      timestamptz not null,
  ends_at        timestamptz not null,
  active         boolean not null default true,
  created_by     uuid references public.profiles(id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  check (ends_at > starts_at)
);
create trigger promotions_touch before update on public.promotions
  for each row execute function public.touch_updated_at();

create table public.promotion_courses (
  promotion_id  uuid not null references public.promotions(id) on delete cascade,
  course_id     uuid not null references public.courses(id) on delete cascade,
  primary key (promotion_id, course_id)
);
create index promotion_courses_course_idx on public.promotion_courses (course_id);

alter table public.promotions         enable row level security;
alter table public.promotion_courses  enable row level security;
-- No policies: only the service role reads or writes these tables.

-- Exact domain or any subdomain of it. Domains are stored lowercase, without "@".
create or replace function public.email_domain_matches(p_email text, p_domains text[]) returns boolean
language sql immutable set search_path = public as $$
  select exists (
    select 1 from unnest(p_domains) d
    where lower(split_part(p_email, '@', 2)) = d
       or right(lower(split_part(p_email, '@', 2)), length(d) + 1) = '.' || d
  )
$$;

-- The signed-in user has a live promotion for the course.
create or replace function public.has_promo_access(p_course uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from auth.users u
    join public.promotion_courses pc on pc.course_id = p_course
    join public.promotions p on p.id = pc.promotion_id
    where u.id = auth.uid()
      and u.email_confirmed_at is not null
      and p.active
      and now() >= p.starts_at
      and now() < p.ends_at
      and public.email_domain_matches(u.email, p.email_domains)
  )
$$;

create or replace function public.has_course_access(p_course uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select
    public.is_staff()
    or exists (
      select 1 from public.courses c
      join public.enrollments e on e.course_id = c.id and e.user_id = auth.uid()
      where c.id = p_course and c.is_free
    )
    or exists (
      select 1 from public.entitlements en
      where en.user_id = auth.uid()
        and en.status = 'active'
        and now() >= en.starts_at
        and (en.ends_at is null or now() < en.ends_at)
        and (en.scope_type = 'catalog' or en.course_id = p_course)
    )
    or public.has_promo_access(p_course)
$$;
