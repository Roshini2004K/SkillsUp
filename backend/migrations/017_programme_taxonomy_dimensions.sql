-- 017: Separate programme taxonomy dimensions (additive & idempotent)
-- MariaDB 10.4+ supports ADD COLUMN IF NOT EXISTS and ADD INDEX IF NOT EXISTS.
-- Learning modes are NOT stored as comma-separated values; they are derived
-- from `university_programme_offerings.study_mode` via offering relationships.

ALTER TABLE `courses`
  ADD COLUMN IF NOT EXISTS `programme_level` VARCHAR(30) NULL AFTER `level`,
  ADD COLUMN IF NOT EXISTS `academic_stream` VARCHAR(60) NULL AFTER `programme_level`,
  ADD COLUMN IF NOT EXISTS `programme_code` VARCHAR(40) NULL AFTER `academic_stream`,
  ADD COLUMN IF NOT EXISTS `specialization` VARCHAR(120) NULL AFTER `programme_code`,
  ADD INDEX IF NOT EXISTS `idx_courses_programme_level` (`programme_level`),
  ADD INDEX IF NOT EXISTS `idx_courses_academic_stream` (`academic_stream`),
  ADD INDEX IF NOT EXISTS `idx_courses_programme_code` (`programme_code`);

-- Preserve all existing ENUM values ('Online', 'Hybrid', 'Online & Hybrid' and 'any', 'online', 'hybrid')
ALTER TABLE `university_programme_offerings`
  MODIFY COLUMN `study_mode` ENUM('Online', 'Regular', 'Distance', 'Hybrid', 'Online & Hybrid') NOT NULL DEFAULT 'Online';

ALTER TABLE `candidate_discovery_preferences`
  MODIFY COLUMN `preferred_study_mode` ENUM('any', 'online', 'regular', 'distance', 'hybrid') NOT NULL DEFAULT 'any';

