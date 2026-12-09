# SkillsUp PHP REST API Backend (Batch 4)

Core PHP 8+ REST API backed by MySQL via PDO (`PDO::ATTR_EMULATE_PREPARES => false`).

## Directory Structure

```text
backend/
  config/
    env.php          # .env reader (config/ lives outside api/ docroot)
    database.php     # Singleton MySQL PDO connector
    cors.php         # CORS allowlist & security response headers
  helpers/
    response.php     # Standard { success, message, data/errors } JSON helpers
    validation.php   # Server-side payload validation & sanitization
    rate_limit.php   # Per-IP fixed-window rate limiting
  middleware/
    auth.php         # HttpOnly cookie + SHA-256 auth_tokens verification
  models/
    UserModel.php
    CourseModel.php
    LeadModel.php
    ContactModel.php
    CertificateModel.php
  migrations/
    schema.sql       # Relational tables + sample catalogue seed rows
  api/               # Web document root (keeps config/, .env, migrations/ private)
    health.php
    courses.php
    leads.php
    contact.php
    verify.php
    auth/
      register.php
      login.php
      logout.php
      profile.php
  .env.example
  .htaccess
```

## Setup Instructions

1. Copy `.env.example` to `.env` inside `backend/` and configure `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`.
2. Ensure MySQL/MariaDB is running, then apply the schema:
   ```powershell
   Get-Content .\backend\migrations\schema.sql -Raw | C:\xampp\mysql\bin\mysql.exe -u root
   ```
3. Run the PHP built-in server targeting `backend/api` (keeping `config/` and `.env` outside the web root):
   ```powershell
   C:\xampp\php\php.exe -S 127.0.0.1:8000 -t .\backend\api
   ```
4. In `frontend/`, `vite.config.js` proxies `/api/*` directly to `http://127.0.0.1:8000/*`.

## Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health.php` | Verifies PHP API & MySQL connectivity (`SELECT 1`) |
| `GET` | `/api/courses.php` | Lists published catalogue courses (`?slug=`, `?level=`, `?field=`, `?q=`) |
| `POST` | `/api/leads.php` | Validates & persists programme/advisor enquiries (`leads`) |
| `POST` | `/api/contact.php` | Validates & persists contact form submissions (`contact_messages`) |
| `GET` | `/api/verify.php?id=SP-...` | Looks up issued certificates in `certificates` table |
| `POST` | `/api/auth/register.php` | Registers student (`password_hash`) + sets HttpOnly cookie |
| `POST` | `/api/auth/login.php` | Authenticates via `password_verify` + sets HttpOnly cookie |
| `POST` | `/api/auth/logout.php` | Revokes active token & clears session cookie |
| `GET`/`PUT`/`PATCH` | `/api/auth/profile.php` | Returns or updates authenticated user profile |
