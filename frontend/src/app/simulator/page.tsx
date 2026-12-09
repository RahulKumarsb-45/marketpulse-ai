'use client';

import * as React from 'react';
import Link from 'next/link';
import { Calculator, Play, SlidersHorizontal, Store } from 'lucide-react';
import { PublicShell } from '@/components/layout/public-shell';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useToast } from '@/components/ui/toast';
import { SimulatorResultsView } from '@/features/simulator/simulator-results-view';
import { api, ApiClientError } from '@/lib/api-client';
import { CURRENCY_OPTIONS } from '@/lib/constants';
import { formatMoney } from '@/lib/utils';
import type {
  CalculationModel,
  ChannelAssumptionInput,
  ChannelCode,
  ScenarioMultiplierInput,
  SimulationEngineOutput,
} from '@/types/api';

const SIMULATOR_CATEGORIES = [
  'Clothing & Fashion',
  'E-commerce',
  'Education & Coaching',
  'School & University',
  'Wedding & Events',
  'Local Retail',
  'SaaS',
  'Food & Restaurant',
  'Healthcare Services',
  'Other',
] as const;

interface ChannelTemplate {
  code: ChannelCode;
  name: string;
  defaultModel: CalculationModel;
  defaultBudget: string;
  defaultCpc: string;
  defaultVisits: string;
  defaultLeadConv: string;
  defaultCustConv: string;
}

const CHANNEL_TEMPLATES: ChannelTemplate[] = [
  {
    code: 'INSTAGRAM_ADS',
    name: 'Instagram Ads',
    defaultModel: 'CPC',
    defaultBudget: '20000',
    defaultCpc: '12.00',
    defaultVisits: '1500',
    defaultLeadConv: '5.00',
    defaultCustConv: '20.00',
  },
  {
    code: 'FACEBOOK_ADS',
    name: 'Facebook Ads',
    defaultModel: 'CPC',
    defaultBudget: '15000',
    defaultCpc: '10.00',
    defaultVisits: '1500',
    defaultLeadConv: '4.50',
    defaultCustConv: '18.00',
  },
  {
    code: 'GOOGLE_SEARCH_ADS',
    name: 'Google Search Ads',
    defaultModel: 'CPC',
    defaultBudget: '25000',
    defaultCpc: '22.00',
    defaultVisits: '1200',
    defaultLeadConv: '8.00',
    defaultCustConv: '25.00',
  },
  {
    code: 'GOOGLE_DISPLAY_ADS',
    name: 'Google Display Ads',
    defaultModel: 'CPC',
    defaultBudget: '10000',
    defaultCpc: '6.00',
    defaultVisits: '1600',
    defaultLeadConv: '2.50',
    defaultCustConv: '15.00',
  },
  {
    code: 'YOUTUBE_ADS',
    name: 'YouTube Ads',
    defaultModel: 'CPC',
    defaultBudget: '15000',
    defaultCpc: '14.00',
    defaultVisits: '1000',
    defaultLeadConv: '4.00',
    defaultCustConv: '16.00',
  },
  {
    code: 'INFLUENCER_MARKETING',
    name: 'Influencer Marketing',
    defaultModel: 'FIXED_TRAFFIC',
    defaultBudget: '15000',
    defaultCpc: '15.00',
    defaultVisits: '1800',
    defaultLeadConv: '5.50',
    defaultCustConv: '20.00',
  },
  {
    code: 'SEO',
    name: 'SEO',
    defaultModel: 'FIXED_TRAFFIC',
    defaultBudget: '15000',
    defaultCpc: '0',
    defaultVisits: '2500',
    defaultLeadConv: '4.50',
    defaultCustConv: '22.00',
  },
  {
    code: 'WHATSAPP_MARKETING',
    name: 'WhatsApp Marketing',
    defaultModel: 'FIXED_TRAFFIC',
    defaultBudget: '10000',
    defaultCpc: '5.00',
    defaultVisits: '2000',
    defaultLeadConv: '10.00',
    defaultCustConv: '30.00',
  },
];

