ALTER TABLE sireva.rencana_aksi
  ADD COLUMN IF NOT EXISTS indikator_kinerja_id integer;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'rencana_aksi_indikator_kinerja_id_fkey'
  ) THEN
    ALTER TABLE sireva.rencana_aksi
      ADD CONSTRAINT rencana_aksi_indikator_kinerja_id_fkey
      FOREIGN KEY (indikator_kinerja_id)
      REFERENCES sireva.indikator_kinerja(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Satu IKU per SK: petakan aktivitas lama ke indikator tersebut.
UPDATE sireva.rencana_aksi ra
SET indikator_kinerja_id = sub.iku_id
FROM (
  SELECT ra2.id AS ra_id, MIN(iku.id) AS iku_id
  FROM sireva.rencana_aksi ra2
  INNER JOIN sireva.indikator_kinerja iku
    ON iku.sk_id = ra2.indikator_id AND iku.deleted_at IS NULL
  GROUP BY ra2.id
  HAVING COUNT(iku.id) = 1
) sub
WHERE ra.id = sub.ra_id AND ra.indikator_kinerja_id IS NULL;
