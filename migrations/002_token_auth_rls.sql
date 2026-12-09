-- 002_token_auth_rls.sql: Replace password auth with MantraCare token handshake schema + RLS

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Updated_at trigger function
CREATE OR REPLACE FUNCTION set_updated_at_utc()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW() AT TIME ZONE 'UTC';
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop Phase 1 tables (email/password auth) cleanly
DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS sessions CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Users table: externally assigned BIGINT id, user_id constrained to equal id
CREATE TABLE users (
  id BIGINT PRIMARY KEY,
  user_id BIGINT NOT NULL CONSTRAINT users_user_id_eq_id CHECK (user_id = id),
  name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC'),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC')
);

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at_utc();

-- Sessions table: opaque token SHA-256 hash, short-lived expiration
CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC'),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC')
);

CREATE INDEX sessions_user_id_idx ON sessions (user_id);
CREATE INDEX sessions_expires_at_idx ON sessions (expires_at);

CREATE TRIGGER trg_sessions_updated_at
  BEFORE UPDATE ON sessions
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at_utc();

-- Audit logs table
CREATE TABLE audit_logs (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NULL REFERENCES users(id) ON DELETE SET NULL,
  page TEXT NOT NULL,
  action TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC'),
  document_id TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC'),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC')
);

CREATE INDEX audit_logs_timestamp_idx ON audit_logs (timestamp DESC);
CREATE INDEX audit_logs_user_id_idx ON audit_logs (user_id);
CREATE INDEX audit_logs_action_idx ON audit_logs (action);

CREATE TRIGGER trg_audit_logs_updated_at
  BEFORE UPDATE ON audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at_utc();

-- Enable and force Row-Level Security on all application tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE users FORCE ROW LEVEL SECURITY;

ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions FORCE ROW LEVEL SECURITY;

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs FORCE ROW LEVEL SECURITY;

-- User-scoped RLS policies using transaction-local app.current_user_id
CREATE POLICY users_self_isolation ON users
  FOR ALL
  USING (user_id = NULLIF(current_setting('app.current_user_id', true), '')::BIGINT)
  WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), '')::BIGINT);

CREATE POLICY sessions_self_isolation ON sessions
  FOR ALL
  USING (user_id = NULLIF(current_setting('app.current_user_id', true), '')::BIGINT)
  WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), '')::BIGINT);

CREATE POLICY audit_logs_select_self ON audit_logs
  FOR SELECT
  USING (user_id = NULLIF(current_setting('app.current_user_id', true), '')::BIGINT);

CREATE POLICY audit_logs_insert_self ON audit_logs
  FOR INSERT
  WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), '')::BIGINT);

-- Narrowly scoped SECURITY DEFINER function to resolve an active session token hash
CREATE OR REPLACE FUNCTION auth_resolve_session(p_token_hash TEXT)
RETURNS TABLE (
  user_id BIGINT,
  name TEXT,
  email TEXT,
  expires_at TIMESTAMPTZ
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT u.id, u.name, u.email, s.expires_at
  FROM sessions s
  JOIN users u ON u.id = s.user_id
  WHERE s.token_hash = p_token_hash
    AND s.expires_at > (NOW() AT TIME ZONE 'UTC')
  LIMIT 1;
$$;

-- Narrowly scoped SECURITY DEFINER function for unauthenticated login_failed audit logging
CREATE OR REPLACE FUNCTION auth_log_failure(p_page TEXT, p_user_id BIGINT DEFAULT NULL)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO audit_logs (user_id, page, action, document_id)
  VALUES (p_user_id, p_page, 'login_failed', NULL);
$$;

-- Create restricted runtime role (NOBYPASSRLS) if it does not exist
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_runtime') THEN
    CREATE ROLE app_runtime NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  ELSE
    ALTER ROLE app_runtime NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO app_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE users, sessions, audit_logs TO app_runtime;
GRANT USAGE, SELECT ON SEQUENCE audit_logs_id_seq TO app_runtime;
GRANT EXECUTE ON FUNCTION auth_resolve_session(TEXT) TO app_runtime;
GRANT EXECUTE ON FUNCTION auth_log_failure(TEXT, BIGINT) TO app_runtime;
