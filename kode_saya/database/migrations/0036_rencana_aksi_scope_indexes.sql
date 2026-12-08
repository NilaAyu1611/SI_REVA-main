CREATE INDEX IF NOT EXISTS rencana_aksi_program_scope_idx
    ON sireva.rencana_aksi (indikator_program_id, unit_kerja_id, tahun)
    WHERE indikator_program_id IS NOT NULL;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS rencana_aksi_kegiatan_scope_idx
    ON sireva.rencana_aksi (indikator_kinerja_id, unit_kerja_id, tahun)
    WHERE indikator_kinerja_id IS NOT NULL;
