-- Migration 008: Institution Admin Foundation, Official Payment Receipts,
-- Payment Verification History, Course Access Entitlements, and Payment-to-Offering Integrity.
-- Additive, idempotent migration: preserves all existing users, courses, offerings,
-- applications, payments, and enrollments without deleting or overwriting existing records.
-- Target engine: MariaDB 10.4.32+ (InnoDB, utf8mb4_unicode_ci).

USE `skillsup_db`;

-- ---------------------------------------------------------------------------
-- 1. Institution Admin Role & Institution User Accounts Mapping
-- ---------------------------------------------------------------------------
ALTER TABLE `users`
  MODIFY COLUMN `role` ENUM('student', 'advisor', 'admin', 'institution_admin') NOT NULL DEFAULT 'student';

CREATE TABLE IF NOT EXISTS `institution_users` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` VARCHAR(40) NOT NULL,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `university_id` BIGINT UNSIGNED NOT NULL,
  `title` VARCHAR(120) NOT NULL DEFAULT 'Institution Administrator',
  `is_primary` TINYINT(1) NOT NULL DEFAULT 0,
  `status` ENUM('active', 'suspended') NOT NULL DEFAULT 'active',
  `assigned_by_user_id` BIGINT UNSIGNED NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_institution_users_public_id` (`public_id`),
  UNIQUE KEY `uq_institution_users_user` (`user_id`),
  UNIQUE KEY `uq_institution_users_user_univ` (`user_id`, `university_id`),
  KEY `idx_institution_users_univ_status` (`university_id`, `status`),
  KEY `fk_institution_users_assigned_by` (`assigned_by_user_id`),
  CONSTRAINT `fk_institution_users_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_institution_users_university`
    FOREIGN KEY (`university_id`) REFERENCES `universities` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_institution_users_assigned_by`
    FOREIGN KEY (`assigned_by_user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- 2. Payment-to-Offering / Institution & Enrollment-to-Institution Links
-- ---------------------------------------------------------------------------
ALTER TABLE `payments`
  ADD COLUMN IF NOT EXISTS `university_id` BIGINT UNSIGNED NULL AFTER `application_id`,
  ADD COLUMN IF NOT EXISTS `offering_id` BIGINT UNSIGNED NULL AFTER `university_id`,
  ADD COLUMN IF NOT EXISTS `course_id` BIGINT UNSIGNED NULL AFTER `offering_id`,
  ADD KEY IF NOT EXISTS `idx_payments_university` (`university_id`),
  ADD KEY IF NOT EXISTS `idx_payments_offering` (`offering_id`),
  ADD KEY IF NOT EXISTS `idx_payments_course` (`course_id`),
  ADD KEY IF NOT EXISTS `idx_payments_app_status` (`application_id`, `status`);

ALTER TABLE `payments`
  ADD CONSTRAINT `fk_payments_university`
    FOREIGN KEY IF NOT EXISTS (`university_id`) REFERENCES `universities` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_payments_offering`
    FOREIGN KEY IF NOT EXISTS (`offering_id`) REFERENCES `university_programme_offerings` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_payments_course`
    FOREIGN KEY IF NOT EXISTS (`course_id`) REFERENCES `courses` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `enrollments`
  ADD COLUMN IF NOT EXISTS `university_id` BIGINT UNSIGNED NULL AFTER `course_id`,
  ADD UNIQUE KEY IF NOT EXISTS `uq_enrollments_payment` (`payment_id`),
  ADD KEY IF NOT EXISTS `idx_enrollments_university_status` (`university_id`, `status`);

