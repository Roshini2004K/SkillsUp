-- Additive migration for Google OAuth linking and Terms & Conditions consent persistence.
-- Safe to run on existing skillsup_db database; preserves all existing users, passwords, and roles.

USE `skillsup_db`;

ALTER TABLE `users`
  ADD COLUMN `google_sub` VARCHAR(64) NULL AFTER `email`,
  ADD COLUMN `auth_provider` ENUM('local', 'google', 'both') NOT NULL DEFAULT 'local' AFTER `password_hash`,
  ADD COLUMN `terms_accepted_at` DATETIME NULL AFTER `status`,
  ADD UNIQUE KEY `uq_users_google_sub` (`google_sub`);
