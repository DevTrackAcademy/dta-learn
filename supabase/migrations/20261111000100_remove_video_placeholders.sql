-- Courses are articles + labs + quizzes. Earlier seeds turned every empty
-- ::video[...]() line into a "🎬 Video coming soon" callout; the article
-- loader now skips them (content/github-foundations/load-article.ts).
-- This removes the callouts already in the database and patches the three
-- welcome articles that described videos, so no re-seed is needed.

-- 1. Drop the placeholder callouts.
update public.articles a
set blocks = coalesce(
  (
    select jsonb_agg(b order by ord)
    from jsonb_array_elements(a.blocks) with ordinality as t(b, ord)
    where not (b->>'type' = 'callout' and b->'data'->>'title' = '🎬 Video coming soon')
  ),
  '[]'::jsonb
)
where exists (
  select 1 from jsonb_array_elements(a.blocks) b
  where b->>'type' = 'callout' and b->'data'->>'title' = '🎬 Video coming soon'
);

-- 2. Welcome-article wording (same edits as the .md files).
--    Strings are matched inside the JSON text, where a newline is the two characters \n.
update public.articles
set blocks = replace(
  blocks::text,
  '- **Articles** explain the concepts. Many start with a video.',
  '- **Articles** explain the concepts, with diagrams and interactive animations.'
)::jsonb
where blocks::text like '%Many start with a video.%';

update public.articles
set blocks = replace(
  blocks::text,
  '| 🎬 **Video** | A short animated story at the top of the main article | Builds intuition |\n',
  ''
)::jsonb
where blocks::text like '%🎬 **Video** | A short animated story%';

update public.articles
set blocks = replace(
  blocks::text,
  'Same rhythm as before: a **video** and **article** for the concept,',
  'Same rhythm as before: an **article** for the concept,'
)::jsonb
where blocks::text like '%a **video** and **article** for the concept%';
