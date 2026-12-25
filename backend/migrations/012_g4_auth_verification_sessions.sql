-- Phase G4: Complete Authentication, Contact Verification, Pending Signups & Institution Admin Invites
-- Safe & idempotent additive migration preserving all existing user records and credentials.

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS email_verified_at DATETIME NULL AFTER email,
    ADD COLUMN IF NOT EXISTS mobile_verified_at DATETIME NULL AFTER phone,
    ADD COLUMN IF NOT EXISTS normalized_phone VARCHAR(24) NULL AFTER mobile_verified_at,
    ADD COLUMN IF NOT EXISTS verified_phone_key VARCHAR(24) NULL AFTER normalized_phone,
    ADD COLUMN IF NOT EXISTS passwordless_enabled TINYINT(1) NOT NULL DEFAULT 0 AFTER password_hash,
    ADD COLUMN IF NOT EXISTS signup_method ENUM('email','google','mobile','admin_invite') NOT NULL DEFAULT 'email' AFTER auth_provider,
    ADD COLUMN IF NOT EXISTS last_login_ip VARCHAR(45) NULL AFTER last_login_at,
    ADD COLUMN IF NOT EXISTS last_login_user_agent VARCHAR(255) NULL AFTER last_login_ip;

-- Enforce unique verified phone numbers without breaking existing legacy rows (which keep NULL until verified)
SET @has_uniq_vp := (
    SELECT COUNT(*)
    FROM information_schema.statistics
    WHERE table_schema = DATABASE()
      AND table_name = 'users'
      AND index_name = 'uniq_users_verified_phone'
);
SET @sql_uniq_vp := IF(
    @has_uniq_vp = 0,
    'ALTER TABLE users ADD UNIQUE INDEX uniq_users_verified_phone (verified_phone_key)',
    'SELECT 1'
);
PREPARE stmt_vp FROM @sql_uniq_vp;
EXECUTE stmt_vp;
DEALLOCATE PREPARE stmt_vp;

SET @has_idx_np := (
    SELECT COUNT(*)
    FROM information_schema.statistics
    WHERE table_schema = DATABASE()
      AND table_name = 'users'
      AND index_name = 'idx_users_norm_phone'
);
SET @sql_idx_np := IF(
    @has_idx_np = 0,
    'ALTER TABLE users ADD INDEX idx_users_norm_phone (normalized_phone)',
    'SELECT 1'
);
PREPARE stmt_np FROM @sql_idx_np;
EXECUTE stmt_np;
DEALLOCATE PREPARE stmt_np;

CREATE TABLE IF NOT EXISTS contact_verifications (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    public_id VARCHAR(40) NOT NULL UNIQUE,
    user_id BIGINT UNSIGNED NULL,
    channel ENUM('email','sms') NOT NULL,
    purpose ENUM(
        'signup_email',
        'signup_mobile',
        'login_mobile',
        'change_email',
        'change_mobile',
        'admin_invite',
        'existing_verify'
    ) NOT NULL,
    target_value VARCHAR(191) NOT NULL,
    code_hash CHAR(64) NOT NULL,
    attempts INT UNSIGNED NOT NULL DEFAULT 0,
    max_attempts INT UNSIGNED NOT NULL DEFAULT 5,
    resend_count INT UNSIGNED NOT NULL DEFAULT 1,
    provider_name VARCHAR(40) NOT NULL DEFAULT 'none',
    provider_status ENUM('pending','sent','failed','not_configured') NOT NULL DEFAULT 'pending',
    provider_message_id VARCHAR(120) NULL,
    provider_error VARCHAR(255) NULL,
    expires_at DATETIME NOT NULL,
    verified_at DATETIME NULL,
    consumed_at DATETIME NULL,
    ip_address VARCHAR(45) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_cv_target_purpose (target_value, purpose, channel),
    INDEX idx_cv_user_purpose (user_id, purpose),
    INDEX idx_cv_expires (expires_at),
    CONSTRAINT fk_cv_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS auth_pending_signups (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    public_id VARCHAR(40) NOT NULL UNIQUE,
    signup_method ENUM('email','google','mobile') NOT NULL,
    full_name VARCHAR(160) NOT NULL DEFAULT '',
    email VARCHAR(191) NULL,
    email_verified_at DATETIME NULL,
    country_code VARCHAR(8) NOT NULL DEFAULT 'IN',
    phone VARCHAR(40) NOT NULL DEFAULT '',
    normalized_phone VARCHAR(24) NULL,
    mobile_verified_at DATETIME NULL,
    google_sub VARCHAR(64) NULL,
    password_hash VARCHAR(255) NOT NULL DEFAULT '',
    passwordless_enabled TINYINT(1) NOT NULL DEFAULT 0,
    terms_accepted_at DATETIME NULL,
    intended_programme_id VARCHAR(80) NULL,
    redirect_to VARCHAR(255) NULL,
    status ENUM('in_progress','completed','expired') NOT NULL DEFAULT 'in_progress',
    expires_at DATETIME NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_aps_email (email),
    INDEX idx_aps_phone (normalized_phone),
    INDEX idx_aps_status_exp (status, expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS institution_admin_invitations (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    public_id VARCHAR(40) NOT NULL UNIQUE,
    user_id BIGINT UNSIGNED NOT NULL,
    university_id BIGINT UNSIGNED NOT NULL,
    invited_by_user_id BIGINT UNSIGNED NULL,
    email VARCHAR(191) NOT NULL,
    country_code VARCHAR(8) NOT NULL DEFAULT 'IN',
    phone VARCHAR(40) NOT NULL,
    normalized_phone VARCHAR(24) NOT NULL,
    token_hash CHAR(64) NOT NULL UNIQUE,
    email_verified_at DATETIME NULL,
    mobile_verified_at DATETIME NULL,
    accepted_at DATETIME NULL,
    expires_at DATETIME NOT NULL,
    status ENUM('pending','accepted','revoked','expired') NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_iai_user (user_id),
    INDEX idx_iai_univ (university_id),
    CONSTRAINT fk_iai_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_iai_univ FOREIGN KEY (university_id) REFERENCES universities(id) ON DELETE CASCADE,
    CONSTRAINT fk_iai_invited_by FOREIGN KEY (invited_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
