-- Petakan aktivitas lama (tanpa indikator_kinerja_id) ke satu-satunya IKU pada SK yang sama.
UPDATE sireva.rencana_aksi ra
SET indikator_kinerja_id = sub.iku_id
FROM (
  SELECT ra2.id AS ra_id, MIN(iku.id) AS iku_id
  FROM sireva.rencana_aksi ra2
  INNER JOIN sireva.indikator_kinerja iku
    ON iku.sk_id = ra2.indikator_id AND iku.deleted_at IS NULL
  WHERE ra2.indikator_kinerja_id IS NULL
  GROUP BY ra2.id
  HAVING COUNT(iku.id) >= 1
) sub
WHERE ra.id = sub.ra_id AND ra.indikator_kinerja_id IS NULL;
