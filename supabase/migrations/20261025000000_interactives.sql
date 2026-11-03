-- ═══════════════════════════════════════════════════════════════════════════
-- Interactive animations: a library of custom animations that articles embed
-- with an `interactive` block ({ interactive_id, props, width, aspect, … }).
--
-- Animations are data, not app code, so they're added, edited and removed in
-- Studio without a deploy. Two kinds:
--   code    HTML/CSS/JS files written in Studio, stored in `files`. npm
--           packages load from a CDN through an import map (`packages`).
--   bundle  A built folder (any framework or packages) uploaded to S3 under
--           `storage_prefix`, served through /embed/interactives/….
-- Both run in a sandboxed iframe with an opaque origin.
--
-- Like labs, every save is an immutable version, so editing an animation
-- never breaks an article mid-read and a bad edit can be rolled back.
-- ═══════════════════════════════════════════════════════════════════════════

create table public.interactives (
  id                  uuid primary key default gen_random_uuid(),
  slug                text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title               text not null,
  description         text,
  kind                text not null check (kind in ('code', 'bundle')),
  current_version_id  uuid,
  owner_id            uuid references public.profiles(id) on delete set null,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create trigger interactives_touch before update on public.interactives
  for each row execute function public.touch_updated_at();

create table public.interactive_versions (
  id              uuid primary key default gen_random_uuid(),
  interactive_id  uuid not null references public.interactives(id) on delete cascade,
  version         integer not null,
  entry           text not null default 'index.html',
  -- code: [{ path, content }]
  files           jsonb,
  -- code: { "<npm name>": "<exact version>" }, mapped to esm.sh in an import map
  packages        jsonb not null default '{}',
  -- code: load Tailwind's browser build so utility classes work
  tailwind        boolean not null default false,
  -- bundle: S3 key prefix that holds the uploaded files, and their list [{ path, size, content_type }]
  storage_prefix  text,
  manifest        jsonb,
  -- merged under each article block's props
  default_props   jsonb not null default '{}',
  -- suggested aspect ratio ("16/9") prefilled when an author adds the animation to an article
  default_aspect  text,
  created_by      uuid references public.profiles(id) on delete set null,
  created_at      timestamptz not null default now(),
  unique (interactive_id, version),
  check (files is not null or storage_prefix is not null)
);
alter table public.interactives
  add constraint interactives_current_version_fk foreign key (current_version_id)
  references public.interactive_versions(id) on delete set null;

-- No policies: read and written only through the service role (Studio actions
-- and the /embed route), like labs and lab_versions.
alter table public.interactives          enable row level security;
alter table public.interactive_versions  enable row level security;
