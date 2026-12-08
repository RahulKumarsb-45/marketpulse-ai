import { escapeCsvCell } from '../lib/csv';
import { BadRequestError, NotFoundError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { computeCampaignMetrics } from './campaign-metrics';
import { assertWorkspaceMembership } from './workspace.service';

export const REQUIRED_PERFORMANCE_COLUMNS = [
  'reportDate',
  'impressions',
  'reach',
  'clicks',
  'websiteVisits',
  'leads',
  'qualifiedLeads',
  'customers',
  'conversions',
  'revenue',
  'actualSpend',
] as const;

export interface ParsedCsvRow {
  rowNumber: number;
  reportDate: string;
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
}

export interface CsvImportPreviewResult {
  fileName: string;
  totalRows: number;
  validRowsCount: number;
  invalidRowsCount: number;
  duplicateRowsCount: number;
  errors: Array<{ rowNumber: number; message: string }>;
  previewRows: ParsedCsvRow[];
  importedCount?: number;
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export async function processPerformanceCsvImport(params: {
  userId: string;
  campaignId: string;
  fileName: string;
  csvText: string;
  confirm: boolean;
}): Promise<CsvImportPreviewResult> {
  const campaign = await prisma.campaign.findUnique({
    where: { id: params.campaignId },
    select: { id: true, workspaceId: true },
  });

  if (!campaign) {
    throw new NotFoundError('Campaign not found');
  }

  await assertWorkspaceMembership(params.userId, campaign.workspaceId);

  const lines = params.csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    throw new BadRequestError(
      'CSV must contain a header row and at least one data row',
    );
  }

  const headers = splitCsvLine(lines[0]);
  const missingCols = REQUIRED_PERFORMANCE_COLUMNS.filter(
    (col) => !headers.includes(col),
  );
  if (missingCols.length > 0) {
    throw new BadRequestError(
      `Missing required CSV column(s): ${missingCols.join(', ')}`,
    );
  }

  const headerIndex = new Map<string, number>();
  headers.forEach((h, idx) => headerIndex.set(h, idx));

  const existingRecords = await prisma.campaignPerformance.findMany({
    where: { campaignId: params.campaignId, source: 'CSV_IMPORT' },
    select: { reportDate: true },
  });
  const existingDates = new Set(
    existingRecords.map((r) => r.reportDate.toISOString().slice(0, 10)),
  );

  const seenDatesInFile = new Set<string>();
  const validRows: ParsedCsvRow[] = [];
  const errors: Array<{ rowNumber: number; message: string }> = [];
  let duplicateRowsCount = 0;

  for (let i = 1; i < lines.length; i += 1) {
    const rowNumber = i + 1;
    const cells = splitCsvLine(lines[i]);
    const getCell = (col: string) => cells[headerIndex.get(col) ?? -1] ?? '';

    const reportDate = getCell('reportDate');
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(reportDate) ||
      Number.isNaN(Date.parse(reportDate))
    ) {
      errors.push({ rowNumber, message: `Invalid reportDate "${reportDate}" (use YYYY-MM-DD)` });
      continue;
    }

    if (existingDates.has(reportDate) || seenDatesInFile.has(reportDate)) {
      duplicateRowsCount += 1;
      errors.push({
        rowNumber,
        message: `Duplicate CSV_IMPORT record for date ${reportDate}`,
      });
      continue;
    }

    const intFields = [
      'impressions',
      'reach',
      'clicks',
      'websiteVisits',
      'leads',
      'qualifiedLeads',
      'customers',
      'conversions',
    ] as const;

    const parsedInts: Record<string, number> = {};
    let rowFailed = false;
    for (const f of intFields) {
      const raw = getCell(f);
      const num = Number(raw);
      if (raw === '' || !Number.isInteger(num) || num < 0) {
        errors.push({
          rowNumber,
          message: `Column "${f}" must be a non-negative integer (got "${raw}")`,
        });
        rowFailed = true;
        break;
      }
      parsedInts[f] = num;
    }
    if (rowFailed) continue;

    const revenue = getCell('revenue');
    const actualSpend = getCell('actualSpend');
    if (!/^\d+(\.\d{1,2})?$/.test(revenue) || !/^\d+(\.\d{1,2})?$/.test(actualSpend)) {
      errors.push({
        rowNumber,
        message: 'revenue and actualSpend must be non-negative decimals (up to 2 places)',
      });
      continue;
    }

    seenDatesInFile.add(reportDate);
    validRows.push({
      rowNumber,
      reportDate,
      impressions: parsedInts.impressions,
      reach: parsedInts.reach,
      clicks: parsedInts.clicks,
      websiteVisits: parsedInts.websiteVisits,
      leads: parsedInts.leads,
      qualifiedLeads: parsedInts.qualifiedLeads,
      customers: parsedInts.customers,
      conversions: parsedInts.conversions,
      revenue,
      actualSpend,
    });
  }

  const totalRows = lines.length - 1;

  if (!params.confirm) {
    return {
      fileName: params.fileName,
      totalRows,
      validRowsCount: validRows.length,
      invalidRowsCount: errors.length,
      duplicateRowsCount,
      errors,
      previewRows: validRows.slice(0, 50),
    };
  }

  if (validRows.length === 0) {
    throw new BadRequestError('No valid non-duplicate rows found to import', errors);
  }

  await prisma.$transaction(async (tx) => {
    await tx.campaignPerformance.createMany({
      data: validRows.map((r) => ({
        campaignId: params.campaignId,
        reportDate: new Date(`${r.reportDate}T00:00:00.000Z`),
        source: 'CSV_IMPORT',
        impressions: r.impressions,
        reach: r.reach,
        clicks: r.clicks,
        websiteVisits: r.websiteVisits,
        leads: r.leads,
        qualifiedLeads: r.qualifiedLeads,
        customers: r.customers,
        conversions: r.conversions,
        revenue: r.revenue,
        actualSpend: r.actualSpend,
      })),
    });

    await tx.campaignImport.create({
      data: {
        campaignId: params.campaignId,
        actorId: params.userId,
        fileName: params.fileName,
        totalRows,
        importedRows: validRows.length,
        skippedRows: errors.length,
      },
    });

    await tx.campaignActivity.create({
      data: {
        campaignId: params.campaignId,
        workspaceId: campaign.workspaceId,
        actorId: params.userId,
        eventType: 'PERFORMANCE_CSV_IMPORTED',
        summary: `Imported ${validRows.length} daily performance row(s) from ${params.fileName}`,
        metadata: { totalRows, importedRows: validRows.length, skippedRows: errors.length },
      },
    });
  });

  return {
    fileName: params.fileName,
    totalRows,
    validRowsCount: validRows.length,
    invalidRowsCount: errors.length,
    duplicateRowsCount,
    errors,
    previewRows: validRows.slice(0, 50),
    importedCount: validRows.length,
  };
}

