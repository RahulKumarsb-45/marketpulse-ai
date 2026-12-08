import { Prisma } from '@prisma/client';
import {
  aggregateCampaigns,
  computeFunnelMetrics,
  computeGrowthPct,
} from '../src/services/analytics-core.service';
import { resolveDateWindow } from '../src/services/analytics-filters';

const D = (v: string) => new Prisma.Decimal(v);

describe('Analytics Core — Aggregate Ratios, Funnel, Growth & Date Windows', () => {
  it('computes aggregate ratios from aggregate numerators/denominators (not mean of campaign ratios)', () => {
    const summary = aggregateCampaigns([
      {
        id: 'c1',
        name: 'Camp 1',
        objective: 'Sales',
        channel: 'Instagram Ads',
        campaignType: 'Paid',
        status: 'ACTIVE',
        currency: 'INR',
        totalBudget: D('50000'),
        business: { id: 'b1', name: 'Biz', currency: 'INR' },
        product: { id: 'p1', name: 'Prod', basicCost: D('500') },
        performance: [
          {
            reportDate: new Date('2026-12-01T00:00:00Z'),
            impressions: 10000,
            reach: 8000,
            clicks: 100, // 1% CTR
            websiteVisits: 90,
            leads: 10,
            qualifiedLeads: 8,
            customers: 2,
            conversions: 2,
            revenue: D('4000'),
            actualSpend: D('1000'), // 4x ROAS
          },
        ],
      },
      {
        id: 'c2',
        name: 'Camp 2',
        objective: 'Sales',
        channel: 'Google Search Ads',
        campaignType: 'Paid',
        status: 'ACTIVE',
        currency: 'INR',
        totalBudget: D('50000'),
        business: { id: 'b1', name: 'Biz', currency: 'INR' },
        product: { id: 'p1', name: 'Prod', basicCost: D('500') },
        performance: [
          {
            reportDate: new Date('2026-12-01T00:00:00Z'),
            impressions: 10000,
            reach: 8000,
            clicks: 900, // 9% CTR
            websiteVisits: 800,
            leads: 90,
            qualifiedLeads: 42,
            customers: 8,
            conversions: 8,
            revenue: D('16000'),
            actualSpend: D('9000'), // 1.7778x ROAS
          },
        ],
      },
    ]);

    // Aggregate CTR = 1000 / 20000 * 100 = 5.00%
    expect(summary.overallCtrPct).toBe('5.00');
    // Aggregate ROAS = 20000 / 10000 = 2.0000 (NOT mean(4, 1.7778) = 2.8889!)
    expect(summary.overallRoas).toBe('2.0000');
    // Aggregate CAC = 10000 / 10 = 1000.00
    expect(summary.averageCac).toBe('1000.00');
    // COGS = 10 * 500 = 5000; Gross Profit = 15000; Contribution = 5000; ROI = 50%
    expect(summary.cogs).toBe('5000.00');
    expect(summary.grossProfit).toBe('15000.00');
    expect(summary.marketingContribution).toBe('5000.00');
    expect(summary.marketingRoiPct).toBe('50.00');
  });

  it('marks profitability as unavailable when any campaign with records lacks product cost', () => {
    const summary = aggregateCampaigns([
      {
        id: 'c1',
        name: 'Camp No Cost',
        objective: 'Traffic',
        channel: 'SEO',
        campaignType: 'Organic',
        status: 'ACTIVE',
        currency: 'INR',
        totalBudget: D('10000'),
        business: { id: 'b1', name: 'Biz', currency: 'INR' },
        product: null,
        performance: [
          {
            reportDate: new Date('2026-12-01T00:00:00Z'),
            impressions: 1000,
            reach: 800,
            clicks: 50,
            websiteVisits: 45,
            leads: 5,
            qualifiedLeads: 2,
            customers: 1,
            conversions: 1,
            revenue: D('2000'),
            actualSpend: D('500'),
          },
        ],
      },
    ]);

    expect(summary.profitabilityAvailable).toBe(false);
    expect(summary.grossProfit).toBeNull();
    expect(summary.marketingContribution).toBeNull();
    expect(summary.marketingRoiPct).toBeNull();
  });

  it('computes funnel stages, drop-offs, and period-over-period growth safely', () => {
    const funnel = computeFunnelMetrics({
      impressions: 1000,
      clicks: 100,
      leads: 20,
      qualifiedLeads: 10,
      customers: 5,
      conversions: 5,
    });

    expect(funnel.rates.impressionToClickPct).toBe('10.00');
    expect(funnel.rates.clickToLeadPct).toBe('20.00');
    expect(funnel.rates.leadQualificationPct).toBe('50.00');
    expect(funnel.rates.qualifiedLeadToCustomerPct).toBe('50.00');
    expect(funnel.stages[1].dropOffCount).toBe(900);
    expect(funnel.stages[1].dropOffPct).toBe('90.00');

    expect(computeGrowthPct('15000', '10000')).toBe('50.00');
    expect(computeGrowthPct('15000', '0')).toBeNull();
  });

  it('resolves date presets and rejects invalid custom date ranges', () => {
    const win = resolveDateWindow(
      'last_7_days',
      undefined,
      undefined,
      new Date('2026-12-08T10:00:00Z'),
    );
    expect(win.startDate).toBe('2026-12-02');
    expect(win.endDate).toBe('2026-12-08');
    expect(win.previousStartDate).toBe('2026-11-25');
    expect(win.previousEndDate).toBe('2026-12-01');

    expect(() =>
      resolveDateWindow('custom', '2026-12-10', '2026-12-01'),
    ).toThrow(/endDate must be on or after startDate/i);
  });
});
