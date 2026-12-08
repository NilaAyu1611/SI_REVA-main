-- Model baseline perencanaan (SS/SP/SK) + log audit + status verifikasi ulang
-- Kolom usulan PK: pk_usulan_indikator_{kegiatan,program,strategis}

-- Status usulan: tambah reverify (perlu verifikasi ulang setelah admin mengubah baseline)
ALTER TABLE sireva.pk_usulan_indikator_kegiatan
  DROP CONSTRAINT IF EXISTS pk_usulan_ik_status_check;
ALTER TABLE sireva.pk_usulan_indikator_kegiatan
  ADD CONSTRAINT pk_usulan_ik_status_check
  CHECK (status IN ('draft', 'proposed', 'approved', 'rejected', 'reverify'));
--> statement-breakpoint
ALTER TABLE sireva.pk_usulan_indikator_program
  DROP CONSTRAINT IF EXISTS pk_usulan_ip_status_check;
ALTER TABLE sireva.pk_usulan_indikator_program
  ADD CONSTRAINT pk_usulan_ip_status_check
  CHECK (status IN ('draft', 'proposed', 'approved', 'rejected', 'reverify'));
--> statement-breakpoint
ALTER TABLE sireva.pk_usulan_indikator_strategis
  DROP CONSTRAINT IF EXISTS pk_usulan_is_status_check;
ALTER TABLE sireva.pk_usulan_indikator_strategis
  ADD CONSTRAINT pk_usulan_is_status_check
  CHECK (status IN ('draft', 'proposed', 'approved', 'rejected', 'reverify'));
--> statement-breakpoint
-- Metadata baseline (tiga level usulan)
ALTER TABLE sireva.pk_usulan_indikator_kegiatan
  ADD COLUMN IF NOT EXISTS baseline_tahun smallint,
  ADD COLUMN IF NOT EXISTS baseline_sumber varchar(20),
  ADD COLUMN IF NOT EXISTS baseline_referensi_url text,
  ADD COLUMN IF NOT EXISTS baseline_diisi_oleh bigint,
  ADD COLUMN IF NOT EXISTS baseline_diisi_pada timestamptz;
--> statement-breakpoint
ALTER TABLE sireva.pk_usulan_indikator_program
  ADD COLUMN IF NOT EXISTS baseline_tahun smallint,
  ADD COLUMN IF NOT EXISTS baseline_sumber varchar(20),
  ADD COLUMN IF NOT EXISTS baseline_referensi_url text,
  ADD COLUMN IF NOT EXISTS baseline_diisi_oleh bigint,
  ADD COLUMN IF NOT EXISTS baseline_diisi_pada timestamptz;
--> statement-breakpoint
ALTER TABLE sireva.pk_usulan_indikator_strategis
  ADD COLUMN IF NOT EXISTS baseline_tahun smallint,
  ADD COLUMN IF NOT EXISTS baseline_sumber varchar(20),
  ADD COLUMN IF NOT EXISTS baseline_referensi_url text,
  ADD COLUMN IF NOT EXISTS baseline_diisi_oleh bigint,
  ADD COLUMN IF NOT EXISTS baseline_diisi_pada timestamptz;
--> statement-breakpoint
ALTER TABLE sireva.pk_usulan_indikator_kegiatan
  DROP CONSTRAINT IF EXISTS pk_usulan_ik_baseline_sumber_check;
ALTER TABLE sireva.pk_usulan_indikator_kegiatan
  ADD CONSTRAINT pk_usulan_ik_baseline_sumber_check
  CHECK (baseline_sumber IS NULL OR baseline_sumber IN ('otomatis', 'manual_unit', 'manual_admin'));
--> statement-breakpoint
ALTER TABLE sireva.pk_usulan_indikator_program
  DROP CONSTRAINT IF EXISTS pk_usulan_ip_baseline_sumber_check;
ALTER TABLE sireva.pk_usulan_indikator_program
  ADD CONSTRAINT pk_usulan_ip_baseline_sumber_check
  CHECK (baseline_sumber IS NULL OR baseline_sumber IN ('otomatis', 'manual_unit', 'manual_admin'));
--> statement-breakpoint
ALTER TABLE sireva.pk_usulan_indikator_strategis
  DROP CONSTRAINT IF EXISTS pk_usulan_is_baseline_sumber_check;
