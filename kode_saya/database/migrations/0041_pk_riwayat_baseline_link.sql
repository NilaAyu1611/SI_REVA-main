-- Simpan link kertas kerja baseline di riwayat usulan PK (terpisah dari link target PK)

ALTER TABLE sireva.pk_usulan_kegiatan_riwayat
  ADD COLUMN IF NOT EXISTS baseline_link_referensi text;
--> statement-breakpoint
ALTER TABLE sireva.pk_usulan_program_riwayat
  ADD COLUMN IF NOT EXISTS baseline_link_referensi text;
--> statement-breakpoint
ALTER TABLE sireva.pk_usulan_strategis_riwayat
  ADD COLUMN IF NOT EXISTS baseline_link_referensi text;