import { Prisma } from '@prisma/client';

const Decimal = Prisma.Decimal;

export type ChannelCode =
  | 'INSTAGRAM_ADS'
  | 'FACEBOOK_ADS'
  | 'GOOGLE_SEARCH_ADS'
  | 'GOOGLE_DISPLAY_ADS'
  | 'YOUTUBE_ADS'
  | 'INFLUENCER_MARKETING'
  | 'SEO'
  | 'WHATSAPP_MARKETING';

export type CalculationModel = 'CPC' | 'FIXED_TRAFFIC';

export type ScenarioKey = 'CONSERVATIVE' | 'EXPECTED' | 'OPTIMISTIC';

export interface ChannelAssumptionInput {
  channelCode: ChannelCode;
  channelName: string;
  calculationModel: CalculationModel;
  allocatedBudget: string | number;
  /** Used when calculationModel === 'CPC' */
  estimatedCpc?: string | number | null;
  /** Used when calculationModel === 'FIXED_TRAFFIC' (e.g., SEO) */
  estimatedVisits?: string | number | null;
  /** Percentage 0..100 */
  leadConversionRatePct: string | number;
  /** Percentage 0..100 */
  leadToCustomerRatePct: string | number;
}

export interface ScenarioMultiplierInput {
  key: ScenarioKey;
  label: string;
  cpcMultiplier: string | number;
  trafficMultiplier: string | number;
  conversionMultiplier: string | number;
}

export interface SimulationEngineInput {
  sellingPrice: string | number;
  productCost: string | number;
  totalBudget: string | number;
  channels: ChannelAssumptionInput[];
  scenarios?: ScenarioMultiplierInput[];
}

export interface ChannelResult {
  channelCode: ChannelCode;
  channelName: string;
  calculationModel: CalculationModel;
  allocatedBudget: string;
  effectiveCpc: string | null;
  clicks: string;
  leads: string;
  customers: string;
  revenue: string;
  grossProfit: string;
  marketingContribution: string;
  costPerLead: string | null;
  cac: string | null;
  roas: string | null;
  marketingRoiPct: string | null;
}

export interface AggregateResult {
  totalBudget: string;
  totalAllocatedSpend: string;
  unallocatedBudget: string;
  clicks: string;
  leads: string;
  customers: string;
  revenue: string;
  grossProfit: string;
  marketingContribution: string;
  costPerLead: string | null;
  cac: string | null;
  roas: string | null;
  marketingRoiPct: string | null;
}

export interface ScenarioResult {
  key: ScenarioKey;
  label: string;
  cpcMultiplier: string;
  trafficMultiplier: string;
  conversionMultiplier: string;
  summary: AggregateResult;
  channels: ChannelResult[];
}

export interface OptimizationSuggestion {
  canOptimize: boolean;
  disclaimer: string;
  rationale: string;
  suggestedAllocations: Array<{
    channelCode: ChannelCode;
    channelName: string;
    currentBudget: string;
    suggestedBudget: string;
    delta: string;
    estimatedRoas: string | null;
  }>;
  projectedSummary: AggregateResult | null;
}

export interface SimulationEngineOutput {
  base: AggregateResult;
  channels: ChannelResult[];
  scenarios: ScenarioResult[];
  optimization: OptimizationSuggestion;
}

export const DEFAULT_SCENARIOS: ScenarioMultiplierInput[] = [
  {
    key: 'CONSERVATIVE',
    label: 'Conservative (Hypothetical)',
    cpcMultiplier: '1.15',
    trafficMultiplier: '0.80',
    conversionMultiplier: '0.75',
  },
  {
    key: 'EXPECTED',
    label: 'Expected (Baseline Assumptions)',
    cpcMultiplier: '1.00',
    trafficMultiplier: '1.00',
    conversionMultiplier: '1.00',
  },
  {
    key: 'OPTIMISTIC',
    label: 'Optimistic (Hypothetical)',
    cpcMultiplier: '0.90',
    trafficMultiplier: '1.20',
    conversionMultiplier: '1.25',
  },
];

