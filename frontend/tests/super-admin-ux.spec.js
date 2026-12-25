import { execFileSync } from 'node:child_process';
import { expect, test } from '@playwright/test';

const PHP_EXE = 'C:\\xampp\\php\\php.exe';
const HELPER = 'C:\\Users\\user\\.gemini\\antigravity\\brain\\666ba0c1-816d-4b23-9e9d-935574e1f2d4\\scratch\\admin_ux_helper.php';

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

test.describe('Super Admin Dashboard UX, Organisation & Filtering', () => {
  test('Navigation, Overview KPIs, Universities, Invitations, Verification, Applications & Theme', async ({ browser, isMobile }) => {
    const minted = runHelper(['mint_super_admin']);
    const context = await browser.newContext({
      viewport: isMobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    });
    await injectSessionCookies(context, minted.session);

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
      await page.goto('/admin', { waitUntil: 'networkidle' });
      await expect(page.getByRole('heading', { name: 'Platform Command Center' })).toBeVisible();

      // 1. Overview KPI cards
      for (const label of [
        'Total Universities',
        'Verified Universities',
        'Pending Verification',
        'Active Institution Admins',
        'Total Applications',
        'Applications Awaiting Review',
        'Successful Payments',
        'Enrolled Candidates',
      ]) {
        await expect(page.getByText(label, { exact: true }).first()).toBeVisible();
      }

      // 2. Universities section
      await openMenuIfMobile();
      await page.getByRole('button', { name: /Universities/ }).first().click();
      await expect(page.getByLabel('Search universities')).toBeVisible();
      await expect(page.locator('#univ-filter-country')).toBeVisible();
      await expect(page.locator('#univ-filter-partnership')).toBeVisible();
      await expect(page.locator('#univ-filter-verification')).toBeVisible();
      await expect(page.locator('#univ-filter-active')).toBeVisible();
      await expect(page.locator('#univ-filter-sort')).toBeVisible();

      // 3. Institution Admin Accounts & Invitations section
      await openMenuIfMobile();
      await page.getByRole('button', { name: /Institution Admin Accounts & Invitations/ }).first().click();
      await expect(page.getByRole('heading', { name: /Partner Invitations/ })).toBeVisible();
      await expect(page.getByLabel('Search invitations')).toBeVisible();
      await expect(page.locator('#pi-filter-status')).toBeVisible();

      // 4. University Verification section
      await openMenuIfMobile();
      await page.getByRole('button', { name: /University Verification/ }).first().click();
      await expect(page.getByRole('heading', { name: /University Verification/ })).toBeVisible();
      await expect(page.locator('#ver-filter-class')).toBeVisible();

      // 5. Candidate Applications section
      await openMenuIfMobile();
      await page.getByRole('button', { name: /Candidate Applications/ }).first().click();
      await expect(page.getByLabel('Search candidate applications')).toBeVisible();
      await expect(page.locator('#adm-filter-univ')).toBeVisible();
      await expect(page.locator('#adm-filter-prog')).toBeVisible();
      await expect(page.locator('#adm-filter-field')).toBeVisible();
      await expect(page.locator('#adm-filter-level')).toBeVisible();
      await expect(page.locator('#adm-filter-status')).toBeVisible();
      await expect(page.locator('#adm-filter-payment')).toBeVisible();
      await expect(page.locator('#adm-filter-enrolment')).toBeVisible();

      // 6. Programme Approvals section (with subtabs)
      await openMenuIfMobile();
      await page.getByRole('button', { name: /Programme Approvals/ }).first().click();
      await expect(page.getByRole('tab', { name: /Programmes/ })).toBeVisible();
      await expect(page.getByRole('tab', { name: /Intakes & Offerings/ })).toBeVisible();

      // 7. Payments & Receipts section (with subtabs)
      await openMenuIfMobile();
      await page.getByRole('button', { name: /Payments & Receipts/ }).first().click();
      await expect(page.getByRole('tab', { name: /Payments/ })).toBeVisible();
      await expect(page.getByRole('tab', { name: /Receipts/ })).toBeVisible();

      // 7b. Enrolments section
      await openMenuIfMobile();
      await page.getByRole('button', { name: /^Enrolments/ }).first().click();
      await expect(page.getByRole('heading', { name: 'Confirmed Enrolments' })).toBeVisible();

      // 8. Reports section
      await openMenuIfMobile();
      await page.getByRole('button', { name: /^Reports/ }).first().click();
      await expect(page.getByRole('heading', { name: 'Candidate Statistics' })).toBeVisible();

      // 9. Admin Security / Settings section
      await openMenuIfMobile();
      await page.getByRole('button', { name: /Admin Security \/ Settings/ }).first().click();
      await expect(page.getByRole('heading', { name: /Administrator Security/ })).toBeVisible();

      // 10. Dark/Light Theme toggle
      const portalWrap = page.locator('.sp-portal-wrap');
      const initialTheme = await portalWrap.getAttribute('data-theme');
      const nextThemeBtn = page.getByRole('button', {
        name: initialTheme === 'dark' ? /Light/i : /Dark/i,
      });
      if (await nextThemeBtn.count()) {
        await nextThemeBtn.first().click();
        const toggledTheme = await portalWrap.getAttribute('data-theme');
        expect(toggledTheme).not.toBe(initialTheme);
      }

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    } finally {
      await context.close();
      runHelper(['revoke_token', String(minted.session.tokenId)]);
    }
  });
});
