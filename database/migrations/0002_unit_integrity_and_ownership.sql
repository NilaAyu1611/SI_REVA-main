CREATE TEMP TABLE "_unit_merge_map" ON COMMIT DROP AS
SELECT dup.id AS "dup_id", canon.id AS "canonical_id"
FROM (VALUES
	('Kepala LAN', 'LAN'),
	('Kedeputian Bidang Peningkatan Kualitas Kebijakan Administrasi Negara', 'DEPUTI_PKKAN'),
	('Kedeputian Bidang Transformasi Pembelajaran Aparatur Sipil Negara', 'DEPUTI_TPASN'),
	('Kedeputian Bidang Penyelenggaraan Pengembangan Kapasitas Aparatur Sipil Negara', 'DEPUTI_PPKASN'),
	('Kedeputian Bidang Penjaminan Mutu Pengembangan Kapasitas dan Pembelajaran Aparatur Sipil Negara', 'DEPUTI_PMPKPASN')
) AS alias("legacy_nama", "kode")
JOIN "sireva"."unit_kerja" dup
	ON dup."kode" IS NULL
	AND btrim(regexp_replace(lower(dup."nama"), '[[:space:]]+', ' ', 'g')) = lower(alias."legacy_nama")
JOIN "sireva"."unit_kerja" canon ON canon."kode" = alias."kode";
--> statement-breakpoint
ALTER TABLE "sireva"."sasaran_strategis" ADD COLUMN IF NOT EXISTS "unit_kerja_id" integer;
--> statement-breakpoint
ALTER TABLE "sireva"."sasaran_program" ADD COLUMN IF NOT EXISTS "unit_kerja_id" integer;
--> statement-breakpoint
ALTER TABLE "sireva"."sasaran_kegiatan" ADD COLUMN IF NOT EXISTS "unit_kerja_id" integer;
--> statement-breakpoint
UPDATE "sireva"."unit_kerja" child SET "parent_id" = m."canonical_id" FROM "_unit_merge_map" m WHERE child."parent_id" = m."dup_id";
--> statement-breakpoint
UPDATE "sireva"."users" t SET "unit_kerja_id" = m."canonical_id" FROM "_unit_merge_map" m WHERE t."unit_kerja_id" = m."dup_id";
--> statement-breakpoint
UPDATE "sireva"."perjanjian_kinerja" t SET "unit_kerja_id" = m."canonical_id" FROM "_unit_merge_map" m WHERE t."unit_kerja_id" = m."dup_id";
--> statement-breakpoint
UPDATE "sireva"."sasaran_program" t SET "unit_kerja_id" = m."canonical_id" FROM "_unit_merge_map" m WHERE t."unit_kerja_id" = m."dup_id";
--> statement-breakpoint
UPDATE "sireva"."sasaran_kegiatan" t SET "unit_kerja_id" = m."canonical_id" FROM "_unit_merge_map" m WHERE t."unit_kerja_id" = m."dup_id";
--> statement-breakpoint
UPDATE "sireva"."sasaran_program_unit_kerja" t SET "unit_kerja_id" = m."canonical_id" FROM "_unit_merge_map" m WHERE t."unit_kerja_id" = m."dup_id";
--> statement-breakpoint
DO $$
BEGIN
	IF EXISTS (
		SELECT 1 FROM information_schema.tables
		WHERE table_schema = 'sireva' AND table_name = 'iku_unit_kerja'
	) THEN
		UPDATE "sireva"."iku_unit_kerja" t
		SET "unit_kerja_id" = m."canonical_id"
		FROM "_unit_merge_map" m
		WHERE t."unit_kerja_id" = m."dup_id";
	END IF;
END
$$;
--> statement-breakpoint
UPDATE "sireva"."realisasi_indikator" t SET "unit_id" = m."canonical_id" FROM "_unit_merge_map" m WHERE t."unit_id" = m."dup_id";
--> statement-breakpoint
DO $$
BEGIN
	IF EXISTS (
		SELECT 1 FROM information_schema.tables
		WHERE table_schema = 'sireva' AND table_name = 'rencana_aksi_indikator'
	) THEN
		UPDATE "sireva"."rencana_aksi_indikator" t
		SET "unit_pelaksana_id" = m."canonical_id"
		FROM "_unit_merge_map" m
		WHERE t."unit_pelaksana_id" = m."dup_id";
	END IF;
