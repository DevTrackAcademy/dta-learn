-- Bash as a compile language (Judge0 CE "Bash (5.0.0)", id 46).
-- Used by the Linux Foundations capstone lab bash-log-summary.
insert into public.compile_languages (slug, provider_language_id, label, monaco_language, main_file, default_limits) values
  ('bash', 46, 'Bash', 'shell', 'main.sh', '{"cpuSeconds":2,"wallSeconds":5,"memoryMiB":128}')
on conflict (slug) do nothing;
