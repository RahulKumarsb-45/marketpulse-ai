import { test, expect } from '@playwright/test';

test.describe('MarketPulse AI — Phase 6 AI Analyst E2E & Responsive', () => {
  test('AI Analyst pages render cleanly and handle AI-disabled mode gracefully', async ({
    page,
  }) => {
    const email = `p6e2e.${Date.now()}.${Math.random().toString(36).slice(2, 7)}@marketpulse.test`;

    await page.goto('/register');
    await page.getByLabel(/full name/i).fill('AI Reviewer');
    await page.getByLabel(/work email/i).fill(email);
    await page.getByLabel(/password/i).fill('SecurePass123!');
    await page.getByRole('button', { name: /create account/i }).click();

    await page.waitForURL(/\/workspaces\/new/);
    await page.getByLabel(/workspace name/i).fill('P6 E2E Workspace');
    await page.getByRole('button', { name: /create workspace/i }).click();
    await page.waitForURL(/\/businesses/);

    const routes = [
      { path: '/ai-analyst/overview', heading: /ai marketing analyst/i },
      { path: '/ai-analyst/chat', heading: /natural language marketing chat/i },
      { path: '/ai-analyst/recommendations', heading: /advisory marketing recommendations/i },
      { path: '/ai-analyst/reports', heading: /ai marketing reports/i },
      { path: '/ai-analyst/history', heading: /ai usage & request history/i },
    ];

    for (const r of routes) {
      await page.goto(r.path);
      await expect(page.getByRole('heading', { name: r.heading })).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow).toBe(false);
    }

    // Verify AI status badge reflects either live configuration or graceful unavailable state
    await page.goto('/ai-analyst/chat');
    await expect(
      page.getByText(/AI Ready \(|AI Provider Unavailable/i),
    ).toBeVisible();
  });
});
