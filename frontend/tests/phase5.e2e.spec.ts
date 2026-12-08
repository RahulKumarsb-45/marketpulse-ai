import { test, expect } from '@playwright/test';

test.describe('MarketPulse AI — Phase 5 Experiment Lab E2E & Responsive', () => {
  test('create experiment, calculate sample size, log observations, view results, record decision, compare', async ({
    page,
  }) => {
    const email = `p5e2e.${Date.now()}.${Math.random().toString(36).slice(2, 7)}@marketpulse.test`;

    await page.goto('/register');
    await page.getByLabel(/full name/i).fill('Experiment Lead');
    await page.getByLabel(/work email/i).fill(email);
    await page.getByLabel(/password/i).fill('SecurePass123!');
    await page.getByRole('button', { name: /create account/i }).click();

    await page.waitForURL(/\/workspaces\/new/);
    await page.getByLabel(/workspace name/i).fill('P5 E2E Workspace');
    await page.getByRole('button', { name: /create workspace/i }).click();

    await page.waitForURL(/\/businesses/);
    await page.getByRole('link', { name: /add business/i }).first().click();
    await page.waitForURL(/\/businesses\/new/);
    await page.getByLabel(/business name/i).fill('P5 E2E Store');
    await page.getByLabel(/country/i).fill('India');
    await page.getByRole('button', { name: /create business/i }).click();
    await page.waitForURL(/\/businesses\/[0-9a-f-]+$/);

    await page.getByRole('link', { name: /add product \/ service/i }).first().click();
    await page.waitForURL(/\/products\/new/);
    await page.getByLabel(/^name/i).fill('Test Product');
    await page.getByLabel(/selling price/i).fill('1000');
    await page.getByLabel(/basic cost/i).fill('400');
    await page.getByRole('button', { name: /add item/i }).click();
    await page.waitForURL(/\/businesses\/[0-9a-f-]+$/);

    // Create Experiment
    await page.goto('/experiments/new');
    await page.getByLabel(/experiment name/i).fill('Hero CTA Test');
    await page.getByLabel(/hypothesis/i).fill('Clear CTA button improves visitor conversion rate.');
    await page.getByRole('button', { name: /create experiment/i }).click();
    await page.waitForURL(/\/experiments\/[0-9a-f-]+$/);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);

    // Sample size calculator
    await page.getByRole('button', { name: /calculate sample size/i }).click();
    await expect(page.getByText(/required \/ variant/i)).toBeVisible();

    // Log observation for Variant A
    await page.getByLabel('Visitors', { exact: true }).fill('1000');
    await page.getByLabel(/conversions/i).fill('50');
    await page.getByLabel(/conversions/i).press('Enter');

    // View Results & Record Decision
    await page.getByRole('link', { name: /view results & decisions/i }).click();
    await page.waitForURL(/\/experiments\/[0-9a-f-]+\/results/);
    await expect(page.getByText(/statistical analysis & uncertainty/i)).toBeVisible();

    await page
      .getByLabel(/decision explanation/i)
      .fill('Continuing test until treatment observations reach minimum sample size.');
    await page.getByLabel(/decision explanation/i).press('Tab');
    await page.getByRole('button', { name: /record decision/i }).click();
    await expect(page.getByText('CONTINUE_TESTING').first()).toBeVisible();

    // Compare Experiments
    await page.goto('/experiments/compare');
    await expect(
      page.getByRole('heading', { name: /experiment comparison/i }),
    ).toBeVisible();
  });
});
