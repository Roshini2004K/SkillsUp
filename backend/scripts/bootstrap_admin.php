<?php

declare(strict_types=1);

// Strict CLI-only guard: never allow execution via Apache, PHP built-in server, CGI, or FPM.
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    header('Content-Type: text/plain; charset=utf-8');
    echo "Forbidden: This Super Admin bootstrap tool can only be executed from the command line.\n";
    exit(1);
}

$rootDir = dirname(__DIR__);
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/models/AuditLogModel.php';

function readBootstrapVar(string $key): string
{
    $val = getenv($key);
    if ($val === false && isset($_ENV[$key])) {
        $val = (string) $_ENV[$key];
    }
    if ($val === false && isset($_SERVER[$key])) {
        $val = (string) $_SERVER[$key];
    }
    return is_string($val) ? trim($val) : '';
}

function promptInteractive(string $label, bool $secret = false): string
{
    if (!function_exists('stream_isatty') || !stream_isatty(STDIN)) {
        return '';
    }
    fwrite(STDOUT, $label);
    if ($secret) {
        if (DIRECTORY_SEPARATOR === '\\') {
            $cmd = 'powershell -NoProfile -Command "$s = Read-Host -AsSecureString; [System.Runtime.InteropServices.Marshal]::PtrToStringAuto([System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($s))"';
            $value = shell_exec($cmd);
            fwrite(STDOUT, PHP_EOL);
            return is_string($value) ? rtrim($value, "\r\n") : '';
        }
        system('stty -echo');
        $value = fgets(STDIN);
        system('stty echo');
        fwrite(STDOUT, PHP_EOL);
        return is_string($value) ? rtrim($value, "\r\n") : '';
    }
    $value = fgets(STDIN);
    return is_string($value) ? trim($value) : '';
}

function validateStrongAdminPassword(string $password, string $email): ?string
{
    if (strlen($password) < 12 || strlen($password) > 128) {
        return 'Super Admin password must be between 12 and 128 characters.';
    }
    if (
        !preg_match('/[A-Z]/', $password) ||
        !preg_match('/[a-z]/', $password) ||
        !preg_match('/[0-9]/', $password) ||
        !preg_match('/[^A-Za-z0-9]/', $password)
    ) {
        return 'Super Admin password must include uppercase, lowercase, a digit, and a special character.';
    }
    $lower = strtolower($password);
    $weakList = ['admin123', 'admin1234', 'admin12345', 'password', 'password123', 'skillspath', 'qwerty', '1234567890', 'superadmin'];
    foreach ($weakList as $weak) {
        if (str_contains($lower, $weak)) {
            return 'Super Admin password is too weak or matches a disallowed common pattern.';
        }
    }
    $emailLocal = strtolower(strstr($email, '@', true) ?: '');
    if ($emailLocal !== '' && strlen($emailLocal) >= 3 && str_contains($lower, $emailLocal)) {
        return 'Super Admin password must not contain your email identifier.';
    }
    return null;
}

$fullName = cleanString(readBootstrapVar('SKILLSPATH_ADMIN_NAME'), 160);
$email = strtolower(cleanString(readBootstrapVar('SKILLSPATH_ADMIN_EMAIL'), 191));
$password = readBootstrapVar('SKILLSPATH_ADMIN_PASSWORD');
$confirmPassword = '';
$interactive = function_exists('stream_isatty') && stream_isatty(STDIN);

if ($fullName === '' && $interactive) {
    $fullName = cleanString(promptInteractive('Super Admin Full Name: '), 160);
}
if ($email === '' && $interactive) {
    $email = strtolower(cleanString(promptInteractive('Super Admin Email: '), 191));
}
if ($password === '' && $interactive) {
    $password = promptInteractive('Super Admin Password (hidden, min 12 chars): ', true);
    $confirmPassword = promptInteractive('Confirm Super Admin Password (hidden): ', true);
    if (!hash_equals($password, $confirmPassword)) {
        unset($password, $confirmPassword);
        fwrite(STDERR, "Error: Passwords do not match.\n");
        exit(2);
    }
    unset($confirmPassword);
}

