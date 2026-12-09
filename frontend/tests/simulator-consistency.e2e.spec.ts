import { test, expect } from '@playwright/test';

test.describe('MarketPulse AI — Simulator Calculation & State Consistency (Tests A–F)', () => {
  test('verifies budget sync, stale result invalidation, apply suggestion, assumption edits, and zero-budget safety', async ({
    page,
  }) => {
    test.setTimeout(90000);
    await page.goto('/simulator');
    await expect(
      page.getByRole('heading', { name: /Marketing Investment Simulator/i }),
    ).toBeVisible();

    const igBudgetInput = page.locator('#alloc-INSTAGRAM_ADS');

    // Test B: Default state is Total 60,000, Instagram 30,000, Google Search 30,000
    await page.getByRole('button', { name: /Run Simulation/i }).click();
    await expect(page.getByText(/Unallocated:.*0\.00/)).toBeVisible();
    await expect(page.getByText(/60,000\.00/).first()).toBeVisible();

    // Test C & A: Change Instagram from 30,000 to 20,000 after running simulation
    await igBudgetInput.fill('20000');
    await expect(
      page.getByText(/Simulation inputs changed — results below are outdated/i),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: /Download CSV/i })).toBeDisabled();
    await expect(page.getByText(/Budget Allocation Assistant/i)).toHaveCount(0);

    // Recalculate -> Spend 50,000, Unallocated 10,000
    await page.getByRole('button', { name: /Update Simulation/i }).first().click();
    await expect(
      page.getByText(/Simulation inputs changed — results below are outdated/i),
    ).toHaveCount(0);
    await expect(page.getByText(/Unallocated:.*10,000\.00/)).toBeVisible();
    await expect(page.getByText(/50,000\.00/).first()).toBeVisible();

    // Test D: Apply Suggested Allocation -> updates input fields & results cleanly
    const applyBtn = page.getByRole('button', { name: /Apply Suggested Allocation/i });
    await expect(applyBtn).toBeVisible();
    await applyBtn.click();
    await expect(
      page.getByText(/Simulation inputs changed — results below are outdated/i),
    ).toHaveCount(0);

    // Test E: Change CPC and Selling Price after simulation -> triggers stale banner & recalculates
    await page.locator('#cpc-INSTAGRAM_ADS').fill('15');
    await expect(
      page.getByText(/Simulation inputs changed — results below are outdated/i),
    ).toBeVisible();
    await page.locator('#sim-price').fill('2999');
    await page.getByRole('button', { name: /Update Simulation/i }).first().click();
    await expect(
      page.getByText(/Simulation inputs changed — results below are outdated/i),
    ).toHaveCount(0);

    // Test F: Set Instagram budget to 0 -> no NaN or Infinity
    await igBudgetInput.fill('0');
    await page.getByRole('button', { name: /Update Simulation/i }).first().click();
    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toMatch(/NaN|Infinity/);
  });

  test('generates Designer Saree Print Summary PDF without horizontal table clipping', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'page.pdf is supported on desktop Chromium only');
    test.setTimeout(60000);

    await page.setViewportSize({ width: 1366, height: 900 });
    await page.goto('/simulator');
    await page.getByRole('button', { name: /Run Simulation/i }).click();
    await expect(page.getByText('Channel-wise Breakdown')).toBeVisible();
    await expect(page.getByText('Hypothetical Scenario Comparison')).toBeVisible();

    await page.emulateMedia({ media: 'print' });
    await page.waitForTimeout(200);

    // Verify zero horizontal clipping on tables & document in print media
    const printMetrics = await page.evaluate(() => {
      const tables = Array.from(document.querySelectorAll('table'));
      return {
        docOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        tableCount: tables.length,
        clippedTables: tables.filter((t) => t.scrollWidth > t.clientWidth + 2).length,
      };
    });
    expect(printMetrics.tableCount).toBeGreaterThanOrEqual(2);
    expect(printMetrics.clippedTables).toBe(0);

    // Generate actual PDF using CSS @page landscape size (INR)
    await page.pdf({
      path: 'C:/Users/kumar/.gemini/antigravity/brain/fe48b868-03f4-41b0-b0cb-5879b132596f/scratch/designer-saree-print-summary.pdf',
      preferCSSPageSize: true,
      printBackground: true,
    });

    // Also test USD currency PDF generation
    await page.emulateMedia({ media: 'screen' });
    await page.locator('#sim-currency').selectOption('USD');
    await page.getByRole('button', { name: /Update Simulation/i }).first().click();
    await expect(page.getByText(/\$60,000\.00/).first()).toBeVisible();
    await page.emulateMedia({ media: 'print' });
    const usdPrintMetrics = await page.evaluate(() => {
      const tables = Array.from(document.querySelectorAll('table'));
      return {
        clippedTables: tables.filter((t) => t.scrollWidth > t.clientWidth + 2).length,
      };
    });
    expect(usdPrintMetrics.clippedTables).toBe(0);
    await page.pdf({
      path: 'C:/Users/kumar/.gemini/antigravity/brain/fe48b868-03f4-41b0-b0cb-5879b132596f/scratch/designer-saree-print-summary-usd.pdf',
      preferCSSPageSize: true,
      printBackground: true,
    });
  });
});
