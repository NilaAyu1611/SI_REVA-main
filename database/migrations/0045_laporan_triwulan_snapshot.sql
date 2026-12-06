-- Salinan matriks PK & capaian saat laporan diajukan / disahkan
ALTER TABLE sireva.laporan_kinerja_triwulan
  ADD COLUMN IF NOT EXISTS snapshot_capaian jsonb;

COMMENT ON COLUMN sireva.laporan_kinerja_triwulan.snapshot_capaian IS
  'Snapshot dokumen Bab I–II (PK + capaian pemantauan approved) pada saat submit/approve';