import { test, expect } from '@playwright/test';

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
];

test.describe('Phase 12.3: Candidate Application Management', () => {
  test('Unauthenticated /student/applications redirects to /login and API rejects unauthenticated access', async ({ page, request }) => {
    await page.goto('/student/applications', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/login/);

    const listRes = await request.get('http://localhost:5173/api/applications.php');
    expect(listRes.status()).toBe(401);

    const postRes = await request.post('http://localhost:5173/api/applications.php', {
      data: { action: 'save_draft' },
    });
    expect(postRes.status()).toBe(401);
  });

  test('Application listing, draft continuation, details, programme/university info, review comments, ownership, error/retry, and responsive layout', async ({ page, browser }) => {
    const consoleErrors = [];
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const ts = `${Date.now()}_${Math.floor(Math.random() * 900 + 100)}`;
    const emailA = `pw_app_a_${ts}@example.com`;
    const emailB = `pw_app_b_${ts}@example.com`;

    // Fetch an open offering from the public catalog so we use real DB offering data
    const catalogRes = await page.request.get('http://localhost:5173/api/offerings.php');
    expect(catalogRes.ok()).toBe(true);
    const catalogJson = await catalogRes.json();
    const offerings = catalogJson?.data?.offerings || [];
    const openOffering = offerings.find((o) => o.isAcceptingApplications) || offerings[0];
    expect(openOffering).toBeTruthy();

    // Register Candidate B in an isolated context and create a draft application
    const contextB = await browser.newContext();
    const pageB = await contextB.newPage();
    await pageB.goto('/register', { waitUntil: 'networkidle' });
    await pageB.fill('#reg-first-name', 'Candidate');
    await pageB.fill('#reg-last-name', 'OwnerB');
    await pageB.fill('#reg-email', emailB);
    await pageB.fill('#reg-pass', 'Password123!');
    await pageB.fill('#reg-pass2', 'Password123!');
    await pageB.check('#reg-terms');
    await pageB.check('#reg-privacy');
    await pageB.getByRole('button', { name: /Create Account/i }).click();
    await expect(pageB).toHaveURL(/\/student/, { timeout: 15000 });

    const cookiesB = await contextB.cookies();
    const csrfB = cookiesB.find((c) => c.name === 'skillsup_csrf')?.value || '';
    const draftBRes = await pageB.request.post('http://localhost:5173/api/applications.php', {
      headers: { 'X-CSRF-Token': decodeURIComponent(csrfB) },
      data: {
        action: 'save_draft',
        universityId: openOffering.universityId,
        offeringId: openOffering.id,
        courseSlug: openOffering.courseSlug,
        intakeLabel: openOffering.intakeLabel,
        currentStep: 2,
        personal: {
          fullName: 'Candidate OwnerB',
          dateOfBirth: '1997-04-10',
          nationality: 'India',
        },
      },
    });
    expect(draftBRes.ok()).toBe(true);
    const draftBJson = await draftBRes.json();
    const appBId = draftBJson?.data?.application?.id;
    expect(appBId).toBeTruthy();
    await contextB.close();

    // Register Candidate A
    await page.goto('/register', { waitUntil: 'networkidle' });
    await page.fill('#reg-first-name', 'Application');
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

    // 1. Empty state + Error & Retry on /student/applications
    await page.goto('/student/applications', { waitUntil: 'networkidle' });
    await expect(page.getByText(/No applications yet/i)).toBeVisible();

    await page.route('**/api/applications.php*', async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 503,
          contentType: 'application/json',
          body: JSON.stringify({ success: false, message: 'Applications service unavailable' }),
        });
      } else {
        await route.continue();
      }
    });
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible({ timeout: 10000 });
    await page.unroute('**/api/applications.php*');
    await page.getByRole('button', { name: 'Retry' }).click();
    await expect(page.getByText(/No applications yet/i)).toBeVisible();

    // 2. Ownership & Authorization checks: Candidate A cannot read Candidate B's application or self-approve
    const crossReadRes = await page.request.get(`http://localhost:5173/api/applications.php?id=${encodeURIComponent(appBId)}`);
    expect(crossReadRes.status()).toBe(404);

    const cookiesA = await page.context().cookies();
    const csrfA = cookiesA.find((c) => c.name === 'skillsup_csrf')?.value || '';

    const selfApproveRes = await page.request.post('http://localhost:5173/api/applications.php', {
      headers: { 'X-CSRF-Token': decodeURIComponent(csrfA) },
      data: { action: 'approve', applicationId: appBId },
    });
    expect(selfApproveRes.status()).toBe(403);

    await page.goto(`/student/applications?id=${encodeURIComponent(appBId)}`, { waitUntil: 'networkidle' });
    await expect(page.getByRole('alert')).toBeVisible();
    await page.getByRole('button', { name: /Back to My Applications/i }).click();

    // 3. Create an incomplete draft for Candidate A via API (step 2)
    const draftARes = await page.request.post('http://localhost:5173/api/applications.php', {
      headers: { 'X-CSRF-Token': decodeURIComponent(csrfA) },
      data: {
        action: 'save_draft',
        universityId: openOffering.universityId,
        offeringId: openOffering.id,
        courseSlug: openOffering.courseSlug,
        intakeLabel: openOffering.intakeLabel,
        currentStep: 2,
        personal: {
          fullName: 'Application Tester',
          dateOfBirth: '1996-08-15',
          nationality: 'India',
        },
      },
    });
    expect(draftARes.ok()).toBe(true);
    const draftAJson = await draftARes.json();
    const appA = draftAJson?.data?.application;
    expect(appA?.id).toBeTruthy();

    // Reload /student/applications and verify draft listing, programme & university info, and Continue CTA
    await page.goto('/student/applications', { waitUntil: 'networkidle' });
    const card = page.locator(`[data-testid="application-card-${appA.id}"]`);
    await expect(card).toBeVisible();
    await expect(card).toContainText(appA.referenceId);
    await expect(card).toContainText(openOffering.courseTitle);
    await expect(card).toContainText(openOffering.universityName);
    await expect(card).toContainText(/Incomplete Draft · Step 2 of 6/i);

    // Filter tabs work
    await page.getByRole('tab', { name: /In Review/i }).click();
    await expect(page.getByText(/No applications match the selected filter/i)).toBeVisible();
    await page.getByRole('button', { name: /Clear Filters/i }).click();
    await expect(card).toBeVisible();

    // 4. Open Application Details view and verify Programme/University, Journey, Review Comments, and Continue Draft
    await card.getByRole('button', { name: 'View Details' }).click();
    const detail = page.locator('[data-testid="application-detail-view"]');
    await expect(detail).toBeVisible();
    await expect(detail).toContainText(appA.referenceId);
    await expect(detail).toContainText(openOffering.universityName);
    await expect(detail).toContainText(openOffering.courseTitle);
    await expect(detail).toContainText(/Application Progress Timeline/i);
    await expect(detail).toContainText(/Admission Decision & Authorized Review Comments/i);
    await expect(detail).toContainText(/Applicant Details Summary/i);

    // 5. Continue incomplete application -> navigates to /student/apply?draft=...
    const continueLink = detail.locator(`a[href="/student/apply?draft=${encodeURIComponent(appA.id)}"]`);
    await expect(continueLink).toBeVisible();
    await continueLink.click();
    await expect(page).toHaveURL(new RegExp(`/student/apply\\?draft=${appA.id}`));

    // 6. Responsive layout checks on /student/applications and detail view
    await page.goto(`/student/applications?id=${encodeURIComponent(appA.id)}`, { waitUntil: 'networkidle' });
    await expect(page.locator('[data-testid="application-detail-view"]')).toBeVisible();
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
      expect(overflow, `Horizontal overflow on detail view (${vp.name})`).toBe(false);
    }

    await page.goto('/student/applications', { waitUntil: 'networkidle' });
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
      expect(overflow, `Horizontal overflow on list view (${vp.name})`).toBe(false);
    }

    expect(pageErrors).toEqual([]);
    const unexpectedConsoleErrors = consoleErrors.filter(
      (e) => !e.includes('503') && !e.includes('404') && !e.includes('403') && !e.includes('Service Unavailable')
    );
    expect(unexpectedConsoleErrors).toEqual([]);
  });
});
