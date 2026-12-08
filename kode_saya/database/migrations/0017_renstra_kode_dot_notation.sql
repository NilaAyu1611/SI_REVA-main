-- Visi: V.01
UPDATE sireva.visi
SET kode = 'V.' || lpad((regexp_match(trim(kode), '^V-(\d+)$', 'i'))[1], 2, '0')
WHERE trim(kode) ~ '^V-\d+$';

UPDATE sireva.visi
SET kode = 'V.' || lpad((regexp_match(trim(kode), '^V\.(\d+)$', 'i'))[1], 2, '0')
WHERE trim(kode) ~ '^V\.\d+$' AND kode !~ '^V\.\d{2}$';

-- Misi: V.01.01
UPDATE sireva.misi
SET kode = 'V.' || lpad((regexp_match(trim(kode), '^V[.\-](\d+)\.(\d+)$', 'i'))[1], 2, '0')
              || '.' || lpad((regexp_match(trim(kode), '^V[.\-](\d+)\.(\d+)$', 'i'))[2], 2, '0')
WHERE trim(kode) ~ '^V[.\-]\d+\.\d+$';

-- Tujuan: T.01
UPDATE sireva.tujuan
SET kode = 'T.' || lpad((regexp_match(trim(kode), '^T-(\d+)$', 'i'))[1], 2, '0')
WHERE trim(kode) ~ '^T-\d+$';

UPDATE sireva.tujuan
SET kode = 'T.' || lpad((regexp_match(trim(kode), '^T\.(\d+)$', 'i'))[1], 2, '0')
WHERE trim(kode) ~ '^T\.\d+$' AND kode !~ '^T\.\d{2}$';

-- Sasaran strategis
UPDATE sireva.sasaran_strategis
SET kode_ss = 'SS.' || lpad((regexp_match(trim(kode_ss), '^SS[.\-](\d+)$', 'i'))[1], 2, '0')
WHERE trim(kode_ss) ~ '^SS[.\-]\d+$' AND kode_ss !~ '\.';

-- Indikator strategis (hierarkis)
UPDATE sireva.indikator_strategis
SET kode = 'SS.' || lpad((regexp_match(trim(kode), '^SS[.\-](\d+)\.(\d+)$', 'i'))[1], 2, '0')
           || '.' || lpad((regexp_match(trim(kode), '^SS[.\-](\d+)\.(\d+)$', 'i'))[2], 2, '0')
WHERE trim(kode) ~ '^SS[.\-]\d+\.\d+$';

-- Sasaran program
UPDATE sireva.sasaran_program
SET kode_sp = 'SP.' || lpad((regexp_match(trim(kode_sp), '^SP[.\-](\d+)$', 'i'))[1], 2, '0')
WHERE trim(kode_sp) ~ '^SP[.\-]\d+$' AND kode_sp !~ '\.';

-- Indikator program
UPDATE sireva.indikator_program
SET kode = 'SP.' || lpad((regexp_match(trim(kode), '^SP[.\-](\d+)\.(\d+)$', 'i'))[1], 2, '0')
           || '.' || lpad((regexp_match(trim(kode), '^SP[.\-](\d+)\.(\d+)$', 'i'))[2], 2, '0')
WHERE trim(kode) ~ '^SP[.\-]\d+\.\d+$';

-- Sasaran kegiatan (hanya kode SK-n tanpa sub, bukan SK-n.mm lama)
UPDATE sireva.sasaran_kegiatan
SET kode_sk = 'SK.' || lpad((regexp_match(trim(kode_sk), '^SK[.\-](\d+)$', 'i'))[1], 2, '0')
WHERE trim(kode_sk) ~ '^SK[.\-]\d+$' AND kode_sk !~ '^SK[.\-]\d+\.\d+$';

-- Normalisasi SK lama seperti SK-1.01 → SK.01 (sasaran ke-1)
UPDATE sireva.sasaran_kegiatan
SET kode_sk = 'SK.' || lpad((regexp_match(trim(kode_sk), '^SK[.\-](\d+)\.\d+$', 'i'))[1], 2, '0')
WHERE trim(kode_sk) ~ '^SK[.\-]\d+\.\d+$';

-- Indikator kinerja (IKSK-n → SK.nn.mm bila bisa; hierarkis yang sudah ada)
UPDATE sireva.indikator_kinerja ik
SET kode_iku = sub.new_kode
FROM (
  SELECT ik2.id,
         CASE
           WHEN trim(ik2.kode_iku) ~ '^SK[.\-]\d+\.\d+$' THEN
             'SK.' || lpad((regexp_match(trim(ik2.kode_iku), '^SK[.\-](\d+)\.(\d+)$', 'i'))[1], 2, '0')
             || '.' || lpad((regexp_match(trim(ik2.kode_iku), '^SK[.\-](\d+)\.(\d+)$', 'i'))[2], 2, '0')
           WHEN trim(ik2.kode_iku) ~ '^IKSK-?(\d+)$' THEN
             'SK.' || lpad((regexp_match(trim(sk.kode_sk), '^SK[.\-](\d+)$', 'i'))[1], 2, '0')
             || '.' || lpad((regexp_match(trim(ik2.kode_iku), '^IKSK-?(\d+)$', 'i'))[1], 2, '0')
           ELSE ik2.kode_iku
         END AS new_kode
  FROM sireva.indikator_kinerja ik2
  JOIN sireva.sasaran_kegiatan sk ON sk.id = ik2.sk_id
) sub
WHERE ik.id = sub.id AND sub.new_kode IS NOT NULL AND sub.new_kode <> ik.kode_iku;
