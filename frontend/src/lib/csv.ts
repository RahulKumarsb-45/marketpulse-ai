import type { SimulationEngineOutput } from '@/types/api';

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildSimulationCsv(params: {
  businessName?: string | null;
  businessCategory: string;
  productName: string;
  currency: string;
  results: SimulationEngineOutput;
}): string {
  const { businessName, businessCategory, productName, currency, results } = params;
  const rows: string[][] = [];

  rows.push(['MarketPulse AI — Marketing Investment Simulation Summary']);
  rows.push(['Note', 'All figures are estimates based on user-provided assumptions.']);
  rows.push(['Business Name', businessName || 'N/A']);
  rows.push(['Category', businessCategory]);
  rows.push(['Product / Service', productName]);
  rows.push(['Currency', currency]);
  rows.push([]);

  rows.push(['Overall Summary', 'Value']);
  rows.push(['Total Marketing Budget', results.base.totalBudget]);
  rows.push(['Total Estimated Spend', results.base.totalAllocatedSpend]);
  rows.push(['Unallocated Budget', results.base.unallocatedBudget]);
  rows.push(['Estimated Clicks / Visits', results.base.clicks]);
  rows.push(['Estimated Leads', results.base.leads]);
  rows.push(['Estimated Customers', results.base.customers]);
  rows.push(['Estimated Revenue', results.base.revenue]);
  rows.push(['Estimated Gross Profit', results.base.grossProfit]);
  rows.push(['Estimated Marketing Contribution', results.base.marketingContribution]);
  rows.push(['Estimated CAC', results.base.cac ?? 'N/A']);
  rows.push(['Estimated ROAS', results.base.roas ?? 'N/A']);
  rows.push(['Estimated Marketing ROI (%)', results.base.marketingRoiPct ?? 'N/A']);
  rows.push([]);

  rows.push([
    'Channel',
    'Model',
    'Allocated Budget',
    'Effective CPC',
    'Clicks / Visits',
    'Leads',
    'Customers',
    'Revenue',
    'Gross Profit',
    'Marketing Contribution',
    'CAC',
    'ROAS',
    'ROI (%)',
  ]);
  for (const ch of results.channels) {
    rows.push([
      ch.channelName,
      ch.calculationModel,
      ch.allocatedBudget,
      ch.effectiveCpc ?? 'N/A',
      ch.clicks,
      ch.leads,
      ch.customers,
      ch.revenue,
      ch.grossProfit,
      ch.marketingContribution,
      ch.cac ?? 'N/A',
      ch.roas ?? 'N/A',
      ch.marketingRoiPct ?? 'N/A',
    ]);
  }
  rows.push([]);

  rows.push([
    'Scenario (Hypothetical)',
    'Clicks',
    'Leads',
    'Customers',
    'Revenue',
    'Gross Profit',
    'Contribution',
    'ROAS',
    'ROI (%)',
  ]);
  for (const sc of results.scenarios) {
    rows.push([
      sc.label,
      sc.summary.clicks,
      sc.summary.leads,
      sc.summary.customers,
      sc.summary.revenue,
      sc.summary.grossProfit,
      sc.summary.marketingContribution,
      sc.summary.roas ?? 'N/A',
      sc.summary.marketingRoiPct ?? 'N/A',
    ]);
  }

  return rows.map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

export function downloadCsv(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
