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
});
