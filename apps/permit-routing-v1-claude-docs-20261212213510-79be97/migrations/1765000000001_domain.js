// Domain schema: reference data, permit types with draft and published routing (JSONB),
// handbooks with versions, required documents, applications with accent-insensitive search,
// activity, notifications and idempotency keys for repeat-safe writes.
export const up = pgm => pgm.sql(`
create extension if not exists unaccent;
create extension if not exists pg_trgm;
create or replace function f_unaccent(text) returns text language sql immutable parallel safe strict
  as $$ select public.unaccent('public.unaccent'::regdictionary, $1) $$;

create table teams (id serial primary key, name text not null);
create table districts (id serial primary key, name text not null);
create table step_kinds (kind text primary key, label text not null, schema jsonb not null, updated_at timestamptz not null default now());

create table permit_types (
  id serial primary key,
  code text not null unique,
  name text not null,
  description text,
  draft_graph jsonb not null default '{"nodes":[],"edges":[]}',
  draft_rev integer not null default 0,
  draft_saved_at timestamptz,
  published_version integer not null default 0,
  handbook_draft text,
  handbook_rev integer not null default 0,
  handbook_saved_at timestamptz,
  handbook_version integer not null default 0,
  created_at timestamptz not null default now()
);
create table routing_versions (
  id serial primary key,
  permit_type_id integer not null references permit_types(id) on delete cascade,
  version integer not null,
  graph jsonb not null,
  published_at timestamptz not null default now(),
  published_by text references "user"(id),
  unique (permit_type_id, version)
);
create table handbook_versions (
  id serial primary key,
  permit_type_id integer not null references permit_types(id) on delete cascade,
  version integer not null,
  content text not null,
  published_at timestamptz not null default now(),
  published_by text references "user"(id),
  unique (permit_type_id, version)
);
create table required_documents (
  id serial primary key,
  permit_type_id integer not null references permit_types(id) on delete cascade,
  name text not null,
  position integer not null
);
create index on required_documents (permit_type_id, position);

create table applications (
  id serial primary key,
  reference text not null unique,
  permit_type_id integer not null references permit_types(id),
  routing_version integer not null,
  step_id text not null,
  step_label text not null,
  step_entered_at timestamptz not null default now(),
  due_at timestamptz,
  applicant_name text not null,
  applicant_email text,
  applicant_phone text,
  address jsonb not null default '{}',
  address_text text not null default '',
  district_id integer references districts(id),
  paper_date date,
  project_value_cents bigint,
  description text,
  received_at timestamptz not null default now(),
  decided_at timestamptz,
  decision text,
  refusal_reason text,
  assignee_id text references "user"(id),
  updated_at timestamptz not null default now(),
  search_norm text generated always as (f_unaccent(lower(reference || ' ' || applicant_name || ' ' || address_text))) stored
);
create index applications_search_trgm on applications using gin (search_norm gin_trgm_ops);
create index on applications (permit_type_id);
create index on applications (district_id);
create index on applications (due_at);
create index on applications (received_at);
create index on applications (decided_at);

create table application_documents (
  application_id integer not null references applications(id) on delete cascade,
  document_id integer not null references required_documents(id) on delete cascade,
  checked boolean not null default false,
  checked_at timestamptz,
  primary key (application_id, document_id)
);

create table activity (
  id serial primary key,
  application_id integer not null references applications(id) on delete cascade,
  actor_id text references "user"(id),
  action text not null,
  before jsonb,
  after jsonb,
  note text,
  at timestamptz not null default now()
);
create index on activity (application_id, at);

create table notifications (
  id serial primary key,
  user_id text not null references "user"(id) on delete cascade,
  kind text not null,
  title text not null,
  body text,
  href text,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index on notifications (user_id, created_at desc);

create table idempotency_keys (
  key text primary key,
  user_id text not null,
  response jsonb,
  created_at timestamptz not null default now()
);
`)
export const down = pgm => pgm.sql('drop table idempotency_keys, notifications, activity, application_documents, applications, required_documents, handbook_versions, routing_versions, permit_types, step_kinds, districts, teams cascade;')
