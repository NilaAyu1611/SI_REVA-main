-- Matriks "User Level" dari Excel Unit Organisasi di LAN (kolom User Level)
ALTER TABLE "sireva"."unit_kerja" ADD COLUMN IF NOT EXISTS "allowed_role_kodes" text[];

UPDATE "sireva"."unit_kerja"
SET "allowed_role_kodes" = ARRAY['pimpinan', 'unit_kerja']::text[]
WHERE "allowed_role_kodes" IS NULL;

-- Biro Perencanaan dan Keuangan: Pimpinan, Unit Kerja, Super Admin, Verifikator (+ User Admin operasional)
UPDATE "sireva"."unit_kerja"
SET "allowed_role_kodes" = ARRAY['pimpinan', 'unit_kerja', 'super_admin', 'verifikator', 'user_admin']::text[]
WHERE "kode" = 'BIRO_RENKEU';

-- Kepala LAN: semua peran operasional kecuali duplikasi verifikator khusus biro (tetap 5 peran)
UPDATE "sireva"."unit_kerja"
SET "allowed_role_kodes" = ARRAY['pimpinan', 'unit_kerja', 'user_admin', 'super_admin', 'verifikator']::text[]
WHERE "kode" = 'LAN';

COMMENT ON COLUMN "sireva"."unit_kerja"."allowed_role_kodes" IS
	'Peran yang boleh ditugaskan pada unit ini (sumber: Excel User Level + User.pdf).';
