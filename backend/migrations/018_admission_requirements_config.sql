-- Migration 018: Nullable per-offering admission eligibility & document requirements
-- Additive & idempotent. Does not invent rules or modify Aldenbrook University.

USE `skillsup_db`;

ALTER TABLE `university_programme_offerings`
  ADD COLUMN IF NOT EXISTS `eligibility_qualification` VARCHAR(255) NULL AFTER `review_remarks`,
  ADD COLUMN IF NOT EXISTS `min_marks_requirement` VARCHAR(120) NULL AFTER `eligibility_qualification`,
  ADD COLUMN IF NOT EXISTS `work_experience_requirement` VARCHAR(120) NULL AFTER `min_marks_requirement`,
  ADD COLUMN IF NOT EXISTS `required_documents_json` TEXT NULL AFTER `work_experience_requirement`;
