ALTER TABLE "sireva"."users" ADD COLUMN IF NOT EXISTS "password_plain" text;
--> statement-breakpoint
COMMENT ON COLUMN "sireva"."users"."password_plain" IS
	'Plain-text copy for admin password recovery (internal LAN policy). Updated whenever a password is set by admin or changed by the user. Login still uses the bcrypt password column.';