END
$$;
--> statement-breakpoint
INSERT INTO "sireva"."user_roles" ("user_id", "role_id", "unit_kerja_id")
SELECT ur."user_id", ur."role_id", m."canonical_id"
FROM "sireva"."user_roles" ur
JOIN "_unit_merge_map" m ON m."dup_id" = ur."unit_kerja_id"
ON CONFLICT DO NOTHING;
--> statement-breakpoint
DELETE FROM "sireva"."user_roles" ur USING "_unit_merge_map" m WHERE ur."unit_kerja_id" = m."dup_id";
--> statement-breakpoint
DELETE FROM "sireva"."unit_kerja" u USING "_unit_merge_map" m WHERE u."id" = m."dup_id";
--> statement-breakpoint
UPDATE "sireva"."sasaran_strategis" ss
SET "unit_kerja_id" = (SELECT u."id" FROM "sireva"."unit_kerja" u WHERE u."kode" = 'LAN')
WHERE ss."unit_kerja_id" IS NULL;
--> statement-breakpoint
WITH normalized_units AS (
	SELECT u."id", u."level",
		btrim(regexp_replace(lower(u."nama"), '[[:space:]]+', ' ', 'g')) AS "nama_norm"
	FROM "sireva"."unit_kerja" u
	WHERE u."kode" IS NOT NULL
), matched AS (
	SELECT sp."id" AS "sp_id", n."id" AS "unit_id"
	FROM "sireva"."sasaran_program" sp
	JOIN normalized_units n
		ON n."nama_norm" = regexp_replace(btrim(regexp_replace(lower(sp."pengampu"), '[[:space:]]+', ' ', 'g')), '^kedeputian ', 'deputi ')
	WHERE sp."unit_kerja_id" IS NULL AND sp."pengampu" IS NOT NULL
)
UPDATE "sireva"."sasaran_program" sp SET "unit_kerja_id" = matched."unit_id" FROM matched WHERE sp."id" = matched."sp_id";
--> statement-breakpoint
WITH normalized_units AS (
	SELECT u."id", btrim(regexp_replace(lower(u."nama"), '[[:space:]]+', ' ', 'g')) AS "nama_norm"
	FROM "sireva"."unit_kerja" u
	WHERE u."kode" IS NOT NULL
), matched AS (
	SELECT sk."id" AS "sk_id", n."id" AS "unit_id"
	FROM "sireva"."sasaran_kegiatan" sk
	JOIN normalized_units n
		ON n."nama_norm" = regexp_replace(btrim(regexp_replace(lower(sk."pengampu"), '[[:space:]]+', ' ', 'g')), '^kedeputian ', 'deputi ')
	WHERE sk."unit_kerja_id" IS NULL AND sk."pengampu" IS NOT NULL
)
UPDATE "sireva"."sasaran_kegiatan" sk SET "unit_kerja_id" = matched."unit_id" FROM matched WHERE sk."id" = matched."sk_id";
--> statement-breakpoint
ALTER TABLE "sireva"."sasaran_strategis" ADD CONSTRAINT "sasaran_strategis_unit_kerja_id_fkey" FOREIGN KEY ("unit_kerja_id") REFERENCES "sireva"."unit_kerja"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "sireva"."sasaran_program" ADD CONSTRAINT "sasaran_program_unit_kerja_id_fkey" FOREIGN KEY ("unit_kerja_id") REFERENCES "sireva"."unit_kerja"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "sireva"."sasaran_kegiatan" ADD CONSTRAINT "sasaran_kegiatan_unit_kerja_id_fkey" FOREIGN KEY ("unit_kerja_id") REFERENCES "sireva"."unit_kerja"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
DO $$
BEGIN
	IF NOT EXISTS (
		SELECT 1 FROM pg_constraint WHERE conname = 'realisasi_indikator_unit_id_fkey'
	) THEN
		ALTER TABLE "sireva"."realisasi_indikator"
			ADD CONSTRAINT "realisasi_indikator_unit_id_fkey"
			FOREIGN KEY ("unit_id") REFERENCES "sireva"."unit_kerja"("id")
			ON DELETE restrict ON UPDATE cascade;
	END IF;
