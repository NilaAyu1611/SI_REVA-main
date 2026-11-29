# Data migration — SI REVA

Folder ini **hanya** berisi skrip dokumentasi migrasi data (additive). Tidak mengubah migrasi, UI, atau API yang sudah ada.

## Reset khusus SS / SP / SK (yang Anda butuhkan)

Untuk bersihkan **master sasaran & indikator** (kode `SS.01`, `SP.01.01`, `SK.06.01`, dll.) plus usulan PK, laporan pemantauan, dan rencana aksi terkait — **tanpa** menghapus `unit_kerja`, user, atau visi/misi/tujuan.

```powershell
# 1) Backup dulu (wajib)
# pg_dump ...

# 2) Lihat daftar tabel
node data-migration/scripts/reset-renstra-sasaran.mjs --dry-run

# 3) Kosongkan + ID dari 1 lagi
node data-migration/scripts/reset-renstra-sasaran.mjs --confirm=RENSTRA-SASARAN-RESET
```

Setelah itu, isi ulang dari **Excel terbaru** (`unit-organisasi-lan-kode.xlsx`, sheet **Indikator Kinerja** — kolom **Kode** + **Kode Indikator**).

```powershell
# Salin file ke data-migration/sources/ (atau set --excel=...)
# Dry-run (parse saja):
node data-migration/scripts/reload-renstra-from-excel.mjs --dry-run

# Reset SS/SP/SK + impor (kode SS.01, SS.01.01, SK.01.01, … dari Excel; ID dari 1):
node data-migration/scripts/reload-renstra-from-excel.mjs --apply

# Jika baru saja reset manual, lewati reset:
node data-migration/scripts/reload-renstra-from-excel.mjs --apply --skip-reset
```

Atau langsung:

```powershell
npm run db:import-indikator:dry-run
$env:EXCEL_ACUAN_PATH="data-migration\sources\unit-organisasi-lan-kode.xlsx"
npm run db:import-indikator -- --excel=$env:EXCEL_ACUAN_PATH
```

**localStorage browser** (draft PK/laporan di `kinerjaIntegrationStore`) **tidak** ikut reset DB — untuk dev bersihkan data situs untuk `localhost:3000` atau pakai jendela incognito.

---

## Reset data + ID kembali dari 1 (lebih luas)

Untuk lingkungan **dev/lokal** saja. **Jangan** di production/Supabase bersama tanpa backup.

### Langkah

1. **Backup** (wajib):

   ```powershell
   # Contoh (sesuaikan koneksi dari DATABASE_URL):
   pg_dump "$env:DATABASE_URL" -Fc -f "data-migration/backups/sireva-pre-reset.dump"
   ```

2. **Pasang `pg`** (sekali):

   ```powershell
   npm install --prefix database
   ```

3. **Dry-run** (lihat tabel yang akan dikosongkan):

   ```powershell
   node data-migration/scripts/reset-sireva-data.mjs --dry-run --scope=kinerja
   ```

4. **Jalankan reset**:

   ```powershell
   node data-migration/scripts/reset-sireva-data.mjs --scope=kinerja --confirm=SIREVA-RESET
   ```

### Opsi `--scope`

| Scope | Yang dikosongkan | Yang dipertahankan |
|--------|------------------|---------------------|
| `kinerja` (disarankan sebelum impor Excel unit) | Sasaran, indikator, target, PK, laporan, RA, pemantauan, notifikasi, … | `unit_kerja`, `users`, `user_roles`, `roles`, `permissions`, `role_permissions` |
| `full` | Semua tabel `sireva.*` kecuali `*backup*` | Tabel backup (tidak disentuh) |

Setelah `TRUNCATE ... RESTART IDENTITY`, sequence `serial`/`identity` **dimulai lagi dari 1** untuk tabel yang dikosongkan.

### Setelah reset

- Login user yang ada **tetap** (scope `kinerja`).
- Master kinerja kosong → jalankan impor / isi ulang (mis. migrasi unit dari Excel).
- Scope `full`: buat ulang user admin (`npm run db:seed-dev` atau input manual).

### Yang tidak boleh

- Menyentuh tabel `*_backup*` / berisi tanggal backup.
- Mengedit file di `database/migrations/` yang sudah ada.