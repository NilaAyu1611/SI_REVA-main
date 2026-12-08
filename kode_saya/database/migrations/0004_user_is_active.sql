ALTER TABLE "sireva"."users"
ADD COLUMN IF NOT EXISTS "is_active" boolean NOT NULL DEFAULT true;

COMMENT ON COLUMN "sireva"."users"."is_active" IS
'Status akun: true = Aktif (bisa login), false = Non Aktif.';

UPDATE "sireva"."users" SET "is_active" = true WHERE "is_active" IS NULL;