END
$$;
--> statement-breakpoint
DO $$
BEGIN
	IF EXISTS (
		SELECT 1 FROM information_schema.tables
		WHERE table_schema = 'sireva' AND table_name = 'rencana_aksi_indikator'
	) AND EXISTS (
		SELECT 1 FROM information_schema.columns
		WHERE table_schema = 'sireva' AND table_name = 'rencana_aksi_indikator' AND column_name = 'unit_pelaksana_id'
	) AND NOT EXISTS (
		SELECT 1 FROM pg_constraint
		WHERE conname = 'rencana_aksi_indikator_unit_pelaksana_id_fkey'
	) THEN
		ALTER TABLE "sireva"."rencana_aksi_indikator"
			ADD CONSTRAINT "rencana_aksi_indikator_unit_pelaksana_id_fkey"
			FOREIGN KEY ("unit_pelaksana_id") REFERENCES "sireva"."unit_kerja"("id")
			ON DELETE restrict ON UPDATE cascade;
	END IF;
END
$$;
--> statement-breakpoint
ALTER TABLE "sireva"."unit_kerja" ADD CONSTRAINT "unit_kerja_parent_not_self_check" CHECK ("parent_id" IS NULL OR "parent_id" <> "id");--> statement-breakpoint
ALTER TABLE "sireva"."unit_kerja" ADD CONSTRAINT "unit_kerja_level_check" CHECK ("level" IS NULL OR "level" BETWEEN 0 AND 2);
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "sireva"."enforce_unit_kerja_parent_level"() RETURNS trigger AS $$
DECLARE parent_level integer;
BEGIN
	IF NEW."parent_id" IS NULL THEN
		RETURN NEW;
	END IF;
	SELECT "level" INTO parent_level FROM "sireva"."unit_kerja" WHERE "id" = NEW."parent_id";
	IF parent_level IS NOT NULL AND NEW."level" IS NOT NULL AND parent_level >= NEW."level" THEN
		RAISE EXCEPTION 'unit_kerja % must be at a deeper level than its parent (parent level %, unit level %)', NEW."id", parent_level, NEW."level";
	END IF;
	RETURN NEW;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER "unit_kerja_parent_level_trg"
BEFORE INSERT OR UPDATE OF "parent_id", "level" ON "sireva"."unit_kerja"
FOR EACH ROW EXECUTE FUNCTION "sireva"."enforce_unit_kerja_parent_level"();
--> statement-breakpoint
CREATE INDEX "unit_kerja_parent_id_idx" ON "sireva"."unit_kerja" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "unit_kerja_level_idx" ON "sireva"."unit_kerja" USING btree ("level");--> statement-breakpoint
CREATE INDEX "user_roles_user_id_idx" ON "sireva"."user_roles" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_roles_unit_kerja_id_idx" ON "sireva"."user_roles" USING btree ("unit_kerja_id");--> statement-breakpoint
CREATE INDEX "users_unit_kerja_id_idx" ON "sireva"."users" USING btree ("unit_kerja_id");--> statement-breakpoint
CREATE INDEX "sasaran_strategis_unit_kerja_id_idx" ON "sireva"."sasaran_strategis" USING btree ("unit_kerja_id");--> statement-breakpoint
CREATE INDEX "sasaran_program_unit_kerja_id_idx" ON "sireva"."sasaran_program" USING btree ("unit_kerja_id");--> statement-breakpoint
CREATE INDEX "sasaran_program_ss_id_idx" ON "sireva"."sasaran_program" USING btree ("ss_id");--> statement-breakpoint
CREATE INDEX "sasaran_kegiatan_unit_kerja_id_idx" ON "sireva"."sasaran_kegiatan" USING btree ("unit_kerja_id");--> statement-breakpoint
CREATE INDEX "sasaran_kegiatan_sp_id_idx" ON "sireva"."sasaran_kegiatan" USING btree ("sp_id");--> statement-breakpoint
CREATE INDEX "realisasi_indikator_unit_id_idx" ON "sireva"."realisasi_indikator" USING btree ("unit_id");--> statement-breakpoint
DO $$
BEGIN
	IF EXISTS (
		SELECT 1 FROM information_schema.tables
		WHERE table_schema = 'sireva' AND table_name = 'rencana_aksi_indikator'
	) AND EXISTS (
		SELECT 1 FROM information_schema.columns
		WHERE table_schema = 'sireva' AND table_name = 'rencana_aksi_indikator' AND column_name = 'unit_pelaksana_id'
	) THEN
		CREATE INDEX IF NOT EXISTS "rencana_aksi_indikator_unit_pelaksana_id_idx"
			ON "sireva"."rencana_aksi_indikator" USING btree ("unit_pelaksana_id");
	END IF;
