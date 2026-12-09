import { test, expect } from '@playwright/test';

test.describe('MarketPulse AI — Dual Theme, Responsive & UX Verification', () => {
  test('public routes have zero horizontal overflow at 360px', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    for (const pubRoute of ['/', '/login', '/register', '/simulator', '/demo-businesses']) {
      await page.goto(pubRoute);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow, `Overflow on ${pubRoute} at 360px`).toBe(false);
    }
  });

  test('persists Dark and Light themes across reload and navigation without overflow at 360px', async ({
    page,
  }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: 1366, height: 768 });
    const email = `theme.${Date.now()}.${Math.random().toString(36).slice(2, 6)}@marketpulse.test`;
    await page.goto('/register');
    await page.getByLabel(/full name/i).fill('Theme Tester');
    await page.getByLabel(/work email/i).fill(email);
    await page.getByLabel(/password/i).fill('SecurePass123!');
    await page.getByRole('button', { name: /create account/i }).click();
    await page.waitForURL(/\/workspaces\/new/);

    await page.getByLabel(/workspace name/i).fill('Theme Workspace');
    await page.getByRole('button', { name: /create workspace/i }).click();
    await page.waitForURL(/\/businesses/);

    // Switch to Dark mode in Account Settings
    await page.goto('/settings');
    await page.getByRole('radio', { name: /dark/i }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);

    // Persist across reload and navigation
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/dark/);

    await page.goto('/analytics/overview');
    await expect(page.locator('html')).toHaveClass(/dark/);
    await expect(page.getByRole('button', { name: /go to campaigns/i })).toBeVisible();

    await page.goto('/ai-analyst/overview');
    await expect(page.locator('html')).toHaveClass(/dark/);

    // Verify 360px overflow on authenticated routes
    await page.setViewportSize({ width: 360, height: 800 });
    for (const authRoute of ['/workspaces', '/businesses', '/analytics/overview', '/ai-analyst/overview']) {
      await page.goto(authRoute);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow, `Overflow on ${authRoute} at 360px`).toBe(false);
    }

    // Switch back to Light mode
    await page.goto('/settings');
    await page.getByRole('radio', { name: /light/i }).click();
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    await page.reload();
    await expect(page.locator('html')).not.toHaveClass(/dark/);
  });
});
