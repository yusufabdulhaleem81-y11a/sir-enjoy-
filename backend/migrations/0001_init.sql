-- 0001_init.sql — initial schema for the Sir Enjoy portfolio backend
-- Idempotency is guaranteed by the migration runner (schema_migrations).

-- ---------------------------------------------------------------------------
-- Timestamps: keep updated_at honest on every UPDATE
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION touch_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- Administrators and sessions
-- ---------------------------------------------------------------------------
CREATE TABLE admin_users (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email                 text NOT NULL UNIQUE CHECK (email = lower(email)),
  display_name          text NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 120),
  password_hash         text NOT NULL,
  role                  text NOT NULL DEFAULT 'owner' CHECK (role IN ('owner', 'editor')),
  is_active             boolean NOT NULL DEFAULT true,
  failed_login_attempts integer NOT NULL DEFAULT 0 CHECK (failed_login_attempts >= 0),
  locked_until          timestamptz,
  last_login_at         timestamptz,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER admin_users_touch BEFORE UPDATE ON admin_users
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- Only a SHA-256 hash of the session token is stored; the raw token lives in
-- the HttpOnly cookie and never touches the database.
CREATE TABLE admin_sessions (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id            uuid NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  token_hash          text NOT NULL UNIQUE,
  created_at          timestamptz NOT NULL DEFAULT now(),
  last_seen_at        timestamptz NOT NULL DEFAULT now(),
  expires_at          timestamptz NOT NULL,
  absolute_expires_at timestamptz NOT NULL DEFAULT now() + interval '30 days',
  user_agent          text,
  ip_address          text,
  revoked_at          timestamptz
);
CREATE INDEX admin_sessions_admin_idx ON admin_sessions(admin_id);
CREATE INDEX admin_sessions_expires_idx ON admin_sessions(expires_at);

