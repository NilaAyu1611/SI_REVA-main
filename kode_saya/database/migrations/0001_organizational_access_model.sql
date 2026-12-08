CREATE TABLE "sireva"."user_roles" (
	"user_id" integer NOT NULL,
	"role_id" integer NOT NULL,
	"unit_kerja_id" integer NOT NULL,
	"created_at" timestamp DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT "user_roles_pkey" PRIMARY KEY("user_id","role_id","unit_kerja_id")
);
--> statement-breakpoint
CREATE TABLE "sireva"."permissions" (
	"id" serial PRIMARY KEY NOT NULL,
	"kode" varchar(100) NOT NULL,
	"modul" varchar(50) NOT NULL,
	"aksi" varchar(30) NOT NULL,
	"deskripsi" text,
	CONSTRAINT "permissions_kode_key" UNIQUE("kode")
);
--> statement-breakpoint
CREATE TABLE "sireva"."role_permissions" (
	"id" serial PRIMARY KEY NOT NULL,
	"role_id" integer NOT NULL,
	"permission_id" integer NOT NULL,
	"data_scope" varchar(20) NOT NULL,
	"unit_level" smallint,
	CONSTRAINT "role_permissions_data_scope_check" CHECK ("data_scope" IN ('ASSIGNED_UNIT', 'ALL_UNITS', 'ASSIGNED_UNIT_LEVEL')),
	CONSTRAINT "role_permissions_unit_level_check" CHECK ("unit_level" IS NULL OR "unit_level" BETWEEN 0 AND 2),
	CONSTRAINT "role_permissions_scope_level_consistency_check" CHECK (("data_scope" = 'ASSIGNED_UNIT_LEVEL' AND "unit_level" IS NOT NULL) OR ("data_scope" <> 'ASSIGNED_UNIT_LEVEL' AND "unit_level" IS NULL))
);
--> statement-breakpoint
ALTER TABLE "sireva"."users" ADD COLUMN "unit_kerja_id" integer;--> statement-breakpoint
ALTER TABLE "sireva"."roles" ADD COLUMN "kode" varchar(50);--> statement-breakpoint
ALTER TABLE "sireva"."unit_kerja" ADD COLUMN "kode" varchar(80);--> statement-breakpoint
ALTER TABLE "sireva"."unit_kerja" ADD COLUMN "jenis" varchar(20);--> statement-breakpoint
ALTER TABLE "sireva"."unit_kerja" ADD COLUMN "level_sumber" varchar(20);--> statement-breakpoint
ALTER TABLE "sireva"."unit_kerja" ADD CONSTRAINT "unit_kerja_kode_key" UNIQUE("kode");--> statement-breakpoint
ALTER TABLE "sireva"."perjanjian_kinerja" ADD COLUMN "unit_kerja_id" integer;--> statement-breakpoint
DO $$
BEGIN
	IF NOT EXISTS (
		SELECT 1
		FROM pg_class c
		JOIN pg_namespace n ON n.oid = c.relnamespace
		WHERE c.relkind = 'S'
			AND c.relname = 'users_id_seq'
			AND n.nspname = 'sireva'
	) THEN
		EXECUTE 'CREATE SEQUENCE "sireva"."users_id_seq"';
	END IF;
END
$$;
--> statement-breakpoint
WITH null_id_rows AS (
	SELECT ctid, row_number() OVER (ORDER BY created_at NULLS LAST, username NULLS LAST, ctid) AS rn
	FROM "sireva"."users"
	WHERE id IS NULL
), base AS (
	SELECT COALESCE(MAX(id), 0) AS max_id
	FROM "sireva"."users"
)
UPDATE "sireva"."users" u
SET id = base.max_id + null_id_rows.rn
FROM null_id_rows, base
WHERE u.ctid = null_id_rows.ctid;
--> statement-breakpoint
WITH duplicate_id_rows AS (
	SELECT ctid, id,
		row_number() OVER (
			PARTITION BY id
			ORDER BY created_at NULLS LAST, username NULLS LAST, ctid
		) AS rn
	FROM "sireva"."users"
	WHERE id IS NOT NULL
), rows_to_rekey AS (
	SELECT ctid, row_number() OVER (ORDER BY ctid) AS rn
	FROM duplicate_id_rows
	WHERE rn > 1
), base AS (
	SELECT COALESCE(MAX(id), 0) AS max_id
	FROM "sireva"."users"
)
UPDATE "sireva"."users" u
SET id = base.max_id + rows_to_rekey.rn
FROM rows_to_rekey, base
WHERE u.ctid = rows_to_rekey.ctid;
--> statement-breakpoint
ALTER TABLE "sireva"."users"
	ALTER COLUMN "id" SET DEFAULT nextval('sireva.users_id_seq'::regclass);--> statement-breakpoint
ALTER SEQUENCE "sireva"."users_id_seq"
	OWNED BY "sireva"."users"."id";--> statement-breakpoint
