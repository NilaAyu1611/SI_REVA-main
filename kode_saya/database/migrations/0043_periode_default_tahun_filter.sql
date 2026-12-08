ALTER TABLE sireva.periode
    ADD COLUMN IF NOT EXISTS default_tahun_filter integer;

COMMENT ON COLUMN sireva.periode.default_tahun_filter IS
    'Tahun filter UI default saat login/buka modul (dalam rentang periode). NULL = kalender berjalan (dibatasi rentang).';