const INITIAL_SCENARIOS: ScenarioMultiplierInput[] = [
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

export default function SimulatorPage() {
  const { showToast } = useToast();

  // Business Info
  const [businessName, setBusinessName] = React.useState('');
  const [businessCategory, setBusinessCategory] = React.useState<string>(
    SIMULATOR_CATEGORIES[0],
  );
  const [businessLocation, setBusinessLocation] = React.useState('');
  const [productName, setProductName] = React.useState('Designer Saree');
  const [sellingPrice, setSellingPrice] = React.useState('2499');
  const [productCost, setProductCost] = React.useState('1450');
  const [currency, setCurrency] = React.useState('INR');
  const [totalBudget, setTotalBudget] = React.useState('60000');
  const [campaignDuration, setCampaignDuration] = React.useState('30 Days');
  const [targetAudience, setTargetAudience] = React.useState('');

  // Selected Channels (default 2 channels enabled)
  const [channels, setChannels] = React.useState<ChannelAssumptionInput[]>([
    {
      channelCode: 'INSTAGRAM_ADS',
      channelName: 'Instagram Ads',
      calculationModel: 'CPC',
      allocatedBudget: '30000',
      estimatedCpc: '12.00',
      estimatedVisits: null,
      leadConversionRatePct: '5.00',
      leadToCustomerRatePct: '20.00',
    },
    {
      channelCode: 'GOOGLE_SEARCH_ADS',
      channelName: 'Google Search Ads',
      calculationModel: 'CPC',
      allocatedBudget: '30000',
      estimatedCpc: '22.00',
      estimatedVisits: null,
      leadConversionRatePct: '8.00',
      leadToCustomerRatePct: '25.00',
    },
  ]);

  const [scenarios, setScenarios] =
    React.useState<ScenarioMultiplierInput[]>(INITIAL_SCENARIOS);
  const [showScenarioConfig, setShowScenarioConfig] = React.useState(false);

  const [results, setResults] = React.useState<SimulationEngineOutput | null>(null);
  const [lastSimulatedSignature, setLastSimulatedSignature] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [isRunning, setIsRunning] = React.useState(false);
  const [isSavingShare, setIsSavingShare] = React.useState(false);
  const [shareUrl, setShareUrl] = React.useState<string | null>(null);

  const buildInputSignature = React.useCallback(
    (chList: ChannelAssumptionInput[]) =>
      JSON.stringify({
        sellingPrice,
        productCost,
        currency,
        totalBudget,
        channels: chList,
        scenarios,
      }),
    [sellingPrice, productCost, currency, totalBudget, scenarios],
  );

  const currentInputSignature = React.useMemo(
    () => buildInputSignature(channels),
    [buildInputSignature, channels],
  );
  const isResultsStale = Boolean(
    results && lastSimulatedSignature && currentInputSignature !== lastSimulatedSignature,
  );

  const totalAllocated =
    Math.round(
      channels.reduce((sum, ch) => sum + (Number(ch.allocatedBudget) || 0), 0) * 100,
    ) / 100;
  const numericTotalBudget = Math.round((Number(totalBudget) || 0) * 100) / 100;
  const remainingBudget = Math.round((numericTotalBudget - totalAllocated) * 100) / 100;
  const overBudget = totalAllocated > numericTotalBudget + 0.0001;

  const toggleChannel = (tpl: ChannelTemplate) => {
    setChannels((prev) => {
      const exists = prev.some((c) => c.channelCode === tpl.code);
      if (exists) {
        return prev.filter((c) => c.channelCode !== tpl.code);
      }
      return [
        ...prev,
        {
          channelCode: tpl.code,
          channelName: tpl.name,
          calculationModel: tpl.defaultModel,
          allocatedBudget: tpl.defaultBudget,
          estimatedCpc: tpl.defaultModel === 'CPC' ? tpl.defaultCpc : null,
          estimatedVisits:
            tpl.defaultModel === 'FIXED_TRAFFIC' ? tpl.defaultVisits : null,
          leadConversionRatePct: tpl.defaultLeadConv,
          leadToCustomerRatePct: tpl.defaultCustConv,
        },
      ];
    });
  };

  const updateChannel = (
    code: ChannelCode,
    patch: Partial<ChannelAssumptionInput>,
  ) => {
    setChannels((prev) =>
      prev.map((ch) => (ch.channelCode === code ? { ...ch, ...patch } : ch)),
    );
  };

  const runPreview = async (
    overrideChannels?: ChannelAssumptionInput[],
  ) => {
    setError(null);
    setShareUrl(null);
    const activeChannels = overrideChannels ?? channels;

    if (activeChannels.length === 0) {
      setError('Select at least one marketing channel to simulate.');
      return;
    }

    const allocatedSum = activeChannels.reduce(
      (s, c) => s + (Number(c.allocatedBudget) || 0),
      0,
    );
    if (allocatedSum > numericTotalBudget + 0.0001) {
      setError('Total allocated channel budgets cannot exceed total marketing budget.');
      return;
    }

    setIsRunning(true);
    try {
      const res = await api.simulations.preview({
        businessName: businessName || null,
        businessCategory,
        businessLocation: businessLocation || null,
        productName,
        sellingPrice,
        productCost,
        currency,
        totalBudget,
        campaignDuration,
        targetAudience: targetAudience || null,
        channels: activeChannels,
        scenarios,
      });
      setResults(res.results);
      setLastSimulatedSignature(buildInputSignature(activeChannels));
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.details?.[0]?.message || err.message
          : 'Unable to run simulation. Check your inputs.',
      );
    } finally {
      setIsRunning(false);
    }
  };

  const handleApplyOptimization = async (
    suggested: Array<{ channelCode: ChannelCode; suggestedBudget: string }>,
  ) => {
    const updated = channels.map((ch) => {
      const match = suggested.find((s) => s.channelCode === ch.channelCode);
      return match ? { ...ch, allocatedBudget: match.suggestedBudget } : ch;
    });
    setChannels(updated);
    showToast('Suggested budget allocation applied');
    await runPreview(updated);
  };

  const handleSaveAndShare = async () => {
    setIsSavingShare(true);
    try {
      const res = await api.simulations.create({
        businessName: businessName || null,
        businessCategory,
        businessLocation: businessLocation || null,
        productName,
        sellingPrice,
        productCost,
        currency,
        totalBudget,
        campaignDuration,
        targetAudience: targetAudience || null,
        channels,
        scenarios,
      });
      const url = `${window.location.origin}/simulator/share/${res.simulation.shareToken}`;
      setShareUrl(url);
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(url).catch(() => {});
      }
      showToast('Simulation saved and share link generated');
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Failed to save simulation',
        'error',
      );
    } finally {
      setIsSavingShare(false);
    }
  };

  return (
    <PublicShell>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">
                Marketing Investment Simulator
              </h1>
              <Badge variant="secondary">No Login Required</Badge>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Model expected clicks, leads, customers, revenue, and contribution from your
              own editable assumptions before spending budget.
            </p>
          </div>
          <Link href="/demo-businesses">
            <Button variant="outline" size="sm">
              <Store className="h-4 w-4" />
              Explore 5 Demo Businesses
            </Button>
          </Link>
        </div>

        {/* Input Configuration */}
        <div className="grid gap-6 lg:grid-cols-12 print:hidden">
          {/* Left: Business & Budget Info */}
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-base">1. Business & Budget Inputs</CardTitle>
              <CardDescription>
                Define your unit economics and total campaign budget.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField id="sim-biz-name" label="Business Name (Optional)">
                  <Input
                    id="sim-biz-name"
                    placeholder="e.g., Rangriti Studio"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                  />
                </FormField>
                <FormField id="sim-category" label="Business Category" required>
                  <Select
                    id="sim-category"
                    value={businessCategory}
                    onChange={(e) => setBusinessCategory(e.target.value)}
                  >
                    {SIMULATOR_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </Select>
                </FormField>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <FormField id="sim-product" label="Product / Service Name" required>
                  <Input
                    id="sim-product"
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                  />
                </FormField>
                <FormField id="sim-location" label="Location (Optional)">
                  <Input
                    id="sim-location"
                    placeholder="e.g., Mumbai, India"
                    value={businessLocation}
                    onChange={(e) => setBusinessLocation(e.target.value)}
                  />
                </FormField>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <FormField id="sim-price" label="Selling Price" required>
                  <Input
                    id="sim-price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(e.target.value)}
                  />
                </FormField>
                <FormField id="sim-cost" label="Product / Delivery Cost" required>
                  <Input
                    id="sim-cost"
                    type="number"
                    min="0"
                    step="0.01"
                    value={productCost}
                    onChange={(e) => setProductCost(e.target.value)}
                  />
                </FormField>
                <FormField id="sim-currency" label="Currency" required>
                  <Select
                    id="sim-currency"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                  >
                    {CURRENCY_OPTIONS.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code}
                      </option>
                    ))}
                  </Select>
                </FormField>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <FormField id="sim-budget" label="Total Marketing Budget" required>
                  <Input
                    id="sim-budget"
                    type="number"
                    min="0"
                    step="0.01"
                    value={totalBudget}
                    onChange={(e) => setTotalBudget(e.target.value)}
                  />
                </FormField>
                <FormField id="sim-duration" label="Campaign Duration" required>
                  <Input
                    id="sim-duration"
                    placeholder="e.g., 30 Days"
                    value={campaignDuration}
                    onChange={(e) => setCampaignDuration(e.target.value)}
                  />
                </FormField>
              </div>

              <FormField id="sim-audience" label="Target Audience (Optional)">
                <Input
                  id="sim-audience"
                  placeholder="e.g., Women 25-40 in Tier-1 cities"
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                />
              </FormField>
            </CardContent>
          </Card>

          {/* Right: Channel Selection & Assumptions */}
          <Card className="lg:col-span-7">
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-base">
                    2. Channels & User-Provided Assumptions
                  </CardTitle>
                  <CardDescription>
                    All rates are editable user-provided assumptions (illustrative
                    estimates).
                  </CardDescription>
                </div>
                <div className="text-right text-xs">
                  <div className="text-muted-foreground">Remaining Unallocated</div>
                  <div
                    className={
                      overBudget
                        ? 'font-semibold text-destructive'
                        : 'font-semibold text-foreground'
                    }
                  >
                    {formatMoney(remainingBudget, currency)}
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Channel Selector Chips */}
              <div className="flex flex-wrap gap-2">
                {CHANNEL_TEMPLATES.map((tpl) => {
                  const active = channels.some((c) => c.channelCode === tpl.code);
                  return (
                    <button
                      key={tpl.code}
                      type="button"
                      onClick={() => toggleChannel(tpl)}
                      className={
                        active
                          ? 'rounded-full border border-primary bg-primary/10 px-3 py-1 text-xs font-medium text-primary'
                          : 'rounded-full border border-input bg-background px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-accent'
                      }
                    >
                      {active ? '✓ ' : '+ '}
                      {tpl.name}
                    </button>
                  );
                })}
              </div>

              {overBudget && (
                <Alert variant="error">
                  Allocated channel budgets ({formatMoney(totalAllocated, currency)})
                  exceed your total marketing budget (
                  {formatMoney(numericTotalBudget, currency)}).
                </Alert>
              )}

              {/* Selected Channel Editors */}
              <div className="space-y-3">
                {channels.map((ch) => (
                  <div
                    key={ch.channelCode}
                    className="rounded-md border bg-background p-3.5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{ch.channelName}</span>
                      <Badge variant="outline">
                        {ch.calculationModel === 'CPC'
                          ? 'CPC Model (Clicks = Budget / CPC)'
                          : 'Traffic Assumption Model'}
                      </Badge>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-4">
                      <FormField
                        id={`alloc-${ch.channelCode}`}
                        label="Allocated Budget"
                      >
                        <Input
                          id={`alloc-${ch.channelCode}`}
                          type="number"
                          min="0"
                          step="0.01"
                          value={ch.allocatedBudget}
                          onChange={(e) =>
                            updateChannel(ch.channelCode, {
                              allocatedBudget: e.target.value,
                            })
                          }
                        />
                      </FormField>

                      {ch.calculationModel === 'CPC' ? (
                        <FormField
                          id={`cpc-${ch.channelCode}`}
                          label="Est. CPC"
                        >
                          <Input
                            id={`cpc-${ch.channelCode}`}
                            type="number"
                            min="0"
                            step="0.01"
                            value={ch.estimatedCpc ?? ''}
                            onChange={(e) =>
                              updateChannel(ch.channelCode, {
                                estimatedCpc: e.target.value,
                              })
                            }
                          />
                        </FormField>
                      ) : (
                        <FormField
                          id={`visits-${ch.channelCode}`}
                          label="Est. Visits"
                        >
                          <Input
                            id={`visits-${ch.channelCode}`}
                            type="number"
                            min="0"
                            step="1"
                            value={ch.estimatedVisits ?? ''}
                            onChange={(e) =>
                              updateChannel(ch.channelCode, {
                                estimatedVisits: e.target.value,
                              })
                            }
                          />
                        </FormField>
                      )}

                      <FormField
                        id={`lead-conv-${ch.channelCode}`}
                        label="Lead Conv. (%)"
                      >
                        <Input
                          id={`lead-conv-${ch.channelCode}`}
                          type="number"
                          min="0"
                          max="100"
                          step="0.1"
                          value={ch.leadConversionRatePct}
                          onChange={(e) =>
                            updateChannel(ch.channelCode, {
                              leadConversionRatePct: e.target.value,
                            })
                          }
                        />
                      </FormField>

                      <FormField
                        id={`cust-conv-${ch.channelCode}`}
                        label="Lead-to-Cust (%)"
                      >
                        <Input
                          id={`cust-conv-${ch.channelCode}`}
                          type="number"
                          min="0"
                          max="100"
                          step="0.1"
                          value={ch.leadToCustomerRatePct}
                          onChange={(e) =>
                            updateChannel(ch.channelCode, {
                              leadToCustomerRatePct: e.target.value,
                            })
                          }
                        />
                      </FormField>
                    </div>
                  </div>
                ))}
              </div>

              {/* Scenario Multiplier Toggle */}
              <div className="border-t pt-3">
                <button
                  type="button"
                  onClick={() => setShowScenarioConfig((p) => !p)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  {showScenarioConfig
                    ? 'Hide Scenario Multipliers'
                    : 'Configure Scenario Multipliers (Conservative / Expected / Optimistic)'}
                </button>

                {showScenarioConfig && (
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    {scenarios.map((sc, idx) => (
                      <div key={sc.key} className="space-y-2 rounded-md border p-3 text-xs">
                        <div className="font-semibold">{sc.key}</div>
                        <FormField id={`sc-cpc-${sc.key}`} label="CPC Multiplier">
                          <Input
                            id={`sc-cpc-${sc.key}`}
                            type="number"
                            min="0.1"
                            max="10"
                            step="0.05"
                            value={sc.cpcMultiplier}
                            onChange={(e) => {
                              const val = e.target.value;
                              setScenarios((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, cpcMultiplier: val } : item,
                                ),
                              );
                            }}
                          />
                        </FormField>
                        <FormField id={`sc-conv-${sc.key}`} label="Conv. Multiplier">
                          <Input
                            id={`sc-conv-${sc.key}`}
                            type="number"
                            min="0.1"
                            max="10"
                            step="0.05"
                            value={sc.conversionMultiplier}
                            onChange={(e) => {
                              const val = e.target.value;
                              setScenarios((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? { ...item, conversionMultiplier: val }
                                    : item,
                                ),
                              );
                            }}
                          />
                        </FormField>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {error && <Alert variant="error">{error}</Alert>}

              <div className="flex justify-end pt-2">
                <Button
                  type="button"
                  onClick={() => runPreview()}
                  isLoading={isRunning}
                  disabled={overBudget || channels.length === 0}
                >
                  <Play className="h-4 w-4" />
                  {isResultsStale ? 'Update Simulation' : 'Run Simulation'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Results */}
        {!results ? (
          <EmptyState
            icon={Calculator}
            title="Ready to simulate your marketing budget"
            description="Configure your product pricing, total budget, and channel assumptions above, then click Run Simulation."
          />
        ) : (
          <SimulatorResultsView
            businessName={businessName}
            businessCategory={businessCategory}
            productName={productName}
            currency={currency}
            results={results}
            isStale={isResultsStale}
            isRecalculating={isRunning}
            disableRecalculate={overBudget || channels.length === 0}
            onRecalculate={() => void runPreview()}
            onApplyOptimization={handleApplyOptimization}
            onSaveAndShare={handleSaveAndShare}
            isSavingShare={isSavingShare}
            shareUrl={shareUrl}
          />
        )}
      </div>
    </PublicShell>
  );
}
