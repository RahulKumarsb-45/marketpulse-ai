export type WorkspaceType = 'INDIVIDUAL' | 'AGENCY';
export type WorkspaceRole = 'OWNER' | 'ADMIN' | 'MEMBER';
export type ProductType = 'PRODUCT' | 'SERVICE';

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface Workspace {
  id: string;
  name: string;
  type: WorkspaceType;
  description: string | null;
  ownerId: string;
  role: WorkspaceRole;
  createdAt: string;
  updatedAt: string;
  owner?: {
    id: string;
    name: string;
    email: string;
  };
  _count?: {
    businesses: number;
    members: number;
  };
}

export interface Business {
  id: string;
  workspaceId: string;
  name: string;
  industry: string;
  description: string | null;
  country: string;
  currency: string;
  timezone: string;
  createdAt: string;
  updatedAt: string;
  _count?: {
    products: number;
  };
}

export interface Product {
  id: string;
  businessId: string;
  name: string;
  type: ProductType;
  description: string | null;
  sellingPrice: string;
  currency: string;
  basicCost: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    details?: Array<{ path: string; message: string }>;
  };
}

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
  allocatedBudget: string;
  estimatedCpc?: string | null;
  estimatedVisits?: string | null;
  leadConversionRatePct: string;
  leadToCustomerRatePct: string;
}

