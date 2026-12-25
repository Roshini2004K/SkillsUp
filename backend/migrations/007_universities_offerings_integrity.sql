-- Migration 007: Universities, University Programme Offerings, and Relational Integrity
-- Additive migration: reconciles existing courses, course_pricing, applications, and enrollments
-- without deleting or overwriting existing records.
-- Compatible with MySQL 8.0+ and MariaDB 10.4+.

USE `skillsup_db`;

-- ---------------------------------------------------------------------------
-- 1. Partner Universities Master Table
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `universities` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` VARCHAR(40) NOT NULL,
  `slug` VARCHAR(140) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `official_email` VARCHAR(191) NOT NULL DEFAULT '',
  `official_phone` VARCHAR(40) NOT NULL DEFAULT '',
  `website_url` VARCHAR(255) NOT NULL DEFAULT '',
  `address` VARCHAR(255) NOT NULL DEFAULT '',
  `country` VARCHAR(80) NOT NULL DEFAULT 'India',
  `partnership_status` ENUM('active', 'provisional', 'paused', 'archived') NOT NULL DEFAULT 'active',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_universities_public_id` (`public_id`),
  UNIQUE KEY `uq_universities_slug` (`slug`),
  UNIQUE KEY `uq_universities_name` (`name`),
  KEY `idx_universities_active_status` (`is_active`, `partnership_status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Reconcile existing distinct university strings from `courses` into `universities`
INSERT IGNORE INTO `universities` (
  `public_id`, `slug`, `name`, `official_email`, `official_phone`, `website_url`,
  `address`, `country`, `partnership_status`, `is_active`
)
SELECT
  CONCAT('univ-', SUBSTRING(SHA2(LOWER(TRIM(c.university)), 256), 1, 12)) AS public_id,
  TRIM(BOTH '-' FROM REPLACE(REPLACE(REPLACE(LOWER(TRIM(c.university)), '&', 'and'), ' ', '-'), '--', '-')) AS slug,
  TRIM(c.university) AS name,
  CONCAT('admissions@', REPLACE(LOWER(TRIM(c.university)), ' ', ''), '.edu') AS official_email,
  '' AS official_phone,
  '' AS website_url,
  'Partner Campus' AS address,
  'United Kingdom / Global' AS country,
  'active' AS partnership_status,
  1 AS is_active
FROM `courses` c
WHERE TRIM(c.university) <> ''
GROUP BY TRIM(c.university);

-- ---------------------------------------------------------------------------
-- 2. Link Courses -> Universities (preserving existing `university` column for compatibility)
-- ---------------------------------------------------------------------------
ALTER TABLE `courses`
  ADD COLUMN IF NOT EXISTS `university_id` BIGINT UNSIGNED NULL AFTER `programme_id`,
  ADD KEY IF NOT EXISTS `idx_courses_university` (`university_id`),
  ADD CONSTRAINT `fk_courses_university`
    FOREIGN KEY (`university_id`) REFERENCES `universities` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE;

UPDATE `courses` c
INNER JOIN `universities` u ON LOWER(TRIM(u.name)) = LOWER(TRIM(c.university))
SET c.university_id = u.id
WHERE c.university_id IS NULL;

-- ---------------------------------------------------------------------------
-- 3. University Programme Offerings (University -> Course/Programme -> Intake & Fee)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `university_programme_offerings` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` VARCHAR(40) NOT NULL,
  `offering_code` VARCHAR(60) NOT NULL,
  `university_id` BIGINT UNSIGNED NOT NULL,
  `programme_id` BIGINT UNSIGNED NOT NULL,
  `course_id` BIGINT UNSIGNED NOT NULL,
  `intake_label` VARCHAR(80) NOT NULL,
  `study_mode` ENUM('Online', 'Hybrid', 'Online & Hybrid') NOT NULL DEFAULT 'Online',
  `currency` ENUM('INR', 'USD', 'GBP', 'EUR', 'AED') NOT NULL DEFAULT 'INR',
  `fee_amount` DECIMAL(12, 2) NOT NULL,
  `application_start_date` DATE NULL,
  `application_deadline` DATE NULL,
  `intake_start_date` DATE NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_offerings_public_id` (`public_id`),
  UNIQUE KEY `uq_offerings_code` (`offering_code`),
  UNIQUE KEY `uq_offering_univ_course_intake` (`university_id`, `course_id`, `intake_label`),
  KEY `idx_offerings_university_active` (`university_id`, `is_active`),
  KEY `idx_offerings_course_active` (`course_id`, `is_active`),
  CONSTRAINT `fk_offerings_university`
    FOREIGN KEY (`university_id`) REFERENCES `universities` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_offerings_programme`
    FOREIGN KEY (`programme_id`) REFERENCES `programmes` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_offerings_course`
    FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Reconcile existing courses + authoritative INR pricing into initial offerings
INSERT IGNORE INTO `university_programme_offerings` (
  `public_id`, `offering_code`, `university_id`, `programme_id`, `course_id`,
  `intake_label`, `study_mode`, `currency`, `fee_amount`,
  `application_start_date`, `application_deadline`, `intake_start_date`, `is_active`
)
SELECT
  CONCAT('off-', SUBSTRING(SHA2(CONCAT(c.id, ':Autumn 2026'), 256), 1, 12)) AS public_id,
  CONCAT('OFF-2026-', LPAD(c.id, 3, '0')) AS offering_code,
  c.university_id,
  c.programme_id,
  c.id,
  'Autumn 2026' AS intake_label,
  IF(c.hybrid_available = 1, 'Online & Hybrid', 'Online') AS study_mode,
  'INR' AS currency,
  COALESCE(cp.base_fee - cp.discount + cp.additional_charges, c.fee_inr) AS fee_amount,
  '2026-06-01' AS application_start_date,
  '2026-10-15' AS application_deadline,
  '2026-11-01' AS intake_start_date,
  IF(c.status = 'published', 1, 0) AS is_active
FROM `courses` c
LEFT JOIN `course_pricing` cp ON cp.course_id = c.id AND cp.currency = 'INR' AND cp.is_active = 1
WHERE c.university_id IS NOT NULL;

-- ---------------------------------------------------------------------------
-- 4. Applications: Add 'withdrawn' Status & Offering Relationship
-- ---------------------------------------------------------------------------
ALTER TABLE `applications`
  MODIFY COLUMN `status` ENUM(
    'draft',
    'submitted',
    'under_review',
    'more_info_required',
    'approved',
    'payment_pending',
    'rejected',
    'withdrawn',
    'enrolled'
  ) NOT NULL DEFAULT 'draft',
  ADD COLUMN IF NOT EXISTS `offering_id` BIGINT UNSIGNED NULL AFTER `course_id`,
  ADD COLUMN IF NOT EXISTS `intake_label` VARCHAR(80) NULL AFTER `offering_id`,
  ADD KEY IF NOT EXISTS `idx_applications_offering` (`offering_id`),
  ADD CONSTRAINT `fk_applications_offering`
    FOREIGN KEY (`offering_id`) REFERENCES `university_programme_offerings` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE;

-- Backfill existing applications with matching course offering
UPDATE `applications` a
INNER JOIN `university_programme_offerings` o ON o.course_id = a.course_id AND o.is_active = 1
SET a.offering_id = o.id,
    a.intake_label = COALESCE(NULLIF(a.intake_label, ''), o.intake_label)
WHERE a.offering_id IS NULL;

-- ---------------------------------------------------------------------------
-- 5. Enrollments: Link to University Programme Offering
-- ---------------------------------------------------------------------------
ALTER TABLE `enrollments`
  ADD COLUMN IF NOT EXISTS `offering_id` BIGINT UNSIGNED NULL AFTER `course_id`,
  ADD KEY IF NOT EXISTS `idx_enrollments_offering` (`offering_id`),
  ADD CONSTRAINT `fk_enrollments_offering`
    FOREIGN KEY (`offering_id`) REFERENCES `university_programme_offerings` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE;

UPDATE `enrollments` e
INNER JOIN `applications` a ON a.id = e.application_id
SET e.offering_id = a.offering_id
WHERE e.offering_id IS NULL AND a.offering_id IS NOT NULL;
