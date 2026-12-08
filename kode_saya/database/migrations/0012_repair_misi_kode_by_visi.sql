-- Perbaiki kode misi: V-{nomor visi}.{urut misi di visi tersebut}

WITH visi_rank AS (
    SELECT
        id,
        COALESCE(
            (regexp_match(trim(kode), '^V-([0-9]+)$', 'i'))[1]::int,
            ROW_NUMBER() OVER (ORDER BY id)::int
        ) AS vn
    FROM sireva.visi
),
misi_rank AS (
    SELECT
        m.id,
        vr.vn,
        ROW_NUMBER() OVER (PARTITION BY m.visi_id ORDER BY m.id) AS mn
    FROM sireva.misi m
    INNER JOIN visi_rank vr ON vr.id = m.visi_id
)
UPDATE sireva.misi m
SET kode = 'V-' || mr.vn || '.' || mr.mn
FROM misi_rank mr
WHERE m.id = mr.id;
