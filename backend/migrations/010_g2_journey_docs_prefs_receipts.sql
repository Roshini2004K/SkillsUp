-- Migration 010: Phase G2 – Secure Document Versioning & Storage Metadata,
-- Candidate Notification Preferences, and Immutable Receipt Adjustments History.
-- Additive, idempotent migration preserving all existing rows.

USE `skillsup_db`;

-- ---------------------------------------------------------------------------
-- 1. Secure Document Management Extensions on `application_documents`
-- ---------------------------------------------------------------------------
ALTER TABLE `application_documents`
  MODIFY COLUMN `verified_status` ENUM('pending', 'verified', 'accepted', 'rejected', 'reupload_requested') NOT NULL DEFAULT 'pending';

ALTER TABLE `application_documents`
  ADD COLUMN IF NOT EXISTS `doc_category` VARCHAR(60) NOT NULL DEFAULT 'academic' AFTER `doc_type`,
  ADD COLUMN IF NOT EXISTS `rejection_reason` VARCHAR(500) NULL AFTER `verified_status`,
  ADD COLUMN IF NOT EXISTS `reviewed_by_user_id` BIGINT UNSIGNED NULL AFTER `rejection_reason`,
  ADD COLUMN IF NOT EXISTS `reviewed_at` DATETIME NULL AFTER `reviewed_by_user_id`,
  ADD COLUMN IF NOT EXISTS `storage_key` VARCHAR(255) NULL AFTER `preview_text`,
  ADD COLUMN IF NOT EXISTS `mime_type` VARCHAR(120) NULL AFTER `storage_key`,
  ADD COLUMN IF NOT EXISTS `byte_size` BIGINT UNSIGNED NULL AFTER `mime_type`,
  ADD COLUMN IF NOT EXISTS `sha256_hash` CHAR(64) NULL AFTER `byte_size`,
  ADD COLUMN IF NOT EXISTS `version_no` INT UNSIGNED NOT NULL DEFAULT 1 AFTER `sha256_hash`,
  ADD COLUMN IF NOT EXISTS `is_current` TINYINT(1) NOT NULL DEFAULT 1 AFTER `version_no`,
  ADD COLUMN IF NOT EXISTS `replaces_document_id` BIGINT UNSIGNED NULL AFTER `is_current`,
  ADD COLUMN IF NOT EXISTS `uploaded_by_user_id` BIGINT UNSIGNED NULL AFTER `replaces_document_id`;

SET @idx_exists := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = 'skillsup_db' AND TABLE_NAME = 'application_documents' AND INDEX_NAME = 'idx_app_docs_app_current'
);
SET @sql_idx := IF(@idx_exists = 0,
  'ALTER TABLE `application_documents` ADD KEY `idx_app_docs_app_current` (`application_id`, `is_current`)',
  'SELECT 1');
PREPARE stmt_idx FROM @sql_idx;
EXECUTE stmt_idx;
DEALLOCATE PREPARE stmt_idx;

SET @fk_rev := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
  WHERE TABLE_SCHEMA = 'skillsup_db' AND TABLE_NAME = 'application_documents' AND CONSTRAINT_NAME = 'fk_app_docs_reviewed_by'
);
SET @sql_fk1 := IF(@fk_rev = 0,
  'ALTER TABLE `application_documents` ADD CONSTRAINT `fk_app_docs_reviewed_by` FOREIGN KEY (`reviewed_by_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE',
  'SELECT 1');
PREPARE stmt_fk1 FROM @sql_fk1;
EXECUTE stmt_fk1;
DEALLOCATE PREPARE stmt_fk1;

SET @fk_rep := (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
  WHERE TABLE_SCHEMA = 'skillsup_db' AND TABLE_NAME = 'application_documents' AND CONSTRAINT_NAME = 'fk_app_docs_replaces'
);
SET @sql_fk2 := IF(@fk_rep = 0,
  'ALTER TABLE `application_documents` ADD CONSTRAINT `fk_app_docs_replaces` FOREIGN KEY (`replaces_document_id`) REFERENCES `application_documents` (`id`) ON DELETE SET NULL ON UPDATE CASCADE',
  'SELECT 1');
PREPARE stmt_fk2 FROM @sql_fk2;
EXECUTE stmt_fk2;
DEALLOCATE PREPARE stmt_fk2;

-- ---------------------------------------------------------------------------
-- 2. Candidate Notification Preferences
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `notification_preferences` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `in_app_enabled` TINYINT(1) NOT NULL DEFAULT 1,
  `email_enabled` TINYINT(1) NOT NULL DEFAULT 0,
  `app_progress_in_app` TINYINT(1) NOT NULL DEFAULT 1,
  `app_progress_email` TINYINT(1) NOT NULL DEFAULT 0,
  `doc_requests_in_app` TINYINT(1) NOT NULL DEFAULT 1,
  `doc_requests_email` TINYINT(1) NOT NULL DEFAULT 0,
  `decisions_in_app` TINYINT(1) NOT NULL DEFAULT 1,
  `decisions_email` TINYINT(1) NOT NULL DEFAULT 0,
  `payments_in_app` TINYINT(1) NOT NULL DEFAULT 1,
  `payments_email` TINYINT(1) NOT NULL DEFAULT 1,
  `enrolments_in_app` TINYINT(1) NOT NULL DEFAULT 1,
  `enrolments_email` TINYINT(1) NOT NULL DEFAULT 0,
  `announcements_in_app` TINYINT(1) NOT NULL DEFAULT 1,
  `announcements_email` TINYINT(1) NOT NULL DEFAULT 0,
  `security_alerts_in_app` TINYINT(1) NOT NULL DEFAULT 1,
  `security_alerts_email` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_notif_prefs_user` (`user_id`),
  CONSTRAINT `fk_notif_prefs_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- 3. Immutable Receipt Adjustments Audit History
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `receipt_adjustments` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` VARCHAR(40) NOT NULL,
  `receipt_id` BIGINT UNSIGNED NOT NULL,
  `payment_id` BIGINT UNSIGNED NOT NULL,
  `previous_status` VARCHAR(30) NOT NULL,
  `new_status` ENUM('adjusted', 'voided') NOT NULL,
  `adjustment_type` VARCHAR(60) NOT NULL DEFAULT 'administrative_adjustment',
  `reason` VARCHAR(500) NOT NULL,
  `idempotency_key` VARCHAR(80) NULL,
  `actor_user_id` BIGINT UNSIGNED NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_receipt_adj_public_id` (`public_id`),
  UNIQUE KEY `uq_receipt_adj_idemp` (`receipt_id`, `idempotency_key`),
  KEY `idx_receipt_adj_receipt` (`receipt_id`, `created_at`),
  KEY `fk_receipt_adj_payment` (`payment_id`),
  KEY `fk_receipt_adj_actor` (`actor_user_id`),
  CONSTRAINT `fk_receipt_adj_receipt` FOREIGN KEY (`receipt_id`) REFERENCES `payment_receipts` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_receipt_adj_payment` FOREIGN KEY (`payment_id`) REFERENCES `payments` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_receipt_adj_actor` FOREIGN KEY (`actor_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
