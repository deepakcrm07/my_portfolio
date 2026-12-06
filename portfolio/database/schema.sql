-- Deepak portfolio schema for TiDB / MySQL-compatible databases.
-- In TiDB Cloud, select the database configured in TIDB_DATABASE (default: test)
-- before running this script. TiDB Cloud credentials are managed in its console;
-- this script creates application tables only and never creates a database user.

CREATE TABLE IF NOT EXISTS portfolio_content (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  content JSON NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS portfolio_admin_sessions (
  token_hash CHAR(64) NOT NULL PRIMARY KEY,
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_admin_session_expiry (expires_at)
);
