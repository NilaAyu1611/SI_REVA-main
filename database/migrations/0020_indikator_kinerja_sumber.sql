-- Bedakan indikator Renstra vs usulan unit (boleh dihapus saat keluar dari daftar perencanaan).
ALTER TABLE sireva.indikator_kinerja
  ADD COLUMN IF NOT EXISTS sumber VARCHAR(32) NOT NULL DEFAULT 'renstra';

COMMENT ON COLUMN sireva.indikator_kinerja.sumber IS 'renstra | usulan_unit';

-- Jangan ubah sumber master Renstra di migrasi awal; koreksi & pemulihan di 0021_restore_renstra_indikator_kinerja.sql
