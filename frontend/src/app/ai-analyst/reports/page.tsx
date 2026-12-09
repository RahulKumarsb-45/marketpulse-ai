'use client';

import * as React from 'react';
import { FileText, Printer } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Select } from '@/components/ui/select';
import { PageLoading } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/toast';
import { AIShell } from '@/features/ai/ai-shell';
import { useWorkspace } from '@/features/workspaces/workspace-context';
import { formatDate } from '@/lib/utils';

const REPORT_TYPES = [
  { value: 'WEEKLY_MARKETING_PERFORMANCE', label: 'Weekly Marketing Performance Report' },
  { value: 'MONTHLY_BUSINESS_MARKETING', label: 'Monthly Business Marketing Report' },
  { value: 'CAMPAIGN_PERFORMANCE', label: 'Campaign Performance Report' },
  { value: 'CHANNEL_COMPARISON', label: 'Channel Comparison Report' },
  { value: 'REVENUE_PROFITABILITY', label: 'Revenue and Profitability Report' },
  { value: 'CUSTOMER_ACQUISITION', label: 'Customer Acquisition Report' },
  { value: 'EXPERIMENT_RESULTS', label: 'Experiment Results Report' },
  { value: 'EXECUTIVE_SUMMARY', label: 'Executive Marketing Summary' },
];

interface AIReportItem {
  id: string;
  reportType: string;
  title: string;
  reportingPeriod: string;
  dataSource: string;
  provider: string;
  model: string;
  createdAt: string;
  contentJson: {
    executiveSummary: string;
    identifiedRisks: string[];
    growthOpportunities: string[];
    recommendedActions: string[];
    dataLimitations: string[];
  };
}

export default function AIReportsPage() {
  const { activeWorkspace } = useWorkspace();
  const { showToast } = useToast();
  const [reportType, setReportType] = React.useState(REPORT_TYPES[0].value);
  const [preset, setPreset] = React.useState('last_30_days');
  const [reports, setReports] = React.useState<AIReportItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const loadReports = React.useCallback(async () => {
    if (!activeWorkspace) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/ai/reports?workspaceId=${activeWorkspace.id}`, {
        credentials: 'include',
      });
      if (res.ok) {
        const json = await res.json();
        setReports(json.reports || []);
      }
    } finally {
      setIsLoading(false);
    }
  }, [activeWorkspace]);

  React.useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const handleGenerate = async () => {
    if (!activeWorkspace) return;
    setError(null);
    setIsGenerating(true);
    try {
      const res = await fetch('/api/ai/reports', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: activeWorkspace.id,
          reportType,
          preset,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || 'Report generation failed');
      showToast('AI report generated');
      await loadReports();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate report');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <AIShell
      title="AI Marketing Reports"
      description="Generate structured executive, channel, profitability, and experiment reports"
    >
      <div className="grid gap-3 rounded-lg border bg-card p-4 sm:grid-cols-4 print:hidden">
        <Select
          aria-label="Report type"
          value={reportType}
          onChange={(e) => setReportType(e.target.value)}
          className="sm:col-span-2"
        >
          {REPORT_TYPES.map((rt) => (
            <option key={rt.value} value={rt.value}>
              {rt.label}
            </option>
          ))}
        </Select>

        <Select
          aria-label="Report period"
          value={preset}
          onChange={(e) => setPreset(e.target.value)}
        >
          <option value="last_7_days">Last 7 Days</option>
          <option value="last_30_days">Last 30 Days</option>
          <option value="this_month">This Month</option>
          <option value="this_year">This Year</option>
        </Select>

        <div className="flex gap-2">
          <Button
            onClick={handleGenerate}
            isLoading={isGenerating}
            disabled={!activeWorkspace}
            className="flex-1"
          >
            Generate Report
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Print AI reports"
            title="Print AI reports"
            onClick={() => window.print()}
          >
            <Printer className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {isLoading ? (
        <PageLoading label="Loading AI reports..." />
      ) : reports.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No AI reports generated yet"
          description="Select a report type and period above to generate a grounded AI report."
        />
      ) : (
        <div className="space-y-4">
          {reports.map((rep) => (
            <Card key={rep.id}>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-lg">{rep.title}</CardTitle>
                    <CardDescription>
                      Period: {rep.reportingPeriod} • Generated {formatDate(rep.createdAt)}{' '}
                      • {rep.provider} ({rep.model})
                    </CardDescription>
                  </div>
                  <Badge variant="outline">{rep.reportType}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <p>{rep.contentJson.executiveSummary}</p>
                {rep.contentJson.recommendedActions?.length > 0 && (
                  <div className="text-xs">
                    <strong>Recommended Actions:</strong>
                    <ul className="mt-1 list-disc pl-5">
                      {rep.contentJson.recommendedActions.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </AIShell>
  );
}
