# ProjectFlow (Admin/Member RBAC)

Full-stack project management web app with:
- authentication (signup/login)
- projects and team member management
- task creation, assignment, status updates
- dashboard insights including overdue tasks
- role-based access control (system + project level)

## Tech Stack
- Node.js + Express (REST APIs)
- Prisma ORM + PostgreSQL
- Vanilla multi-page frontend (`public/`) with shared UI shell
- JWT auth + RBAC

## Pages (UI)
- `/` landing page
- `/signup.html`
- `/login.html`
- `/dashboard.html`
- `/projects.html`
- `/tasks.html`
- `/team.html`

## Final Prisma Schema (PostgreSQL)

`prisma/schema.prisma` is already the final PostgreSQL schema:
- datasource provider: `postgresql`
- models: `User`, `Project`, `ProjectMember`, `Task`
- enums: `UserRole`, `ProjectRole`, `TaskStatus`

## Local Setup (PostgreSQL)
1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy env:
   ```bash
   copy .env.example .env
   ```
3. Set your local Postgres URL in `.env`:
   ```env
   DATABASE_URL="postgresql://postgres:postgres@localhost:5432/project_tracker?schema=public"
   JWT_SECRET="your-secret"
   PORT=3000
   ```
4. Create DB schema and client:
   ```bash
   npm run prisma:migrate
   npm run prisma:generate
   ```
5. Run app:
   ```bash
   npm run dev
   ```

## Railway PostgreSQL Migration Flow (Exact)

### A) First deployment (recommended fast path)
1. Push repo to GitHub.
2. In Railway, create project from GitHub repo.
3. Add **PostgreSQL** service in Railway.
4. In app service variables, set:
   - `DATABASE_URL` = Railway Postgres connection string
   - `JWT_SECRET` = strong random value
   - `PORT` = `3000` (or leave Railway default injected port)
5. Deploy. Startup command from `railway.json` runs:
   - `npm run prisma:push && npm run prisma:generate && npm start`
6. Open the deployed URL.

### B) Strict migration-file workflow (team/CI friendly)
Use this when you have a dev PostgreSQL database available:
1. Point local `.env` `DATABASE_URL` to dev Postgres.
2. Create migration:
   ```bash
   npx prisma migrate dev --name init_postgres
   ```
3. Commit `prisma/migrations/*`.
4. Switch Railway start command to:
   ```bash
   npm run prisma:deploy && npm start
   ```
5. Deploy on Railway; migrations apply automatically.

## API Endpoints

### Auth
- `POST /api/auth/signup`
- `POST /api/auth/login`
- `GET /api/auth/me` (Bearer token)

### Projects
- `POST /api/projects`
- `GET /api/projects`
- `POST /api/projects/:projectId/members` (owner/admin)

### Tasks
- `POST /api/tasks`
- `GET /api/tasks?projectId=<id>`
- `PATCH /api/tasks/:taskId/status`

### Dashboard
- `GET /api/dashboard`
