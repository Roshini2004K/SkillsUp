import { expect, test } from '@playwright/test';

test.describe('SkillsPath Database Synchronization E2E', () => {
  test('Public API returns 30 published courses and dynamic taxonomy; Admin API enforces auth', async ({ request }) => {
    const pubRes = await request.get('/api/courses.php');
    expect(pubRes.status()).toBe(200);
    const pubJson = await pubRes.json();
    expect(pubJson.success).toBe(true);
    expect(pubJson.data.count).toBeGreaterThanOrEqual(30);
    expect(pubJson.data.courses.length).toBe(pubJson.data.count);

    const levels = pubJson.data.taxonomy?.qualificationLevels || [];
    expect(levels).toContain("Bachelor's Degree");
    expect(levels).toContain("Master's Degree");
    expect(levels).toContain('MBA');
    expect(levels).toContain('PG Diploma');
    expect(levels).toContain('Diploma');
    expect(levels).toContain('Professional Certificate');
    expect(levels).toContain('Short Course');

    const adminRes = await request.get('/api/admin/courses.php');
    expect(adminRes.status()).toBe(401);

    const instRes = await request.get('/api/institution/courses.php');
    expect(instRes.status()).toBe(401);
  });

  test('Home page displays dynamic qualification levels from MySQL without hardcoded fallback', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const levelGroup = page.getByRole('group', { name: 'Filter by qualification level' });
    await expect(levelGroup).toBeVisible();
    await expect(levelGroup.getByRole('button', { name: "Bachelor's Degree" })).toBeVisible();
    await expect(levelGroup.getByRole('button', { name: "Master's Degree" })).toBeVisible();
    await expect(levelGroup.getByRole('button', { name: 'MBA' })).toBeVisible();
    await expect(levelGroup.getByRole('button', { name: 'PG Diploma' })).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test('Courses Catalogue shows exact DB programmes and filters work', async ({ page, request }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const pubRes = await request.get('/api/courses.php');
    const pubJson = await pubRes.json();
    const totalCourses = Number(pubJson?.data?.count ?? 0);
    expect(totalCourses).toBeGreaterThanOrEqual(30);

    await page.goto('/courses');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('#results-count')).toHaveText(`Showing 6 of ${totalCourses} programmes`);

    const searchInput = page.locator('#catalogue-section input[type="search"], #catalogue-section input[placeholder*="Search"]').first();
    await searchInput.fill('Bachelor');
    await expect(page.locator('#course-cards-grid')).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test('Course Details & Admissions pages load DB programmes cleanly', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/courses/bsc-computer-science-cloud-systems');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h1').first()).toContainText('Computer Science');

    await page.goto('/admissions');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('#enquiry-form')).toBeVisible();

    expect(pageErrors).toEqual([]);
  });
});
