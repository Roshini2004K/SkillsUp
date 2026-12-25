# SkillsPath – Staging Deployment Guide

> **Scope:** Controlled staging/demo deployment for the React + Vite frontend and PHP + MySQL/MariaDB REST API. Live real-money payments remain disabled.

---

## 1. Prerequisites & Missing Owner Dependencies

Before deploying to a remote staging server, the project owner must provide:
- Staging server / hosting target (VPS, cloud VM, or managed Apache/Nginx + PHP 8.2+ + MySQL 8.0+/MariaDB 10.4+ host)
- Staging frontend HTTPS domain (e.g., `https://staging.skillspath.example.com`)
- Staging API HTTPS origin (e.g., `https://staging-api.skillspath.example.com` or `/api` reverse-proxied on the same origin)
- Staging MySQL database & least-privilege credentials (`DB_USER`, `DB_PASS`)
- Staging SMTP sandbox credentials and Google OAuth 2.0 Web Client ID (if OAuth is tested on staging)

---

## 2. Frontend Production Build (`frontend/`)

1. Copy [`frontend/.env.staging.example`](frontend/.env.staging.example) to `frontend/.env.production`:
   ```env
   VITE_API_BASE_URL=https://staging-api.skillspath.example.com
   VITE_GOOGLE_CLIENT_ID=<STAGING_GOOGLE_CLIENT_ID>
   ```
   *(If API is reverse-proxied at `/api` on the same HTTPS origin, set `VITE_API_BASE_URL=/api`.)*
2. Install dependencies and build:
   ```bash
   cd frontend
   npm ci
   npm run build
   ```
3. Deploy the generated `frontend/dist/` directory to the web root (e.g., `/var/www/skillspath-frontend/dist`), configured with SPA fallback to `/index.html`.

---

## 3. Backend PHP Package (`backend/`)

1. Upload `backend/` (excluding local `.env`, `.git`, and test artifacts) to `/var/www/skillspath-backend/`.
2. Copy [`backend/.env.staging.example`](backend/.env.staging.example) to `/var/www/skillspath-backend/.env` (`chmod 600`), and populate:
   - `APP_ENV=staging`
   - `APP_URL=https://staging.skillspath.example.com`
   - `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`
   - `CORS_ALLOWED_ORIGINS=https://staging.skillspath.example.com`
   - `SESSION_COOKIE_SECURE=true`
   - `APP_ENCRYPTION_KEY` (32+ random bytes, base64-encoded: `php -r "echo base64_encode(random_bytes(32)) . PHP_EOL;"`)
3. **Directory Permissions:**
   - Application code: `0755` directories, `0644` files (read-only to web server user).
   - `backend/storage/documents/`: `0750` owned by web server user (`www-data`), writable for encrypted/protected document uploads.
   - `backend/.env` and `backend/config/.totp_key` (if used): `0600` owned by web server user.

---

## 4. Database Setup & Migrations

1. Create staging database and least-privilege user:
   ```sql
   CREATE DATABASE skillsup_staging_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER 'skillspath_staging'@'127.0.0.1' IDENTIFIED BY '<STRONG_STAGING_PASSWORD>';
   GRANT SELECT, INSERT, UPDATE, DELETE ON skillsup_staging_db.* TO 'skillspath_staging'@'127.0.0.1';
   FLUSH PRIVILEGES;
   ```
2. Apply schema and ordered migrations `backend/migrations/schema.sql` and `002` through `015` (or restore from verified staging-safe dump).
3. Verify `courses` has 30 published records, `universities` has 5 records, and `university_programme_offerings` has 40 records.

---

## 5. Web Server Routing & Security Rules

### Nginx Example (Recommended)
```nginx
server {
    listen 443 ssl http2;
    server_name staging.skillspath.example.com;

    root /var/www/skillspath-frontend/dist;
    index index.html;

    # SPA routing
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Proxy /api/* -> PHP backend/api/*
    location ^~ /api/ {
        alias /var/www/skillspath-backend/api/;
        location ~ \.php$ {
            include fastcgi_params;
            fastcgi_param SCRIPT_FILENAME $request_filename;
            fastcgi_pass unix:/run/php/php8.2-fpm.sock;
        }
    }
}
```
If hosting `backend/` directly on a separate API vhost, set document root to `/var/www/skillspath-backend/api` (or block `config/`, `helpers/`, `middleware/`, `models/`, `migrations/`, `scripts/`, `storage/`, and `.env*` with `deny all;`—Apache already enforces this via `backend/.htaccess` and `backend/storage/documents/.htaccess`).

---

## 6. Health Check & Post-Deploy Smoke Verification

1. Verify `GET https://<staging-api>/health.php` returns HTTP `200` with `"status": "ok"`, `"database": "connected"`, and `"catalogCount": 30`.
2. Verify `GET https://<staging-api>/courses.php` returns 30 courses and `GET https://<staging-api>/offerings.php` returns 36 active offerings.
3. Verify direct HTTP requests to `/storage/documents/`, `/config/database.php`, and `/.env` return `403` or `404`.
4. Confirm HTTPS redirect (`80 -> 443`), `Secure` + `HttpOnly` + `SameSite=Lax` cookies, and zero console/network 500 errors.

---

## 7. Rollback Procedure

1. Keep the previous `frontend/dist` release directory (`dist.prev`) and `backend/` release (`backend.prev`).
2. Restore previous release symlink/directories and reload PHP-FPM/Nginx.
3. If database changes were applied, restore the pre-deployment `mysqldump` snapshot per [`DATABASE_BACKUP_RESTORE_GUIDE.md`](DATABASE_BACKUP_RESTORE_GUIDE.md).