ALTER TABLE `enrollments`
  ADD CONSTRAINT `fk_enrollments_university`
    FOREIGN KEY IF NOT EXISTS (`university_id`) REFERENCES `universities` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- 3. Official Payment Receipts (1:1 per verified successful payment)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `payment_receipts` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` VARCHAR(40) NOT NULL,
  `receipt_number` VARCHAR(60) NOT NULL,
  `payment_id` BIGINT UNSIGNED NOT NULL,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `application_id` BIGINT UNSIGNED NOT NULL,
  `university_id` BIGINT UNSIGNED NOT NULL,
  `offering_id` BIGINT UNSIGNED NOT NULL,
  `course_id` BIGINT UNSIGNED NULL,
  `amount_paid` DECIMAL(12, 2) NOT NULL,
  `currency` VARCHAR(10) NOT NULL,
  `payment_verified_at` DATETIME NOT NULL,
  `transaction_ref` VARCHAR(60) NOT NULL,
  `payment_method` VARCHAR(120) NOT NULL,
  `receipt_status` ENUM('issued', 'adjusted', 'refunded', 'voided') NOT NULL DEFAULT 'issued',
  `adjustment_note` VARCHAR(255) NULL,
  `adjusted_at` DATETIME NULL,
  `adjusted_by_user_id` BIGINT UNSIGNED NULL,
  `issued_by_user_id` BIGINT UNSIGNED NULL,
  `snapshot_json` LONGTEXT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_payment_receipts_public_id` (`public_id`),
  UNIQUE KEY `uq_payment_receipts_number` (`receipt_number`),
  UNIQUE KEY `uq_payment_receipts_payment` (`payment_id`),
  KEY `idx_receipts_user_status` (`user_id`, `receipt_status`),
  KEY `idx_receipts_univ_status` (`university_id`, `receipt_status`),
  KEY `idx_receipts_application` (`application_id`),
  KEY `idx_receipts_offering` (`offering_id`),
  KEY `idx_receipts_tx_ref` (`transaction_ref`),
  CONSTRAINT `chk_payment_receipts_amount_pos` CHECK (`amount_paid` > 0),
  CONSTRAINT `fk_receipts_payment`
    FOREIGN KEY (`payment_id`) REFERENCES `payments` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_receipts_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_receipts_application`
    FOREIGN KEY (`application_id`) REFERENCES `applications` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_receipts_university`
    FOREIGN KEY (`university_id`) REFERENCES `universities` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_receipts_offering`
    FOREIGN KEY (`offering_id`) REFERENCES `university_programme_offerings` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_receipts_course`
    FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_receipts_issued_by`
    FOREIGN KEY (`issued_by_user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_receipts_adjusted_by`
    FOREIGN KEY (`adjusted_by_user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- 4. Payment Verification History (Append-Only Transition Audit)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `payment_verification_history` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` VARCHAR(40) NOT NULL,
  `payment_id` BIGINT UNSIGNED NOT NULL,
  `previous_status` ENUM('pending', 'succeeded', 'failed') NULL,
  `new_status` ENUM('pending', 'succeeded', 'failed') NOT NULL,
  `action_by_user_id` BIGINT UNSIGNED NULL,
  `action_by_role` VARCHAR(32) NULL,
  `action_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `verification_notes` VARCHAR(255) NULL,
  `audit_log_id` BIGINT UNSIGNED NULL,
  `audit_reference` VARCHAR(80) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_pay_verif_hist_public_id` (`public_id`),
  KEY `idx_pvh_payment_time` (`payment_id`, `action_at`),
  KEY `idx_pvh_actor` (`action_by_user_id`),
  KEY `fk_pvh_audit` (`audit_log_id`),
  CONSTRAINT `fk_pvh_payment`
    FOREIGN KEY (`payment_id`) REFERENCES `payments` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_pvh_actor`
    FOREIGN KEY (`action_by_user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_pvh_audit`
    FOREIGN KEY (`audit_log_id`) REFERENCES `audit_logs` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- 5. Course Access Entitlements (Strictly tied to Enrolment + Offering)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `course_access_entitlements` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` VARCHAR(40) NOT NULL,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `application_id` BIGINT UNSIGNED NOT NULL,
  `enrollment_id` BIGINT UNSIGNED NOT NULL,
  `university_id` BIGINT UNSIGNED NOT NULL,
  `offering_id` BIGINT UNSIGNED NOT NULL,
  `course_id` BIGINT UNSIGNED NULL,
  `entitlement_status` ENUM('active', 'suspended', 'revoked', 'expired', 'completed') NOT NULL DEFAULT 'active',
  `access_start_at` DATETIME NOT NULL,
  `access_end_at` DATETIME NULL,
  `granted_by_user_id` BIGINT UNSIGNED NULL,
  `revocation_reason` VARCHAR(255) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_cae_public_id` (`public_id`),
  UNIQUE KEY `uq_cae_enrollment` (`enrollment_id`),
  UNIQUE KEY `uq_cae_application` (`application_id`),
  UNIQUE KEY `uq_cae_user_offering` (`user_id`, `offering_id`),
  KEY `idx_cae_univ_status` (`university_id`, `entitlement_status`),
  KEY `idx_cae_user_status` (`user_id`, `entitlement_status`),
  KEY `fk_cae_offering` (`offering_id`),
  KEY `fk_cae_course` (`course_id`),
  KEY `fk_cae_granted_by` (`granted_by_user_id`),
  CONSTRAINT `fk_cae_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_cae_application`
    FOREIGN KEY (`application_id`) REFERENCES `applications` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_cae_enrollment`
    FOREIGN KEY (`enrollment_id`) REFERENCES `enrollments` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_cae_university`
    FOREIGN KEY (`university_id`) REFERENCES `universities` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_cae_offering`
    FOREIGN KEY (`offering_id`) REFERENCES `university_programme_offerings` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_cae_course`
    FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_cae_granted_by`
    FOREIGN KEY (`granted_by_user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- 6. Transactional, Idempotent Backfill of Existing Validated Records
-- ---------------------------------------------------------------------------
START TRANSACTION;

-- 6a. Trace payments -> application -> validated offering -> university & course
UPDATE `payments` p
INNER JOIN `applications` a ON a.id = p.application_id
INNER JOIN `university_programme_offerings` o ON o.id = a.offering_id
SET p.university_id = COALESCE(p.university_id, o.university_id),
    p.offering_id   = COALESCE(p.offering_id, o.id),
    p.course_id     = COALESCE(p.course_id, a.course_id, o.course_id)
WHERE p.university_id IS NULL
   OR p.offering_id IS NULL
   OR p.course_id IS NULL;

-- 6b. Trace enrollments -> validated offering -> university
UPDATE `enrollments` e
INNER JOIN `applications` a ON a.id = e.application_id
INNER JOIN `university_programme_offerings` o ON o.id = COALESCE(e.offering_id, a.offering_id)
SET e.offering_id   = COALESCE(e.offering_id, o.id),
    e.university_id = COALESCE(e.university_id, o.university_id),
    e.course_id     = COALESCE(e.course_id, a.course_id, o.course_id)
WHERE e.university_id IS NULL
   OR e.offering_id IS NULL
   OR e.course_id IS NULL;

-- 6c. Backfill official receipts strictly for verified successful payments
INSERT IGNORE INTO `payment_receipts` (
  `public_id`,
  `receipt_number`,
  `payment_id`,
  `user_id`,
  `application_id`,
  `university_id`,
  `offering_id`,
  `course_id`,
  `amount_paid`,
  `currency`,
  `payment_verified_at`,
  `transaction_ref`,
  `payment_method`,
  `receipt_status`,
  `issued_by_user_id`,
  `snapshot_json`
)
SELECT
  CONCAT('rcpt-', SUBSTRING(SHA2(CONCAT('receipt:', p.id, ':', p.transaction_ref), 256), 1, 12)) AS public_id,
  CONCAT('RCPT-', DATE_FORMAT(p.verified_at, '%Y%m%d'), '-', LPAD(p.id, 6, '0')) AS receipt_number,
  p.id,
  p.user_id,
  p.application_id,
  p.university_id,
  p.offering_id,
  p.course_id,
  p.amount_paid,
  p.currency,
  p.verified_at,
  p.transaction_ref,
  p.method,
  'issued',
  p.verified_by_user_id,
  JSON_OBJECT(
    'receiptSource', 'migration_008_backfill',
    'applicationRef', a.reference_id,
    'universityName', un.name,
    'offeringCode', o.offering_code,
    'intakeLabel', o.intake_label,
    'courseTitle', p.course_title,
    'baseFee', p.base_fee,
    'discount', p.discount,
    'additionalCharges', p.additional_charges,
    'amountPaid', p.amount_paid,
    'currency', p.currency
  )
FROM `payments` p
INNER JOIN `applications` a ON a.id = p.application_id
INNER JOIN `university_programme_offerings` o ON o.id = p.offering_id
INNER JOIN `universities` un ON un.id = p.university_id
LEFT JOIN `payment_receipts` r ON r.payment_id = p.id
WHERE r.id IS NULL
  AND p.status = 'succeeded'
  AND p.verified_at IS NOT NULL
  AND p.verified_by_user_id IS NOT NULL
  AND p.amount_paid > 0
  AND p.university_id IS NOT NULL
  AND p.offering_id IS NOT NULL
  AND p.transaction_ref <> ''
  AND p.method <> '';

-- 6d. Backfill payment_verification_history for existing verified payments
INSERT IGNORE INTO `payment_verification_history` (
  `public_id`,
  `payment_id`,
  `previous_status`,
  `new_status`,
  `action_by_user_id`,
  `action_by_role`,
  `action_at`,
  `verification_notes`,
  `audit_reference`
)
SELECT
  CONCAT('pvh-', SUBSTRING(SHA2(CONCAT('pvh:', p.id, ':', p.status), 256), 1, 12)) AS public_id,
  p.id,
  'pending',
  p.status,
  p.verified_by_user_id,
  vu.role,
  p.verified_at,
  COALESCE(p.verification_note, 'Verified payment backfilled in migration 008.'),
  'migration_008_backfill'
FROM `payments` p
LEFT JOIN `users` vu ON vu.id = p.verified_by_user_id
LEFT JOIN `payment_verification_history` h ON h.payment_id = p.id
WHERE h.id IS NULL
  AND p.status IN ('succeeded', 'failed')
  AND p.verified_at IS NOT NULL;

-- 6e. Backfill course_access_entitlements strictly for active confirmed enrolments
INSERT IGNORE INTO `course_access_entitlements` (
  `public_id`,
  `user_id`,
  `application_id`,
  `enrollment_id`,
  `university_id`,
  `offering_id`,
  `course_id`,
  `entitlement_status`,
  `access_start_at`,
  `granted_by_user_id`
)
SELECT
  CONCAT('cae-', SUBSTRING(SHA2(CONCAT('entitlement:', e.id, ':', e.enrollment_number), 256), 1, 12)) AS public_id,
  e.user_id,
  e.application_id,
  e.id,
  e.university_id,
  e.offering_id,
  e.course_id,
  CASE WHEN e.campus_access_override = 0 THEN 'suspended' ELSE 'active' END,
  e.enrolled_at,
  p.verified_by_user_id
FROM `enrollments` e
INNER JOIN `applications` a ON a.id = e.application_id
INNER JOIN `payments` p ON p.id = e.payment_id
LEFT JOIN `course_access_entitlements` cae ON cae.enrollment_id = e.id
WHERE cae.id IS NULL
  AND e.status = 'active'
  AND a.status = 'enrolled'
  AND p.status = 'succeeded'
  AND p.verified_at IS NOT NULL
  AND e.university_id IS NOT NULL
  AND e.offering_id IS NOT NULL;

COMMIT;

-- ---------------------------------------------------------------------------
-- NON-DESTRUCTIVE ROLLBACK REFERENCE (Manual execution only if needed before
-- Phase C writes production data; never drop tables containing live records)
-- ---------------------------------------------------------------------------
-- DROP TABLE IF EXISTS `course_access_entitlements`;
-- DROP TABLE IF EXISTS `payment_verification_history`;
-- DROP TABLE IF EXISTS `payment_receipts`;
-- DROP TABLE IF EXISTS `institution_users`;
-- ALTER TABLE `enrollments`
--   DROP FOREIGN KEY `fk_enrollments_university`,
--   DROP INDEX `idx_enrollments_university_status`,
--   DROP INDEX `uq_enrollments_payment`,
--   DROP COLUMN `university_id`;
-- ALTER TABLE `payments`
--   DROP FOREIGN KEY `fk_payments_course`,
--   DROP FOREIGN KEY `fk_payments_offering`,
--   DROP FOREIGN KEY `fk_payments_university`,
--   DROP INDEX `idx_payments_app_status`,
--   DROP INDEX `idx_payments_course`,
--   DROP INDEX `idx_payments_offering`,
--   DROP INDEX `idx_payments_university`,
--   DROP COLUMN `course_id`,
--   DROP COLUMN `offering_id`,
--   DROP COLUMN `university_id`;
-- ALTER TABLE `users`
--   MODIFY COLUMN `role` ENUM('student', 'advisor', 'admin') NOT NULL DEFAULT 'student';
