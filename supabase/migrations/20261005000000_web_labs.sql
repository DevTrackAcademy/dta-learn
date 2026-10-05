-- ═══════════════════════════════════════════════════════════════════════════
-- Web labs: a third lab runtime for HTML, CSS and JavaScript.
--
-- The learner edits several files in an IDE-style editor and sees the page
-- render live in a sandboxed iframe. Checks (DOM, computed CSS, console,
-- JS assertions) run in the browser and are recorded with source = client,
-- like terminal labs. Drafts reuse lab_attempts.draft.
-- ═══════════════════════════════════════════════════════════════════════════

alter table public.labs drop constraint if exists labs_runtime_type_check;
alter table public.labs
  add constraint labs_runtime_type_check check (runtime_type in ('terminal', 'compile', 'web'));

alter table public.lab_versions drop constraint if exists lab_versions_runtime_type_check;
alter table public.lab_versions
  add constraint lab_versions_runtime_type_check check (runtime_type in ('terminal', 'compile', 'web'));

alter table public.lab_attempts drop constraint if exists lab_attempts_runtime_type_check;
alter table public.lab_attempts
  add constraint lab_attempts_runtime_type_check check (runtime_type in ('terminal', 'compile', 'web'));
