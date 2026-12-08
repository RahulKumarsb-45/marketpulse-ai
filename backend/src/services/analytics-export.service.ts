import { escapeCsvCell } from '../lib/csv';
import { getCampaignIntelligenceAnalytics } from './analytics-campaign.service';
import { getChannelAnalytics } from './analytics-channel.service';
import { type AnalyticsFilterInput } from './analytics-filters';
import { getFunnelAnalytics } from './analytics-funnel.service';
import { getAnalyticsOverview } from './analytics-overview.service';
import { getProfitabilityAnalytics } from './analytics-profitability.service';
import { getRevenueAnalytics } from './analytics-revenue.service';
import { getWorkspaceBusinessAnalytics } from './analytics-business.service';

export type AnalyticsReportType =
  | 'overview'
  | 'channels'
  | 'campaigns'
  | 'funnel'
  | 'revenue'
  | 'profitability'
  | 'businesses';

export async function exportAnalyticsReportCsv(
  userId: string,
  reportType: AnalyticsReportType,
  filters: AnalyticsFilterInput,
) {
  const rows: string[][] = [];
  const exportedAt = new Date().toISOString();

  rows.push(['MarketPulse AI — Analytics Export']);
  rows.push(['Report Type', reportType]);
  rows.push(['Export Timestamp (UTC)', exportedAt]);
  rows.push(['Data Source', 'Stored Workspace Campaign Performance Records']);

  if (reportType === 'overview') {
    const data = await getAnalyticsOverview(userId, filters);
    rows.push(['Date Range', `${data.window.startDate} to ${data.window.endDate}`]);
    rows.push([]);
    rows.push(['Metric', 'Value', 'Definition']);
    rows.push(['Total Marketing Spend', data.summary.totalSpend, 'Sum of reported actualSpend']);
    rows.push(['Impressions', String(data.summary.impressions), 'Sum of reported impressions']);
    rows.push(['Clicks', String(data.summary.clicks), 'Sum of reported clicks']);
    rows.push(['Leads', String(data.summary.leads), 'Sum of reported leads']);
    rows.push(['Customers', String(data.summary.customers), 'Sum of reported customers']);
    rows.push(['Revenue', data.summary.revenue, 'Sum of reported revenue']);
    rows.push(['Gross Profit', data.summary.grossProfit ?? 'N/A', 'Revenue - COGS']);
    rows.push(['Marketing Contribution', data.summary.marketingContribution ?? 'N/A', 'Gross Profit - Marketing Spend']);
    rows.push(['Average CAC', data.summary.averageCac ?? 'N/A', 'Total Spend / Total Customers']);
    rows.push(['Overall ROAS', data.summary.overallRoas ?? 'N/A', 'Total Revenue / Total Spend']);
    rows.push(['Marketing ROI (%)', data.summary.marketingRoiPct ?? 'N/A', '(Marketing Contribution / Spend) * 100']);
  } else if (reportType === 'channels') {
    const data = await getChannelAnalytics(userId, filters);
    rows.push(['Date Range', `${data.window.startDate} to ${data.window.endDate}`]);
    rows.push([]);
    rows.push(['Channel', 'Spend', 'Clicks', 'Leads', 'Customers', 'Revenue', 'ROAS', 'CAC', 'Contribution', 'ROI (%)']);
    for (const c of data.channels) {
      rows.push([
        c.channel,
        c.totalSpend,
        String(c.clicks),
        String(c.leads),
        String(c.customers),
        c.revenue,
        c.overallRoas ?? 'N/A',
        c.averageCac ?? 'N/A',
        c.marketingContribution ?? 'N/A',
        c.marketingRoiPct ?? 'N/A',
      ]);
    }
  } else if (reportType === 'campaigns') {
    const data = await getCampaignIntelligenceAnalytics(userId, filters);
    rows.push(['Date Range', `${data.window.startDate} to ${data.window.endDate}`]);
    rows.push([]);
    rows.push(['Campaign', 'Channel', 'Status', 'Spend', 'Leads', 'Customers', 'Revenue', 'ROAS', 'Contribution']);
    for (const c of data.campaigns) {
      rows.push([
        c.campaignName,
        c.channel,
        c.status,
        c.totalSpend,
        String(c.leads),
        String(c.customers),
        c.revenue,
        c.overallRoas ?? 'N/A',
        c.marketingContribution ?? 'N/A',
      ]);
    }
  } else if (reportType === 'funnel') {
    const data = await getFunnelAnalytics(userId, filters);
    rows.push(['Date Range', `${data.window.startDate} to ${data.window.endDate}`]);
    rows.push([]);
    rows.push(['Stage', 'Count', 'Conversion From Previous (%)', 'Drop-off Count', 'Drop-off (%)']);
    for (const s of data.overall.stages) {
      rows.push([
        s.stage,
        String(s.count),
        s.conversionFromPreviousPct ?? 'N/A',
        s.dropOffCount !== null ? String(s.dropOffCount) : 'N/A',
        s.dropOffPct ?? 'N/A',
      ]);
    }
  } else if (reportType === 'revenue') {
    const data = await getRevenueAnalytics(userId, filters);
    rows.push(['Date Range', `${data.window.startDate} to ${data.window.endDate}`]);
    rows.push(['Total Revenue', data.totalRevenue]);
    rows.push(['Previous Period Revenue', data.previousPeriodRevenue]);
    rows.push(['Revenue Growth (%)', data.revenueGrowthPct ?? 'N/A']);
    rows.push([]);
    rows.push(['Period', 'Daily Revenue']);
    for (const d of data.daily) {
      rows.push([d.period, d.revenue]);
    }
  } else if (reportType === 'profitability') {
    const data = await getProfitabilityAnalytics(userId, filters);
    rows.push(['Date Range', `${data.window.startDate} to ${data.window.endDate}`]);
    rows.push([]);
    rows.push(['Campaign', 'Classification', 'Spend', 'Revenue', 'COGS', 'Gross Profit', 'Contribution', 'ROI (%)']);
    for (const c of [
      ...data.profitableCampaigns,
      ...data.lossMakingCampaigns,
      ...data.insufficientCostCampaigns,
    ]) {
      rows.push([
        c.campaignName,
        c.classification,
        c.totalSpend,
        c.revenue,
        c.cogs ?? 'N/A',
        c.grossProfit ?? 'N/A',
        c.marketingContribution ?? 'N/A',
        c.marketingRoiPct ?? 'N/A',
      ]);
    }
  } else if (reportType === 'businesses') {
    const data = await getWorkspaceBusinessAnalytics(userId, filters);
    rows.push(['Date Range', `${data.window.startDate} to ${data.window.endDate}`]);
    rows.push([]);
    rows.push(['Business', 'Campaigns', 'Spend', 'Leads', 'Customers', 'Revenue', 'ROAS', 'Contribution']);
    for (const b of data.businesses) {
      rows.push([
        b.businessName,
        String(b.campaignCount),
        b.totalSpend,
        String(b.leads),
        String(b.customers),
        b.revenue,
        b.overallRoas ?? 'N/A',
        b.marketingContribution ?? 'N/A',
      ]);
    }
  }

  return rows.map((r) => r.map(escapeCsvCell).join(',')).join('\n');
}
