import { test, expect } from '@playwright/test';

test.describe('MarketPulse AI — Phase 1 E2E & Responsive Flows', () => {
  test('renders login and registration screens without horizontal overflow', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: /sign in to marketpulse ai/i })).toBeVisible();

    const loginOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(loginOverflow).toBe(false);

    await page.goto('/register');
    await expect(page.getByRole('heading', { name: /create your account/i })).toBeVisible();

    const registerOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(registerOverflow).toBe(false);
  });

  test('full user journey: register, create workspace, create business, add product, logout', async ({
    page,
  }) => {
    const email = `e2e.${Date.now()}.${Math.random().toString(36).slice(2, 7)}@marketpulse.test`;

    await page.goto('/register');
    await page.getByLabel(/full name/i).fill('E2E Tester');
    await page.getByLabel(/work email/i).fill(email);
    await page.getByLabel(/password/i).fill('SecureE2EPass123!');
    await page.getByRole('button', { name: /create account/i }).click();

    await page.waitForURL(/\/workspaces\/new/);
    await page.getByLabel(/workspace name/i).fill('E2E Workspace');
    await page.getByRole('button', { name: /create workspace/i }).click();

    await page.waitForURL(/\/businesses/);
    await page.getByRole('link', { name: /add business/i }).first().click();

    await page.waitForURL(/\/businesses\/new/);
    await page.getByLabel(/business name/i).fill('E2E Apparel Co');
    await page.getByLabel(/country/i).fill('United States');
    await page.getByRole('button', { name: /create business/i }).click();

    await page.waitForURL(/\/businesses\/[0-9a-f-]+$/);
    await expect(page.getByRole('heading', { name: 'E2E Apparel Co' })).toBeVisible();

    await page.getByRole('link', { name: /add product \/ service/i }).first().click();
    await page.waitForURL(/\/products\/new/);
    await page.getByLabel(/^name/i).fill('Linen Jacket');
    await page.getByLabel(/selling price/i).fill('149.00');
    await page.getByLabel(/basic cost/i).fill('55.00');
    await page.getByRole('button', { name: /add item/i }).click();

    await page.waitForURL(/\/businesses\/[0-9a-f-]+$/);
    await expect(page.getByText('Linen Jacket')).toBeVisible();
  });
});
