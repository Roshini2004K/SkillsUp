import { test, expect } from '@playwright/test';

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
];

test.describe('Phase 12.2: Candidate Profile Completion', () => {
  test('Unauthenticated /student/profile redirects to /login and API rejects unauthenticated access', async ({ page, request }) => {
    await page.goto('/student/profile', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/login/);

    const getRes = await request.get('http://localhost:5173/api/auth/profile.php');
    expect(getRes.status()).toBe(401);

    const patchRes = await request.patch('http://localhost:5173/api/auth/profile.php', {
      data: { fullName: 'Unauthorized Hacker' },
    });
    expect(patchRes.status()).toBe(401);
  });

  test('Candidate profile retrieval, validation, edit/save without mobile OTP, completion sync, ownership, and responsive layout', async ({ page, browser }) => {
    const consoleErrors = [];
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const ts = `${Date.now()}_${Math.floor(Math.random() * 900 + 100)}`;
    const emailA = `pw_prof_a_${ts}@example.com`;
    const emailB = `pw_prof_b_${ts}@example.com`;

    // Register Candidate B in an isolated context (to verify Candidate A cannot read or overwrite Candidate B)
    const contextB = await browser.newContext();
    const pageB = await contextB.newPage();
    await pageB.goto('/register', { waitUntil: 'networkidle' });
    await pageB.fill('#reg-first-name', 'Candidate');
    await pageB.fill('#reg-last-name', 'Beta');
    await pageB.fill('#reg-email', emailB);
    await pageB.fill('#reg-pass', 'Password123!');
    await pageB.fill('#reg-pass2', 'Password123!');
    await pageB.check('#reg-terms');
    await pageB.check('#reg-privacy');
    await pageB.getByRole('button', { name: /Create Account/i }).click();
    await expect(pageB).toHaveURL(/\/student/, { timeout: 15000 });

    const profileBRes = await pageB.request.get('/api/auth/profile.php');
    expect(profileBRes.ok()).toBe(true);
    const profileBJson = await profileBRes.json();
    const candidateBId = profileBJson?.data?.user?.id;
    expect(candidateBId).toBeTruthy();
    await contextB.close();

    // Register Candidate A
    await page.goto('/register', { waitUntil: 'networkidle' });
    await page.fill('#reg-first-name', 'Profile');
    await page.fill('#reg-last-name', 'Tester');
    await page.fill('#reg-email', emailA);
    await page.fill('#reg-pass', 'Password123!');
    await page.fill('#reg-pass2', 'Password123!');
    await page.check('#reg-terms');
    await page.check('#reg-privacy');
    await page.getByRole('button', { name: /Create Account/i }).click();
    await expect(page).toHaveURL(/\/student/, { timeout: 15000 });

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    // Dashboard starts at 27% completion (Full Name, Email, Country = 3/11)
    await expect(page.getByText('27%', { exact: true })).toBeVisible();
    await page.locator('.st-card a[href="/student/profile"]').click();
    await expect(page).toHaveURL(/\/student\/profile/);

    // Error & Retry state on /student/profile
    await page.route('**/api/auth/profile.php', async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 503,
          contentType: 'application/json',
          body: JSON.stringify({ success: false, message: 'Profile service temporarily unavailable' }),
        });
      } else {
        await route.continue();
      }
    });
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible({ timeout: 10000 });
    await page.unroute('**/api/auth/profile.php');
    await page.getByRole('button', { name: 'Retry' }).click();
    await expect(page.getByRole('button', { name: 'Retry' })).not.toBeVisible();

    await expect(page.getByTestId('profile-completion-card')).toContainText('Profile Completion: 27%');

    // Enter Edit mode and test field-level validation errors
    await page.getByRole('button', { name: 'Edit Profile' }).click();
    await page.fill('#prof-name', 'A');
    await page.fill('#prof-phone', '123');
    await page.fill('#prof-postal', '@');
    await page.fill('#prof-year', '99');
    await page.fill('#prof-exp', '-2');
    await page.getByRole('button', { name: 'Save Profile' }).click();

    await expect(page.getByText('Full name must be at least 2 characters.')).toBeVisible();
    await expect(page.getByText('Please enter a valid mobile number (7 to 15 digits) or leave it blank.')).toBeVisible();
    await expect(page.getByText('Please enter a valid postal code (3 to 20 letters, digits, spaces, or hyphens).')).toBeVisible();
    await expect(page.getByText(/Graduation year must be a 4-digit year/i)).toBeVisible();
    await expect(page.getByText('Work experience must be a number of years between 0 and 60.')).toBeVisible();

    // Fill valid values across Personal, Contact, Academic, Career (leaving Mobile Number blank!)
    await page.fill('#prof-name', 'Profile Tester Updated');
    await page.fill('#prof-phone', '');
    await page.fill('#prof-dob', '1999-05-14');
    await page.selectOption('#prof-gender', 'female');
    await page.fill('#prof-address', '42 MG Road, Indiranagar');
    await page.fill('#prof-city', 'Bengaluru');
    await page.fill('#prof-state', 'Karnataka');
    await page.selectOption('#prof-country', 'IN');
    await page.fill('#prof-postal', '560038');
    await page.fill('#prof-qual', 'B.Tech Computer Science');
    await page.fill('#prof-inst', 'National Institute of Technology');
    await page.fill('#prof-year', '2021');
    await page.fill('#prof-field', 'Computer Science');
    await page.fill('#prof-score', '8.9 CGPA');
    await page.selectOption('#prof-emp', 'employed');
    await page.fill('#prof-exp', '3');

    await page.getByRole('button', { name: 'Save Profile' }).click();
    await expect(page.getByText(/Profile saved\./i)).toBeVisible({ timeout: 10000 });
    await expect(page.getByTestId('profile-completion-card')).toContainText('Profile Completion: 100%');

    // Persistence across reload
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.getByTestId('profile-completion-card')).toContainText('Profile Completion: 100%');
    await expect(page.getByText('42 MG Road, Indiranagar')).toBeVisible();

    // Ownership check: attempting to pass Candidate B's id or role in PATCH body cannot alter Candidate B or escalate role
    const spoofJson = await page.evaluate(
      async ({ targetId }) => {
        const match = document.cookie.match(/(?:^|;\s*)skillsup_csrf=([^;]*)/);
        const token = match ? decodeURIComponent(match[1]) : '';
        const res = await fetch('/api/auth/profile.php', {
          method: 'PATCH',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'X-CSRF-Token': token } : {}),
          },
          body: JSON.stringify({
            id: targetId,
            userId: targetId,
            role: 'admin',
            fullName: 'Profile Tester Updated',
          }),
        });
        return { ok: res.ok, status: res.status, body: await res.json() };
      },
      { targetId: candidateBId }
    );
    expect(spoofJson.ok).toBe(true);
    expect(spoofJson.body?.data?.user?.id).not.toBe(candidateBId);
    expect(spoofJson.body?.data?.user?.role).toBe('student');

    // Dashboard integration check: name & 100% completion synchronized
    await page.goto('/student', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: /Welcome back, Profile Tester Updated/i })).toBeVisible();
    await expect(page.getByText('100%', { exact: true })).toBeVisible();

    // Responsive check on /student/profile
    await page.goto('/student/profile', { waitUntil: 'networkidle' });
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
      expect(overflow, `Horizontal overflow on ${vp.name}`).toBe(false);
    }

    expect(pageErrors).toEqual([]);
    const unexpectedConsoleErrors = consoleErrors.filter(
      (e) => !e.includes('503') && !e.includes('Service Unavailable')
    );
    expect(unexpectedConsoleErrors).toEqual([]);
  });
});
