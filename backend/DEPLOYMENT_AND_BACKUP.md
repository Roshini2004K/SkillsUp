# SkillsPath Production & Staging Deployment, Security & Backup Guide

> **Scope:** Controlled staging/demo deployment preparation. Live real-money payment gateways are **not** enabled in this phase.

---

## 1. Environment Configuration Templates

- Backend template: [`backend/.env.production.example`](.env.production.example)
- Frontend template: [`frontend/.env.production.example`](../frontend/.env.production.example)
- Never overwrite local development `backend/.env` or commit real `.env` files to Git.

---

## 2. HTTPS, Cookies & Transport Hardening

1. **TLS Termination:** Serve both the frontend SPA and PHP backend over HTTPS (TLS 1.2/1.3) behind Nginx, Caddy, or a managed load balancer. Redirect all HTTP (`:80`) traffic to HTTPS (`:443`).
2. **HSTS:** Enable `Strict-Transport-Security: max-age=31536000; includeSubDomains` at the reverse proxy once HTTPS is verified.
3. **Secure Cookies:** Set `SESSION_COOKIE_SECURE=true` and `APP_ENV=production` in `backend/.env`. Session cookies are issued with `HttpOnly`, `Secure`, and `SameSite` flags; CSRF tokens are validated on state-changing requests.
4. **CORS:** Restrict `CORS_ALLOWED_ORIGINS` strictly to the exact deployed frontend HTTPS origin(s).

---

## 3. Least-Privilege Database Credentials

Never run the application as MySQL `root`. Create a dedicated application user scoped only to `skillsup_db` with DML permissions:

```sql
CREATE USER 'skillspath_app'@'127.0.0.1' IDENTIFIED BY 'REPLACE_WITH_STRONG_PASSWORD';
GRANT SELECT, INSERT, UPDATE, DELETE ON skillsup_db.* TO 'skillspath_app'@'127.0.0.1';
FLUSH PRIVILEGES;
```

Use a separate admin/migration account only when applying schema migrations in `backend/migrations/`.

---

## 4. Secrets & Encryption Keys

- **`APP_ENCRYPTION_KEY`:** Generate a fresh 256-bit key per environment (`php -r "echo base64_encode(random_bytes(32)) . PHP_EOL;"`). Used to encrypt staff TOTP 2FA secrets at rest.
- **`SMTP_PASSWORD` / `SMS_*`:** Store in environment variables or a secret manager; rotate immediately if exposed.
- **Document Storage (`backend/storage/documents/`):** Ensure the web server denies direct HTTP access to `backend/storage/` and `backend/scripts/` (enforced via `.htaccess` for Apache; add equivalent `location ~ ^/(storage|scripts|config|migrations)/ { deny all; }` rules in Nginx).

---

## 5. Automated MySQL Backup & Recovery

### 5.1 Daily Automated Backup (Linux / cron)

Create `/usr/local/bin/backup-skillspath-db.sh` (mode `0700`, owned by backup user):

```bash
#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="/var/backups/skillspath/mysql"
RETENTION_DAYS=14
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_FILE="${BACKUP_DIR}/skillsup_db_${TIMESTAMP}.sql.gz"

mkdir -p "${BACKUP_DIR}"

mysqldump \
  --defaults-extra-file=/etc/mysql/backup.cnf \
  --single-transaction \
  --routines \
  --triggers \
  --events \
  --quick \
  skillsup_db | gzip -9 > "${OUT_FILE}"

chmod 600 "${OUT_FILE}"
find "${BACKUP_DIR}" -type f -name "skillsup_db_*.sql.gz" -mtime +"${RETENTION_DAYS}" -delete
```

Store backup credentials in `/etc/mysql/backup.cnf` (mode `0600`) with a read-only/backup user (`SELECT, LOCK TABLES, SHOW VIEW, EVENT, TRIGGER`). Schedule daily at 02:30 UTC via cron:

```cron
30 2 * * * /usr/local/bin/backup-skillspath-db.sh >> /var/log/skillspath-backup.log 2>&1
```

### 5.2 Windows / XAMPP Scheduled Backup (PowerShell)

```powershell
$timestamp = (Get-Date).ToUniversalTime().ToString("yyyyMMddTHHmmssZ")
$backupDir = "C:\backups\skillspath"
New-Item -ItemType Directory -Force -Path $backupDir | Out-Null
$outFile = Join-Path $backupDir "skillsup_db_$timestamp.sql"

C:\xampp\mysql\bin\mysqldump.exe `
  --user=skillspath_backup `
  --password="REPLACE_WITH_BACKUP_PASSWORD" `
  --single-transaction --routines --triggers `
  skillsup_db --result-file="$outFile"

Compress-Archive -Path $outFile -DestinationPath "$outFile.zip" -Force
Remove-Item $outFile
```

### 5.3 Recovery Procedure

1. **Verify backup integrity** before restoring:
   ```bash
   gzip -t /var/backups/skillspath/mysql/skillsup_db_YYYYMMDDTHHMMSSZ.sql.gz
   ```
2. **Restore into staging or target database:**
   ```bash
   gunzip -c /var/backups/skillspath/mysql/skillsup_db_YYYYMMDDTHHMMSSZ.sql.gz | mysql -u root -p skillsup_db
   ```
3. **Post-restore verification:**
   - Check `/api/health.php` returns HTTP 200.
   - Verify `universities` (including paused Harlow Institute of Technology ID 5), `courses`, `university_programme_offerings`, `users`, `applications`, and `payments` row counts match expectations.
   - Test login, `/courses`, and portal smoke checks before re-opening traffic.
