-- Gabungkan unit legacy "biro renaku" ke canonical BIRO_RENKEU (Excel: Biro Perencanaan dan Keuangan)
WITH canon AS (
	SELECT id, nama FROM "sireva"."unit_kerja" WHERE "kode" = 'BIRO_RENKEU' ORDER BY id LIMIT 1
),
dups AS (
	SELECT u.id
	FROM "sireva"."unit_kerja" u
	CROSS JOIN canon c
	WHERE u.id <> c.id
		AND (
			lower(btrim(u.nama)) IN ('biro renaku', 'biro renakeu')
			OR lower(btrim(u.nama)) = 'biro renaku'
		)
)
UPDATE "sireva"."users" t
SET "unit_kerja_id" = (SELECT id FROM canon),
	"unit_kerja" = (SELECT nama FROM canon)
WHERE t."unit_kerja_id" IN (SELECT id FROM dups);

WITH canon AS (
	SELECT id FROM "sireva"."unit_kerja" WHERE "kode" = 'BIRO_RENKEU' ORDER BY id LIMIT 1
),
dups AS (
	SELECT u.id
	FROM "sireva"."unit_kerja" u
	CROSS JOIN canon c
	WHERE u.id <> c.id
		AND lower(btrim(u.nama)) IN ('biro renaku', 'biro renakeu')
)
UPDATE "sireva"."user_roles" ur
SET "unit_kerja_id" = (SELECT id FROM canon)
WHERE ur."unit_kerja_id" IN (SELECT id FROM dups);

WITH canon AS (
	SELECT id FROM "sireva"."unit_kerja" WHERE "kode" = 'BIRO_RENKEU' ORDER BY id LIMIT 1
),
dups AS (
	SELECT u.id
	FROM "sireva"."unit_kerja" u
	CROSS JOIN canon c
	WHERE u.id <> c.id
		AND lower(btrim(u.nama)) IN ('biro renaku', 'biro renakeu')
)
UPDATE "sireva"."unit_kerja" child
SET "parent_id" = (SELECT id FROM canon)
WHERE child."parent_id" IN (SELECT id FROM dups);

WITH canon AS (
	SELECT id FROM "sireva"."unit_kerja" WHERE "kode" = 'BIRO_RENKEU' ORDER BY id LIMIT 1
),
dups AS (
	SELECT u.id
	FROM "sireva"."unit_kerja" u
	CROSS JOIN canon c
	WHERE u.id <> c.id
		AND lower(btrim(u.nama)) IN ('biro renaku', 'biro renakeu')
)
DELETE FROM "sireva"."unit_kerja" u
WHERE u.id IN (SELECT id FROM dups);
