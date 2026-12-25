-- Migration 006: Super Admin Distinction, TOTP 2FA, Account Lockout, CSRF, and Audit Logging
-- Additive migration: preserves all existing users, tokens, applications, payments, and enrollments.
-- Compatible with MySQL 8.0+ and MariaDB 10.4+.

USE `skillsup_db`;

-- ---------------------------------------------------------------------------
-- 1. Users Security Columns (Super Admin flag, TOTP 2FA, Account Lockout)
-- ---------------------------------------------------------------------------
ALTER TABLE `users`
  ADD COLUMN IF NOT EXISTS `is_super_admin` TINYINT(1) NOT NULL DEFAULT 0 AFTER `role`,
  ADD COLUMN IF NOT EXISTS `totp_secret_enc` TEXT NULL AFTER `password_hash`,
  ADD COLUMN IF NOT EXISTS `totp_enabled` TINYINT(1) NOT NULL DEFAULT 0 AFTER `totp_secret_enc`,
  ADD COLUMN IF NOT EXISTS `totp_verified_at` DATETIME NULL AFTER `totp_enabled`,
  ADD COLUMN IF NOT EXISTS `failed_login_attempts` INT UNSIGNED NOT NULL DEFAULT 0 AFTER `last_login_at`,
  ADD COLUMN IF NOT EXISTS `locked_until` DATETIME NULL AFTER `failed_login_attempts`,
  ADD COLUMN IF NOT EXISTS `last_failed_login_at` DATETIME NULL AFTER `locked_until`,
  ADD KEY IF NOT EXISTS `idx_users_super_admin` (`is_super_admin`, `role`);

-- ---------------------------------------------------------------------------
-- 2. Auth Tokens Security Columns (CSRF binding, MFA verification, idle activity)
-- ---------------------------------------------------------------------------
ALTER TABLE `auth_tokens`
  ADD COLUMN IF NOT EXISTS `csrf_token_hash` CHAR(64) NULL AFTER `token_hash`,
  ADD COLUMN IF NOT EXISTS `mfa_verified` TINYINT(1) NOT NULL DEFAULT 0 AFTER `csrf_token_hash`,
  ADD COLUMN IF NOT EXISTS `last_activity_at` DATETIME NULL AFTER `expires_at`;

-- ---------------------------------------------------------------------------
-- 3. Short-Lived Admin 2FA Challenges (Pending Password -> TOTP Step)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `admin_2fa_challenges` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `challenge_hash` CHAR(64) NOT NULL,
  `purpose` ENUM('verify', 'enroll') NOT NULL DEFAULT 'verify',
  `pending_secret_enc` TEXT NULL,
  `ip_address` VARCHAR(45) NULL,
  `user_agent` VARCHAR(255) NULL,
  `attempts` TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `expires_at` DATETIME NOT NULL,
  `consumed_at` DATETIME NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admin_2fa_challenge_hash` (`challenge_hash`),
  KEY `idx_admin_2fa_user_expires` (`user_id`, `expires_at`),
  CONSTRAINT `fk_admin_2fa_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- 4. Hashed One-Time Admin Recovery Codes
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `admin_recovery_codes` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `code_hash` CHAR(64) NOT NULL,
  `used_at` DATETIME NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_admin_recovery_user_used` (`user_id`, `used_at`),
  CONSTRAINT `fk_admin_recovery_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- 5. Security & Administrative Audit Logs
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `actor_user_id` BIGINT UNSIGNED NULL,
  `actor_email` VARCHAR(191) NULL,
  `actor_role` VARCHAR(32) NULL,
  `event_type` VARCHAR(80) NOT NULL,
  `target_type` VARCHAR(60) NULL,
  `target_id` VARCHAR(80) NULL,
  `status` ENUM('success', 'failure', 'warning') NOT NULL DEFAULT 'success',
  `ip_address` VARCHAR(45) NULL,
  `user_agent` VARCHAR(255) NULL,
  `details_json` LONGTEXT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_audit_event_created` (`event_type`, `created_at`),
  KEY `idx_audit_actor_created` (`actor_user_id`, `created_at`),
  KEY `idx_audit_created` (`created_at`),
  CONSTRAINT `fk_audit_actor_user`
    FOREIGN KEY (`actor_user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
