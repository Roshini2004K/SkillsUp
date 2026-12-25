-- SkillsUp MySQL Database Schema (Batch 4: Public Website & Auth Foundation)
-- Compatible with MySQL 8.0+ and MariaDB 10.4+

CREATE DATABASE IF NOT EXISTS `skillsup_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `skillsup_db`;

-- ---------------------------------------------------------------------------
-- 1. Users (Auth foundation: Student, Advisor, Admin roles)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` VARCHAR(40) NOT NULL,
  `role` ENUM('student', 'advisor', 'admin') NOT NULL DEFAULT 'student',
  `full_name` VARCHAR(160) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `google_sub` VARCHAR(64) NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `auth_provider` ENUM('local', 'google', 'both') NOT NULL DEFAULT 'local',
  `country_code` VARCHAR(5) NOT NULL DEFAULT 'IN',
  `phone` VARCHAR(40) NOT NULL DEFAULT '',
  `city` VARCHAR(120) NOT NULL DEFAULT '',
  `highest_qualification` VARCHAR(160) NOT NULL DEFAULT '',
  `institution` VARCHAR(191) NOT NULL DEFAULT '',
  `graduation_year` VARCHAR(16) NOT NULL DEFAULT '',
  `percentage_or_gpa` VARCHAR(40) NOT NULL DEFAULT '',
  `work_experience_years` VARCHAR(40) NOT NULL DEFAULT '',
  `status` ENUM('active', 'pending_verification', 'suspended') NOT NULL DEFAULT 'active',
  `terms_accepted_at` DATETIME NULL,
  `last_login_at` DATETIME NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_public_id` (`public_id`),
  UNIQUE KEY `uq_users_email` (`email`),
  UNIQUE KEY `uq_users_google_sub` (`google_sub`),
  KEY `idx_users_role_status` (`role`, `status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- 2. Auth Session Tokens (Stores SHA-256 hash of opaque session tokens)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `auth_tokens` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `token_hash` CHAR(64) NOT NULL,
  `user_agent` VARCHAR(255) NULL,
  `ip_address` VARCHAR(45) NULL,
  `expires_at` DATETIME NOT NULL,
  `revoked_at` DATETIME NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_auth_tokens_hash` (`token_hash`),
  KEY `idx_auth_tokens_user_active` (`user_id`, `revoked_at`),
  KEY `idx_auth_tokens_expires` (`expires_at`),
  CONSTRAINT `fk_auth_tokens_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- 3. Programmes (Parent degree tracks: MBA vs PG Diploma)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `programmes` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(120) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `level_type` ENUM('MBA', 'Diploma') NOT NULL,
  `summary` TEXT NOT NULL,
  `eligibility_overview` TEXT NULL,
  `is_sample_catalog` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_programmes_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- 4. Courses (Public catalogue entries linked to parent programmes)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `courses` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `programme_id` BIGINT UNSIGNED NOT NULL,
  `slug` VARCHAR(140) NOT NULL,
  `title` VARCHAR(191) NOT NULL,
  `university` VARCHAR(191) NOT NULL,
  `level` VARCHAR(60) NOT NULL,
  `field` VARCHAR(80) NOT NULL,
  `duration_months` SMALLINT UNSIGNED NOT NULL,
  `hybrid_available` TINYINT(1) NOT NULL DEFAULT 0,
  `fee_inr` DECIMAL(12, 2) UNSIGNED NOT NULL,
  `badge_tag` VARCHAR(60) NULL,
  `short_description` TEXT NOT NULL,
  `is_sample_record` TINYINT(1) NOT NULL DEFAULT 1,
  `status` ENUM('published', 'draft', 'archived') NOT NULL DEFAULT 'published',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_courses_slug` (`slug`),
  KEY `idx_courses_filter` (`status`, `level`, `field`),
  KEY `idx_courses_programme` (`programme_id`),
  CONSTRAINT `fk_courses_programme`
    FOREIGN KEY (`programme_id`) REFERENCES `programmes` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- 5. Leads (Programme & Admissions Advisor Enquiries)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `leads` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `reference_id` VARCHAR(40) NOT NULL,
  `user_id` BIGINT UNSIGNED NULL,
  `course_id` BIGINT UNSIGNED NULL,
  `programme_slug` VARCHAR(140) NULL,
  `programme_label` VARCHAR(191) NOT NULL,
  `full_name` VARCHAR(160) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `country_code` VARCHAR(5) NOT NULL DEFAULT 'IN',
  `phone` VARCHAR(40) NOT NULL,
  `study_mode` ENUM('Online', 'Hybrid', 'Undecided') NOT NULL DEFAULT 'Undecided',
  `best_time` VARCHAR(80) NOT NULL DEFAULT 'Anytime (9 AM – 8 PM IST)',
  `source` VARCHAR(60) NOT NULL DEFAULT 'advisor_form',
  `consent_given` TINYINT(1) NOT NULL DEFAULT 1,
  `ip_address` VARCHAR(45) NULL,
  `status` ENUM('new', 'contacted', 'qualified', 'closed') NOT NULL DEFAULT 'new',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_leads_reference_id` (`reference_id`),
  KEY `idx_leads_email_created` (`email`, `created_at`),
  KEY `idx_leads_status` (`status`),
  CONSTRAINT `fk_leads_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_leads_course`
    FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- 6. Contact Messages (General Contact Enquiries)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `contact_messages` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `reference_id` VARCHAR(40) NOT NULL,
  `user_id` BIGINT UNSIGNED NULL,
  `full_name` VARCHAR(160) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `subject` VARCHAR(191) NOT NULL,
  `message` TEXT NOT NULL,
  `ip_address` VARCHAR(45) NULL,
  `status` ENUM('new', 'in_review', 'resolved') NOT NULL DEFAULT 'new',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_contact_reference_id` (`reference_id`),
  KEY `idx_contact_email_created` (`email`, `created_at`),
  KEY `idx_contact_status` (`status`),
  CONSTRAINT `fk_contact_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- 7. Certificates (Official Verification Registry — empty until real issue)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `certificates` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `certificate_code` VARCHAR(40) NOT NULL,
  `user_id` BIGINT UNSIGNED NULL,
  `course_id` BIGINT UNSIGNED NOT NULL,
  `recipient_name` VARCHAR(160) NOT NULL,
  `course_title` VARCHAR(191) NOT NULL,
  `issuing_institution` VARCHAR(191) NOT NULL,
  `issued_date` DATE NOT NULL,
  `status` ENUM('valid', 'revoked') NOT NULL DEFAULT 'valid',
  `is_sample_record` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_certificates_code` (`certificate_code`),
  KEY `idx_certificates_status` (`status`),
  CONSTRAINT `fk_cert_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_cert_course`
    FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Seed Sample Programmes & Sample Catalogue Courses (is_sample_record = 1)
-- Zero fabricated certificates, students, leads, or contact records inserted.
-- ---------------------------------------------------------------------------
INSERT INTO `programmes` (`slug`, `name`, `level_type`, `summary`, `eligibility_overview`, `is_sample_catalog`)
VALUES
  (
    'mba-programmes',
    'Master of Business Administration (MBA)',
    'MBA',
    '24-month online and optional hybrid master''s tracks spanning Management, Finance, Analytics & AI, Marketing, and Technology (sample catalogue).',
    'Recognised bachelor''s degree; detailed academic eligibility is subject to institutional confirmation.',
    1
  ),
  (
    'pg-diploma-programmes',
    'Postgraduate Diploma (PG Diploma)',
    'Diploma',
    'Focused 9-to-12-month specialist postgraduate diplomas in Data Analytics, Finance, Digital Marketing, and Cloud & DevOps (sample catalogue).',
    'Recognised undergraduate qualification or equivalent diploma pathway, subject to institutional confirmation.',
    1
  )
ON DUPLICATE KEY UPDATE
  `name` = VALUES(`name`),
  `summary` = VALUES(`summary`),
  `eligibility_overview` = VALUES(`eligibility_overview`);

INSERT INTO `courses` (
  `programme_id`, `slug`, `title`, `university`, `level`, `field`,
  `duration_months`, `hybrid_available`, `fee_inr`, `badge_tag`,
  `short_description`, `is_sample_record`, `status`
)
VALUES
  (
    (SELECT id FROM programmes WHERE slug = 'mba-programmes' LIMIT 1),
    'executive-mba-business-administration',
    'Executive MBA in Business Administration',
    'Northbridge University',
    'MBA',
    'Management',
    24,
    1,
    180000.00,
    'Most popular',
    'Build boardroom-ready leadership across strategy, finance, and operations without pausing your career.',
    1,
    'published'
  ),
  (
    (SELECT id FROM programmes WHERE slug = 'mba-programmes' LIMIT 1),
    'mba-digital-finance-fintech',
    'MBA in Digital Finance and Fintech',
    'Crestwood School of Business',
    'MBA',
    'Finance',
    24,
    1,
    195000.00,
    'Trending',
    'Master corporate valuation, digital payments, and modern financial risk for high-growth finance roles.',
    1,
    'published'
  ),
  (
    (SELECT id FROM programmes WHERE slug = 'pg-diploma-programmes' LIMIT 1),
    'pg-diploma-data-analytics',
    'PG Diploma in Data Analytics',
    'Aldenbrook University',
    'Diploma',
    'Analytics & AI',
    12,
    0,
    115000.00,
    'Trending',
    'Turn raw business data into executive dashboards and predictive insights in twelve focused months.',
    1,
    'published'
  ),
  (
    (SELECT id FROM programmes WHERE slug = 'mba-programmes' LIMIT 1),
    'mba-business-analytics-ai',
    'MBA in Business Analytics and AI',
    'Aldenbrook University',
    'MBA',
    'Analytics & AI',
    24,
    1,
    210000.00,
    'New',
    'Combine enterprise management with applied machine learning and AI strategy to lead data-driven teams.',
    1,
    'published'
  ),
  (
    (SELECT id FROM programmes WHERE slug = 'mba-programmes' LIMIT 1),
    'mba-marketing-brand-strategy',
    'MBA in Marketing and Brand Strategy',
    'Meridian Institute of Management',
    'MBA',
    'Marketing',
    24,
    1,
    165000.00,
    NULL,
    'Craft differentiated brand positioning and measurable full-funnel growth campaigns across modern channels.',
    1,
    'published'
  ),
  (
    (SELECT id FROM programmes WHERE slug = 'mba-programmes' LIMIT 1),
    'mba-human-resource-management',
    'MBA in Human Resource Management',
    'Northbridge University',
    'MBA',
    'Management',
    24,
    0,
    145000.00,
    NULL,
    'Lead people analytics, organisational design, and talent strategy for distributed modern workplaces.',
    1,
    'published'
  ),
  (
    (SELECT id FROM programmes WHERE slug = 'pg-diploma-programmes' LIMIT 1),
    'pg-diploma-financial-management',
    'PG Diploma in Financial Management',
    'Crestwood School of Business',
    'Diploma',
    'Finance',
    12,
    0,
    95000.00,
    NULL,
    'Strengthen your command of budgeting, capital structure, and financial reporting in one practical year.',
    1,
    'published'
  ),
  (
    (SELECT id FROM programmes WHERE slug = 'pg-diploma-programmes' LIMIT 1),
    'pg-diploma-digital-marketing',
    'PG Diploma in Digital Marketing',
    'Meridian Institute of Management',
    'Diploma',
    'Marketing',
    9,
    0,
    75000.00,
    'New',
    'Launch high-converting paid, organic, and retention campaigns with real-world performance frameworks.',
    1,
    'published'
  ),
  (
    (SELECT id FROM programmes WHERE slug = 'mba-programmes' LIMIT 1),
    'mba-information-technology-management',
    'MBA in Information Technology Management',
    'Harlow Institute of Technology',
    'MBA',
    'Technology',
    24,
    1,
    185000.00,
    NULL,
    'Bridge engineering execution and business strategy to deliver resilient enterprise technology initiatives.',
    1,
    'published'
  ),
  (
    (SELECT id FROM programmes WHERE slug = 'pg-diploma-programmes' LIMIT 1),
    'pg-diploma-cloud-devops',
    'PG Diploma in Cloud and DevOps',
    'Harlow Institute of Technology',
    'Diploma',
    'Technology',
    12,
    1,
    125000.00,
    'Trending',
    'Architect scalable cloud workloads and automated CI/CD delivery pipelines with hands-on infrastructure labs.',
    1,
    'published'
  )
ON DUPLICATE KEY UPDATE
  `title` = VALUES(`title`),
  `university` = VALUES(`university`),
  `fee_inr` = VALUES(`fee_inr`),
  `short_description` = VALUES(`short_description`);

-- ---------------------------------------------------------------------------
-- 7b. Authoritative Regional Course Pricing Schedule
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
-- 8. Admission Applications
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `applications` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` VARCHAR(40) NOT NULL,
  `reference_id` VARCHAR(40) NOT NULL,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `course_id` BIGINT UNSIGNED NULL,
  `course_slug` VARCHAR(140) NOT NULL,
  `course_title` VARCHAR(191) NOT NULL,
  `status` ENUM(
    'draft',
    'submitted',
    'under_review',
    'more_info_required',
    'approved',
    'payment_pending',
    'rejected',
    'enrolled'
  ) NOT NULL DEFAULT 'draft',
  `current_step` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `declaration_accepted` TINYINT(1) NOT NULL DEFAULT 0,
  `review_note` TEXT NULL,
  `personal_json` LONGTEXT NOT NULL,
  `academic_json` LONGTEXT NOT NULL,
  `contact_json` LONGTEXT NOT NULL,
  `submitted_at` DATETIME NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_applications_public_id` (`public_id`),
  UNIQUE KEY `uq_applications_reference_id` (`reference_id`),
  KEY `idx_applications_user_status` (`user_id`, `status`),
  KEY `idx_applications_course_slug` (`course_slug`),
  CONSTRAINT `fk_applications_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_applications_course`
    FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- 9. Application Documents
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `application_documents` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` VARCHAR(40) NOT NULL,
  `application_id` BIGINT UNSIGNED NOT NULL,
  `doc_type` VARCHAR(120) NOT NULL,
  `file_name` VARCHAR(255) NOT NULL,
  `file_size` VARCHAR(40) NOT NULL DEFAULT '',
  `verified_status` ENUM('pending', 'verified', 'reupload_requested') NOT NULL DEFAULT 'pending',
  `preview_text` TEXT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_app_docs_public_id` (`public_id`),
  KEY `idx_app_docs_application` (`application_id`),
  CONSTRAINT `fk_app_docs_application`
    FOREIGN KEY (`application_id`) REFERENCES `applications` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- 10. Application Review History
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `application_reviews` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `application_id` BIGINT UNSIGNED NOT NULL,
  `status` VARCHAR(40) NOT NULL,
  `label` VARCHAR(80) NOT NULL,
  `note` TEXT NOT NULL,
  `actor` VARCHAR(120) NOT NULL DEFAULT 'Applicant',
  `reviewer_user_id` BIGINT UNSIGNED NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_app_reviews_application` (`application_id`),
  KEY `idx_app_reviews_reviewer` (`reviewer_user_id`),
  CONSTRAINT `fk_app_reviews_application`
    FOREIGN KEY (`application_id`) REFERENCES `applications` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_app_reviews_reviewer`
    FOREIGN KEY (`reviewer_user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- 11. Payments
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `payments` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` VARCHAR(40) NOT NULL,
  `transaction_ref` VARCHAR(60) NOT NULL,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `application_id` BIGINT UNSIGNED NOT NULL,
  `course_slug` VARCHAR(140) NOT NULL,
  `course_title` VARCHAR(191) NOT NULL,
  `country_code` VARCHAR(5) NOT NULL DEFAULT 'IN',
  `currency` VARCHAR(10) NOT NULL DEFAULT 'INR',
  `base_fee` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `discount` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `additional_charges` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `amount_paid` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `method` VARCHAR(120) NOT NULL,
  `status` ENUM('succeeded', 'failed', 'pending') NOT NULL DEFAULT 'pending',
  `paid_at` DATETIME NULL,
  `verified_by_user_id` BIGINT UNSIGNED NULL,
  `verified_at` DATETIME NULL,
  `verification_note` VARCHAR(255) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_payments_public_id` (`public_id`),
  UNIQUE KEY `uq_payments_tx_ref` (`transaction_ref`),
  KEY `idx_payments_user` (`user_id`),
  KEY `idx_payments_application` (`application_id`),
  KEY `idx_payments_verified_by` (`verified_by_user_id`),
  CONSTRAINT `fk_payments_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_payments_application`
    FOREIGN KEY (`application_id`) REFERENCES `applications` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_payments_verified_by`
    FOREIGN KEY (`verified_by_user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- 12. Enrollments
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `enrollments` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` VARCHAR(40) NOT NULL,
  `enrollment_number` VARCHAR(60) NOT NULL,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `application_id` BIGINT UNSIGNED NOT NULL,
  `payment_id` BIGINT UNSIGNED NULL,
  `course_id` BIGINT UNSIGNED NULL,
  `course_slug` VARCHAR(140) NOT NULL,
  `course_title` VARCHAR(191) NOT NULL,
  `status` ENUM('active', 'completed', 'suspended') NOT NULL DEFAULT 'active',
  `campus_access_override` TINYINT(1) NULL DEFAULT NULL,
  `enrolled_at` DATETIME NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_enrollments_public_id` (`public_id`),
  UNIQUE KEY `uq_enrollments_number` (`enrollment_number`),
  UNIQUE KEY `uq_enrollments_application` (`application_id`),
  KEY `idx_enrollments_user_course` (`user_id`, `course_slug`),
  CONSTRAINT `fk_enrollments_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_enrollments_application`
    FOREIGN KEY (`application_id`) REFERENCES `applications` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_enrollments_payment`
    FOREIGN KEY (`payment_id`) REFERENCES `payments` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_enrollments_course`
    FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- 13. Notifications
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `notifications` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `public_id` VARCHAR(40) NOT NULL,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `title` VARCHAR(191) NOT NULL,
  `message` TEXT NOT NULL,
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_notifications_public_id` (`public_id`),
  KEY `idx_notifications_user_read` (`user_id`, `is_read`),
  CONSTRAINT `fk_notifications_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- 14. Smart Campus Student Progress
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `campus_progress` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `course_slug` VARCHAR(140) NOT NULL,
  `completed_chapters_json` LONGTEXT NOT NULL,
  `assignments_json` LONGTEXT NOT NULL,
  `quizzes_json` LONGTEXT NOT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_campus_progress_user_course` (`user_id`, `course_slug`),
  CONSTRAINT `fk_campus_progress_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- 15. Password Reset Tokens
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `password_resets` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `code_hash` CHAR(64) NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `used_at` DATETIME NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_password_resets_user` (`user_id`, `used_at`),
  CONSTRAINT `fk_password_resets_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- 16. Saved Programmes (Authenticated User Shortlist)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `saved_courses` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `course_id` BIGINT UNSIGNED NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_saved_courses_user_course` (`user_id`, `course_id`),
  KEY `idx_saved_courses_user` (`user_id`),
  CONSTRAINT `fk_saved_courses_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_saved_courses_course`
    FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
