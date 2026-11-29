-- Override baseline perencanaan (manual Super Admin)
CREATE TABLE IF NOT EXISTS "sireva"."planning_baseline_override" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"tahun_perencanaan" smallint NOT NULL,
	"level" varchar(20) NOT NULL,
	"indikator_id" integer NOT NULL,
	"unit_kerja_id" integer NOT NULL,
	"nilai" numeric NOT NULL,
	"sumber" varchar(40) DEFAULT 'manual_injection' NOT NULL,
	"catatan" text,
	"diinput_oleh" bigint,
	"created_at" timestamp DEFAULT CURRENT_TIMESTAMP,
	"updated_at" timestamp DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT "planning_baseline_level_check" CHECK ("level" IN ('strategis', 'program', 'kegiatan')),
	CONSTRAINT "planning_baseline_sumber_check" CHECK ("sumber" IN ('manual_injection')),
	CONSTRAINT "planning_baseline_uniq" UNIQUE ("tahun_perencanaan", "level", "indikator_id", "unit_kerja_id")
);
--> statement-breakpoint
ALTER TABLE "sireva"."planning_baseline_override"
	ADD CONSTRAINT "planning_baseline_unit_fkey"
	FOREIGN KEY ("unit_kerja_id") REFERENCES "sireva"."unit_kerja"("id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "sireva"."planning_baseline_riwayat" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"override_id" bigint,
	"tahun_perencanaan" smallint NOT NULL,
	"level" varchar(20) NOT NULL,
	"indikator_id" integer NOT NULL,
	"unit_kerja_id" integer NOT NULL,
	"event_type" varchar(32) NOT NULL,
	"nilai_lama" numeric,
	"nilai_baru" numeric,
	"catatan" text,
	"actor_user_id" bigint,
	"created_at" timestamp DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT "planning_baseline_riwayat_event_check" CHECK (
		"event_type" IN ('created', 'updated', 'deleted')
	)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "sireva"."planning_baseline_lock" (
	"tahun_perencanaan" smallint NOT NULL,
	"level" varchar(20) NOT NULL,
	"locked" boolean DEFAULT false NOT NULL,
	"locked_at" timestamp,
	"locked_by" bigint,
	"updated_at" timestamp DEFAULT CURRENT_TIMESTAMP,
	PRIMARY KEY ("tahun_perencanaan", "level"),
	CONSTRAINT "planning_baseline_lock_level_check" CHECK ("level" IN ('strategis', 'program', 'kegiatan'))
);