-- Waktu terakhir laporan triwulan disimpan (untuk daftar pimpinan / audit tampilan).
ALTER TABLE sireva.laporan_kinerja_triwulan
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

UPDATE sireva.laporan_kinerja_triwulan
SET updated_at = COALESCE(created_at, CURRENT_TIMESTAMP)
WHERE updated_at IS NULL;