-- Dokumen (sebelumnya Produk Hukum).
-- Aman dijalankan pada database baru MAUPUN pada tabel sireva.dokumen yang sudah ada
-- (kolom: id, nomor, judul, kategori, tahun, deskripsi, link_url, created_at, updated_at).
-- Data lama dipertahankan; hanya kolom yang kurang yang ditambahkan.

CREATE TABLE IF NOT EXISTS sireva.dokumen (
    id BIGSERIAL PRIMARY KEY,
    judul VARCHAR(255) NOT NULL,
    kategori VARCHAR(30) NOT NULL,
    nomor VARCHAR(120),
    tahun SMALLINT,
    deskripsi TEXT,
    link_url VARCHAR(2048),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Kolom baru
ALTER TABLE sireva.dokumen ADD COLUMN IF NOT EXISTS tanggal_terbit DATE;
ALTER TABLE sireva.dokumen ADD COLUMN IF NOT EXISTS tahun SMALLINT;
ALTER TABLE sireva.dokumen ADD COLUMN IF NOT EXISTS created_by BIGINT REFERENCES sireva.users(id) ON DELETE SET NULL;

-- Link boleh kosong di data lama (diisi lewat Manajemen Dokumen); wajib diisi oleh aplikasi saat simpan.
ALTER TABLE sireva.dokumen ALTER COLUMN link_url DROP NOT NULL;
ALTER TABLE sireva.dokumen ALTER COLUMN tahun DROP NOT NULL;
ALTER TABLE sireva.dokumen ALTER COLUMN link_url TYPE VARCHAR(2048);
ALTER TABLE sireva.dokumen ALTER COLUMN judul TYPE VARCHAR(255);
ALTER TABLE sireva.dokumen ALTER COLUMN nomor TYPE VARCHAR(120);

-- Batasi kategori ke 4 nilai tetap
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'dokumen_kategori_check' AND conrelid = 'sireva.dokumen'::regclass
    ) THEN
        ALTER TABLE sireva.dokumen
            ADD CONSTRAINT dokumen_kategori_check
            CHECK (kategori IN ('Perpres', 'Permen PANRB', 'Pedoman', 'Lainnya'));
    END IF;
END $$;

-- Pastikan sequence id tidak bentrok dengan baris yang sudah ada (data lama di-seed dengan id 1-4)
SELECT setval(pg_get_serial_sequence('sireva.dokumen', 'id'),
              GREATEST((SELECT COALESCE(MAX(id), 1) FROM sireva.dokumen), 1));

CREATE INDEX IF NOT EXISTS idx_dokumen_kategori ON sireva.dokumen (kategori);
CREATE INDEX IF NOT EXISTS idx_dokumen_tanggal_terbit ON sireva.dokumen (tanggal_terbit DESC NULLS LAST, id DESC);

COMMENT ON TABLE sireva.dokumen IS 'Dokumen (sebelumnya Produk Hukum): metadata + link eksternal (Google Drive dll.), dikelola Super Admin.';
