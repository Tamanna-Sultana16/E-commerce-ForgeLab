# ForgeLab Engineering Marketplace

ForgeLab is a Next.js marketplace prototype for engineering projects, with client orders, administrator assignment, engineer workspaces, and database-backed project conversations. The public pages use the supplied robotics photographs and a dark navy, image-led visual style.

This workspace is an implemented MVP, not a finished production service. Authenticated users can manage their profile pictures; engineers can upload portfolio photos; admins can upload vendor logos, project covers, and project galleries. Local uploads are decoded, validated, re-encoded as WebP, and saved under `public/uploads`. Vercel uses Vercel Blob when a Blob store is connected. Email verification, vendor self-service, and deployment-specific operational setup are still needed. Do not accept real customer payments or sensitive files through this version.

## 1. Implemented features

- Public, responsive marketplace with project search, discipline filters, price filters, sort order, and pagination.
- Project detail pages with pricing, delivery estimate, vendor, and client order form.
- Client registration/login, order history, profile editing, notifications on order/assignment/message, and project conversation.
- Engineer profiles, admin-created engineer accounts, assignment list, progress/status updates, and project conversation.
- First-admin bootstrap CLI; protected admin statistics, order assignment/reassignment, engineer creation, vendor creation/suspension, product publishing/archive, and account activation controls.
- Argon2id password hashes, opaque HTTP-only database sessions, hashed session tokens, persistent login throttling, route-level role checks, Zod validation, and audit records for supported admin mutations.
- SQLite schema and migrations; optional Turso/libSQL runtime adapter; optional Resend password-reset delivery.

Image uploads accept genuine JPG, PNG, or WebP files up to 4 MB and re-encode them as WebP. Product galleries and engineer portfolio photos use normalized database rows; user and vendor pictures store their public image URL on the owning profile record. Vendor access is managed by admins; vendor accounts do not sign in separately.

## 2. Technology and architecture

- Next.js App Router 16, React 19, TypeScript, Tailwind CSS 4, Lucide React.
- Next.js route handlers under `src/app/api`.
- Prisma ORM 6.19 with SQLite and `@prisma/adapter-libsql` for a Turso runtime connection.
- Argon2id password hashing; Zod request validation.
- No separate Node server, WebSockets, WebRTC, or P2P networking.

### Main folders

```text
src/app/                 Marketplace, auth, project pages, dashboards, and API routes
src/components/          Marketplace, account, dashboard, profile, and admin UI
src/lib/                 Prisma client, sessions, and API error helpers
prisma/schema.prisma     SQLite-compatible relational schema
prisma/migrations/       Checked-in schema migrations
prisma/seed.ts           Sample vendor and project catalog
prisma/bootstrap-admin.ts First-admin CLI (never exposed as a public route)
public/images/           Copies of the two supplied robotics photos
tests/                   HTTP integration checks against a running local server
```

## 3. Prerequisites

- Node.js 20.9+ (the workspace was built with Node 22).
- npm.
- Windows PowerShell, macOS, or Linux terminal.
- For production: a Turso account/database and a Vercel project. Password reset email also needs Resend credentials.

## 4. Install and initialize locally (PowerShell)

Run these commands from the project root:

```powershell
npm install
Copy-Item .env.example .env
npx prisma generate
npx prisma migrate dev --name init
npx prisma migrate status
npx prisma db seed
npm run dev
```

`migrate dev --name init` applies any checked-in migrations to a fresh local database. This workspace has the initial, login-rate-limit, and image-gallery/portfolio migrations. `db seed` is safe to rerun; it inserts the sample vendor and four sample projects if they do not already exist.

Open `http://localhost:3000`. Register a client account to place an order. Admin and engineer registration are intentionally not public.

### Local SQLite

`.env.example` sets `DATABASE_URL="file:./dev.db"`. Prisma resolves this path relative to `prisma/schema.prisma`, so the local database is `prisma/dev.db`. Database files are ignored by Git. Back up the database file separately if you need to preserve local data.

The optional `.env` file is ignored. Do not commit a real `.env`, database, reset token, or provider credential.

## 5. First administrator bootstrap

After migrations, use a new PowerShell terminal in the project root. The script refuses to run if an administrator already exists and checks the email is unused. It requires a 14-character password and hashes it with Argon2id.

