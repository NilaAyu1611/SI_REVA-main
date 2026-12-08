-- Laporan capaian per indikator × triwulan
CREATE TABLE IF NOT EXISTS sireva.kinerja_level_laporan (
  id serial PRIMARY KEY,
  level varchar(20) NOT NULL,
  record_id varchar(64) NOT NULL,
  unit_kerja_id integer,
  unit_kerja_nama varchar(255) DEFAULT '' NOT NULL,
  tahun integer NOT NULL,
  triwulan varchar(4) NOT NULL,
  target_pk_disetujui numeric,
  realisasi numeric,
  link_referensi text DEFAULT '' NOT NULL,
  analisa text DEFAULT '' NOT NULL,
  status varchar(32) NOT NULL DEFAULT 'draft',
  catatan_verifikator text,
  payload jsonb,
  updated_at timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
  CONSTRAINT kinerja_level_laporan_uq UNIQUE (level, record_id, tahun, triwulan)
);

CREATE INDEX IF NOT EXISTS kinerja_level_laporan_tahun_level_idx
  ON sireva.kinerja_level_laporan (tahun, level);

COMMENT ON TABLE sireva.kinerja_level_laporan IS
  'Laporan pemantauan SS/SP/SK per indikator dan triwulan; dipakai verifikator, unit, super admin.';