-- Phase 2 Security & Authoritative Pricing Migration
-- Additive migration: preserves all existing users, courses, applications, payments, and enrollments.

USE `skillsup_db`;

-- ---------------------------------------------------------------------------
-- 1. Authoritative Regional Course Pricing Schedule (Database-enforced)
-- Matches existing courses.fee_inr (for INR) and fixed regional fee schedule.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `course_pricing` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `course_id` BIGINT UNSIGNED NOT NULL,
  `currency` ENUM('INR', 'USD', 'GBP', 'EUR', 'AED') NOT NULL,
  `base_fee` DECIMAL(12, 2) NOT NULL,
  `discount` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `additional_charges` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_course_pricing_course_currency` (`course_id`, `currency`),
  CONSTRAINT `fk_course_pricing_course`
    FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `course_pricing` (`course_id`, `currency`, `base_fee`, `discount`, `additional_charges`, `is_active`)
SELECT c.id, p.currency, p.base_fee, p.discount, 0.00, 1
FROM `courses` c
JOIN (
  SELECT 'executive-mba-business-administration' AS slug, 'INR' AS currency, 180000.00 AS base_fee, 15000.00 AS discount UNION ALL
  SELECT 'executive-mba-business-administration', 'USD', 4800.00, 400.00 UNION ALL
  SELECT 'executive-mba-business-administration', 'GBP', 3850.00, 300.00 UNION ALL
  SELECT 'executive-mba-business-administration', 'EUR', 4400.00, 350.00 UNION ALL
  SELECT 'executive-mba-business-administration', 'AED', 17500.00, 1500.00 UNION ALL

  SELECT 'mba-digital-finance-fintech', 'INR', 195000.00, 15000.00 UNION ALL
  SELECT 'mba-digital-finance-fintech', 'USD', 5100.00, 350.00 UNION ALL
  SELECT 'mba-digital-finance-fintech', 'GBP', 4100.00, 300.00 UNION ALL
  SELECT 'mba-digital-finance-fintech', 'EUR', 4700.00, 350.00 UNION ALL
  SELECT 'mba-digital-finance-fintech', 'AED', 18800.00, 1200.00 UNION ALL

  SELECT 'pg-diploma-data-analytics', 'INR', 115000.00, 10000.00 UNION ALL
  SELECT 'pg-diploma-data-analytics', 'USD', 2950.00, 250.00 UNION ALL
  SELECT 'pg-diploma-data-analytics', 'GBP', 2350.00, 200.00 UNION ALL
  SELECT 'pg-diploma-data-analytics', 'EUR', 2700.00, 200.00 UNION ALL
  SELECT 'pg-diploma-data-analytics', 'AED', 10800.00, 800.00 UNION ALL

  SELECT 'mba-business-analytics-ai', 'INR', 210000.00, 20000.00 UNION ALL
  SELECT 'mba-business-analytics-ai', 'USD', 5400.00, 450.00 UNION ALL
  SELECT 'mba-business-analytics-ai', 'GBP', 4300.00, 350.00 UNION ALL
  SELECT 'mba-business-analytics-ai', 'EUR', 4950.00, 400.00 UNION ALL
  SELECT 'mba-business-analytics-ai', 'AED', 19800.00, 1500.00 UNION ALL

  SELECT 'mba-marketing-brand-strategy', 'INR', 165000.00, 10000.00 UNION ALL
  SELECT 'mba-marketing-brand-strategy', 'USD', 4300.00, 300.00 UNION ALL
  SELECT 'mba-marketing-brand-strategy', 'GBP', 3450.00, 250.00 UNION ALL
  SELECT 'mba-marketing-brand-strategy', 'EUR', 3950.00, 300.00 UNION ALL
  SELECT 'mba-marketing-brand-strategy', 'AED', 15800.00, 1000.00 UNION ALL

  SELECT 'mba-human-resource-management', 'INR', 145000.00, 10000.00 UNION ALL
  SELECT 'mba-human-resource-management', 'USD', 3900.00, 300.00 UNION ALL
  SELECT 'mba-human-resource-management', 'GBP', 3100.00, 200.00 UNION ALL
  SELECT 'mba-human-resource-management', 'EUR', 3600.00, 250.00 UNION ALL
  SELECT 'mba-human-resource-management', 'AED', 14200.00, 900.00 UNION ALL

  SELECT 'pg-diploma-financial-management', 'INR', 95000.00, 5000.00 UNION ALL
  SELECT 'pg-diploma-financial-management', 'USD', 2450.00, 200.00 UNION ALL
  SELECT 'pg-diploma-financial-management', 'GBP', 1950.00, 150.00 UNION ALL
  SELECT 'pg-diploma-financial-management', 'EUR', 2250.00, 150.00 UNION ALL
  SELECT 'pg-diploma-financial-management', 'AED', 8900.00, 600.00 UNION ALL

  SELECT 'pg-diploma-digital-marketing', 'INR', 75000.00, 5000.00 UNION ALL
  SELECT 'pg-diploma-digital-marketing', 'USD', 1950.00, 150.00 UNION ALL
  SELECT 'pg-diploma-digital-marketing', 'GBP', 1550.00, 100.00 UNION ALL
  SELECT 'pg-diploma-digital-marketing', 'EUR', 1800.00, 150.00 UNION ALL
  SELECT 'pg-diploma-digital-marketing', 'AED', 7200.00, 500.00 UNION ALL

  SELECT 'mba-information-technology-management', 'INR', 185000.00, 15000.00 UNION ALL
  SELECT 'mba-information-technology-management', 'USD', 4900.00, 350.00 UNION ALL
  SELECT 'mba-information-technology-management', 'GBP', 3900.00, 300.00 UNION ALL
  SELECT 'mba-information-technology-management', 'EUR', 4500.00, 350.00 UNION ALL
  SELECT 'mba-information-technology-management', 'AED', 18000.00, 1200.00 UNION ALL

  SELECT 'pg-diploma-cloud-devops', 'INR', 125000.00, 10000.00 UNION ALL
  SELECT 'pg-diploma-cloud-devops', 'USD', 3200.00, 250.00 UNION ALL
  SELECT 'pg-diploma-cloud-devops', 'GBP', 2550.00, 200.00 UNION ALL
  SELECT 'pg-diploma-cloud-devops', 'EUR', 2950.00, 200.00 UNION ALL
  SELECT 'pg-diploma-cloud-devops', 'AED', 11700.00, 900.00
) p ON p.slug = c.slug
ON DUPLICATE KEY UPDATE
  `base_fee` = VALUES(`base_fee`),
  `discount` = VALUES(`discount`),
  `additional_charges` = VALUES(`additional_charges`),
  `is_active` = VALUES(`is_active`);

-- ---------------------------------------------------------------------------
-- 2. Reviewer Attribution on Application Reviews
-- ---------------------------------------------------------------------------
ALTER TABLE `application_reviews`
  ADD COLUMN IF NOT EXISTS `reviewer_user_id` BIGINT UNSIGNED NULL AFTER `actor`,
  ADD KEY IF NOT EXISTS `idx_app_reviews_reviewer` (`reviewer_user_id`),
  ADD CONSTRAINT `fk_app_reviews_reviewer`
    FOREIGN KEY (`reviewer_user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- 3. Payment Verification Audit Trail & Pending-First Lifecycle
-- ---------------------------------------------------------------------------
ALTER TABLE `payments`
  MODIFY COLUMN `status` ENUM('succeeded', 'failed', 'pending') NOT NULL DEFAULT 'pending',
  MODIFY COLUMN `paid_at` DATETIME NULL,
  ADD COLUMN IF NOT EXISTS `verified_by_user_id` BIGINT UNSIGNED NULL AFTER `paid_at`,
  ADD COLUMN IF NOT EXISTS `verified_at` DATETIME NULL AFTER `verified_by_user_id`,
  ADD COLUMN IF NOT EXISTS `verification_note` VARCHAR(255) NULL AFTER `verified_at`,
  ADD KEY IF NOT EXISTS `idx_payments_verified_by` (`verified_by_user_id`),
  ADD CONSTRAINT `fk_payments_verified_by`
    FOREIGN KEY (`verified_by_user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- 4. Prevent Duplicate Enrollments Per Application
-- ---------------------------------------------------------------------------
ALTER TABLE `enrollments`
  ADD UNIQUE KEY IF NOT EXISTS `uq_enrollments_application` (`application_id`);
