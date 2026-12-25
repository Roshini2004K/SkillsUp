import { execFileSync } from 'node:child_process';
import { expect, test } from '@playwright/test';

const PHP_EXE = 'C:\\xampp\\php\\php.exe';
const HELPER = 'C:\\Users\\user\\.gemini\\antigravity\\brain\\9f1ee049-e2b3-42c0-b576-c10690b566c3\\scratch\\univ_mgmt_test_helper.php';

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

test.describe('University Management & University Profile E2E', () => {
  test('Full workflow: Listing, Search, Filters, Profile Navigation, 8 Tabs, Actions, Isolation & Permissions', async ({ browser, isMobile }) => {
    test.setTimeout(90000);
    const setup = runHelper(['setup_test_data']);
    const context = await browser.newContext({
      viewport: isMobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    });
    await injectSessionCookies(context, setup.saSession);

    const page = await context.newPage();
    const consoleErrors = [];
    const pageErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const openMenuIfMobile = async () => {
      if (isMobile) {
        const burger = page.getByRole('button', { name: 'Open portal navigation' });
        if (await burger.isVisible()) {
          await burger.click();
        }
      }
    };

    try {
      // 1. Open Super Admin -> Universities
      await page.goto('/admin?tab=universities', { waitUntil: 'networkidle' });
      await expect(page.getByRole('heading', { name: 'University Management' })).toBeVisible();
      await expect(
        page.getByText('Manage university partners, administrator accounts, onboarding, verification and programme activity.')
      ).toBeVisible();

      // Verify all 6 summary cards
      for (const label of [
        'Total Universities',
        'Active Partnerships',
        'Pending Verification',
        'Pending Onboarding',
        'Active Institution Admin Accounts',
        'Universities with Published Programmes',
      ]) {
        await expect(page.getByRole('button', { name: new RegExp(label) })).toBeVisible();
      }

      // 2. Search by name and email
      const searchInput = page.getByLabel('Search universities');
      await searchInput.fill(setup.univA.name);
      await page.getByRole('button', { name: 'Apply Filters' }).click();
      await expect(page.getByText(setup.univA.name).first()).toBeVisible();
      await expect(page.getByText(setup.univB.name)).toHaveCount(0);

      // Search by email
      await searchInput.fill(setup.univA.email);
      await page.getByRole('button', { name: 'Apply Filters' }).click();
      await expect(page.getByText(setup.univA.name).first()).toBeVisible();

      // Empty state check
      await searchInput.fill('nonexistent-university-xyz-99999');
      await page.getByRole('button', { name: 'Apply Filters' }).click();
      await expect(page.getByText('No universities match your filters')).toBeVisible();

      // 3. Reset Filters & Apply Filters
      await page.getByRole('button', { name: 'Reset Filters' }).click();
      await expect(page.getByText(setup.univA.name).first()).toBeVisible();

      await page.selectOption('#univ-filter-datatype', 'sample');
      await expect(page.getByText('Aldenbrook University').first()).toBeVisible();
      await page.selectOption('#univ-filter-datatype', 'real');
      await expect(page.getByText(setup.univA.name).first()).toBeVisible();
      await page.getByRole('button', { name: 'Reset Filters' }).click();

      // 4. Click university and verify navigation to /admin/universities/:universityId
      await searchInput.fill(setup.univA.name);
      await page.getByRole('button', { name: 'Apply Filters' }).click();
      // Clicking overflow menu -> Edit University must NOT trigger row navigation
      await page.getByRole('button', { name: `Actions for ${setup.univA.name}` }).first().click();
      await page.getByRole('menuitem', { name: 'Edit University' }).click();
      await expect(page.getByRole('heading', { name: 'Edit Partner University' })).toBeVisible();
      await expect(page).toHaveURL(/\/admin\?tab=universities/);

      await page.getByRole('button', { name: 'View Profile' }).first().click();
      await page.waitForURL(new RegExp(`/admin/universities/${setup.univA.id}$`));
      await expect(page.getByRole('heading', { name: setup.univA.name, exact: true })).toBeVisible();

      // 5. Refresh profile URL and verify same university still loads
      await page.reload({ waitUntil: 'networkidle' });
      await expect(page.getByRole('heading', { name: setup.univA.name, exact: true })).toBeVisible();
      await expect(page.getByText(setup.univA.id).first()).toBeVisible();

      // 6. Open every profile tab
      // Tab 1: Overview
      await expect(page.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
      await expect(page.getByText('Verification & Onboarding Progress')).toBeVisible();

      // Tab 2: University Information
      await page.getByRole('tab', { name: 'University Information' }).click();
      await expect(page.getByText('Identity & Contact')).toBeVisible();

      // Tab 3: Institution Administrators + Create Admin & Resend Invite
      await page.getByRole('tab', { name: 'Institution Administrators' }).click();
      await page.getByRole('button', { name: /Create & Invite Administrator/ }).click();
      const inviteEmail = `pw-new-ia-${setup.suffix}@example.edu`;
      const uniquePhone = `+91 9${String(Math.floor(100000000 + Math.random() * 899999999))}`;
      await page.fill('#ia-fullname', 'PW New Admin');
      await page.fill('#ia-email', inviteEmail);
      await page.fill('#ia-phone', uniquePhone);
      await page.getByRole('button', { name: 'Create Administrator & Send Invitation' }).click();
      await expect(page.getByText('PW New Admin').first()).toBeVisible({ timeout: 20000 });
      await expect(page.getByText(inviteEmail).first()).toBeVisible();

      // Resend invite (no duplicate created)
      await page.getByRole('button', { name: 'Resend Invite' }).first().click();
      await expect(page.getByText(/Invitation resent|Invitation/i).first()).toBeVisible({ timeout: 20000 });
      await expect(page.getByText('PW New Admin')).toHaveCount(1);

      // Tab 4: Onboarding & Verification + Approve Document
      await page.getByRole('tab', { name: 'Onboarding & Verification' }).click();
      await expect(page.getByText('alpha_reg.pdf').first()).toBeVisible();
      await page.getByRole('button', { name: 'Approve' }).first().click();
      await page.getByRole('button', { name: 'Confirm Decision' }).click();
      await expect(page.getByText('Verified').first()).toBeVisible();

      // Tab 5: Programmes & Offerings + Review & Approve Programme + Cross-univ isolation
      await page.getByRole('tab', { name: 'Programmes & Offerings' }).click();
      await expect(page.getByText(setup.univA.courseTitle).first()).toBeVisible();
      await expect(page.getByText(setup.univB.courseTitle)).toHaveCount(0);
      await page.getByRole('button', { name: 'Approve' }).first().click();
      await page.getByRole('button', { name: 'Save Review' }).click();
      await expect(page.locator('table .sp-status-pill', { hasText: 'Approved' }).first()).toBeVisible({ timeout: 20000 });

      // Tab 6: Candidate Applications + Recommendation vs Final Decision
      await page.getByRole('tab', { name: 'Candidate Applications' }).click();
      await expect(page.getByText(setup.univA.appRef).first()).toBeVisible();
      await expect(page.locator('table .sp-status-pill', { hasText: 'Recommend Approve' }).first()).toBeVisible();
      await page.getByRole('button', { name: 'Final Decision' }).first().click();
      await page.selectOption('#app-final-status', 'approved');
      await page.fill('#app-final-note', 'Approved by Super Admin in E2E test');
      await page.getByRole('button', { name: 'Save Final Decision' }).click();
      await expect(page.locator('table .sp-status-pill', { hasText: 'Approved' }).first()).toBeVisible({ timeout: 20000 });

      // Tab 7: Enrolments
      await page.getByRole('tab', { name: 'Enrolments' }).click();
      await expect(page.getByText(setup.univA.enrNum).first()).toBeVisible();

      // Tab 8: Activity & History
      await page.getByRole('tab', { name: 'Activity & History' }).click();
      await expect(page.getByRole('heading', { name: /Activity & History/ })).toBeVisible();

      // Tablet viewport check
      if (!isMobile) {
        await page.setViewportSize({ width: 768, height: 1024 });
        await page.getByRole('button', { name: 'Return to Universities' }).click();
        await page.waitForURL(/\/admin\?tab=universities/);
        await expect(page.getByRole('heading', { name: 'University Management' })).toBeVisible();
      }

      // Ensure zero console errors across normal workflow before intentional 500 simulation
      expect(consoleErrors).toEqual([]);

      // API Error State check
      await page.route('**/api/admin/universities.php*', (route) => {
        if (route.request().url().includes('id=')) {
          route.fulfill({
            status: 500,
            contentType: 'application/json',
            body: JSON.stringify({ success: false, message: 'Simulated university profile error' }),
          });
        } else {
          route.continue();
        }
      });
      await page.goto(`/admin/universities/${setup.univA.id}`, { waitUntil: 'networkidle' });
      await expect(page.getByText('Simulated university profile error')).toBeVisible();

      // 15. Verify Institution Admin permissions separately (cannot access /api/admin/universities.php)
      const iaContext = await browser.newContext();
      await injectSessionCookies(iaContext, setup.iaSession);
      const iaPage = await iaContext.newPage();
      const iaRes = await iaPage.request.get('/api/admin/universities.php');
      expect([401, 403]).toContain(iaRes.status());
      await iaPage.goto(`/admin/universities/${setup.univA.id}`, { waitUntil: 'networkidle' });
      await iaPage.waitForURL(/\/(institution|admin\/login)/);
      await iaContext.close();

      expect(pageErrors).toEqual([]);
    } finally {
      await context.close();
      runHelper(['cleanup_test_data', JSON.stringify(setup)]);
    }
  });
});