ALTER TABLE sireva.pk_usulan_indikator_strategis
  ADD CONSTRAINT pk_usulan_is_baseline_sumber_check
  CHECK (baseline_sumber IS NULL OR baseline_sumber IN ('otomatis', 'manual_unit', 'manual_admin'));
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'pk_usulan_ik_baseline_diisi_oleh_fkey'
  ) THEN
    ALTER TABLE sireva.pk_usulan_indikator_kegiatan
      ADD CONSTRAINT pk_usulan_ik_baseline_diisi_oleh_fkey
      FOREIGN KEY (baseline_diisi_oleh) REFERENCES sireva.users(id) ON DELETE SET NULL;
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'pk_usulan_ip_baseline_diisi_oleh_fkey'
  ) THEN
    ALTER TABLE sireva.pk_usulan_indikator_program
      ADD CONSTRAINT pk_usulan_ip_baseline_diisi_oleh_fkey
      FOREIGN KEY (baseline_diisi_oleh) REFERENCES sireva.users(id) ON DELETE SET NULL;
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'pk_usulan_is_baseline_diisi_oleh_fkey'
  ) THEN
    ALTER TABLE sireva.pk_usulan_indikator_strategis
      ADD CONSTRAINT pk_usulan_is_baseline_diisi_oleh_fkey
      FOREIGN KEY (baseline_diisi_oleh) REFERENCES sireva.users(id) ON DELETE SET NULL;
  END IF;
END $$;
--> statement-breakpoint
-- Salin link lama → nama baru
UPDATE sireva.pk_usulan_indikator_kegiatan
SET baseline_referensi_url = NULLIF(btrim(COALESCE(baseline_link_referensi, baseline_referensi_url, '')), '')
WHERE baseline_referensi_url IS NULL
  AND btrim(COALESCE(baseline_link_referensi, '')) <> '';
--> statement-breakpoint
UPDATE sireva.pk_usulan_indikator_program
SET baseline_referensi_url = NULLIF(btrim(COALESCE(baseline_link_referensi, baseline_referensi_url, '')), '')
WHERE baseline_referensi_url IS NULL
  AND btrim(COALESCE(baseline_link_referensi, '')) <> '';
--> statement-breakpoint
UPDATE sireva.pk_usulan_indikator_strategis
SET baseline_referensi_url = NULLIF(btrim(COALESCE(baseline_link_referensi, baseline_referensi_url, '')), '')
WHERE baseline_referensi_url IS NULL
  AND btrim(COALESCE(baseline_link_referensi, '')) <> '';
--> statement-breakpoint
-- 0 tanpa dokumen = belum diisi (NULL), kecuali ada URL
UPDATE sireva.pk_usulan_indikator_kegiatan
SET baseline_nilai = NULL, baseline_sumber = NULL
WHERE baseline_nilai = 0
  AND btrim(COALESCE(baseline_referensi_url, baseline_link_referensi, '')) = '';
--> statement-breakpoint
UPDATE sireva.pk_usulan_indikator_program
SET baseline_nilai = NULL, baseline_sumber = NULL
WHERE baseline_nilai = 0
  AND btrim(COALESCE(baseline_referensi_url, baseline_link_referensi, '')) = '';
--> statement-breakpoint
UPDATE sireva.pk_usulan_indikator_strategis
SET baseline_nilai = NULL, baseline_sumber = NULL
WHERE baseline_nilai = 0
  AND btrim(COALESCE(baseline_referensi_url, baseline_link_referensi, '')) = '';
--> statement-breakpoint
-- Audit baseline terpisah dari override manual lama
CREATE TABLE IF NOT EXISTS sireva.planning_baseline_logs (
  id bigserial PRIMARY KEY,
  level varchar(20) NOT NULL,
  pk_usulan_id bigint NOT NULL,
  nilai_lama numeric,
  nilai_baru numeric,
  url_lama text,
  url_baru text,
  alasan text,
  diubah_oleh bigint REFERENCES sireva.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT NOW(),
  CONSTRAINT planning_baseline_logs_level_check
    CHECK (level IN ('kegiatan', 'program', 'strategis'))
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_planning_baseline_logs_usulan
  ON sireva.planning_baseline_logs (level, pk_usulan_id, created_at DESC);