```powershell
$env:ADMIN_BOOTSTRAP_NAME = "ForgeLab Administrator"
$env:ADMIN_BOOTSTRAP_EMAIL = "admin@example.com"
$securePassword = Read-Host "First admin password" -AsSecureString
$pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
try {
  $env:ADMIN_BOOTSTRAP_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
  npm run bootstrap:admin
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
  Remove-Item Env:ADMIN_BOOTSTRAP_PASSWORD -ErrorAction SilentlyContinue
  Remove-Item Env:ADMIN_BOOTSTRAP_EMAIL -ErrorAction SilentlyContinue
  Remove-Item Env:ADMIN_BOOTSTRAP_NAME -ErrorAction SilentlyContinue
}
```

Keep the password in a secure password manager. There is no SQL backdoor or public admin-registration endpoint.

## 6. Authentication and roles

- Registration always creates `CLIENT`; submitted role fields are ignored.
- Sign-in errors are generic. Failed attempts are tracked in SQLite by hashed email/IP keys, with a 15-minute lock after five failures.
- Sessions use random bearer tokens; only SHA-256 token hashes are stored. Cookies are HTTP-only, SameSite=Lax, and Secure in production. Sessions last 14 days and are deleted when an account is deactivated.
- Admin routes independently verify the server-side session and `ADMIN` role. Engineers can see only assigned orders/projects; clients can see only their own. Message reads/sends check project membership.
- Prisma query methods are parameterized; request payloads are Zod-validated. React renders user content as text.
- Security headers include a per-request nonce-based CSP, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy`.

Password reset uses one-time hashed tokens and invalidates all active sessions after a successful reset. To deliver reset email, configure `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, and `NEXT_PUBLIC_APP_URL`. Without Resend credentials the endpoint deliberately returns the same generic response but does not send a link.

Email verification, CSRF token rotation, a production-grade distributed rate-limit service, and a live review of Vercel Blob/Turso configuration still need to be completed before a public launch.

## 7. Database schema summary

Models: `User`, `Vendor`, `EngineerProfile`, `ClientProfile`, `Product`, `Order`, `Project`, `Message`, `Notification`, `ProjectStatusHistory`, `PasswordResetToken`, `Session`, `AuditLog`, and `LoginRateLimit`.

The schema includes unique email/slug/order/token constraints, foreign keys with explicit deletion behavior, and indexes for role, status, ownership, session expiry, message threads, and notifications. Assignment updates the order, upserts a project, records status history/audit entries, and writes client/engineer notifications in one transaction.

## 8. Schema changes and migrations

For each schema change:

```powershell
# Edit prisma/schema.prisma first
npx prisma migrate dev --name describe_change
npx prisma migrate status
npx prisma generate
npm run db:seed
```

Commit the generated migration folder with the schema. `migrate dev` is for local development and creates/applies migration files. For a pre-created SQLite database in CI/staging, `npx prisma migrate deploy` applies checked-in migrations without creating a new one.

### Turso/libSQL deployment migrations

With Prisma 6, Prisma CLI migration commands require a local SQLite file. Keep `DATABASE_URL=file:./dev.db` for local schema authoring. Create the migration locally with `migrate dev`, then apply each generated `migration.sql` to Turso using the Turso CLI. Do not point `migrate dev` or `migrate deploy` at the `libsql://` URL; the Prisma 6 Turso guide describes applying generated SQL with `turso db shell`.

## 9. Turso setup (PowerShell)

Install the Windows Turso CLI using the official release installer, then open a fresh terminal and authenticate:

```powershell
powershell -ExecutionPolicy Bypass -Command "irm https://github.com/tursodatabase/turso/releases/latest/download/turso_cli-installer.ps1 | iex"
turso auth login
turso db create forgelab-production
turso db show forgelab-production
turso db tokens create forgelab-production
```

Copy the `libsql://...` URL from `turso db show`. Store the token in your deployment environment, not in source control. To apply migrations, replace the folder names below with the actual migration directories under `prisma/migrations` and apply them in timestamp order:

```powershell
Get-Content -Raw .\prisma\migrations\20261128125957_init\migration.sql | turso db shell forgelab-production
Get-Content -Raw .\prisma\migrations\20261128131535_login_rate_limit\migration.sql | turso db shell forgelab-production
Get-Content -Raw .\prisma\migrations\20261128174500_image_gallery_portfolio\migration.sql | turso db shell forgelab-production
```

Verify the available `turso db shell` options with `turso db shell --help` for your installed CLI version. Apply later migration files in order before deploying application code that depends on them.

Turso is SQLite-compatible libSQL, but it is remote and authenticated over HTTP. Local `prisma/dev.db` is an ordinary file. A Vercel serverless instance does not provide durable local-file persistence; production requests use the Turso adapter when `TURSO_DATABASE_URL` is configured.

