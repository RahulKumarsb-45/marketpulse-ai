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
  steps: string[];
  result: string;
  meaning: string;
  isIllustrativeProjection?: boolean;
}

export interface FormulaEntry {
  id: string;
  name: string;
  category: MethodologyCategoryId;
  moduleLabel: string;
  nature: MetricNature;
  units: string;
  formulaPlain: string;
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
      'Workspace-level spend, revenue, product cost, gross profit, marketing contribution, and period-over-period growth.',
  },
  {
    id: 'campaigns',
    label: 'Campaign Management',
    description:
      'Budget tracking, utilization, CTR, CPC, CPM, campaign conversion rate, and performance decline checks.',
  },
  {
    id: 'analytics',
    label: 'Analytics & BI',
    description:
      'ROAS, Marketing ROI, CPL, CAC, funnel conversion and drop-off rates, profitability status, and currency safeguards.',
  },
  {
    id: 'simulator',
    label: 'Marketing Simulator & Budget Allocation',
    description:
      'Paid and organic traffic projections, scenario multipliers, marginal ROAS, and budget allocation suggestions.',
  },
  {
    id: 'experiments',
    label: 'Experiment Lab',
    description:
      'Variant rates, absolute and relative lift, confidence intervals, statistical significance testing, sample size, and data checks.',
  },
  {
    id: 'ai-analyst',
    label: 'AI Analyst',
    description:
      'Clear separation between stored business records, calculated metrics, and AI-generated plain-English insights.',
  },
  {
    id: 'other',
    label: 'Other Modules',
    description:
      'Product unit margin and fictional demo business benchmark simulations.',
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
    units: 'Currency (₹ / $)',
    formulaPlain:
      'Total Marketing Spend = Sum of Daily Ad Spend\nTotal Revenue = Sum of Attributed Revenue',
    variables: [
      { symbol: 'Daily Ad Spend', meaning: 'Marketing spend reported for each campaign record' },
      { symbol: 'Attributed Revenue', meaning: 'Sales revenue reported for each campaign record' },
    ],
    summary:
      'Total Marketing Spend adds up all ad money you reported spending, and Total Revenue adds up all sales revenue attributed to those campaigns. This gives you a clear starting baseline before calculating profit or efficiency ratios.',
    example: {
      inputs: [
        'Record 1 (Instagram Ads): Spend = ₹15,000, Revenue = ₹32,000',
        'Record 2 (Google Search): Spend = ₹10,000, Revenue = ₹24,000',
      ],
      steps: [
        'Total Spend = ₹15,000 + ₹10,000 = ₹25,000',
        'Total Revenue = ₹32,000 + ₹24,000 = ₹56,000',
      ],
      result: 'Total Spend = ₹25,000.00, Total Revenue = ₹56,000.00',
      meaning:
        'Across both records, the business spent ₹25,000 on marketing and recorded ₹56,000 in attributed sales revenue.',
    },
    dataSource: 'Reported or CSV-imported campaign performance records for the selected date range.',
    edgeCases: [
      'If no performance records exist in the selected date range, both totals show ₹0.00.',
      'Monetary totals cannot be combined across different currencies (such as INR and USD); filter to a single business currency.',
    ],
    crossReferences: ['Analytics Overview', 'Campaign Detail', 'AI Analyst'],
    sourceFile: 'backend/src/services/analytics-core.service.ts',
  },
  {
    id: 'cogs-gross-profit-contribution',
    name: 'COGS, Gross Profit & Marketing Contribution',
    category: 'dashboard',
    moduleLabel: 'Dashboard & Profitability BI',
    nature: 'calculated',
    units: 'Currency (₹ / $)',
    formulaPlain:
      'Cost of Goods Sold (COGS) = Unit Product Cost × Customers\nGross Profit = Total Revenue − COGS\nMarketing Contribution = Gross Profit − Total Marketing Spend',
    variables: [
      { symbol: 'Unit Product Cost', meaning: 'Cost to make or source one unit of the linked product' },
      { symbol: 'Customers', meaning: 'Total paying customers reported for the campaign' },
      { symbol: 'Total Revenue', meaning: 'Total reported campaign sales revenue' },
      { symbol: 'Total Marketing Spend', meaning: 'Total reported advertising spend' },
    ],
    summary:
      'These three steps measure real marketing profitability by subtracting product cost (COGS) and ad spend from revenue. Unlike Revenue or ROAS, Marketing Contribution shows whether your campaigns actually earned money after paying for the product itself.',
    example: {
      inputs: [
        'Total Revenue = ₹50,000',
        'Unit Product Cost = ₹500',
        'Customers = 40',
        'Total Marketing Spend = ₹18,000',
      ],
      steps: [
        'Cost of Goods Sold = ₹500 × 40 = ₹20,000',
        'Gross Profit = ₹50,000 − ₹20,000 = ₹30,000',
        'Marketing Contribution = ₹30,000 − ₹18,000 = ₹12,000',
      ],
      result: 'COGS = ₹20,000.00, Gross Profit = ₹30,000.00, Marketing Contribution = ₹12,000.00',
      meaning:
        'After paying ₹20,000 for the products and ₹18,000 for ads, marketing left ₹12,000 in positive contribution toward business overhead and profit.',
    },
    dataSource: 'Campaign performance records combined with the linked product’s unit cost.',
    edgeCases: [
      'If any active campaign is missing a linked product unit cost, COGS, Gross Profit, and Marketing Contribution display N/A.',
      'Marketing Contribution is not company-wide Net Profit because fixed operating expenses (such as rent and salaries) are excluded.',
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
    formulaPlain: 'Growth (%) = ((Current Period − Previous Period) ÷ Previous Period) × 100',
    variables: [
      { symbol: 'Current Period', meaning: 'Metric total in the selected date window (for example, last 30 days)' },
      { symbol: 'Previous Period', meaning: 'Metric total in the immediately preceding window of the same length' },
    ],
    summary:
      'Period-over-Period Growth compares your current performance (such as revenue, spend, leads, or customers) against the immediately preceding period of the exact same length. It helps you spot whether performance is improving or slowing down.',
    example: {
      inputs: [
        'Current Period Revenue = ₹120,000',
        'Previous Period Revenue = ₹100,000',
      ],
      steps: [
        'Difference = ₹120,000 − ₹100,000 = ₹20,000',
        'Growth (%) = (20,000 ÷ 100,000) × 100 = 0.20 × 100 = 20%',
      ],
      result: '+20.00%',
      meaning:
        'Revenue grew by 20% compared to the previous period of the same duration.',
    },
    dataSource: 'Calculated by comparing the selected date window against the prior equal-length window.',
    edgeCases: [
      'If the Previous Period value is zero or negative, Growth (%) displays N/A to avoid division by zero.',
    ],
    crossReferences: ['Revenue Analytics', 'AI Analyst'],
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
      'Remaining Budget = Total Campaign Budget − Actual Spend\nBudget Utilization (%) = (Actual Spend ÷ Total Campaign Budget) × 100',
    variables: [
      { symbol: 'Total Campaign Budget', meaning: 'Planned budget set for the campaign' },
      { symbol: 'Actual Spend', meaning: 'Total ad spend recorded across all campaign days' },
    ],
    summary:
      'Remaining Budget shows how much planned campaign money is left unspent, while Budget Utilization shows the percentage of the budget used so far. Together they warn you before a campaign overspends.',
    example: {
      inputs: [
        'Total Campaign Budget = ₹50,000',
        'Actual Spend Recorded = ₹37,500',
      ],
      steps: [
        'Remaining Budget = ₹50,000 − ₹37,500 = ₹12,500',
        'Budget Utilization = (37,500 ÷ 50,000) × 100 = 0.75 × 100 = 75%',
      ],
      result: 'Remaining Budget = ₹12,500.00, Utilization = 75.00%',
      meaning:
        'The campaign has used 75% of its planned ₹50,000 budget, leaving ₹12,500 available to spend.',
    },
    dataSource: 'Campaign planned budget and reported campaign performance spend.',
    edgeCases: [
      'If Total Campaign Budget is zero or less, Utilization (%) displays N/A.',
      'If Actual Spend exceeds Total Campaign Budget, Remaining Budget becomes negative and a budget overrun warning is shown.',
    ],
    crossReferences: ['Campaign Intelligence', 'AI Analyst'],
    sourceFile: 'backend/src/services/campaign-metrics.ts',
  },
  {
    id: 'ctr',
    name: 'Click-Through Rate (CTR)',
    category: 'campaigns',
    moduleLabel: 'Campaigns, Analytics & Experiments',
    nature: 'calculated',
    units: 'Percentage (%)',
    formulaPlain: 'CTR = (Clicks ÷ Impressions) × 100',
    variables: [
      { symbol: 'Clicks', meaning: 'Total ad or link clicks recorded' },
      { symbol: 'Impressions', meaning: 'Total times the ad or content was displayed' },
    ],
    summary:
      'CTR tells us what percentage of people who saw an advertisement actually clicked on it. A higher CTR generally means your ad creative and targeting are relevant to viewers.',
    example: {
      inputs: ['Impressions = 10,000', 'Clicks = 500'],
      steps: [
        'CTR = (500 ÷ 10,000) × 100',
        'CTR = 0.05 × 100 = 5%',
      ],
      result: '5.00% CTR',
      meaning:
        'Out of every 100 ad impressions, approximately 5 resulted in clicks.',
    },
    dataSource: 'Reported campaign performance or experiment observation records.',
    edgeCases: [
      'If Impressions equal 0, CTR displays N/A instead of an error.',
      'Observation forms prevent entering more clicks than impressions.',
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
    units: 'Currency (₹ / $)',
    formulaPlain:
      'Cost Per Click (CPC) = Actual Spend ÷ Clicks\nCost Per 1,000 Impressions (CPM) = (Actual Spend ÷ Impressions) × 1,000',
    variables: [
      { symbol: 'Actual Spend', meaning: 'Total marketing spend in the period' },
      { symbol: 'Clicks', meaning: 'Total clicks generated' },
      { symbol: 'Impressions', meaning: 'Total impressions served' },
    ],
    summary:
      'CPC tells you the average price paid for each click, while CPM tells you how much it costs to show your ad 1,000 times. Both help you compare traffic cost across ad platforms.',
    example: {
      inputs: [
        'Actual Spend = ₹6,000',
        'Clicks = 500',
        'Impressions = 40,000',
      ],
      steps: [
        'CPC = ₹6,000 ÷ 500 = ₹12.00',
        'CPM = (₹6,000 ÷ 40,000) × 1,000 = 0.15 × 1,000 = ₹150.00',
      ],
      result: 'CPC = ₹12.00 per click, CPM = ₹150.00 per 1,000 impressions',
      meaning:
        'You paid ₹12 on average for each click and ₹150 for every 1,000 times the ad was shown.',
    },
    dataSource: 'Reported campaign performance records.',
    edgeCases: [
      'If Clicks equal 0, CPC displays N/A.',
      'If Impressions equal 0, CPM displays N/A.',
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
    formulaPlain: 'Conversion Rate (%) = (Conversions ÷ Clicks) × 100',
    variables: [
      { symbol: 'Conversions', meaning: 'Total reported conversions in the campaign' },
      { symbol: 'Clicks', meaning: 'Total reported clicks in the campaign' },
    ],
    summary:
      'Campaign Conversion Rate shows what percentage of ad clicks resulted in a completed conversion (such as a purchase or sign-up). Note that Experiment Lab uses Visitors instead of Clicks as its denominator.',
    example: {
      inputs: ['Conversions = 25', 'Clicks = 500'],
      steps: [
        'Conversion Rate = (25 ÷ 500) × 100',
        'Conversion Rate = 0.05 × 100 = 5%',
      ],
      result: '5.00%',
      meaning:
        'Out of every 100 people who clicked the campaign ad, 5 completed a conversion.',
    },
    dataSource: 'Reported campaign performance records.',
    edgeCases: [
      'If Clicks equal 0, Conversion Rate displays N/A.',
      'Experiment Lab measures Conversion Rate out of Visitors rather than Clicks.',
    ],
    crossReferences: ['Experiment Primary Rates', 'Analytics BI'],
    sourceFile: 'backend/src/services/campaign-metrics.ts',
  },
  {
    id: 'declining-performance-flag',
    name: 'Declining Performance Detection',
    category: 'campaigns',
    moduleLabel: 'Campaign Intelligence',
    nature: 'calculated',
    units: 'Status Flag (Yes / No)',
    formulaPlain:
      'Declining Performance = At least 4 daily records AND Second-Half ROAS < (First-Half ROAS × 0.85)',
    variables: [
      { symbol: 'First-Half ROAS', meaning: 'Overall ROAS from the earlier half of the campaign records' },
      { symbol: 'Second-Half ROAS', meaning: 'Overall ROAS from the more recent half of the campaign records' },
    ],
    summary:
      'This automated check flags a campaign as declining if it has at least 4 daily records and its return on ad spend (ROAS) in the second half drops by more than 15% compared to the first half.',
    example: {
      inputs: [
        'Total Performance Records = 6 (at least 4 required)',
        'First-Half ROAS (first 3 records) = 3.00x',
        'Second-Half ROAS (last 3 records) = 2.40x',
      ],
      steps: [
        '85% Threshold = 3.00x × 0.85 = 2.55x',
        'Compare Second-Half ROAS (2.40x) against 2.55x → 2.40x is lower than 2.55x',
      ],
      result: 'Flagged as Declining Performance (20% ROAS drop)',
      meaning:
        'The campaign’s efficiency dropped by more than 15% in its second half, so MarketPulse AI highlights it for review.',
    },
    dataSource: 'Time-ordered daily campaign performance records.',
    edgeCases: [
      'If fewer than 4 records exist or either half has zero spend, the campaign is not flagged as declining.',
    ],
    crossReferences: ['AI Analyst'],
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
    units: 'Ratio (x)',
    formulaPlain: 'ROAS = Total Revenue ÷ Total Ad Spend',
    variables: [
      { symbol: 'Total Revenue', meaning: 'Gross sales revenue attributed to advertising' },
      { symbol: 'Total Ad Spend', meaning: 'Total ad spend (or allocated budget in the Simulator)' },
    ],
    summary:
      'ROAS tells us how much gross revenue a business generates for every rupee spent on advertising. Remember that ROAS measures revenue before subtracting product cost (COGS), unlike Marketing Contribution or ROI.',
    example: {
      inputs: ['Total Revenue = ₹50,000', 'Total Ad Spend = ₹10,000'],
      steps: ['ROAS = ₹50,000 ÷ ₹10,000 = 5'],
      result: '5x (5.00x)',
      meaning:
        'For every ₹1 spent on advertising, the business generated ₹5 in gross sales revenue.',
    },
    dataSource: 'Campaign performance records, experiment observations, or Simulator inputs.',
    edgeCases: [
      'If Total Ad Spend is zero or less, ROAS displays N/A.',
      'High ROAS does not guarantee profit if product cost is high.',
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
    formulaPlain: 'Marketing ROI (%) = (Marketing Contribution ÷ Total Ad Spend) × 100',
    variables: [
      { symbol: 'Marketing Contribution', meaning: 'Total Revenue − Product Cost (COGS) − Total Ad Spend' },
      { symbol: 'Total Ad Spend', meaning: 'Total marketing spend' },
    ],
    summary:
      'Marketing ROI measures the percentage net return on your ad spend after subtracting both product costs (COGS) and the ad spend itself. Positive ROI means ads generated more gross profit than they cost.',
    example: {
      inputs: [
        'Total Revenue = ₹75,000, COGS = ₹30,000, Total Ad Spend = ₹30,000',
        'Marketing Contribution = ₹75,000 − ₹30,000 − ₹30,000 = ₹15,000',
      ],
      steps: [
        'Marketing ROI (%) = (15,000 ÷ 30,000) × 100',
        'Marketing ROI (%) = 0.50 × 100 = 50%',
      ],
      result: '+50.00%',
      meaning:
        'After covering product costs and ad spend, the marketing investment earned a 50% return (₹0.50 net contribution for every ₹1 spent).',
    },
    dataSource: 'Calculated from reported revenue, linked product unit cost, customer count, and ad spend.',
    edgeCases: [
      'If Total Ad Spend is zero or product unit cost is missing, Marketing ROI displays N/A.',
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
    units: 'Currency (₹ / $)',
    formulaPlain:
      'Cost Per Lead (CPL) = Total Marketing Spend ÷ Total Leads\nCustomer Acquisition Cost (CAC) = Total Marketing Spend ÷ Total Customers',
    variables: [
      { symbol: 'Total Marketing Spend', meaning: 'Total marketing spend in the selected scope' },
      { symbol: 'Total Leads', meaning: 'Total leads generated' },
      { symbol: 'Total Customers', meaning: 'Total paying customers acquired' },
    ],
    summary:
      'CPL tells you how much marketing money it costs to get one lead (inquiry or sign-up), while CAC tells you how much marketing spend it costs to win one paying customer.',
    example: {
      inputs: [
        'Total Marketing Spend = ₹30,000',
        'Total Leads = 120',
        'Total Customers = 15',
      ],
      steps: [
        'CPL = ₹30,000 ÷ 120 = ₹250.00',
        'CAC = ₹30,000 ÷ 15 = ₹2,000.00',
      ],
      result: 'CPL = ₹250.00 per lead, CAC = ₹2,000.00 per customer',
      meaning:
        'On average, it cost ₹250 to generate one lead and ₹2,000 in ad spend to acquire one paying customer.',
    },
    dataSource: 'Campaign performance records, experiment observations, or Simulator inputs.',
    edgeCases: [
      'If Leads equal 0, CPL displays N/A. If Customers equal 0, CAC displays N/A.',
      'Customer Lifetime Value (CLV) is not calculated because individual repeat-purchase histories are not stored.',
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
      'Stage Conversion (%) = (Current Stage Count ÷ Previous Stage Count) × 100\nDrop-Off (%) = ((Previous Stage Count − Current Stage Count) ÷ Previous Stage Count) × 100',
    variables: [
      { symbol: 'Current Stage Count', meaning: 'People reaching the current step (Clicks, Leads, Qualified Leads, or Customers)' },
      { symbol: 'Previous Stage Count', meaning: 'People at the immediately preceding funnel step' },
    ],
    summary:
      'Funnel Conversion and Drop-Off measure how many people move forward from one step to the next (Impressions → Clicks → Leads → Qualified Leads → Customers) and how many leave at each step.',
    example: {
      inputs: ['Previous Stage (Clicks) = 500', 'Current Stage (Leads) = 50'],
      steps: [
        'Stage Conversion (%) = (50 ÷ 500) × 100 = 10.00%',
        'Drop-Off Count = 500 − 50 = 450',
        'Drop-Off (%) = (450 ÷ 500) × 100 = 90.00%',
      ],
      result: '10.00% conversion, 450 drop-offs (90.00%)',
      meaning:
        '10% of people who clicked became leads, while 90% (450 visitors) left before submitting a lead.',
    },
    dataSource: 'Aggregated campaign performance records.',
    edgeCases: [
      'If the previous stage count is 0, both conversion and drop-off percentages display N/A.',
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
    units: 'Status Label',
    formulaPlain:
      'Profitable: Marketing Contribution > 0\nLoss-Making: Marketing Contribution ≤ 0\nInsufficient Cost Data: Missing performance records or missing product unit cost',
    variables: [
      { symbol: 'Marketing Contribution', meaning: 'Revenue − Cost of Goods Sold − Marketing Spend' },
    ],
    summary:
      'This rule sorts every campaign into Profitable, Loss-Making, or Insufficient Cost Data so campaigns without a linked product unit cost are never wrongly assumed to have ₹0 product cost.',
    example: {
      inputs: [
        'Campaign A: Marketing Contribution = +₹8,500 (product cost linked)',
        'Campaign B: No linked product unit cost',
      ],
      steps: [
        'Campaign A: +₹8,500 is greater than ₹0 → Profitable',
        'Campaign B: Product unit cost is missing → Insufficient Cost Data',
      ],
      result: 'Campaign A = Profitable, Campaign B = Insufficient Cost Data',
      meaning:
        'Campaign A earned a net marketing profit, while Campaign B needs a linked product cost before profit can be judged.',
    },
    dataSource: 'Campaign records, linked product unit cost, and campaign performance records.',
    edgeCases: [
      'Break-even campaigns (Marketing Contribution = ₹0.00) are grouped under Loss-Making (non-positive contribution).',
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
    units: 'Currency (₹ / $)',
    formulaPlain:
      'Estimated Spend = Sum of Channel Budgets\nUnallocated Budget = Total Budget − Estimated Spend',
    variables: [
      { symbol: 'Total Budget', meaning: 'Total marketing budget you entered for the plan' },
      { symbol: 'Channel Budgets', meaning: 'Amounts assigned to each selected marketing channel' },
    ],
    summary:
      'This calculation tracks how much of your total planned budget has been assigned across channels and how much remains unallocated as a reserve.',
    example: {
      isIllustrativeProjection: true,
      inputs: [
        'Total Marketing Budget = ₹60,000',
        'Instagram Ads = ₹20,000',
        'Google Search Ads = ₹30,000',
      ],
      steps: [
        'Estimated Spend = ₹20,000 + ₹30,000 = ₹50,000',
        'Unallocated Budget = ₹60,000 − ₹50,000 = ₹10,000',
      ],
      result: 'Estimated Spend = ₹50,000.00, Unallocated = ₹10,000.00',
      meaning:
        'Out of ₹60,000 total budget, ₹50,000 is assigned to channels and ₹10,000 remains unallocated.',
    },
    dataSource: 'User-entered budget assumptions in the Investment Simulator.',
    edgeCases: [
      'Negative budgets or channel allocations exceeding the Total Budget are blocked.',
    ],
    crossReferences: ['Budget Allocation Assistant'],
    sourceFile: 'backend/src/services/simulation-engine.ts',
  },
  {
    id: 'simulator-traffic-clicks',
    name: 'Estimated Clicks & Visits (Paid vs. Organic)',
    category: 'simulator',
    moduleLabel: 'Investment Simulator',
    nature: 'projected',
    units: 'Count (estimate)',
    formulaPlain:
      'Adjusted CPC = Base CPC × Scenario CPC Multiplier\nEstimated Clicks (Paid CPC Channel) = Advertising Budget ÷ Adjusted CPC\nEstimated Visits (Fixed-Traffic Channel like SEO) = Base Visits × Scenario Traffic Multiplier',
    variables: [
      { symbol: 'Advertising Budget', meaning: 'Budget allocated to the paid channel' },
      { symbol: 'Base CPC', meaning: 'Your estimated Cost Per Click under normal conditions' },
      { symbol: 'Scenario CPC Multiplier', meaning: 'Adjusts click cost across scenarios (1.15 Conservative, 1.00 Expected, 0.90 Optimistic)' },
      { symbol: 'Scenario Traffic Multiplier', meaning: 'Adjusts organic visits across scenarios (0.80 Conservative, 1.00 Expected, 1.20 Optimistic)' },
    ],
    summary:
      'Estimates how many clicks or visits each channel may bring. The scenario multiplier lets you test safer or tougher conditions—for example, a 1.25 CPC multiplier models 25% more expensive clicks, reducing the clicks your budget can buy.',
    example: {
      isIllustrativeProjection: true,
      inputs: [
        'Advertising Budget = ₹10,000',
        'Base CPC = ₹20',
        'Scenario CPC Multiplier = 1.25',
      ],
      steps: [
        'Adjusted CPC = ₹20 × 1.25 = ₹25',
        'Estimated Clicks = ₹10,000 ÷ ₹25 = 400 clicks',
      ],
      result: '400 projected clicks',
      meaning:
        'If click prices rise by 25% (from ₹20 to ₹25), a ₹10,000 budget is projected to buy 400 clicks instead of 500.',
    },
    dataSource: 'User-entered channel assumptions and scenario multipliers in the Simulator.',
    edgeCases: [
      'If Advertising Budget is ₹0 or Base CPC is ₹0 on a paid CPC channel, estimated clicks equal 0.',
      'Fractional projections represent expected averages, not literal partial people.',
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
      'Adjusted Lead Rate (%) = Lead Conversion Rate (%) × Scenario Conversion Multiplier (capped 0–100%)\nEstimated Leads = Estimated Clicks × (Adjusted Lead Rate ÷ 100)\nAdjusted Customer Rate (%) = Lead-to-Customer Rate (%) × Scenario Conversion Multiplier (capped 0–100%)\nEstimated Customers = Estimated Leads × (Adjusted Customer Rate ÷ 100)\nProjected Revenue = Estimated Customers × Selling Price\nProjected Gross Profit = Projected Revenue − (Estimated Customers × Unit Product Cost)',
    variables: [
      { symbol: 'Lead Conversion Rate (%)', meaning: 'Expected percentage of clicks that become leads' },
      { symbol: 'Lead-to-Customer Rate (%)', meaning: 'Expected percentage of leads that become paying customers' },
      { symbol: 'Scenario Conversion Multiplier', meaning: '0.75 (Conservative), 1.00 (Expected), or 1.25 (Optimistic)' },
      { symbol: 'Selling Price & Unit Product Cost', meaning: 'Revenue and cost per unit sold' },
    ],
    summary:
      'Projects expected leads, paying customers, sales revenue, and gross profit from your traffic assumptions before you spend real money. Scenario multipliers let you test Conservative, Expected, and Optimistic cases.',
    example: {
      isIllustrativeProjection: true,
      inputs: [
        'Estimated Clicks = 2,500',
        'Lead Conversion Rate = 5%, Lead-to-Customer Rate = 20% (Expected multiplier = 1.00)',
        'Selling Price = ₹2,499, Unit Product Cost = ₹1,450',
      ],
      steps: [
        'Estimated Leads = 2,500 × (5 ÷ 100) = 125 leads',
        'Estimated Customers = 125 × (20 ÷ 100) = 25 customers',
        'Projected Revenue = 25 × ₹2,499 = ₹62,475',
        'Projected Product Cost = 25 × ₹1,450 = ₹36,250',
        'Projected Gross Profit = ₹62,475 − ₹36,250 = ₹26,225',
      ],
      result: '125.0 leads, 25.0 customers, ₹62,475.00 revenue, ₹26,225.00 gross profit',
      meaning:
        'If 5% of clicks become leads and 20% of leads buy, 2,500 clicks are projected to produce 25 customers and ₹26,225 in gross profit before subtracting ad spend.',
    },
    dataSource: 'User-entered product economics and funnel assumptions in the Simulator.',
    edgeCases: [
      'Adjusted conversion rates cannot go below 0% or above 100%.',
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
      'Marginal ROAS = ((Lead Rate ÷ 100) × (Customer Rate ÷ 100) × Selling Price) ÷ Estimated CPC\nMinimum Channel Floor = 10% × Total Allocated Budget',
    variables: [
      { symbol: 'Lead Rate & Customer Rate', meaning: 'Expected conversion percentages at each funnel stage' },
      { symbol: 'Selling Price', meaning: 'Revenue earned from one customer purchase' },
      { symbol: 'Estimated CPC', meaning: 'Cost per click for that paid channel' },
      { symbol: 'Minimum Channel Floor', meaning: '10% safety reserve kept on every selected channel for diversification' },
    ],
    summary:
      'Marginal ROAS estimates how much extra revenue one additional rupee on a channel produces. The Budget Allocation Assistant keeps a 10% safety floor on each channel and shifts the remaining budget to the highest-ROAS paid channel, only when that improves contribution.',
    example: {
      isIllustrativeProjection: true,
      inputs: [
        'Total Allocated Budget = ₹45,000 across 2 channels',
        'Instagram: Lead Rate 5%, Customer Rate 20%, Selling Price ₹2,499, CPC ₹12 → Marginal ROAS = 2.08x',
        'Facebook: Marginal ROAS = 2.02x',
      ],
      steps: [
        'Instagram Marginal ROAS = (0.05 × 0.20 × ₹2,499) ÷ ₹12 = ₹24.99 ÷ ₹12 = 2.08x',
        '10% Diversification Floor per channel = 10% × ₹45,000 = ₹4,500',
        'Remaining Distributable Budget = ₹45,000 − (2 × ₹4,500) = ₹36,000',
        'Suggested Facebook = ₹4,500 (floor); Suggested Instagram = ₹4,500 + ₹36,000 = ₹40,500',
      ],
      result: 'Instagram = ₹40,500.00, Facebook = ₹4,500.00',
      meaning:
        'Shifting budget toward Instagram while keeping a ₹4,500 diversification floor on Facebook increases projected revenue and marketing contribution.',
    },
    dataSource: 'Derived from your entered Simulator channel assumptions.',
    edgeCases: [
      'Fixed-traffic channels (such as SEO) have 0 Marginal ROAS because organic traffic does not scale linearly with ad spend.',
      'Requires at least 2 channels with different ROAS; never recommends a shift that reduces projected contribution.',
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
      'CTR = (Clicks ÷ Impressions) × 100\nConversion Rate = (Conversions ÷ Visitors) × 100\nRevenue Per Visitor = Revenue ÷ Visitors',
    variables: [
      { symbol: 'Impressions, Clicks & Visitors', meaning: 'Total daily observation counts per variant' },
      { symbol: 'Conversions', meaning: 'Total completed goal actions per variant' },
      { symbol: 'Revenue', meaning: 'Total attributed revenue per variant' },
    ],
    summary:
      'Summarizes all daily observations recorded for each A/B test variant (Control vs. Treatment) into conversion rates and revenue/cost unit metrics so you can compare variants fairly.',
    example: {
      inputs: ['Visitors = 1,200', 'Conversions = 42', 'Revenue = ₹42,000'],
      steps: [
        'Conversion Rate = (42 ÷ 1,200) × 100 = 0.035 × 100 = 3.50%',
        'Revenue Per Visitor = ₹42,000 ÷ 1,200 = ₹35.00',
      ],
      result: 'Conversion Rate = 3.50%, Revenue Per Visitor = ₹35.00',
      meaning:
        '3.5% of visitors to this variant converted, generating ₹35 in revenue per visitor on average.',
    },
    dataSource: 'Daily observations logged for each experiment variant.',
    edgeCases: [
      'When any denominator is 0, that metric displays N/A.',
      'Demo experiment observations are completely separate from workspace experiments.',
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
      'Absolute Difference (pp) = Treatment Rate (%) − Control Rate (%)\nRelative Lift (%) = ((Treatment Rate − Control Rate) ÷ Control Rate) × 100',
    variables: [
      { symbol: 'Control Rate', meaning: 'Conversion or click rate of the baseline Control variant' },
      { symbol: 'Treatment Rate', meaning: 'Conversion or click rate of the challenger Treatment variant' },
    ],
    summary:
      'Shows how much better or worse the Treatment variant performed compared to Control in two ways: raw percentage-point difference (Absolute) and percentage improvement over Control (Relative Lift).',
    example: {
      inputs: ['Control CTR = 2.00%', 'Treatment CTR = 2.50%'],
      steps: [
        'Absolute Difference = 2.50% − 2.00% = +0.50 percentage points',
        'Relative Lift (%) = ((2.50 − 2.00) ÷ 2.00) × 100 = (0.50 ÷ 2.00) × 100 = +25.00%',
      ],
      result: '+0.50 pp absolute difference, +25.00% relative lift',
      meaning:
        'Treatment beat Control by 0.50 percentage points, which is a 25% relative improvement over Control’s 2.00% baseline.',
    },
    dataSource: 'Aggregated experiment variant observations.',
    edgeCases: [
      'If Control Rate is 0%, Relative Lift displays N/A to avoid division by zero.',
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
      'Standard Error = √( [p₁ × (1 − p₁) ÷ n₁] + [p₂ × (1 − p₂) ÷ n₂] )\nConfidence Interval = (Observed Difference ± Critical Z-Value × Standard Error) × 100',
    variables: [
      { symbol: 'p₁, p₂', meaning: 'Control and Treatment rates expressed as decimals (for example, 5% = 0.05)' },
      { symbol: 'n₁, n₂', meaning: 'Total trials (impressions, clicks, leads, or visitors) in Control and Treatment' },
      { symbol: 'Critical Z-Value', meaning: '1.645 (90% confidence), 1.960 (95% confidence), or 2.576 (99% confidence)' },
    ],
    summary:
      'A Confidence Interval gives the likely range for the true difference between Treatment and Control, accounting for random chance in your sample.',
    example: {
      inputs: [
        'Control: 5.00% (0.05) across 1,000 visitors',
        'Treatment: 8.00% (0.08) across 1,000 visitors',
        'Confidence Level = 95% (Critical Z-Value = 1.96)',
      ],
      steps: [
        'Standard Error = √((0.05 × 0.95 ÷ 1,000) + (0.08 × 0.92 ÷ 1,000)) = √0.0001211 ≈ 0.01100',
        'Margin of Error = 1.96 × 0.01100 × 100 = ±2.16 pp',
        'Observed Difference = (0.08 − 0.05) × 100 = +3.00 pp',
        'Confidence Interval = [3.00 − 2.16, 3.00 + 2.16]',
      ],
      result: '[+0.84 pp, +5.16 pp] at 95% confidence',
      meaning:
        'We estimate the true improvement of Treatment over Control is between +0.84 and +5.16 percentage points; because the entire range is above 0, it suggests a real positive difference.',
    },
    dataSource: 'Proportion counts from experiment observations.',
    edgeCases: [
      'Requires valid non-zero trial counts and successes not exceeding trials in both variants.',
      'Not shown for ratio metrics (such as CPL, CAC, or ROAS) because individual user-level variance is not stored.',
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
    units: 'Z-score & Probability (0 to 1)',
    formulaPlain:
      'Pooled Rate = (Control Successes + Treatment Successes) ÷ (Control Trials + Treatment Trials)\nPooled Standard Error = √( Pooled Rate × (1 − Pooled Rate) × (1 ÷ n₁ + 1 ÷ n₂) )\nZ-Statistic = (Treatment Rate − Control Rate) ÷ Pooled Standard Error',
    variables: [
      { symbol: 'Control & Treatment Successes', meaning: 'Clicks, leads, customers, or conversions achieved in each variant' },
      { symbol: 'n₁, n₂', meaning: 'Total trials in Control and Treatment' },
      { symbol: 'p-Value', meaning: 'Probability of seeing a difference at least this extreme if both variants were actually identical' },
    ],
    summary:
      'The Two-Proportion Z-Test checks whether the difference between Control and Treatment is likely real or just random luck. A p-value below your threshold (such as 0.05 at 95% confidence) indicates statistical significance.',
    example: {
      inputs: [
        'Control: 50 conversions ÷ 1,000 visitors (5.00%)',
        'Treatment: 80 conversions ÷ 1,000 visitors (8.00%)',
        'Confidence Level = 95% (significance threshold = 0.05)',
      ],
      steps: [
        'Pooled Rate = (50 + 80) ÷ (1,000 + 1,000) = 130 ÷ 2,000 = 0.065',
        'Pooled Standard Error = √(0.065 × 0.935 × (1÷1,000 + 1÷1,000)) ≈ 0.01102',
        'Z-Statistic = (0.08 − 0.05) ÷ 0.01102 = 2.7219',
        'Two-tailed p-value from normal distribution = 0.006490',
      ],
      result: 'Z = 2.7219, p-value = 0.006490 (Statistically Significant)',
      meaning:
        'There is only about a 0.65% chance of seeing a difference this large if both variants were actually identical, so the result is statistically significant at 95% confidence.',
    },
    dataSource: 'Proportion counts from experiment observations.',
    edgeCases: [
      'Requires at least 30 trials per variant and at least 5 expected successes and failures; otherwise status shows Insufficient Data.',
      'Statistical significance does not prove causality unless traffic was randomly assigned.',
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
      'Target Rate = Baseline Rate × (1 + Relative MDE)\nAverage Rate = (Baseline Rate + Target Rate) ÷ 2\nRequired Per Variant = Rounded Up [ (Z_alpha × √(2 × Average × (1 − Average)) + Z_power × √(p₁(1−p₁) + p₂(1−p₂)))² ÷ (Target Rate − Baseline Rate)² ]\nTotal Required = Required Per Variant × Number of Variants\nEstimated Days = Rounded Up (Remaining Sample ÷ Daily Traffic)',
    variables: [
      { symbol: 'Baseline Rate (p₁)', meaning: 'Current CTR or conversion rate as a decimal' },
      { symbol: 'Relative MDE', meaning: 'Smallest relative percentage lift you want to detect (for example, +20%)' },
      { symbol: 'Z_alpha & Z_power', meaning: 'Normal critical values for chosen confidence level (90/95/99%) and power (80/85/90%)' },
    ],
    summary:
      'Estimates how many observations each variant needs before you can reliably detect your target improvement (MDE), and estimates how many days the test will take based on daily traffic.',
    example: {
      isIllustrativeProjection: true,
      inputs: [
        'Baseline Rate = 3.00% (0.03), Relative MDE = 20% (Target Rate = 3.60%)',
        'Confidence = 95%, Statistical Power = 80%',
        'Variants = 2, Current Sample = 0, Daily Traffic = 1,000/day',
      ],
      steps: [
        'Average Rate = (0.03 + 0.036) ÷ 2 = 0.033',
        'Required Per Variant = 13,932 observations',
        'Total Required (2 variants) = 13,932 × 2 = 27,864 observations',
        'Estimated Days = 27,864 ÷ 1,000 = 27.86 → rounded up to 28 days',
      ],
      result: '13,932 per variant, 27,864 total, ~28 days',
      meaning:
        'You need about 13,932 visitors per variant (27,864 total), which will take roughly 28 days at 1,000 daily visitors.',
    },
    dataSource: 'User-entered experiment planning assumptions.',
    edgeCases: [
      'Baseline Rate must be strictly between 0% and 100%, MDE must be above 0%, and Target Rate must stay below 100%.',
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
      'Clicks ≤ Impressions\nConversions ≤ Eligible Population (Visitors if > 0, else Clicks if > 0, else Impressions)',
    variables: [
      { symbol: 'Eligible Population', meaning: 'Visitors when entered (> 0), otherwise Clicks, otherwise Impressions' },
    ],
    summary:
      'A real-time data-quality check that prevents impossible numbers (such as more clicks than impressions, or >100% CTR) from being saved into your experiment data.',
    example: {
      inputs: ['Impressions = 1,000', 'Clicks = 1,200'],
      steps: [
        'Check Clicks ≤ Impressions: 1,200 is greater than 1,000',
        'Form shows an inline validation error and disables Save',
      ],
      result: 'Blocked ("Clicks cannot exceed impressions.")',
      meaning:
        'Because you cannot have 1,200 clicks from only 1,000 ad views, the system stops the typo before it corrupts your experiment results.',
    },
    dataSource: 'Real-time form validation and server-side checks on observation entry/editing.',
    edgeCases: [
      'Negative values and fractional counts are also rejected.',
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
    units: 'Qualitative Narrative (Grounded)',
    formulaPlain:
      'Verified Database Metrics + Calculated Ratios → Grounded AI Summary & Recommendations',
    variables: [
      { symbol: 'Verified Database Metrics', meaning: 'Raw impressions, clicks, leads, customers, spend, revenue, and observations stored in your workspace' },
      { symbol: 'Calculated Ratios', meaning: 'ROAS, ROI, CAC, CPL, Contribution, Growth %, and p-values computed deterministically before AI is called' },
      { symbol: 'AI-Interpreted Insights', meaning: 'Plain-English diagnosis, risk explanations, and prioritized next steps written by Google Gemini' },
    ],
    summary:
      'This is a qualitative interpretation workflow rather than a math formula: our system calculates every number first, then Google Gemini reads those verified numbers to explain risks and suggest next steps in plain English.',
    example: {
      isIllustrativeProjection: true,
      inputs: [
        'Verified Workspace Metrics: Spend = ₹45,000, Revenue = ₹92,837.85, Product COGS = ₹53,867.50',
        'Calculated Ratios: ROAS = 2.06x, Marketing Contribution = −₹6,029.65',
      ],
      steps: [
        'Step 1 (Calculated Metrics): MarketPulse AI calculates ROAS = 2.06x and Contribution = −₹6,029.65.',
        'Step 2 (AI Interpretation): Gemini explains why Marketing Contribution is negative despite >2x ROAS (high product cost relative to ad spend).',
      ],
      result: 'AI diagnosis grounded in exact calculated figures (not a mathematical formula)',
      meaning:
        'Gemini never invents or calculates numbers; it only translates your verified metrics into readable business explanations.',
    },
    dataSource: 'Authorized workspace analytics summary combined with Google Gemini interpretation.',
    edgeCases: [
      'MarketPulse AI remains 100% functional if AI is disabled, quota-limited, or unavailable.',
      'User-entered campaign and experiment names are sanitized before sending to Gemini.',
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
    units: 'Currency (₹ / $)',
    formulaPlain: 'Unit Margin = Selling Price − Unit Product Cost',
    variables: [
      { symbol: 'Selling Price', meaning: 'Configured selling price for one unit of the product or service' },
      { symbol: 'Unit Product Cost', meaning: 'Configured cost to produce or source one unit' },
    ],
    summary:
      'Unit Margin tells you how much gross profit you earn on each single item or service sold before subtracting marketing costs. It is the foundation for all profitability calculations.',
    example: {
      inputs: ['Selling Price = ₹2,499', 'Unit Product Cost = ₹1,450'],
      steps: ['Unit Margin = ₹2,499 − ₹1,450 = ₹1,049'],
      result: '₹1,049.00 unit margin per sale',
      meaning:
        'Each unit sold leaves ₹1,049 before ad spend—so acquiring a customer for less than ₹1,049 yields positive marketing contribution.',
    },
    dataSource: 'Product selling price and unit cost fields.',
    edgeCases: [
      'If Unit Product Cost is higher than Selling Price, unit margin is negative and every sale increases net loss.',
    ],
    crossReferences: ['COGS, Gross Profit & Marketing Contribution'],
    sourceFile: 'backend/src/services/product.service.ts',
  },
  {
    id: 'demo-benchmark-data',
    name: 'How Demo Analytics Are Calculated',
    category: 'other',
    moduleLabel: 'Demo Businesses & Demo Experiments',
    nature: 'projected',
    units: 'Simulated Metrics (DEMO DATA)',
    formulaPlain:
      'Demo analytics are generated by applying predefined sample budgets, advertising costs, and conversion assumptions to fictional business profiles.',
    variables: [
      { symbol: 'Fictional Profile Assumptions', meaning: 'Predefined sample budgets, click costs, and conversion rates for 5 illustrative industries' },
    ],
    summary:
      'All 5 Demo Business profiles and Demo Experiments are generated from fictional sample assumptions so visitors can explore MarketPulse AI safely without touching real customer data.',
    example: {
      isIllustrativeProjection: true,
      inputs: [
        'Fictional Profile: Clothing & Saree Store sample budget = ₹60,000',
        'Sample Selling Price = ₹2,499, Unit Cost = ₹1,450',
      ],
      steps: [
        'Step 1: Load predefined fictional sample assumptions for the selected demo industry.',
        'Step 2: Apply the standard MarketPulse AI simulation formulas to generate illustrative DEMO DATA metrics.',
      ],
      result: 'Read-only DEMO DATA dashboard (excluded from real workspaces)',
      meaning:
        'Demo dashboards show realistic illustrative numbers for learning, and are never mixed with your real workspace analytics.',
    },
    dataSource: 'Static fictional demo profiles created purely for product exploration.',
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
      entry.example.meaning,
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
