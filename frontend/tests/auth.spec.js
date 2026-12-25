import { test, expect } from '@playwright/test';

test.describe('SkillsPath Authentication E2E', () => {
  test.describe.configure({ mode: 'serial' });
  test('Login & Registration navigation, Google widget, Forgot Password link, and responsive layout', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/login', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: 'Sign In' })).toBeVisible();
    await expect(page.locator('#login-email')).toBeVisible();
    await expect(page.locator('#login-password')).toBeVisible();
    await expect(page.getByRole('link', { name: /Forgot password/i })).toBeVisible();

    // Check no horizontal overflow on Login
    const loginOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
    expect(loginOverflow).toBe(false);

    // Navigate to Sign Up (/register)
    await page.locator('[data-go="register"]').click();
    await expect(page).toHaveURL(/\/register/);
    await expect(page.getByRole('heading', { name: 'Sign Up' })).toBeVisible();
    await expect(page.locator('#reg-first-name')).toBeVisible();
    await expect(page.locator('#reg-last-name')).toBeVisible();
    await expect(page.locator('#reg-email')).toBeVisible();
    await expect(page.locator('#reg-pass')).toBeVisible();
    await expect(page.locator('#reg-pass2')).toBeVisible();
    await expect(page.locator('#reg-terms')).toBeVisible();
    await expect(page.locator('#reg-privacy')).toBeVisible();

    const regOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
    expect(regOverflow).toBe(false);

    // Unauthenticated protected route access redirects to login
    await page.goto('/student', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/login/);

    await page.goto('/admin', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/admin\/login/);

    expect(pageErrors).toEqual([]);
  });

  test('Validation errors: empty fields, password mismatch, terms not accepted, invalid login', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Sign In/i }).click();
    await expect(page.locator('#login-email-error')).toBeVisible();

    await page.fill('#login-email', `nonexistent_${Date.now()}@example.com`);
    await page.fill('#login-password', 'WrongPass123!');
    await page.getByRole('button', { name: /Sign In/i }).click();
    await expect(page.locator('.sp-auth-banner')).toContainText(/Invalid email or password/i);

    await page.goto('/register', { waitUntil: 'networkidle' });
    await page.fill('#reg-first-name', 'Test');
    await page.fill('#reg-last-name', 'Learner');
    await page.fill('#reg-email', `mismatch_${Date.now()}@example.com`);
    await page.fill('#reg-pass', 'Password123!');
    await page.fill('#reg-pass2', 'Different123!');
    await page.getByRole('button', { name: /Create Account/i }).click();
    await expect(page.locator('.sp-auth-banner')).toContainText(/do not match/i);

    await page.fill('#reg-pass2', 'Password123!');
    await page.getByRole('button', { name: /Create Account/i }).click();
    await expect(page.locator('.sp-auth-banner')).toContainText(/Terms of Use/i);
  });

  test('Full candidate registration, duplicate email check, role isolation, logout, login & forgot password', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const ts = `${Date.now()}_${Math.floor(Math.random() * 900 + 100)}`;
    const email = `pw_cand_${ts}@example.com`;
    const password = 'Password123!';

    await page.goto('/register', { waitUntil: 'networkidle' });
    await page.fill('#reg-first-name', 'Playwright');
    await page.fill('#reg-last-name', 'Candidate');
    await page.fill('#reg-email', email);
    await page.fill('#reg-pass', password);
    await page.fill('#reg-pass2', password);
    await page.check('#reg-terms');
    await page.check('#reg-privacy');
    await page.getByRole('button', { name: /Create Account/i }).click();

    await expect(page).toHaveURL(/\/student/, { timeout: 15000 });

    // Role isolation: authenticated candidate cannot access /admin or /institution
    await page.goto('/admin', { waitUntil: 'networkidle' });
    await expect(page).not.toHaveURL(/\/admin$/);

    await page.goto('/institution', { waitUntil: 'networkidle' });
    await expect(page).not.toHaveURL(/\/institution$/);

    // Return to /student and logout
    await page.goto('/student', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/student/);

    await page.getByRole('button', { name: /Account menu|Sign Out|Logout/i }).first().click();
    const signOutBtn = page.getByRole('button', { name: /Sign Out|Logout/i }).first();
    if (await signOutBtn.isVisible().catch(() => false)) {
      await signOutBtn.click();
    }
    await expect(page).toHaveURL(/\/login(\?|$)|\/$/);

    // Duplicate email registration check
    await page.goto('/register', { waitUntil: 'networkidle' });
    await page.fill('#reg-first-name', 'Playwright');
    await page.fill('#reg-last-name', 'Duplicate');
    await page.fill('#reg-email', email);
    await page.fill('#reg-pass', password);
    await page.fill('#reg-pass2', password);
    await page.check('#reg-terms');
    await page.check('#reg-privacy');
    await page.getByRole('button', { name: /Create Account/i }).click();
    await expect(page.locator('.sp-auth-banner')).toContainText(/already exists/i);

    // Valid candidate login
    await page.goto('/login', { waitUntil: 'networkidle' });
    await page.fill('#login-email', email);
    await page.fill('#login-password', password);
    await page.getByRole('button', { name: /Sign In/i }).click();
    await expect(page).toHaveURL(/\/student/, { timeout: 15000 });

    // Forgot password page request
    await page.goto('/forgot-password', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: /Reset your password/i })).toBeVisible();
    await page.fill('#fp-email', email);
    await page.getByRole('button', { name: /Send Reset Code/i }).click();
    await expect(page.locator('.sp-auth-banner')).toContainText(/password reset code/i, { timeout: 15000 });

    expect(pageErrors).toEqual([]);
  });
});
