-- Arsip isi laporan pemantauan per pengajuan unit (SS/SP/SK × triwulan)
CREATE TABLE IF NOT EXISTS sireva.pemantauan_laporan_versi (
  id bigserial PRIMARY KEY NOT NULL,
  tahun smallint NOT NULL,
  unit_kerja_id integer NOT NULL,
  triwulan varchar(4) NOT NULL,
  versi_no integer NOT NULL,
  snapshot jsonb NOT NULL,
  lampiran jsonb DEFAULT '[]'::jsonb NOT NULL,
  is_final boolean DEFAULT false NOT NULL,
  created_at timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
  CONSTRAINT pemantauan_laporan_versi_uq UNIQUE (tahun, unit_kerja_id, triwulan, versi_no)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS pemantauan_laporan_versi_lookup_idx
  ON sireva.pemantauan_laporan_versi (tahun, unit_kerja_id, triwulan, versi_no DESC);
--> statement-breakpoint
COMMENT ON TABLE sireva.pemantauan_laporan_versi IS
  'Snapshot immutable seluruh baris kinerja_level_laporan unit pada saat pengajuan (Ajukan/Ajukan ulang).';
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS sireva.pemantauan_laporan_riwayat (
  id bigserial PRIMARY KEY NOT NULL,
  tahun smallint NOT NULL,
  unit_kerja_id integer NOT NULL,
  triwulan varchar(4) NOT NULL,
  level varchar(20),
  record_id varchar(64),
  event_type varchar(32) NOT NULL,
  versi_id bigint,
  actor_role varchar(24) DEFAULT 'unit' NOT NULL,
  label varchar(255) DEFAULT '' NOT NULL,
  status varchar(32),
  catatan text,
  created_at timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
  CONSTRAINT pemantauan_laporan_riwayat_event_check CHECK (
    event_type IN (
      'draft_saved',
      'submitted',
      'resubmitted',
      'rejected',
      'approved'
    )
  ),
  CONSTRAINT pemantauan_laporan_riwayat_versi_fkey
    FOREIGN KEY (versi_id) REFERENCES sireva.pemantauan_laporan_versi (id)
    ON DELETE SET NULL ON UPDATE NO ACTION
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS pemantauan_laporan_riwayat_lookup_idx
  ON sireva.pemantauan_laporan_riwayat (tahun, unit_kerja_id, triwulan, created_at DESC);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS pemantauan_laporan_riwayat_versi_idx
  ON sireva.pemantauan_laporan_riwayat (versi_id);
--> statement-breakpoint
COMMENT ON TABLE sireva.pemantauan_laporan_riwayat IS
  'Riwayat aktivitas pemantauan (server) dengan tautan ke versi snapshot bila relevan.';