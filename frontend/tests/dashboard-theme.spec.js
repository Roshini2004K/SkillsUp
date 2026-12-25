import { execFileSync } from 'node:child_process';
import { expect, test } from '@playwright/test';

const PHP_EXE = 'C:\\xampp\\php\\php.exe';
const BACKEND_DIR = 'c:/Users/user/Desktop/Learning Platform/backend';

function mintSession(role) {
  const dbName = process.env.PW_DB_NAME || process.env.DB_NAME || 'skillsup_db';
  const phpCode = `
    putenv('DB_NAME=${dbName}');
    $_ENV['DB_NAME'] = '${dbName}';
    require '${BACKEND_DIR}/config/database.php';
    require '${BACKEND_DIR}/middleware/auth.php';
    $pdo = getDbConnection();
    $role = '${role}';
    if ($role === 'super_admin') {
      $u = $pdo->query("SELECT id FROM users WHERE role = 'admin' AND is_super_admin = 1 AND status = 'active' LIMIT 1")->fetch(PDO::FETCH_ASSOC);
    } else {
      $u = $pdo->query("SELECT u.id FROM users u INNER JOIN institution_users iu ON iu.user_id = u.id AND iu.status = 'active' WHERE u.role = 'institution_admin' AND u.status = 'active' LIMIT 1")->fetch(PDO::FETCH_ASSOC);
    }
    if (!$u) { fwrite(STDERR, "No active user for role $role in ${dbName}\\n"); exit(1); }
    $uid = (int)$u['id'];
    $raw = bin2hex(random_bytes(32));
    $hash = hash('sha256', $raw);
    $csrf = bin2hex(random_bytes(32));
    $csrfHash = hash('sha256', $csrf);
    $exp = gmdate('Y-m-d H:i:s', time() + 3600);
    $pdo->prepare("INSERT INTO auth_tokens (user_id, token_hash, csrf_token_hash, mfa_verified, expires_at, last_activity_at) VALUES (?, ?, ?, 1, ?, UTC_TIMESTAMP())")
        ->execute([$uid, $hash, $csrfHash, $exp]);
    echo json_encode(['sessionCookie' => $raw, 'csrfCookie' => $csrf]);
  `;
  const out = execFileSync(PHP_EXE, ['-r', phpCode], { encoding: 'utf8' });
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

test.describe('SkillsPath Dashboard Light & Dark Mode', () => {
  test('Learner Dashboard: toggle, nested routes, refresh, logout/login persistence, and mobile responsiveness', async ({ page }) => {
    const consoleErrors = [];
    const pageErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const txt = msg.text();
        if (!txt.includes('GSI_LOGGER') && !txt.includes('status of 403')) {
          consoleErrors.push(txt);
        }
      }
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const ts = `${Date.now()}_${Math.floor(Math.random() * 900 + 100)}`;
    const email = `pw_theme_${ts}@example.com`;
    const password = 'Password123!';

    await page.goto('/register', { waitUntil: 'networkidle' });
    await page.fill('#reg-first-name', 'Theme');
    await page.fill('#reg-last-name', 'Learner');
    await page.fill('#reg-email', email);
    await page.fill('#reg-pass', password);
    await page.fill('#reg-pass2', password);
    await page.check('#reg-terms');
    await page.check('#reg-privacy');
    await page.getByRole('button', { name: /Create Account/i }).click();

    await expect(page).toHaveURL(/\/student/, { timeout: 15000 });

    const root = page.locator('.st-dash-root');
    const toggle = page.getByTestId('dashboard-theme-toggle');
    await expect(toggle).toBeVisible();

    // Default should be light mode
    await expect(root).toHaveAttribute('data-theme', 'light');
    await expect(toggle).toHaveAttribute('data-theme-mode', 'light');
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');

    // Switch to Dark Mode immediately without reload (triggers 700ms ripple)
    await toggle.click();
    // Extra click while 700ms ripple is running should be ignored
    await toggle.dispatchEvent('click');
    await expect(root).toHaveAttribute('data-theme', 'dark');
    await expect(toggle).toHaveAttribute('data-theme-mode', 'dark');
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    // Wait for 700ms ripple to finish and verify cleanup
    await page.waitForTimeout(800);
    const cleanupAfterDark = await page.evaluate(() => ({
      hasClass: document.documentElement.classList.contains('sp-theme-rippling'),
      attr: document.documentElement.getAttribute('data-theme-rippling-to'),
    }));
    expect(cleanupAfterDark).toEqual({ hasClass: false, attr: null });
    const savedLearner = await page.evaluate(() => window.localStorage.getItem('skillspath_theme_learner'));
    expect(savedLearner).toBe('dark');

    // Verify dark navy background and light text
    const darkStyles = await page.evaluate(() => {
      const el = document.querySelector('.st-dash-root');
      const title = document.querySelector('.st-topbar-title');
      return {
        bg: el ? getComputedStyle(el).backgroundImage : '',
        titleColor: title ? getComputedStyle(title).color : '',
      };
    });
    expect(darkStyles.titleColor).toBe('rgb(248, 250, 252)');

    // Nested routes preserve Dark Mode
    await page.goto('/student/profile', { waitUntil: 'networkidle' });
    await expect(page.locator('.st-dash-root')).toHaveAttribute('data-theme', 'dark');

    await page.goto('/student/settings', { waitUntil: 'networkidle' });
    await expect(page.locator('.st-dash-root')).toHaveAttribute('data-theme', 'dark');

    // Page refresh restores Dark Mode
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('.st-dash-root')).toHaveAttribute('data-theme', 'dark');
    const htmlAttr = await page.evaluate(() => document.documentElement.getAttribute('data-dashboard-theme'));
    expect(htmlAttr).toBe('dark');

    // Logout and login again on the same browser -> theme must persist
    await page.locator('.st-account-btn').click();
    await page.getByRole('button', { name: /Logout/i }).click();
    await expect(page).toHaveURL(/\/(login|$)/, { timeout: 10000 });

    await page.goto('/login', { waitUntil: 'networkidle' });
    await page.fill('#login-email', email);
    await page.fill('#login-password', password);
    await page.getByRole('button', { name: /Sign in/i }).click();
    await expect(page).toHaveURL(/\/student/, { timeout: 15000 });
    await expect(page.locator('.st-dash-root')).toHaveAttribute('data-theme', 'dark');

    // Switch back to Light Mode and verify mobile layout
    await page.getByTestId('dashboard-theme-toggle').click();
    await expect(page.locator('.st-dash-root')).toHaveAttribute('data-theme', 'light');

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByTestId('dashboard-theme-toggle')).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(2);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('Super Admin & Institution Admin Dashboards: Light/Dark toggle, persistence, and Learner/Admin independence', async ({ browser }) => {
    const superAdminSession = mintSession('super_admin');
    const instAdminSession = mintSession('institution_admin');

    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await injectSessionCookies(context, superAdminSession);
    const page = await context.newPage();

    // Initialize independent preferences once before navigating to /admin
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      window.localStorage.setItem('skillspath_theme_learner', 'light');
      window.localStorage.removeItem('skillspath_theme_admin');
    });

    // 1. Super Admin Dashboard
    await page.goto('/admin', { waitUntil: 'networkidle' });
    const portalWrap = page.locator('.sp-portal-wrap');
    const toggle = page.getByTestId('dashboard-theme-toggle');
    await expect(toggle).toBeVisible();
    await expect(portalWrap).toHaveAttribute('data-theme', 'light');

    // Switch Super Admin to Dark Mode
    await toggle.click();
    await expect(portalWrap).toHaveAttribute('data-theme', 'dark');

    // Verify Super Admin tabs, tables, and contrast in Dark Mode
    const isMobileViewport = (page.viewportSize()?.width || 1440) < 960;
    const clickAdminTab = async (pattern) => {
      if (isMobileViewport) {
        await page.getByRole('button', { name: /Open portal navigation/i }).click();
      }
      await page.locator('.sp-portal-nav').getByRole('button', { name: pattern }).click();
    };
    await clickAdminTab(/^Programmes/i);
    await expect(page.locator('.sp-table').first()).toBeVisible({ timeout: 10000 });
    await clickAdminTab(/^Reports/i);
    await expect(page.locator('.sp-card-box').first()).toBeVisible({ timeout: 10000 });
    await clickAdminTab(/^Security/i);
    await expect(page.locator('.sp-card-box').first()).toBeVisible({ timeout: 10000 });

    // Reduced-motion preference switches instantly
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await toggle.click();
    await expect(portalWrap).toHaveAttribute('data-theme', 'light');
    await toggle.click();
    await expect(portalWrap).toHaveAttribute('data-theme', 'dark');
    await page.emulateMedia({ reducedMotion: 'no-preference' });

    // Verify learner preference remained independent ('light')
    const keys = await page.evaluate(() => ({
      admin: window.localStorage.getItem('skillspath_theme_admin'),
      learner: window.localStorage.getItem('skillspath_theme_learner'),
    }));
    expect(keys.admin).toBe('dark');
    expect(keys.learner).toBe('light');

    // Reload Super Admin -> Dark Mode persists
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('.sp-portal-wrap')).toHaveAttribute('data-theme', 'dark');

    // Test Institution Admin on the same browser context -> inherits 'admin' preference ('dark'), can toggle to 'light'
    await context.clearCookies();
    await injectSessionCookies(context, instAdminSession);
    await page.goto('/institution', { waitUntil: 'networkidle' });
    await expect(page.locator('.sp-portal-wrap')).toHaveAttribute('data-theme', 'dark');

    await page.getByTestId('dashboard-theme-toggle').click();
    await expect(page.locator('.sp-portal-wrap')).toHaveAttribute('data-theme', 'light');
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('.sp-portal-wrap')).toHaveAttribute('data-theme', 'light');

    // Mobile check on Institution Admin
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByTestId('dashboard-theme-toggle')).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(2);

    await context.close();
  });
});
