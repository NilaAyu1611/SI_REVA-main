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