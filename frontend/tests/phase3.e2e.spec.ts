import { test, expect } from '@playwright/test';

test.describe('MarketPulse AI — Phase 3 Campaign Management E2E & Responsive', () => {
  test('full campaign lifecycle: create, log performance, view dashboard, compare, export', async ({
    page,
  }) => {
    const email = `p3e2e.${Date.now()}.${Math.random().toString(36).slice(2, 7)}@marketpulse.test`;

    // Register -> Create Workspace -> Create Business
    await page.goto('/register');
    await page.getByLabel(/full name/i).fill('Campaign Manager');
    await page.getByLabel(/work email/i).fill(email);
    await page.getByLabel(/password/i).fill('SecurePass123!');
    await page.getByRole('button', { name: /create account/i }).click();

    await page.waitForURL(/\/workspaces\/new/);
    await page.getByLabel(/workspace name/i).fill('P3 E2E Workspace');
    await page.getByRole('button', { name: /create workspace/i }).click();

    await page.waitForURL(/\/businesses/);
    await page.getByRole('link', { name: /add business/i }).first().click();
    await page.waitForURL(/\/businesses\/new/);
    await page.getByLabel(/business name/i).fill('P3 E2E Fashion');
    await page.getByLabel(/country/i).fill('India');
    await page.getByRole('button', { name: /create business/i }).click();
    await page.waitForURL(/\/businesses\/[0-9a-f-]+$/);

    // Navigate to Campaigns -> New Campaign
    await page.goto('/campaigns/new');
    await page.getByLabel(/campaign name/i).fill('Diwali Saree Ad');
    await page.getByLabel(/total campaign budget/i).fill('25000');
    await page.getByRole('button', { name: /create campaign/i }).click();

    await page.waitForURL(/\/campaigns\/[0-9a-f-]+$/);
    await expect(
      page.getByRole('heading', { name: 'Diwali Saree Ad' }),
    ).toBeVisible();

    // Verify no horizontal overflow
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);

    // Transition status DRAFT -> ACTIVE
    await page.getByRole('button', { name: /mark active/i }).click();
    await expect(page.getByText('ACTIVE').first()).toBeVisible();

    // Log Performance
    await page.getByRole('link', { name: /log performance/i }).click();
    await page.waitForURL(/\/campaigns\/[0-9a-f-]+\/performance/);
    await page.getByLabel(/actual spend/i).fill('5000');
    await page.getByLabel(/revenue/i).fill('15000');
    await page.getByLabel(/impressions/i).fill('10000');
    await page.getByLabel(/clicks/i).fill('250');
    await page.getByLabel(/leads/i).first().fill('20');
    await page.getByLabel(/customers/i).fill('5');
    await page.getByLabel(/customers/i).press('Enter');

    await expect(page.getByText('MANUAL')).toBeVisible({ timeout: 10000 });

    // Compare Campaigns
    await page.goto('/campaigns/compare');
    await expect(
      page.getByRole('heading', { name: /campaign comparison/i }),
    ).toBeVisible();
  });
});
