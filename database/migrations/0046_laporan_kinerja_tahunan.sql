CREATE TABLE IF NOT EXISTS sireva.laporan_kinerja_tahunan (
  id serial PRIMARY KEY,
  tahun integer NOT NULL,
  unit_kerja varchar(255) NOT NULL,
  ringkasan_eksekutif text DEFAULT '' NOT NULL,
  kata_pengantar text DEFAULT '' NOT NULL,
  latar_belakang text DEFAULT '' NOT NULL,
  tugas_fungsi_struktur text DEFAULT '' NOT NULL,
  kesimpulan text DEFAULT '' NOT NULL,
  langkah_strategis text DEFAULT '' NOT NULL,
  informasi_tambahan text,
  lampiran_url text,
  status varchar(50) DEFAULT 'Draft' NOT NULL,
  snapshot_capaian jsonb,
  created_at timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
  CONSTRAINT laporan_kinerja_tahunan_uq UNIQUE (tahun, unit_kerja)
);

COMMENT ON TABLE sireva.laporan_kinerja_tahunan IS
  'Header dokumen laporan kinerja tahunan per unit; matriks capaian disimpan di snapshot_capaian.';