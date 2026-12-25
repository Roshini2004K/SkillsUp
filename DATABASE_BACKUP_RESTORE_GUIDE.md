# SkillsPath – Database Backup & Restore Guide

---

## 1. Verified Local Recovery Backups

| Backup Artifact | Type | Size / Contents | Status |
| --- | --- | --- | --- |
| `C:\xampp\mysql\data_backup_20261219_1034` | Full MariaDB data directory snapshot (Phase F.1) | 906 files / 161.61 MB | **Intact & Untouched** |
| `C:\xampp\mysql\backups\skillsup_db_staging_ready_20261219.sql` | Logical `mysqldump` (`--single-transaction --routines --triggers --events`) | 133,858 bytes | **Verified Restorable** |

Restore verification of `skillsup_db_staging_ready_20261219.sql` into an isolated `skillsup_restore_verify` database confirmed exact table counts:
- `courses`: 30
- `universities`: 5
- `university_programme_offerings`: 40
- `users`: 12
- `applications`: 3
- `payments`: 2
- `enrollments`: 2

---

## 2. Creating a Consistent Backup

### Linux (Staging / Production Cron)
Store backup credentials in `/etc/mysql/backup.cnf` (`chmod 600`) for a dedicated backup user (`SELECT, LOCK TABLES, SHOW VIEW, EVENT, TRIGGER`):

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

### Windows / XAMPP (Local)
```powershell
$timestamp = (Get-Date).ToUniversalTime().ToString("yyyyMMddTHHmmssZ")
$outFile = "C:\xampp\mysql\backups\skillsup_db_$timestamp.sql"
C:\xampp\mysql\bin\mysqldump.exe --user=root --single-transaction --routines --triggers --events skillsup_db --result-file="$outFile"
```

---

## 3. Restoration Procedure

1. **Verify archive integrity** (if gzipped):
   ```bash
   gzip -t /var/backups/skillspath/mysql/skillsup_db_YYYYMMDDTHHMMSSZ.sql.gz
   ```
2. **Test restore into a temporary verification database first** (recommended):
   ```sql
   CREATE DATABASE skillsup_restore_verify CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
   ```bash
   gunzip -c /var/backups/skillspath/mysql/skillsup_db_YYYYMMDDTHHMMSSZ.sql.gz | mysql -u root -p skillsup_restore_verify
   ```
3. **Restore to target database** (during maintenance window):
   ```bash
   gunzip -c /var/backups/skillspath/mysql/skillsup_db_YYYYMMDDTHHMMSSZ.sql.gz | mysql -u root -p skillsup_db
   ```
4. **Post-Restore Verification:**
   - Call `GET /api/health.php` and confirm `status: "ok"` and `catalogCount: 30`.
   - Confirm row counts on `universities`, `courses`, `university_programme_offerings`, `users`, `applications`, `payments`, and `enrollments`.
