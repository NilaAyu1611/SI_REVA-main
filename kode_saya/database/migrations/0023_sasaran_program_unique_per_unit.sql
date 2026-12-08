-- Sasaran program (SP) unik per unit Eselon I — selaras master UI & syncSpLocalCodes.
ALTER TABLE sireva.sasaran_program DROP CONSTRAINT IF EXISTS sasaran_program_ss_id_kode_sp_uniq;
ALTER TABLE sireva.sasaran_program DROP CONSTRAINT IF EXISTS sasaran_program_ss_id_nomor_urut_uniq;

CREATE UNIQUE INDEX IF NOT EXISTS sasaran_program_unit_kode_sp_uniq
  ON sireva.sasaran_program (unit_kerja_id, kode_sp)
  WHERE deleted_at IS NULL AND unit_kerja_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS sasaran_program_unit_nomor_urut_uniq
  ON sireva.sasaran_program (unit_kerja_id, nomor_urut)
  WHERE deleted_at IS NULL AND unit_kerja_id IS NOT NULL;