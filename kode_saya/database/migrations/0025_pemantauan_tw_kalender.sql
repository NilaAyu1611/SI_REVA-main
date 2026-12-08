CREATE TABLE IF NOT EXISTS sireva.pemantauan_tw_kalender (
    tahun INTEGER PRIMARY KEY,
    windows JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE sireva.pemantauan_tw_kalender IS 'Jendela pengisian & periode capaian triwulan I–IV per tahun laporan.';