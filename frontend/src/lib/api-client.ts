import type {
  ApiErrorPayload,
  Business,
  Campaign,
  CampaignActivityItem,
  CampaignMetricsSummary,
  CampaignPerformanceRecord,
  CampaignStatus,
  ChannelAssumptionInput,
  ContactSubmissionPayload,
  ContactSubmissionResponse,
  CsvImportPreviewResult,
  DemoBusinessDetail,
  DemoBusinessSummary,
  DemoExperimentItem,
  Experiment,
  ExperimentDecisionItem,
  ExperimentDecisionType,
  ExperimentObservation,
  ExperimentStatus,
  ExperimentVariant,
  Product,
  ProductType,
  PublicPlansResponse,
  SampleSizeCalculationResult,
  SavedSimulation,
  ScenarioMultiplierInput,
  SimulationEngineOutput,
  User,
  UserSubscriptionSummary,
  VariantMetricsSummary,
  VariantPairwiseComparison,
  Workspace,
  WorkspaceType,
} from '@/types/api';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: Array<{ path: string; message: string }>;

  constructor(
    message: string,
    status: number,
    code: string,
    details?: Array<{ path: string; message: string }>,
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(path, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    let payload: ApiErrorPayload | null = null;
    try {
      payload = (await res.json()) as ApiErrorPayload;
    } catch {
      // ignore non-json error body
    }
    throw new ApiClientError(
      payload?.error?.message || `Request failed with status ${res.status}`,
      res.status,
      payload?.error?.code || 'REQUEST_FAILED',
      payload?.error?.details,
    );
  }

  return (await res.json()) as T;
}

