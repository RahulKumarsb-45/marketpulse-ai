export type MethodologyCategoryId =
  | 'dashboard'
  | 'campaigns'
  | 'analytics'
  | 'simulator'
  | 'experiments'
  | 'ai-analyst'
  | 'other';

export type MetricNature =
  | 'calculated'
  | 'imported'
  | 'projected'
  | 'ai-interpreted';

export interface FormulaVariable {
  symbol: string;
  meaning: string;
}

export interface FormulaExample {
  inputs: string[];
  calculation: string;
  result: string;
  note?: string;
}

export interface FormulaEntry {
  id: string;
  name: string;
  category: MethodologyCategoryId;
  moduleLabel: string;
  nature: MetricNature;
  units: string;
  formulaPlain: string;
  formulaLatex: string;
  variables: FormulaVariable[];
  summary: string;
  example: FormulaExample;
  dataSource: string;
  edgeCases: string[];
  crossReferences?: string[];
  sourceFile: string;
}

export interface MethodologyCategoryMeta {
  id: MethodologyCategoryId;
  label: string;
  description: string;
}

export const METHODOLOGY_CATEGORIES: MethodologyCategoryMeta[] = [
  {
    id: 'dashboard',
    label: 'Dashboard & Business KPIs',
    description:
      'Workspace-level spend, revenue, COGS, gross profit, marketing contribution, and period-over-period growth.',
  },
  {
    id: 'campaigns',
    label: 'Campaign Management',
    description:
      'Budget tracking, utilization, CTR, CPC, CPM, campaign conversion rate, missing report dates, and decline detection.',
  },
  {
    id: 'analytics',
    label: 'Analytics & BI',
    description:
      'ROAS, Marketing ROI, CPL, CAC, funnel conversion & drop-off rates, profitability classification, and currency/export rules.',
  },
  {
    id: 'simulator',
    label: 'Marketing Simulator & Budget Allocation',
    description:
      'CPC and fixed-traffic projections, scenario multipliers, marginal ROAS, and constrained budget optimization.',
  },
  {
    id: 'experiments',
    label: 'Experiment Lab',
    description:
      'Variant rates, absolute & relative lift, confidence intervals, two-proportion Z-test, p-values, sample size, and guardrails.',
  },
  {
    id: 'ai-analyst',
    label: 'AI Analyst',
    description:
      'Clear separation between stored database facts, deterministic backend metrics, and Gemini AI-generated narrative insights.',
  },
  {
    id: 'other',
    label: 'Other Modules',
    description:
      'Product unit economics, demo business benchmark simulations, and display formatting rules.',
  },
];

