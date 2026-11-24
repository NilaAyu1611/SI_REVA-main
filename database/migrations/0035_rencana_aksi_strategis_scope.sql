ALTER TABLE sireva.rencana_aksi
    ADD COLUMN IF NOT EXISTS unit_kerja_id integer REFERENCES sireva.unit_kerja(id),
    ADD COLUMN IF NOT EXISTS tahun smallint;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS rencana_aksi_strategis_scope_idx
    ON sireva.rencana_aksi (indikator_strategis_id, unit_kerja_id, tahun)
    WHERE indikator_strategis_id IS NOT NULL;
