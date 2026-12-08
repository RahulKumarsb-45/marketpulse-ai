import { test, expect } from '@playwright/test';

test.describe('MarketPulse AI — Phase 2 Simulator & Demo Businesses E2E', () => {
  test('public simulator works without login and supports optimization & responsiveness', async ({
    page,
  }) => {
    await page.goto('/simulator');
    await expect(
      page.getByRole('heading', { name: /marketing investment simulator/i }),
    ).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);

    await page.getByRole('button', { name: /run simulation/i }).click();
    await expect(page.getByRole('heading', { name: /simulation results/i })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: /hypothetical scenario comparison/i }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: /budget allocation assistant/i }),
    ).toBeVisible();
  });

  test('demo businesses directory and dashboard render fictional disclaimer and consistent data', async ({
    page,
  }) => {
    await page.goto('/demo-businesses');
    await expect(
      page.getByRole('heading', { name: /demo business profiles/i }),
    ).toBeVisible();
    await expect(
      page.getByText(/DEMO DATA — FICTIONAL BUSINESS — NOT REAL CUSTOMER DATA/i).first(),
    ).toBeVisible();

    await page.goto('/demo-businesses/rangriti-fashion-house');
    await expect(
      page.getByRole('heading', { name: /rangriti fashion house/i }),
    ).toBeVisible();
    await expect(
      page.getByText(/DEMO DATA — FICTIONAL BUSINESS — NOT REAL CUSTOMER DATA/i).first(),
    ).toBeVisible();
  });
});