export async function exportCampaignPerformanceCsv(userId: string, campaignId: string) {
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    include: {
      business: { select: { name: true } },
      product: { select: { basicCost: true } },
      performance: { orderBy: { reportDate: 'asc' } },
    },
  });

  if (!campaign) {
    throw new NotFoundError('Campaign not found');
  }

  await assertWorkspaceMembership(userId, campaign.workspaceId);

  const summary = computeCampaignMetrics({
    totalBudget: campaign.totalBudget,
    unitProductCost: campaign.product?.basicCost ?? null,
    records: campaign.performance,
  });

  const rows: string[][] = [
    ['Campaign Name', campaign.name],
    ['Business', campaign.business.name],
    ['Channel', campaign.channel],
    ['Status', campaign.status],
    ['Currency', campaign.currency],
    ['Total Budget', summary.totalBudget],
    ['Actual Spend', summary.actualSpend],
    ['Remaining Budget', summary.remainingBudget],
    ['CTR (%)', summary.ctrPct ?? 'N/A'],
    ['ROAS', summary.roas ?? 'N/A'],
    ['Marketing ROI (%)', summary.marketingRoiPct ?? 'N/A'],
    [],
    [
      'reportDate',
      'source',
      'impressions',
      'reach',
      'clicks',
      'websiteVisits',
      'leads',
      'qualifiedLeads',
      'customers',
      'conversions',
      'revenue',
      'actualSpend',
    ],
  ];

  for (const r of campaign.performance) {
    rows.push([
      r.reportDate.toISOString().slice(0, 10),
      r.source,
      String(r.impressions),
      String(r.reach),
      String(r.clicks),
      String(r.websiteVisits),
      String(r.leads),
      String(r.qualifiedLeads),
      String(r.customers),
      String(r.conversions),
      r.revenue.toFixed(2),
      r.actualSpend.toFixed(2),
    ]);
  }

  return rows.map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}