function toDec(val: string | number | null | undefined, fallback = '0'): Prisma.Decimal {
  if (val === null || val === undefined || val === '') {
    return new Decimal(fallback);
  }
  return new Decimal(String(val).trim());
}

function clampConversionPct(pct: Prisma.Decimal): Prisma.Decimal {
  if (pct.lt(0)) return new Decimal(0);
  if (pct.gt(100)) return new Decimal(100);
  return pct;
}

export function validateSimulationBudget(
  totalBudgetInput: string | number,
  channels: ChannelAssumptionInput[],
): { totalBudget: Prisma.Decimal; totalAllocated: Prisma.Decimal; remaining: Prisma.Decimal } {
  const totalBudget = toDec(totalBudgetInput);
  if (totalBudget.lt(0)) {
    throw new Error('Total marketing budget cannot be negative');
  }

  let totalAllocated = new Decimal(0);
  for (const ch of channels) {
    const alloc = toDec(ch.allocatedBudget);
    if (alloc.lt(0)) {
      throw new Error(`Allocated budget for ${ch.channelName} cannot be negative`);
    }
    totalAllocated = totalAllocated.plus(alloc);
  }

  if (totalAllocated.gt(totalBudget)) {
    throw new Error('Total allocated channel budgets cannot exceed total marketing budget');
  }

  return {
    totalBudget,
    totalAllocated,
    remaining: totalBudget.minus(totalAllocated),
  };
}

