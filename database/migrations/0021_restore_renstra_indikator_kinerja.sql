-- Pulihkan indikator Renstra yang ter-soft-delete saat "hapus dari daftar" unit
-- (sebelum patch: salah klasifikasi usulan_unit atau DELETE master ikut terpanggil).

-- 1) Koreksi sumber: yang punya target tahunan Renstra = master, bukan usulan unit.
UPDATE sireva.indikator_kinerja iku
SET sumber = 'renstra'
WHERE COALESCE(iku.sumber, 'renstra') = 'usulan_unit'
  AND (
    EXISTS (
      SELECT 1
      FROM sireva.target_indikator_kegiatan tik
      WHERE tik.id_iku = iku.id
        AND tik.target_nilai IS NOT NULL
    )
    OR NULLIF(TRIM(COALESCE(iku.target, '')), '') IS NOT NULL
  );

-- 2) Aktifkan kembali indikator Renstra yang terhapus (soft delete).
UPDATE sireva.indikator_kinerja iku
SET deleted_at = NULL,
    is_active = true,
    sumber = 'renstra',
    updated_at = CURRENT_TIMESTAMP
WHERE iku.deleted_at IS NOT NULL
  AND (
    COALESCE(iku.sumber, 'renstra') = 'renstra'
    OR EXISTS (
      SELECT 1
      FROM sireva.target_indikator_kegiatan tik
      WHERE tik.id_iku = iku.id
        AND tik.target_nilai IS NOT NULL
    )
    OR NULLIF(TRIM(COALESCE(iku.target, '')), '') IS NOT NULL
  );
