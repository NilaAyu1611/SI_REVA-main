-- Usulan Target PK per indikator kinerja (IKSK) · unit · tahun
CREATE TABLE IF NOT EXISTS "sireva"."pk_usulan_indikator_kegiatan" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"indikator_kinerja_id" integer NOT NULL,
	"sk_id" integer NOT NULL,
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
	CONSTRAINT "pk_usulan_ik_status_check" CHECK ("status" IN ('draft', 'proposed', 'approved', 'rejected')),
	CONSTRAINT "pk_usulan_ik_uniq" UNIQUE ("indikator_kinerja_id", "unit_kerja_id", "tahun")
);
--> statement-breakpoint
ALTER TABLE "sireva"."pk_usulan_indikator_kegiatan"
	ADD CONSTRAINT "pk_usulan_ik_indikator_fkey"
	FOREIGN KEY ("indikator_kinerja_id") REFERENCES "sireva"."indikator_kinerja"("id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "sireva"."pk_usulan_indikator_kegiatan"
	ADD CONSTRAINT "pk_usulan_ik_sk_fkey"
	FOREIGN KEY ("sk_id") REFERENCES "sireva"."sasaran_kegiatan"("id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "sireva"."pk_usulan_indikator_kegiatan"
	ADD CONSTRAINT "pk_usulan_ik_unit_fkey"
	FOREIGN KEY ("unit_kerja_id") REFERENCES "sireva"."unit_kerja"("id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "sireva"."planning_input_access" (
	"scope_key" varchar(64) PRIMARY KEY NOT NULL,
	"global_open" boolean DEFAULT true NOT NULL,
	"row_open" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_at" timestamp DEFAULT CURRENT_TIMESTAMP
);