export const api = {
  auth: {
    register: (data: { name: string; email: string; password: string }) =>
      request<{ user: User }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    login: (data: { email: string; password: string }) =>
      request<{ user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    logout: () =>
      request<{ message: string }>('/api/auth/logout', {
        method: 'POST',
      }),
    me: () => request<{ user: User }>('/api/auth/me'),
    updateMe: (data: {
      name?: string;
      currentPassword?: string;
      newPassword?: string;
    }) =>
      request<{ user: User }>('/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
  },

  workspaces: {
    list: () => request<{ workspaces: Workspace[] }>('/api/workspaces'),
    get: (id: string) => request<{ workspace: Workspace }>(`/api/workspaces/${id}`),
    create: (data: { name: string; type: WorkspaceType; description?: string | null }) =>
      request<{ workspace: Workspace }>('/api/workspaces', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (
      id: string,
      data: { name?: string; type?: WorkspaceType; description?: string | null },
    ) =>
      request<{ workspace: Workspace }>(`/api/workspaces/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    activity: (id: string) =>
      request<{
        activities: Array<{
          id: string;
          title: string;
          description: string;
          entityType: string;
          href: string;
          createdAt: string;
        }>;
      }>(`/api/workspaces/${id}/activity`),
  },

  businesses: {
    list: (workspaceId: string) =>
      request<{ businesses: Business[] }>(`/api/workspaces/${workspaceId}/businesses`),
    get: (id: string) => request<{ business: Business }>(`/api/businesses/${id}`),
    create: (
      workspaceId: string,
      data: {
        name: string;
        industry: string;
        description?: string | null;
        country: string;
        currency: string;
        timezone: string;
      },
    ) =>
      request<{ business: Business }>(`/api/workspaces/${workspaceId}/businesses`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (
      id: string,
      data: Partial<{
        name: string;
        industry: string;
        description: string | null;
        country: string;
        currency: string;
        timezone: string;
      }>,
    ) =>
      request<{ business: Business }>(`/api/businesses/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    delete: (id: string) =>
      request<{ message: string }>(`/api/businesses/${id}`, {
        method: 'DELETE',
      }),
  },

  products: {
    list: (businessId: string) =>
      request<{ products: Product[] }>(`/api/businesses/${businessId}/products`),
    get: (id: string) => request<{ product: Product }>(`/api/products/${id}`),
    create: (
      businessId: string,
      data: {
        name: string;
        type: ProductType;
        description?: string | null;
        sellingPrice: string;
        currency: string;
        basicCost: string;
      },
    ) =>
      request<{ product: Product }>(`/api/businesses/${businessId}/products`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (
      id: string,
      data: Partial<{
        name: string;
        type: ProductType;
        description: string | null;
        sellingPrice: string;
        currency: string;
        basicCost: string;
      }>,
    ) =>
      request<{ product: Product }>(`/api/products/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    delete: (id: string) =>
      request<{ message: string }>(`/api/products/${id}`, {
        method: 'DELETE',
      }),
  },

  simulations: {
    preview: (data: {
      businessName?: string | null;
      businessCategory: string;
      businessLocation?: string | null;
      productName: string;
      sellingPrice: string;
      productCost: string;
      currency: string;
      totalBudget: string;
      campaignDuration: string;
      targetAudience?: string | null;
      channels: ChannelAssumptionInput[];
      scenarios?: ScenarioMultiplierInput[];
    }) =>
      request<{ results: SimulationEngineOutput }>('/api/simulations/preview', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    create: (data: {
      workspaceId?: string | null;
      businessName?: string | null;
      businessCategory: string;
      businessLocation?: string | null;
      productName: string;
      sellingPrice: string;
      productCost: string;
      currency: string;
      totalBudget: string;
      campaignDuration: string;
      targetAudience?: string | null;
      channels: ChannelAssumptionInput[];
      scenarios?: ScenarioMultiplierInput[];
    }) =>
      request<{ simulation: SavedSimulation }>('/api/simulations', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    getByShareToken: (shareToken: string) =>
      request<{ simulation: SavedSimulation }>(`/api/simulations/share/${shareToken}`),
  },

  demoBusinesses: {
    list: () => request<{ profiles: DemoBusinessSummary[] }>('/api/demo-businesses'),
    get: (slug: string) =>
      request<{ profile: DemoBusinessDetail }>(`/api/demo-businesses/${slug}`),
  },

  campaigns: {
    list: (
      workspaceId: string,
      params?: {
        search?: string;
        status?: string;
        businessId?: string;
        channel?: string;
        startDate?: string;
        endDate?: string;
        sortBy?: string;
        sortOrder?: string;
        page?: number;
        pageSize?: number;
      },
    ) => {
      const qs = new URLSearchParams({ workspaceId });
      if (params?.search) qs.set('search', params.search);
      if (params?.status) qs.set('status', params.status);
      if (params?.businessId) qs.set('businessId', params.businessId);
      if (params?.channel) qs.set('channel', params.channel);
      if (params?.startDate) qs.set('startDate', params.startDate);
      if (params?.endDate) qs.set('endDate', params.endDate);
      if (params?.sortBy) qs.set('sortBy', params.sortBy);
      if (params?.sortOrder) qs.set('sortOrder', params.sortOrder);
      if (params?.page) qs.set('page', String(params.page));
      if (params?.pageSize) qs.set('pageSize', String(params.pageSize));
      return request<{
        campaigns: Campaign[];
        pagination: { page: number; pageSize: number; total: number; totalPages: number };
      }>(`/api/campaigns?${qs.toString()}`);
    },
    get: (campaignId: string) =>
      request<{
        campaign: Campaign;
        metrics: CampaignMetricsSummary;
        allowedNextStatuses: CampaignStatus[];
        performance: CampaignPerformanceRecord[];
        missingDates: string[];
        activities: CampaignActivityItem[];
      }>(`/api/campaigns/${campaignId}`),
    create: (data: {
      workspaceId: string;
      businessId: string;
      productId?: string | null;
      name: string;
      description?: string | null;
      objective: string;
      channel: string;
      campaignType: string;
      startDate: string;
      endDate: string;
      totalBudget: string;
      dailyBudget?: string | null;
      targetAudience?: string | null;
      targetLocation?: string | null;
      status: 'DRAFT' | 'SCHEDULED' | 'ACTIVE';
      notes?: string | null;
    }) =>
      request<{ campaign: Campaign }>('/api/campaigns', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (
      campaignId: string,
      data: Partial<{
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
        targetAudience: string | null;
        targetLocation: string | null;
        notes: string | null;
      }>,
    ) =>
      request<{ campaign: Campaign }>(`/api/campaigns/${campaignId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    transitionStatus: (campaignId: string, status: CampaignStatus) =>
      request<{ campaign: Campaign }>(`/api/campaigns/${campaignId}/status`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      }),
    archive: (campaignId: string) =>
      request<{ campaign: Campaign }>(`/api/campaigns/${campaignId}/archive`, {
        method: 'POST',
      }),
    delete: (campaignId: string) =>
      request<{ message: string }>(`/api/campaigns/${campaignId}`, {
        method: 'DELETE',
      }),
    listPerformance: (
      campaignId: string,
      params?: { startDate?: string; endDate?: string },
    ) => {
      const qs = new URLSearchParams();
      if (params?.startDate) qs.set('startDate', params.startDate);
      if (params?.endDate) qs.set('endDate', params.endDate);
      const q = qs.toString();
      return request<{
        records: CampaignPerformanceRecord[];
        metrics: CampaignMetricsSummary;
      }>(`/api/campaigns/${campaignId}/performance${q ? `?${q}` : ''}`);
    },
    addPerformance: (
      campaignId: string,
      data: {
        reportDate: string;
        source?: 'MANUAL' | 'CSV_IMPORT';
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
        notes?: string | null;
      },
    ) =>
      request<{ record: CampaignPerformanceRecord }>(
        `/api/campaigns/${campaignId}/performance`,
        {
          method: 'POST',
          body: JSON.stringify(data),
        },
      ),
    updatePerformance: (
      campaignId: string,
      recordId: string,
      data: Partial<{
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
      }>,
    ) =>
      request<{ record: CampaignPerformanceRecord }>(
        `/api/campaigns/${campaignId}/performance/${recordId}`,
        {
          method: 'PATCH',
          body: JSON.stringify(data),
        },
      ),
    importCsv: (
      campaignId: string,
      data: { fileName: string; csvText: string; confirm: boolean },
    ) =>
      request<{ importResult: CsvImportPreviewResult }>(
        `/api/campaigns/${campaignId}/performance/import`,
        {
          method: 'POST',
          body: JSON.stringify(data),
        },
      ),
    compare: (params: {
      workspaceId: string;
      campaignIds: string[];
      startDate?: string;
      endDate?: string;
    }) => {
      const qs = new URLSearchParams({
        workspaceId: params.workspaceId,
        campaignIds: params.campaignIds.join(','),
      });
      if (params.startDate) qs.set('startDate', params.startDate);
      if (params.endDate) qs.set('endDate', params.endDate);
      return request<{
        campaigns: Array<Campaign & { metrics: CampaignMetricsSummary; recordCount: number }>;
        periodCompatibilityWarning: string | null;
      }>(`/api/campaigns/compare?${qs.toString()}`);
    },
  },

  experiments: {
    list: (workspaceId: string) =>
      request<{ experiments: Experiment[] }>(
        `/api/experiments?workspaceId=${workspaceId}`,
      ),
    get: (experimentId: string) =>
      request<{
        experiment: Experiment;
        allowedNextStatuses: ExperimentStatus[];
        variants: ExperimentVariant[];
        variantSummaries: VariantMetricsSummary[];
        comparisons: VariantPairwiseComparison[];
        isObservationalComparison: boolean;
        observationalWarning: string | null;
        observations: ExperimentObservation[];
        decisions: ExperimentDecisionItem[];
        activities: Array<{ id: string; eventType: string; summary: string; createdAt: string; actor?: { name: string } | null }>;
        amendments: Array<{ id: string; fieldChanged: string; previousValue: string; newValue: string; reason: string; createdAt: string }>;
      }>(`/api/experiments/${experimentId}`),
    create: (data: Record<string, unknown>) =>
      request<{ experiment: Experiment }>('/api/experiments', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    update: (experimentId: string, data: Record<string, unknown>) =>
      request<{ experiment: Experiment }>(`/api/experiments/${experimentId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    duplicate: (experimentId: string) =>
      request<{ experiment: Experiment }>(`/api/experiments/${experimentId}/duplicate`, {
        method: 'POST',
      }),
    transitionStatus: (experimentId: string, status: ExperimentStatus) =>
      request<{ experiment: Experiment }>(`/api/experiments/${experimentId}/status`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      }),
    addVariant: (experimentId: string, data: Record<string, unknown>) =>
      request<{ variant: ExperimentVariant }>(
        `/api/experiments/${experimentId}/variants`,
        { method: 'POST', body: JSON.stringify(data) },
      ),
    updateVariant: (
      experimentId: string,
      variantId: string,
      data: Record<string, unknown>,
    ) =>
      request<{ variant: ExperimentVariant }>(
        `/api/experiments/${experimentId}/variants/${variantId}`,
        { method: 'PATCH', body: JSON.stringify(data) },
      ),
    removeVariant: (experimentId: string, variantId: string) =>
      request<{ message: string }>(
        `/api/experiments/${experimentId}/variants/${variantId}`,
        { method: 'DELETE' },
      ),
    addObservation: (experimentId: string, data: Record<string, unknown>) =>
      request<{ observation: ExperimentObservation }>(
        `/api/experiments/${experimentId}/observations`,
        { method: 'POST', body: JSON.stringify(data) },
      ),
    updateObservation: (
      experimentId: string,
      observationId: string,
      data: Record<string, unknown>,
    ) =>
      request<{ observation: ExperimentObservation }>(
        `/api/experiments/${experimentId}/observations/${observationId}`,
        { method: 'PATCH', body: JSON.stringify(data) },
      ),
    deleteObservation: (experimentId: string, observationId: string) =>
      request<{ message: string }>(
        `/api/experiments/${experimentId}/observations/${observationId}`,
        { method: 'DELETE' },
      ),
    sampleSize: (experimentId: string, params: Record<string, string>) => {
      const qs = new URLSearchParams(params);
      return request<{ sampleSize: SampleSizeCalculationResult }>(
        `/api/experiments/${experimentId}/sample-size?${qs.toString()}`,
      );
    },
    recordDecision: (
      experimentId: string,
      data: {
        decision: ExperimentDecisionType;
        explanation: string;
        supportingEvidence?: string | null;
        businessConsiderations?: string | null;
      },
    ) =>
      request<{ decision: ExperimentDecisionItem }>(
        `/api/experiments/${experimentId}/decision`,
        { method: 'POST', body: JSON.stringify(data) },
      ),
    compare: (workspaceId: string, experimentIds: string[]) =>
      request<{
        experiments: Array<{
          experiment: Experiment;
          totalSpend: string;
          totalRevenue: string;
          totalVisitors: number;
          primaryComparison: VariantPairwiseComparison | null;
          isObservationalComparison: boolean;
        }>;
        compatibilityWarning: string | null;
      }>(
        `/api/experiments/compare?workspaceId=${workspaceId}&experimentIds=${experimentIds.join(',')}`,
      ),
  },

  demoExperiments: {
    list: () =>
      request<{ disclaimer: string; experiments: DemoExperimentItem[] }>(
        '/api/demo-experiments',
      ),
  },

  subscriptions: {
    plans: () => request<PublicPlansResponse>('/api/subscriptions/plans'),
    me: () => request<UserSubscriptionSummary>('/api/subscriptions/me'),
    checkout: (data: { planCode: string; billingPeriod: string }) =>
      request<{ message: string }>('/api/subscriptions/checkout', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
  },

  contact: {
    submit: (data: ContactSubmissionPayload) =>
      request<ContactSubmissionResponse>('/api/contact', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
  },
};
