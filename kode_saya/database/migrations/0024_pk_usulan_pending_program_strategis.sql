-- Indikator usulan unit (program & strategis): teks di usulan PK dulu;
-- baris indikator_program / indikator_strategis dibuat setelah verifikator setuju.

-- Program
ALTER TABLE sireva.pk_usulan_indikator_program
  ALTER COLUMN indikator_program_id DROP NOT NULL;

ALTER TABLE sireva.pk_usulan_indikator_program
  ADD COLUMN IF NOT EXISTS nama_iku_usulan VARCHAR(500),
  ADD COLUMN IF NOT EXISTS satuan_usulan VARCHAR(120);

ALTER TABLE sireva.pk_usulan_indikator_program
  DROP CONSTRAINT IF EXISTS pk_usulan_ip_uniq;

CREATE UNIQUE INDEX IF NOT EXISTS pk_usulan_ip_uniq_linked
  ON sireva.pk_usulan_indikator_program (indikator_program_id, unit_kerja_id, tahun)
  WHERE indikator_program_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS pk_usulan_ip_uniq_pending
  ON sireva.pk_usulan_indikator_program (
    sp_id, unit_kerja_id, tahun, lower(btrim(nama_iku_usulan))
  )
  WHERE indikator_program_id IS NULL AND nama_iku_usulan IS NOT NULL;

-- Strategis
ALTER TABLE sireva.pk_usulan_indikator_strategis
  ALTER COLUMN indikator_strategis_id DROP NOT NULL;

ALTER TABLE sireva.pk_usulan_indikator_strategis
  ADD COLUMN IF NOT EXISTS nama_iku_usulan VARCHAR(500),
  ADD COLUMN IF NOT EXISTS satuan_usulan VARCHAR(120);

ALTER TABLE sireva.pk_usulan_indikator_strategis
  DROP CONSTRAINT IF EXISTS pk_usulan_iss_uniq;

CREATE UNIQUE INDEX IF NOT EXISTS pk_usulan_is_uniq_linked
  ON sireva.pk_usulan_indikator_strategis (indikator_strategis_id, unit_kerja_id, tahun)
  WHERE indikator_strategis_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS pk_usulan_is_uniq_pending
  ON sireva.pk_usulan_indikator_strategis (
    ss_id, unit_kerja_id, tahun, lower(btrim(nama_iku_usulan))
  )
  WHERE indikator_strategis_id IS NULL AND nama_iku_usulan IS NOT NULL;