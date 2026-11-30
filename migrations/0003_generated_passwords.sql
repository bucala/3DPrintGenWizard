-- Heslá generuje server a posiela ich e-mailom (používateľ si heslo nevolí).
-- kdf: 1 = pôvodné PBKDF2 heslo zvolené používateľom (do prvej zmeny), 2 = vygenerované heslo (SHA-256 kľúč).
ALTER TABLE users ADD COLUMN kdf INTEGER NOT NULL DEFAULT 1;
CREATE TABLE IF NOT EXISTS password_resets (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS password_resets_user ON password_resets(user_id);