if ($fullName === '' || $email === '' || $password === '') {
    fwrite(
        STDERR,
        "Error: Missing administrator credentials. Run interactively or supply SKILLSPATH_ADMIN_NAME, SKILLSPATH_ADMIN_EMAIL, and SKILLSPATH_ADMIN_PASSWORD.\n"
    );
    exit(2);
}

if (mb_strlen($fullName, 'UTF-8') < 2) {
    unset($password);
    fwrite(STDERR, "Error: Super Admin full name must be at least 2 characters.\n");
    exit(2);
}

if (!isValidEmailAddress($email)) {
    unset($password);
    fwrite(STDERR, "Error: A valid Super Admin email address is required.\n");
    exit(2);
}

$pwError = validateStrongAdminPassword($password, $email);
if ($pwError !== null) {
    unset($password);
    fwrite(STDERR, "Error: {$pwError}\n");
    exit(2);
}

try {
    $pdo = getDbConnection();
    $pdo->beginTransaction();

    $adminExistsStmt = $pdo->query("SELECT COUNT(*) FROM users WHERE role = 'admin' OR is_super_admin = 1 FOR UPDATE");
    $adminCount = (int) $adminExistsStmt->fetchColumn();
    if ($adminCount > 0) {
        $pdo->rollBack();
        unset($password);
        fwrite(STDERR, "Aborted: A Super Admin / administrator account already exists. Duplicate initial bootstrap is blocked.\n");
        exit(3);
    }

    $emailStmt = $pdo->prepare('SELECT id, role FROM users WHERE LOWER(email) = LOWER(:email) LIMIT 1 FOR UPDATE');
    $emailStmt->execute([':email' => $email]);
    $existing = $emailStmt->fetch();
    if ($existing) {
        $pdo->rollBack();
        unset($password);
        fwrite(
            STDERR,
            "Aborted: That email already belongs to an existing account (role: {$existing['role']}). Refusing to promote or modify existing users.\n"
        );
        exit(4);
    }

    $publicId = 'sadm-' . bin2hex(random_bytes(6));
    $passwordHash = password_hash($password, PASSWORD_DEFAULT);
    unset($password);

    if ($passwordHash === false || $passwordHash === '') {
        $pdo->rollBack();
        fwrite(STDERR, "Error: Failed to generate secure password hash.\n");
        exit(1);
    }

    $insertStmt = $pdo->prepare(
        'INSERT INTO users (
            public_id, role, is_super_admin, full_name, email, password_hash,
            totp_enabled, auth_provider, country_code, phone, status, terms_accepted_at
         ) VALUES (
            :public_id, :role, 1, :full_name, :email, :password_hash,
            0, :auth_provider, :country_code, :phone, :status, UTC_TIMESTAMP()
         )'
    );
    $insertStmt->execute([
        ':public_id' => $publicId,
        ':role' => 'admin',
        ':full_name' => $fullName,
        ':email' => $email,
        ':password_hash' => $passwordHash,
        ':auth_provider' => 'local',
        ':country_code' => 'IN',
        ':phone' => '',
        ':status' => 'active',
    ]);
    $newUserId = (int) $pdo->lastInsertId();
    unset($passwordHash);

    AuditLogModel::record(
        $pdo,
        'admin.bootstrap_created',
        'success',
        $newUserId,
        $email,
        'admin',
        'user',
        $publicId,
        ['isSuperAdmin' => true]
    );

    $pdo->commit();
    fwrite(STDOUT, "SUCCESS: Unique Super Admin account initialized (id={$publicId}, role=admin, is_super_admin=1, status=active).\n");
    fwrite(STDOUT, "Next step: Sign in at /admin/login to complete mandatory TOTP authenticator enrollment.\n");
    exit(0);
} catch (Throwable $e) {
    if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    unset($password, $passwordHash);
    fwrite(STDERR, "Error: Super Admin bootstrap failed due to a database or runtime error.\n");
    exit(1);
}
