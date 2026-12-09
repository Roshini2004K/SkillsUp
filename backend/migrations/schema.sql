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
  `password_hash` VARCHAR(255) NOT NULL,
  `country_code` VARCHAR(5) NOT NULL DEFAULT 'IN',
  `phone` VARCHAR(40) NOT NULL DEFAULT '',
  `city` VARCHAR(120) NOT NULL DEFAULT '',
  `highest_qualification` VARCHAR(160) NOT NULL DEFAULT '',
  `institution` VARCHAR(191) NOT NULL DEFAULT '',
  `graduation_year` VARCHAR(16) NOT NULL DEFAULT '',
  `percentage_or_gpa` VARCHAR(40) NOT NULL DEFAULT '',
  `work_experience_years` VARCHAR(40) NOT NULL DEFAULT '',
  `status` ENUM('active', 'pending_verification', 'suspended') NOT NULL DEFAULT 'active',
  `last_login_at` DATETIME NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_public_id` (`public_id`),
  UNIQUE KEY `uq_users_email` (`email`),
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