SELECT setval(
	'sireva.users_id_seq',
	COALESCE((SELECT MAX(id) FROM "sireva"."users"), 0) + 1,
	false
);--> statement-breakpoint
DO $$
BEGIN
	IF NOT EXISTS (
		SELECT 1
		FROM pg_constraint
		WHERE conrelid = 'sireva.users'::regclass
			AND contype = 'p'
	) THEN
		ALTER TABLE "sireva"."users" ADD CONSTRAINT "users_pkey" PRIMARY KEY ("id");
	END IF;
END
$$;
--> statement-breakpoint
ALTER TABLE "sireva"."user_roles" ADD CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "sireva"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sireva"."user_roles" ADD CONSTRAINT "user_roles_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "sireva"."roles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sireva"."user_roles" ADD CONSTRAINT "user_roles_unit_kerja_id_fkey" FOREIGN KEY ("unit_kerja_id") REFERENCES "sireva"."unit_kerja"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sireva"."role_permissions" ADD CONSTRAINT "role_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "sireva"."roles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sireva"."role_permissions" ADD CONSTRAINT "role_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "sireva"."permissions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "role_permissions_unique_scope_idx" ON "sireva"."role_permissions" USING btree ("role_id","permission_id","data_scope",COALESCE("unit_level", -1));--> statement-breakpoint
ALTER TABLE "sireva"."users" ADD CONSTRAINT "users_unit_kerja_id_fkey" FOREIGN KEY ("unit_kerja_id") REFERENCES "sireva"."unit_kerja"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "sireva"."perjanjian_kinerja" ADD CONSTRAINT "perjanjian_kinerja_unit_kerja_id_fkey" FOREIGN KEY ("unit_kerja_id") REFERENCES "sireva"."unit_kerja"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "sireva"."roles" ADD CONSTRAINT "roles_kode_key" UNIQUE("kode");
--> statement-breakpoint
WITH source_units(kode, nama) AS (
	VALUES
		('LAN', 'Lembaga Administrasi Negara'),
		('SETAMA', 'Sekretariat Utama'),
		('DEPUTI_PKKAN', 'Deputi Bidang Peningkatan Kualitas Kebijakan Administrasi Negara'),
		('DEPUTI_TPASN', 'Deputi Bidang Transformasi Pembelajaran Aparatur Sipil Negara'),
		('DEPUTI_PPKASN', 'Deputi Bidang Penyelenggaraan Pengembangan Kapasitas Aparatur Sipil Negara'),
		('DEPUTI_PMPKPASN', 'Deputi Bidang Penjaminan Mutu Pengembangan Kapasitas dan Pembelajaran Aparatur Sipil Negara'),
		('BIRO_RENKEU', 'Biro Perencanaan dan Keuangan'),
		('BIRO_HOSDM', 'Biro Hukum, Organisasi, dan Sumber Daya Manusia'),
		('BIRO_UMUM_KSHM', 'Biro Umum, Kerja Sama, dan Hubungan Masyarakat'),
		('PUS_DATIN', 'Pusat Data dan Informasi'),
		('INSPEKTORAT', 'Inspektorat'),
		('DIT_STRATEGI_PKKAN', 'Direktorat Strategi Peningkatan Kualitas Kebijakan Administrasi Negara'),
		('DIT_ADVOKASI_KINERJA', 'Direktorat Advokasi dan Pengembangan Kinerja Kebijakan'),
		('DIT_PENGUATAN_JF', 'Direktorat Penguatan Kapasitas Jabatan Fungsional Bidang Pengembangan Kapasitas dan Pembelajaran Aparatur Sipil Negara'),
		('DIT_SISTEM_PEMBELAJARAN', 'Direktorat Sistem Pembelajaran Terintegrasi'),
		('DIT_TEKNOLOGI_DIGITAL', 'Direktorat Teknologi dan Digitalisasi Pembelajaran'),
		('DIT_EKOSISTEM_PEMBELAJARAN', 'Direktorat Ekosistem Pembelajaran Aparatur Sipil Negara'),
		('DIT_PEMBELAJARAN_MANAJERIAL', 'Direktorat Pembelajaran Manajerial Kepemimpinan'),
		('DIT_PEMBELAJARAN_KARAKTER', 'Direktorat Pembelajaran Karakter dan Sosial Kultural'),
		('DIT_PEMBELAJARAN_TEKNIS', 'Direktorat Pembelajaran Teknis dan Fungsional'),
		('DIT_PENJAMINAN_MUTU_PENGEMBANGAN', 'Direktorat Penjaminan Mutu Pengembangan Kapasitas'),
		('DIT_PENJAMINAN_MUTU_PEMBELAJARAN', 'Direktorat Penjaminan Mutu Pembelajaran'),
		('PUSPEM_TALENTA_NASIONAL', 'Pusat Pembelajaran dan Strategi Kebijakan Talenta Aparatur Sipil Negara Nasional'),
		('PUSPEM_MANAJEMEN_PEMERINTAHAN', 'Pusat Pembelajaran dan Strategi Kebijakan Manajemen Pemerintahan'),
		('PUSPEM_PELAYANAN_PUBLIK', 'Pusat Pembelajaran dan Strategi Kebijakan Pelayanan Publik'),
		('PUSPEM_MANAJEMEN_KINERJA', 'Pusat Pembelajaran dan Strategi Kebijakan Manajemen Kinerja'),
		('POLTEK_STIA_JAKARTA', 'Politeknik STIA LAN Jakarta'),
		('POLTEK_STIA_BANDUNG', 'Politeknik STIA LAN Bandung'),
		('POLTEK_STIA_MAKASSAR', 'Politeknik STIA LAN Makassar')
), ranked_units AS (
	SELECT u.id, s.kode, row_number() OVER (PARTITION BY s.kode ORDER BY u.id) AS row_num
	FROM "sireva"."unit_kerja" u
	JOIN source_units s ON lower(btrim(u.nama)) = lower(btrim(s.nama))
	WHERE u.kode IS NULL
)
UPDATE "sireva"."unit_kerja" u
SET "kode" = r.kode
FROM ranked_units r
WHERE u.id = r.id AND r.row_num = 1;
--> statement-breakpoint
INSERT INTO "sireva"."unit_kerja" ("kode", "nama", "jenis", "level_sumber", "level", "parent_id", "created_at", "updated_at")
VALUES ('LAN', 'Lembaga Administrasi Negara', 'LEMBAGA', 'Eselon I', 0, NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("kode") DO UPDATE SET
	"nama" = EXCLUDED."nama",
	"jenis" = EXCLUDED."jenis",
	"level_sumber" = EXCLUDED."level_sumber",
	"level" = EXCLUDED."level",
	"parent_id" = NULL,
	"updated_at" = CURRENT_TIMESTAMP;
--> statement-breakpoint
WITH source_units(kode, nama) AS (
	VALUES
		('SETAMA', 'Sekretariat Utama'),
		('DEPUTI_PKKAN', 'Deputi Bidang Peningkatan Kualitas Kebijakan Administrasi Negara'),
		('DEPUTI_TPASN', 'Deputi Bidang Transformasi Pembelajaran Aparatur Sipil Negara'),
		('DEPUTI_PPKASN', 'Deputi Bidang Penyelenggaraan Pengembangan Kapasitas Aparatur Sipil Negara'),
		('DEPUTI_PMPKPASN', 'Deputi Bidang Penjaminan Mutu Pengembangan Kapasitas dan Pembelajaran Aparatur Sipil Negara')
)
INSERT INTO "sireva"."unit_kerja" ("kode", "nama", "jenis", "level_sumber", "level", "parent_id", "created_at", "updated_at")
SELECT s.kode, s.nama, 'ESELON_I', 'Eselon I', 1, parent.id, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM source_units s
CROSS JOIN "sireva"."unit_kerja" parent
WHERE parent.kode = 'LAN'
ON CONFLICT ("kode") DO UPDATE SET
	"nama" = EXCLUDED."nama",
	"jenis" = EXCLUDED."jenis",
	"level_sumber" = EXCLUDED."level_sumber",
	"level" = EXCLUDED."level",
	"parent_id" = EXCLUDED."parent_id",
	"updated_at" = CURRENT_TIMESTAMP;
--> statement-breakpoint
WITH source_units(kode, nama, parent_kode) AS (
	VALUES
		('BIRO_RENKEU', 'Biro Perencanaan dan Keuangan', 'SETAMA'),
		('BIRO_HOSDM', 'Biro Hukum, Organisasi, dan Sumber Daya Manusia', 'SETAMA'),
		('BIRO_UMUM_KSHM', 'Biro Umum, Kerja Sama, dan Hubungan Masyarakat', 'SETAMA'),
		('PUS_DATIN', 'Pusat Data dan Informasi', 'SETAMA'),
		('INSPEKTORAT', 'Inspektorat', 'SETAMA'),
		('DIT_STRATEGI_PKKAN', 'Direktorat Strategi Peningkatan Kualitas Kebijakan Administrasi Negara', 'DEPUTI_PKKAN'),
		('DIT_ADVOKASI_KINERJA', 'Direktorat Advokasi dan Pengembangan Kinerja Kebijakan', 'DEPUTI_PKKAN'),
		('DIT_PENGUATAN_JF', 'Direktorat Penguatan Kapasitas Jabatan Fungsional Bidang Pengembangan Kapasitas dan Pembelajaran Aparatur Sipil Negara', 'DEPUTI_PKKAN'),
		('DIT_SISTEM_PEMBELAJARAN', 'Direktorat Sistem Pembelajaran Terintegrasi', 'DEPUTI_TPASN'),
		('DIT_TEKNOLOGI_DIGITAL', 'Direktorat Teknologi dan Digitalisasi Pembelajaran', 'DEPUTI_TPASN'),
		('DIT_EKOSISTEM_PEMBELAJARAN', 'Direktorat Ekosistem Pembelajaran Aparatur Sipil Negara', 'DEPUTI_TPASN'),
		('DIT_PEMBELAJARAN_MANAJERIAL', 'Direktorat Pembelajaran Manajerial Kepemimpinan', 'DEPUTI_PPKASN'),
		('DIT_PEMBELAJARAN_KARAKTER', 'Direktorat Pembelajaran Karakter dan Sosial Kultural', 'DEPUTI_PPKASN'),
		('DIT_PEMBELAJARAN_TEKNIS', 'Direktorat Pembelajaran Teknis dan Fungsional', 'DEPUTI_PPKASN'),
		('DIT_PENJAMINAN_MUTU_PENGEMBANGAN', 'Direktorat Penjaminan Mutu Pengembangan Kapasitas', 'DEPUTI_PMPKPASN'),
		('DIT_PENJAMINAN_MUTU_PEMBELAJARAN', 'Direktorat Penjaminan Mutu Pembelajaran', 'DEPUTI_PMPKPASN'),
		('PUSPEM_TALENTA_NASIONAL', 'Pusat Pembelajaran dan Strategi Kebijakan Talenta Aparatur Sipil Negara Nasional', 'LAN'),
		('PUSPEM_MANAJEMEN_PEMERINTAHAN', 'Pusat Pembelajaran dan Strategi Kebijakan Manajemen Pemerintahan', 'LAN'),
		('PUSPEM_PELAYANAN_PUBLIK', 'Pusat Pembelajaran dan Strategi Kebijakan Pelayanan Publik', 'LAN'),
		('PUSPEM_MANAJEMEN_KINERJA', 'Pusat Pembelajaran dan Strategi Kebijakan Manajemen Kinerja', 'LAN'),
		('POLTEK_STIA_JAKARTA', 'Politeknik STIA LAN Jakarta', 'LAN'),
		('POLTEK_STIA_BANDUNG', 'Politeknik STIA LAN Bandung', 'LAN'),
		('POLTEK_STIA_MAKASSAR', 'Politeknik STIA LAN Makassar', 'LAN')
)
INSERT INTO "sireva"."unit_kerja" ("kode", "nama", "jenis", "level_sumber", "level", "parent_id", "created_at", "updated_at")
SELECT s.kode, s.nama, 'ESELON_II', 'Eselon II', 2, parent.id, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM source_units s
JOIN "sireva"."unit_kerja" parent ON parent.kode = s.parent_kode
ON CONFLICT ("kode") DO UPDATE SET
	"nama" = EXCLUDED."nama",
	"jenis" = EXCLUDED."jenis",
	"level_sumber" = EXCLUDED."level_sumber",
	"level" = EXCLUDED."level",
	"parent_id" = EXCLUDED."parent_id",
	"updated_at" = CURRENT_TIMESTAMP;
--> statement-breakpoint
UPDATE "sireva"."users" u
SET "unit_kerja_id" = (
	SELECT unit.id
	FROM "sireva"."unit_kerja" unit
	WHERE unit.kode IS NOT NULL
		AND btrim(regexp_replace(lower(COALESCE(unit.nama, '')), '[[:space:]]+', ' ', 'g'))
			= btrim(regexp_replace(lower(COALESCE(u.unit_kerja, '')), '[[:space:]]+', ' ', 'g'))
	ORDER BY unit.id
	LIMIT 1
)
WHERE u.unit_kerja_id IS NULL AND u.unit_kerja IS NOT NULL;
--> statement-breakpoint
WITH unit_aliases(legacy_name, canonical_name) AS (
	VALUES
		('Kepala LAN', 'Lembaga Administrasi Negara'),
		('Kedeputian Bidang Peningkatan Kualitas Kebijakan Administrasi Negara', 'Deputi Bidang Peningkatan Kualitas Kebijakan Administrasi Negara'),
		('Kedeputian Bidang Transformasi Pembelajaran Aparatur Sipil Negara', 'Deputi Bidang Transformasi Pembelajaran Aparatur Sipil Negara'),
		('Kedeputian Bidang Penyelenggaraan Pengembangan Kapasitas Aparatur Sipil Negara', 'Deputi Bidang Penyelenggaraan Pengembangan Kapasitas Aparatur Sipil Negara'),
		('Kedeputian Bidang Penjaminan Mutu Pengembangan Kapasitas dan Pembelajaran Aparatur Sipil Negara', 'Deputi Bidang Penjaminan Mutu Pengembangan Kapasitas dan Pembelajaran Aparatur Sipil Negara'),
		('Biro Renaku', 'Biro Perencanaan dan Keuangan'),
		('HOS', 'Biro Hukum, Organisasi, dan Sumber Daya Manusia'),
		('Dit. KSK', 'Direktorat Strategi Peningkatan Kualitas Kebijakan Administrasi Negara'),
		('Admin', 'Lembaga Administrasi Negara')
)
UPDATE "sireva"."users" u
SET "unit_kerja_id" = unit.id
FROM unit_aliases a
JOIN "sireva"."unit_kerja" unit
	ON btrim(regexp_replace(lower(COALESCE(unit.nama, '')), '[[:space:]]+', ' ', 'g'))
		= btrim(regexp_replace(lower(COALESCE(a.canonical_name, '')), '[[:space:]]+', ' ', 'g'))
WHERE u.unit_kerja_id IS NULL
	AND u.unit_kerja IS NOT NULL
	AND btrim(regexp_replace(lower(COALESCE(u.unit_kerja, '')), '[[:space:]]+', ' ', 'g'))
		= btrim(regexp_replace(lower(COALESCE(a.legacy_name, '')), '[[:space:]]+', ' ', 'g'))
	AND unit.kode IS NOT NULL;
--> statement-breakpoint
UPDATE "sireva"."perjanjian_kinerja" pk
SET "unit_kerja_id" = (
	SELECT unit.id
	FROM "sireva"."unit_kerja" unit
	WHERE unit.kode IS NOT NULL
		AND btrim(regexp_replace(lower(COALESCE(unit.nama, '')), '[[:space:]]+', ' ', 'g'))
			= btrim(regexp_replace(lower(COALESCE(pk.unit_kerja, '')), '[[:space:]]+', ' ', 'g'))
	ORDER BY unit.id
	LIMIT 1
)
WHERE pk.unit_kerja_id IS NULL;
--> statement-breakpoint
WITH normalized_roles AS (
	SELECT
		r.id,
		CASE regexp_replace(lower(btrim(r.nama_role)), '[^a-z0-9]+', '', 'g')
			WHEN 'superadmin' THEN 'super_admin'
			WHEN 'pimpinan' THEN 'pimpinan'
			WHEN 'unitkerja' THEN 'unit_kerja'
			WHEN 'useradmin' THEN 'user_admin'
			WHEN 'admin' THEN 'user_admin'
			WHEN 'verifikator' THEN 'verifikator'
			WHEN 'userverifikator' THEN 'verifikator'
			WHEN 'user' THEN 'unit_kerja'
			WHEN 'kepala' THEN 'pimpinan'
			ELSE CASE r.id
				WHEN 1 THEN 'super_admin'
				WHEN 2 THEN 'pimpinan'
				WHEN 3 THEN 'unit_kerja'
				WHEN 4 THEN 'user_admin'
				WHEN 5 THEN 'verifikator'
				ELSE NULL
			END
		END AS kode
	FROM "sireva"."roles" r
), ranked_roles AS (
	SELECT id, kode, row_number() OVER (PARTITION BY kode ORDER BY id) AS row_num
	FROM normalized_roles
	WHERE kode IS NOT NULL AND id IN (SELECT id FROM "sireva"."roles" WHERE kode IS NULL)
)
UPDATE "sireva"."roles" r
SET "kode" = rr.kode
FROM ranked_roles rr
WHERE r.id = rr.id AND rr.row_num = 1;
--> statement-breakpoint
INSERT INTO "sireva"."roles" ("nama_role", "kode", "deskripsi")
SELECT seed.nama_role, seed.kode, seed.deskripsi
FROM (VALUES
	('Super Admin', 'super_admin', 'Mengelola master data sesuai matriks hak akses.'),
	('Pimpinan', 'pimpinan', 'Melihat informasi kinerja sesuai unit yang ditugaskan.'),
	('Unit Kerja', 'unit_kerja', 'Memperbarui target serta mengelola pemantauan sesuai tingkat unit.'),
	('User Admin', 'user_admin', 'Mengelola data operasional sesuai matriks hak akses.'),
	('Verifikator', 'verifikator', 'Menyetujui atau menolak data sesuai matriks hak akses.')
) AS seed(nama_role, kode, deskripsi)
WHERE NOT EXISTS (SELECT 1 FROM "sireva"."roles" r WHERE r.kode = seed.kode)
	AND NOT EXISTS (SELECT 1 FROM "sireva"."roles" r WHERE lower(r.nama_role) = lower(seed.nama_role));
--> statement-breakpoint
INSERT INTO "sireva"."user_roles" ("user_id", "role_id", "unit_kerja_id")
SELECT DISTINCT
	u.id,
	COALESCE(CASE WHEN legacy_role.kode IS NOT NULL THEN legacy_role.id END, text_role.id, legacy_role.id),
	u.unit_kerja_id
FROM "sireva"."users" u
LEFT JOIN "sireva"."roles" legacy_role ON legacy_role.id = u.role_id
LEFT JOIN "sireva"."roles" text_role
	ON text_role.kode = CASE regexp_replace(lower(btrim(u.role)), '[^a-z0-9]+', '', 'g')
		WHEN 'superadmin' THEN 'super_admin'
		WHEN 'pimpinan' THEN 'pimpinan'
		WHEN 'unitkerja' THEN 'unit_kerja'
		WHEN 'useradmin' THEN 'user_admin'
		WHEN 'admin' THEN 'user_admin'
		WHEN 'verifikator' THEN 'verifikator'
		WHEN 'userverifikator' THEN 'verifikator'
		WHEN 'user' THEN 'unit_kerja'
		WHEN 'kepala' THEN 'pimpinan'
		ELSE regexp_replace(lower(btrim(u.role)), '[^a-z0-9]+', '_', 'g')
	END
WHERE u.unit_kerja_id IS NOT NULL
	AND (legacy_role.id IS NOT NULL OR text_role.id IS NOT NULL)
ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO "sireva"."permissions" ("kode", "modul", "aksi", "deskripsi")
VALUES
	('dashboard.view', 'dashboard', 'VIEW_ONLY', 'Melihat dashboard.'),
	('master.users.manage', 'master', 'CRUD', 'Mengelola akun pengguna.'),
	('master.units.manage', 'master', 'CRUD', 'Mengelola unit kerja.'),
	('master.visi_misi_tujuan.manage', 'master', 'CRUD', 'Mengelola visi, misi, dan tujuan.'),
	('master.sasaran_strategis.manage', 'master', 'CRUD', 'Mengelola sasaran strategis.'),
	('master.sasaran_program.manage', 'master', 'CRUD', 'Mengelola sasaran program.'),
	('master.sasaran_kegiatan.manage', 'master', 'CRUD', 'Mengelola sasaran kegiatan.'),
	('master.rencana_aksi.manage', 'master', 'CRUD', 'Mengelola rencana aksi.'),
	('planning.sasaran_strategis.manage', 'planning', 'CRUD', 'Mengelola perencanaan sasaran strategis.'),
	('planning.sasaran_strategis.approve_reject', 'planning', 'APPROVE_REJECT', 'Menyetujui atau menolak sasaran strategis.'),
	('planning.sasaran_strategis.update_target', 'planning', 'UPDATE_TARGET', 'Memperbarui target sasaran strategis.'),
	('planning.sasaran_strategis.propose_indicator', 'planning', 'PROPOSE_INDICATOR', 'Mengusulkan indikator sasaran strategis yang belum tersedia di Renstra.'),
	('planning.sasaran_program.manage', 'planning', 'CRUD', 'Mengelola perencanaan sasaran program.'),
	('planning.sasaran_program.approve_reject', 'planning', 'APPROVE_REJECT', 'Menyetujui atau menolak sasaran program.'),
	('planning.sasaran_program.update_target', 'planning', 'UPDATE_TARGET', 'Memperbarui target sasaran program.'),
	('planning.sasaran_program.propose_indicator', 'planning', 'PROPOSE_INDICATOR', 'Mengusulkan indikator sasaran program yang belum tersedia di Renstra.'),
	('planning.sasaran_kegiatan.manage', 'planning', 'CRUD', 'Mengelola perencanaan sasaran kegiatan.'),
	('planning.sasaran_kegiatan.approve_reject', 'planning', 'APPROVE_REJECT', 'Menyetujui atau menolak sasaran kegiatan.'),
	('planning.sasaran_kegiatan.update_target', 'planning', 'UPDATE_TARGET', 'Memperbarui target sasaran kegiatan.'),
	('planning.sasaran_kegiatan.propose_indicator', 'planning', 'PROPOSE_INDICATOR', 'Mengusulkan indikator sasaran kegiatan yang belum tersedia di Renstra.'),
	('planning.rencana_aksi.manage', 'planning', 'CRUD', 'Mengelola perencanaan rencana aksi.'),
	('planning.rencana_aksi.approve_reject', 'planning', 'APPROVE_REJECT', 'Menyetujui atau menolak rencana aksi.'),
	('monitoring.sasaran_strategis.manage', 'monitoring', 'CRUD', 'Mengelola pemantauan sasaran strategis.'),
	('monitoring.sasaran_strategis.approve_reject', 'monitoring', 'APPROVE_REJECT', 'Menyetujui atau menolak pemantauan sasaran strategis.'),
	('monitoring.sasaran_program.manage', 'monitoring', 'CRUD', 'Mengelola pemantauan sasaran program.'),
	('monitoring.sasaran_program.approve_reject', 'monitoring', 'APPROVE_REJECT', 'Menyetujui atau menolak pemantauan sasaran program.'),
	('monitoring.sasaran_kegiatan.manage', 'monitoring', 'CRUD', 'Mengelola pemantauan sasaran kegiatan.'),
	('monitoring.sasaran_kegiatan.approve_reject', 'monitoring', 'APPROVE_REJECT', 'Menyetujui atau menolak pemantauan sasaran kegiatan.'),
	('monitoring.rencana_aksi.manage', 'monitoring', 'CRUD', 'Mengelola pemantauan rencana aksi.'),
	('monitoring.rencana_aksi.approve_reject', 'monitoring', 'APPROVE_REJECT', 'Menyetujui atau menolak pemantauan rencana aksi.'),
	('cascading.view', 'cascading', 'VIEW_ONLY', 'Melihat cascading kinerja.'),
	('reports.kinerja_triwulanan.manage', 'reports', 'CRUD', 'Mengelola laporan kinerja triwulanan.'),
	('reports.kinerja_triwulanan.approve_reject', 'reports', 'APPROVE_REJECT', 'Menyetujui atau menolak laporan kinerja triwulanan.'),
	('reports.kinerja_triwulanan.view', 'reports', 'VIEW_ONLY', 'Melihat laporan kinerja triwulanan.'),
	('reports.kinerja_tahunan.manage', 'reports', 'CRUD', 'Mengelola laporan kinerja tahunan.'),
	('reports.kinerja_tahunan.approve_reject', 'reports', 'APPROVE_REJECT', 'Menyetujui atau menolak laporan kinerja tahunan.'),
	('reports.kinerja_tahunan.view', 'reports', 'VIEW_ONLY', 'Melihat laporan kinerja tahunan.')
ON CONFLICT ("kode") DO UPDATE SET
	"modul" = EXCLUDED."modul",
	"aksi" = EXCLUDED."aksi",
	"deskripsi" = EXCLUDED."deskripsi";
--> statement-breakpoint
WITH grants(role_kode, permission_kode, data_scope, unit_level) AS (
	VALUES
		('super_admin', 'dashboard.view', 'ALL_UNITS', NULL::smallint),
		('verifikator', 'dashboard.view', 'ALL_UNITS', NULL::smallint),
		('pimpinan', 'dashboard.view', 'ASSIGNED_UNIT', NULL::smallint),
		('unit_kerja', 'dashboard.view', 'ASSIGNED_UNIT', NULL::smallint),
		('user_admin', 'master.users.manage', 'ALL_UNITS', NULL::smallint),
		('super_admin', 'master.users.manage', 'ALL_UNITS', NULL::smallint),
		('super_admin', 'master.units.manage', 'ALL_UNITS', NULL::smallint),
		('super_admin', 'master.visi_misi_tujuan.manage', 'ALL_UNITS', NULL::smallint),
		('super_admin', 'master.sasaran_strategis.manage', 'ALL_UNITS', NULL::smallint),
		('super_admin', 'master.sasaran_program.manage', 'ALL_UNITS', NULL::smallint),
		('super_admin', 'master.sasaran_kegiatan.manage', 'ALL_UNITS', NULL::smallint),
		('super_admin', 'master.rencana_aksi.manage', 'ALL_UNITS', NULL::smallint),
		('user_admin', 'planning.sasaran_strategis.manage', 'ALL_UNITS', NULL::smallint),
		('user_admin', 'planning.sasaran_program.manage', 'ALL_UNITS', NULL::smallint),
		('user_admin', 'planning.sasaran_kegiatan.manage', 'ALL_UNITS', NULL::smallint),
		('user_admin', 'planning.rencana_aksi.manage', 'ALL_UNITS', NULL::smallint),
		('verifikator', 'planning.sasaran_strategis.approve_reject', 'ALL_UNITS', NULL::smallint),
		('verifikator', 'planning.sasaran_program.approve_reject', 'ALL_UNITS', NULL::smallint),
		('verifikator', 'planning.sasaran_kegiatan.approve_reject', 'ALL_UNITS', NULL::smallint),
		('verifikator', 'planning.rencana_aksi.approve_reject', 'ALL_UNITS', NULL::smallint),
		('unit_kerja', 'planning.sasaran_strategis.update_target', 'ASSIGNED_UNIT_LEVEL', 0),
		('unit_kerja', 'planning.sasaran_strategis.propose_indicator', 'ASSIGNED_UNIT_LEVEL', 0),
		('unit_kerja', 'planning.sasaran_program.update_target', 'ASSIGNED_UNIT_LEVEL', 1),
		('unit_kerja', 'planning.sasaran_program.propose_indicator', 'ASSIGNED_UNIT_LEVEL', 1),
		('unit_kerja', 'planning.sasaran_kegiatan.update_target', 'ASSIGNED_UNIT_LEVEL', 2),
		('unit_kerja', 'planning.sasaran_kegiatan.propose_indicator', 'ASSIGNED_UNIT_LEVEL', 2),
		('unit_kerja', 'planning.rencana_aksi.manage', 'ASSIGNED_UNIT', NULL::smallint),
		('user_admin', 'monitoring.sasaran_strategis.manage', 'ALL_UNITS', NULL::smallint),
		('user_admin', 'monitoring.sasaran_program.manage', 'ALL_UNITS', NULL::smallint),
		('user_admin', 'monitoring.sasaran_kegiatan.manage', 'ALL_UNITS', NULL::smallint),
		('user_admin', 'monitoring.rencana_aksi.manage', 'ALL_UNITS', NULL::smallint),
		('verifikator', 'monitoring.sasaran_strategis.approve_reject', 'ALL_UNITS', NULL::smallint),
		('verifikator', 'monitoring.sasaran_program.approve_reject', 'ALL_UNITS', NULL::smallint),
		('verifikator', 'monitoring.sasaran_kegiatan.approve_reject', 'ALL_UNITS', NULL::smallint),
		('verifikator', 'monitoring.rencana_aksi.approve_reject', 'ALL_UNITS', NULL::smallint),
		('unit_kerja', 'monitoring.sasaran_strategis.manage', 'ASSIGNED_UNIT_LEVEL', 0),
		('unit_kerja', 'monitoring.sasaran_program.manage', 'ASSIGNED_UNIT_LEVEL', 1),
		('unit_kerja', 'monitoring.sasaran_kegiatan.manage', 'ASSIGNED_UNIT_LEVEL', 2),
		('unit_kerja', 'monitoring.rencana_aksi.manage', 'ASSIGNED_UNIT', NULL::smallint),
		('super_admin', 'cascading.view', 'ALL_UNITS', NULL::smallint),
		('verifikator', 'cascading.view', 'ALL_UNITS', NULL::smallint),
		('pimpinan', 'cascading.view', 'ASSIGNED_UNIT', NULL::smallint),
		('unit_kerja', 'cascading.view', 'ASSIGNED_UNIT', NULL::smallint),
		('user_admin', 'reports.kinerja_triwulanan.manage', 'ALL_UNITS', NULL::smallint),
		('verifikator', 'reports.kinerja_triwulanan.approve_reject', 'ALL_UNITS', NULL::smallint),
		('pimpinan', 'reports.kinerja_triwulanan.view', 'ASSIGNED_UNIT', NULL::smallint),
		('unit_kerja', 'reports.kinerja_triwulanan.manage', 'ASSIGNED_UNIT', NULL::smallint),
		('user_admin', 'reports.kinerja_tahunan.manage', 'ALL_UNITS', NULL::smallint),
		('verifikator', 'reports.kinerja_tahunan.approve_reject', 'ALL_UNITS', NULL::smallint),
		('pimpinan', 'reports.kinerja_tahunan.view', 'ASSIGNED_UNIT', NULL::smallint),
		('unit_kerja', 'reports.kinerja_tahunan.manage', 'ASSIGNED_UNIT', NULL::smallint)
)
INSERT INTO "sireva"."role_permissions" ("role_id", "permission_id", "data_scope", "unit_level")
SELECT r.id, p.id, g.data_scope, g.unit_level
FROM grants g
JOIN "sireva"."roles" r ON r.kode = g.role_kode
JOIN "sireva"."permissions" p ON p.kode = g.permission_kode
ON CONFLICT DO NOTHING;
--> statement-breakpoint
COMMENT ON COLUMN "sireva"."unit_kerja"."level" IS
	'Hierarchy depth: 0=LEMBAGA, 1=ESELON_I, 2=ESELON_II. LAN is the root per the organization map; the first Excel sheet labels LAN as Eselon I.';
--> statement-breakpoint
COMMENT ON COLUMN "sireva"."users"."unit_kerja" IS
	'Legacy unit name retained during application migration; use unit_kerja_id for new relations.';
--> statement-breakpoint
COMMENT ON COLUMN "sireva"."users"."role_id" IS
	'Legacy single-role field retained during application migration; use user_roles for multi-role assignments.';
--> statement-breakpoint
COMMENT ON COLUMN "sireva"."user_roles"."unit_kerja_id" IS
	'Unit context for this role assignment; a user may have multiple roles in the same unit.';
--> statement-breakpoint
COMMENT ON COLUMN "sireva"."perjanjian_kinerja"."unit_kerja" IS
	'Legacy unit name retained during application migration; use unit_kerja_id for new relations.';
--> statement-breakpoint
CREATE OR REPLACE VIEW "sireva"."organizational_migration_issues" AS
SELECT 'users'::varchar AS "source_table", u.id AS "source_id",
	'UNIT_NOT_MATCHED'::varchar AS "issue_code", u.unit_kerja AS "legacy_value"
FROM "sireva"."users" u
WHERE u.unit_kerja IS NOT NULL AND u.unit_kerja_id IS NULL
UNION ALL
SELECT 'users', u.id, 'ROLE_ASSIGNMENT_NOT_MATCHED',
	COALESCE(u.role, u.role_id::text)
FROM "sireva"."users" u
WHERE (u.role_id IS NOT NULL OR u.role IS NOT NULL)
	AND NOT EXISTS (SELECT 1 FROM "sireva"."user_roles" ur WHERE ur.user_id = u.id)
UNION ALL
SELECT 'perjanjian_kinerja', pk.id, 'UNIT_NOT_MATCHED', pk.unit_kerja
FROM "sireva"."perjanjian_kinerja" pk
WHERE pk.unit_kerja_id IS NULL
UNION ALL
SELECT 'unit_kerja', duplicate_unit.id, 'DUPLICATE_CANONICAL_NAME', duplicate_unit.nama
FROM "sireva"."unit_kerja" duplicate_unit
WHERE duplicate_unit.kode IS NULL
	AND EXISTS (
		SELECT 1 FROM "sireva"."unit_kerja" canonical_unit
		WHERE canonical_unit.kode IS NOT NULL
			AND lower(btrim(canonical_unit.nama)) = lower(btrim(duplicate_unit.nama))
	);
--> statement-breakpoint
COMMENT ON VIEW "sireva"."organizational_migration_issues" IS
	'Legacy unit/role references that need manual review before legacy columns are retired.';