import { test, expect } from '@playwright/test';

test.describe('MarketPulse AI — Phase 4 Analytics & BI E2E', () => {
  test('analytics overview, channels, funnel, revenue, profitability, campaigns, and businesses render cleanly', async ({
    page,
  }) => {
    const email = `p4e2e.${Date.now()}.${Math.random().toString(36).slice(2, 7)}@marketpulse.test`;

    await page.goto('/register');
    await page.getByLabel(/full name/i).fill('BI Analyst');
    await page.getByLabel(/work email/i).fill(email);
    await page.getByLabel(/password/i).fill('SecurePass123!');
    await page.getByRole('button', { name: /create account/i }).click();

    await page.waitForURL(/\/workspaces\/new/);
    await page.getByLabel(/workspace name/i).fill('P4 E2E Workspace');
    await page.getByRole('button', { name: /create workspace/i }).click();

    await page.waitForURL(/\/businesses/);

    // Visit all Phase 4 Analytics pages and verify no horizontal overflow
    const routes = [
      { path: '/analytics/overview', heading: /marketing analytics overview/i },
      { path: '/analytics/channels', heading: /marketing channel analytics/i },
      { path: '/analytics/funnel', heading: /marketing funnel analytics/i },
      { path: '/analytics/revenue', heading: /revenue intelligence/i },
      { path: '/analytics/profitability', heading: /profitability analytics/i },
      {
        path: '/analytics/campaigns',
        heading: /campaign performance & customer acquisition intelligence/i,
      },
      { path: '/analytics/businesses', heading: /business-level analytics/i },
    ];

    for (const r of routes) {
      await page.goto(r.path);
      await expect(page.getByRole('heading', { name: r.heading })).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow).toBe(false);
    }

    // Verify demo isolation banner on /analytics/businesses
    await expect(
      page.getByText(/DEMO DATA — FICTIONAL BUSINESS — NOT REAL CUSTOMER DATA/i).first(),
    ).toBeVisible();
  });
});
