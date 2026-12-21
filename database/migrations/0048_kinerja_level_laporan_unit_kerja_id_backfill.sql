-- Isi unit_kerja_id pada laporan pemantauan yang hanya punya nama unit (data sebelum sinkron diperbaiki).
UPDATE sireva.kinerja_level_laporan kl
SET unit_kerja_id = uk.id
FROM sireva.unit_kerja uk
WHERE kl.unit_kerja_id IS NULL
  AND kl.unit_kerja_nama IS NOT NULL
  AND TRIM(kl.unit_kerja_nama) <> ''
  AND LOWER(TRIM(uk.nama)) = LOWER(TRIM(kl.unit_kerja_nama));