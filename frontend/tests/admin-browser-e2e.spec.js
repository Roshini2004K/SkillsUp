import { execFileSync } from 'node:child_process';
import { expect, test } from '@playwright/test';

const PHP_EXE = 'C:\\xampp\\php\\php.exe';
const HELPER = 'C:\\Users\\user\\.gemini\\antigravity\\brain\\f3098cf0-5d04-468a-9fab-8856493475ac\\scratch\\pw_session_helper.php';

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

test.describe('Phase 11: Real Authenticated Admin & Website E2E', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('Super Admin CRUD, Dynamic Taxonomy, and Live Public Website Synchronization', async ({ browser }) => {
    const minted = runHelper(['mint_super_admin']);
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await injectSessionCookies(context, minted.session);

    const adminPage = await context.newPage();
    const consoleErrors = [];
    const pageErrors = [];
    adminPage.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    adminPage.on('pageerror', (err) => pageErrors.push(err.message));

    try {
      // 1. Verify Super Admin Dashboard loads with real MySQL counts
      const baselineHttp = await adminPage.request.get('/api/courses.php');
      const baselineRes = await baselineHttp.json();
      const baseCount = Number(baselineRes?.data?.count ?? 0);
      expect(baseCount).toBeGreaterThan(0);

      const adminCoursesHttp = await adminPage.request.get('/api/admin/courses.php');
      const adminCoursesRes = await adminCoursesHttp.json();
      const statusCounts = adminCoursesRes?.data?.statusCounts || {};
      const totalAdminCount = Number(statusCounts.all ?? baseCount);
      const draftCount = Number(statusCounts.draft ?? 0);
      const archivedCount = Number(statusCounts.archived ?? 0);

      await adminPage.goto('/admin', { waitUntil: 'networkidle' });
      await expect(adminPage.getByRole('heading', { name: 'Platform Command Center' })).toBeVisible();
      await expect(adminPage.getByText('Total Programmes')).toBeVisible();
      await expect(adminPage.getByText(`${baseCount} published · ${draftCount} draft`)).toBeVisible();

      // 2. Open Programmes tab
      await adminPage.getByRole('button', { name: `Programmes ${totalAdminCount}`, exact: true }).click();
      await expect(adminPage.getByRole('button', { name: `All (${totalAdminCount})` })).toBeVisible();
      await expect(adminPage.getByRole('button', { name: `Published (${baseCount})` })).toBeVisible();
      await expect(adminPage.getByRole('button', { name: `Draft (${draftCount})` })).toBeVisible();
      await expect(adminPage.getByRole('button', { name: `Archived (${archivedCount})` })).toBeVisible();

      // 3. Verify all 7 qualification levels & dynamic academic fields in filter dropdowns
      const levelOptions = await adminPage.locator('#prog-level-filter option').allTextContents();
      for (const lvl of ["Bachelor's Degree", "Master's Degree", 'MBA', 'PG Diploma', 'Diploma', 'Professional Certificate', 'Short Course']) {
        expect(levelOptions).toContain(lvl);
      }
      const fieldOptions = await adminPage.locator('#prog-field-filter option').allTextContents();
      expect(fieldOptions.length).toBeGreaterThan(5);

      // Test search & filter
      await adminPage.selectOption('#prog-level-filter', "Bachelor's Degree");
      await expect(adminPage.getByText(/Showing \d+ of \d+ database programme/)).toBeVisible();
      await adminPage.selectOption('#prog-level-filter', 'all');
      await expect(adminPage.getByText(`Showing 12 of ${totalAdminCount} database programmes`)).toBeVisible();

      // 4. Create new Bachelor's Degree programme as Draft
      await adminPage.getByRole('button', { name: '+ Create Programme' }).click();
      await adminPage.fill('#prog-title', 'PW_E2E_TEMP Bachelor Cloud Computing');
      await adminPage.selectOption('#prog-level', "Bachelor's Degree");
      await adminPage.selectOption('#prog-field', 'Technology & IT');
      await adminPage.fill('#prog-months', '36');
      await adminPage.fill('#prog-fee', '180000');
      await adminPage.selectOption('#prog-status', 'draft');
      await adminPage.fill('#prog-desc', 'Temporary Playwright E2E Bachelor programme.');
      await adminPage.getByRole('button', { name: 'Create Programme' }).click();

      await expect(adminPage.getByRole('button', { name: `All (${totalAdminCount + 1})` })).toBeVisible();
      await expect(adminPage.getByRole('button', { name: `Published (${baseCount})` })).toBeVisible();
      await expect(adminPage.getByRole('button', { name: `Draft (${draftCount + 1})` })).toBeVisible();

      // 5. Verify draft does NOT appear on public /courses
      const publicPage = await context.newPage();
      publicPage.on('pageerror', (err) => pageErrors.push(err.message));
      await publicPage.goto('/courses', { waitUntil: 'networkidle' });
      await expect(publicPage.locator('#results-count')).toHaveText(`Showing 6 of ${baseCount} programmes`);

      // 6. Publish it in Admin and verify it appears publicly
      await adminPage.fill('#prog-search', 'PW_E2E_TEMP');
      const row = adminPage.locator('tbody tr', { hasText: 'PW_E2E_TEMP Bachelor Cloud Computing' });
      await expect(row).toBeVisible();
      await row.getByRole('button', { name: 'Publish' }).click();

      await expect(adminPage.getByRole('button', { name: `Published (${baseCount + 1})` })).toBeVisible();
      await expect(adminPage.getByRole('button', { name: `Draft (${draftCount})` })).toBeVisible();

      await publicPage.reload({ waitUntil: 'networkidle' });
      await expect(publicPage.locator('#results-count')).toHaveText(`Showing 6 of ${baseCount + 1} programmes`);

      const pubSearch = publicPage.locator('#catalogue-section input[type="search"], #catalogue-section input[placeholder*="Search"]').first();
      await pubSearch.fill('PW_E2E_TEMP');
      await expect(publicPage.locator('#course-cards-grid')).toContainText('PW_E2E_TEMP Bachelor Cloud Computing');

      // 7. Open its Course Details page
      await publicPage.locator('#course-cards-grid a', { hasText: /View|Details|PW_E2E_TEMP/i }).first().click();
      await publicPage.waitForLoadState('networkidle');
      await expect(publicPage.locator('h1').first()).toContainText('PW_E2E_TEMP Bachelor Cloud Computing');

      // 8. Edit its title in Admin and verify public details page updates
      await row.getByRole('button', { name: 'Edit' }).click();
      await adminPage.fill('#prog-title', 'PW_E2E_TEMP Bachelor Cloud Computing Updated');
      await adminPage.getByRole('button', { name: 'Update Programme' }).click();
      await expect(adminPage.locator('tbody tr', { hasText: 'PW_E2E_TEMP Bachelor Cloud Computing Updated' })).toBeVisible();

      await publicPage.reload({ waitUntil: 'networkidle' });
      await expect(publicPage.locator('h1').first()).toContainText('PW_E2E_TEMP Bachelor Cloud Computing Updated');

      // 9. Unpublish it and verify it disappears from public listings
      const updatedRow = adminPage.locator('tbody tr', { hasText: 'PW_E2E_TEMP Bachelor Cloud Computing Updated' });
      await updatedRow.getByRole('button', { name: 'Unpublish' }).click();
      await expect(adminPage.getByRole('button', { name: `Draft (${draftCount + 1})` })).toBeVisible();
      await expect(adminPage.getByRole('button', { name: `Published (${baseCount})` })).toBeVisible();

      await publicPage.goto('/courses', { waitUntil: 'networkidle' });
      await expect(publicPage.locator('#results-count')).toHaveText(`Showing 6 of ${baseCount} programmes`);

      // 10. Test Archive and Delete cleanup
      await updatedRow.getByRole('button', { name: 'Archive' }).click();
      await expect(adminPage.getByRole('button', { name: `Archived (${archivedCount + 1})` })).toBeVisible();

      adminPage.once('dialog', (dialog) => dialog.accept());
      await updatedRow.getByRole('button', { name: 'Delete' }).click();
      await expect(adminPage.getByRole('button', { name: `All (${totalAdminCount})` })).toBeVisible();
      await expect(adminPage.getByRole('button', { name: `Published (${baseCount})` })).toBeVisible();
      await expect(adminPage.getByRole('button', { name: `Archived (${archivedCount})` })).toBeVisible();

      expect(pageErrors).toEqual([]);
      expect(consoleErrors).toEqual([]);
      await publicPage.close();
    } finally {
      await context.close();
      runHelper(['cleanup', String(minted.session.tokenId), '0']);
    }
  });

  test('Institution Admin Scoping, Cross-Institution Isolation, and No Payment Access', async ({ browser }) => {
    const tempInst = runHelper(['create_temp_inst_admin']);
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await injectSessionCookies(context, tempInst.session);

    const page = await context.newPage();
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    try {
      await page.goto('/institution', { waitUntil: 'networkidle' });
      await expect(page.getByText(tempInst.user.universityName).first()).toBeVisible();

      // Verify candidate payment data / Super Admin endpoints are forbidden (403)
      const adminApiStatus = await page.evaluate(async () => {
        const res = await fetch('/api/admin.php', { credentials: 'include' });
        return res.status;
      });
      expect(adminApiStatus).toBe(403);

      // Verify institution API only returns courses for its own university
      const instApiRes = await page.evaluate(async () => {
        const res = await fetch('/api/institution/courses.php', { credentials: 'include' });
        return res.json();
      });
      expect(instApiRes.success).toBe(true);
      for (const c of instApiRes.data.courses || []) {
        expect(c.universityId).toBe(tempInst.user.universityId);
      }

      // Create & delete a temporary institution programme in the UI
      await page.getByRole('button', { name: 'My Programmes' }).click();
      await page.getByRole('button', { name: '+ Create Programme' }).click();
      await page.fill('#prog-title', 'PW_E2E_TEMP Inst Programme');
      await page.fill('#prog-months', '12');
      await page.fill('#prog-fee', '75000');
      await page.fill('#prog-desc', 'Temporary institution-scoped programme.');
      await page.getByRole('button', { name: 'Create Programme' }).click();

      const instRow = page.locator('tbody tr', { hasText: 'PW_E2E_TEMP Inst Programme' });
      await expect(instRow).toBeVisible();

      page.once('dialog', (dialog) => dialog.accept());
      await instRow.getByRole('button', { name: 'Delete' }).click();
      await expect(instRow).toHaveCount(0);

      expect(pageErrors).toEqual([]);
    } finally {
      await context.close();
      runHelper(['cleanup', String(tempInst.session.tokenId), String(tempInst.user.id)]);
    }
  });

  test('Responsive Layouts (1440x900, 768x1024, 390x844) & API Error/Empty States', async ({ browser }) => {
    const minted = runHelper(['mint_super_admin']);
    const viewports = [
      { name: 'desktop', width: 1440, height: 900 },
      { name: 'tablet', width: 768, height: 1024 },
      { name: 'mobile', width: 390, height: 844 },
    ];

    try {
      for (const vp of viewports) {
        const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
        await injectSessionCookies(context, minted.session);
        const page = await context.newPage();
        const pageErrors = [];
        page.on('pageerror', (err) => pageErrors.push(err.message));

        for (const route of ['/', '/courses', '/admin']) {
          await page.goto(route, { waitUntil: 'domcontentloaded' });
          if (route === '/admin') {
            await expect(page.getByRole('heading', { name: 'Platform Command Center' })).toBeVisible();
          } else if (route === '/courses') {
            await expect(page.locator('#catalog-hero-heading')).toBeVisible();
          } else {
            await expect(page.locator('h1').first()).toBeVisible();
          }
          const hasOverflow = await page.evaluate(
            () => document.documentElement.scrollWidth > window.innerWidth + 2
          );
          expect(hasOverflow, `Horizontal overflow on ${route} at ${vp.name}`).toBe(false);
        }

        expect(pageErrors).toEqual([]);
        await context.close();
      }

      // API Error State on /courses (no silent sample fallback)
      const errCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const errPage = await errCtx.newPage();
      await errPage.route('**/api/courses.php*', (route) =>
        route.fulfill({
          status: 503,
          contentType: 'application/json',
          body: JSON.stringify({ success: false, message: 'Database unavailable' }),
        })
      );
      await errPage.goto('/courses', { waitUntil: 'networkidle' });
      await expect(errPage.getByText('Unable to load programmes')).toBeVisible();
      await expect(errPage.locator('#course-cards-grid')).toHaveCount(0);
      await errCtx.close();

      // Empty Database State on /courses
      const emptyCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const emptyPage = await emptyCtx.newPage();
      await emptyPage.route('**/api/courses.php*', (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: { count: 0, courses: [], taxonomy: { qualificationLevels: [], fields: [] } },
          }),
        })
      );
      await emptyPage.goto('/courses', { waitUntil: 'networkidle' });
      await expect(emptyPage.getByText('No matching programmes found')).toBeVisible();
      await expect(emptyPage.locator('#course-cards-grid')).toHaveCount(0);
      await emptyCtx.close();
    } finally {
      runHelper(['cleanup', String(minted.session.tokenId), '0']);
    }
  });
});
