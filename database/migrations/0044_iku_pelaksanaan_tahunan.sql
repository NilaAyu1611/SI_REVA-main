-- Penandaan tahunan: indikator Renstra tidak dilaksanakan / ditunda (tanpa hapus master).
-- Baris hanya untuk pengecualian; default = dilaksanakan (tidak ada baris).

CREATE TABLE IF NOT EXISTS sireva.iku_pelaksanaan_tahunan (
  id BIGSERIAL PRIMARY KEY,
  tahun INTEGER NOT NULL,
  level VARCHAR(16) NOT NULL CHECK (level IN ('strategis', 'program', 'kegiatan')),
  indikator_id BIGINT NOT NULL,
  unit_kerja_id BIGINT NOT NULL REFERENCES sireva.unit_kerja (id),
  pelaksanaan VARCHAR(24) NOT NULL CHECK (pelaksanaan IN ('tidak_dilaksanakan', 'ditunda')),
  catatan TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tahun, level, indikator_id, unit_kerja_id)
);

CREATE INDEX IF NOT EXISTS idx_iku_pelaksanaan_tahun_level
  ON sireva.iku_pelaksanaan_tahunan (tahun, level);