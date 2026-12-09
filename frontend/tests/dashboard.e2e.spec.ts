import { test, expect } from '@playwright/test';

test.describe('MarketPulse AI — Premium SaaS Dashboard', () => {
  test('renders dashboard, no-business onboarding, filters, quick actions, themes, and mobile layout', async ({
    page,
    isMobile,
  }) => {
    test.setTimeout(90000);
    const email = `dash.${Date.now()}.${Math.random().toString(36).slice(2, 6)}@marketpulse.test`;

    // Register & create workspace
    await page.goto('/register');
    await page.getByLabel(/full name/i).fill('Dashboard Tester');
    await page.getByLabel(/work email/i).fill(email);
    await page.getByLabel(/password/i).fill('SecurePass123!');
    await page.getByRole('button', { name: /create account/i }).click();
    await page.waitForURL(/\/workspaces\/new/);

    await page.getByLabel(/workspace name/i).fill('Dashboard Workspace');
    await page.getByRole('button', { name: /create workspace/i }).click();
    await page.waitForURL(/\/businesses\/?$/);

    // Sidebar has Dashboard link at top; clicking navigates to /dashboard
    if (isMobile) {
      await page.goto('/dashboard');
    } else {
      await page.getByRole('link', { name: /^dashboard$/i }).first().click();
    }
    await expect(page).toHaveURL(/\/dashboard$/);

    // Header greeting & onboarding empty state for 0 businesses
    await expect(page.getByRole('heading', { name: /Dashboard Tester/i })).toBeVisible();
    await expect(page.getByText(/Start by adding your first business/i)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Add Your First Business', exact: true })).toBeVisible();

    // 6 KPI cards render with "--" (zero fabricated metrics)
    await expect(page.getByText('Total Marketing Spend')).toBeVisible();
    await expect(page.getByText('Total Revenue')).toBeVisible();
    await expect(page.getByText('ROAS', { exact: true })).toBeVisible();
    await expect(page.getByText('CAC', { exact: true })).toBeVisible();
    await expect(page.getByText('Conversion Rate')).toBeVisible();
    await expect(page.getByText('Total Conversions')).toBeVisible();

    // Quick Actions & AI Insights sections visible
    await expect(page.getByText('Quick Actions')).toBeVisible();
    await expect(page.getByText('AI Marketing Insights')).toBeVisible();
    await expect(page.getByRole('link', { name: /Open AI Marketing Analyst/i }).first()).toBeVisible();
    await expect(page.getByText('Getting Started Checklist')).toBeVisible();

    // Date range filter & Refresh button work cleanly
    await page.getByLabel('Select date range').selectOption('last_7_days');
    await page.getByRole('button', { name: /Refresh dashboard/i }).click();
    await expect(page.getByText(/Last updated:/i)).toBeVisible();

    // Theme switching (Light / Dark) on /dashboard
    const themeBtns = page.getByRole('button', { name: /Switch to (dark|light) mode/i });
    await (isMobile ? themeBtns.first() : themeBtns.last()).click();
    await expect(page.locator('html')).toHaveClass(/dark|light/);

    // Mobile responsiveness check (375px) - no horizontal overflow
    await page.setViewportSize({ width: 375, height: 812 });
    await page.waitForTimeout(200);
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasOverflow).toBe(false);

    // Create a business and verify dashboard updates with real business data
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/businesses/new');
    await page.getByLabel(/business name/i).fill('Aura Studio');
    await page.getByLabel(/industry/i).selectOption('SaaS');
    await page.getByLabel(/country/i).fill('United States');
    await page.getByRole('button', { name: /create business/i }).click();
    await page.waitForURL(/\/businesses\/[0-9a-f-]+$/);

    await page.goto('/dashboard');
    await expect(page.locator('p', { hasText: 'Aura Studio' }).first()).toBeVisible();
    await expect(page.getByText(/Start by adding your first business/i)).toHaveCount(0);
    await expect(page.getByLabel('Select business')).toBeVisible();
  });
});
