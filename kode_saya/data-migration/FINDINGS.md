# Temuan — migrasi Excel unit & Renstra

## Maksud Anda

- Kode resmi (`SS.01`, `SS.01.01`, `SP…`, `SK…`) harus **satu sumber**: database setelah impor Excel, bukan penomoran lokal per unit di layar.
- Yang perlu dibersihkan dulu: **sasaran strategis / program / kegiatan** + indikator + target + PK + laporan (perencanaan & pemantauan).
- **Unit kerja** nanti dari file: `unit-organisasi-lan-kode.xlsx` (salinan di `data-migration/sources/` atau path tetap untuk skrip).

## Yang sudah disiapkan

- `scripts/reset-renstra-sasaran.mjs` — truncate terarah + `RESTART IDENTITY` (ID dari 1).
- Skrip reset luas: `scripts/reset-sireva-data.mjs` (scope `kinerja` / `full`).

## Perlu persetujuan Anda sebelum langkah berikut

1. **Impor unit organisasi dari Excel**  
   - Hanya mengganti **isi** `sireva.unit_kerja` (setelah backup), atau insert/update berdasarkan kolom kode di Excel.  
   - **Tidak** mengubah kolom/tipe tabel yang sudah ada.  
   - Butuh: salinan file Excel di repo (mis. `data-migration/sources/...`) atau path tetap yang bisa dibaca skrip.

2. **Impor sasaran Renstra dari Excel indikator** (sudah ada pola di `database/import-indikator-excel/`)  
   - Setelah reset SS/SP/SK, jalankan ulang pipeline impor dengan Excel terbaru agar `kode_sk` / `kode_iku` konsisten.

3. **Migrasi schema baru** — saat ini **tidak direncanakan**; kolom yang ada di `unit_kerja` (`kode`, `nama`, `level`, `parent_id`) sudah cukup untuk hierarki LAN.

## Yang belum dikerjakan (menunggu Anda)

- Salin/path Excel unit organisasi ke workspace.  
- Konfirmasi: setelah reset, apakah **visi/misi/tujuan** tetap dipakai atau ikut diisi ulang dari Excel terpisah?