import { CampaignStatus } from '@prisma/client';
import {
  assertValidStatusTransition,
  getAllowedNextStatuses,
} from '../src/services/campaign-lifecycle';
import { computeCampaignMetrics } from '../src/services/campaign-metrics';

describe('Campaign Lifecycle & Metrics Engine', () => {
  it('calculates budget utilization, remaining budget, CTR, CPC, CPM, CPL, CAC, conversion rate, ROAS, gross profit, and ROI accurately', () => {
    const summary = computeCampaignMetrics({
      totalBudget: '50000.00',
      unitProductCost: '1000.00',
      records: [
        {
          reportDate: '2026-12-01',
          impressions: 20000,
          reach: 15000,
          clicks: 500, // CTR = 2.50%
          websiteVisits: 450,
          leads: 50,
          qualifiedLeads: 30,
          customers: 10,
          conversions: 25, // Conv Rate = 5.00%
          revenue: '30000.00',
          actualSpend: '10000.00',
        },
        {
          reportDate: '2026-12-02',
          impressions: 20000,
          reach: 15000,
          clicks: 500,
          websiteVisits: 450,
          leads: 50,
          qualifiedLeads: 30,
          customers: 10,
          conversions: 25,
          revenue: '30000.00',
          actualSpend: '10000.00',
        },
      ],
    });

    expect(summary.actualSpend).toBe('20000.00');
    expect(summary.remainingBudget).toBe('30000.00');
    expect(summary.budgetUtilizationPct).toBe('40.00');
    expect(summary.budgetExceeded).toBe(false);
    expect(summary.ctrPct).toBe('2.50'); // 1000 / 40000 * 100
    expect(summary.cpc).toBe('20.00'); // 20000 / 1000
    expect(summary.cpm).toBe('500.00'); // (20000 / 40000) * 1000
    expect(summary.cpl).toBe('200.00'); // 20000 / 100
    expect(summary.cac).toBe('1000.00'); // 20000 / 20
    expect(summary.conversionRatePct).toBe('5.00'); // 50 / 1000 * 100
    expect(summary.roas).toBe('3.0000'); // 60000 / 20000
    expect(summary.cogs).toBe('20000.00'); // 20 * 1000
    expect(summary.grossProfit).toBe('40000.00'); // 60000 - 20000
    expect(summary.marketingContribution).toBe('20000.00'); // 40000 - 20000
    expect(summary.marketingRoiPct).toBe('100.00'); // (20000 / 20000) * 100
    expect(summary.profitabilityAvailable).toBe(true);
  });

  it('marks gross profit, contribution, and ROI as null when product cost is missing', () => {
    const summary = computeCampaignMetrics({
      totalBudget: '10000.00',
      unitProductCost: null,
      records: [
        {
          reportDate: '2026-12-01',
          impressions: 1000,
          reach: 900,
          clicks: 50,
          websiteVisits: 45,
          leads: 5,
          qualifiedLeads: 3,
          customers: 2,
          conversions: 2,
          revenue: '5000.00',
          actualSpend: '1000.00',
        },
      ],
    });

    expect(summary.profitabilityAvailable).toBe(false);
    expect(summary.grossProfit).toBeNull();
    expect(summary.marketingContribution).toBeNull();
    expect(summary.marketingRoiPct).toBeNull();
    expect(summary.roas).toBe('5.0000');
  });

  it('handles zero budget and zero denominators safely without NaN or Infinity', () => {
    const summary = computeCampaignMetrics({
      totalBudget: '0.00',
      unitProductCost: '100.00',
      records: [],
    });

    expect(summary.budgetUtilizationPct).toBeNull();
    expect(summary.ctrPct).toBeNull();
    expect(summary.cpc).toBeNull();
    expect(summary.cpm).toBeNull();
    expect(summary.cpl).toBeNull();
    expect(summary.cac).toBeNull();
    expect(summary.conversionRatePct).toBeNull();
    expect(summary.roas).toBeNull();
    expect(summary.marketingRoiPct).toBeNull();
  });

  it('validates campaign lifecycle status transitions strictly', () => {
    expect(() =>
      assertValidStatusTransition(CampaignStatus.DRAFT, CampaignStatus.SCHEDULED),
    ).not.toThrow();
    expect(() =>
      assertValidStatusTransition(CampaignStatus.ACTIVE, CampaignStatus.PAUSED),
    ).not.toThrow();
    expect(() =>
      assertValidStatusTransition(CampaignStatus.PAUSED, CampaignStatus.ACTIVE),
    ).not.toThrow();

    expect(() =>
      assertValidStatusTransition(CampaignStatus.DRAFT, CampaignStatus.COMPLETED),
    ).toThrow(/Invalid campaign status transition/i);
    expect(() =>
      assertValidStatusTransition(CampaignStatus.COMPLETED, CampaignStatus.ACTIVE),
    ).toThrow(/Invalid campaign status transition/i);
    expect(getAllowedNextStatuses(CampaignStatus.ARCHIVED)).toEqual([]);
  });
});
