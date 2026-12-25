import { execFileSync } from 'node:child_process';
import { expect, test } from '@playwright/test';

const PHP_EXE = 'C:\\xampp\\php\\php.exe';
const HELPER =
  'C:\\Users\\user\\.gemini\\antigravity\\brain\\1664c99a-b029-442d-bc6d-59d3587081f9\\scratch\\phase20_helper.php';

function runHelper(args) {
  const out = execFileSync(PHP_EXE, [HELPER, ...args], { encoding: 'utf8' });
  return JSON.parse(out.trim());
}

async function injectSessionCookies(context, session) {
  await context.addCookies([
    {
      name: 'skillsup_session',
      value: session.sessionCookie,
      domain: 'localhost',
      path: '/',
      httpOnly: true,
      sameSite: 'Lax',
    },
    {
      name: 'skillsup_csrf',
      value: session.csrfCookie,
      domain: 'localhost',
      path: '/',
      httpOnly: false,
      sameSite: 'Lax',
    },
  ]);
}

test.describe('Phase 20 — University Account Provisioning & Institution Portal E2E', () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test.setTimeout(90000);

  test('Full Lifecycle: Provisioning, Invite/Activation, 2FA Login, Isolation, and Portal Audit', async ({ browser }) => {
    const setup = runHelper(['setup']);
    const testEmail = `pw_inst_p20_${Date.now()}@example.com`;
    const testPassword = 'InstAdmin#2026!';
    const consoleErrors = [];
    const pageErrors = [];

    const saContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await injectSessionCookies(saContext, setup.superAdmin.session);
    const saPage = await saContext.newPage();
    saPage.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(`SA: ${msg.text()}`);
    });
    saPage.on('pageerror', (err) => pageErrors.push(`SA: ${err.message}`));

    try {
      // ------------------------------------------------------------------
      // 1. SUPER ADMIN PROVISIONING (INVITE, PENDING, RESEND, DUPLICATE)
      // ------------------------------------------------------------------
      await saPage.goto('/admin', { waitUntil: 'networkidle' });
      await expect(saPage.getByRole('heading', { name: 'Platform Command Center' })).toBeVisible();
      await saPage.getByRole('button', { name: 'Universities', exact: false }).first().click();

      // Verify all 5 universities are listed
      for (const uniName of [
        'Aldenbrook University',
        'Crestwood School of Business',
        'Harlow Institute of Technology',
        'Meridian Institute of Management',
        'Northbridge University',
      ]) {
        await expect(saPage.getByText(uniName).first()).toBeVisible();
      }

      // Navigate to Partner Invitations and open "+ Invite Institution Admin" -> "Send Activation Email" mode
      const burger = saPage.getByRole('button', { name: 'Open portal navigation' });
      if (await burger.isVisible()) await burger.click();
      await saPage.getByRole('button', { name: /Institution Admin Accounts & Invitations/ }).first().click();
      await saPage.getByRole('button', { name: '+ Invite Institution Admin' }).click();
      await saPage.getByRole('button', { name: 'Send Activation Email' }).click();

      await saPage.selectOption('#pi-univ', setup.univA.id);
      await saPage.fill('#pi-name', 'Dr. Phase20 Tester');
      await saPage.fill('#pi-email', testEmail);
      await saPage.fill('#pi-title', 'Dean of Online Studies');
      await saPage.getByRole('button', { name: 'Create & Send Invitation Email' }).click();

      // Verify invitation creation + SMTP delivery feedback & status in table
      await expect(
        saPage.getByText(/Invitation created and activation email sent|email delivery failed|SMTP is not configured/i).first()
      ).toBeVisible({ timeout: 25000 });
      const adminRow = saPage.locator('tbody tr', { hasText: testEmail });
      await expect(adminRow).toBeVisible();
      await expect(adminRow.getByText(/Invitation Pending|Email Sending Failed/)).toBeVisible();

      // Duplicate invitation prevention via API check
      const dupRes = await saPage.request.post('/api/admin/institution-admins.php', {
        headers: { 'X-CSRF-Token': setup.superAdmin.session.csrfCookie },
        data: {
          action: 'invite',
          universityId: setup.univA.id,
          fullName: 'Duplicate User',
          email: testEmail,
        },
      });
      expect(dupRes.status()).toBe(409);

      // Resend Invitation via overflow menu
      await saPage.getByRole('button', { name: 'Actions for Dr. Phase20 Tester' }).first().click();
      await saPage.getByRole('menuitem', { name: 'Resend Invitation' }).click();
      await expect(
        saPage.getByText(/Activation email re-sent|Invitation refreshed/i).first()
      ).toBeVisible({ timeout: 25000 });

      // Prepare known token for browser activation test (since SMTP is not configured)
      const prep = runHelper(['prepare_invite_token', testEmail]);
      expect(prep.originalHashLen).toBe(64);
      expect(prep.userStatus).toBe('pending_verification');

      // ------------------------------------------------------------------
      // 2. INVITATION & ACTIVATION FLOW (/institution-invite)
      // ------------------------------------------------------------------
      const instContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const instPage = await instContext.newPage();
      let ignoreExpected404 = true;
      instPage.on('console', (msg) => {
        if (msg.type() === 'error') {
          const text = msg.text();
          if (ignoreExpected404 && text.includes('404')) return;
          if (text.includes('401 (Unauthorized)') || text.includes('403 (Forbidden)')) return;
          consoleErrors.push(`INST: ${text}`);
        }
      });
      instPage.on('pageerror', (err) => pageErrors.push(`INST: ${err.message}`));

      try {
        // Invalid token check
        await instPage.goto('/institution-invite?token=invalid_token_1234567890', { waitUntil: 'networkidle' });
        await expect(instPage.getByRole('alert')).toContainText(/invitation link is invalid|invalid or has expired/i);
        ignoreExpected404 = false;

        // Valid token activation
        await instPage.goto(`/institution-invite?token=${prep.rawToken}`, { waitUntil: 'networkidle' });
        await expect(instPage.getByText(setup.univA.name)).toBeVisible();
        await expect(instPage.getByText('Dr. Phase20 Tester')).toBeVisible();

        await instPage.fill('#inv-pw', testPassword);
        await instPage.fill('#inv-pw2', testPassword);
        await instPage.getByRole('button', { name: 'Verify & Activate Account' }).click();

        await expect(instPage.getByText(/activated/i)).toBeVisible();
        await expect(instPage).toHaveURL(/\/admin\/login/, { timeout: 10000 });

        // Single-use check: reusing the same token must fail
        const reuseRes = await instPage.request.get(`/api/auth/institution-invite.php?token=${prep.rawToken}`);
        expect([404, 410]).toContain(reuseRes.status());

        // Verify Super Admin Partner Invitations table now shows "Account Active"
        await saPage.reload({ waitUntil: 'networkidle' });
        await saPage.getByRole('button', { name: /Institution Admin Accounts & Invitations/ }).first().click();
        const refreshedRow = saPage.locator('tbody tr', { hasText: testEmail });
        await expect(refreshedRow.getByText('Account Active', { exact: true })).toBeVisible();

        // ------------------------------------------------------------------
        // 3. LOGIN, 2FA ENROLLMENT, AND ROLE BOUNDARIES
        // ------------------------------------------------------------------
        // Candidate /login endpoint must reject Institution Admin
        const publicLoginRes = await instPage.request.post('/api/auth/login.php', {
          data: { email: testEmail, password: testPassword },
        });
        expect(publicLoginRes.status()).toBe(401);

        // Public /forgot-password must not issue reset for Institution Admin (returns generic 200, logs admin.public_reset_blocked)
        const forgotRes = await instPage.request.post('/api/auth/forgot-password.php', {
          data: { action: 'request', email: testEmail },
        });
        expect(forgotRes.status()).toBe(200);

        // Login on /admin/login
        await instPage.goto('/admin/login', { waitUntil: 'networkidle' });
        await instPage.fill('#admin-login-email', testEmail);
        await instPage.fill('#admin-login-password', testPassword);
        await instPage.getByRole('button', { name: /Continue/i }).click();

        // Should enter first-time TOTP 2FA enrollment
        await expect(instPage.getByRole('img', { name: /Authenticator TOTP setup QR code/i })).toBeVisible();
        const secretText = await instPage.locator('code').first().innerText();
        const totp = runHelper(['compute_totp', secretText.trim()]);
        await instPage.fill('#admin-2fa-code', totp.code);
        await instPage.getByRole('button', { name: 'Activate 2FA & Enter Admin Portal' }).click();

        // Recovery codes step -> Continue to Institution Portal
        await expect(instPage.getByText(/Two-factor authentication is now active/i)).toBeVisible();
        await instPage.getByRole('button', { name: /Continue to Portal/i }).click();
        await expect(instPage).toHaveURL(/\/institution/, { timeout: 10000 });

        // ------------------------------------------------------------------
        // 4. COMPLETE INSTITUTION PORTAL AUDIT & ISOLATION
        // ------------------------------------------------------------------
        await expect(instPage.getByText(setup.univA.name).first()).toBeVisible();

        // Cross-university & Super Admin API isolation checks
        expect((await instPage.request.get('/api/admin/dashboard.php')).status()).toBe(403);
        expect((await instPage.request.get('/api/admin/payments.php')).status()).toBe(403);
        expect((await instPage.request.get('/api/admin/receipts.php')).status()).toBe(403);
        expect((await instPage.request.get('/api/admin/institution-admins.php')).status()).toBe(403);
        if (setup.otherResources.courseId) {
          expect(
            (await instPage.request.get(`/api/institution/courses.php?id=${setup.otherResources.courseId}`)).status()
          ).toBe(403);
        }
        if (setup.otherResources.appPublicId) {
          const recOther = await instPage.request.post('/api/institution/applications.php', {
            headers: {
              'X-CSRF-Token': (await instContext.cookies()).find((c) => c.name === 'skillsup_csrf')?.value || '',
            },
            data: {
              action: 'submit_recommendation',
              applicationId: setup.otherResources.appPublicId,
              recommendation: 'recommend_approve',
            },
          });
          expect(recOther.status()).toBe(403);
        }

        // Direct approve/reject blocked (recommendation-only)
        const directApprove = await instPage.request.post('/api/institution/applications.php', {
          headers: {
            'X-CSRF-Token': (await instContext.cookies()).find((c) => c.name === 'skillsup_csrf')?.value || '',
          },
          data: { action: 'approve', applicationId: 'any' },
        });
        expect(directApprove.status()).toBe(403);

        // Verify zero payment fields in applications & enrollments
        const appsJson = await (await instPage.request.get('/api/institution/applications.php')).json();
        const enrJson = await (await instPage.request.get('/api/institution/enrollments.php')).json();
        for (const a of appsJson.data?.applications || []) {
          expect(a.paymentId).toBeUndefined();
          expect(a.amountPaid).toBeUndefined();
          expect(a.receiptNumber).toBeUndefined();
        }
        for (const e of enrJson.data?.enrollments || []) {
          expect(e.paymentId).toBeUndefined();
          expect(e.amountPaid).toBeUndefined();
          expect(e.receiptNumber).toBeUndefined();
        }

        // Navigate all Institution Portal tabs
        for (const tabLabel of [
          'My Institution',
          'Onboarding & Verification',
          'My Programmes',
          'My Courses & Offerings',
          'Applications & Review',
          'Enrolled Candidates',
          'Course-wise Candidates',
          'Intake-wise Candidates',
          'Notifications',
          'My Account',
        ]) {
          await instPage.getByRole('button', { name: tabLabel, exact: false }).first().click();
          await instPage.waitForTimeout(150);
        }

        // Programme CRUD test (Create -> Publish -> Unpublish -> Archive -> Delete)
        await instPage.getByRole('button', { name: 'My Programmes', exact: false }).first().click();
        await instPage.getByRole('button', { name: '+ Create Programme' }).click();
        const tempTitle = `PW_P20_Prog_${Date.now()}`;
        await instPage.fill('#prog-title', tempTitle);
        await instPage.fill('#prog-months', '12');
        await instPage.fill('#prog-fee', '55000');
        await instPage.fill('#prog-desc', 'Phase 20 audit programme.');
        await instPage.getByRole('button', { name: 'Create Programme' }).click();

        const progRow = instPage.locator('tbody tr', { hasText: tempTitle });
        await expect(progRow).toBeVisible();
        await progRow.getByRole('button', { name: 'Publish' }).click();
        await expect(progRow.getByText('published')).toBeVisible();
        await progRow.getByRole('button', { name: 'Unpublish' }).click();
        await expect(progRow.getByText('draft')).toBeVisible();
        await progRow.getByRole('button', { name: 'Archive' }).click();
        await expect(progRow.getByText('archived')).toBeVisible();
        instPage.once('dialog', (d) => d.accept());
        await progRow.getByRole('button', { name: 'Delete' }).click();
        await expect(progRow).toHaveCount(0);

        // Institution Admin cannot access /admin route
        await instPage.goto('/admin', { waitUntil: 'networkidle' });
        await expect(instPage).not.toHaveURL(/^http:\/\/localhost:\d+\/admin$/);

        // Self-service password change in My Account
        await instPage.goto('/institution?tab=account', { waitUntil: 'networkidle' });
        const newPassword = 'InstAdminNew#2026!';
        await instPage.fill('#admin-cur-pw', 'WrongPass999!');
        await instPage.fill('#admin-new-pw', newPassword);
        await instPage.fill('#admin-confirm-pw', newPassword);
        await instPage.getByRole('button', { name: 'Update Password' }).click();
        await expect(instPage.getByText(/Current password is incorrect/i)).toBeVisible();

        await instPage.fill('#admin-cur-pw', testPassword);
        await instPage.fill('#admin-new-pw', newPassword);
        await instPage.fill('#admin-confirm-pw', newPassword);
        await instPage.getByRole('button', { name: 'Update Password' }).click();
        await expect(instPage.getByText(/Password updated successfully/i)).toBeVisible();

        // Logout and verify login with new password + TOTP
        await instPage.getByRole('button', { name: 'Log out' }).click();
        await expect(instPage).toHaveURL(/\/admin\/login/);

        await instPage.fill('#admin-login-email', testEmail);
        await instPage.fill('#admin-login-password', newPassword);
        await instPage.getByRole('button', { name: /Continue/i }).click();
        await expect(instPage.locator('#admin-2fa-code')).toBeVisible();
        const totp2 = runHelper(['compute_totp', secretText.trim()]);
        await instPage.fill('#admin-2fa-code', totp2.code);
        await instPage.getByRole('button', { name: 'Verify & Sign In' }).click();
        await expect(instPage).toHaveURL(/\/institution/, { timeout: 10000 });

        await instPage.getByRole('button', { name: 'Log out' }).click();
        await expect(instPage).toHaveURL(/\/admin\/login/);

        // ------------------------------------------------------------------
        // 5. SUSPEND & REACTIVATE ACCOUNT CHECK
        // ------------------------------------------------------------------
        saPage.once('dialog', (d) => d.accept());
        await saPage.getByRole('button', { name: 'Actions for Dr. Phase20 Tester' }).first().click();
        await saPage.getByRole('menuitem', { name: 'Suspend Account' }).click();
        await expect(refreshedRow.getByText('Suspended', { exact: true })).toBeVisible();

        // Suspended account cannot log in
        const suspLoginRes = await instPage.request.post('/api/admin/auth.php', {
          data: { action: 'login', email: testEmail, password: testPassword },
        });
        expect(suspLoginRes.status()).toBe(401);

        // Reactivate
        saPage.once('dialog', (d) => d.accept());
        await saPage.getByRole('button', { name: 'Actions for Dr. Phase20 Tester' }).first().click();
        await saPage.getByRole('menuitem', { name: 'Reactivate Account' }).click();
        await expect(refreshedRow.getByText('Account Active', { exact: true })).toBeVisible();
      } finally {
        await instContext.close();
      }

      // ------------------------------------------------------------------
      // 6. CANDIDATE ISOLATION CHECK
      // ------------------------------------------------------------------
      const candContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await injectSessionCookies(candContext, setup.candidate.session);
      const candPage = await candContext.newPage();
      try {
        expect((await candPage.request.get('/api/institution/overview.php')).status()).toBe(403);
        expect((await candPage.request.get('/api/admin/institution-admins.php')).status()).toBe(403);
        await candPage.goto('/institution', { waitUntil: 'networkidle' });
        await expect(candPage).not.toHaveURL(/\/institution/);
      } finally {
        await candContext.close();
      }

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    } finally {
      await saContext.close();
      runHelper([
        'cleanup',
        String(setup.superAdmin.session.tokenId),
        String(setup.candidate.id),
        testEmail,
      ]);
    }
  });
});
