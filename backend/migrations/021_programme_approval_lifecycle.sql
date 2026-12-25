-- Migration 021: Programme Approval Lifecycle & Review Remarks
-- Additive migration: preserves all existing published, draft, and archived programmes.
-- Compatible with MySQL 8.0+ and MariaDB 10.4+.

USE `skillsup_db`;

ALTER TABLE `courses`
  MODIFY COLUMN `status` ENUM(
    'draft',
    'submitted_for_review',
    'under_review',
    'approved',
    'published',
    'rejected',
    'resubmitted',
    'archived'
  ) NOT NULL DEFAULT 'draft',
  ADD COLUMN IF NOT EXISTS `review_remarks` TEXT NULL AFTER `status`,
  ADD COLUMN IF NOT EXISTS `reviewed_by_user_id` BIGINT UNSIGNED NULL AFTER `review_remarks`,
  ADD COLUMN IF NOT EXISTS `reviewed_at` DATETIME NULL AFTER `reviewed_by_user_id`,
  ADD COLUMN IF NOT EXISTS `submitted_at` DATETIME NULL AFTER `reviewed_at`;
