# Pemetaan pengembangan per role (frontend SI-REVA)

Dokumen ini memetakan **siapa mengembangkan bagian mana** agar tim `verifikator`, `unit_kerja` (dan pimpinan), serta role lain tidak saling tumpang tindih tanpa koordinasi.

## Konsep routing

- Semua halaman publik tetap `/{slug}/…` — `slug` = role login (`super_admin`, `user_admin`, `unit_kerja`, `verifikator`, `pimpinan`).
- **Verifikator** dan **unit kerja** punya layer Nuxt sendiri: `frontend/roles/verifikator/` dan `frontend/roles/unit_kerja/` (halaman + komponen + composables + utils).
- Role admin lain tetap di `app/pages/[slug]/(superAdmin|userAdmin|common)` — folder route group **tidak** masuk URL.

## Satu folder per role (kontrak tim)

| Role login | Kerja hanya di | Alias impor |
|------------|----------------|-------------|
| `verifikator` | `roles/verifikator/` | `@verifikator`, `@/components/verifikator` |
| `unit_kerja`, `pimpinan` | `roles/unit_kerja/` | `@unit_kerja`, `@/components/unit`, `@/components/pemantauan` |
| `super_admin` | `app/pages/[slug]/(superAdmin)/`, `components/superadmin`, `components/master` | `@role/super-admin`, `@role/master` |
| `user_admin` | `app/pages/[slug]/(userAdmin)/`, `components/user` | `@role/user-admin` |
| Shell bersama | `app/middleware`, `components/UI`, `components/kinerja`, `useSidebarMenu` | koordinasi lintas role |

Shim tipis di `app/utils/*.ts` dan `app/constants/verifikator*.ts` hanya re-export ke `roles/…` agar import `@/utils/…` lama tetap jalan — **sumber asli** ada di layer role.

Barrel resmi: `app/config/roleDevelopmentMap.ts`.

## Struktur halaman

| Lokasi file | Role |
|-------------|------|
| `roles/verifikator/app/pages/[slug]/` | Verifikator (+ super admin pada path verifikasi) |
| `roles/unit_kerja/app/pages/[slug]/` | Unit kerja & pimpinan |
| `app/pages/[slug]/(superAdmin)/` | Super admin |
| `app/pages/[slug]/(userAdmin)/` | User admin |
| `app/pages/[slug]/(common)/` | Dashboard, password, cascading |

## File kerangka (shell) — jangan dipecah tanpa koordinasi

- `middleware/auth.global.ts`
- `composables/useSidebarMenu.ts`
- `constants/sidebarMenuRoutes.ts`
- `utils/roles.ts`, `utils/unitKinerjaScope.ts` (shell — dipakai middleware; tim unit mengubahnya)

## Alur kerja

1. Tim verifikator: hanya edit `roles/verifikator/**`.
2. Tim unit: hanya edit `roles/unit_kerja/**`.
3. Sentuh `kinerja/` atau middleware → PR lintas tim.
4. QA: login sebagai role yang relevan; URL tidak berubah.

## Perintah inventaris

```bash
cd frontend
npm run roles:list
npm run roles:verifikator
npm run roles:unit_kerja
```

## Backend

API bersama; koordinasi kontrak lewat review bersama jika endpoint khusus verifikator atau master.