-- Migrate password_reset_tokens from plain tokens to hashed OTPs
ALTER TABLE password_reset_tokens DROP CONSTRAINT IF EXISTS password_reset_tokens_token_key;

DO $$ BEGIN
  ALTER TABLE password_reset_tokens RENAME COLUMN token TO otp_hash;
EXCEPTION
  WHEN undefined_column THEN NULL;
END $$;

ALTER TABLE password_reset_tokens ALTER COLUMN otp_hash TYPE VARCHAR(255);

DELETE FROM password_reset_tokens;

CREATE INDEX IF NOT EXISTS idx_password_reset_user ON password_reset_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_password_reset_expires ON password_reset_tokens(expires_at);
