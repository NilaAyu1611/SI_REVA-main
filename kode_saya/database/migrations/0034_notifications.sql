
CREATE TABLE IF NOT EXISTS sireva.notifications (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES sireva.users(id) ON DELETE CASCADE,
  kind VARCHAR(64) NOT NULL DEFAULT 'info',
    title VARCHAR(255) NOT NULL,
    body TEXT NOT NULL DEFAULT '',
    link_path VARCHAR(512),
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
    ON sireva.notifications (user_id, created_at DESC)
    WHERE read_at IS NULL;

COMMENT ON TABLE sireva.notifications IS 'Pemberitahuan otomatis per pengguna (disetujui, ditolak, diajukan, dll.).';