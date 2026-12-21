-- Waktu terakhir laporan tahunan disimpan / diedit (daftar pimpinan & audit tampilan).
ALTER TABLE sireva.laporan_kinerja_tahunan
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP;

UPDATE sireva.laporan_kinerja_tahunan
SET updated_at = COALESCE(created_at, CURRENT_TIMESTAMP)
WHERE updated_at IS NULL;