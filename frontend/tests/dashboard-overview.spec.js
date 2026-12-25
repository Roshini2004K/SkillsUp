import { test, expect } from '@playwright/test';

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
];

test.describe('Phase 12.1: Candidate Dashboard Overview', () => {
  test('Unauthenticated /student redirects to /login', async ({ page }) => {
    await page.goto('/student', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/login/);
  });

  test('Zero-application candidate dashboard: welcome, 4 stats, quick actions, My Learning lock, error retry, and responsive layout', async ({ page }) => {
    const consoleErrors = [];
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const ts = `${Date.now()}_${Math.floor(Math.random() * 900 + 100)}`;
    const email = `pw_dash_${ts}@example.com`;

    await page.goto('/register', { waitUntil: 'networkidle' });
    await page.fill('#reg-first-name', 'Dashboard');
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

    // 1. Welcome section with real candidate name & profile completion
    await expect(page.getByRole('heading', { name: /Welcome back, Dashboard Tester/i })).toBeVisible();
    await expect(page.getByText(/Profile Completion/i)).toBeVisible();
    await expect(page.locator('a[href="/student/profile"]').first()).toBeVisible();

    // 2. Four required statistics cards with 0 counts
    await expect(page.locator('[data-metric="total-applications"]')).toContainText('Total Applications');
    await expect(page.locator('[data-metric="total-applications"]')).toContainText('0');
    await expect(page.locator('[data-metric="pending-applications"]')).toContainText('Pending Applications');
    await expect(page.locator('[data-metric="pending-applications"]')).toContainText('0');
    await expect(page.locator('[data-metric="approved-applications"]')).toContainText('Approved Applications');
    await expect(page.locator('[data-metric="approved-applications"]')).toContainText('0');
    await expect(page.locator('[data-metric="enrolled-programmes"]')).toContainText('Enrolled Programmes');
    await expect(page.locator('[data-metric="enrolled-programmes"]')).toContainText('0');

    // 3. Empty states for Recent Applications & locked My Learning
    await expect(page.getByText(/No applications submitted yet/i)).toBeVisible();
    await expect(page.getByText(/Learning Access Locked/i)).toBeVisible();

    // 4. Quick Actions links
    await expect(page.locator('.st-actions-grid a[href="/courses"]')).toBeVisible();
    await expect(page.locator('.st-actions-grid a[href="/student/apply"]')).toBeVisible();
    await expect(page.locator('.st-actions-grid a[href="/student/profile"]')).toBeVisible();
    await expect(page.locator('.st-actions-grid a[href="/student/applications"]')).toBeVisible();
    await expect(page.locator('.st-actions-grid a[href="/student/courses"]')).toBeVisible();

    // 5. Responsive layout checks across desktop, tablet, and mobile
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
      expect(overflow, `Horizontal overflow on ${vp.name}`).toBe(false);
    }

    // 6. Error & Retry state check
    await page.route('**/api/applications.php*', async (route) => {
      await route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ success: false, message: 'Service unavailable' }),
      });
    });
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible({ timeout: 10000 });
    await page.unroute('**/api/applications.php*');
    await page.getByRole('button', { name: 'Retry' }).click();
    await expect(page.getByRole('button', { name: 'Retry' })).not.toBeVisible();

    expect(pageErrors).toEqual([]);
    const unexpectedConsoleErrors = consoleErrors.filter(
      (e) => !e.includes('503') && !e.includes('Service Unavailable')
    );
    expect(unexpectedConsoleErrors).toEqual([]);
  });
});
