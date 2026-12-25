import { test, expect } from '@playwright/test';

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
];

test.describe('Final University Partner Workflow UI Smoke & Guardrails', () => {
  test('Public catalogue, Staff Login, Institution Invite guardrails, and responsive layout', async ({ page, request }) => {
    const consoleErrors = [];
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    // 1. Public courses catalogue
    await page.goto('/courses', { waitUntil: 'networkidle' });
    await expect(page.locator('h1').first()).toBeVisible();

    // 2. Institution invite invalid token shows clear error
    await page.goto('/institution-invite?token=invalid_token_1234567890', { waitUntil: 'networkidle' });
    await expect(page.getByText(/invalid/i).first()).toBeVisible();

    // 3. Staff Admin Login page
    await page.goto('/admin/login', { waitUntil: 'networkidle' });
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();

    // 4. Protected portals redirect unauthenticated users
    await page.goto('/institution', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/admin\/login/);

    await page.goto('/admin', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/admin\/login/);

    // 5. Protected APIs enforce 401
    for (const apiPath of [
      '/api/institution/overview.php',
      '/api/institution/courses.php',
      '/api/institution/applications.php',
      '/api/institution/enrollments.php',
      '/api/admin/courses.php',
      '/api/admin/payments.php',
    ]) {
      const res = await request.get(apiPath);
      expect(res.status(), `Expected 401 for ${apiPath}`).toBe(401);
    }

    // 6. Responsive check on /courses and /admin/login
    for (const path of ['/courses', '/admin/login']) {
      await page.goto(path, { waitUntil: 'networkidle' });
      for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
        expect(overflow, `Horizontal overflow on ${path} (${vp.name})`).toBe(false);
      }
    }

    expect(pageErrors).toEqual([]);
    const unexpectedConsole = consoleErrors.filter((e) => !e.includes('404') && !e.includes('401'));
    expect(unexpectedConsole).toEqual([]);
  });
});
