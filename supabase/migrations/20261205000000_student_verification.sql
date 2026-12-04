-- ═══════════════════════════════════════════════════════════════════════════
-- Student verification requests: for colleges that have no promotion, a
-- learner signed in with their (verified) college email applies with their
-- details; an admin reviews it in Studio → Student requests and, on approval,
-- picks the courses and how long they are free. Approval writes ordinary
-- course entitlements (source 'student_verification'), so access, expiry and
-- revocation work like every other grant.
-- Written only by the server (service role).
-- ═══════════════════════════════════════════════════════════════════════════
create table public.student_verification_requests (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.profiles(id) on delete cascade,
  full_name        text not null check (char_length(full_name) between 1 and 120),
  -- The account's verified email when the learner applied.
  college_email    citext not null,
  college_name     text not null check (char_length(college_name) between 2 and 200),
  college_address  text not null check (char_length(college_address) between 5 and 500),
  college_id       text not null check (char_length(college_id) between 2 and 64),
  phone            text not null check (phone ~ '^\+?[0-9]{7,15}$'),
  status           text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'revoked')),
  -- Set on approval: what was granted, until when.
  granted_course_ids uuid[] not null default '{}',
  access_ends_at   timestamptz,
  review_note      text check (char_length(review_note) <= 500),
  reviewed_by      uuid references public.profiles(id) on delete set null,
  reviewed_at      timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index student_requests_status_idx on public.student_verification_requests (status, created_at desc);
create index student_requests_user_idx on public.student_verification_requests (user_id, created_at desc);
-- At most one open request per learner.
create unique index student_requests_one_pending on public.student_verification_requests (user_id) where status = 'pending';
create trigger student_requests_touch before update on public.student_verification_requests
  for each row execute function public.touch_updated_at();

alter table public.student_verification_requests enable row level security;
create policy student_requests_select on public.student_verification_requests
  for select using (user_id = auth.uid() or public.is_admin());

-- Entitlements granted by an approval remember it, so revoking the approval revokes them.
alter table public.entitlements drop constraint if exists entitlements_source_check;
alter table public.entitlements add constraint entitlements_source_check
  check (source in ('free', 'purchase', 'subscription', 'admin_grant', 'coupon_grant', 'org_seat', 'student_verification'));
alter table public.entitlements
  add column student_request_id uuid references public.student_verification_requests(id) on delete set null;
create index entitlements_student_request_idx on public.entitlements (student_request_id) where student_request_id is not null;