export interface ScenarioMultiplierInput {
  key: ScenarioKey;
  label: string;
  cpcMultiplier: string;
  trafficMultiplier: string;
  conversionMultiplier: string;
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

export interface SavedSimulation {
  id: string;
  shareToken: string;
  workspaceId: string | null;
  businessName: string | null;
  businessCategory: string;
  businessLocation: string | null;
  productName: string;
  sellingPrice: string;
  productCost: string;
  currency: string;
  totalBudget: string;
  campaignDuration: string;
  targetAudience: string | null;
  resultsJson: SimulationEngineOutput;
  createdAt: string;
}

export interface DemoBusinessSummary {
  id: string;
  slug: string;
  name: string;
  category: string;
  shortDescription: string;
  exampleProduct: string;
  sellingPrice: string;
  variableCost: string;
  currency: string;
  marketingBudget: string;
  disclaimer: string;
}

export interface DemoBusinessDetail extends DemoBusinessSummary {
  dashboardJson: {
    disclaimer: string;
    location: string;
    campaignDuration: string;
    repeatAssumptionNote: string | null;
    summary: AggregateResult;
    channels: ChannelResult[];
    campaigns: Array<{
      name: string;
      channel: string;
      status: string;
      budget: string;
      notes: string;
    }>;
    scenarios: ScenarioResult[];
  };
}

export type CampaignStatus =
  | 'DRAFT'
  | 'SCHEDULED'
  | 'ACTIVE'
  | 'PAUSED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'ARCHIVED';

export interface CampaignMetricsSummary {
  totalBudget: string;
  actualSpend: string;
  remainingBudget: string;
  budgetUtilizationPct: string | null;
  budgetExceeded: boolean;
  impressions: number;
  reach: number;
  clicks: number;
  websiteVisits: number;
  leads: number;
  qualifiedLeads: number;
  customers: number;
  conversions: number;
  revenue: string;
  cogs: string | null;
  grossProfit: string | null;
  marketingContribution: string | null;
  ctrPct: string | null;
  cpc: string | null;
  cpm: string | null;
  cpl: string | null;
  cac: string | null;
  conversionRatePct: string | null;
  roas: string | null;
  marketingRoiPct: string | null;
  profitabilityAvailable: boolean;
}

export interface Campaign {
  id: string;
  workspaceId: string;
  businessId: string;
  productId: string | null;
  name: string;
  description: string | null;
  objective: string;
  channel: string;
  campaignType: string;
  startDate: string;
  endDate: string;
  totalBudget: string;
  dailyBudget: string | null;
  currency: string;
  targetAudience: string | null;
  targetLocation: string | null;
  status: CampaignStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  business?: { id: string; name: string; currency?: string };
  product?: { id: string; name: string; basicCost?: string } | null;
  metrics?: CampaignMetricsSummary;
}

export interface CampaignPerformanceRecord {
  id: string;
  campaignId: string;
  reportDate: string;
  source: 'MANUAL' | 'CSV_IMPORT';
  impressions: number;
  reach: number;
  clicks: number;
  websiteVisits: number;
  leads: number;
  qualifiedLeads: number;
  customers: number;
  conversions: number;
  revenue: string;
  actualSpend: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignActivityItem {
  id: string;
  campaignId: string;
  eventType: string;
  summary: string;
  createdAt: string;
  actor?: { id: string; name: string; email: string } | null;
}

export interface CsvImportPreviewResult {
  fileName: string;
  totalRows: number;
  validRowsCount: number;
  invalidRowsCount: number;
  duplicateRowsCount: number;
  errors: Array<{ rowNumber: number; message: string }>;
  previewRows: Array<{
    rowNumber: number;
    reportDate: string;
    impressions: number;
    clicks: number;
    leads: number;
    customers: number;
    revenue: string;
    actualSpend: string;
  }>;
  importedCount?: number;
}

export type ExperimentStatus =
  | 'DRAFT'
  | 'SCHEDULED'
  | 'RUNNING'
  | 'PAUSED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'ARCHIVED';

export type ExperimentDecisionType =
  | 'ADOPT_TREATMENT'
  | 'KEEP_CONTROL'
  | 'CONTINUE_TESTING'
  | 'INCONCLUSIVE'
  | 'REJECT_BOTH';

export interface Experiment {
  id: string;
  workspaceId: string;
  businessId: string;
  productId: string;
  campaignId: string | null;
  name: string;
  description: string | null;
  objective: string;
  hypothesis: string;
  primaryMetric: string;
  secondaryMetrics: string[] | null;
  startDate: string;
  endDate: string;
  targetAudience: string | null;
  channel: string;
  experimentType: string;
  minimumSampleSize: number | null;
  minimumDetectableEffect: string | null;
  confidenceLevel: number;
  status: ExperimentStatus;
  notes: string | null;
  createdAt: string;
  business?: { id: string; name: string; currency: string };
  product?: { id: string; name: string };
  campaign?: { id: string; name: string } | null;
  _count?: { variants: number; observations: number; decisions: number };
}

export interface ExperimentVariant {
  id: string;
  experimentId: string;
  name: string;
  isControl: boolean;
  description: string | null;
  hypothesis: string | null;
  channel: string;
  creativeDescription: string | null;
  landingPageUrl: string | null;
  budgetAllocation: string;
  targetAudience: string | null;
}

export interface VariantMetricsSummary {
  variantId: string;
  variantName: string;
  isControl: boolean;
  channel: string;
  impressions: number;
  reach: number;
  clicks: number;
  visitors: number;
  leads: number;
  qualifiedLeads: number;
  customers: number;
  conversions: number;
  revenue: string;
  spend: string;
  ctrPct: string | null;
  conversionRatePct: string | null;
  cac: string | null;
  roas: string | null;
  primaryMetricValue: string | null;
}

export interface VariantPairwiseComparison {
  controlVariantId: string;
  controlVariantName: string;
  treatmentVariantId: string;
  treatmentVariantName: string;
  primaryMetric: string;
  isProportionMetric: boolean;
  controlSampleSize: number;
  treatmentSampleSize: number;
  controlRateOrValue: string | null;
  treatmentRateOrValue: string | null;
  absoluteDifference: string | null;
  relativeLiftPct: string | null;
  standardError: string | null;
  confidenceIntervalLower: string | null;
  confidenceIntervalUpper: string | null;
  testStatistic: string | null;
  pValue: string | null;
  confidenceLevel: number;
  significanceLevelPct: number;
  status:
    | 'STATISTICALLY_SIGNIFICANT'
    | 'NOT_SIGNIFICANT'
    | 'INSUFFICIENT_DATA'
    | 'TEST_NOT_APPLICABLE';
  explanation: string;
}

export interface ExperimentObservation {
  id: string;
  variantId: string;
  reportDate: string;
  source: string;
  impressions: number;
  clicks: number;
  visitors: number;
  leads: number;
  customers: number;
  conversions: number;
  revenue: string;
  spend: string;
}

export interface ExperimentDecisionItem {
  id: string;
  decision: ExperimentDecisionType;
  explanation: string;
  supportingEvidence: string | null;
  businessConsiderations: string | null;
  decidedAt: string;
  actor?: { id: string; name: string } | null;
}

export interface SampleSizeCalculationResult {
  baselineRatePct: string;
  minimumDetectableEffectPct: string;
  confidenceLevel: number;
  powerPct: number;
  requiredPerVariant: number;
  totalRequired: number;
  currentSampleSize: number;
  remainingSampleSize: number;
  estimatedDaysRemaining: number | null;
  assumptionsNote: string;
}

export interface DemoExperimentItem {
  id: string;
  slug: string;
  demoBusinessSlug: string;
  name: string;
  objective: string;
  hypothesis: string;
  primaryMetric: string;
  channel: string;
  experimentType: string;
  disclaimer: string;
  dashboardJson: {
    disclaimer: string;
    businessName: string;
    variants: VariantMetricsSummary[];
    comparison: VariantPairwiseComparison;
  };
}

export type SubscriptionPlanCode = 'FREE' | 'PRO' | 'MAX';
export type BillingPeriod = 'MONTHLY' | 'ANNUAL';
export type SubscriptionStatus = 'ACTIVE' | 'CANCELLED' | 'PAST_DUE' | 'EXPIRED';

export interface PlanFeatureItem {
  id: string;
  featureKey: string;
  featureName: string;
  accessLevel: string;
  description: string | null;
  sortOrder: number;
}

export interface SubscriptionPlanItem {
  id: string;
  code: SubscriptionPlanCode;
  name: string;
  description: string;
  monthlyPriceInr: number;
  annualPriceInr: number;
  annualDiscountPct: number;
  gstInclusive: boolean;
  gstRatePct: number;
  maxBusinesses: number | null;
  aiDailyLimit: number;
  monthlyExportLimit: number;
  maxActiveExperiments: number | null;
  recommended: boolean;
  ctaLabel: string;
  features: PlanFeatureItem[];
}

export interface PublicPlansResponse {
  currency: string;
  gstNote: string;
  billingModel: {
    gstInclusive: boolean;
    gstRatePct: number;
    annualDiscountPct: number;
  };
  paymentGateway: {
    configured: boolean;
    provider: string | null;
    recommendedFutureProvider: string;
    message: string;
  };
  plans: SubscriptionPlanItem[];
}

export interface UserSubscriptionSummary {
  subscription: {
    id: string;
    planCode: SubscriptionPlanCode;
    planName: string;
    description: string;
    billingPeriod: BillingPeriod;
    status: SubscriptionStatus;
    currentPeriodStart: string;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
    monthlyPriceInr: number;
    annualPriceInr: number;
    gstInclusive: boolean;
    gstRatePct: number;
  };
  limits: {
    maxBusinesses: number | null;
    aiDailyLimit: number;
    monthlyExportLimit: number;
    maxActiveExperiments: number | null;
  };
  usage: {
    businesses: number;
    aiRequestsToday: number;
    exportsThisMonth: number;
    activeExperiments: number;
  };
  remaining: {
    businesses: number | null;
    aiRequestsToday: number;
    exportsThisMonth: number;
    activeExperiments: number | null;
  };
  paymentGateway: {
    configured: boolean;
    provider: string | null;
    recommendedFutureProvider: string;
    message: string;
  };
}

export type ContactInquiryType =
  | 'GENERAL'
  | 'TECHNICAL_SUPPORT'
  | 'PRICING_SUBSCRIPTION'
  | 'PARTNERSHIP'
  | 'FEATURE_REQUEST'
  | 'BUG_REPORT'
  | 'OTHER';

export interface ContactSubmissionPayload {
  fullName: string;
  email: string;
  subject: string;
  inquiryType: ContactInquiryType;
  message: string;
  website?: string;
}

export interface ContactSubmissionResponse {
  submission: {
    id: string;
    status: string;
    createdAt: string;
    message: string;
  };
}