function calculateSingleRun(
  sellingPrice: Prisma.Decimal,
  productCost: Prisma.Decimal,
  totalBudget: Prisma.Decimal,
  channels: ChannelAssumptionInput[],
  multipliers: {
    cpcMultiplier: Prisma.Decimal;
    trafficMultiplier: Prisma.Decimal;
    conversionMultiplier: Prisma.Decimal;
  },
): { summary: AggregateResult; channelResults: ChannelResult[] } {
  const hundred = new Decimal(100);

  let totalSpend = new Decimal(0);
  let totalClicks = new Decimal(0);
  let totalLeads = new Decimal(0);
  let totalCustomers = new Decimal(0);
  let totalRevenue = new Decimal(0);
  let totalGrossProfit = new Decimal(0);

  const channelResults: ChannelResult[] = channels.map((ch) => {
    const budget = toDec(ch.allocatedBudget);
    const leadConvPct = clampConversionPct(
      toDec(ch.leadConversionRatePct).mul(multipliers.conversionMultiplier),
    );
    const custConvPct = clampConversionPct(
      toDec(ch.leadToCustomerRatePct).mul(multipliers.conversionMultiplier),
    );

    let clicks = new Decimal(0);
    let effectiveCpc: Prisma.Decimal | null = null;

    if (ch.calculationModel === 'CPC') {
      const baseCpc = toDec(ch.estimatedCpc, '0');
      if (baseCpc.gt(0)) {
        effectiveCpc = baseCpc.mul(multipliers.cpcMultiplier);
        if (budget.gt(0) && effectiveCpc.gt(0)) {
          clicks = budget.div(effectiveCpc);
        }
      }
    } else {
      // FIXED_TRAFFIC (e.g. SEO or fixed-reach organic traffic independent of ad spend)
      const baseVisits = toDec(ch.estimatedVisits, '0');
      if (multipliers.trafficMultiplier.lt(0)) {
        throw new Error('Traffic multiplier cannot be negative');
      }
      if (baseVisits.gt(0) && multipliers.trafficMultiplier.gt(0)) {
        clicks = baseVisits.mul(multipliers.trafficMultiplier);
      }
    }

    const leads = clicks.mul(leadConvPct.div(hundred));
    const customers = leads.mul(custConvPct.div(hundred));
    const revenue = customers.mul(sellingPrice);
    const cogs = customers.mul(productCost);
    const grossProfit = revenue.minus(cogs);
    const contribution = grossProfit.minus(budget);

    const cpl = leads.gt(0) && budget.gt(0) ? budget.div(leads) : null;
    const cac = customers.gt(0) && budget.gt(0) ? budget.div(customers) : null;
    const roas = budget.gt(0) ? revenue.div(budget) : null;
    const roiPct = budget.gt(0) ? contribution.div(budget).mul(hundred) : null;

    totalSpend = totalSpend.plus(budget);
    totalClicks = totalClicks.plus(clicks);
    totalLeads = totalLeads.plus(leads);
    totalCustomers = totalCustomers.plus(customers);
    totalRevenue = totalRevenue.plus(revenue);
    totalGrossProfit = totalGrossProfit.plus(grossProfit);

    return {
      channelCode: ch.channelCode,
      channelName: ch.channelName,
      calculationModel: ch.calculationModel,
      allocatedBudget: budget.toFixed(2),
      effectiveCpc: effectiveCpc ? effectiveCpc.toFixed(2) : null,
      clicks: clicks.toFixed(2),
      leads: leads.toFixed(2),
      customers: customers.toFixed(2),
      revenue: revenue.toFixed(2),
      grossProfit: grossProfit.toFixed(2),
      marketingContribution: contribution.toFixed(2),
      costPerLead: cpl ? cpl.toFixed(2) : null,
      cac: cac ? cac.toFixed(2) : null,
      roas: roas ? roas.toFixed(4) : null,
      marketingRoiPct: roiPct ? roiPct.toFixed(2) : null,
    };
  });

  const totalContribution = totalGrossProfit.minus(totalSpend);
  const unallocated = totalBudget.minus(totalSpend);

  const summary: AggregateResult = {
    totalBudget: totalBudget.toFixed(2),
    totalAllocatedSpend: totalSpend.toFixed(2),
    unallocatedBudget: unallocated.toFixed(2),
    clicks: totalClicks.toFixed(2),
    leads: totalLeads.toFixed(2),
    customers: totalCustomers.toFixed(2),
    revenue: totalRevenue.toFixed(2),
    grossProfit: totalGrossProfit.toFixed(2),
    marketingContribution: totalContribution.toFixed(2),
    costPerLead:
      totalLeads.gt(0) && totalSpend.gt(0) ? totalSpend.div(totalLeads).toFixed(2) : null,
    cac:
      totalCustomers.gt(0) && totalSpend.gt(0)
        ? totalSpend.div(totalCustomers).toFixed(2)
        : null,
    roas: totalSpend.gt(0) ? totalRevenue.div(totalSpend).toFixed(4) : null,
    marketingRoiPct:
      totalSpend.gt(0) ? totalContribution.div(totalSpend).mul(hundred).toFixed(2) : null,
  };

  return { summary, channelResults };
}

