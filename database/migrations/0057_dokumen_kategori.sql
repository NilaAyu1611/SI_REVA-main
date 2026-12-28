-- Master kategori dokumen (tidak hard-code di aplikasi).
-- Hapus CHECK 4 nilai tetap; validasi lewat tabel sireva.dokumen_kategori.

CREATE TABLE IF NOT EXISTS sireva.dokumen_kategori (
    id SERIAL PRIMARY KEY,
    nama VARCHAR(80) NOT NULL,
    urutan INT NOT NULL DEFAULT 0,
    warna VARCHAR(20) NOT NULL DEFAULT 'slate',
    aktif BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT dokumen_kategori_nama_unique UNIQUE (nama)
);

ALTER TABLE sireva.dokumen ALTER COLUMN kategori TYPE VARCHAR(80);

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'dokumen_kategori_check' AND conrelid = 'sireva.dokumen'::regclass
    ) THEN
        ALTER TABLE sireva.dokumen DROP CONSTRAINT dokumen_kategori_check;
    END IF;
END $$;

INSERT INTO sireva.dokumen_kategori (nama, urutan, warna, aktif)
VALUES
    ('Perpres', 10, 'indigo', TRUE),
    ('Permen PANRB', 20, 'emerald', TRUE),
    ('Pedoman', 30, 'amber', TRUE)
ON CONFLICT (nama) DO NOTHING;

-- Kategori lain yang sudah dipakai dokumen (mis. Lainnya) tetap ada tapi nonaktif — tidak bisa dipilih dokumen baru.
INSERT INTO sireva.dokumen_kategori (nama, urutan, warna, aktif)
SELECT DISTINCT d.kategori, 900, 'slate', FALSE
FROM sireva.dokumen d
WHERE d.kategori IS NOT NULL
  AND TRIM(d.kategori) <> ''
  AND NOT EXISTS (
      SELECT 1 FROM sireva.dokumen_kategori k WHERE k.nama = TRIM(d.kategori)
  );

CREATE INDEX IF NOT EXISTS idx_dokumen_kategori_aktif_urutan
    ON sireva.dokumen_kategori (aktif, urutan, nama);

COMMENT ON TABLE sireva.dokumen_kategori IS 'Daftar kategori dokumen publik; dikelola Super Admin.';