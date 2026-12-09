import { test, expect } from '@playwright/test';

test.describe('MarketPulse AI — Direct Methodology & Sidebar Navigation', () => {
  test('public footer links navigate directly to /methodology without modal, and methodology explorer works', async ({
    page,
  }) => {
    for (const route of ['/', '/simulator', '/demo-businesses']) {
      await page.goto(route);
      const trigger = page
        .locator('footer')
        .getByRole('link', { name: /how it’s calculated/i })
        .first();
      await expect(trigger).toBeVisible();
      await trigger.click();

      await page.waitForURL(/\/methodology$/);
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(
        page.getByRole('heading', { name: /how it’s calculated/i }),
      ).toBeVisible();

      // Browser Back & Forward
      await page.goBack();
      await expect(page).toHaveURL(new RegExp(`${route === '/' ? '/$' : route}`));
      await page.goForward();
      await page.waitForURL(/\/methodology$/);
    }

    // Verify 26 formulas & 7 categories
    await expect(page.getByText(/26 verified formulas/i)).toBeVisible();
    for (const catLabel of [
      /dashboard & business kpis/i,
      /campaign management/i,
      /analytics & bi/i,
      /marketing simulator & budget allocation/i,
      /experiment lab/i,
      /ai analyst/i,
      /other modules/i,
    ]) {
      await expect(page.getByRole('tab', { name: catLabel })).toBeVisible();
    }

    // Expand All and verify all 26 entries have the 4-part structure
    await page.getByRole('button', { name: /expand all/i }).click();
    await expect(page.getByText('What is this?', { exact: true })).toHaveCount(26);
    await expect(page.getByText('Example with Calculation', { exact: true })).toHaveCount(26);
    await expect(page.getByText('What does the result mean?', { exact: true })).toHaveCount(26);

    // Verify no raw LaTeX or programming expressions are visible
    const bodyText = await page.locator('main').innerText();
    expect(bodyText).not.toContain('LaTeX:');
    expect(bodyText).not.toContain('\\text{');
    expect(bodyText).not.toContain('\\frac{');
    expect(bodyText).not.toContain('runMarketingSimulation(');
    expect(bodyText).not.toContain('CPC_mult');

    // Search & verify Z-Test card
    await page.getByLabel(/search formulas/i).fill('Z-Test');
    const zTestBtn = page.getByRole('button', {
      name: /pooled two-proportion z-test/i,
    });
    await expect(zTestBtn).toBeVisible();
    await expect(page.getByText(/Final Result: Z = 2\.7219/i)).toBeVisible();
    await expect(page.getByText(/edge cases & limitations/i).first()).toBeVisible();

    // Ensure no horizontal overflow
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2,
    );
    expect(overflow).toBe(false);
  });

  test('authenticated sidebar item after AI Analyst and footer navigate directly to /methodology', async ({
    page,
  }, testInfo) => {
    const isMobile = testInfo.project.name.includes('mobile');
    const email = `meth.${Date.now()}.${Math.random().toString(36).slice(2, 7)}@marketpulse.test`;

    await page.goto('/register');
    await page.getByLabel(/full name/i).fill('Methodology Tester');
    await page.getByLabel(/work email/i).fill(email);
    await page.getByLabel(/password/i).fill('SecurePass123!');
    await page.getByRole('button', { name: /create account/i }).click();

    await page.waitForURL(/\/workspaces\/new/);
    await page.getByLabel(/workspace name/i).fill('Methodology Workspace');
    await page.getByRole('button', { name: /create workspace/i }).click();
    await page.waitForURL(/\/businesses/);

    // Verify footer direct navigation from Dashboard & Campaigns
    for (const appRoute of ['/dashboard', '/campaigns']) {
      await page.goto(appRoute);
      const footerLink = page
        .locator('footer')
        .getByRole('link', { name: /how it’s calculated/i })
        .first();
      await expect(footerLink).toBeVisible();
      await footerLink.click();
      await page.waitForURL(/\/methodology$/);
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await page.goBack();
      await page.waitForURL(new RegExp(`${appRoute}$`));
    }

    // Verify sidebar item order immediately after AI Analyst
    await page.goto('/dashboard');
    if (isMobile) {
      await page.getByRole('button', { name: /open navigation menu/i }).click();
    }

    await expect(
      page.locator('aside nav a[href="/methodology"]:visible'),
    ).toBeVisible();
    const navLinks = page.locator('aside nav a:visible');
    const labels = await navLinks.allInnerTexts();
    const aiIdx = labels.findIndex((t) => t.includes('AI Analyst'));
    const methIdx = labels.findIndex((t) => t.includes('How It’s Calculated'));
    expect(aiIdx).toBeGreaterThan(-1);
    expect(methIdx).toBe(aiIdx + 1);

    if (!isMobile) {
      // Test collapsed sidebar accessibility
      await page.getByRole('button', { name: /collapse sidebar/i }).click();
      const collapsedLink = page.locator('aside nav a[href="/methodology"]:visible');
      await expect(collapsedLink).toHaveAttribute('title', 'How It’s Calculated');
      await expect(collapsedLink).toHaveAttribute(
        'aria-label',
        'How It’s Calculated',
      );
      await collapsedLink.click();
    } else {
      await page.locator('aside nav a[href="/methodology"]:visible').click();
    }

    await page.waitForURL(/\/methodology$/);
    await expect(
      page.getByRole('heading', { name: /how it’s calculated/i }),
    ).toBeVisible();

    // Browser Back returns to /dashboard
    await page.goBack();
    await page.waitForURL(/\/dashboard$/);
  });
});
