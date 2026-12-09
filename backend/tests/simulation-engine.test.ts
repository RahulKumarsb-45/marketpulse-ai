import { runMarketingSimulation } from '../src/services/simulation-engine';

describe('Simulation Engine — Financial Formulas & Edge Cases', () => {
  it('computes clicks, leads, customers, revenue, gross profit, contribution, CAC, ROAS, and ROI accurately', () => {
    const result = runMarketingSimulation({
      sellingPrice: '2000.00',
      productCost: '1000.00',
      totalBudget: '10000.00',
      channels: [
        {
          channelCode: 'GOOGLE_SEARCH_ADS',
          channelName: 'Google Search Ads',
          calculationModel: 'CPC',
          allocatedBudget: '10000.00',
          estimatedCpc: '25.00', // 10000 / 25 = 400 clicks
          leadConversionRatePct: '10', // 400 * 10% = 40 leads
          leadToCustomerRatePct: '25', // 40 * 25% = 10 customers
        },
      ],
    });

    expect(result.base.clicks).toBe('400.00');
    expect(result.base.leads).toBe('40.00');
    expect(result.base.customers).toBe('10.00');
    expect(result.base.revenue).toBe('20000.00'); // 10 * 2000
    expect(result.base.grossProfit).toBe('10000.00'); // 20000 - (10 * 1000)
    expect(result.base.marketingContribution).toBe('0.00'); // 10000 - 10000
    expect(result.base.cac).toBe('1000.00'); // 10000 / 10
    expect(result.base.roas).toBe('2.0000'); // 20000 / 10000
    expect(result.base.marketingRoiPct).toBe('0.00'); // (0 / 10000) * 100
  });

  it('handles FIXED_TRAFFIC model for SEO without requiring CPC', () => {
    const result = runMarketingSimulation({
      sellingPrice: '5000.00',
      productCost: '1500.00',
      totalBudget: '15000.00',
      channels: [
        {
          channelCode: 'SEO',
          channelName: 'SEO',
          calculationModel: 'FIXED_TRAFFIC',
          allocatedBudget: '15000.00',
          estimatedVisits: '1000',
          leadConversionRatePct: '5', // 50 leads
          leadToCustomerRatePct: '20', // 10 customers
        },
      ],
    });

    expect(result.channels[0].effectiveCpc).toBeNull();
    expect(result.base.clicks).toBe('1000.00');
    expect(result.base.leads).toBe('50.00');
    expect(result.base.customers).toBe('10.00');
    expect(result.base.revenue).toBe('50000.00');
    expect(result.base.grossProfit).toBe('35000.00');
    expect(result.base.marketingContribution).toBe('20000.00');
  });

  it('handles zero budget and zero customers safely without division-by-zero', () => {
    const result = runMarketingSimulation({
      sellingPrice: '1000.00',
      productCost: '400.00',
      totalBudget: '0.00',
      channels: [
        {
          channelCode: 'INSTAGRAM_ADS',
          channelName: 'Instagram Ads',
          calculationModel: 'CPC',
          allocatedBudget: '0.00',
          estimatedCpc: '10.00',
          leadConversionRatePct: '5',
          leadToCustomerRatePct: '10',
        },
      ],
    });

    expect(result.base.clicks).toBe('0.00');
    expect(result.base.customers).toBe('0.00');
    expect(result.base.cac).toBeNull();
    expect(result.base.roas).toBeNull();
    expect(result.base.marketingRoiPct).toBeNull();
  });

  it('rejects negative values and over-allocated budgets', () => {
    expect(() =>
      runMarketingSimulation({
        sellingPrice: '-10',
        productCost: '5',
        totalBudget: '100',
        channels: [],
      }),
    ).toThrow(/cannot be negative/i);

    expect(() =>
      runMarketingSimulation({
        sellingPrice: '100',
        productCost: '50',
        totalBudget: '500',
        channels: [
          {
            channelCode: 'FACEBOOK_ADS',
            channelName: 'Facebook Ads',
            calculationModel: 'CPC',
            allocatedBudget: '600',
            estimatedCpc: '10',
            leadConversionRatePct: '5',
            leadToCustomerRatePct: '10',
          },
        ],
      }),
    ).toThrow(/cannot exceed total marketing budget/i);
  });

  it('computes 3 distinct scenario comparisons and budget optimization suggestions', () => {
    const result = runMarketingSimulation({
      sellingPrice: '2499.00',
      productCost: '1450.00',
      totalBudget: '50000.00',
      channels: [
        {
          channelCode: 'INSTAGRAM_ADS',
          channelName: 'Instagram Ads',
          calculationModel: 'CPC',
          allocatedBudget: '25000.00',
          estimatedCpc: '12.50',
          leadConversionRatePct: '6',
          leadToCustomerRatePct: '20',
        },
        {
          channelCode: 'GOOGLE_SEARCH_ADS',
          channelName: 'Google Search Ads',
          calculationModel: 'CPC',
          allocatedBudget: '25000.00',
          estimatedCpc: '25.00',
          leadConversionRatePct: '12',
          leadToCustomerRatePct: '30',
        },
      ],
    });

    expect(result.scenarios).toHaveLength(3);
    const conservative = result.scenarios.find((s) => s.key === 'CONSERVATIVE')!;
    const expected = result.scenarios.find((s) => s.key === 'EXPECTED')!;
    const optimistic = result.scenarios.find((s) => s.key === 'OPTIMISTIC')!;

    expect(Number(conservative.summary.revenue)).toBeLessThan(
      Number(expected.summary.revenue),
    );
    expect(Number(optimistic.summary.revenue)).toBeGreaterThan(
      Number(expected.summary.revenue),
    );

    expect(result.optimization.canOptimize).toBe(true);
    expect(result.optimization.suggestedAllocations).toHaveLength(2);
    const suggestedSum = result.optimization.suggestedAllocations.reduce(
      (sum, a) => sum + Number(a.suggestedBudget),
      0,
    );
    expect(suggestedSum).toBeCloseTo(50000, 2);
  });

  it('reproduces exact prompt case and improves (never worsens) contribution with loss warning', () => {
    const result = runMarketingSimulation({
      sellingPrice: '2499',
      productCost: '1450',
      totalBudget: '60000',
      channels: [
        {
          channelCode: 'INSTAGRAM_ADS',
          channelName: 'Instagram Ads',
          calculationModel: 'CPC',
          allocatedBudget: '30000',
          estimatedCpc: '12',
          leadConversionRatePct: '5',
          leadToCustomerRatePct: '20',
        },
        {
          channelCode: 'FACEBOOK_ADS',
          channelName: 'Facebook Ads',
          calculationModel: 'CPC',
          allocatedBudget: '15000',
          estimatedCpc: '10',
          leadConversionRatePct: '4.5',
          leadToCustomerRatePct: '18',
        },
      ],
    });

    // Base totals
    expect(result.base.totalAllocatedSpend).toBe('45000.00');
    expect(result.base.unallocatedBudget).toBe('15000.00');
    expect(result.base.clicks).toBe('4000.00');
    expect(result.base.leads).toBe('192.50');
    expect(result.base.customers).toBe('37.15');
    expect(result.base.revenue).toBe('92837.85');
    expect(result.base.grossProfit).toBe('38970.35');
    expect(result.base.marketingContribution).toBe('-6029.65');
    expect(result.base.roas).toBe('2.0631');

    // Channel-level checks
    const ig = result.channels.find((c) => c.channelCode === 'INSTAGRAM_ADS')!;
    const fb = result.channels.find((c) => c.channelCode === 'FACEBOOK_ADS')!;
    expect(ig.roas).toBe('2.0825');
    expect(fb.roas).toBe('2.0242');
    expect(fb.leads).toBe('67.50');
    expect(fb.customers).toBe('12.15');

    // Optimization shifts budget UP toward Instagram (40,500) and DOWN on Facebook (4,500)
    expect(result.optimization.canOptimize).toBe(true);
    const igOpt = result.optimization.suggestedAllocations.find(
      (a) => a.channelCode === 'INSTAGRAM_ADS',
    )!;
    const fbOpt = result.optimization.suggestedAllocations.find(
      (a) => a.channelCode === 'FACEBOOK_ADS',
    )!;
    expect(igOpt.suggestedBudget).toBe('40500.00');
    expect(fbOpt.suggestedBudget).toBe('4500.00');
    expect(Number(result.optimization.projectedSummary!.marketingContribution)).toBeGreaterThan(
      Number(result.base.marketingContribution),
    );
    expect(result.optimization.projectedSummary!.marketingContribution).toBe('-5772.65');
    expect(result.optimization.rationale).toMatch(/negative marketing contribution|net loss/i);
  });

  it('handles zero CPC, missing channel assumptions, 100% conversion clamping, and equal ROAS', () => {
    // Zero CPC and missing CPC
    const zeroCpc = runMarketingSimulation({
      sellingPrice: '1000',
      productCost: '400',
      totalBudget: '10000',
      channels: [
        {
          channelCode: 'INSTAGRAM_ADS',
          channelName: 'Instagram Ads',
          calculationModel: 'CPC',
          allocatedBudget: '5000',
          estimatedCpc: '0',
          leadConversionRatePct: '5',
          leadToCustomerRatePct: '20',
        },
        {
          channelCode: 'FACEBOOK_ADS',
          channelName: 'Facebook Ads',
          calculationModel: 'CPC',
          allocatedBudget: '5000',
          estimatedCpc: null,
          leadConversionRatePct: '5',
          leadToCustomerRatePct: '20',
        },
      ],
    });
    expect(zeroCpc.base.clicks).toBe('0.00');
    expect(zeroCpc.base.revenue).toBe('0.00');
    expect(zeroCpc.optimization.canOptimize).toBe(false);

    // 100% conversion boundaries under Optimistic multiplier (1.25x clamps to 100%)
    const maxConv = runMarketingSimulation({
      sellingPrice: '500',
      productCost: '100',
      totalBudget: '1000',
      channels: [
        {
          channelCode: 'GOOGLE_SEARCH_ADS',
          channelName: 'Google Search Ads',
          calculationModel: 'CPC',
          allocatedBudget: '1000',
          estimatedCpc: '10',
          leadConversionRatePct: '100',
          leadToCustomerRatePct: '100',
        },
      ],
    });
    const optimistic = maxConv.scenarios.find((s) => s.key === 'OPTIMISTIC')!;
    // 1000 / (10 * 0.90) = 111.111... clicks, 100% -> 111.111... customers (never > clicks)
    expect(Number(optimistic.summary.customers)).toBeCloseTo(
      Number(optimistic.summary.clicks),
      2,
    );

    // Equal ROAS -> does not recommend pointless reallocation
    const equalRoas = runMarketingSimulation({
      sellingPrice: '1000',
      productCost: '300',
      totalBudget: '10000',
      channels: [
        {
          channelCode: 'INSTAGRAM_ADS',
          channelName: 'Instagram Ads',
          calculationModel: 'CPC',
          allocatedBudget: '6000',
          estimatedCpc: '10',
          leadConversionRatePct: '10',
          leadToCustomerRatePct: '20',
        },
        {
          channelCode: 'FACEBOOK_ADS',
          channelName: 'Facebook Ads',
          calculationModel: 'CPC',
          allocatedBudget: '4000',
          estimatedCpc: '10',
          leadConversionRatePct: '10',
          leadToCustomerRatePct: '20',
        },
      ],
    });
    expect(equalRoas.optimization.canOptimize).toBe(false);
    expect(equalRoas.optimization.rationale).toMatch(/equal estimated ROAS/i);

    // Already optimal under 10% floor -> does not recommend worsening shift
    const alreadyOptimal = runMarketingSimulation({
      sellingPrice: '2499',
      productCost: '1450',
      totalBudget: '45000',
      channels: [
        {
          channelCode: 'INSTAGRAM_ADS',
          channelName: 'Instagram Ads',
          calculationModel: 'CPC',
          allocatedBudget: '40500',
          estimatedCpc: '12',
          leadConversionRatePct: '5',
          leadToCustomerRatePct: '20',
        },
        {
          channelCode: 'FACEBOOK_ADS',
          channelName: 'Facebook Ads',
          calculationModel: 'CPC',
          allocatedBudget: '4500',
          estimatedCpc: '10',
          leadConversionRatePct: '4.5',
          leadToCustomerRatePct: '18',
        },
      ],
    });
    expect(alreadyOptimal.optimization.canOptimize).toBe(false);
    expect(alreadyOptimal.optimization.rationale).toMatch(/already/i);
  });

  it('Tests A, B & F: verifies unallocated budget (10,000 vs 0) and zero-budget channel ratios', () => {
    // Test A: Total 60,000; Instagram 20,000; Google Search 30,000 -> Unallocated 10,000, Spend 50,000
    const testA = runMarketingSimulation({
      sellingPrice: '2499',
      productCost: '1450',
      totalBudget: '60000',
      channels: [
        {
          channelCode: 'INSTAGRAM_ADS',
          channelName: 'Instagram Ads',
          calculationModel: 'CPC',
          allocatedBudget: '20000',
          estimatedCpc: '12',
          leadConversionRatePct: '5',
          leadToCustomerRatePct: '20',
        },
        {
          channelCode: 'GOOGLE_SEARCH_ADS',
          channelName: 'Google Search Ads',
          calculationModel: 'CPC',
          allocatedBudget: '30000',
          estimatedCpc: '22',
          leadConversionRatePct: '8',
          leadToCustomerRatePct: '25',
        },
      ],
    });
    expect(testA.base.totalAllocatedSpend).toBe('50000.00');
    expect(testA.base.unallocatedBudget).toBe('10000.00');

    // Test B: Total 60,000; Instagram 30,000; Google Search 30,000 -> Unallocated 0, Spend 60,000
    const testB = runMarketingSimulation({
      sellingPrice: '2499',
      productCost: '1450',
      totalBudget: '60000',
      channels: [
        {
          channelCode: 'INSTAGRAM_ADS',
          channelName: 'Instagram Ads',
          calculationModel: 'CPC',
          allocatedBudget: '30000',
          estimatedCpc: '12',
          leadConversionRatePct: '5',
          leadToCustomerRatePct: '20',
        },
        {
          channelCode: 'GOOGLE_SEARCH_ADS',
          channelName: 'Google Search Ads',
          calculationModel: 'CPC',
          allocatedBudget: '30000',
          estimatedCpc: '22',
          leadConversionRatePct: '8',
          leadToCustomerRatePct: '25',
        },
      ],
    });
    expect(testB.base.totalAllocatedSpend).toBe('60000.00');
    expect(testB.base.unallocatedBudget).toBe('0.00');

    // Test F: Zero channel budget produces null ratios, never NaN or Infinity
    const testF = runMarketingSimulation({
      sellingPrice: '2499',
      productCost: '1450',
      totalBudget: '60000',
      channels: [
        {
          channelCode: 'INSTAGRAM_ADS',
          channelName: 'Instagram Ads',
          calculationModel: 'CPC',
          allocatedBudget: '0',
          estimatedCpc: '12',
          leadConversionRatePct: '5',
          leadToCustomerRatePct: '20',
        },
        {
          channelCode: 'GOOGLE_SEARCH_ADS',
          channelName: 'Google Search Ads',
          calculationModel: 'CPC',
          allocatedBudget: '30000',
          estimatedCpc: '22',
          leadConversionRatePct: '8',
          leadToCustomerRatePct: '25',
        },
      ],
    });
    const zeroCh = testF.channels.find((c) => c.channelCode === 'INSTAGRAM_ADS')!;
    expect(zeroCh.roas).toBeNull();
    expect(zeroCh.cac).toBeNull();
    expect(zeroCh.marketingRoiPct).toBeNull();
    expect(JSON.stringify(testF)).not.toMatch(/NaN|Infinity/);
  });
});
