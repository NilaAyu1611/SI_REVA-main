-- Indikator usulan unit: teks di usulan PK dulu; indikator_kinerja dibuat setelah verifikator setuju.

ALTER TABLE sireva.pk_usulan_indikator_kegiatan
  ALTER COLUMN indikator_kinerja_id DROP NOT NULL;

ALTER TABLE sireva.pk_usulan_indikator_kegiatan
  ADD COLUMN IF NOT EXISTS nama_iku_usulan VARCHAR(500),
  ADD COLUMN IF NOT EXISTS satuan_usulan VARCHAR(120);

ALTER TABLE sireva.pk_usulan_indikator_kegiatan
  DROP CONSTRAINT IF EXISTS pk_usulan_ik_uniq;

CREATE UNIQUE INDEX IF NOT EXISTS pk_usulan_ik_uniq_linked
  ON sireva.pk_usulan_indikator_kegiatan (indikator_kinerja_id, unit_kerja_id, tahun)
  WHERE indikator_kinerja_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS pk_usulan_ik_uniq_pending
  ON sireva.pk_usulan_indikator_kegiatan (
    sk_id, unit_kerja_id, tahun, lower(btrim(nama_iku_usulan))
  )
  WHERE indikator_kinerja_id IS NULL AND nama_iku_usulan IS NOT NULL;

COMMENT ON COLUMN sireva.pk_usulan_indikator_kegiatan.nama_iku_usulan IS
  'Nama indikator usulan unit sebelum disetujui verifikator (belum ada di indikator_kinerja).';
