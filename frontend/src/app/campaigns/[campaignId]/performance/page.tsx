'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Download, Plus, Upload } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { PageLoading } from '@/components/ui/spinner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { api, ApiClientError } from '@/lib/api-client';
import { formatMoney } from '@/lib/utils';
import type {
  Campaign,
  CampaignPerformanceRecord,
  CsvImportPreviewResult,
} from '@/types/api';

export default function CampaignPerformancePage() {
  const params = useParams<{ campaignId: string }>();
  const campaignId = params.campaignId;
  const { showToast } = useToast();

  const [campaign, setCampaign] = React.useState<Campaign | null>(null);
  const [records, setRecords] = React.useState<CampaignPerformanceRecord[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [filterStart, setFilterStart] = React.useState('');
  const [filterEnd, setFilterEnd] = React.useState('');

  // Manual Entry Form
  const [reportDate, setReportDate] = React.useState(
    new Date().toISOString().slice(0, 10),
  );
  const [impressions, setImpressions] = React.useState('0');
  const [reach, setReach] = React.useState('0');
  const [clicks, setClicks] = React.useState('0');
  const [websiteVisits, setWebsiteVisits] = React.useState('0');
  const [leads, setLeads] = React.useState('0');
  const [qualifiedLeads, setQualifiedLeads] = React.useState('0');
  const [customers, setCustomers] = React.useState('0');
  const [conversions, setConversions] = React.useState('0');
  const [revenue, setRevenue] = React.useState('0.00');
  const [actualSpend, setActualSpend] = React.useState('0.00');
  const [formError, setFormError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Edit Dialog
  const [editing, setEditing] = React.useState<CampaignPerformanceRecord | null>(null);
  const [editSpend, setEditSpend] = React.useState('0');
  const [editRevenue, setEditRevenue] = React.useState('0');
  const [editClicks, setEditClicks] = React.useState('0');
  const [editLeads, setEditLeads] = React.useState('0');
  const [editCustomers, setEditCustomers] = React.useState('0');
  const [isSavingEdit, setIsSavingEdit] = React.useState(false);

  // CSV Import
  const [csvFileName, setCsvFileName] = React.useState('performance.csv');
  const [csvText, setCsvText] = React.useState('');
  const [importPreview, setImportPreview] =
    React.useState<CsvImportPreviewResult | null>(null);
  const [importError, setImportError] = React.useState<string | null>(null);
  const [isImporting, setIsImporting] = React.useState(false);

  const loadData = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [campRes, perfRes] = await Promise.all([
        api.campaigns.get(campaignId),
        api.campaigns.listPerformance(campaignId, {
          startDate: filterStart || undefined,
          endDate: filterEnd || undefined,
        }),
      ]);
      setCampaign(campRes.campaign);
      setRecords(perfRes.records);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Failed to load performance data',
      );
    } finally {
      setIsLoading(false);
    }
  }, [campaignId, filterStart, filterEnd]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleAddRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setIsSubmitting(true);
    try {
      await api.campaigns.addPerformance(campaignId, {
        reportDate,
        source: 'MANUAL',
        impressions: Number(impressions),
        reach: Number(reach),
        clicks: Number(clicks),
        websiteVisits: Number(websiteVisits),
        leads: Number(leads),
        qualifiedLeads: Number(qualifiedLeads),
        customers: Number(customers),
        conversions: Number(conversions),
        revenue,
        actualSpend,
      });
      showToast('Daily performance record added');
      await loadData();
    } catch (err) {
      setFormError(
        err instanceof ApiClientError ? err.message : 'Failed to add performance record',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEdit = (rec: CampaignPerformanceRecord) => {
    setEditing(rec);
    setEditSpend(rec.actualSpend);
    setEditRevenue(rec.revenue);
    setEditClicks(String(rec.clicks));
    setEditLeads(String(rec.leads));
    setEditCustomers(String(rec.customers));
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setIsSavingEdit(true);
    try {
      await api.campaigns.updatePerformance(campaignId, editing.id, {
        actualSpend: editSpend,
        revenue: editRevenue,
        clicks: Number(editClicks),
        leads: Number(editLeads),
        customers: Number(editCustomers),
      });
      showToast('Performance record updated');
      setEditing(null);
      await loadData();
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Failed to update record',
        'error',
      );
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(String(reader.result || ''));
      setImportPreview(null);
      setImportError(null);
    };
    reader.readAsText(file);
  };

  const handleCsvPreview = async () => {
    setImportError(null);
    setIsImporting(true);
    try {
      const res = await api.campaigns.importCsv(campaignId, {
        fileName: csvFileName,
        csvText,
        confirm: false,
      });
      setImportPreview(res.importResult);
    } catch (err) {
      setImportError(
        err instanceof ApiClientError ? err.message : 'CSV validation failed',
      );
    } finally {
      setIsImporting(false);
    }
  };

  const handleCsvConfirm = async () => {
    setImportError(null);
    setIsImporting(true);
    try {
      const res = await api.campaigns.importCsv(campaignId, {
        fileName: csvFileName,
        csvText,
        confirm: true,
      });
      showToast(
        `Imported ${res.importResult.importedCount ?? 0} daily performance row(s)`,
      );
      setCsvText('');
      setImportPreview(null);
      await loadData();
    } catch (err) {
      setImportError(
        err instanceof ApiClientError ? err.message : 'CSV import failed',
      );
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <Link
          href={`/campaigns/${campaignId}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {campaign?.name || 'Campaign Dashboard'}
        </Link>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Daily Performance Tracking
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manually log daily metrics or import validated CSV reports.
            </p>
          </div>
          <a href={`/api/campaigns/${campaignId}/performance/export`} download>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </a>
        </div>

        {isLoading ? (
          <PageLoading label="Loading performance records..." />
        ) : error || !campaign ? (
          <ErrorState message={error || 'Campaign not found'} onRetry={loadData} />
        ) : (
          <>
            {/* Add Daily Performance Record */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Add Daily Performance Record</CardTitle>
                <CardDescription>
                  Duplicate records for the same date and source are prevented
                  automatically.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddRecord} className="space-y-4">
                  {formError && <Alert variant="error">{formError}</Alert>}

                  <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    <FormField id="perf-date" label="Report Date" required>
                      <Input
                        id="perf-date"
                        type="date"
                        value={reportDate}
                        onChange={(e) => setReportDate(e.target.value)}
                      />
                    </FormField>
                    <FormField id="perf-spend" label="Actual Spend" required>
                      <Input
                        id="perf-spend"
                        type="number"
                        min="0"
                        step="0.01"
                        value={actualSpend}
                        onChange={(e) => setActualSpend(e.target.value)}
                      />
                    </FormField>
                    <FormField id="perf-revenue" label="Revenue" required>
                      <Input
                        id="perf-revenue"
                        type="number"
                        min="0"
                        step="0.01"
                        value={revenue}
                        onChange={(e) => setRevenue(e.target.value)}
                      />
                    </FormField>
                    <FormField id="perf-impr" label="Impressions">
                      <Input
                        id="perf-impr"
                        type="number"
                        min="0"
                        value={impressions}
                        onChange={(e) => setImpressions(e.target.value)}
                      />
                    </FormField>
                    <FormField id="perf-reach" label="Reach">
                      <Input
                        id="perf-reach"
                        type="number"
                        min="0"
                        value={reach}
                        onChange={(e) => setReach(e.target.value)}
                      />
                    </FormField>
                    <FormField id="perf-clicks" label="Clicks">
                      <Input
                        id="perf-clicks"
                        type="number"
                        min="0"
                        value={clicks}
                        onChange={(e) => setClicks(e.target.value)}
                      />
                    </FormField>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
                    <FormField id="perf-visits" label="Website Visits">
                      <Input
                        id="perf-visits"
                        type="number"
                        min="0"
                        value={websiteVisits}
                        onChange={(e) => setWebsiteVisits(e.target.value)}
                      />
                    </FormField>
                    <FormField id="perf-leads" label="Leads">
                      <Input
                        id="perf-leads"
                        type="number"
                        min="0"
                        value={leads}
                        onChange={(e) => setLeads(e.target.value)}
                      />
                    </FormField>
                    <FormField id="perf-qleads" label="Qualified Leads">
                      <Input
                        id="perf-qleads"
                        type="number"
                        min="0"
                        value={qualifiedLeads}
                        onChange={(e) => setQualifiedLeads(e.target.value)}
                      />
                    </FormField>
                    <FormField id="perf-cust" label="Customers">
                      <Input
                        id="perf-cust"
                        type="number"
                        min="0"
                        value={customers}
                        onChange={(e) => setCustomers(e.target.value)}
                      />
                    </FormField>
                    <FormField id="perf-conv" label="Conversions">
                      <Input
                        id="perf-conv"
                        type="number"
                        min="0"
                        value={conversions}
                        onChange={(e) => setConversions(e.target.value)}
                      />
                    </FormField>
                  </div>

                  <div className="flex justify-end">
                    <Button type="submit" isLoading={isSubmitting}>
                      <Plus className="h-4 w-4" />
                      Save Daily Record
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* CSV Import */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Import Performance CSV</CardTitle>
                <CardDescription>
                  Required columns:{' '}
                  <code className="text-xs">
                    reportDate,impressions,reach,clicks,websiteVisits,leads,qualifiedLeads,customers,conversions,revenue,actualSpend
                  </code>
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {importError && <Alert variant="error">{importError}</Alert>}

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleFileChange}
                    className="sm:max-w-xs"
                  />
                  <span className="text-xs text-muted-foreground">
                    or paste CSV content below:
                  </span>
                </div>

                <Textarea
                  aria-label="CSV content"
                  placeholder="reportDate,impressions,reach,clicks,websiteVisits,leads,qualifiedLeads,customers,conversions,revenue,actualSpend"
                  value={csvText}
                  onChange={(e) => {
                    setCsvText(e.target.value);
                    setImportPreview(null);
                  }}
                />

                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!csvText.trim() || isImporting}
                    onClick={handleCsvPreview}
                    isLoading={isImporting}
                  >
                    <Upload className="h-4 w-4" />
                    Validate & Preview CSV
                  </Button>
                  {importPreview && importPreview.validRowsCount > 0 && (
                    <Button
                      type="button"
                      onClick={handleCsvConfirm}
                      isLoading={isImporting}
                    >
                      Confirm Import ({importPreview.validRowsCount} valid rows)
                    </Button>
                  )}
                </div>

                {importPreview && (
                  <div className="space-y-3 rounded-md border bg-muted/30 p-4 text-sm">
                    <div className="flex flex-wrap gap-3">
                      <Badge variant="default">
                        Total: {importPreview.totalRows}
                      </Badge>
                      <Badge variant="success">
                        Valid: {importPreview.validRowsCount}
                      </Badge>
                      <Badge variant="destructive">
                        Invalid: {importPreview.invalidRowsCount}
                      </Badge>
                      <Badge variant="secondary">
                        Duplicates: {importPreview.duplicateRowsCount}
                      </Badge>
                    </div>

                    {importPreview.errors.length > 0 && (
                      <div className="space-y-1 text-xs text-destructive">
                        {importPreview.errors.map((err, i) => (
                          <div key={i}>
                            Row {err.rowNumber}: {err.message}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Historical Table */}
            <Card>
              <CardHeader>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <CardTitle className="text-base">Historical Records</CardTitle>
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      aria-label="Filter start date"
                      type="date"
                      value={filterStart}
                      onChange={(e) => setFilterStart(e.target.value)}
                      className="h-9 w-auto"
                    />
                    <span className="text-xs text-muted-foreground">to</span>
                    <Input
                      aria-label="Filter end date"
                      type="date"
                      value={filterEnd}
                      onChange={(e) => setFilterEnd(e.target.value)}
                      className="h-9 w-auto"
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {records.length === 0 ? (
                  <EmptyState
                    title="No performance records found"
                    description="Add a daily record above or import a CSV file."
                  />
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Source</TableHead>
                        <TableHead>Spend</TableHead>
                        <TableHead>Impr.</TableHead>
                        <TableHead>Clicks</TableHead>
                        <TableHead>Leads</TableHead>
                        <TableHead>Customers</TableHead>
                        <TableHead>Revenue</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {records.map((rec) => (
                        <TableRow key={rec.id}>
                          <TableCell className="font-medium">{rec.reportDate}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{rec.source}</Badge>
                          </TableCell>
                          <TableCell className="tabular-nums">
                            {formatMoney(rec.actualSpend, campaign.currency)}
                          </TableCell>
                          <TableCell className="tabular-nums">
                            {rec.impressions.toLocaleString()}
                          </TableCell>
                          <TableCell className="tabular-nums">
                            {rec.clicks.toLocaleString()}
                          </TableCell>
                          <TableCell className="tabular-nums">{rec.leads}</TableCell>
                          <TableCell className="tabular-nums">{rec.customers}</TableCell>
                          <TableCell className="tabular-nums">
                            {formatMoney(rec.revenue, campaign.currency)}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openEdit(rec)}
                            >
                              Edit
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>

      <Dialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={`Edit Record (${editing?.reportDate})`}
      >
        <form onSubmit={handleSaveEdit} className="space-y-3">
          <FormField id="edit-spend" label="Actual Spend">
            <Input
              id="edit-spend"
              type="number"
              min="0"
              step="0.01"
              value={editSpend}
              onChange={(e) => setEditSpend(e.target.value)}
            />
          </FormField>
          <FormField id="edit-rev" label="Revenue">
            <Input
              id="edit-rev"
              type="number"
              min="0"
              step="0.01"
              value={editRevenue}
              onChange={(e) => setEditRevenue(e.target.value)}
            />
          </FormField>
          <div className="grid grid-cols-3 gap-2">
            <FormField id="edit-clicks" label="Clicks">
              <Input
                id="edit-clicks"
                type="number"
                min="0"
                value={editClicks}
                onChange={(e) => setEditClicks(e.target.value)}
              />
            </FormField>
            <FormField id="edit-leads" label="Leads">
              <Input
                id="edit-leads"
                type="number"
                min="0"
                value={editLeads}
                onChange={(e) => setEditLeads(e.target.value)}
              />
            </FormField>
            <FormField id="edit-cust" label="Customers">
              <Input
                id="edit-cust"
                type="number"
                min="0"
                value={editCustomers}
                onChange={(e) => setEditCustomers(e.target.value)}
              />
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSavingEdit}>
              Save Changes
            </Button>
          </div>
        </form>
      </Dialog>
    </AppShell>
  );
}
