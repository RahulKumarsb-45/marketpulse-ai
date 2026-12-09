import { test, expect } from '@playwright/test';

test.describe('MarketPulse AI — Public Access & Auth Experience', () => {
  test('allows unauthenticated access to /, /simulator, /demo-businesses, and demo dashboards, while protecting /dashboard and /api/workspaces', async ({
    page,
    isMobile,
  }) => {
    test.setTimeout(90000);

    // 1. Open homepage without login
    await page.goto('/');
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole('heading', { name: /Plan, simulate, and prove/i }),
    ).toBeVisible();

    // 12. Public navigation works on desktop & mobile (13. Light & Dark themes)
    if (isMobile) {
      await page.getByRole('button', { name: /open navigation menu/i }).click();
      await expect(page.getByRole('navigation', { name: /mobile public navigation/i })).toBeVisible();
      await expect(page.getByRole('link', { name: /Investment Simulator/i }).last()).toBeVisible();
      await expect(page.getByRole('link', { name: /Demo Businesses/i }).last()).toBeVisible();
      await expect(page.getByRole('link', { name: /^Login$/i }).last()).toBeVisible();
      await expect(page.getByRole('link', { name: /Create Account/i }).last()).toBeVisible();
    } else {
      await expect(page.getByRole('link', { name: /Investment Simulator/i }).first()).toBeVisible();
      await expect(page.getByRole('link', { name: /Demo Businesses/i }).first()).toBeVisible();
      await expect(page.getByRole('link', { name: /^Login$/i }).first()).toBeVisible();
      await expect(page.getByRole('link', { name: /Create Account/i }).first()).toBeVisible();
    }

    // Theme toggle works on public shell
    await page.getByRole('button', { name: /Switch to (dark|light) mode/i }).first().click();
    await expect(page.locator('html')).toHaveClass(/dark|light/);

    // 2 & 3. Open Investment Simulator without login & run a complete simulation
    await page.goto('/simulator');
    await expect(page.getByRole('heading', { name: /Marketing Investment Simulator/i })).toBeVisible();
    await page.getByRole('button', { name: /Run Simulation/i }).click();
    await expect(page.getByText(/Scenario Comparison/i).first()).toBeVisible();

    // 4, 5 & 6. Open Demo Businesses without login, see all 5 demos, open a demo dashboard
    await page.goto('/demo-businesses');
    await expect(page.getByRole('heading', { name: /Demo Business Profiles/i })).toBeVisible();
    await expect(
      page.getByRole('alert').filter({ hasText: /DEMO DATA — FICTIONAL BUSINESS/i }),
    ).toBeVisible();
    const viewButtons = page.getByRole('link', { name: /View Dashboard/i });
    await expect(viewButtons).toHaveCount(5);

    await viewButtons.first().click();
    await expect(page).toHaveURL(/\/demo-businesses\/.+/);
    await expect(page.getByText('DEMO DATA').first()).toBeVisible();

    // 7 & 8. Login page has no Back button and logo navigates to /
    await page.goto('/login');
    await expect(page.getByRole('button', { name: /go back/i })).toHaveCount(0);
    await page.getByRole('link', { name: /marketpulse ai home/i }).click();
    await expect(page).toHaveURL(/\/$/);

    // 9. Register page has no Back button
    await page.goto('/register');
    await expect(page.getByRole('button', { name: /go back/i })).toHaveCount(0);

    // 10. Private Dashboard redirects unauthenticated users to /login
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login$/);

    // 11. Private workspace API cannot be accessed publicly
    const apiRes = await page.request.get('/api/workspaces');
    expect(apiRes.status()).toBe(401);
  });
});
