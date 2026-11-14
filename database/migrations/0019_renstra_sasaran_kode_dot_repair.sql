-- Perbaikan ulang kode legacy berstrip (SP-1, SK-1, SS-1) → notasi titik (SP.01, …).
-- Idempotent: aman dijalankan jika 0017_renstra_kode_dot_notation belum pernah dipasang.

UPDATE sireva.sasaran_strategis
SET kode_ss = 'SS.' || lpad((regexp_match(trim(kode_ss), '^SS[.\-](\d+)$', 'i'))[1], 2, '0')
WHERE trim(kode_ss) ~ '^SS[.\-]\d+$' AND trim(kode_ss) !~ '^SS\.\d{2}$';

UPDATE sireva.sasaran_program
SET kode_sp = 'SP.' || lpad((regexp_match(trim(kode_sp), '^SP[.\-](\d+)$', 'i'))[1], 2, '0')
WHERE trim(kode_sp) ~ '^SP[.\-]\d+$' AND trim(kode_sp) !~ '^SP\.\d{2}$';

UPDATE sireva.indikator_program ip
SET kode = 'SP.' || lpad((regexp_match(trim(kode), '^SP[.\-](\d+)\.(\d+)$', 'i'))[1], 2, '0')
           || '.' || lpad((regexp_match(trim(kode), '^SP[.\-](\d+)\.(\d+)$', 'i'))[2], 2, '0')
WHERE trim(kode) ~ '^SP[.\-]\d+\.\d+$' AND trim(kode) !~ '^SP\.\d{2}\.\d{2}$';

UPDATE sireva.sasaran_kegiatan
SET kode_sk = 'SK.' || lpad((regexp_match(trim(kode_sk), '^SK[.\-](\d+)$', 'i'))[1], 2, '0')
WHERE trim(kode_sk) ~ '^SK[.\-]\d+$' AND kode_sk !~ '^SK[.\-]\d+\.\d+$' AND trim(kode_sk) !~ '^SK\.\d{2}$';

UPDATE sireva.sasaran_kegiatan
SET kode_sk = 'SK.' || lpad((regexp_match(trim(kode_sk), '^SK[.\-](\d+)\.\d+$', 'i'))[1], 2, '0')
WHERE trim(kode_sk) ~ '^SK[.\-]\d+\.\d+$' AND trim(kode_sk) !~ '^SK\.\d{2}$';
