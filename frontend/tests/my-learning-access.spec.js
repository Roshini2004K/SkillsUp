import { test, expect } from '@playwright/test';

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
];

test.describe('Phase 12.5: My Learning & Programme Access', () => {
  test('Unauthenticated /student/courses and /student/learning/* redirect to /login and APIs enforce auth', async ({ page, request }) => {
    await page.goto('/student/courses', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/login/);

    await page.goto('/student/learning/global-mba-leadership', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/login/);

    const entRes = await request.get('/api/entitlements.php');
    expect(entRes.status()).toBe(401);

    const enrRes = await request.get('/api/enrollments.php');
    expect(enrRes.status()).toBe(401);

    const adminEntRes = await request.get('/api/admin/entitlements.php');
    expect(adminEntRes.status()).toBe(401);

    const adminPayRes = await request.get('/api/admin/payments.php');
    expect(adminPayRes.status()).toBe(401);
  });

  test('Enrolment/payment gating, My Learning overview & detail, error/retry, role restrictions, and responsive layout', async ({ page }) => {
    const consoleErrors = [];
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const ts = `${Date.now()}_${Math.floor(Math.random() * 900 + 100)}`;
    const email = `pw_learn_${ts}@example.com`;

    await page.goto('/register', { waitUntil: 'networkidle' });
    await page.fill('#reg-first-name', 'Learning');
    await page.fill('#reg-last-name', 'Tester');
    await page.fill('#reg-email', email);
    await page.fill('#reg-pass', 'Password123!');
    await page.fill('#reg-pass2', 'Password123!');
    await page.check('#reg-terms');
    await page.check('#reg-privacy');
    await page.getByRole('button', { name: /Create Account/i }).click();
    await expect(page).toHaveURL(/\/student/, { timeout: 15000 });

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    // Candidate cannot access Super Admin payment or entitlement endpoints
    const candAdminPayRes = await page.request.get('/api/admin/payments.php');
    expect(candAdminPayRes.status()).toBe(403);
    const candAdminEntRes = await page.request.get('/api/admin/entitlements.php');
    expect(candAdminEntRes.status()).toBe(403);

    // Candidate cannot access non-owned entitlement ID
    const missingEntRes = await page.request.get('/api/entitlements.php?id=ent-nonexistent-999');
    expect(missingEntRes.status()).toBe(404);

    // 1. Error & Retry + Empty State on /student/courses
    await page.route('**/api/entitlements.php*', async (route) => {
      await route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ success: false, message: 'Entitlements service unavailable' }),
      });
    });
    await page.goto('/student/courses', { waitUntil: 'networkidle' });
    await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible({ timeout: 10000 });

    await page.unroute('**/api/entitlements.php*');
    await page.getByRole('button', { name: 'Retry' }).click();
    await expect(page.getByText(/No enrolled programmes yet/i)).toBeVisible();

    // 2. Error & Retry + Blocked Access on /student/learning/:slug when unpaid/unenrolled
    await page.route('**/api/entitlements.php*', async (route) => {
      await route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ success: false, message: 'Unable to verify enrolment access' }),
      });
    });
    await page.goto('/student/learning/global-mba-leadership', { waitUntil: 'networkidle' });
    await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible({ timeout: 10000 });

    await page.unroute('**/api/entitlements.php*');
    await page.getByRole('button', { name: 'Retry' }).click();
    await expect(page.locator('[data-testid="learning-access-blocked"]')).toBeVisible();

    // 3. Blocked when entitlement exists but effectiveUnlocked is false (e.g. pending/suspended payment)
    await page.route('**/api/entitlements.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            entitlements: [
              {
                id: 'ent-blocked-1',
                courseSlug: 'global-mba-leadership',
                courseTitle: 'Global MBA in Leadership & Strategy',
                universityName: 'Northbridge Business School',
                programmeType: 'MBA',
                durationMonths: 24,
                enrollmentNumber: 'ENR-BLOCKED-01',
                entitlementStatus: 'suspended',
                effectiveUnlocked: false,
                enrolledAt: '2026-12-20T10:00:00Z',
              },
            ],
            count: 1,
          },
        }),
      });
    });
    await page.goto('/student/courses', { waitUntil: 'networkidle' });
    await expect(page.getByText(/No enrolled programmes yet/i)).toBeVisible();
    await page.goto('/student/learning/global-mba-leadership', { waitUntil: 'networkidle' });
    await expect(page.locator('[data-testid="learning-access-blocked"]')).toBeVisible();

    // 4. Unlocked when entitlement has successful payment and confirmed enrolment (effectiveUnlocked: true)
    await page.unroute('**/api/entitlements.php*');
    await page.route('**/api/entitlements.php*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            entitlements: [
              {
                id: 'ent-active-1',
                courseSlug: 'global-mba-leadership',
                courseTitle: 'Global MBA in Leadership & Strategy',
                universityName: 'Northbridge Business School',
                programmeType: 'MBA',
                durationMonths: 24,
                enrollmentNumber: 'ENR-2026-0001',
                intakeLabel: 'Jan 2027',
                entitlementStatus: 'active',
                effectiveUnlocked: true,
                enrolledAt: '2026-12-22T10:00:00Z',
              },
            ],
            count: 1,
          },
        }),
      });
    });

    await page.goto('/student/courses', { waitUntil: 'networkidle' });
    await expect(page.getByText('Global MBA in Leadership & Strategy')).toBeVisible();
    await expect(page.getByText('Northbridge Business School')).toBeVisible();
    await expect(page.getByText(/Duration: 24 months/i)).toBeVisible();
    await expect(page.getByText(/ENR-2026-0001/i)).toBeVisible();

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
      expect(overflow, `Horizontal overflow on /student/courses (${vp.name})`).toBe(false);
    }
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.getByRole('link', { name: /Continue Learning/i }).click();
    await expect(page).toHaveURL(/\/student\/learning\/global-mba-leadership/);
    const unlockedDetail = page.locator('[data-testid="learning-detail-unlocked"]');
    await expect(unlockedDetail).toBeVisible();
    await expect(unlockedDetail).toContainText('Global MBA in Leadership & Strategy');
    await expect(unlockedDetail).toContainText('Northbridge Business School');
    await expect(unlockedDetail).toContainText('ENR-2026-0001');

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
      expect(overflow, `Horizontal overflow on /student/learning/* (${vp.name})`).toBe(false);
    }

    expect(pageErrors).toEqual([]);
    const unexpectedConsoleErrors = consoleErrors.filter(
      (e) => !e.includes('503') && !e.includes('403') && !e.includes('404') && !e.includes('Service Unavailable')
    );
    expect(unexpectedConsoleErrors).toEqual([]);
  });
});
