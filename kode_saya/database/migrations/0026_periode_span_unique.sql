CREATE UNIQUE INDEX IF NOT EXISTS periode_tahun_mulai_uniq
    ON sireva.periode (tahun_mulai);

CREATE UNIQUE INDEX IF NOT EXISTS tahun_periode_tahun_uniq
    ON sireva.tahun (periode_id, tahun);