# MantraCare Integration Portal

A Next.js (TypeScript) and Neon PostgreSQL portal packaged for MantraCare Minis (`basePath: /mantracare-integration-portal`), where authorized users can explore MantraCare's SSO and API integration options and download client-ready PDF API documentation.

## Architecture

- **Authentication**: MantraCare token handshake (`POST /mantracare-integration-portal/api/auth/handshake`) validating UUID tokens against `https://api.mantracare.com/user/user-info`, preserving `BIGINT` `user_id` precision, upserting `users`, and issuing opaque SHA-256-hashed session tokens stored in `sessions` and client `sessionStorage`.
- **Loading Shell & Referrer Policy**: Pages (`/`, `/sso`, `/api-integrations`) serve only `"Loading your session…"` until authenticated and enforce `Referrer-Policy: no-referrer`. Protected data is fetched from `/api/portal-data` using `Authorization: Bearer <session_token>`.
- **Neon PostgreSQL & RLS**: `users`, `sessions`, and `audit_logs` enforce Row-Level Security (`FORCE ROW LEVEL SECURITY`) using transaction-local `app.current_user_id` under the restricted `app_runtime` (`NOBYPASSRLS`) role.
- **Private PDF Storage**: Searchable PDFs are stored privately under `private/pdfs/` and served only through `GET /mantracare-integration-portal/api/documents/[documentId]` with `Content-Disposition: attachment`.

## Setup

### 1. Install dependencies

```bash
npm ci
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and set your Neon `DATABASE_URL`:

```bash
cp .env.example .env
```

### 3. Run database migrations

```bash
npm run db:migrate
```

### 4. Build and run

Development:

```bash
npm run dev
```

Production (standalone):

```bash
npm run build
PORT=80 HOSTNAME=0.0.0.0 node .next/standalone/server.js
```

## Docker & Minis Deployment

- Multi-stage `Dockerfile` (`node:20-alpine`) builds standalone output and runs `node server.js` on `PORT=80`, `HOSTNAME=0.0.0.0`.
- `.github/workflows/docker-publish.yml` builds `linux/amd64` images on push to `main` and publishes to `bunker.mantracare.com/lovable/mantracare-integration-portal` using GitHub repository secrets `USERNAME` and `PASSWORD`.