END
$$;
--> statement-breakpoint
COMMENT ON COLUMN "sireva"."sasaran_strategis"."unit_kerja_id" IS
	'Owning unit. Per the permission matrix, Sasaran Strategis belongs to the LAN level (0).';
--> statement-breakpoint
COMMENT ON COLUMN "sireva"."sasaran_program"."unit_kerja_id" IS
	'Owning unit. Per the permission matrix, Sasaran Program belongs to the Eselon I level (1).';
--> statement-breakpoint
COMMENT ON COLUMN "sireva"."sasaran_kegiatan"."unit_kerja_id" IS
	'Owning unit. Per the permission matrix, Sasaran Kegiatan belongs to the Eselon II level (2).';
--> statement-breakpoint
CREATE OR REPLACE VIEW "sireva"."organizational_ownership_issues" AS
SELECT 'sasaran_strategis'::varchar AS "source_table", ss."id" AS "source_id",
	CASE WHEN ss."unit_kerja_id" IS NULL THEN 'OWNER_NOT_MATCHED' ELSE 'OWNER_LEVEL_MISMATCH' END::varchar AS "issue_code",
	ss."pengampu" AS "legacy_value", u."level" AS "owner_level", 0 AS "expected_level"
FROM "sireva"."sasaran_strategis" ss
LEFT JOIN "sireva"."unit_kerja" u ON u."id" = ss."unit_kerja_id"
WHERE ss."unit_kerja_id" IS NULL OR u."level" <> 0
UNION ALL
SELECT 'sasaran_program', sp."id",
	CASE WHEN sp."unit_kerja_id" IS NULL THEN 'OWNER_NOT_MATCHED' ELSE 'OWNER_LEVEL_MISMATCH' END,
	sp."pengampu", u."level", 1
FROM "sireva"."sasaran_program" sp
LEFT JOIN "sireva"."unit_kerja" u ON u."id" = sp."unit_kerja_id"
WHERE sp."unit_kerja_id" IS NULL OR u."level" <> 1
UNION ALL
SELECT 'sasaran_kegiatan', sk."id",
	CASE WHEN sk."unit_kerja_id" IS NULL THEN 'OWNER_NOT_MATCHED' ELSE 'OWNER_LEVEL_MISMATCH' END,
	sk."pengampu", u."level", 2
FROM "sireva"."sasaran_kegiatan" sk
LEFT JOIN "sireva"."unit_kerja" u ON u."id" = sk."unit_kerja_id"
WHERE sk."unit_kerja_id" IS NULL OR u."level" <> 2;
--> statement-breakpoint
COMMENT ON VIEW "sireva"."organizational_ownership_issues" IS
	'Sasaran records whose owner is unknown or whose owner level differs from the permission matrix (SS=0, SP=1, SK=2). Review before enforcing level-scoped permissions.';
