-- Sasaran kegiatan (SK) unik per unit Eselon II, bukan per induk SP (beberapa unit bisa satu SP jembatan).
ALTER TABLE sireva.sasaran_kegiatan DROP CONSTRAINT IF EXISTS sasaran_kegiatan_sp_id_kode_sk_uniq;
ALTER TABLE sireva.sasaran_kegiatan DROP CONSTRAINT IF EXISTS sasaran_kegiatan_sp_id_nomor_urut_uniq;

CREATE UNIQUE INDEX IF NOT EXISTS sasaran_kegiatan_unit_kode_sk_uniq
  ON sireva.sasaran_kegiatan (unit_kerja_id, kode_sk)
  WHERE deleted_at IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS sasaran_kegiatan_unit_nomor_urut_uniq
  ON sireva.sasaran_kegiatan (unit_kerja_id, nomor_urut)
  WHERE deleted_at IS NULL;
