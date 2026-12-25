-- Candidate profile contact address extension: additive, nullable/defaulted column only. No existing data is changed.
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS address_line VARCHAR(255) NOT NULL DEFAULT '' AFTER phone;
