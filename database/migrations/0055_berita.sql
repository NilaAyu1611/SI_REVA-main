-- Berita (tampil di beranda publik, dikelola Super Admin lewat Manajemen Berita).
-- Aman dijalankan pada database baru maupun jika tabel sireva.berita sudah ada sebagian.

CREATE TABLE IF NOT EXISTS sireva.berita (
    id BIGSERIAL PRIMARY KEY,
    judul VARCHAR(255) NOT NULL,
    ringkasan VARCHAR(500),
    isi TEXT,
    gambar_url VARCHAR(2048),
    tag VARCHAR(255),
    tanggal_terbit DATE NOT NULL DEFAULT CURRENT_DATE,
    link_eksternal VARCHAR(2048),
    created_by BIGINT REFERENCES sireva.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE sireva.berita ADD COLUMN IF NOT EXISTS ringkasan VARCHAR(500);
ALTER TABLE sireva.berita ADD COLUMN IF NOT EXISTS isi TEXT;
ALTER TABLE sireva.berita ADD COLUMN IF NOT EXISTS gambar_url VARCHAR(2048);
ALTER TABLE sireva.berita ADD COLUMN IF NOT EXISTS tag VARCHAR(255);
ALTER TABLE sireva.berita ADD COLUMN IF NOT EXISTS tanggal_terbit DATE NOT NULL DEFAULT CURRENT_DATE;
ALTER TABLE sireva.berita ADD COLUMN IF NOT EXISTS link_eksternal VARCHAR(2048);
ALTER TABLE sireva.berita ADD COLUMN IF NOT EXISTS created_by BIGINT REFERENCES sireva.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_berita_tanggal_terbit ON sireva.berita (tanggal_terbit DESC, id DESC);

COMMENT ON TABLE sireva.berita IS 'Berita beranda SIREVA: gambar via URL, isi artikel di SIREVA, link eksternal opsional.';