function buildOptimizationSuggestion(
  sellingPrice: Prisma.Decimal,
  productCost: Prisma.Decimal,
  totalBudget: Prisma.Decimal,
  channels: ChannelAssumptionInput[],
  baseSummary: AggregateResult,
  baseChannels: ChannelResult[],
): OptimizationSuggestion {
  const disclaimer =
    'Mathematical recommendation based solely on your entered assumptions. Not a guarantee of actual marketing performance.';

  if (channels.length < 2) {
    return {
      canOptimize: false,
      disclaimer,
      rationale: 'Select at least two channels with positive budget to compare efficiency.',
      suggestedAllocations: [],
      projectedSummary: null,
    };
  }

  const totalAllocated = channels.reduce(
    (sum, c) => sum.plus(toDec(c.allocatedBudget)),
    new Decimal(0),
  );

  if (totalAllocated.lte(0)) {
    return {
      canOptimize: false,
      disclaimer,
      rationale: 'Allocate a positive budget across channels to generate optimization suggestions.',
      suggestedAllocations: [],
      projectedSummary: null,
    };
  }

  const hundred = new Decimal(100);
  // Compute marginal ROAS per additional unit of spend:
  // - CPC channels scale linearly: marginalRoas = leadConv * custConv * sellingPrice / cpc
  // - FIXED_TRAFFIC channels have fixed visits independent of ad spend: marginalRoas = 0
  const entries = channels.map((ch, idx) => {
    const res = baseChannels[idx];
    const currentBudget = new Decimal(res.allocatedBudget);
    const isCpc = ch.calculationModel === 'CPC';
    let marginalRoas = new Decimal(0);
    if (isCpc) {
      const cpc = toDec(ch.estimatedCpc, '0');
      const leadConv = clampConversionPct(toDec(ch.leadConversionRatePct)).div(hundred);
      const custConv = clampConversionPct(toDec(ch.leadToCustomerRatePct)).div(hundred);
      if (cpc.gt(0)) {
        marginalRoas = leadConv.mul(custConv).mul(sellingPrice).div(cpc);
      }
    }
    return {
      idx,
      ch,
      res,
      isCpc,
      currentBudget,
      marginalRoas,
    };
  });

  const activePositiveCpc = entries.filter((e) => e.isCpc && e.marginalRoas.gt(0));
  if (activePositiveCpc.length === 0) {
    return {
      canOptimize: false,
      disclaimer,
      rationale:
        'No CPC channel currently projects positive revenue from the entered assumptions.',
      suggestedAllocations: [],
      projectedSummary: null,
    };
  }

  const sortedByMarginal = [...activePositiveCpc].sort((a, b) =>
    b.marginalRoas.cmp(a.marginalRoas),
  );
  const topChannel = sortedByMarginal[0];

  // Check if all channels with positive budget or positive marginal ROAS have identical marginal ROAS
  const activeChannels = entries.filter(
    (e) => e.currentBudget.gt(0) || e.marginalRoas.gt(0),
  );
  const allEqualMarginal = activeChannels.every((e) =>
    e.marginalRoas.minus(topChannel.marginalRoas).abs().lte(new Decimal('0.000001')),
  );
  if (allEqualMarginal) {
    return {
      canOptimize: false,
      disclaimer,
      rationale: `All active channels have equal estimated ROAS (${topChannel.marginalRoas.toFixed(2)}x), so reallocating budget does not change projected revenue or marketing contribution.`,
      suggestedAllocations: [],
      projectedSummary: null,
    };
  }

  // Constrained linear optimization: preserve a 10% diversification floor per active channel
  // and allocate remaining distributable budget to the highest marginal-ROAS channel.
  const floorPerChannel = totalAllocated.mul(new Decimal('0.10'));
  const distributable = totalAllocated.minus(floorPerChannel.mul(entries.length));

  const rawSuggested = entries.map((entry) => {
    if (distributable.lte(0)) {
      return totalAllocated.div(entries.length);
    }
    if (entry.idx === topChannel.idx) {
      return floorPerChannel.plus(distributable);
    }
    return floorPerChannel;
  });

  // Round to 2 decimals and adjust top channel so sum matches totalAllocated exactly
  const roundedBudgets = rawSuggested.map((b) => b.toDecimalPlaces(2));
  const roundedSum = roundedBudgets.reduce((s, b) => s.plus(b), new Decimal(0));
  const diff = totalAllocated.minus(roundedSum);
  if (!diff.eq(0)) {
    roundedBudgets[topChannel.idx] = roundedBudgets[topChannel.idx].plus(diff);
  }

  const optimizedChannelsInput: ChannelAssumptionInput[] = channels.map((ch, idx) => ({
    ...ch,
    allocatedBudget: roundedBudgets[idx].toFixed(2),
  }));

  const projected = calculateSingleRun(
    sellingPrice,
    productCost,
    totalBudget,
    optimizedChannelsInput,
    {
      cpcMultiplier: new Decimal(1),
      trafficMultiplier: new Decimal(1),
      conversionMultiplier: new Decimal(1),
    },
  );

  const currentContribution = new Decimal(baseSummary.marketingContribution);
  const projectedContribution = new Decimal(projected.summary.marketingContribution);
  const contributionGain = projectedContribution.minus(currentContribution);
  const currentRevenue = new Decimal(baseSummary.revenue);
  const projectedRevenue = new Decimal(projected.summary.revenue);

  // Guardrail: never recommend an allocation that worsens or fails to improve marketing contribution
  if (contributionGain.lte(0) || projectedRevenue.lt(currentRevenue)) {
    return {
      canOptimize: false,
      disclaimer,
      rationale: projectedContribution.lt(0)
        ? 'Your current allocation already minimizes projected loss under the 10% diversification floor. Note: current assumptions project a net loss (negative marketing contribution) across all channels.'
        : 'Your current allocation already maximizes projected marketing contribution under the 10% diversification floor.',
      suggestedAllocations: [],
      projectedSummary: null,
    };
  }

  const suggestedAllocations = entries.map((entry) => {
    const suggested = roundedBudgets[entry.idx];
    const delta = suggested.minus(entry.currentBudget);
    return {
      channelCode: entry.res.channelCode,
      channelName: entry.res.channelName,
      currentBudget: entry.currentBudget.toFixed(2),
      suggestedBudget: suggested.toFixed(2),
      delta: delta.toFixed(2),
      estimatedRoas: entry.isCpc ? entry.marginalRoas.toFixed(4) : entry.res.roas,
    };
  });

  const lossNote = projectedContribution.lt(0)
    ? ' Note: all channels currently project negative marketing contribution (a net loss) under your assumptions, so this shift reduces the projected loss rather than generating a profit.'
    : '';

  return {
    canOptimize: true,
    disclaimer,
    rationale: `Shifting budget toward higher-ROAS channels (led by ${topChannel.ch.channelName} at ${topChannel.marginalRoas.toFixed(2)}x estimated ROAS) while preserving a 10% diversification floor improves projected marketing contribution by ${contributionGain.toFixed(2)}.${lossNote}`,
    suggestedAllocations,
    projectedSummary: projected.summary,
  };
}

