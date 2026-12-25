-- Migration 016: Phase I Institution Onboarding, Verification Documents & Offering Review
-- Additive migration: preserves all 5 institutions, 30 courses, 40 offerings, users, and history.
-- Compatible with MySQL 8.0+ and MariaDB 10.4+.

USE `skillsup_db`;

-- ---------------------------------------------------------------------------
-- 1. Institution Onboarding Profiles (1:1 with universities)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `institution_onboarding_profiles` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` VARCHAR(40) NOT NULL,
  `university_id` BIGINT UNSIGNED NOT NULL,
  `institution_type` ENUM('university', 'college', 'specialist_institute', 'edtech_partner') NOT NULL DEFAULT 'university',
  `description` TEXT NULL,
  `jurisdiction_country` VARCHAR(80) NOT NULL DEFAULT 'India',
  `registration_number` VARCHAR(120) NULL,
  `authorized_rep_name` VARCHAR(160) NULL,
  `authorized_rep_email` VARCHAR(191) NULL,
  `authorized_rep_phone` VARCHAR(40) NULL,
  `onboarding_stage` ENUM(
    'registration_received',
    'profile_incomplete',
    'documents_pending',
    'documents_under_review',
    'documents_reupload_required',
    'partnership_pending',
    'partnership_approved',
    'partnership_rejected',
    'admin_provisioning_pending',
    'academic_pending',
    'offerings_under_review',
    'completed'
  ) NOT NULL DEFAULT 'registration_received',
  `onboarding_remarks` TEXT NULL,
  `reviewed_by_user_id` BIGINT UNSIGNED NULL,
  `reviewed_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_inst_onb_public` (`public_id`),
  UNIQUE KEY `uq_inst_onb_univ` (`university_id`),
  CONSTRAINT `fk_inst_onb_univ` FOREIGN KEY (`university_id`) REFERENCES `universities` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- 2. Institution Verification Documents (stored outside public web root)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `institution_documents` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` VARCHAR(40) NOT NULL,
  `university_id` BIGINT UNSIGNED NOT NULL,
  `doc_type` VARCHAR(120) NOT NULL,
  `file_name` VARCHAR(255) NOT NULL,
  `storage_key` VARCHAR(255) NOT NULL,
  `mime_type` VARCHAR(120) NOT NULL,
  `byte_size` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `version_no` INT UNSIGNED NOT NULL DEFAULT 1,
  `is_current` TINYINT(1) NOT NULL DEFAULT 1,
  `replaces_document_id` BIGINT UNSIGNED NULL,
  `verified_status` ENUM('pending', 'verified', 'rejected', 'reupload_requested') NOT NULL DEFAULT 'pending',
  `reviewer_remarks` TEXT NULL,
  `reviewed_by_user_id` BIGINT UNSIGNED NULL,
  `reviewed_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_inst_doc_public` (`public_id`),
  KEY `idx_inst_doc_univ` (`university_id`, `is_current`),
  CONSTRAINT `fk_inst_doc_univ` FOREIGN KEY (`university_id`) REFERENCES `universities` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- 3. Offering Review Status (additive on university_programme_offerings)
-- ---------------------------------------------------------------------------
ALTER TABLE `university_programme_offerings`
  ADD COLUMN IF NOT EXISTS `offering_review_status` ENUM('sample', 'submitted', 'under_review', 'approved', 'rejected') NOT NULL DEFAULT 'sample' AFTER `is_active`,
  ADD COLUMN IF NOT EXISTS `review_remarks` TEXT NULL AFTER `offering_review_status`;
