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

Review generated migrations before applying them to a shared or production database.

## Production deployment

Build the static frontend and backend:

```powershell
npm run generate
npm run backend:build
```

Copy `frontend/.output/public` to the Nginx document root, then run the Spring Boot JAR on port `8081`. Configure the production database variables in the service environment and use `deploy/nginx.conf.example` to proxy `/api/` to Spring. Keep port `8081` private and expose the site through HTTPS at the reverse proxy.
