-- Migration 011: Phase G3 – Saved Shortlist Collections, Persistent Programme Comparisons,
-- Candidate Discovery Preferences, and Readiness Assessments.
-- Additive, idempotent migration preserving all existing rows.

USE `skillsup_db`;

-- ---------------------------------------------------------------------------
-- 1. Shortlist Stage on `saved_courses` (Interested | Comparing | Ready to Apply)
-- ---------------------------------------------------------------------------
ALTER TABLE `saved_courses`
  ADD COLUMN IF NOT EXISTS `shortlist_stage` ENUM('interested', 'comparing', 'ready_to_apply') NOT NULL DEFAULT 'interested' AFTER `course_id`,
  ADD COLUMN IF NOT EXISTS `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER `created_at`;

-- ---------------------------------------------------------------------------
-- 2. Saved Programme Comparisons
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `programme_comparisons` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` VARCHAR(40) NOT NULL,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `title` VARCHAR(160) NOT NULL,
  `course_slugs_json` TEXT NOT NULL,
  `signature` CHAR(64) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_comparisons_public_id` (`public_id`),
  UNIQUE KEY `uq_comparisons_user_sig` (`user_id`, `signature`),
  KEY `idx_comparisons_user` (`user_id`, `created_at`),
  CONSTRAINT `fk_comparisons_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- 3. Candidate Discovery Preferences
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `candidate_discovery_preferences` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `preferred_levels_json` TEXT NULL,
  `preferred_fields_json` TEXT NULL,
  `preferred_study_mode` ENUM('any', 'online', 'hybrid') NOT NULL DEFAULT 'any',
  `max_duration_months` SMALLINT UNSIGNED NULL,
  `highest_qualification` VARCHAR(80) NULL,
  `experience_years` TINYINT UNSIGNED NULL,
  `career_goal` VARCHAR(240) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_discovery_prefs_user` (`user_id`),
  CONSTRAINT `fk_discovery_prefs_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- 4. Persisted Admission Readiness Assessments
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `readiness_assessments` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` VARCHAR(40) NOT NULL,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `course_id` BIGINT UNSIGNED NOT NULL,
  `qualification_level` VARCHAR(60) NOT NULL,
  `has_transcripts` TINYINT(1) NOT NULL DEFAULT 0,
  `has_photo_id` TINYINT(1) NOT NULL DEFAULT 0,
  `experience_years` TINYINT UNSIGNED NULL,
  `readiness_status` ENUM('ready', 'conditional', 'incomplete') NOT NULL,
  `result_json` LONGTEXT NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_readiness_public_id` (`public_id`),
  UNIQUE KEY `uq_readiness_user_course` (`user_id`, `course_id`),
  CONSTRAINT `fk_readiness_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_readiness_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