export function runMarketingSimulation(
  input: SimulationEngineInput,
): SimulationEngineOutput {
  const sellingPrice = toDec(input.sellingPrice);
  const productCost = toDec(input.productCost);

  if (sellingPrice.lt(0) || productCost.lt(0)) {
    throw new Error('Selling price and product cost cannot be negative');
  }

  const { totalBudget } = validateSimulationBudget(input.totalBudget, input.channels);

  const baseRun = calculateSingleRun(
    sellingPrice,
    productCost,
    totalBudget,
    input.channels,
    {
      cpcMultiplier: new Decimal(1),
      trafficMultiplier: new Decimal(1),
      conversionMultiplier: new Decimal(1),
    },
  );

  const scenarioConfigs =
    input.scenarios && input.scenarios.length > 0
      ? input.scenarios
      : DEFAULT_SCENARIOS;

  const scenarios: ScenarioResult[] = scenarioConfigs.map((sc) => {
    const cpcMult = toDec(sc.cpcMultiplier, '1');
    const trafficMult = toDec(sc.trafficMultiplier, '1');
    const convMult = toDec(sc.conversionMultiplier, '1');

    const run = calculateSingleRun(
      sellingPrice,
      productCost,
      totalBudget,
      input.channels,
      {
        cpcMultiplier: cpcMult,
        trafficMultiplier: trafficMult,
        conversionMultiplier: convMult,
      },
    );

    return {
      key: sc.key,
      label: sc.label,
      cpcMultiplier: cpcMult.toFixed(2),
      trafficMultiplier: trafficMult.toFixed(2),
      conversionMultiplier: convMult.toFixed(2),
      summary: run.summary,
      channels: run.channelResults,
    };
  });

  const optimization = buildOptimizationSuggestion(
    sellingPrice,
    productCost,
    totalBudget,
    input.channels,
    baseRun.summary,
    baseRun.channelResults,
  );

  return {
    base: baseRun.summary,
    channels: baseRun.channelResults,
    scenarios,
    optimization,
  };
}
