# SIREVA Spring Boot Backend

This backend serves the whole SIREVA API (`/api/**`) with Spring Boot 3.x, Java 21 LTS and PostgreSQL. The Nuxt frontend is a static SPA (`pnpm generate`) served by Nginx, which proxies `/api` to this service; see `deploy/nginx.conf.example`.

## Requirements

- Java 21 LTS
- Maven 3.9 or newer
- Network access to the PostgreSQL database

## Configure

Set these environment variables in the shell or deployment secret manager. Do not commit credentials:

- `DB_URL`: JDBC URL, for example `jdbc:postgresql://localhost:5432/postgres?currentSchema=sireva`
- `DB_USERNAME`: PostgreSQL username
- `DB_PASSWORD`: PostgreSQL password
- `SERVER_PORT`: optional; defaults to `8081`
- `SESSION_COOKIE_SECURE`: set to `true` when the site uses HTTPS; never expose authenticated
  traffic over HTTP in production.

The database must already have the `sireva.users` table. This backend does not modify database schema.

Strategic action activities require migration `0035_rencana_aksi_strategis_scope.sql`.
With `DATABASE_URL` configured in the root `.env`, apply it using
`npm run db:apply-ra-strategis-scope` before restarting the backend.
Existing strategic activities have no recorded unit or year; assign those fields only
after their owner and year are confirmed. Unassigned activities do not appear in
unit- or year-filtered strategic lists.

## Run

From the repository root, build with `npm run backend:build` (stops any process on port `8081` first, then runs `mvn clean package`). The clean step removes generated files in `backend/target` so classes compiled for a different Java version cannot be reused. On Windows, packaging can fail with "Unable to rename ... jar" if `npm run backend` is still running because the JAR file is locked.

Start the backend with `npm run backend` from the repository root. In development, `npm run dev` proxies `/api/**` to `http://localhost:8081`. In production, build the frontend with `npm run generate` and serve it with Nginx using `deploy/nginx.conf.example`; run the Spring Boot JAR on port `8081`.

## Login API

`POST /api/auth/login`

Request:

```json
{
  "usernameOrEmail": "user-name",
  "password": "your-password"
}
```

Successful response keeps the shape consumed by the current frontend:

```json
{
  "success": true,
  "user": {
    "id": 1,
    "username": "user-name",
    "alias": "User",
    "unit_kerja": "Biro Perencanaan dan Keuangan",
    "unit_kerja_id": 10,
    "role_id": 5,
    "role": "Verifikator",
    "role_kode": "verifikator",
    "roles": [
      {
        "role_id": 5,
        "role_kode": "verifikator",
        "role_name": "Verifikator",
        "unit_kerja_id": 10,
        "unit_kerja_nama": "Biro Perencanaan dan Keuangan",
        "unit_kerja_kode": "BIRO_RENKEU",
        "unit_level": 2
      }
    ],
    "permissions": [
      {
        "kode": "dashboard.view",
        "modul": "dashboard",
        "aksi": "VIEW_ONLY",
        "data_scope": "ALL_UNITS"
      }
    ]
  },
  "message": "Login berhasil"
}
```

The current `users` schema has no email column, so login looks up the username even though the legacy request field is named `usernameOrEmail`. Login loads `sireva.user_roles` and aggregates `role_permissions` when those tables exist; legacy `role_id`, `role`, and `unit_kerja` fields remain populated for backward compatibility with the frontend cookie. Apply database migrations `0001` and `0002` before expecting `roles` and `permissions` in the login payload. The `/api/users` endpoints preserve the legacy JSON field names and omit password hashes from responses. Enforcing permissions on individual API routes is not yet implemented.

Login establishes an HTTP-only server session; `/api/auth/me` uses that session rather than
the client-supplied user ID. Login, password changes, and logout require the
`X-Requested-With: XMLHttpRequest` header. The API must remain same-origin and must not
enable permissive CORS. Sessions expire after 30 minutes of inactivity, are held in the
backend process, and require login again after a restart. Multiple backend instances
require a shared session store before they can be used interchangeably. Existing API
routes remain independently responsible for authorization; this session change alone
does not secure them. Existing browser sessions must log in again after deployment.

Rencana aksi baru pada semua level menyimpan indikator, unit kerja, dan tahun. Pencarian serta hitungan paket menggunakan konteks tersebut; paket yang diajukan atau disetujui mengunci perubahan aktivitas. Jalankan migrasi `0035` sebelum menggunakan backend ini dan `0036` untuk indeks pencarian. Migrasi tidak menetapkan tahun untuk aktivitas lama: data tanpa tahun perlu ditinjau secara terpisah, bukan ditebak dari jumlah paket. Frontend memeriksa `/api/rencana-aksi/capabilities` sebelum menyimpan agar backend lama tidak menerima aktivitas tanpa tahun. Perubahan hanya berlaku setelah backend diperbarui dan dijalankan ulang.

The organizational access database migration adds `user_roles`, `permissions`, and `role_permissions` while retaining the legacy single `role_id`, `role`, and unit-name fields. For legacy datasets where `users.id` is duplicated/null and lacks a primary key, the migration first normalizes IDs and restores `users_pkey`/`users_id_seq` so foreign keys can be created safely. Supabase database changes are forward-only unless a down migration is prepared; take and verify a backup or confirm point-in-time recovery before applying the organizational migration.
