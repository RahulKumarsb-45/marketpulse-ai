import { test, expect } from '@playwright/test';

test.describe('MarketPulse AI — Global Home Navigation & Back Button', () => {
  test('brand logo navigates to / and global back button works across direct, refresh, and nested flows', async ({
    page,
  }) => {
    test.setTimeout(60000);
    const email = `nav.${Date.now()}.${Math.random().toString(36).slice(2, 6)}@marketpulse.test`;

    // /login and /register have no Back button; logo click navigates to /
    await page.goto('/login');
    await expect(page.getByRole('button', { name: /go back/i })).toHaveCount(0);
    await page.getByRole('link', { name: /marketpulse ai home/i }).click();
    await expect(page).toHaveURL(/\/$/);

    // Register & create workspace
    await page.goto('/register');
    await expect(page.getByRole('button', { name: /go back/i })).toHaveCount(0);
    await page.getByLabel(/full name/i).fill('Nav Tester');
    await page.getByLabel(/work email/i).fill(email);
    await page.getByLabel(/password/i).fill('SecurePass123!');
    await page.getByRole('button', { name: /create account/i }).click();
    await page.waitForURL(/\/workspaces\/new/);

    await page.getByLabel(/workspace name/i).fill('Nav Workspace');
    await page.getByRole('button', { name: /create workspace/i }).click();
    await page.waitForURL(/\/businesses/);

    // 1. Logo click from /businesses -> /
    await page.getByRole('link', { name: /marketpulse ai home/i }).first().click();
    await expect(page).toHaveURL(/\/$/);

    // 2. Logo click from /analytics/overview -> /
    await page.goto('/analytics/overview');
    await page.getByRole('link', { name: /marketpulse ai home/i }).first().click();
    await expect(page).toHaveURL(/\/$/);

    // 3. Logo click from /ai-analyst/overview -> /
    await page.goto('/ai-analyst/overview');
    await page.getByRole('link', { name: /marketpulse ai home/i }).first().click();
    await expect(page).toHaveURL(/\/$/);

    // 4. Logo click from /settings -> /
    await page.goto('/settings');
    await page.getByRole('link', { name: /marketpulse ai home/i }).first().click();
    await expect(page).toHaveURL(/\/$/);

    // 5. Back button from nested page (/businesses/new -> /businesses) without duplicate back button
    await page.goto('/businesses');
    await page.goto('/businesses/new');
    await expect(page.getByRole('link', { name: /back to businesses/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /go back/i })).toHaveCount(0);
    await page.getByRole('link', { name: /back to businesses/i }).click();
    await expect(page).toHaveURL(/\/businesses$/);

    // 6. Back button after browser refresh on /analytics/overview
    await page.goto('/analytics/overview');
    await page.reload();
    await page.getByRole('button', { name: /go back/i }).click();
    await expect(page).toHaveURL(/\/businesses$/);

    // 7. Direct URL entry /settings in fresh tab-like history -> fallback works cleanly
    await page.evaluate(() => window.sessionStorage.removeItem('mp_nav_trail'));
    await page.goto('/settings');
    await page.getByRole('button', { name: /go back/i }).click();
    await expect(page).toHaveURL(/\/(dashboard|businesses|workspaces)$/);
  });
});
