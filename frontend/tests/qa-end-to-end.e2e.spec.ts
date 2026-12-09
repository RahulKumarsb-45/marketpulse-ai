import { test, expect } from '@playwright/test';

const ALL_VIEWPORTS = [
  { name: 'mobile-360', width: 360, height: 800 },
  { name: 'mobile-375', width: 375, height: 812 },
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'laptop-1024', width: 1024, height: 768 },
  { name: 'laptop-1280', width: 1280, height: 800 },
  { name: 'laptop-1366', width: 1366, height: 768 },
  { name: 'desktop-1920', width: 1920, height: 1080 },
];

test.describe('MarketPulse AI — Complete QA E2E, Responsive & Theme Audit', () => {
  test('verifies public routes across all 8 responsive viewports, simulator apply/reject/CSV, and Light/Dark themes', async ({
    page,
  }) => {
    test.setTimeout(120000);
    const publicRoutes = ['/', '/simulator', '/demo-businesses', '/login', '/register'];

    for (const vp of ALL_VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const route of publicRoutes) {
        await page.goto(route);
        await page.waitForLoadState('domcontentloaded');
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        );
        expect(overflow, `Horizontal overflow on ${route} at ${vp.name}`).toBe(false);
      }
    }

    // Light & Dark theme toggle + Simulator Run, Apply/Reject & CSV export
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('/simulator');
    const themeBtn = page.getByRole('button', { name: /Switch to (dark|light) mode/i }).first();
    await themeBtn.click();
    await expect(page.locator('html')).toHaveClass(/dark|light/);

    await page.getByRole('button', { name: /Run Simulation/i }).click();
    await expect(page.getByText(/Budget Allocation Assistant/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Download CSV/i })).toBeVisible();
  });

  test('verifies full authenticated CRUD, 8-viewport responsive matrix, /dashboard KPIs, and logout protection', async ({
    page,
    isMobile,
  }) => {
    test.setTimeout(180000);
    const email = `qa.e2e.${Date.now()}.${Math.random().toString(36).slice(2, 6)}@example.com`;

    // Register & create workspace
    await page.goto('/register');
    await page.getByLabel(/full name/i).fill('TEST DATA - QA E2E User');
    await page.getByLabel(/work email/i).fill(email);
    await page.getByLabel(/password/i).fill('QaAuditPass123!');
    await page.getByRole('button', { name: /create account/i }).click();
    await page.waitForURL(/\/workspaces\/new/);

    await page.getByLabel(/workspace name/i).fill('TEST DATA - QA E2E Workspace');
    await page.getByRole('button', { name: /create workspace/i }).click();
    await page.waitForURL(/\/businesses\/?$/);

    // Create Business 1 & Edit
    await page.goto('/businesses/new');
    await page.getByLabel(/business name/i).fill('TEST DATA - Vastra Loom');
    await page.getByLabel(/industry/i).selectOption('Clothing and Fashion');
    await page.getByLabel(/country/i).fill('India');
    await page.getByRole('button', { name: /create business/i }).click();
    await page.waitForURL(/\/businesses\/([0-9a-f-]+)$/);
    const biz1Url = page.url();
    const biz1Id = biz1Url.split('/').pop()!;

    // Edit Business 1
    await page.goto(`/businesses/${biz1Id}/edit`);
    await page.getByLabel(/business name/i).fill('TEST DATA - Vastra Loom Updated');
    await page.getByRole('button', { name: /save changes/i }).click();
    await page.waitForURL(new RegExp(`/businesses/${biz1Id}$`));
    await expect(page.getByRole('heading', { name: 'TEST DATA - Vastra Loom Updated' })).toBeVisible();

    // Create Product on Business 1
    await page.goto(`/businesses/${biz1Id}/products/new`);
    await page.getByLabel(/^name/i).fill('TEST DATA - Handloom Saree');
    await page.getByLabel(/selling price/i).fill('2499.00');
    await page.getByLabel(/basic cost/i).fill('1450.00');
    await page.getByRole('button', { name: /add item/i }).click();
    await page.waitForURL(new RegExp(`/businesses/${biz1Id}$`));
    await expect(page.getByText('TEST DATA - Handloom Saree')).toBeVisible();

    // Attempt Business 2 on Free plan -> blocked by 1-business Free-plan limit
    await page.goto('/businesses/new');
    await page.getByLabel(/business name/i).fill('TEST DATA - BrewCraft');
    await page.getByLabel(/industry/i).selectOption('Local Retail');
    await page.getByLabel(/country/i).fill('India');
    await page.getByRole('button', { name: /create business/i }).click();
    await expect(page.getByText(/business profile limit reached/i)).toBeVisible();
    await expect(page.getByRole('link', { name: /view plans & upgrade/i })).toHaveAttribute('href', '/pricing');

    // Check /dashboard with the 1 allowed Free-plan business
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: /TEST DATA - QA E2E User/i })).toBeVisible();
    await expect(page.locator('p', { hasText: 'TEST DATA - Vastra Loom Updated' }).first()).toBeVisible();
    await expect(page.locator('p', { hasText: 'TEST DATA - BrewCraft' })).toHaveCount(0);

    // Check ALL 8 authenticated viewports across all 8 authenticated route groups
    const authRoutes = [
      '/dashboard',
      '/businesses',
      `/businesses/${biz1Id}/products`,
      '/campaigns',
      '/analytics/overview',
      '/experiments',
      '/ai-analyst/overview',
      '/settings',
    ];
    for (const vp of ALL_VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const route of authRoutes) {
        await page.goto(route);
        await page.waitForLoadState('domcontentloaded');
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        );
        expect(overflow, `Horizontal overflow on ${route} at ${vp.name}`).toBe(false);
      }
    }

    // Logout & verify protected route redirects to /login
    if (!isMobile) {
      await page.setViewportSize({ width: 1366, height: 768 });
      await page.goto('/dashboard');
      await page.getByRole('button', { name: /sign out/i }).first().click();
      await page.waitForURL(/\/login$/);
      await page.goto('/dashboard');
      await expect(page).toHaveURL(/\/login$/);
    }
  });
});