## 10. Image storage

Local development saves validated, re-encoded WebP images under `public/uploads`. These files persist in the workspace and are excluded from Git. On Vercel, connect a Vercel Blob store to the project in **Storage → Create → Blob** before deploying. The SDK uses the connected store's Vercel credentials; do not add a public token to browser code. For local development against a Blob store, set `BLOB_READ_WRITE_TOKEN` in `.env` from the store settings. Uploads are public images (profile pictures, logos, project photos), not private documents. Vercel server uploads have a 4.5 MB request limit, so the app caps each image at 4 MB and re-encodes it as WebP.

See [Vercel Blob server uploads](https://vercel.com/docs/vercel-blob/server-upload) and [public storage](https://vercel.com/docs/vercel-blob/public-storage) for store setup and access details.

## 11. Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes for Prisma CLI/build | Local SQLite URL, normally `file:./dev.db` |
| `TURSO_DATABASE_URL` | Production | Turso URL; enables the libSQL Prisma adapter |
| `TURSO_AUTH_TOKEN` | Production | Turso database token |
| `NEXT_PUBLIC_APP_URL` | Reset email | Public app origin used in reset links |
| `RESEND_API_KEY` | Optional | Resend API key for reset email |
| `RESEND_FROM_EMAIL` | Optional | Verified Resend sender address |
| `BLOB_READ_WRITE_TOKEN` | Optional locally | Vercel Blob token for local uploads to a connected store; Vercel deployments can use the connected store's OIDC access |
| `ADMIN_BOOTSTRAP_NAME/EMAIL/PASSWORD` | Bootstrap only | Temporary process environment values for the one-time CLI |

`SESSION_SECRET` is not needed: sessions are random tokens stored as hashes. Do not add an unused secret to production.

## 12. Testing and checks

Start the app in one terminal:

```powershell
npm run dev
```

Run checks in a second terminal:

```powershell
npm run lint
npx tsc --noEmit
npm run test:integration
npm run build
```

The integration test uses the local SQLite database and a running server at `http://localhost:3000`; override it with `$env:TEST_BASE_URL` if needed. It covers client registration/role escalation, image upload and public delivery, profile picture removal, engineer portfolio upload, vendor and product image attachment, order ownership, engineer assignment, project-message IDOR checks, persistent login throttling, and account deactivation/session invalidation. It does not cover every scenario in the original master prompt.

## 13. Production build and Vercel

```powershell
npm run lint
npx tsc --noEmit
npm run test:integration
npm run build
npm i -g vercel
vercel login
vercel link
vercel deploy
```

After preview checks and configuring production variables in Vercel Project Settings, deploy with:

```powershell
vercel deploy --prod
```

Set `DATABASE_URL=file:./dev.db` for Prisma schema/client generation during build, and set `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, and `NEXT_PUBLIC_APP_URL` for the running production app. Add the Resend variables only after verifying the sender domain. Apply schema SQL to Turso before deploying code that depends on it. No production deployment or Turso account has been created from this workspace.

## 14. Backups and restore

- Local development: stop the app and copy `prisma/dev.db` plus any needed migration files to a protected backup location.
- Turso: use Turso's documented backup/export facilities for your plan and verify recovery before relying on them. Do not assume the Vercel function filesystem is a backup.
- Restore into a separate database first, inspect the data, and only then switch the configured database URL/token.

## 15. Troubleshooting

- **Prisma cannot find `DATABASE_URL`:** copy `.env.example` to `.env` and keep the local URL present.
- **Migration reports a missing DB file:** ensure `prisma/` exists and rerun `npx prisma migrate dev --name init`.
- **Seed says a product already exists:** this is expected; seeding uses stable slugs.
- **Turso requests fail:** check that the URL begins `libsql://`, token is current, and the matching database is reachable.
- **Reset email is not sent:** verify Resend key, verified sender, app origin, and provider logs. The API intentionally does not reveal whether an email exists.
- **Engineer cannot see an order:** confirm the order was assigned by an active admin and the engineer account remains active.
- **Integration test cannot connect:** start `npm run dev` in another terminal and check `TEST_BASE_URL`.

## 16. Remaining production work

Before describing this as production-ready, connect and test the Vercel Blob store and Turso database; full vendor self-service; role-change and broader user-management workflows; email verification and operational password-reset monitoring; pagination backed by server/API cursors; production-grade CSRF and rate-limit strategy for multi-instance deployment; expanded automated tests for all order/message/admin scenarios; and a real Vercel/Turso deployment validation.
