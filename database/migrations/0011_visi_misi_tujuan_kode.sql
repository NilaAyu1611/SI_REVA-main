
ALTER TABLE sireva.visi ADD COLUMN IF NOT EXISTS kode varchar(20);

ALTER TABLE sireva.misi ALTER COLUMN kode TYPE varchar(20);
ALTER TABLE sireva.tujuan ALTER COLUMN kode TYPE varchar(20);

WITH ranked AS (
    SELECT id, ROW_NUMBER() OVER (ORDER BY id) AS rn FROM sireva.visi
)
UPDATE sireva.visi v
SET kode = 'V.' || ranked.rn
FROM ranked
WHERE v.id = ranked.id AND (v.kode IS NULL OR trim(v.kode) = '');

WITH visi_rank AS (
    SELECT id, ROW_NUMBER() OVER (ORDER BY id) AS vn FROM sireva.visi
),
misi_rank AS (
    SELECT m.id,
           vr.vn,
           ROW_NUMBER() OVER (PARTITION BY m.visi_id ORDER BY m.id) AS mn
    FROM sireva.misi m
    INNER JOIN visi_rank vr ON vr.id = m.visi_id
)
UPDATE sireva.misi m
SET kode = 'V.' || mr.vn || '.' || mr.mn
FROM misi_rank mr
WHERE m.id = mr.id AND (m.kode IS NULL OR trim(m.kode) = '' OR m.kode !~ '^V\\.[0-9]+\\.[0-9]+$');

WITH ranked AS (
    SELECT id, ROW_NUMBER() OVER (ORDER BY id) AS rn FROM sireva.tujuan
)
UPDATE sireva.tujuan t
SET kode = 'T.' || ranked.rn
FROM ranked
WHERE t.id = ranked.id AND (t.kode IS NULL OR trim(t.kode) = '' OR t.kode !~ '^T\\.[0-9]+$');
