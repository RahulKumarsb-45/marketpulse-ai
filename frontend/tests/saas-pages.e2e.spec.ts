import { test, expect } from '@playwright/test';

test.describe('MarketPulse AI — About, Contact, Pricing & Subscription Flows', () => {
  test('public About, Contact, and Pricing pages navigate, validate, and render cleanly', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('footer')).toContainText('Copyright © 2026 MarketPulse AI.');
    await page.locator('footer').getByRole('link', { name: 'About', exact: true }).click();
    await page.waitForURL(/\/about$/);
    await expect(
      page.getByRole('heading', { name: /about marketpulse ai/i }),
    ).toBeVisible();
    await expect(
      page.getByText(/smarter marketing decisions\. measurable business growth\./i),
    ).toBeVisible();

    // Contact page validation & submission
    await page.locator('footer').getByRole('link', { name: 'Contact', exact: true }).click();
    await page.waitForURL(/\/contact$/);
    await expect(
      page.getByRole('heading', { name: /contact marketpulse ai/i }),
    ).toBeVisible();

    // Trigger client validation
    await page.getByRole('button', { name: /send message/i }).click();
    await expect(
      page.getByText(/full name must be at least 2 characters/i),
    ).toBeVisible();

    await page.getByLabel(/full name/i).fill('Ananya Patel');
    await page.getByLabel(/email address/i).fill('ananya@example.com');
    await page.getByLabel(/subject/i).fill('Pro Plan Question');
    await page.getByLabel(/inquiry type/i).selectOption('PRICING_SUBSCRIPTION');
    await page
      .getByLabel(/message/i)
      .fill('Testing contact form validation and database persistence.');
    await page.getByRole('button', { name: /send message/i }).click();
    await expect(page.getByText(/your inquiry has been recorded/i)).toBeVisible();

    // Pricing page & Monthly/Annual toggle
    await page.locator('footer').getByRole('link', { name: /pricing/i }).click();
    await page.waitForURL(/\/pricing$/);
    await expect(
      page.getByRole('heading', { name: /simple, transparent pricing/i }),
    ).toBeVisible();
    await expect(page.getByText('₹0', { exact: true })).toBeVisible();
    await expect(page.getByText('₹499', { exact: true })).toBeVisible();
    await expect(page.getByText('₹1,499', { exact: true })).toBeVisible();
    await expect(page.getByText(/excludes 18% gst/i).first()).toBeVisible();

    await page.getByRole('button', { name: /annual/i }).click();
    await expect(page.getByText(/20% annual discount/i).first()).toBeVisible();

    // Clicking Upgrade to Pro shows payment gateway notice (not fake success)
    await page.getByRole('button', { name: /upgrade to pro/i }).click();
    await expect(page.getByText(/not configured/i).first()).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2,
    );
    expect(overflow).toBe(false);
  });

  test('authenticated settings shows Free subscription & usage, and 2nd business triggers UpgradePrompt', async ({
    page,
  }) => {
    const email = `sube2e.${Date.now()}.${Math.random().toString(36).slice(2, 7)}@marketpulse.test`;

    await page.goto('/register');
    await page.getByLabel(/full name/i).fill('Sub E2E User');
    await page.getByLabel(/work email/i).fill(email);
    await page.getByLabel(/password/i).fill('SecurePass123!');
    await page.getByRole('button', { name: /create account/i }).click();

    await page.waitForURL(/\/workspaces\/new/);
    await page.getByLabel(/workspace name/i).fill('Sub E2E Workspace');
    await page.getByRole('button', { name: /create workspace/i }).click();
    await page.waitForURL(/\/businesses/);

    // Check Account Settings Subscription & Usage
    await page.goto('/settings');
    await expect(page.getByText(/subscription & usage/i)).toBeVisible();
    await expect(page.getByText(/free plan · active/i)).toBeVisible();

    // Create 1st business (allowed on Free)
    await page.goto('/businesses/new');
    await page.getByLabel(/business name/i).fill('First Free Biz');
    await page.getByLabel(/country/i).fill('India');
    await page.getByRole('button', { name: /create business/i }).click();
    await page.waitForURL(/\/businesses\/[0-9a-f-]+$/);

    // Attempt 2nd business -> blocked with UpgradePrompt
    await page.goto('/businesses/new');
    await page.getByLabel(/business name/i).fill('Second Blocked Biz');
    await page.getByLabel(/country/i).fill('India');
    await page.getByRole('button', { name: /create business/i }).click();

    await expect(page.getByText(/business profile limit reached/i)).toBeVisible();
    await expect(
      page.getByRole('link', { name: /view plans & upgrade/i }),
    ).toBeVisible();
  });

  test('homepage header and dashboard top header expose About, Pricing, Contact, and How Its Calculated on desktop and mobile', async ({
    page,
  }, testInfo) => {
    const isMobile = testInfo.project.name.includes('mobile');

    // 1. Public Homepage Header
    if (!isMobile) {
      await page.goto('/');
      const pubHeader = page.locator('header').first();
      const pubNav = page.locator('header nav[aria-label="Public navigation"]');
      await expect(pubNav).toBeVisible();
      const pubHeaderBox = await pubHeader.boundingBox();
      const pubNavBox = await pubNav.boundingBox();
      expect(pubHeaderBox).not.toBeNull();
      expect(pubNavBox).not.toBeNull();
      expect(
        Math.abs(
          pubNavBox!.x +
            pubNavBox!.width / 2 -
            (pubHeaderBox!.x + pubHeaderBox!.width / 2),
        ),
      ).toBeLessThan(8);
    }

    const publicLinks = [
      { label: 'About', url: /\/about$/ },
      { label: 'Pricing', url: /\/pricing$/ },
      { label: 'Contact', url: /\/contact$/ },
      { label: 'How It’s Calculated', url: /\/methodology$/ },
    ];

    for (const item of publicLinks) {
      await page.goto('/');
      if (isMobile) {
        await page.getByRole('button', { name: /open navigation menu/i }).click();
        await page
          .locator('header nav[aria-label="Mobile public navigation"]')
          .getByRole('link', { name: item.label, exact: true })
          .click();
      } else {
        await page
          .locator('header nav[aria-label="Public navigation"]')
          .getByRole('link', { name: item.label, exact: true })
          .click();
      }
      await page.waitForURL(item.url);
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await page.goBack();
      await page.waitForURL(/\/$/);
    }

    // 2. Authenticated Dashboard Header & Preserved Sidebar
    const email = `hdr.${Date.now()}.${Math.random().toString(36).slice(2, 7)}@marketpulse.test`;
    await page.goto('/register');
    await page.getByLabel(/full name/i).fill('Header Tester');
    await page.getByLabel(/work email/i).fill(email);
    await page.getByLabel(/password/i).fill('SecurePass123!');
    await page.getByRole('button', { name: /create account/i }).click();
    await page.waitForURL(/\/workspaces\/new/);
    await page.getByLabel(/workspace name/i).fill('Header Workspace');
    await page.getByRole('button', { name: /create workspace/i }).click();
    await page.waitForURL(/\/businesses/);

    await page.goto('/dashboard');
    if (isMobile) {
      await page.getByRole('button', { name: /open navigation menu/i }).click();
      const drawer = page.locator('aside:visible');
      // Sidebar bottom duplicate links removed; How It's Calculated stays in Intelligence
      await expect(drawer.getByRole('link', { name: 'About', exact: true })).toHaveCount(0);
      await expect(drawer.getByRole('link', { name: 'Pricing', exact: true })).toHaveCount(0);
      await expect(drawer.getByRole('link', { name: 'Contact', exact: true })).toHaveCount(0);
      await expect(drawer.getByRole('link', { name: 'How It’s Calculated', exact: true })).toBeVisible();
      await page.getByRole('button', { name: /close navigation menu/i }).click();
      // Footer provides compact links on mobile too
      await page.locator('footer').getByRole('link', { name: 'Pricing', exact: true }).click();
      await page.waitForURL(/\/pricing$/);
    } else {
      const headerNav = page.locator('header nav[aria-label="Header navigation"]');
      await expect(headerNav).toBeVisible();
      for (const item of publicLinks) {
        await expect(
          headerNav.getByRole('link', { name: item.label, exact: true }),
        ).toBeVisible();
      }
      // Verify header navigation is genuinely centered inside the top header
      const headerBox = await page.getByRole('banner').boundingBox();
      const navBox = await headerNav.boundingBox();
      expect(headerBox).not.toBeNull();
      expect(navBox).not.toBeNull();
      const headerCenterX = headerBox!.x + headerBox!.width / 2;
      const navCenterX = navBox!.x + navBox!.width / 2;
      expect(Math.abs(navCenterX - headerCenterX)).toBeLessThan(8);
      // Verify existing workspace badge & profile dropdown remain
      await expect(
        page.getByRole('banner').getByText('Header Workspace'),
      ).toBeVisible();
      await expect(
        page.getByRole('banner').getByRole('button', { name: /header tester/i }),
      ).toBeVisible();

      // Verify sidebar order preserved
      const sidebarLabels = await page.locator('aside nav a:visible').allInnerTexts();
      const aiIdx = sidebarLabels.findIndex((t) => t.includes('AI Analyst'));
      const methIdx = sidebarLabels.findIndex((t) => t.includes('How It’s Calculated'));
      expect(aiIdx).toBeGreaterThan(-1);
      expect(methIdx).toBe(aiIdx + 1);

      await headerNav.getByRole('link', { name: 'About', exact: true }).click();
      await page.waitForURL(/\/about$/);
    }
  });
});
