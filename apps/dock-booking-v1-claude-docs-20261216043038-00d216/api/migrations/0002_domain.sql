-- Up Migration
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Search key: accent- and case-insensitive. unaccent() is only STABLE, so wrap it for use in a generated column.
CREATE FUNCTION search_key(value text) RETURNS text
  LANGUAGE sql IMMUTABLE PARALLEL SAFE
  RETURN lower(public.unaccent('public.unaccent'::regdictionary, coalesce(value, '')));

CREATE TABLE carriers (
  id serial PRIMARY KEY,
  name text NOT NULL,
  phone text,
  city text,
  name_key text GENERATED ALWAYS AS (search_key(name)) STORED
);
CREATE INDEX carriers_name_key ON carriers (name_key text_pattern_ops);

ALTER TABLE "user" ADD CONSTRAINT user_carrier_fk FOREIGN KEY ("carrierId") REFERENCES carriers (id);

CREATE TABLE user_settings (
  user_id text PRIMARY KEY REFERENCES "user" (id) ON DELETE CASCADE,
  locale text NOT NULL DEFAULT 'en-GB',
  hour12 boolean NOT NULL DEFAULT false,
  scheme text NOT NULL DEFAULT 'system',
  emails jsonb NOT NULL DEFAULT '{"requested":true,"confirmed":true,"declined":true,"moved":true}'
);

CREATE TABLE bookings (
  id serial PRIMARY KEY,
  ref text NOT NULL UNIQUE,
  client_key text UNIQUE,
  carrier_id integer NOT NULL REFERENCES carriers (id),
  direction text NOT NULL CHECK (direction IN ('inbound', 'outbound')),
  load_type text NOT NULL CHECK (load_type IN ('ambient', 'chilled', 'frozen')),
  status text NOT NULL CHECK (status IN ('requested', 'confirmed', 'arrived', 'at-door', 'completed', 'declined', 'cancelled', 'no-show')),
  door integer CHECK (door BETWEEN 1 AND 12),
  start_at timestamptz NOT NULL,
  end_at timestamptz NOT NULL,
  pallets integer NOT NULL CHECK (pallets BETWEEN 0 AND 9999),
  weight_kg numeric(12, 3),
  container_no text,
  plate text,
  po text,
  description text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  attributes jsonb NOT NULL DEFAULT '[]',
  decline_reason text,
  arrived_at timestamptz,
  at_door_at timestamptz,
  completed_at timestamptz,
  created_by text REFERENCES "user" (id),
  updated_by_name text,
  version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  last_message_at timestamptz,
  last_message text,
  message_count integer NOT NULL DEFAULT 0,
  search text GENERATED ALWAYS AS (search_key(ref || ' ' || coalesce(plate, '') || ' ' || coalesce(container_no, '') || ' ' || coalesce(po, ''))) STORED,
  CHECK (end_at > start_at),
  CHECK (door IS NULL OR load_type = 'ambient' OR door <= 4),
  -- No two live bookings overlap on one door.
  CONSTRAINT bookings_no_overlap EXCLUDE USING gist (door WITH =, tstzrange(start_at, end_at) WITH &&)
    WHERE (door IS NOT NULL AND status IN ('confirmed', 'arrived', 'at-door'))
);
CREATE INDEX bookings_start ON bookings (start_at, id);
CREATE INDEX bookings_carrier ON bookings (carrier_id, start_at);
CREATE INDEX bookings_status ON bookings (status, start_at);
CREATE INDEX bookings_door ON bookings (door, start_at);
CREATE INDEX bookings_activity ON bookings ((coalesce(last_message_at, created_at)) DESC);

CREATE TABLE checklist_items (
  id serial PRIMARY KEY,
  booking_id integer NOT NULL REFERENCES bookings (id) ON DELETE CASCADE,
  label text NOT NULL,
  done boolean NOT NULL DEFAULT false,
  position integer NOT NULL DEFAULT 0
);
CREATE INDEX checklist_booking ON checklist_items (booking_id, position, id);

CREATE TABLE booking_history (
  id bigserial PRIMARY KEY,
  booking_id integer NOT NULL REFERENCES bookings (id) ON DELETE CASCADE,
  actor_id text,
  actor_name text NOT NULL,
  kind text NOT NULL,
  summary text NOT NULL,
  old_value text,
  new_value text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX history_booking ON booking_history (booking_id, created_at, id);

CREATE TABLE messages (
  id bigserial PRIMARY KEY,
  booking_id integer NOT NULL REFERENCES bookings (id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'message' CHECK (kind IN ('message', 'event')),
  author_id text,
  author_name text NOT NULL,
  author_side text NOT NULL DEFAULT 'site',
  body text NOT NULL,
  client_id text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX messages_booking ON messages (booking_id, id DESC);

CREATE TABLE conversation_reads (
  user_id text NOT NULL REFERENCES "user" (id) ON DELETE CASCADE,
  booking_id integer NOT NULL REFERENCES bookings (id) ON DELETE CASCADE,
  last_read_id bigint NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, booking_id)
);

CREATE TABLE charges (
  id serial PRIMARY KEY,
  booking_id integer REFERENCES bookings (id) ON DELETE CASCADE,
  carrier_id integer NOT NULL REFERENCES carriers (id),
  booking_ref text NOT NULL,
  raised_at timestamptz NOT NULL,
  hours_over integer NOT NULL,
  amount numeric(12, 2) NOT NULL,
  note text,
  settled_at timestamptz,
  settled_by text
);
CREATE INDEX charges_open ON charges (carrier_id) WHERE settled_at IS NULL;

CREATE TABLE notifications (
  id bigserial PRIMARY KEY,
  user_id text NOT NULL REFERENCES "user" (id) ON DELETE CASCADE,
  booking_id integer REFERENCES bookings (id) ON DELETE CASCADE,
  kind text NOT NULL,
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  href text NOT NULL,
  actor_name text,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user ON notifications (user_id, created_at DESC);

CREATE TABLE app_meta (key text PRIMARY KEY, value text NOT NULL);

-- Down Migration
DROP TABLE app_meta, notifications, charges, conversation_reads, messages, booking_history, checklist_items, bookings, user_settings;
ALTER TABLE "user" DROP CONSTRAINT user_carrier_fk;
DROP TABLE carriers;
DROP FUNCTION search_key(text);
