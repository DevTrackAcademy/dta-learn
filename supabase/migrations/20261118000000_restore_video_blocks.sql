-- Bring the video slots back into the three courses (GitHub Foundations,
-- System Design Foundations, System Design: Intermediate to Senior) as real
-- Video blocks with an empty URL. Learners see a "Video coming soon" frame;
-- authors paste the YouTube/Vimeo/Bunny URL (or upload an MP4) into the block
-- in Studio. Undoes 20261111000100_remove_video_placeholders.sql.
--
-- Each row is one ::video[Title]() line from content/*/articles/*.md, at the
-- block index the article loader gives it (right after the intro paragraph).
-- Articles that already have a video block are left alone, so this is safe
-- to run more than once and won't duplicate a video added by hand in Studio.

with slots(course_slug, item_title, pos, video_title) as (
  values
  ('github-foundations', 'Welcome to the course', 1, 'Course Overview and the GH-900 Exam'),
  ('github-foundations', 'Git vs GitHub', 1, 'Git vs GitHub'),
  ('github-foundations', 'How Git works: the three areas', 1, 'The Three Areas of Git'),
  ('github-foundations', 'Branches, merging and tags', 1, 'Branches, Merging and Tags'),
  ('github-foundations', 'GitHub accounts and the GitHub Flow', 1, 'GitHub Accounts, the GitHub Flow and the Interface'),
  ('github-foundations', 'Key repository files, templates and insights', 1, 'Key Repository Files, Templates and Insights'),
  ('github-foundations', 'Pull requests and code review', 1, 'Pull Requests: From Branch to Merge'),
  ('github-foundations', 'GitHub Actions', 1, 'GitHub Actions: Your First Workflow'),
  ('github-foundations', 'Codespaces vs github.dev (and dev containers)', 1, 'Codespaces vs github.dev'),
  ('github-foundations', 'GitHub Projects', 1, 'Building a GitHub Project'),
  ('github-foundations', 'Protecting your code', 1, 'Branch Protection and Security Features'),
  ('github-foundations', 'Exam preparation guide', 1, 'Booking and Taking the GH-900 Exam'),
  ('system-design-foundations', 'Welcome: what system design is', 1, 'What System Design Is, and How This Course Works'),
  ('system-design-foundations', 'Scaling up and scaling out', 1, 'Scaling: From One Server to Many'),
  ('system-design-foundations', 'From URL to response', 1, 'Networking: The Path of a Request'),
  ('system-design-foundations', 'Load balancers', 1, 'Load Balancing: Sharing the Work'),
  ('system-design-foundations', 'Caching and CDNs', 1, 'Caching and CDNs'),
  ('system-design-foundations', 'Choosing a database', 1, 'Databases: Choosing and Scaling'),
  ('system-design-foundations', 'Queues: do it later, do it reliably', 1, 'Queues: Do It Later, Do It Reliably'),
  ('system-design-foundations', 'Object storage, CDNs and search', 1, 'Storage and Search'),
  ('system-design-foundations', 'Authentication, authorization and common attacks', 1, 'Security: Who Are You, and What May You Do?'),
  ('system-design-foundations', 'Rate limits, timeouts and retries', 1, 'Resilience Basics: Rate Limits, Timeouts and Retries'),
  ('system-design-foundations', 'Observability and safe deploys', 1, 'Observability and Safe Deploys'),
  ('system-design-foundations', 'Walkthrough: design a URL shortener', 1, 'Your First Design: A URL Shortener'),
  ('system-design-intermediate-to-senior', 'Welcome: how senior engineers think', 1, 'How Senior Engineers Think About Systems'),
  ('system-design-intermediate-to-senior', 'CAP, PACELC and the consistency spectrum', 1, 'CAP, PACELC and the Consistency Spectrum'),
  ('system-design-intermediate-to-senior', 'Consistent hashing', 1, 'Partitioning and Consistent Hashing'),
  ('system-design-intermediate-to-senior', 'Quorums, leaders and Raft', 1, 'Replication, Quorums and Consensus'),
  ('system-design-intermediate-to-senior', '2PC, sagas and the outbox', 1, 'Distributed Transactions: 2PC, Sagas and the Outbox'),
  ('system-design-intermediate-to-senior', 'Logs and streams', 1, 'Streams and Event-Driven Systems'),
  ('system-design-intermediate-to-senior', 'From monolith to microservices, and the path between', 1, 'Architecture: From Monolith to Microservices'),
  ('system-design-intermediate-to-senior', 'Stopping failures from spreading', 1, 'Resilience Engineering: Stopping Failures from Spreading'),
  ('system-design-intermediate-to-senior', 'Caching at scale', 1, 'Data at Scale: Caches, Isolation and Double Booking'),
  ('system-design-intermediate-to-senior', 'Geo-indexing and search pipelines', 1, 'Geo-Indexing and Search Pipelines'),
  ('system-design-intermediate-to-senior', 'OAuth, OIDC, tokens and zero trust', 1, 'Security at Scale: Tokens, Zero Trust and Webhooks'),
  ('system-design-intermediate-to-senior', 'SLOs, burn rates and progressive delivery', 1, 'Operating at Scale: SLOs, Burn Rates and Canaries'),
  ('system-design-intermediate-to-senior', 'Case study: one food-delivery order', 1, 'Case Study: One Food-Delivery Order')
),
targets as (
  select a.item_id, a.blocks, s.pos, s.video_title
  from slots s
  join public.courses c on c.slug = s.course_slug
  join public.items i on i.course_id = c.id and i.kind = 'article' and i.title = s.item_title
  join public.articles a on a.item_id = i.id
  where not exists (select 1 from jsonb_array_elements(a.blocks) b where b->>'type' = 'video')
)
update public.articles a
set blocks = (
  select coalesce(jsonb_agg(x.b order by x.ord), '[]'::jsonb)
  from (
    select b, (ord - 1)::numeric as ord
    from jsonb_array_elements(t.blocks) with ordinality as e(b, ord)
    union all
    select jsonb_build_object(
             'id', 'video-1', 'type', 'video', 'v', 1,
             'data', jsonb_build_object('provider', 'youtube', 'url', '', 'title', t.video_title)
           ),
           least(t.pos, jsonb_array_length(t.blocks)) - 0.5
  ) x
)
from targets t
where a.item_id = t.item_id;

-- Welcome-article wording that described the videos (reverse of the earlier migration).
update public.articles
set blocks = replace(
  blocks::text,
  '- **Articles** explain the concepts, with diagrams and interactive animations.',
  '- **Articles** explain the concepts. Many start with a video.'
)::jsonb
where blocks::text like '%explain the concepts, with diagrams and interactive animations.%';

update public.articles
set blocks = replace(
  blocks::text,
  '| --- | --- | --- |\n| 📄 **Article** | The concept, a diagram,',
  '| --- | --- | --- |\n| 🎬 **Video** | A short animated story at the top of the main article | Builds intuition |\n| 📄 **Article** | The concept, a diagram,'
)::jsonb
-- strpos, not LIKE: in a LIKE pattern \n is an escape, not the two characters.
where strpos(blocks::text, '| --- | --- | --- |\n| 📄 **Article** | The concept, a diagram,') > 0
  and blocks::text not like '%🎬 **Video** | A short animated story%';

update public.articles
set blocks = replace(
  blocks::text,
  'Same rhythm as before: an **article** for the concept,',
  'Same rhythm as before: a **video** and **article** for the concept,'
)::jsonb
where blocks::text like '%Same rhythm as before: an **article** for the concept,%';
