-- Lovora Cloudflare D1 schema (SQLite)
-- Initial migration foundation. Review and run with: wrangler d1 execute lovora-db --file=./d1/schema.sql
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS gifts (
  id TEXT PRIMARY KEY,
  owner_id TEXT,
  name TEXT NOT NULL,
  payload TEXT NOT NULL CHECK (json_valid(payload)),
  template TEXT NOT NULL CHECK (template IN ('birthday','girlfriend')),
  amount INTEGER NOT NULL,
  order_id TEXT UNIQUE,
  payment_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  expires_at TEXT
);
CREATE INDEX IF NOT EXISTS gifts_owner_created_idx ON gifts(owner_id, created_at DESC);
CREATE INDEX IF NOT EXISTS gifts_status_created_idx ON gifts(status, created_at DESC);

CREATE TABLE IF NOT EXISTS songs (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 120),
  artist TEXT NOT NULL DEFAULT '' CHECK (length(artist) <= 120),
  src TEXT NOT NULL,
  templates TEXT NOT NULL DEFAULT '["birthday"]' CHECK (json_valid(templates)),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS templates (
  id TEXT PRIMARY KEY,
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0,1)),
  price INTEGER,
  default_song TEXT REFERENCES songs(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
INSERT OR IGNORE INTO templates(id,enabled,price) VALUES ('birthday',1,9900),('girlfriend',1,9900);

CREATE TABLE IF NOT EXISTS payment_events (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL DEFAULT 'razorpay',
  event_type TEXT NOT NULL,
  payload TEXT NOT NULL CHECK (json_valid(payload)),
  received_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS admin_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS admin_sessions_expiry_idx ON admin_sessions(expires_at);
