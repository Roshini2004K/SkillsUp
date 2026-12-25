<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/InstitutionOnboardingModel.php';
require_once $rootDir . '/models/AuditLogModel.php';

applyCorsHeaders();
$method = requireMethod('GET', 'POST');

try {
    $pdo = getDbConnection();
    $authUser = requireRole($pdo, ['admin', 'institution_admin']);
    $role = (string) ($authUser['role'] ?? '');

    if ($method === 'GET') {
        if ($role === 'institution_admin') {
            $instUser = requireInstitutionAdmin($pdo);
            $univDbId = (int) $instUser['institutionDbId'];
            $requested = cleanString($_GET['universityId'] ?? '', 40);
            if ($requested !== '' && $requested !== ($instUser['assignedInstitution']['universityId'] ?? '')) {
                jsonError('Forbidden. You may only view your own institution onboarding record.', 403);
            }
            $state = InstitutionOnboardingModel::getOnboardingState($pdo, $univDbId);
            jsonSuccess('Institution onboarding state loaded.', ['onboarding' => $state]);
        }

        // Super Admin / Admin view
        $requested = cleanString($_GET['universityId'] ?? '', 40);
        if ($requested !== '') {
            $uStmt = $pdo->prepare('SELECT id FROM universities WHERE public_id = :pid LIMIT 1');
            $uStmt->execute([':pid' => $requested]);
            $uId = $uStmt->fetchColumn();
            if (!$uId) {
                jsonError('Institution not found.', 404);
            }
            jsonSuccess('Institution onboarding state loaded.', [
                'onboarding' => InstitutionOnboardingModel::getOnboardingState($pdo, (int) $uId),
            ]);
        }

        $list = InstitutionOnboardingModel::listAllForSuperAdmin($pdo);
        jsonSuccess('All institution onboarding records loaded.', [
            'onboardings' => $list,
            'count' => count($list),
        ]);
    }

    // POST mutations require CSRF (already enforced by requireRole($pdo, ...) above)
    $input = readJsonBody();
    $action = strtolower(cleanString($input['action'] ?? '', 50));

    // Actions exclusively restricted to Super Admin
    $superAdminActions = ['review_onboarding', 'approve_partnership', 'reject_partnership', 'review_offering'];
    if (in_array($action, $superAdminActions, true)) {
        $superAdmin = requireSuperAdmin($pdo);
        $univPid = cleanString($input['universityId'] ?? '', 40);

        if ($action === 'review_offering') {
            $offPid = cleanString($input['offeringId'] ?? '', 40);
            $decision = strtolower(cleanString($input['decision'] ?? '', 20));
            $remarks = cleanString($input['remarks'] ?? '', 500);
            if ($offPid === '' || !in_array($decision, ['approved', 'rejected', 'under_review'], true)) {
                jsonError('Valid offeringId and decision (approved, rejected, under_review) are required.', 422);
            }
            $oStmt = $pdo->prepare('SELECT id, university_id, is_active FROM university_programme_offerings WHERE public_id = :pid LIMIT 1');
            $oStmt->execute([':pid' => $offPid]);
            $offRow = $oStmt->fetch();
            if (!$offRow) {
                jsonError('Offering not found.', 404);
            }
            $activate = !empty($input['activate']) && $decision === 'approved';
            if ($activate) {
                $uChk = $pdo->prepare('SELECT is_active, partnership_status FROM universities WHERE id = :id LIMIT 1');
                $uChk->execute([':id' => (int) $offRow['university_id']]);
                $uRow = $uChk->fetch();
                if (!$uRow || empty($uRow['is_active']) || ($uRow['partnership_status'] ?? '') !== 'active') {
                    jsonError('Cannot activate an offering while its institution partnership is not active.', 422);
                }
            }
            $pdo->prepare(
                'UPDATE university_programme_offerings
                 SET offering_review_status = :rev_status,
                     review_remarks = :rem,
                     is_active = :active
                 WHERE id = :id'
            )->execute([
                ':rev_status' => $decision,
                ':rem' => $remarks !== '' ? $remarks : null,
                ':active' => $activate ? 1 : (int) $offRow['is_active'],
                ':id' => (int) $offRow['id'],
            ]);

            AuditLogModel::record(
                $pdo,
                'admin.offering_reviewed',
                'success',
                (int) $superAdmin['dbId'],
                (string) $superAdmin['email'],
                (string) $superAdmin['role'],
                'offering',
                $offPid,
                ['decision' => $decision, 'activated' => $activate]
            );
            jsonSuccess('Offering review updated.', [
                'onboarding' => InstitutionOnboardingModel::getOnboardingState($pdo, (int) $offRow['university_id']),
            ]);
        }

        if ($univPid === '') {
            jsonError('University ID is required.', 422);
        }
        $uStmt = $pdo->prepare('SELECT id FROM universities WHERE public_id = :pid LIMIT 1');
        $uStmt->execute([':pid' => $univPid]);
        $univDbId = (int) $uStmt->fetchColumn();
        if ($univDbId <= 0) {
            jsonError('Institution not found.', 404);
        }

        $remarks = cleanString($input['remarks'] ?? '', 1000);
        if ($action === 'approve_partnership') {
            $pdo->prepare("UPDATE universities SET partnership_status = 'active', is_active = 1 WHERE id = :id")->execute([':id' => $univDbId]);
            $updated = InstitutionOnboardingModel::updateOnboardingStage($pdo, $univDbId, 'partnership_approved', $remarks ?: 'Partnership approved by Super Admin.', (int) $superAdmin['dbId']);
            AuditLogModel::record($pdo, 'admin.partnership_approved', 'success', (int) $superAdmin['dbId'], (string) $superAdmin['email'], (string) $superAdmin['role'], 'university', $univPid);
            jsonSuccess('Institution partnership approved.', ['onboarding' => $updated]);
        }

        if ($action === 'reject_partnership') {
            $pdo->prepare("UPDATE universities SET partnership_status = 'paused', is_active = 0 WHERE id = :id")->execute([':id' => $univDbId]);
            $updated = InstitutionOnboardingModel::updateOnboardingStage($pdo, $univDbId, 'partnership_rejected', $remarks ?: 'Partnership rejected or paused by Super Admin.', (int) $superAdmin['dbId']);
            AuditLogModel::record($pdo, 'admin.partnership_rejected', 'warning', (int) $superAdmin['dbId'], (string) $superAdmin['email'], (string) $superAdmin['role'], 'university', $univPid);
            jsonSuccess('Institution partnership rejected.', ['onboarding' => $updated]);
        }

        $stage = strtolower(cleanString($input['stage'] ?? '', 40));
        $updated = InstitutionOnboardingModel::updateOnboardingStage($pdo, $univDbId, $stage, $remarks, (int) $superAdmin['dbId']);
        AuditLogModel::record($pdo, 'admin.onboarding_stage_updated', 'success', (int) $superAdmin['dbId'], (string) $superAdmin['email'], (string) $superAdmin['role'], 'university', $univPid, ['stage' => $stage]);
        jsonSuccess('Onboarding stage updated.', ['onboarding' => $updated]);
    }

    // Institution Admin self-service actions (strictly scoped to own university_id)
    $instUser = requireInstitutionAdmin($pdo);
    $univDbId = (int) $instUser['institutionDbId'];
    $requestedUniv = cleanString($input['universityId'] ?? '', 40);
    if ($requestedUniv !== '' && $requestedUniv !== ($instUser['assignedInstitution']['universityId'] ?? '')) {
        jsonError('Forbidden. You may only modify your own institution onboarding record.', 403);
    }

    if ($action === 'update_profile') {
        $updated = InstitutionOnboardingModel::updateProfile($pdo, $univDbId, $input);
        AuditLogModel::record(
            $pdo,
            'institution.profile_updated',
            'success',
            (int) $instUser['dbId'],
            (string) $instUser['email'],
            'institution_admin',
            'university',
            (string) ($updated['universityId'] ?? '')
        );
        jsonSuccess('Institution profile updated.', ['onboarding' => $updated]);
    }

    if ($action === 'submit_offering_review') {
        $courseSlug = strtolower(cleanString($input['courseSlug'] ?? '', 140));
        $intakeLabel = cleanString($input['intakeLabel'] ?? '', 80);
        $studyMode = cleanString($input['studyMode'] ?? 'Online', 30);
        $currency = strtoupper(cleanString($input['currency'] ?? 'INR', 10));
        $feeAmount = round((float) ($input['feeAmount'] ?? 0), 2);
        if ($courseSlug === '' || $intakeLabel === '' || $feeAmount <= 0) {
            jsonError('Course slug, intake label, and positive fee amount are required.', 422);
        }
        $cStmt = $pdo->prepare('SELECT id, programme_id FROM courses WHERE slug = :slug LIMIT 1');
        $cStmt->execute([':slug' => $courseSlug]);
        $course = $cStmt->fetch();
        if (!$course) {
            jsonError('Selected course not found.', 404);
        }

        $offPid = 'off-' . bin2hex(random_bytes(6));
        $offCode = 'SUB-' . date('Y') . '-' . strtoupper(bin2hex(random_bytes(2)));
        // Institution-submitted offerings ALWAYS start inactive (is_active=0) & offering_review_status='submitted'
        $pdo->prepare(
            "INSERT INTO university_programme_offerings (
                public_id, offering_code, university_id, programme_id, course_id,
                intake_label, study_mode, currency, fee_amount, is_active, offering_review_status
             ) VALUES (
                :pid, :code, :uid, :prog_id, :cid,
                :intake, :mode, :curr, :fee, 0, 'submitted'
             )"
        )->execute([
            ':pid' => $offPid,
            ':code' => $offCode,
            ':uid' => $univDbId,
            ':prog_id' => (int) $course['programme_id'],
            ':cid' => (int) $course['id'],
            ':intake' => $intakeLabel,
            ':mode' => in_array($studyMode, ['Online', 'Hybrid', 'Online & Hybrid'], true) ? $studyMode : 'Online',
            ':curr' => in_array($currency, ['INR', 'USD', 'GBP', 'EUR', 'AED'], true) ? $currency : 'INR',
            ':fee' => $feeAmount,
        ]);

        AuditLogModel::record(
            $pdo,
            'institution.offering_submitted',
            'success',
            (int) $instUser['dbId'],
            (string) $instUser['email'],
            'institution_admin',
            'offering',
            $offPid,
            ['courseSlug' => $courseSlug, 'intakeLabel' => $intakeLabel]
        );

        jsonSuccess('Offering submitted for Super Admin academic review.', [
            'onboarding' => InstitutionOnboardingModel::getOnboardingState($pdo, $univDbId),
        ], 201);
    }

    jsonError('Unsupported institution onboarding action.', 400);
} catch (DomainException | RuntimeException $e) {
    $code = (int) $e->getCode();
    jsonError($e->getMessage(), in_array($code, [403, 404, 409, 422], true) ? $code : 422);
} catch (Throwable $e) {
    error_log('[institution/onboarding] ' . $e->getMessage());
    jsonError('Institution onboarding service is temporarily unavailable.', 503);
}