export const FORMULA_REGISTRY: FormulaEntry[] = [
  // =========================================================================
  // A. DASHBOARD & BUSINESS KPIS
  // =========================================================================
  {
    id: 'total-marketing-spend',
    name: 'Total Marketing Spend & Revenue',
    category: 'dashboard',
    moduleLabel: 'Dashboard & Analytics Overview',
    nature: 'imported',
    units: 'Currency (e.g., ₹ / $)',
    formulaPlain:
      'Total Spend = ∑ actualSpend,   Total Revenue = ∑ revenue',
    formulaLatex:
      '\\text{Total Spend} = \\sum_{i=1}^{n} \\text{actualSpend}_i, \\quad \\text{Total Revenue} = \\sum_{i=1}^{n} \\text{revenue}_i',
    variables: [
      { symbol: 'actualSpend_i', meaning: 'Reported marketing spend for performance record i' },
      { symbol: 'revenue_i', meaning: 'Reported attributed revenue for performance record i' },
      { symbol: 'n', meaning: 'Number of campaign performance records in the selected date window' },
    ],
    summary:
      'Sums all manually entered or CSV-imported spend and revenue records across matching campaigns in the active date window using exact Decimal arithmetic.',
    example: {
      inputs: ['Record 1: Spend = ₹15,000, Revenue = ₹32,000', 'Record 2: Spend = ₹10,000, Revenue = ₹24,000'],
      calculation: 'Total Spend = 15,000 + 10,000; Total Revenue = 32,000 + 24,000',
      result: 'Total Spend = ₹25,000.00, Total Revenue = ₹56,000.00',
    },
    dataSource: 'CampaignPerformance records (manual entry or CSV import)',
    edgeCases: [
      'If no records exist in the date range, both return 0.00 and hasData = false.',
      'Cannot aggregate across different currencies (e.g., INR + USD) without filtering to one business.',
    ],
    crossReferences: ['Analytics Overview', 'Campaign Detail', 'AI Context'],
    sourceFile: 'backend/src/services/analytics-core.service.ts',
  },
  {
    id: 'cogs-gross-profit-contribution',
    name: 'COGS, Gross Profit & Marketing Contribution',
    category: 'dashboard',
    moduleLabel: 'Dashboard & Profitability BI',
    nature: 'calculated',
    units: 'Currency (e.g., ₹ / $)',
    formulaPlain:
      'COGS = ∑ (basicCost × customers); Gross Profit = Revenue - COGS; Marketing Contribution = Gross Profit - Total Spend',
    formulaLatex:
      '\\text{COGS} = \\sum (\\text{basicCost} \\times \\text{customers}), \\quad \\text{Gross Profit} = \\text{Revenue} - \\text{COGS}, \\quad \\text{Contribution} = \\text{Gross Profit} - \\text{Spend}',
    variables: [
      { symbol: 'basicCost', meaning: 'Unit product/service cost from the linked Product record' },
      { symbol: 'customers', meaning: 'Total reported customers for the campaign' },
      { symbol: 'Revenue', meaning: 'Total reported campaign revenue' },
      { symbol: 'Spend', meaning: 'Total reported marketing spend' },
    ],
    summary:
      'Measures true marketing profitability after subtracting product cost of goods sold (COGS) and ad spend. Marketing Contribution is not company-wide Net Profit because fixed operating overhead is excluded.',
    example: {
      inputs: ['Revenue = ₹50,000', 'basicCost = ₹500', 'Customers = 40', 'Spend = ₹18,000'],
      calculation: 'COGS = 500 × 40 = ₹20,000; Gross Profit = 50,000 - 20,000 = ₹30,000; Contribution = 30,000 - 18,000',
      result: 'Marketing Contribution = ₹12,000.00',
    },
    dataSource: 'CampaignPerformance + linked Product.basicCost',
    edgeCases: [
      'If any campaign with performance records lacks a linked product unit cost, COGS, Gross Profit, and Marketing Contribution return N/A (null) at the aggregate level.',
      'Negative Marketing Contribution means ad spend exceeded gross profit even if ROAS > 1x.',
    ],
    crossReferences: ['Profitability Analytics', 'Campaign Detail', 'Simulator'],
    sourceFile: 'backend/src/services/analytics-core.service.ts',
  },
  {
    id: 'period-growth-pct',
    name: 'Period-over-Period Growth (%)',
    category: 'dashboard',
    moduleLabel: 'Dashboard & Analytics Overview',
    nature: 'calculated',
    units: 'Percentage (%)',
    formulaPlain: 'Growth (%) = ((Current - Previous) / Previous) × 100',
    formulaLatex:
      '\\text{Growth (\\%)} = \\left( \\frac{\\text{Current} - \\text{Previous}}{\\text{Previous}} \\right) \\times 100',
    variables: [
      { symbol: 'Current', meaning: 'Metric total in the selected date window (e.g., last 30 days)' },
      { symbol: 'Previous', meaning: 'Metric total in the immediately preceding window of equal length' },
    ],
    summary:
      'Compares current-period revenue, spend, leads, or customers against the immediately preceding date window of identical duration.',
    example: {
      inputs: ['Current Revenue = ₹120,000', 'Previous Revenue = ₹100,000'],
      calculation: '((120,000 - 100,000) / 100,000) × 100',
      result: '+20.00%',
    },
    dataSource: 'Derived from current vs previous date-window aggregations',
    edgeCases: [
      'If Previous ≤ 0, returns N/A (null) instead of dividing by zero or producing misleading percentages.',
    ],
    crossReferences: ['Revenue Analytics', 'AI Context'],
    sourceFile: 'backend/src/services/analytics-core.service.ts',
  },

  // =========================================================================
  // B. CAMPAIGN MANAGEMENT
  // =========================================================================
  {
    id: 'budget-remaining-utilization',
    name: 'Remaining Budget & Budget Utilization (%)',
    category: 'campaigns',
    moduleLabel: 'Campaign Management',
    nature: 'calculated',
    units: 'Currency & Percentage (%)',
    formulaPlain:
      'Remaining Budget = Total Budget - Actual Spend; Utilization (%) = (Actual Spend / Total Budget) × 100',
    formulaLatex:
      '\\text{Remaining} = \\text{Total Budget} - \\text{Actual Spend}, \\quad \\text{Utilization (\\%)} = \\left(\\frac{\\text{Actual Spend}}{\\text{Total Budget}}\\right) \\times 100',
    variables: [
      { symbol: 'Total Budget', meaning: 'Planned campaign budget configured on the Campaign record' },
      { symbol: 'Actual Spend', meaning: 'Sum of actualSpend across all campaign performance records' },
    ],
    summary:
      'Tracks how much of a campaign’s planned budget has been spent and flags budget overruns when Actual Spend exceeds Total Budget.',
    example: {
      inputs: ['Total Budget = ₹50,000', 'Actual Spend = ₹37,500'],
      calculation: 'Remaining = 50,000 - 37,500 = ₹12,500; Utilization = (37,500 / 50,000) × 100',
      result: 'Remaining = ₹12,500.00, Utilization = 75.00% (budgetExceeded = false)',
    },
    dataSource: 'Campaign.totalBudget and CampaignPerformance.actualSpend',
    edgeCases: [
      'If Total Budget ≤ 0, Utilization (%) returns N/A (null).',
      'If Actual Spend > Total Budget, Remaining Budget becomes negative and budgetExceeded = true.',
    ],
    crossReferences: ['Campaign Intelligence', 'AI Context'],
    sourceFile: 'backend/src/services/campaign-metrics.ts',
  },
  {
    id: 'ctr',
    name: 'Click-Through Rate (CTR)',
    category: 'campaigns',
    moduleLabel: 'Campaigns, Analytics & Experiments',
    nature: 'calculated',
    units: 'Percentage (%)',
    formulaPlain: 'CTR (%) = (Clicks / Impressions) × 100',
    formulaLatex:
      '\\text{CTR (\\%)} = \\left( \\frac{\\text{Clicks}}{\\text{Impressions}} \\right) \\times 100',
    variables: [
      { symbol: 'Clicks', meaning: 'Total ad or link clicks recorded' },
      { symbol: 'Impressions', meaning: 'Total times the ad or content was displayed' },
    ],
    summary:
      'Measures the percentage of ad impressions that resulted in a click. Higher CTR indicates stronger ad-creative or targeting relevance.',
    example: {
      inputs: ['Clicks = 50', 'Impressions = 1,000'],
      calculation: '(50 / 1,000) × 100',
      result: '5.00%',
    },
    dataSource: 'CampaignPerformance or ExperimentObservation records',
    edgeCases: [
      'If Impressions = 0, returns N/A (null) instead of Infinity or NaN.',
      'Real-time validation prevents Clicks > Impressions in observation entry.',
    ],
    crossReferences: ['Analytics Overview', 'Experiment Lab'],
    sourceFile: 'backend/src/services/campaign-metrics.ts',
  },
  {
    id: 'cpc-and-cpm',
    name: 'Cost Per Click (CPC) & Cost Per Mille (CPM)',
    category: 'campaigns',
    moduleLabel: 'Campaigns & Analytics',
    nature: 'calculated',
    units: 'Currency (e.g., ₹ / $)',
    formulaPlain:
      'CPC = Actual Spend / Clicks;   CPM = (Actual Spend / Impressions) × 1,000',
    formulaLatex:
      '\\text{CPC} = \\frac{\\text{Actual Spend}}{\\text{Clicks}}, \\quad \\text{CPM} = \\left(\\frac{\\text{Actual Spend}}{\\text{Impressions}}\\right) \\times 1000',
    variables: [
      { symbol: 'Actual Spend', meaning: 'Total marketing spend in the period' },
      { symbol: 'Clicks', meaning: 'Total clicks generated' },
      { symbol: 'Impressions', meaning: 'Total impressions served' },
    ],
    summary:
      'CPC measures the average cost paid per click; CPM measures the cost per 1,000 ad impressions.',
    example: {
      inputs: ['Actual Spend = ₹6,000', 'Clicks = 500', 'Impressions = 40,000'],
      calculation: 'CPC = 6,000 / 500 = ₹12.00; CPM = (6,000 / 40,000) × 1,000 = ₹150.00',
      result: 'CPC = ₹12.00, CPM = ₹150.00',
    },
    dataSource: 'CampaignPerformance records',
    edgeCases: [
      'If Clicks = 0, CPC returns N/A (null).',
      'If Impressions = 0, CPM returns N/A (null).',
    ],
    crossReferences: ['Analytics Overview', 'Marketing Simulator'],
    sourceFile: 'backend/src/services/campaign-metrics.ts',
  },
  {
    id: 'campaign-conversion-rate',
    name: 'Campaign Conversion Rate (%)',
    category: 'campaigns',
    moduleLabel: 'Campaigns & Analytics BI',
    nature: 'calculated',
    units: 'Percentage (%)',
    formulaPlain: 'Conversion Rate (%) = (Conversions / Clicks) × 100',
    formulaLatex:
      '\\text{Conversion Rate (\\%)} = \\left( \\frac{\\text{Conversions}}{\\text{Clicks}} \\right) \\times 100',
    variables: [
      { symbol: 'Conversions', meaning: 'Total reported conversions in the campaign' },
      { symbol: 'Clicks', meaning: 'Total reported clicks in the campaign' },
    ],
    summary:
      'In Campaign Management and Analytics BI, conversion rate is measured relative to total clicks. (Note: Experiment Lab uses Conversions / Visitors × 100 when testing landing-page traffic.)',
    example: {
      inputs: ['Conversions = 25', 'Clicks = 500'],
      calculation: '(25 / 500) × 100',
      result: '5.00%',
    },
    dataSource: 'CampaignPerformance records',
    edgeCases: [
      'If Clicks = 0, returns N/A (null).',
      'Differs in denominator from Experiment Lab CONVERSION_RATE (which uses Visitors).',
    ],
    crossReferences: ['Experiment Conversion Rate', 'Analytics BI'],
    sourceFile: 'backend/src/services/campaign-metrics.ts',
  },
  {
    id: 'declining-performance-flag',
    name: 'Declining Performance Detection',
    category: 'campaigns',
    moduleLabel: 'Campaign Intelligence',
    nature: 'calculated',
    units: 'Boolean flag',
    formulaPlain:
      'Declining = (records ≥ 4) AND (Second-Half ROAS < First-Half ROAS × 0.85)',
    formulaLatex:
      '\\text{Declining} = \\left(n \\ge 4\\right) \\land \\left(\\text{ROAS}_{\\text{2nd half}} < 0.85 \\times \\text{ROAS}_{\\text{1st half}}\\right)',
    variables: [
      { symbol: 'n', meaning: 'Number of performance records for the campaign' },
      { symbol: 'ROAS_1st half', meaning: 'Aggregate ROAS of the first ⌊n/2⌋ records' },
      { symbol: 'ROAS_2nd half', meaning: 'Aggregate ROAS of the remaining records' },
    ],
    summary:
      'Flags a campaign as declining when at least 4 performance records exist and second-half ROAS drops by more than 15% compared to the first half.',
    example: {
      inputs: ['First-half ROAS = 3.00x', 'Second-half ROAS = 2.40x', 'Records = 6'],
      calculation: 'Threshold = 3.00 × 0.85 = 2.55x; 2.40x < 2.55x',
      result: 'decliningPerformance = true (20% ROAS drop)',
    },
    dataSource: 'CampaignPerformance time-ordered records',
    edgeCases: [
      'If fewer than 4 records exist or either half has zero spend, decliningPerformance = false.',
    ],
    crossReferences: ['AI Analyst Context'],
    sourceFile: 'backend/src/services/analytics-campaign.service.ts',
  },

  // =========================================================================
  // C. ANALYTICS & BI
  // =========================================================================
  {
    id: 'roas',
    name: 'Return on Ad Spend (ROAS)',
    category: 'analytics',
    moduleLabel: 'Analytics BI, Campaigns & Simulator',
    nature: 'calculated',
    units: 'Ratio (x, e.g., 2.50x)',
    formulaPlain: 'ROAS = Total Revenue / Total Marketing Spend',
    formulaLatex:
      '\\text{ROAS} = \\frac{\\text{Total Revenue}}{\\text{Total Marketing Spend}}',
    variables: [
      { symbol: 'Total Revenue', meaning: 'Gross attributed revenue' },
      { symbol: 'Total Marketing Spend', meaning: 'Total ad spend (or allocated budget in Simulator)' },
    ],
    summary:
      'Measures gross revenue generated per unit of marketing currency spent. Stored internally to 4 decimal places and typically displayed rounded to 2 decimals (e.g., 2.50x).',
    example: {
      inputs: ['Total Revenue = ₹92,837.85', 'Total Spend = ₹45,000'],
      calculation: '92,837.85 / 45,000',
      result: '2.0631x (displayed as 2.06x)',
    },
    dataSource: 'CampaignPerformance, ExperimentObservation, or Simulator inputs',
    edgeCases: [
      'If Total Spend ≤ 0, returns N/A (null).',
      'High ROAS does not guarantee positive profit if product COGS is high.',
    ],
    crossReferences: ['Marketing ROI', 'Marketing Contribution', 'Simulator'],
    sourceFile: 'backend/src/services/analytics-core.service.ts',
  },
  {
    id: 'marketing-roi',
    name: 'Marketing Return on Investment (ROI %)',
    category: 'analytics',
    moduleLabel: 'Analytics BI, Campaigns & Simulator',
    nature: 'calculated',
    units: 'Percentage (%)',
    formulaPlain: 'Marketing ROI (%) = (Marketing Contribution / Total Spend) × 100',
    formulaLatex:
      '\\text{Marketing ROI (\\%)} = \\left( \\frac{\\text{Marketing Contribution}}{\\text{Total Spend}} \\right) \\times 100',
    variables: [
      { symbol: 'Marketing Contribution', meaning: 'Revenue - COGS - Total Spend' },
      { symbol: 'Total Spend', meaning: 'Total marketing spend' },
    ],
    summary:
      'Measures percentage return after accounting for both product costs (COGS) and marketing spend.',
    example: {
      inputs: ['Marketing Contribution = -₹6,029.65', 'Total Spend = ₹45,000'],
      calculation: '(-6,029.65 / 45,000) × 100',
      result: '-13.40%',
    },
    dataSource: 'Derived from Revenue, Product.basicCost, Customers, and Spend',
    edgeCases: [
      'If Total Spend ≤ 0 or product unit cost is missing, returns N/A (null).',
    ],
    crossReferences: ['ROAS', 'Marketing Contribution'],
    sourceFile: 'backend/src/services/analytics-core.service.ts',
  },
  {
    id: 'cpl-and-cac',
    name: 'Cost Per Lead (CPL) & Customer Acquisition Cost (CAC)',
    category: 'analytics',
    moduleLabel: 'Customer Acquisition & Analytics BI',
    nature: 'calculated',
    units: 'Currency (e.g., ₹ / $)',
    formulaPlain: 'CPL = Total Spend / Leads;   CAC = Total Spend / Customers',
    formulaLatex:
      '\\text{CPL} = \\frac{\\text{Total Spend}}{\\text{Leads}}, \\quad \\text{CAC} = \\frac{\\text{Total Spend}}{\\text{Customers}}',
    variables: [
      { symbol: 'Total Spend', meaning: 'Total marketing spend in the selected scope' },
      { symbol: 'Leads', meaning: 'Total leads generated' },
      { symbol: 'Customers', meaning: 'Total paying customers acquired' },
    ],
    summary:
      'CPL shows average spend required to generate one lead; CAC shows average marketing spend required to acquire one paying customer.',
    example: {
      inputs: ['Total Spend = ₹30,000', 'Leads = 120', 'Customers = 15'],
      calculation: 'CPL = 30,000 / 120 = ₹250.00; CAC = 30,000 / 15 = ₹2,000.00',
      result: 'CPL = ₹250.00, CAC = ₹2,000.00',
    },
    dataSource: 'CampaignPerformance, ExperimentObservation, or Simulator',
    edgeCases: [
      'If Leads = 0, CPL returns N/A (null). If Customers = 0, CAC returns N/A (null).',
      'Customer Lifetime Value (CLV) is not calculated because individual customer transaction history is not stored.',
    ],
    crossReferences: ['Funnel Analytics', 'Experiment Lab'],
    sourceFile: 'backend/src/services/analytics-core.service.ts',
  },
  {
    id: 'funnel-conversion-dropoff',
    name: 'Funnel Stage Conversion & Drop-Off (%)',
    category: 'analytics',
    moduleLabel: 'Funnel Analytics',
    nature: 'calculated',
    units: 'Percentage (%) & Count',
    formulaPlain:
      'Stage Conversion (%) = (Stage_k / Stage_{k-1}) × 100; Drop-off (%) = ((Stage_{k-1} - Stage_k) / Stage_{k-1}) × 100',
    formulaLatex:
      '\\text{Conv}_{k} = \\left(\\frac{S_k}{S_{k-1}}\\right) \\times 100, \\quad \\text{Drop-off}_{k} = \\left(\\frac{S_{k-1} - S_k}{S_{k-1}}\\right) \\times 100',
    variables: [
      { symbol: 'S_k', meaning: 'Count at current funnel stage (Clicks, Leads, Qualified Leads, Customers)' },
      { symbol: 'S_{k-1}', meaning: 'Count at the immediately preceding funnel stage' },
    ],
    summary:
      'Quantifies step-by-step progression and attrition across Impressions → Clicks → Leads → Qualified Leads → Customers.',
    example: {
      inputs: ['Clicks = 500', 'Leads = 50'],
      calculation: 'Conv = (50 / 500) × 100 = 10.00%; Drop-off = ((500 - 50) / 500) × 100 = 90.00%',
      result: '10.00% conversion, 450 drop-offs (90.00%)',
    },
    dataSource: 'Aggregated CampaignPerformance records',
    edgeCases: [
      'If the previous stage count is 0, both conversion and drop-off percentages return N/A (null).',
    ],
    crossReferences: ['Customer Acquisition Analytics'],
    sourceFile: 'backend/src/services/analytics-core.service.ts',
  },
  {
    id: 'profitability-classification',
    name: 'Campaign Profitability Classification',
    category: 'analytics',
    moduleLabel: 'Profitability Analytics',
    nature: 'calculated',
    units: 'Category Label',
    formulaPlain:
      'INSUFFICIENT_COST_DATA if no data or missing product cost; PROFITABLE if Contribution > 0; LOSS_MAKING if Contribution ≤ 0',
    formulaLatex:
      '\\text{Class} = \\begin{cases} \\text{INSUFFICIENT\\_COST\\_DATA} & \\text{if no data or no cost} \\\\ \\text{PROFITABLE} & \\text{if Contribution} > 0 \\\\ \\text{LOSS\\_MAKING} & \\text{if Contribution} \\le 0 \\end{cases}',
    variables: [
      { symbol: 'Contribution', meaning: 'Campaign Marketing Contribution (Revenue - COGS - Spend)' },
    ],
    summary:
      'Categorizes each campaign into Profitable, Loss-Making, or Insufficient Cost Data so missing unit costs are never silently treated as zero.',
    example: {
      inputs: ['Campaign A Contribution = +₹8,500', 'Campaign B has no linked product'],
      calculation: 'Campaign A > 0 → PROFITABLE; Campaign B missing basicCost → INSUFFICIENT_COST_DATA',
      result: 'A: PROFITABLE, B: INSUFFICIENT_COST_DATA',
    },
    dataSource: 'Campaign + Product.basicCost + CampaignPerformance',
    edgeCases: [
      'Break-even (Contribution = 0.00) is classified under LOSS_MAKING (non-positive contribution).',
    ],
    crossReferences: ['COGS, Gross Profit & Marketing Contribution'],
    sourceFile: 'backend/src/services/analytics-profitability.service.ts',
  },

  // =========================================================================
  // D. MARKETING SIMULATOR & BUDGET ALLOCATION
  // =========================================================================
  {
    id: 'simulator-unallocated-budget',
    name: 'Simulator Allocated & Unallocated Budget',
    category: 'simulator',
    moduleLabel: 'Investment Simulator',
    nature: 'projected',
    units: 'Currency (e.g., ₹ / $)',
    formulaPlain:
      'Estimated Spend = ∑ Allocated_c;   Unallocated Budget = Total Budget - Estimated Spend',
    formulaLatex:
      '\\text{Estimated Spend} = \\sum_{c} \\text{Allocated}_c, \\quad \\text{Unallocated} = \\text{Total Budget} - \\text{Estimated Spend}',
    variables: [
      { symbol: 'Total Budget', meaning: 'User-entered total marketing budget' },
      { symbol: 'Allocated_c', meaning: 'Budget allocated to channel c' },
    ],
    summary:
      'Ensures channel allocations never exceed Total Budget and keeps unallocated reserve transparent across all charts and tables.',
    example: {
      inputs: ['Total Budget = ₹60,000', 'Instagram = ₹20,000', 'Google Search = ₹30,000'],
      calculation: 'Estimated Spend = 20,000 + 30,000 = ₹50,000; Unallocated = 60,000 - 50,000',
      result: 'Estimated Spend = ₹50,000.00, Unallocated = ₹10,000.00',
    },
    dataSource: 'User inputs in Investment Simulator',
    edgeCases: [
      'Negative budgets or ∑ Allocated_c > Total Budget are rejected by validation.',
    ],
    crossReferences: ['Budget Allocation Assistant'],
    sourceFile: 'backend/src/services/simulation-engine.ts',
  },
  {
    id: 'simulator-traffic-clicks',
    name: 'Projected Clicks / Visits (CPC vs Fixed-Traffic)',
    category: 'simulator',
    moduleLabel: 'Investment Simulator',
    nature: 'projected',
    units: 'Count (decimal estimate)',
    formulaPlain:
      'CPC Model: Clicks = Budget / (CPC × CPC_mult);   Fixed-Traffic (e.g., SEO): Visits = Estimated Visits × Traffic_mult',
    formulaLatex:
      '\\text{Clicks}_{\\text{CPC}} = \\frac{\\text{Budget}}{\\text{CPC} \\times m_{\\text{CPC}}}, \\quad \\text{Visits}_{\\text{fixed}} = \\text{Base Visits} \\times m_{\\text{traffic}}',
    variables: [
      { symbol: 'Budget', meaning: 'Channel allocated budget' },
      { symbol: 'CPC', meaning: 'Estimated Cost Per Click for paid channels' },
      { symbol: 'm_CPC', meaning: 'Scenario CPC multiplier (1.15 Conservative, 1.00 Expected, 0.90 Optimistic)' },
      { symbol: 'm_traffic', meaning: 'Scenario traffic multiplier (0.80 Conservative, 1.00 Expected, 1.20 Optimistic)' },
    ],
    summary:
      'Paid CPC channels scale clicks proportionally with budget; fixed-traffic channels (like SEO) scale from estimated organic visits independently of ad spend.',
    example: {
      inputs: ['Instagram Budget = ₹30,000', 'CPC = ₹12', 'Expected m_CPC = 1.00'],
      calculation: '30,000 / (12 × 1.00)',
      result: '2,500.00 projected clicks',
    },
    dataSource: 'User channel assumptions & scenario multipliers',
    edgeCases: [
      'If Budget = 0 or CPC ≤ 0 on a CPC channel, projected clicks = 0.',
      'Fractional clicks/leads/customers are kept as unrounded Decimal values during intermediate steps to avoid rounding drift.',
    ],
    crossReferences: ['Simulator Funnel Projections', 'Scenario Multipliers'],
    sourceFile: 'backend/src/services/simulation-engine.ts',
  },
  {
    id: 'simulator-funnel-projections',
    name: 'Projected Leads, Customers, Revenue & Profit',
    category: 'simulator',
    moduleLabel: 'Investment Simulator',
    nature: 'projected',
    units: 'Count & Currency',
    formulaPlain:
      'Leads = Clicks × clamp(LeadConv% × m_conv) / 100; Customers = Leads × clamp(CustConv% × m_conv) / 100; Revenue = Customers × Price; Gross Profit = Revenue - (Customers × Cost)',
    formulaLatex:
      '\\text{Leads} = \\text{Clicks} \\cdot \\frac{r_L}{100}, \\quad \\text{Customers} = \\text{Leads} \\cdot \\frac{r_C}{100}, \\quad \\text{Revenue} = \\text{Customers} \\cdot P',
    variables: [
      { symbol: 'r_L', meaning: 'Effective lead conversion rate (%), clamped to [0, 100]' },
      { symbol: 'r_C', meaning: 'Effective lead-to-customer rate (%), clamped to [0, 100]' },
      { symbol: 'm_conv', meaning: 'Scenario conversion multiplier (0.75 Conservative, 1.00 Expected, 1.25 Optimistic)' },
      { symbol: 'P', meaning: 'Product selling price' },
    ],
    summary:
      'Projects expected funnel volume and financial contribution from traffic assumptions. Fractional leads and customers represent statistical expectations, not literal partial people.',
    example: {
      inputs: ['Clicks = 2,500', 'Lead Conv = 5%', 'Lead-to-Customer = 20%', 'Price = ₹2,499', 'Cost = ₹1,450'],
      calculation: 'Leads = 2,500 × 0.05 = 125; Customers = 125 × 0.20 = 25; Revenue = 25 × 2,499 = ₹62,475; Gross Profit = 62,475 - (25 × 1,450)',
      result: '25.0 customers, ₹62,475.00 revenue, ₹26,225.00 gross profit',
    },
    dataSource: 'User assumptions in Investment Simulator',
    edgeCases: [
      'Effective conversion rates after scenario multipliers are clamped between 0% and 100%.',
    ],
    crossReferences: ['Scenario Comparison', 'Marketing Contribution'],
    sourceFile: 'backend/src/services/simulation-engine.ts',
  },
  {
    id: 'simulator-marginal-roas-allocation',
    name: 'Marginal ROAS & Budget Allocation Assistant',
    category: 'simulator',
    moduleLabel: 'Investment Simulator Optimizer',
    nature: 'projected',
    units: 'Ratio (x) & Currency',
    formulaPlain:
      'Marginal ROAS (CPC) = (LeadConv × CustConv × SellingPrice) / CPC;  Floor = 10% × ∑Allocated per channel',
    formulaLatex:
      '\\text{Marginal ROAS} = \\frac{r_L \\cdot r_C \\cdot P}{\\text{CPC}}, \\quad \\text{Floor}_c = 0.10 \\times \\sum_j B_j',
    variables: [
      { symbol: 'r_L, r_C', meaning: 'Lead and customer conversion rates as decimals (0..1)' },
      { symbol: 'P', meaning: 'Product selling price' },
      { symbol: 'B_j', meaning: 'Current allocated budget for channel j' },
    ],
    summary:
      'Uses constrained linear optimization: preserves a 10% diversification floor for every selected channel and shifts remaining allocated budget to the highest marginal-ROAS CPC channel, subject to a strict guardrail that never recommends an allocation that lowers projected contribution or revenue.',
    example: {
      inputs: ['Instagram Marginal ROAS = 2.08x', 'Facebook Marginal ROAS = 2.02x', 'Total Allocated = ₹45,000'],
      calculation: '10% floor = ₹4,500 to Facebook; remaining ₹40,500 to Instagram',
      result: 'Instagram = ₹40,500.00, Facebook = ₹4,500.00 (only shown if contribution improves)',
    },
    dataSource: 'Derived from user-entered Simulator channel assumptions',
    edgeCases: [
      'Fixed-traffic channels (e.g., SEO) have Marginal ROAS = 0 because organic visits do not scale linearly with ad spend.',
      'Requires ≥ 2 channels, positive allocated spend, and non-equal marginal ROAS; otherwise no reallocation is suggested.',
      'If all channels project negative contribution, explicitly warns that the shift only reduces projected loss.',
    ],
    crossReferences: ['ROAS', 'Simulator Projections'],
    sourceFile: 'backend/src/services/simulation-engine.ts',
  },

  // =========================================================================
  // E. EXPERIMENT LAB
  // =========================================================================
  {
    id: 'experiment-variant-metrics',
    name: 'Experiment Primary Rates & Unit Metrics',
    category: 'experiments',
    moduleLabel: 'Experiment Lab',
    nature: 'calculated',
    units: 'Percentage (%) / Currency / Ratio',
    formulaPlain:
      'CTR = Clicks/Impressions × 100; Conv Rate = Conversions/Visitors × 100; Click-to-Lead = Leads/Clicks × 100; Lead-to-Cust = Customers/Leads × 100; RPV = Revenue/Visitors',
    formulaLatex:
      '\\text{Conv Rate} = \\frac{\\text{Conversions}}{\\text{Visitors}} \\times 100, \\quad \\text{RPV} = \\frac{\\text{Revenue}}{\\text{Visitors}}',
    variables: [
      { symbol: 'Impressions, Clicks, Visitors', meaning: 'Summed daily variant observation counts' },
      { symbol: 'Leads, Customers, Conversions', meaning: 'Summed outcome counts per variant' },
      { symbol: 'Revenue, Spend', meaning: 'Summed monetary values per variant' },
    ],
    summary:
      'Aggregates all daily observations per variant (Control vs Treatment) to compute proportion rates (CTR, Conversion Rate, Click-to-Lead, Lead-to-Customer, Customer Conversion Rate) and ratio metrics (CPL, CAC, RPV, ROAS).',
    example: {
      inputs: ['Conversions = 42', 'Visitors = 1,200', 'Revenue = ₹42,000'],
      calculation: 'Conv Rate = (42 / 1,200) × 100 = 3.50%; RPV = 42,000 / 1,200 = ₹35.00',
      result: 'Conversion Rate = 3.50%, RPV = ₹35.00',
    },
    dataSource: 'ExperimentObservation records',
    edgeCases: [
      'Zero denominators return N/A (null).',
      'Demo experiment observations are strictly isolated from workspace experiments.',
    ],
    crossReferences: ['Absolute & Relative Lift', 'Two-Proportion Z-Test'],
    sourceFile: 'backend/src/services/experiment-statistics.ts',
  },
  {
    id: 'experiment-lift',
    name: 'Absolute Difference & Relative Lift (%)',
    category: 'experiments',
    moduleLabel: 'Experiment Lab Results',
    nature: 'calculated',
    units: 'Percentage points (pp) & Percentage (%)',
    formulaPlain:
      'Absolute Difference = (p₂ - p₁) × 100;   Relative Lift (%) = ((p₂ - p₁) / p₁) × 100',
    formulaLatex:
      '\\Delta_{\\text{abs}} = (p_2 - p_1) \\times 100, \\quad \\text{Lift}_{\\text{rel}} = \\left(\\frac{p_2 - p_1}{p_1}\\right) \\times 100',
    variables: [
      { symbol: 'p_1', meaning: 'Unrounded Control proportion (or exact Decimal metric value)' },
      { symbol: 'p_2', meaning: 'Unrounded Treatment proportion (or exact Decimal metric value)' },
    ],
    summary:
      'Computes both absolute change (percentage points) and relative percentage lift using full unrounded precision before formatting to 2 decimal places.',
    example: {
      inputs: ['Control CTR p₁ = 2.00% (0.02)', 'Treatment CTR p₂ = 2.50% (0.025)'],
      calculation: 'Absolute = (0.025 - 0.02) × 100 = +0.50 pp; Relative = ((0.025 - 0.02) / 0.02) × 100 = +25.00%',
      result: '+0.50 pp absolute, +25.00% relative lift',
    },
    dataSource: 'Aggregated ExperimentObservation totals',
    edgeCases: [
      'If Control rate p₁ = 0, Relative Lift returns N/A (null) to prevent division by zero.',
    ],
    crossReferences: ['Confidence Interval', 'Two-Proportion Z-Test'],
    sourceFile: 'backend/src/services/experiment-statistics.ts',
  },
  {
    id: 'experiment-confidence-interval',
    name: 'Standard Error & Confidence Interval (CI)',
    category: 'experiments',
    moduleLabel: 'Experiment Lab Statistics',
    nature: 'calculated',
    units: 'Percentage points (pp)',
    formulaPlain:
      'SE = √(p₁(1-p₁)/n₁ + p₂(1-p₂)/n₂);   CI = ((p₂ - p₁) ± Z_crit × SE) × 100',
    formulaLatex:
      'SE = \\sqrt{\\frac{p_1(1-p_1)}{n_1} + \\frac{p_2(1-p_2)}{n_2}}, \\quad CI = \\left((p_2 - p_1) \\pm Z_{\\alpha/2} \\cdot SE\\right) \\times 100',
    variables: [
      { symbol: 'n_1, n_2', meaning: 'Control and Treatment trial counts' },
      { symbol: 'Z_crit', meaning: '1.6449 (90%), 1.9600 (95%), or 2.5758 (99%)' },
    ],
    summary:
      'Estimates the uncertainty range around the observed difference between Treatment and Control at the chosen confidence level.',
    example: {
      inputs: ['p₁ = 0.05 (n₁=1000)', 'p₂ = 0.08 (n₂=1000)', 'Confidence = 95% (Z = 1.96)'],
      calculation: 'SE = √(0.0475/1000 + 0.0736/1000) ≈ 0.01100; CI = (0.03 ± 1.96 × 0.01100) × 100',
      result: '[+0.84 pp, +5.16 pp]',
    },
    dataSource: 'ExperimentObservation proportion counts',
    edgeCases: [
      'Requires 0 ≤ successes ≤ trials and non-zero trials for both variants.',
      'Not calculated for continuous/ratio metrics (CPL, CAC, RPV, ROAS) because user-level variance is not stored.',
    ],
    crossReferences: ['Two-Proportion Z-Test'],
    sourceFile: 'backend/src/services/experiment-statistics.ts',
  },
  {
    id: 'experiment-z-test-pvalue',
    name: 'Pooled Two-Proportion Z-Test & p-Value',
    category: 'experiments',
    moduleLabel: 'Experiment Lab Statistics',
    nature: 'calculated',
    units: 'Z-score & Probability (0..1)',
    formulaPlain:
      'p_pool = (s₁ + s₂)/(n₁ + n₂); SE_pool = √(p_pool(1-p_pool)(1/n₁ + 1/n₂)); Z = (p₂ - p₁)/SE_pool; p-value = 2(1 - Φ(|Z|))',
    formulaLatex:
      'Z = \\frac{p_2 - p_1}{\\sqrt{p_{\\text{pool}}(1-p_{\\text{pool}})\\left(\\frac{1}{n_1}+\\frac{1}{n_2}\\right)}}, \\quad p\\text{-value} = 2\\left(1 - \\Phi(|Z|)\\right)',
    variables: [
      { symbol: 's_1, s_2', meaning: 'Success counts (clicks, leads, customers, or conversions)' },
      { symbol: 'p_pool', meaning: 'Pooled success proportion under the null hypothesis' },
      { symbol: 'Φ(|Z|)', meaning: 'Standard normal CDF (Abramowitz & Stegun 7.1.26 erf approximation)' },
    ],
    summary:
      'Tests whether the difference between Control and Treatment is statistically significant (p-value < α = 1 - Confidence/100). Normal approximation requires n ≥ 30 and expected successes/failures ≥ 5 in both variants.',
    example: {
      inputs: ['Control: 50/1,000', 'Treatment: 80/1,000', 'Confidence = 95% (α = 0.05)'],
      calculation: 'p_pool = 0.065; SE_pool ≈ 0.01102; Z = 0.03 / 0.01102 = 2.7219; p-value = 0.006490',
      result: 'STATISTICALLY_SIGNIFICANT (p = 0.0065 < 0.05)',
    },
    dataSource: 'ExperimentObservation proportion counts',
    edgeCases: [
      'If n < 30 or any expected cell n·p_pool < 5 or n·(1-p_pool) < 5, status is INSUFFICIENT_DATA.',
      'Statistical significance does not automatically prove causality if traffic was not randomly assigned.',
    ],
    crossReferences: ['Confidence Interval', 'Sample Size Calculator'],
    sourceFile: 'backend/src/services/experiment-statistics.ts',
  },
  {
    id: 'experiment-sample-size-duration',
    name: 'Required Sample Size & Estimated Duration',
    category: 'experiments',
    moduleLabel: 'Experiment Sample Size Calculator',
    nature: 'projected',
    units: 'Sample count & Days',
    formulaPlain:
      'p₂ = p₁(1 + MDE_rel); p̄ = (p₁+p₂)/2; n_variant = ⌈(Z_α/2√(2p̄(1-p̄)) + Z_β√(p₁(1-p₁)+p₂(1-p₂)))² / (p₂-p₁)²⌉; Days = ⌈Remaining / DailyTraffic⌉',
    formulaLatex:
      'n_{\\text{variant}} = \\left\\lceil \\frac{\\left(Z_{\\alpha/2}\\sqrt{2\\bar{p}(1-\\bar{p})} + Z_{\\beta}\\sqrt{p_1(1-p_1)+p_2(1-p_2)}\\right)^2}{(p_2 - p_1)^2} \\right\\rceil',
    variables: [
      { symbol: 'p_1', meaning: 'Baseline rate (%) / 100 (CTR or Conversion Rate)' },
      { symbol: 'MDE_rel', meaning: 'Relative Minimum Detectable Effect (%) / 100' },
      { symbol: 'Z_β', meaning: '0.8416 (80% power), 1.0364 (85% power), or 1.2816 (90% power)' },
      { symbol: 'Total Required', meaning: 'n_variant × max(2, variantCount)' },
    ],
    summary:
      'Calculates the per-variant sample size needed to detect a relative lift with the chosen confidence and statistical power, then estimates remaining days from daily impressions (CTR) or daily visitors (Conversion Rate).',
    example: {
      inputs: ['Baseline = 3.00%', 'Relative MDE = 20% (target 3.60%)', 'Confidence = 95%', 'Power = 80%', '2 variants', 'Daily traffic = 1,000'],
      calculation: 'n_variant = 13,932; Total = 27,864; Days = ⌈27,864 / 1,000⌉',
      result: '13,932 per variant, 27,864 total, ~28 days',
    },
    dataSource: 'User-entered planning assumptions',
    edgeCases: [
      'Requires 0% < Baseline < 100%, MDE > 0%, and target rate p₁(1 + MDE) < 100%.',
      'Estimated duration assumes steady daily traffic and equal variant split; it is illustrative, not a guarantee.',
    ],
    crossReferences: ['Two-Proportion Z-Test'],
    sourceFile: 'backend/src/services/experiment-statistics.ts',
  },
  {
    id: 'experiment-observation-validation',
    name: 'Daily Observation Consistency Guardrails',
    category: 'experiments',
    moduleLabel: 'Experiment Observation Entry & Edit',
    nature: 'calculated',
    units: 'Validation Rule',
    formulaPlain:
      'Clicks ≤ Impressions;   Conversions ≤ Eligible Population (Visitors if > 0, else Clicks if > 0, else Impressions)',
    formulaLatex:
      '\\text{Clicks} \\le \\text{Impressions}, \\quad \\text{Conversions} \\le \\text{Eligible Population}',
    variables: [
      { symbol: 'Eligible Population', meaning: 'Visitors (> 0), falling back to Clicks (> 0), then Impressions' },
    ],
    summary:
      'Enforced both in real time on the frontend and on the backend API to prevent impossible rates (such as CTR > 100%) from entering experiment statistics.',
    example: {
      inputs: ['Impressions = 1,000', 'Clicks = 1,200'],
      calculation: '1,200 > 1,000 violates Clicks ≤ Impressions',
      result: 'Blocked with "Clicks cannot exceed impressions." and Save disabled',
    },
    dataSource: 'ExperimentObservation form & backend validator',
    edgeCases: [
      'Negative values and non-integer counts are also rejected.',
    ],
    crossReferences: ['Click-Through Rate (CTR)'],
    sourceFile: 'frontend/src/app/experiments/[experimentId]/page.tsx',
  },

  // =========================================================================
  // F. AI ANALYST
  // =========================================================================
  {
    id: 'ai-grounding-vs-interpretation',
    name: 'AI Analyst Grounding vs. AI Interpretation',
    category: 'ai-analyst',
    moduleLabel: 'AI Marketing Analyst (Gemini)',
    nature: 'ai-interpreted',
    units: 'Structured Narrative & Grounded Context',
    formulaPlain:
      'AI Prompt Context = Sanitized(Overview + Period Comparison + Channels + Funnel + Campaigns + Experiments)',
    formulaLatex:
      '\\text{AI Output} = f_{\\text{Gemini}}(\\text{Sanitized Backend Metrics}, \\text{User Question})',
    variables: [
      { symbol: 'Verified DB Records', meaning: 'Raw impressions, clicks, leads, customers, spend, revenue, and observations stored in PostgreSQL' },
      { symbol: 'Derived Calculations', meaning: 'ROAS, ROI, CAC, CPL, Contribution, Growth %, and Z-test p-values computed deterministically by backend services before AI is called' },
      { symbol: 'AI-Interpreted Insights', meaning: 'Natural-language diagnosis, risk explanations, prioritized recommendations, and narrative reports generated by Google Gemini' },
    ],
    summary:
      'The AI Analyst never invents or computes financial math on its own. All numbers come from verified PostgreSQL records and deterministic backend services; Gemini only interprets those verified numbers and highlights caveats.',
    example: {
      inputs: ['Spend = ₹45,000, Revenue = ₹92,837.85, Contribution = -₹6,029.65, ROAS = 2.0631x'],
      calculation: 'Backend computes ROAS = 2.0631x and Contribution = -₹6,029.65; Gemini explains why high COGS caused negative contribution despite >2x ROAS',
      result: 'AI diagnosis grounded in exact backend figures',
    },
    dataSource: 'SanitizedAnalyticsContext + Google Gemini API',
    edgeCases: [
      'MarketPulse AI remains 100% functional if AI is disabled, quota-limited, or unavailable.',
      'Untrusted text fields (campaign/experiment names) are sanitized for prompt-injection patterns before sending to Gemini.',
    ],
    crossReferences: ['Analytics Overview', 'Experiment Lab'],
    sourceFile: 'backend/src/services/ai-context.service.ts',
  },

  // =========================================================================
  // G. OTHER MODULES (PRODUCTS & DEMO BENCHMARKS)
  // =========================================================================
  {
    id: 'product-unit-margin',
    name: 'Product Unit Margin',
    category: 'other',
    moduleLabel: 'Product & Service Catalog',
    nature: 'calculated',
    units: 'Currency (e.g., ₹ / $)',
    formulaPlain: 'Unit Margin = Selling Price - Basic Cost',
    formulaLatex:
      '\\text{Unit Margin} = \\text{Selling Price} - \\text{Basic Cost}',
    variables: [
      { symbol: 'Selling Price', meaning: 'Configured unit selling price on the Product record' },
      { symbol: 'Basic Cost', meaning: 'Configured unit cost (COGS per unit) on the Product record' },
    ],
    summary:
      'Represents gross profit per unit sold before marketing spend. Used across Campaign profitability and the Investment Simulator.',
    example: {
      inputs: ['Selling Price = ₹2,499', 'Basic Cost = ₹1,450'],
      calculation: '2,499 - 1,450',
      result: '₹1,049.00 unit margin (41.98% margin)',
    },
    dataSource: 'Product.sellingPrice and Product.basicCost',
    edgeCases: [
      'If Basic Cost > Selling Price, unit margin is negative and every sale increases net loss.',
    ],
    crossReferences: ['COGS, Gross Profit & Marketing Contribution'],
    sourceFile: 'backend/src/services/product.service.ts',
  },
  {
    id: 'demo-benchmark-data',
    name: 'Demo Business Benchmarks (Fictional Data)',
    category: 'other',
    moduleLabel: 'Demo Businesses & Demo Experiments',
    nature: 'projected',
    units: 'Simulated Metrics (DEMO DATA)',
    formulaPlain:
      'Demo Analytics = runMarketingSimulation(fictionalProfileAssumptions)',
    formulaLatex:
      '\\text{Demo Metrics} = \\text{SimulationEngine}(\\text{Fictional Profile Inputs})',
    variables: [
      { symbol: 'Fictional Profile Inputs', meaning: 'Pre-configured sample budgets, CPCs, and conversion rates for 5 illustrative businesses' },
    ],
    summary:
      'All 5 Demo Business profiles and Demo Experiments are generated from fictional benchmark assumptions via the Simulation Engine and are strictly labeled DEMO DATA—never mixed with real workspace records.',
    example: {
      inputs: ['Demo Profile: Clothing & Saree Store sample assumptions'],
      calculation: 'Evaluated deterministically with runMarketingSimulation()',
      result: 'Clearly badged DEMO DATA dashboard',
    },
    dataSource: 'Static fictional seed profiles (demo-profiles.data.ts)',
    edgeCases: [
      'Read-only public demonstration; excluded from workspace analytics, exports, and AI context.',
    ],
    crossReferences: ['Marketing Simulator'],
    sourceFile: 'backend/src/services/demo.service.ts',
  },
];

export function searchFormulas(
  query: string,
  category: MethodologyCategoryId | 'all' = 'all',
): FormulaEntry[] {
  const q = query.trim().toLowerCase();
  return FORMULA_REGISTRY.filter((entry) => {
    if (category !== 'all' && entry.category !== category) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      entry.name,
      entry.moduleLabel,
      entry.summary,
      entry.formulaPlain,
      entry.dataSource,
      ...entry.variables.map((v) => `${v.symbol} ${v.meaning}`),
      ...entry.edgeCases,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function getCategoryForPathname(
  pathname: string,
): MethodologyCategoryId | 'all' {
  if (pathname.startsWith('/dashboard')) return 'dashboard';
  if (pathname.startsWith('/campaigns')) return 'campaigns';
  if (pathname.startsWith('/analytics')) return 'analytics';
  if (pathname.startsWith('/simulator')) return 'simulator';
  if (pathname.startsWith('/experiments')) return 'experiments';
  if (pathname.startsWith('/ai-analyst')) return 'ai-analyst';
  if (pathname.startsWith('/businesses') || pathname.startsWith('/demo-businesses')) {
    return 'other';
  }
  return 'all';
}
