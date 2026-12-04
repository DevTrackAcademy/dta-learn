-- ═══════════════════════════════════════════════════════════════════════════
-- "Free for N days / weeks / months from when the student claims the course".
--
-- Promotions and student-verification approvals can now give access either
--   • until a fixed date (as before), or
--   • for a period counted from the moment the student clicks "Claim free"
--     on a course (claimed 1 Jan 2027 + 2 months → free until 1 Mar 2027).
-- In period mode the promotion window (or the approval's claim_deadline) is
-- only when students may CLAIM; each claim writes a course entitlement whose
-- ends_at is claim time + period. A course can be claimed once per promotion
-- or approval, so claiming again can't extend it.
-- Period maths: src/lib/promotions.ts → addPeriod(). Claim: src/lib/claims.ts.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── promotions ──────────────────────────────────────────────────────────────
alter table public.promotions
  add column access_period_value int check (access_period_value between 1 and 1000),
  add column access_period_unit  text check (access_period_unit in ('days', 'weeks', 'months')),
  add constraint promotions_period_both check ((access_period_value is null) = (access_period_unit is null));

-- Only fixed-date promotions grant access live; period promotions grant it through claims.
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
      and p.access_period_value is null
      and now() >= p.starts_at
      and now() < p.ends_at
      and public.email_domain_matches(u.email, p.email_domains)
  )
$$;

-- ── student verification approvals ──────────────────────────────────────────
alter table public.student_verification_requests
  add column access_period_value int check (access_period_value between 1 and 1000),
  add column access_period_unit  text check (access_period_unit in ('days', 'weeks', 'months')),
  -- Period mode: the student may claim the granted courses until this time.
  add column claim_deadline timestamptz,
  add constraint student_requests_period_both check ((access_period_value is null) = (access_period_unit is null));

-- ── claims are entitlements ─────────────────────────────────────────────────
alter table public.entitlements drop constraint if exists entitlements_source_check;
alter table public.entitlements add constraint entitlements_source_check
  check (source in ('free', 'purchase', 'subscription', 'admin_grant', 'coupon_grant', 'org_seat', 'student_verification', 'promotion'));
alter table public.entitlements
  add column promotion_id uuid references public.promotions(id) on delete set null;
-- One claim per learner per course per promotion / approval.
create unique index entitlements_one_promo_claim on public.entitlements (user_id, promotion_id, course_id) where promotion_id is not null;
create unique index entitlements_one_student_claim on public.entitlements (student_request_id, course_id) where student_request_id is not null;
