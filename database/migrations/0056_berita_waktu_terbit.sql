-- Jam tayang berita (urutan & tampilan di beranda); tanggal tetap di tanggal_terbit.
ALTER TABLE sireva.berita ADD COLUMN IF NOT EXISTS waktu_terbit TIME;

UPDATE sireva.berita
SET waktu_terbit = (created_at AT TIME ZONE 'Asia/Jakarta')::time
WHERE waktu_terbit IS NULL;

ALTER TABLE sireva.berita ALTER COLUMN waktu_terbit SET DEFAULT (CURRENT_TIME);
ALTER TABLE sireva.berita ALTER COLUMN waktu_terbit SET NOT NULL;

DROP INDEX IF EXISTS sireva.idx_berita_tanggal_terbit;
CREATE INDEX IF NOT EXISTS idx_berita_tanggal_terbit
    ON sireva.berita (tanggal_terbit DESC, waktu_terbit DESC, id DESC);

COMMENT ON COLUMN sireva.berita.waktu_terbit IS 'Jam tayang (WIB), dipakai urutan dan label publik bersama tanggal_terbit.';