-- Idempotent backfill of all 30 existing published courses by `slug`
UPDATE `courses` SET `programme_level`='PG', `academic_stream`='Management', `programme_code`='MBA', `specialization`='Business Administration' WHERE `slug`='executive-mba-business-administration';
UPDATE `courses` SET `programme_level`='PG', `academic_stream`='Commerce', `programme_code`='MBA', `specialization`='Digital Finance & Fintech' WHERE `slug`='mba-digital-finance-fintech';
UPDATE `courses` SET `programme_level`='PG', `academic_stream`='Science', `programme_code`='PG Diploma', `specialization`='Data Analytics' WHERE `slug`='pg-diploma-data-analytics';
UPDATE `courses` SET `programme_level`='PG', `academic_stream`='Management', `programme_code`='MBA', `specialization`='Business Analytics & AI' WHERE `slug`='mba-business-analytics-ai';
UPDATE `courses` SET `programme_level`='PG', `academic_stream`='Management', `programme_code`='MBA', `specialization`='Marketing & Brand Strategy' WHERE `slug`='mba-marketing-brand-strategy';
UPDATE `courses` SET `programme_level`='PG', `academic_stream`='Management', `programme_code`='MBA', `specialization`='Human Resource Management' WHERE `slug`='mba-human-resource-management';
UPDATE `courses` SET `programme_level`='PG', `academic_stream`='Commerce', `programme_code`='PG Diploma', `specialization`='Financial Management' WHERE `slug`='pg-diploma-financial-management';
UPDATE `courses` SET `programme_level`='PG', `academic_stream`='Management', `programme_code`='PG Diploma', `specialization`='Digital Marketing' WHERE `slug`='pg-diploma-digital-marketing';
UPDATE `courses` SET `programme_level`='PG', `academic_stream`='Engineering', `programme_code`='MBA', `specialization`='Information Technology Management' WHERE `slug`='mba-information-technology-management';
UPDATE `courses` SET `programme_level`='PG', `academic_stream`='Engineering', `programme_code`='PG Diploma', `specialization`='Cloud & DevOps' WHERE `slug`='pg-diploma-cloud-devops';
UPDATE `courses` SET `programme_level`='UG', `academic_stream`='Management', `programme_code`='BBA', `specialization`='Global Business Operations' WHERE `slug`='bba-global-business-operations';
UPDATE `courses` SET `programme_level`='Certificate', `academic_stream`='Management', `programme_code`='Certificate', `specialization`='Strategic Project Leadership' WHERE `slug`='certificate-strategic-project-leadership';
UPDATE `courses` SET `programme_level`='UG', `academic_stream`='Science', `programme_code`='BSc', `specialization`='Computer Science & Cloud Systems' WHERE `slug`='bsc-computer-science-cloud-systems';
UPDATE `courses` SET `programme_level`='Certificate', `academic_stream`='Engineering', `programme_code`='Short Course', `specialization`='Full-Stack Web Engineering' WHERE `slug`='short-course-full-stack-web-engineering';
UPDATE `courses` SET `programme_level`='PG', `academic_stream`='Science', `programme_code`='MSc', `specialization`='Artificial Intelligence & Machine Learning' WHERE `slug`='msc-artificial-intelligence-machine-learning';
UPDATE `courses` SET `programme_level`='Certificate', `academic_stream`='Science', `programme_code`='Certificate', `specialization`='Applied Generative AI' WHERE `slug`='certificate-applied-generative-ai';
UPDATE `courses` SET `programme_level`='UG', `academic_stream`='Commerce', `programme_code`='BCom', `specialization`='Corporate Accounting & Auditing' WHERE `slug`='bcom-corporate-accounting-auditing';
UPDATE `courses` SET `programme_level`='PG', `academic_stream`='Commerce', `programme_code`='PG Diploma', `specialization`='Investment & Risk Analysis' WHERE `slug`='pg-diploma-investment-risk-analysis';
UPDATE `courses` SET `programme_level`='UG', `academic_stream`='Arts', `programme_code`='BA', `specialization`='Digital Media & Strategic Communication' WHERE `slug`='ba-digital-media-strategic-communication';
UPDATE `courses` SET `programme_level`='Certificate', `academic_stream`='Management', `programme_code`='Short Course', `specialization`='Performance Marketing & Growth Analytics' WHERE `slug`='short-course-performance-marketing-analytics';
UPDATE `courses` SET `programme_level`='Diploma', `academic_stream`='Design', `programme_code`='Diploma', `specialization`='UX/UI & Digital Product Design' WHERE `slug`='diploma-ux-ui-product-design';
UPDATE `courses` SET `programme_level`='Certificate', `academic_stream`='Design', `programme_code`='Certificate', `specialization`='Visual Brand & Motion Design' WHERE `slug`='certificate-visual-brand-motion-design';
UPDATE `courses` SET `programme_level`='UG', `academic_stream`='Engineering', `programme_code`='BTech', `specialization`='Industrial Automation & IoT' WHERE `slug`='btech-industrial-automation-iot';
UPDATE `courses` SET `programme_level`='PG', `academic_stream`='Engineering', `programme_code`='MSc', `specialization`='Renewable Energy Systems Engineering' WHERE `slug`='msc-renewable-energy-systems-engineering';
UPDATE `courses` SET `programme_level`='UG', `academic_stream`='Medical', `programme_code`='BSc', `specialization`='Healthcare Management & Clinical Informatics' WHERE `slug`='bsc-healthcare-management-informatics';
UPDATE `courses` SET `programme_level`='PG', `academic_stream`='Medical', `programme_code`='PG Diploma', `specialization`='Public Health & Epidemiology' WHERE `slug`='pg-diploma-public-health-epidemiology';
UPDATE `courses` SET `programme_level`='PG', `academic_stream`='Arts', `programme_code`='MEd', `specialization`='Digital Pedagogy & Curriculum Design' WHERE `slug`='med-digital-pedagogy-curriculum-design';
UPDATE `courses` SET `programme_level`='Certificate', `academic_stream`='Arts', `programme_code`='Certificate', `specialization`='Instructional Design & EdTech' WHERE `slug`='certificate-instructional-design-edtech';
UPDATE `courses` SET `programme_level`='PG', `academic_stream`='Law', `programme_code`='LLM', `specialization`='Corporate & Technology Law' WHERE `slug`='llm-corporate-technology-governance';
UPDATE `courses` SET `programme_level`='Diploma', `academic_stream`='Law', `programme_code`='Diploma', `specialization`='Corporate Compliance & Regulatory Affairs' WHERE `slug`='diploma-compliance-regulatory-affairs';
UPDATE `courses` SET `programme_level`='UG', `academic_stream`='Design', `programme_code`='BDes', `specialization`='Interaction & Digital Product Design' WHERE `slug`='bdes-interaction-digital-product-design';
UPDATE `courses` SET `programme_level`='PG', `academic_stream`='Design', `programme_code`='MDes', `specialization`='Human-Centred Experience Design' WHERE `slug`='mdes-human-centred-experience-design';
UPDATE `courses` SET `programme_level`='UG', `academic_stream`='Law', `programme_code`='LLB', `specialization`='Business & Regulatory Law' WHERE `slug`='llb-business-regulatory-law';
UPDATE `courses` SET `programme_level`='Certificate', `academic_stream`='Law', `programme_code`='Certificate', `specialization`='Data Privacy & Cyber Law' WHERE `slug`='certificate-data-privacy-cyber-law';
UPDATE `courses` SET `programme_level`='UG', `academic_stream`='Arts', `programme_code`='BEd', `specialization`='Learning Design & EdTech' WHERE `slug`='bed-educational-technology-learning-design';
UPDATE `courses` SET `programme_level`='Certificate', `academic_stream`='Medical', `programme_code`='Certificate', `specialization`='Clinical Data & Health Analytics' WHERE `slug`='certificate-clinical-data-health-analytics';
UPDATE `courses` SET `programme_level`='Certificate', `academic_stream`='Commerce', `programme_code`='Certificate', `specialization`='Financial Modelling & Treasury' WHERE `slug`='certificate-financial-modelling-corporate-treasury';

-- ============================================================================
-- EXPLICIT ROLLBACK SQL (run only if reverting 017)
-- ============================================================================
-- UPDATE `university_programme_offerings` SET `study_mode`='Online' WHERE `study_mode` IN ('Regular', 'Distance');
-- ALTER TABLE `university_programme_offerings`
--   MODIFY COLUMN `study_mode` ENUM('Online', 'Hybrid', 'Online & Hybrid') NOT NULL DEFAULT 'Online';
--
-- UPDATE `candidate_discovery_preferences` SET `preferred_study_mode`='any' WHERE `preferred_study_mode` IN ('regular', 'distance');
-- ALTER TABLE `candidate_discovery_preferences`
--   MODIFY COLUMN `preferred_study_mode` ENUM('any', 'online', 'hybrid') NOT NULL DEFAULT 'any';
--
-- ALTER TABLE `courses`
--   DROP INDEX IF EXISTS `idx_courses_programme_level`,
--   DROP INDEX IF EXISTS `idx_courses_academic_stream`,
--   DROP INDEX IF EXISTS `idx_courses_programme_code`,
--   DROP COLUMN IF EXISTS `specialization`,
--   DROP COLUMN IF EXISTS `programme_code`,
--   DROP COLUMN IF EXISTS `academic_stream`,
--   DROP COLUMN IF EXISTS `programme_level`;
