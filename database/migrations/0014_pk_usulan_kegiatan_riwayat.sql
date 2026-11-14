-- Audit trail usulan PK kegiatan (draft, ajukan, setuju, tolak) beserta link per versi
CREATE TABLE IF NOT EXISTS "sireva"."pk_usulan_kegiatan_riwayat" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"indikator_kinerja_id" integer NOT NULL,
	"unit_kerja_id" integer NOT NULL,
	"tahun" smallint NOT NULL,
	"usulan_id" bigint,
	"event_type" varchar(32) NOT NULL,
	"actor_role" varchar(24) DEFAULT 'unit' NOT NULL,
	"baseline_nilai" numeric,
	"target_usulan" numeric,
	"target_disetujui" numeric,
	"link_referensi" text DEFAULT '' NOT NULL,
	"catatan" text,
	"created_at" timestamp DEFAULT CURRENT_TIMESTAMP NOT NULL,
	CONSTRAINT "pk_usulan_riwayat_event_check" CHECK (
		"event_type" IN ('draft_saved', 'submitted', 'approved', 'rejected')
	)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "pk_usulan_riwayat_lookup_idx"
	ON "sireva"."pk_usulan_kegiatan_riwayat" ("indikator_kinerja_id", "unit_kerja_id", "tahun", "created_at" DESC);
--> statement-breakpoint
ALTER TABLE "sireva"."pk_usulan_kegiatan_riwayat"
	ADD CONSTRAINT "pk_usulan_riwayat_usulan_fkey"
	FOREIGN KEY ("usulan_id") REFERENCES "sireva"."pk_usulan_indikator_kegiatan"("id") ON DELETE set null ON UPDATE no action;
