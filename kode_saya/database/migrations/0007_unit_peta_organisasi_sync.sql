-- Sinkron ulang hierarki unit sesuai sheet "Peta Organisasi" & "Unit Organisasi" (Excel LAN)
UPDATE "sireva"."unit_kerja"
SET "level" = 0, "parent_id" = NULL, "level_sumber" = 'Eselon I', "jenis" = 'LEMBAGA'
WHERE "kode" = 'LAN';

UPDATE "sireva"."unit_kerja" u
SET "level" = 1, "parent_id" = p.id, "level_sumber" = 'Eselon I', "jenis" = 'ESELON_I'
FROM "sireva"."unit_kerja" p
WHERE p."kode" = 'LAN'
  AND u."kode" IN (
    'SETAMA', 'DEPUTI_PKKAN', 'DEPUTI_TPASN', 'DEPUTI_PPKASN', 'DEPUTI_PMPKPASN'
  );

UPDATE "sireva"."unit_kerja" u
SET "level" = 2, "parent_id" = p.id, "level_sumber" = 'Eselon II', "jenis" = 'ESELON_II'
FROM "sireva"."unit_kerja" p
WHERE p."kode" = 'SETAMA'
  AND u."kode" IN (
    'BIRO_RENKEU', 'BIRO_HOSDM', 'BIRO_UMUM_KSHM', 'PUS_DATIN', 'INSPEKTORAT'
  );

UPDATE "sireva"."unit_kerja" u
SET "level" = 2, "parent_id" = p.id, "level_sumber" = 'Eselon II', "jenis" = 'ESELON_II'
FROM "sireva"."unit_kerja" p
WHERE p."kode" = 'DEPUTI_PKKAN'
  AND u."kode" IN ('DIT_STRATEGI_PKKAN', 'DIT_ADVOKASI_KINERJA', 'DIT_PENGUATAN_JF');

UPDATE "sireva"."unit_kerja" u
SET "level" = 2, "parent_id" = p.id, "level_sumber" = 'Eselon II', "jenis" = 'ESELON_II'
FROM "sireva"."unit_kerja" p
WHERE p."kode" = 'DEPUTI_TPASN'
  AND u."kode" IN ('DIT_SISTEM_PEMBELAJARAN', 'DIT_TEKNOLOGI_DIGITAL', 'DIT_EKOSISTEM_PEMBELAJARAN');

UPDATE "sireva"."unit_kerja" u
SET "level" = 2, "parent_id" = p.id, "level_sumber" = 'Eselon II', "jenis" = 'ESELON_II'
FROM "sireva"."unit_kerja" p
WHERE p."kode" = 'DEPUTI_PPKASN'
  AND u."kode" IN (
    'DIT_PEMBELAJARAN_MANAJERIAL', 'DIT_PEMBELAJARAN_KARAKTER', 'DIT_PEMBELAJARAN_TEKNIS'
  );

UPDATE "sireva"."unit_kerja" u
SET "level" = 2, "parent_id" = p.id, "level_sumber" = 'Eselon II', "jenis" = 'ESELON_II'
FROM "sireva"."unit_kerja" p
WHERE p."kode" = 'DEPUTI_PMPKPASN'
  AND u."kode" IN ('DIT_PENJAMINAN_MUTU_PENGEMBANGAN', 'DIT_PENJAMINAN_MUTU_PEMBELAJARAN');

UPDATE "sireva"."unit_kerja" u
SET "level" = 2, "parent_id" = p.id, "level_sumber" = 'Eselon II', "jenis" = 'ESELON_II'
FROM "sireva"."unit_kerja" p
WHERE p."kode" = 'LAN'
  AND u."kode" IN (
    'PUSPEM_TALENTA_NASIONAL', 'PUSPEM_MANAJEMEN_PEMERINTAHAN', 'PUSPEM_PELAYANAN_PUBLIK',
    'PUSPEM_MANAJEMEN_KINERJA', 'POLTEK_STIA_JAKARTA', 'POLTEK_STIA_BANDUNG', 'POLTEK_STIA_MAKASSAR'
  );
