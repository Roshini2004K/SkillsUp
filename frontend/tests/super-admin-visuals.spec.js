import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const PHP_EXE = 'C:\\xampp\\php\\php.exe';
const HELPER = 'C:\\Users\\user\\.gemini\\antigravity\\brain\\666ba0c1-816d-4b23-9e9d-935574e1f2d4\\scratch\\admin_ux_helper.php';
const SCREENSHOT_DIR = 'C:\\Users\\user\\.gemini\\antigravity\\brain\\8e8fe549-234a-4677-9f8d-70eca8f73d05';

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

test.describe('Super Admin Visualisations, Tables, Menus & Responsive Audit', () => {
  test('Dashboard charts vs API, empty states, all Super Admin pages responsive & screenshots', async ({ browser, isMobile }) => {
    test.setTimeout(90000);
    const minted = runHelper(['mint_super_admin']);
    const context = await browser.newContext({
      viewport: isMobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    });
    await injectSessionCookies(context, minted.session);

    const page = await context.newPage();
    const consoleErrors = [];
    const pageErrors = [];
    const apiFailures = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('response', (res) => {
      if (res.url().includes('/api/') && res.status() >= 500) {
        apiFailures.push(`${res.status()} ${res.url()}`);
      }
    });

    const openMenuIfMobile = async () => {
      if (isMobile) {
        const burger = page.getByRole('button', { name: 'Open portal navigation' });
        if (await burger.isVisible()) {
          await burger.click();
        }
      }
    };

    const assertNoHorizontalOverflow = async (label) => {
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
      expect(overflow, `Horizontal overflow detected on ${label}`).toBe(false);
    };

    try {
      // Capture live dashboard API response and load /admin
      const [dashRes] = await Promise.all([
        page.waitForResponse((r) => r.url().includes('/api/admin.php') && r.status() === 200),
        page.goto('/admin', { waitUntil: 'networkidle' }),
      ]);
      const dashJson = await dashRes.json();
      const dashData = dashJson?.data || {};

      await expect(page.getByRole('heading', { name: 'Platform Command Center' })).toBeVisible();

      // Verify all 5 visualisations + Recent Activity table
      for (const heading of [
        'University Partnership Status',
        'University Verification Progress',
        'Programme Approval Pipeline',
        'Candidate Application Overview',
        'Enrolment Overview',
        'Recent Administrative & Security Activity',
      ]) {
        await expect(page.getByRole('heading', { name: heading })).toBeVisible();
      }

      // Verify chart totals match actual API data
      const pBreakdown = dashData.partnershipStatusBreakdown || {};
      const expectedTotalUniv =
        (pBreakdown.active || 0) +
        (pBreakdown.provisional || 0) +
        (pBreakdown.paused || 0) +
        (pBreakdown.archived || 0);
      if (expectedTotalUniv > 0) {
        const partnershipSection = page.locator('section', { has: page.locator('#chart-partnership-status') });
        await expect(partnershipSection.locator('svg text', { hasText: String(expectedTotalUniv) }).first()).toBeVisible();
      }

      await assertNoHorizontalOverflow('Dashboard');
      if (!isMobile) {
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'sa-dashboard.png'), fullPage: true });
        await page.setViewportSize({ width: 1920, height: 1080 });
        await assertNoHorizontalOverflow('Dashboard 1920px');
        await page.setViewportSize({ width: 768, height: 1024 });
        await assertNoHorizontalOverflow('Dashboard 768px');
        await page.setViewportSize({ width: 1440, height: 900 });
      }

      // Universities 7-column table + overflow menu + screenshot
      await openMenuIfMobile();
      await page.getByRole('button', { name: /Universities/ }).first().click();
      await expect(page.getByRole('heading', { name: 'University Management' })).toBeVisible({ timeout: 15000 });
      if (!isMobile) {
        await expect(page.locator('.sp-univ-table')).toBeVisible();
        const headers = await page.locator('.sp-univ-table thead th').allTextContents();
        expect(headers.map((h) => h.trim())).toEqual([
          'University Name',
          'Country',
          'Partnership Status',
          'Verification Status',
          'Institution Admin Status',
          'Published Programmes',
          'Actions',
        ]);
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'sa-universities.png'), fullPage: true });
      }
      await assertNoHorizontalOverflow('Universities');

      // Open overflow menu on first university row
      const firstKebab = page.locator('.sp-admin-kebab-btn').first();
      if (await firstKebab.isVisible()) {
        await firstKebab.click();
        await expect(page.getByRole('menu')).toBeVisible();
        await expect(page.getByRole('menuitem', { name: 'Edit University' })).toBeVisible();
        await expect(page.getByRole('menuitem', { name: 'Manage Administrators' })).toBeVisible();
        await expect(page.getByRole('menuitem', { name: 'Review Verification' })).toBeVisible();
        await page.keyboard.press('Escape');
      }

      // University Profile screenshot
      const viewProfileBtn = page.getByRole('button', { name: 'View Profile' }).first();
      if (await viewProfileBtn.isVisible()) {
        await viewProfileBtn.click();
        await expect(page.getByRole('tab', { name: 'Overview' })).toBeVisible();
        await assertNoHorizontalOverflow('University Profile');
        if (!isMobile) {
          await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'sa-university-profile.png'), fullPage: true });
        }
        await page.getByRole('button', { name: 'Return to Universities' }).click();
        await expect(page.getByRole('heading', { name: 'University Management' })).toBeVisible({ timeout: 15000 });
      }

      // Partner Invitations 7-column table + overflow menu + modal + screenshot
      await openMenuIfMobile();
      await page.getByRole('button', { name: /Institution Admin Accounts & Invitations/ }).first().click();
      await expect(page.getByRole('heading', { name: /Partner Invitations/ })).toBeVisible();
      if (!isMobile) {
        await expect(page.locator('.sp-admin-desktop-table .sp-table')).toBeVisible();
        const piHeaders = await page.locator('.sp-admin-desktop-table thead th').allTextContents();
        expect(piHeaders.map((h) => h.trim())).toEqual([
          'University',
          'Administrator',
          'Email',
          'Invitation Status',
          'Email Delivery',
          'Invitation Date',
          'Actions',
        ]);
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'sa-partner-invitations.png'), fullPage: true });
      }
      await assertNoHorizontalOverflow('Partner Invitations');

      const piKebab = page.locator('.sp-admin-kebab-btn').first();
      if (await piKebab.isVisible()) {
        await piKebab.click();
        await expect(page.getByRole('menuitem', { name: 'View Details' })).toBeVisible();
        await page.getByRole('menuitem', { name: 'View Details' }).click();
        await expect(page.getByRole('dialog')).toBeVisible();
        await page.keyboard.press('Escape');
      }

      // Check remaining Super Admin pages for responsive layout & zero horizontal overflow
      for (const navLabel of [
        /University Verification/,
        /Candidate Applications/,
        /Programme Approvals/,
        /Payments & Receipts/,
        /^Enrolments/,
        /Reports/,
        /Security/,
      ]) {
        await openMenuIfMobile();
        await page.getByRole('button', { name: navLabel }).first().click();
        await assertNoHorizontalOverflow(`Tab ${navLabel.toString()}`);
      }

      // Verify university-level isolation across all universities via API
      const univListRes = await page.request.get('/api/admin/universities.php');
      expect(univListRes.status()).toBe(200);
      const univListJson = await univListRes.json();
      const allUnivs = univListJson?.data?.universities || [];
      for (const u of allUnivs) {
        const detRes = await page.request.get(`/api/admin/universities.php?id=${encodeURIComponent(u.id)}`);
        expect(detRes.status()).toBe(200);
        const detJson = await detRes.json();
        const detAdmins = detJson?.data?.institutionAdmins || [];
        for (const adm of detAdmins) {
          expect(adm.universityId).toBe(u.id);
        }
      }

      // Verify Dashboard chart empty states when API returns zeroed breakdowns
      await page.route('**/api/admin.php*', (route) => {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: {
              metrics: {},
              partnershipStatusBreakdown: { active: 0, provisional: 0, paused: 0, archived: 0 },
              verificationProgressBreakdown: { not_submitted: 0, pending_review: 0, verified: 0, rejected: 0 },
              programmeApprovalBreakdown: { draft: 0, submitted_for_review: 0, under_review: 0, approved: 0, published: 0, rejected: 0 },
              applicationStatusBreakdown: {},
              enrolmentsByMonth: [],
              reports: {},
              pendingActions: { applicationsAwaitingReview: [], paymentsAwaitingVerification: [], pendingDocumentsCount: 0 },
              recentActivity: [],
            },
          }),
        });
      });
      await page.goto('/admin', { waitUntil: 'networkidle' });
      await expect(page.getByText('No partner universities yet')).toBeVisible();
      await expect(page.getByText('No verification records yet')).toBeVisible();
      await expect(page.getByText('No programmes created yet')).toBeVisible();
      await expect(page.getByText('No applications recorded yet')).toBeVisible();
      await expect(page.getByText('No confirmed enrolments yet')).toBeVisible();

      expect(apiFailures).toEqual([]);
      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    } finally {
      await context.close();
    }
  });
});
