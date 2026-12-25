<?php

declare(strict_types=1);

require_once __DIR__ . '/AuditLogModel.php';
require_once __DIR__ . '/../helpers/mailer.php';

class NotificationPreferenceModel
{
    public static function defaults(): array
    {
        return [
            'inAppEnabled' => true,
            'emailEnabled' => false,
            'appProgressInApp' => true,
            'appProgressEmail' => false,
            'docRequestsInApp' => true,
            'docRequestsEmail' => false,
            'decisionsInApp' => true,
            'decisionsEmail' => false,
            'paymentsInApp' => true,       // Mandatory
            'paymentsEmail' => true,       // Mandatory
            'enrolmentsInApp' => true,
            'enrolmentsEmail' => false,
            'announcementsInApp' => true,
            'announcementsEmail' => false,
            'securityAlertsInApp' => true, // Mandatory
            'securityAlertsEmail' => true, // Mandatory
        ];
    }

    public static function formatRow(?array $row): array
    {
        $def = self::defaults();
        if (!$row) {
            return array_merge($def, [
                'smtpConfigured' => Mailer::isConfigured(),
                'updatedAt' => null,
            ]);
        }

        return [
            'inAppEnabled' => !empty($row['in_app_enabled']),
            'emailEnabled' => !empty($row['email_enabled']),
            'appProgressInApp' => !empty($row['app_progress_in_app']),
            'appProgressEmail' => !empty($row['app_progress_email']),
            'docRequestsInApp' => !empty($row['doc_requests_in_app']),
            'docRequestsEmail' => !empty($row['doc_requests_email']),
            'decisionsInApp' => true, // Critical admission decisions cannot be silenced in-app
            'decisionsEmail' => !empty($row['decisions_email']),
            'paymentsInApp' => true,  // Mandatory financial/receipt notices
            'paymentsEmail' => true,  // Mandatory financial/receipt notices
            'enrolmentsInApp' => !empty($row['enrolments_in_app']),
            'enrolmentsEmail' => !empty($row['enrolments_email']),
            'announcementsInApp' => !empty($row['announcements_in_app']),
            'announcementsEmail' => !empty($row['announcements_email']),
            'securityAlertsInApp' => true, // Mandatory security alerts
            'securityAlertsEmail' => true, // Mandatory security alerts
            'smtpConfigured' => false,
            'updatedAt' => !empty($row['updated_at'])
                ? gmdate('c', strtotime((string) $row['updated_at']) ?: time())
                : null,
        ];
    }

    public static function getForUser(PDO $pdo, int $userId): array
    {
        $stmt = $pdo->prepare('SELECT * FROM notification_preferences WHERE user_id = :uid LIMIT 1');
        $stmt->execute([':uid' => $userId]);
        $row = $stmt->fetch();
        return self::formatRow($row ?: null);
    }

    public static function updateForUser(PDO $pdo, int $userId, array $input): array
    {
        $current = self::getForUser($pdo, $userId);
        $boolVal = static fn(string $key) => array_key_exists($key, $input)
            ? (!empty($input[$key]) ? 1 : 0)
            : (!empty($current[$key]) ? 1 : 0);

        $stmt = $pdo->prepare(
            'INSERT INTO notification_preferences (
                user_id, in_app_enabled, email_enabled,
                app_progress_in_app, app_progress_email,
                doc_requests_in_app, doc_requests_email,
                decisions_in_app, decisions_email,
                payments_in_app, payments_email,
                enrolments_in_app, enrolments_email,
                announcements_in_app, announcements_email,
                security_alerts_in_app, security_alerts_email
             ) VALUES (
                :uid, :in_app, :email_en,
                :ap_ia, :ap_em,
                :dr_ia, :dr_em,
                1, :dec_em,
                1, 1,
                :enr_ia, :enr_em,
                :ann_ia, :ann_em,
                1, 1
             )
             ON DUPLICATE KEY UPDATE
                in_app_enabled = VALUES(in_app_enabled),
                email_enabled = VALUES(email_enabled),
                app_progress_in_app = VALUES(app_progress_in_app),
                app_progress_email = VALUES(app_progress_email),
                doc_requests_in_app = VALUES(doc_requests_in_app),
                doc_requests_email = VALUES(doc_requests_email),
                decisions_in_app = 1,
                decisions_email = VALUES(decisions_email),
                payments_in_app = 1,
                payments_email = 1,
                enrolments_in_app = VALUES(enrolments_in_app),
                enrolments_email = VALUES(enrolments_email),
                announcements_in_app = VALUES(announcements_in_app),
                announcements_email = VALUES(announcements_email),
                security_alerts_in_app = 1,
                security_alerts_email = 1'
        );

        $stmt->execute([
            ':uid' => $userId,
            ':in_app' => $boolVal('inAppEnabled'),
            ':email_en' => $boolVal('emailEnabled'),
            ':ap_ia' => $boolVal('appProgressInApp'),
            ':ap_em' => $boolVal('appProgressEmail'),
            ':dr_ia' => $boolVal('docRequestsInApp'),
            ':dr_em' => $boolVal('docRequestsEmail'),
            ':dec_em' => $boolVal('decisionsEmail'),
            ':enr_ia' => $boolVal('enrolmentsInApp'),
            ':enr_em' => $boolVal('enrolmentsEmail'),
            ':ann_ia' => $boolVal('announcementsInApp'),
            ':ann_em' => $boolVal('announcementsEmail'),
        ]);

        AuditLogModel::record(
            $pdo,
            'user.notification_preferences_updated',
            'success',
            $userId,
            null,
            null,
            'notification_preferences',
            (string) $userId
        );

        return self::getForUser($pdo, $userId);
    }
}
