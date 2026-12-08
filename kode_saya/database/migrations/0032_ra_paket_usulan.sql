-- Status paket usulan Rencana Aksi per indikator (SS / SP / SK) 
CREATE TABLE IF NOT EXISTS "sireva"."ra_paket_usulan" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"planning_level" varchar(16) NOT NULL,
	"indikator_strategis_id" integer,
	"indikator_program_id" integer,
	"indikator_kinerja_id" integer,
	"ss_id" integer,
	"sp_id" integer,
	"sk_id" integer,
	"unit_kerja_id" integer NOT NULL,
	"tahun" smallint NOT NULL,
	"aktivitas_count" integer DEFAULT 0 NOT NULL,
	"status" varchar(20) DEFAULT 'draft' NOT NULL,
	"catatan_verifikator" text,
	"created_at" timestamp DEFAULT CURRENT_TIMESTAMP,
	"updated_at" timestamp DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT "ra_paket_status_check" CHECK ("status" IN ('draft', 'proposed', 'approved', 'rejected')),
	CONSTRAINT "ra_paket_level_check" CHECK ("planning_level" IN ('strategis', 'program', 'kegiatan')),
	CONSTRAINT "ra_paket_indikator_check" CHECK (
		(
			"planning_level" = 'strategis'
			AND "indikator_strategis_id" IS NOT NULL
			AND "indikator_program_id" IS NULL
			AND "indikator_kinerja_id" IS NULL
		)
		OR (
			"planning_level" = 'program'
			AND "indikator_program_id" IS NOT NULL
			AND "indikator_strategis_id" IS NULL
			AND "indikator_kinerja_id" IS NULL
		)
		OR (
			"planning_level" = 'kegiatan'
			AND "indikator_kinerja_id" IS NOT NULL
			AND "indikator_strategis_id" IS NULL
			AND "indikator_program_id" IS NULL
		)
	)
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "ra_paket_uniq_strategis"
	ON "sireva"."ra_paket_usulan" ("indikator_strategis_id", "unit_kerja_id", "tahun")
	WHERE "planning_level" = 'strategis';
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "ra_paket_uniq_program"
	ON "sireva"."ra_paket_usulan" ("indikator_program_id", "unit_kerja_id", "tahun")
	WHERE "planning_level" = 'program';
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "ra_paket_uniq_kegiatan"
	ON "sireva"."ra_paket_usulan" ("indikator_kinerja_id", "unit_kerja_id", "tahun")
	WHERE "planning_level" = 'kegiatan';
--> statement-breakpoint
ALTER TABLE "sireva"."ra_paket_usulan"
	ADD CONSTRAINT "ra_paket_unit_fkey"
	FOREIGN KEY ("unit_kerja_id") REFERENCES "sireva"."unit_kerja"("id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "sireva"."ra_paket_usulan"
	ADD CONSTRAINT "ra_paket_iss_fkey"
	FOREIGN KEY ("indikator_strategis_id") REFERENCES "sireva"."indikator_strategis"("id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "sireva"."ra_paket_usulan"
	ADD CONSTRAINT "ra_paket_ip_fkey"
	FOREIGN KEY ("indikator_program_id") REFERENCES "sireva"."indikator_program"("id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "sireva"."ra_paket_usulan"
	ADD CONSTRAINT "ra_paket_iku_fkey"
	FOREIGN KEY ("indikator_kinerja_id") REFERENCES "sireva"."indikator_kinerja"("id") ON DELETE restrict ON UPDATE no action;