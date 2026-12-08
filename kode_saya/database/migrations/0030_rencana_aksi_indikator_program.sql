-- Rencana aksi pada indikator program

ALTER TABLE sireva.rencana_aksi
  ADD COLUMN IF NOT EXISTS indikator_program_id integer;

ALTER TABLE sireva.rencana_aksi
  ALTER COLUMN indikator_id DROP NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'rencana_aksi_indikator_program_id_fkey'
  ) THEN
    ALTER TABLE sireva.rencana_aksi
      ADD CONSTRAINT rencana_aksi_indikator_program_id_fkey
      FOREIGN KEY (indikator_program_id)
      REFERENCES sireva.indikator_program(id) ON DELETE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'rencana_aksi_kegiatan_or_program_chk'
  ) THEN
    ALTER TABLE sireva.rencana_aksi
      ADD CONSTRAINT rencana_aksi_kegiatan_or_program_chk
      CHECK (
        (indikator_id IS NOT NULL AND indikator_program_id IS NULL)
        OR (indikator_id IS NULL AND indikator_program_id IS NOT NULL)
      );
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS rencana_aksi_indikator_program_id_idx
  ON sireva.rencana_aksi (indikator_program_id)
  WHERE indikator_program_id IS NOT NULL;