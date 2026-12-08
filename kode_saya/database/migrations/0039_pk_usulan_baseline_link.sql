-- Link kertas kerja baseline (terpisah dari link_referensi usulan PK)
ALTER TABLE "sireva"."pk_usulan_indikator_kegiatan"
  ADD COLUMN IF NOT EXISTS "baseline_link_referensi" text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE "sireva"."pk_usulan_kegiatan_riwayat"
  ADD COLUMN IF NOT EXISTS "baseline_link_referensi" text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE "sireva"."pk_usulan_indikator_program"
  ADD COLUMN IF NOT EXISTS "baseline_link_referensi" text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE "sireva"."pk_usulan_program_riwayat"
  ADD COLUMN IF NOT EXISTS "baseline_link_referensi" text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE "sireva"."pk_usulan_indikator_strategis"
  ADD COLUMN IF NOT EXISTS "baseline_link_referensi" text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE "sireva"."pk_usulan_strategis_riwayat"
  ADD COLUMN IF NOT EXISTS "baseline_link_referensi" text DEFAULT '' NOT NULL;