-- Instansi terkait mengikat ke indikator (IKSS / IKSP), bukan hanya ke header sasaran.
ALTER TABLE sireva.indikator_strategis
  ADD COLUMN IF NOT EXISTS instansi_terkait text;

ALTER TABLE sireva.indikator_program
  ADD COLUMN IF NOT EXISTS instansi_terkait text;

-- Salin nilai lama dari header sasaran ke setiap indikator yang belum punya nilai.
UPDATE sireva.indikator_strategis ik
SET instansi_terkait = ss.instansi_terkait
FROM sireva.sasaran_strategis ss
WHERE ik.sasaran_strategis_id = ss.id
  AND (ik.instansi_terkait IS NULL OR btrim(ik.instansi_terkait) = '')
  AND ss.instansi_terkait IS NOT NULL
  AND btrim(ss.instansi_terkait) <> '';

UPDATE sireva.indikator_program ip
SET instansi_terkait = sp.instansi_terkait
FROM sireva.sasaran_program sp
WHERE ip.sasaran_program_id = sp.id
  AND (ip.instansi_terkait IS NULL OR btrim(ip.instansi_terkait) = '')
  AND sp.instansi_terkait IS NOT NULL
  AND btrim(sp.instansi_terkait) <> '';