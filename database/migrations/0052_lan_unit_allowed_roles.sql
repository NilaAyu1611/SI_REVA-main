-- LAN (level 0): hanya Pimpinan dan Unit Kerja — peran admin/verifikator hanya di Biro Perencanaan dan Keuangan
UPDATE "sireva"."unit_kerja"
SET "allowed_role_kodes" = ARRAY['pimpinan', 'unit_kerja']::text[]
WHERE upper(trim(COALESCE("kode", ''))) = 'LAN'
   OR (
     "level" = 0
     AND lower(trim("nama")) LIKE 'lembaga administrasi%'
   );