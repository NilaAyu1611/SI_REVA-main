-- Visi lama tanpa periode_id bentrok penomoran periode baru
UPDATE sireva.visi v
SET periode_id = p.id
FROM (
    SELECT id FROM sireva.periode ORDER BY tahun_mulai ASC NULLS LAST LIMIT 1
) p
WHERE v.periode_id IS NULL;
--> statement-breakpoint
WITH ranked AS (
    SELECT
        id,
        ROW_NUMBER() OVER (
            PARTITION BY COALESCE(periode_id, -1)
            ORDER BY id
        ) AS rn
    FROM sireva.visi
)
UPDATE sireva.visi v
SET kode = 'V.' || LPAD(ranked.rn::text, 2, '0')
FROM ranked
WHERE v.id = ranked.id;