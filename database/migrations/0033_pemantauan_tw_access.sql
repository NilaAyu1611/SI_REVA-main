CREATE TABLE IF NOT EXISTS sireva.pemantauan_tw_access (
    scope_key VARCHAR(64) PRIMARY KEY NOT NULL,
    flags JSONB NOT NULL DEFAULT '{"twPaksaBuka":{},"revBuka":{},"twPaksaKunci":{}}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE sireva.pemantauan_tw_access IS 'Flag Buka/Revisi/Kunci TW pemantauan; scope_key = {strategis|program|kegiatan}-{tahun}.';