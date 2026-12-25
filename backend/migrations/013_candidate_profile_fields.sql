-- Candidate profile extension: additive, nullable/defaulted columns only. No existing data is changed.
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS date_of_birth DATE NULL AFTER phone,
    ADD COLUMN IF NOT EXISTS gender VARCHAR(32) NOT NULL DEFAULT '' AFTER date_of_birth,
    ADD COLUMN IF NOT EXISTS state_region VARCHAR(120) NOT NULL DEFAULT '' AFTER city,
    ADD COLUMN IF NOT EXISTS postal_code VARCHAR(20) NOT NULL DEFAULT '' AFTER state_region,
    ADD COLUMN IF NOT EXISTS field_of_study VARCHAR(160) NOT NULL DEFAULT '' AFTER institution,
    ADD COLUMN IF NOT EXISTS employment_status VARCHAR(40) NOT NULL DEFAULT '' AFTER work_experience_years;
