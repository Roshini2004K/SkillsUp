-- Migration 014: Phase 1 Admissions Enquiry Fields & Complete 30-Programme Sample Offerings
-- Additive migration: preserves all existing leads, courses, universities, and offerings.
-- Compatible with MySQL 8.0+ and MariaDB 10.4+.

USE `skillsup_db`;

-- ---------------------------------------------------------------------------
-- 1. Extend `leads` for Quick Admission Enquiry (qualification + message)
-- ---------------------------------------------------------------------------
ALTER TABLE `leads`
  ADD COLUMN IF NOT EXISTS `qualification` VARCHAR(160) NULL AFTER `phone`,
  ADD COLUMN IF NOT EXISTS `message` TEXT NULL AFTER `best_time`;

-- ---------------------------------------------------------------------------
-- 2. Ensure all published programmes (including all 30 catalogue courses)
--    have an active, open Sample/Demo intake offering (Spring 2027)
-- ---------------------------------------------------------------------------
INSERT IGNORE INTO `university_programme_offerings` (
  `public_id`,
  `offering_code`,
  `university_id`,
  `programme_id`,
  `course_id`,
  `intake_label`,
  `study_mode`,
  `currency`,
  `fee_amount`,
  `application_start_date`,
  `application_deadline`,
  `intake_start_date`,
  `is_active`
)
SELECT
  CONCAT('off-', SUBSTRING(SHA2(CONCAT(c.id, ':Spring 2027 (Sample)'), 256), 1, 12)) AS public_id,
  CONCAT('OFF-2027-', LPAD(c.id, 3, '0')) AS offering_code,
  COALESCE(
    c.university_id,
    (SELECT u.id FROM `universities` u WHERE LOWER(TRIM(u.name)) = LOWER(TRIM(c.university)) LIMIT 1),
    (SELECT u2.id FROM `universities` u2 WHERE u2.is_active = 1 ORDER BY u2.id ASC LIMIT 1)
  ) AS university_id,
  c.programme_id,
  c.id AS course_id,
  'Spring 2027 (Sample)' AS intake_label,
  IF(c.hybrid_available = 1, 'Online & Hybrid', 'Online') AS study_mode,
  'INR' AS currency,
  COALESCE(cp.base_fee - cp.discount + cp.additional_charges, c.fee_inr) AS fee_amount,
  '2026-11-01' AS application_start_date,
  '2027-03-31' AS application_deadline,
  '2027-04-15' AS intake_start_date,
  1 AS is_active
FROM `courses` c
LEFT JOIN `course_pricing` cp
  ON cp.course_id = c.id AND cp.currency = 'INR' AND cp.is_active = 1
WHERE c.status = 'published';
