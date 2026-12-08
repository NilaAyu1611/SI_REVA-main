# SIREVA

SIREVA is split into a Nuxt frontend, a Spring Boot API, and PostgreSQL database tooling.

## Project layout

- `frontend/`: Nuxt 4 and Vue 3 application.
- `backend/`: Spring Boot API, built with Maven and Java 21.
- `database/`: Drizzle schema and SQL migrations. The application API uses Spring JDBC.
- `deploy/`: Nginx example configuration.
- `_archive/`: old scripts and artifacts retained for reference; not part of builds.

## Local development

Requirements: Node.js with npm, Java 21, Maven, and PostgreSQL/Supabase access.

Install frontend dependencies:

```powershell
npm install --prefix frontend
```

Set `DATABASE_URL` in the root `.env` file. Keep credentials out of source control. The backend launcher reads this file and starts Spring Boot on port `8081`.

Run the API and frontend in separate terminals from the repository root:

```powershell
npm run backend:build
npm run backend
```

```powershell
npm run dev
```

Open `http://localhost:3000`. Nuxt forwards `/api/**` to Spring Boot at `http://localhost:8081` during development.

## Database tools

Install the optional Drizzle tooling with `npm install --prefix database`. The root `.env` must contain `DATABASE_URL`.

```powershell
npm run db:generate
npm run db:migrate
```

Optional **development-only** demo users (folder `database/seeds-dev/` — safe to delete entirely later):

```powershell
npm run db:seed-dev
npm run db:seed-dev:undo
```

Review generated migrations before applying them to a shared or production database.

After migrations `0001` and `0002`, `POST /api/auth/login` returns `role_kode`, `roles`, and `permissions` aggregated from `user_roles` and `role_permissions`, while keeping legacy `role_id` and `unit_kerja` fields for the frontend cookie.

The `0001_organizational_access_model` migration adds the LAN unit hierarchy, role assignments, and permission catalog. It preserves the legacy user/unit text fields while linking records that match the source data. For legacy Supabase snapshots where `sireva.users.id` has duplicate or null values and no primary key, the migration normalizes IDs, creates `sireva.users_id_seq`, and adds `users_pkey` before creating `user_roles` foreign keys. After applying it, review `sireva.organizational_migration_issues` for legacy references that need manual mapping before retiring those fields. The Drizzle config refuses Supabase URLs unless their host or database username identifies project `tdncwmbtnfsycepulzfs`; local PostgreSQL URLs remain available for development.

Migrations are forward-only by default; there is no automatic rollback command or down migration. Before migrating a shared Supabase database, take a database backup or confirm point-in-time recovery is available, then inspect the migration and confirm the configured target. If the migration has been applied, prefer restoring a verified pre-migration backup/PITR point for a complete rollback. Do not drop the new tables or columns as a substitute: that can discard assignments and references created after migration.

## Production deployment

Build the static frontend and backend:

```powershell
npm run generate
npm run backend:build
```

Copy `frontend/.output/public` to the Nginx document root, then run the Spring Boot JAR on port `8081`. Configure the production database variables in the service environment and use `deploy/nginx.conf.example` to proxy `/api/` to Spring. Keep port `8081` private and expose the site through HTTPS at the reverse proxy.
