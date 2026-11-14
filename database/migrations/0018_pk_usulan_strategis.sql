-- Usulan Target PK per indikator strategis (IKSS) · unit · tahun
CREATE TABLE IF NOT EXISTS "sireva"."pk_usulan_indikator_strategis" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"indikator_strategis_id" integer NOT NULL,
	"ss_id" integer NOT NULL,
	"unit_kerja_id" integer NOT NULL,
	"tahun" smallint NOT NULL,
	"baseline_nilai" numeric,
	"target_usulan" numeric,
	"target_disetujui" numeric,
	"link_referensi" text DEFAULT '' NOT NULL,
	"status" varchar(20) DEFAULT 'draft' NOT NULL,
	"catatan_verifikator" text,
	"created_at" timestamp DEFAULT CURRENT_TIMESTAMP,
	"updated_at" timestamp DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT "pk_usulan_iss_status_check" CHECK ("status" IN ('draft', 'proposed', 'approved', 'rejected')),
	CONSTRAINT "pk_usulan_iss_uniq" UNIQUE ("indikator_strategis_id", "unit_kerja_id", "tahun")
);
--> statement-breakpoint
ALTER TABLE "sireva"."pk_usulan_indikator_strategis"
	ADD CONSTRAINT "pk_usulan_iss_indikator_fkey"
	FOREIGN KEY ("indikator_strategis_id") REFERENCES "sireva"."indikator_strategis"("id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "sireva"."pk_usulan_indikator_strategis"
	ADD CONSTRAINT "pk_usulan_iss_ss_fkey"
	FOREIGN KEY ("ss_id") REFERENCES "sireva"."sasaran_strategis"("id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "sireva"."pk_usulan_indikator_strategis"
	ADD CONSTRAINT "pk_usulan_iss_unit_fkey"
	FOREIGN KEY ("unit_kerja_id") REFERENCES "sireva"."unit_kerja"("id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "sireva"."pk_usulan_strategis_riwayat" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"usulan_id" bigint,
	"indikator_strategis_id" integer NOT NULL,
	"unit_kerja_id" integer NOT NULL,
	"tahun" smallint NOT NULL,
	"event_type" varchar(32) NOT NULL,
	"actor_role" varchar(32) DEFAULT 'unit' NOT NULL,
	"baseline_nilai" numeric,
	"target_usulan" numeric,
	"target_disetujui" numeric,
	"link_referensi" text,
	"catatan" text,
	"created_at" timestamp DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT "pk_usulan_ss_riwayat_event_check" CHECK (
		"event_type" IN ('draft_saved', 'submitted', 'approved', 'rejected')
	)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "pk_usulan_ss_riwayat_lookup_idx"
	ON "sireva"."pk_usulan_strategis_riwayat" ("indikator_strategis_id", "unit_kerja_id", "tahun", "created_at" DESC);
--> statement-breakpoint
ALTER TABLE "sireva"."pk_usulan_strategis_riwayat"
	ADD CONSTRAINT "pk_usulan_ss_riwayat_usulan_fkey"
	FOREIGN KEY ("usulan_id") REFERENCES "sireva"."pk_usulan_indikator_strategis"("id") ON DELETE set null ON UPDATE no action;
