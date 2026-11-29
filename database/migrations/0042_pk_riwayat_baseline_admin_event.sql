-- Riwayat usulan: catat edit baseline oleh Super Admin

ALTER TABLE sireva.pk_usulan_kegiatan_riwayat
  DROP CONSTRAINT IF EXISTS pk_usulan_riwayat_event_check;
--> statement-breakpoint
ALTER TABLE sireva.pk_usulan_kegiatan_riwayat
  ADD CONSTRAINT pk_usulan_riwayat_event_check
  CHECK (event_type IN (
    'draft_saved', 'submitted', 'approved', 'rejected',
    'baseline_admin_edit', 'reverify'
  ));