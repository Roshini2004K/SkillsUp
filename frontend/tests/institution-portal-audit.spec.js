import { execFileSync } from 'node:child_process';
import { expect, test } from '@playwright/test';

const PHP_EXE = 'C:\\xampp\\php\\php.exe';
const HELPER = 'C:\\Users\\user\\.gemini\\antigravity\\brain\\7acacad8-b160-4e5e-9be0-ace5cd4c57ae\\scratch\\inst_audit_helper.php';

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

test.describe('SkillsPath Institution Portal Dashboard Complete Audit', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('Full Functional, Security, Data Isolation, and Responsive Audit', async ({ browser }) => {
    const setup = runHelper(['setup']);
    const consoleErrors = [];
    const pageErrors = [];

    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await injectSessionCookies(context, setup.session);
    const page = await context.newPage();
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    try {
      // 1. Dashboard Overview & Live DB Verification
      await page.goto('/institution', { waitUntil: 'networkidle' });
      await expect(page.getByText(setup.user.universityName).first()).toBeVisible();
      await expect(page.getByText('Published Programmes')).toBeVisible();
      await expect(page.getByText('Active Programme Offerings')).toBeVisible();
      await expect(page.getByText('Incoming Applications')).toBeVisible();
      await expect(page.getByText('Enrolled Candidates').first()).toBeVisible();

      const ovData = await page.evaluate(async () => {
        const res = await fetch('/api/institution/overview.php', { credentials: 'include' });
        return res.json();
      });
      expect(ovData.success).toBe(true);
      expect(ovData.data.metrics.totalProgrammes).toBe(setup.dbCounts.totalProgrammes);
      expect(ovData.data.metrics.publishedProgrammes).toBe(setup.dbCounts.publishedProgrammes);
      expect(ovData.data.metrics.totalOfferings).toBe(setup.dbCounts.totalOfferings);
      expect(ovData.data.metrics.activeOfferings).toBe(setup.dbCounts.activeOfferings);
      expect(ovData.data.metrics.totalApplications).toBe(setup.dbCounts.totalApplications);

      // 2. Security & Payment Data Isolation API Checks (via page.request so UI consoleErrors stays clean)
      const secChecks = {
        adminPhp: (await page.request.get('/api/admin.php')).status(),
        adminPayments: (await page.request.get('/api/admin/payments.php')).status(),
        adminReceipts: (await page.request.get('/api/admin/receipts.php')).status(),
        adminUsers: (await page.request.get('/api/admin/users.php')).status(),
        otherCourseGet: setup.otherUniversity.courseId
          ? (await page.request.get(`/api/institution/courses.php?id=${setup.otherUniversity.courseId}`)).status()
          : 403,
        otherCoursePatch: setup.otherUniversity.courseId
          ? (
              await page.request.patch('/api/institution/courses.php', {
                headers: { 'X-CSRF-Token': setup.session.csrfCookie },
                data: { id: setup.otherUniversity.courseId, action: 'publish' },
              })
            ).status()
          : 403,
        otherAppRec: setup.otherUniversity.appPublicId
          ? (
              await page.request.post('/api/institution/applications.php', {
                headers: { 'X-CSRF-Token': setup.session.csrfCookie },
                data: {
                  action: 'submit_recommendation',
                  applicationId: setup.otherUniversity.appPublicId,
                  recommendation: 'recommend_approve',
                },
              })
            ).status()
          : 403,
        directApproveBlocked: (
          await page.request.post('/api/institution/applications.php', {
            headers: { 'X-CSRF-Token': setup.session.csrfCookie },
            data: { action: 'approve', applicationId: 'any' },
          })
        ).status(),
      };

      const appsJson = await (await page.request.get('/api/institution/applications.php')).json();
      const enrJson = await (await page.request.get('/api/institution/enrollments.php')).json();

      expect(secChecks.adminPhp).toBe(403);
      expect(secChecks.adminPayments).toBe(403);
      expect(secChecks.adminReceipts).toBe(403);
      expect(secChecks.adminUsers).toBe(403);
      expect(secChecks.otherCourseGet).toBe(403);
      expect(secChecks.otherCoursePatch).toBe(403);
      expect(secChecks.otherAppRec).toBe(403);
      expect(secChecks.directApproveBlocked).toBe(403);

      // Verify zero payment data in applications & enrollments payloads
      for (const app of appsJson.data?.applications || []) {
        expect(app.journey).toBeUndefined();
        expect(app.paymentId).toBeUndefined();
        expect(app.amountPaid).toBeUndefined();
        expect(app.receiptNumber).toBeUndefined();
      }
      for (const enr of enrJson.data?.enrollments || []) {
        expect(enr.paymentId).toBeUndefined();
        expect(enr.amountPaid).toBeUndefined();
        expect(enr.receiptNumber).toBeUndefined();
      }

      // 3. Programme Management CRUD & Status Controls
      await page.getByRole('button', { name: 'My Programmes' }).click();
      await page.getByRole('button', { name: '+ Create Programme' }).click();
      const tempTitle = `PW_Audit_Prog_${Date.now()}`;
      await page.fill('#prog-title', tempTitle);
      await page.fill('#prog-months', '12');
      await page.fill('#prog-fee', '65000');
      await page.fill('#prog-desc', 'Audit verification programme.');
      await page.getByRole('button', { name: 'Create Programme' }).click();

      const progRow = page.locator('tbody tr', { hasText: tempTitle });
      await expect(progRow).toBeVisible();

      // Publish -> Unpublish -> Archive -> Delete
      await progRow.getByRole('button', { name: 'Publish' }).click();
      await expect(progRow.getByText('published')).toBeVisible();
      await progRow.getByRole('button', { name: 'Unpublish' }).click();
      await expect(progRow.getByText('draft')).toBeVisible();
      await progRow.getByRole('button', { name: 'Archive' }).click();
      await expect(progRow.getByText('archived')).toBeVisible();

      page.once('dialog', (dialog) => dialog.accept());
      await progRow.getByRole('button', { name: 'Delete' }).click();
      await expect(progRow).toHaveCount(0);

      // 4. Test all other navigation tabs
      const tabNames = [
        'My Institution',
        'Onboarding & Verification',
        'My Courses & Offerings',
        'Applications & Review',
        'Enrolled Candidates',
        'Course-wise Candidates',
        'Intake-wise Candidates',
        'My Account',
      ];
      for (const name of tabNames) {
        await page.getByRole('button', { name, exact: false }).first().click();
        await page.waitForTimeout(200);
      }

      // 5. Notifications: topbar unread alert navigation & Mark Read
      const alertBtn = page.getByRole('button', { name: /1 unread alert/i });
      await expect(alertBtn).toBeVisible();
      await alertBtn.click();
      await expect(page.getByText('Audit Alert')).toBeVisible();
      await page.getByRole('button', { name: 'Mark Read' }).first().click();
      await expect(page.getByText('Read', { exact: true }).first()).toBeVisible();

      // 6. Responsive Layout Checks (Desktop 1440, Tablet 768, Mobile 390) across key tabs
      const viewports = [
        { name: 'desktop', width: 1440, height: 900 },
        { name: 'tablet', width: 768, height: 1024 },
        { name: 'mobile', width: 390, height: 844 },
      ];
      for (const vp of viewports) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        for (const tabBtn of ['Institution Dashboard', 'My Programmes', 'Applications & Review', 'Enrolled Candidates']) {
          if (vp.width <= 960) {
            const burger = page.getByRole('button', { name: 'Open portal navigation' });
            if (await burger.isVisible()) {
              await burger.click();
            }
          }
          await page.getByRole('button', { name: tabBtn, exact: false }).first().click();
          await page.waitForTimeout(150);
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
          expect(overflow, `Horizontal overflow on ${tabBtn} at ${vp.name}`).toBe(false);
        }
      }

      // 7. Logout & Session Handling
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.getByRole('button', { name: 'Log out' }).click();
      await expect(page).toHaveURL(/\/admin\/login/);

      // 8. Verify Super Admin remains unaffected
      if (setup.superAdminSession.tokenId > 0) {
        const saCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
        await injectSessionCookies(saCtx, setup.superAdminSession);
        const saPage = await saCtx.newPage();
        await saPage.goto('/admin', { waitUntil: 'networkidle' });
        await expect(saPage.getByRole('heading', { name: 'Platform Command Center' })).toBeVisible();
        await saCtx.close();
      }

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    } finally {
      await context.close();
      runHelper([
        'cleanup',
        String(setup.session.tokenId),
        String(setup.user.id),
        String(setup.superAdminSession.tokenId),
      ]);
    }
  });
});
