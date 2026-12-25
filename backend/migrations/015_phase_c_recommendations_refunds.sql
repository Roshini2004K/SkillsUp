-- Migration 015: Phase C Institution Recommendations & Payment Refund Status
-- Additive migration: preserves all existing applications, reviews, payments, and enrollments.
-- Compatible with MySQL 8.0+ and MariaDB 10.4+.

USE `skillsup_db`;

-- ---------------------------------------------------------------------------
-- 1. Add Institution Admin recommendation fields to `applications`
-- ---------------------------------------------------------------------------
ALTER TABLE `applications`
  ADD COLUMN IF NOT EXISTS `institution_recommendation` ENUM(
    'none',
    'recommend_approve',
    'recommend_more_info',
    'recommend_reject'
  ) NOT NULL DEFAULT 'none' AFTER `review_note`,
  ADD COLUMN IF NOT EXISTS `institution_recommendation_note` TEXT NULL AFTER `institution_recommendation`,
  ADD COLUMN IF NOT EXISTS `institution_recommended_by` BIGINT UNSIGNED NULL AFTER `institution_recommendation_note`,
  ADD COLUMN IF NOT EXISTS `institution_recommended_at` DATETIME NULL AFTER `institution_recommended_by`;

-- ---------------------------------------------------------------------------
-- 2. Add 'refunded' status to `payments.status`
-- ---------------------------------------------------------------------------
ALTER TABLE `payments`
  MODIFY COLUMN `status` ENUM('succeeded', 'failed', 'pending', 'refunded') NOT NULL DEFAULT 'pending';
