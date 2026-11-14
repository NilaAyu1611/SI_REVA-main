ALTER TABLE "sireva"."users"
ADD COLUMN IF NOT EXISTS "must_change_password" boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN "sireva"."users"."must_change_password" IS
'True jika user harus ganti password (password awal/reset) sebelum akses penuh.';

UPDATE "sireva"."users" SET "password_plain" = NULL;

UPDATE "sireva"."users" SET "must_change_password" = false WHERE "must_change_password" IS NULL;
