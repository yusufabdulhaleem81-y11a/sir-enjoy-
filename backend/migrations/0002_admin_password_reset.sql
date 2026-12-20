CREATE TABLE admin_password_reset_tokens (
  token_hash  text PRIMARY KEY,
  admin_id    uuid NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz NOT NULL,
  consumed_at timestamptz
);

CREATE INDEX admin_password_reset_tokens_admin_idx
  ON admin_password_reset_tokens(admin_id);
CREATE INDEX admin_password_reset_tokens_expires_idx
  ON admin_password_reset_tokens(expires_at);