-- ---------------------------------------------------------------------------
-- Uploaded media metadata (binaries live in Cloudinary)
-- ---------------------------------------------------------------------------
CREATE TABLE media_assets (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  public_id   text NOT NULL UNIQUE,
  provider    text NOT NULL DEFAULT 'cloudinary',
  format      text NOT NULL,
  width       integer CHECK (width IS NULL OR width >= 0),
  height      integer CHECK (height IS NULL OR height >= 0),
  bytes       integer CHECK (bytes IS NULL OR bytes >= 0),
  url         text NOT NULL,
  alt_text    text NOT NULL DEFAULT '',
  caption     text NOT NULL DEFAULT '',
  folder      text NOT NULL DEFAULT '',
  uploaded_by uuid REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX media_assets_created_idx ON media_assets(created_at DESC);
CREATE TRIGGER media_assets_touch BEFORE UPDATE ON media_assets
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- ---------------------------------------------------------------------------
-- Content collections
--
-- Draft/publish model: the plain columns always hold the LIVE (published)
-- version. Unpublished edits are stored as a full API-shaped object in
-- draft_data, so "publish" is one atomic copy and the public site never
-- shows half-saved work. Unpublished records simply keep is_published = false.
-- ---------------------------------------------------------------------------

CREATE TABLE career_items (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  period         text NOT NULL DEFAULT '',
  role           text NOT NULL DEFAULT '',
  organisation   text NOT NULL DEFAULT '',
  summary        text NOT NULL DEFAULT '',
  highlights     jsonb NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(highlights) = 'array'),
  image_media_id uuid REFERENCES media_assets(id) ON DELETE SET NULL,
  image_url      text,
  image_alt      text NOT NULL DEFAULT '',
  sort_order     integer NOT NULL DEFAULT 0,
  is_published   boolean NOT NULL DEFAULT false,
  published_at   timestamptz,
  draft_data     jsonb CHECK (draft_data IS NULL OR jsonb_typeof(draft_data) = 'object'),
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX career_items_order_idx ON career_items(sort_order, created_at);
CREATE TRIGGER career_items_touch BEFORE UPDATE ON career_items
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE ventures (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name           text NOT NULL DEFAULT '',
  sector         text NOT NULL DEFAULT '',
  role           text NOT NULL DEFAULT '',
  description    text NOT NULL DEFAULT '',
  website        text,
  image_media_id uuid REFERENCES media_assets(id) ON DELETE SET NULL,
  image_url      text,
  image_alt      text NOT NULL DEFAULT '',
  sort_order     integer NOT NULL DEFAULT 0,
  is_published   boolean NOT NULL DEFAULT false,
  published_at   timestamptz,
  draft_data     jsonb CHECK (draft_data IS NULL OR jsonb_typeof(draft_data) = 'object'),
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ventures_order_idx ON ventures(sort_order, created_at);
CREATE INDEX ventures_image_media_idx ON ventures(image_media_id) WHERE image_media_id IS NOT NULL;
CREATE TRIGGER ventures_touch BEFORE UPDATE ON ventures
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE achievements (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title          text NOT NULL DEFAULT '',
  organisation   text NOT NULL DEFAULT '',
  period         text NOT NULL DEFAULT '',
  category       text NOT NULL DEFAULT 'Award'
                 CHECK (category IN ('Award', 'Certification', 'Milestone', 'Recognition')),
  description    text NOT NULL DEFAULT '',
  image_media_id uuid REFERENCES media_assets(id) ON DELETE SET NULL,
  image_url      text,
  image_alt      text NOT NULL DEFAULT '',
  sort_order     integer NOT NULL DEFAULT 0,
  is_published   boolean NOT NULL DEFAULT false,
  published_at   timestamptz,
  draft_data     jsonb CHECK (draft_data IS NULL OR jsonb_typeof(draft_data) = 'object'),
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX achievements_order_idx ON achievements(sort_order, created_at);
CREATE INDEX achievements_image_media_idx ON achievements(image_media_id) WHERE image_media_id IS NOT NULL;
CREATE TRIGGER achievements_touch BEFORE UPDATE ON achievements
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- "Media & Publications": interviews, articles, podcasts, speaking, press.
CREATE TABLE publications (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title          text NOT NULL DEFAULT '',
  outlet         text NOT NULL DEFAULT '',
  date_label     text NOT NULL DEFAULT '',
  category       text NOT NULL DEFAULT 'Article'
                 CHECK (category IN ('Interview', 'Article', 'Podcast', 'Speaking', 'Press')),
  description    text NOT NULL DEFAULT '',
  url            text,
  image_media_id uuid REFERENCES media_assets(id) ON DELETE SET NULL,
  image_url      text,
  image_alt      text NOT NULL DEFAULT '',
  is_featured    boolean NOT NULL DEFAULT false,
  sort_order     integer NOT NULL DEFAULT 0,
  is_published   boolean NOT NULL DEFAULT false,
  published_at   timestamptz,
  draft_data     jsonb CHECK (draft_data IS NULL OR jsonb_typeof(draft_data) = 'object'),
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX publications_order_idx ON publications(sort_order, created_at);
CREATE INDEX publications_image_media_idx ON publications(image_media_id) WHERE image_media_id IS NOT NULL;
CREATE TRIGGER publications_touch BEFORE UPDATE ON publications
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- ---------------------------------------------------------------------------
-- Single-record content: profile, contact details, website settings
-- ---------------------------------------------------------------------------
CREATE TABLE profiles (
  id           smallint PRIMARY KEY CHECK (id = 1),
  data         jsonb NOT NULL CHECK (jsonb_typeof(data) = 'object'),
  draft_data   jsonb CHECK (draft_data IS NULL OR jsonb_typeof(draft_data) = 'object'),
  published_at timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER profiles_touch BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE contact_info (
  id           smallint PRIMARY KEY CHECK (id = 1),
  data         jsonb NOT NULL CHECK (jsonb_typeof(data) = 'object'),
  draft_data   jsonb CHECK (draft_data IS NULL OR jsonb_typeof(draft_data) = 'object'),
  published_at timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER contact_info_touch BEFORE UPDATE ON contact_info
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- Website settings apply immediately (no draft workflow).
CREATE TABLE site_settings (
  id         smallint PRIMARY KEY CHECK (id = 1),
  data       jsonb NOT NULL CHECK (jsonb_typeof(data) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER site_settings_touch BEFORE UPDATE ON site_settings
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- ---------------------------------------------------------------------------
-- Enquiries (private — never exposed publicly) and private admin notes
-- ---------------------------------------------------------------------------
CREATE TABLE enquiries (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name     text NOT NULL CHECK (char_length(full_name) BETWEEN 1 AND 120),
  email         text NOT NULL CHECK (char_length(email) BETWEEN 3 AND 254),
  organisation  text,
  website       text,
  enquiry_type  text NOT NULL CHECK (char_length(enquiry_type) BETWEEN 1 AND 80),
  subject       text NOT NULL CHECK (char_length(subject) BETWEEN 1 AND 200),
  message       text NOT NULL CHECK (char_length(message) BETWEEN 1 AND 5000),
  status        text NOT NULL DEFAULT 'new'
                CHECK (status IN ('new', 'read', 'in_progress', 'responded', 'completed', 'archived')),
  read_at       timestamptz,
  ip_address    text,
  user_agent    text,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX enquiries_status_created_idx ON enquiries(status, created_at DESC);
CREATE INDEX enquiries_created_idx ON enquiries(created_at DESC);
CREATE INDEX enquiries_unread_idx ON enquiries(created_at DESC) WHERE read_at IS NULL;
CREATE TRIGGER enquiries_touch BEFORE UPDATE ON enquiries
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE enquiry_notes (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enquiry_id  uuid NOT NULL REFERENCES enquiries(id) ON DELETE CASCADE,
  admin_id    uuid REFERENCES admin_users(id) ON DELETE SET NULL,
  body        text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX enquiry_notes_enquiry_idx ON enquiry_notes(enquiry_id, created_at);

-- ---------------------------------------------------------------------------
-- Activity history
-- ---------------------------------------------------------------------------
CREATE TABLE activity_logs (
  id          bigserial PRIMARY KEY,
  admin_id    uuid REFERENCES admin_users(id) ON DELETE SET NULL,
  action      text NOT NULL,
  entity_type text NOT NULL,
  entity_id   text,
  summary     text NOT NULL,
  metadata    jsonb CHECK (metadata IS NULL OR jsonb_typeof(metadata) = 'object'),
  ip_address  text,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX activity_logs_created_idx ON activity_logs(created_at DESC);
CREATE INDEX activity_logs_entity_idx ON activity_logs(entity_type, entity_id, created_at DESC);
