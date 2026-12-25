-- Migration 009: Database-level single active payment protection per application
-- Additive, idempotent migration for MariaDB 10.4.32+ (InnoDB, utf8mb4_unicode_ci).
-- Enforces at most one 'pending' or 'succeeded' payment per application_id while
-- allowing multiple historical 'failed' payment attempts.
-- Preserves all existing payments without modifying or deleting any records.

USE `skillsup_db`;

SET @col_exists := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'payments'
    AND COLUMN_NAME = 'active_application_id'
);

SET @sql_add_col := IF(
  @col_exists = 0,
  "ALTER TABLE `payments` ADD COLUMN `active_application_id` BIGINT UNSIGNED GENERATED ALWAYS AS (CASE WHEN `status` IN ('pending', 'succeeded') THEN `application_id` ELSE NULL END) PERSISTENT AFTER `status`",
  'SELECT 1'
);

PREPARE stmt_add_col FROM @sql_add_col;
EXECUTE stmt_add_col;
DEALLOCATE PREPARE stmt_add_col;

SET @idx_exists := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'payments'
    AND INDEX_NAME = 'uq_payments_active_application'
);

SET @sql_add_idx := IF(
  @idx_exists = 0,
  'ALTER TABLE `payments` ADD UNIQUE KEY `uq_payments_active_application` (`active_application_id`)',
  'SELECT 1'
);

PREPARE stmt_add_idx FROM @sql_add_idx;
EXECUTE stmt_add_idx;
DEALLOCATE PREPARE stmt_add_idx;
