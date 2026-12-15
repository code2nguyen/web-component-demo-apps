-- Up Migration
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- unaccent() is STABLE; this immutable wrapper lets generated columns and indexes use it.
CREATE FUNCTION f_unaccent(text) RETURNS text
  LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT
  AS $$ SELECT public.unaccent('public.unaccent'::regdictionary, $1) $$;

CREATE TABLE user_prefs (
  user_id text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
  locale text NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'fr', 'vi', 'ja')),
  notify jsonb NOT NULL DEFAULT '{"publication":["email","inbox"],"assignment":["email","inbox"]}',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE team (
  id serial PRIMARY KEY,
  name text NOT NULL
);
CREATE TABLE district (
  id serial PRIMARY KEY,
  name text NOT NULL
);

-- Settings of each step kind as a JSON Schema that the inspector renders.
CREATE TABLE step_kind (
  kind text PRIMARY KEY,
  label text NOT NULL,
  schema jsonb NOT NULL,
  position int NOT NULL DEFAULT 0
);

CREATE TABLE permit_type (
  id serial PRIMARY KEY,
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  required_docs jsonb NOT NULL DEFAULT '[]',
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Draft routing graph ({ nodes, edges } with positions and step settings) per permit type.
CREATE TABLE routing (
  permit_type_id int PRIMARY KEY REFERENCES permit_type(id) ON DELETE CASCADE,
  draft jsonb NOT NULL DEFAULT '{"nodes":[],"edges":[]}',
  revision int NOT NULL DEFAULT 0,
  published_revision int,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by text REFERENCES "user"(id)
);
CREATE TABLE routing_version (
  id serial PRIMARY KEY,
  permit_type_id int NOT NULL REFERENCES permit_type(id) ON DELETE CASCADE,
  version int NOT NULL,
  graph jsonb NOT NULL,
  published_at timestamptz NOT NULL DEFAULT now(),
  published_by text REFERENCES "user"(id),
  UNIQUE (permit_type_id, version)
);

CREATE TABLE handbook (
  permit_type_id int PRIMARY KEY REFERENCES permit_type(id) ON DELETE CASCADE,
  draft text NOT NULL DEFAULT '',
  revision int NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  published text,
  published_version int NOT NULL DEFAULT 0,
  published_revision int,
  published_at timestamptz
);

CREATE TABLE application (
  id serial PRIMARY KEY,
  reference text NOT NULL UNIQUE,
  request_id uuid UNIQUE,
  permit_type_id int NOT NULL REFERENCES permit_type(id),
  routing_version int,
  applicant_name text NOT NULL,
  applicant_email text,
  applicant_phone text,
  address jsonb NOT NULL DEFAULT '{}',
  address_text text NOT NULL DEFAULT '',
  district_id int REFERENCES district(id),
  paper_date date,
  project_value_cents bigint CHECK (project_value_cents BETWEEN 0 AND 1000000000000),
  description text,
  step_id text NOT NULL,
  step_label text NOT NULL,
  step_entered_at timestamptz NOT NULL DEFAULT now(),
  assignee_id text REFERENCES "user"(id),
  docs_checked jsonb NOT NULL DEFAULT '[]',
  received_at timestamptz NOT NULL DEFAULT now(),
  due_at timestamptz,
  decided_at timestamptz,
  outcome text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  search_text text GENERATED ALWAYS AS (f_unaccent(lower(reference || ' ' || applicant_name || ' ' || address_text))) STORED
);
CREATE INDEX application_search_trgm ON application USING gin (search_text gin_trgm_ops);
CREATE INDEX application_open_idx ON application (step_label, due_at) WHERE decided_at IS NULL;
CREATE INDEX application_type_idx ON application (permit_type_id);
CREATE INDEX application_district_idx ON application (district_id);
CREATE INDEX application_received_idx ON application (received_at);
CREATE INDEX application_decided_idx ON application (decided_at);

CREATE TABLE activity (
  id serial PRIMARY KEY,
  application_id int NOT NULL REFERENCES application(id) ON DELETE CASCADE,
  at timestamptz NOT NULL DEFAULT now(),
  actor_id text REFERENCES "user"(id),
  action text NOT NULL,
  from_step text,
  to_step text,
  from_assignee text,
  to_assignee text,
  note text,
  move_id uuid UNIQUE
);
CREATE INDEX activity_app_idx ON activity (application_id, at);

CREATE TABLE notification (
  id serial PRIMARY KEY,
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  kind text NOT NULL,
  title text NOT NULL,
  body text,
  href text,
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz
);
CREATE INDEX notification_user_idx ON notification (user_id, created_at DESC);

-- Down Migration
DROP TABLE notification;
DROP TABLE activity;
DROP TABLE application;
DROP TABLE handbook;
DROP TABLE routing_version;
DROP TABLE routing;
DROP TABLE permit_type;
DROP TABLE step_kind;
DROP TABLE district;
DROP TABLE team;
DROP TABLE user_prefs;
DROP FUNCTION f_unaccent(text);
