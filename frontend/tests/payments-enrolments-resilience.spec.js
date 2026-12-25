import { test, expect } from '@playwright/test';

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
];

test.describe('Phase 12.4: Candidate Payments, Receipts, Enrolments & Notifications Resilience', () => {
  test('Unauthenticated portal routes redirect to /login and APIs return 401', async ({ page, request }) => {
    for (const routePath of ['/student/payments', '/student/receipts', '/student/enrollments', '/student/notifications']) {
      await page.goto(routePath, { waitUntil: 'networkidle' });
      await expect(page).toHaveURL(/\/login/);
    }

    for (const apiPath of ['/api/payments.php', '/api/receipts.php', '/api/enrollments.php', '/api/notifications.php']) {
      const res = await request.get(apiPath);
      expect(res.status(), `Expected 401 for ${apiPath}`).toBe(401);
    }
  });

  test('Empty states, error/retry recovery, and responsive layout across payments, receipts, enrolments, and notifications', async ({ page }) => {
    const consoleErrors = [];
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const ts = `${Date.now()}_${Math.floor(Math.random() * 900 + 100)}`;
    const email = `pw_res_${ts}@example.com`;

    await page.goto('/register', { waitUntil: 'networkidle' });
    await page.fill('#reg-first-name', 'Resilience');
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

    const pagesToVerify = [
      { path: '/student/payments', apiGlob: '**/api/payments.php*', emptyText: /No transactions yet/i },
      { path: '/student/receipts', apiGlob: '**/api/receipts.php*', emptyText: /No official payment receipts found yet/i },
      { path: '/student/enrollments', apiGlob: '**/api/enrollments.php*', emptyText: /No confirmed enrolments found yet/i },
      { path: '/student/notifications', apiGlob: '**/api/notifications.php*', emptyText: /No notifications yet|Notification Preferences/i },
    ];

    for (const item of pagesToVerify) {
      await page.route(item.apiGlob, async (route) => {
        if (route.request().method() === 'GET') {
          await route.fulfill({
            status: 503,
            contentType: 'application/json',
            body: JSON.stringify({ success: false, message: 'Service temporarily unavailable' }),
          });
        } else {
          await route.continue();
        }
      });

      await page.goto(item.path, { waitUntil: 'networkidle' });
      await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible({ timeout: 10000 });

      await page.unroute(item.apiGlob);
      await page.getByRole('button', { name: 'Retry' }).click();
      await expect(page.getByRole('button', { name: 'Retry' })).not.toBeVisible();
      await expect(page.getByText(item.emptyText).first()).toBeVisible();

      for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
        expect(overflow, `Horizontal overflow on ${item.path} (${vp.name})`).toBe(false);
      }
      await page.setViewportSize({ width: 1440, height: 900 });
    }

    expect(pageErrors).toEqual([]);
    const unexpectedConsoleErrors = consoleErrors.filter(
      (e) => !e.includes('503') && !e.includes('Service Unavailable')
    );
    expect(unexpectedConsoleErrors).toEqual([]);
  });
});
