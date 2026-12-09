'use client';

import * as React from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Database,
  Search,
  Sparkles,
  TrendingUp,
  Calculator,
  AlertTriangle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  FORMULA_REGISTRY,
  METHODOLOGY_CATEGORIES,
  searchFormulas,
  type FormulaEntry,
  type MethodologyCategoryId,
  type MetricNature,
} from '@/lib/methodology-registry';
import { cn } from '@/lib/utils';

const NATURE_META: Record<
  MetricNature,
  {
    label: string;
    variant: 'default' | 'secondary' | 'outline' | 'success' | 'warning';
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  calculated: { label: 'Calculated', variant: 'default', icon: Calculator },
  imported: { label: 'Reported / Imported', variant: 'secondary', icon: Database },
  projected: { label: 'Projected / Simulated', variant: 'warning', icon: TrendingUp },
  'ai-interpreted': {
    label: 'AI-Interpreted',
    variant: 'outline',
    icon: Sparkles,
  },
};

function FormulaCard({
  entry,
  expanded,
  onToggle,
}: {
  entry: FormulaEntry;
  expanded: boolean;
  onToggle: () => void;
}) {
  const nature = NATURE_META[entry.nature];
  const NatureIcon = nature.icon;

  return (
    <div className="rounded-xl border bg-card transition-colors">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="flex w-full items-start justify-between gap-3 p-4 text-left hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl"
      >
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-foreground sm:text-base">
              {entry.name}
            </h3>
            <Badge variant={nature.variant} className="gap-1 text-[11px]">
              <NatureIcon className="h-3 w-3" />
              {nature.label}
            </Badge>
            <Badge variant="outline" className="text-[11px]">
              {entry.units}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">{entry.moduleLabel}</p>
          {!expanded && (
            <p className="truncate text-xs text-foreground/80">
              {entry.formulaPlain.replace(/\n+/g, '  ·  ')}
            </p>
          )}
        </div>
        <span className="mt-1 shrink-0 text-muted-foreground">
          {expanded ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="space-y-4 border-t px-4 py-4 text-sm">
          {/* 1. What is this? */}
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              What is this?
            </p>
            <p className="text-xs leading-relaxed text-foreground sm:text-sm">
              {entry.summary}
            </p>
          </div>

          {/* 2. Formula & Variables */}
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Formula
            </p>
            <div className="overflow-x-auto rounded-lg border bg-muted/40 p-3.5">
              <p className="whitespace-pre-line text-sm font-medium leading-relaxed text-foreground">
                {entry.formulaPlain}
              </p>
            </div>
            <ul className="grid gap-1.5 sm:grid-cols-2">
              {entry.variables.map((v) => (
                <li
                  key={v.symbol}
                  className="rounded-md border bg-background px-2.5 py-1.5 text-xs"
                >
                  <span className="font-semibold text-primary">{v.symbol}</span>
                  <span className="text-muted-foreground"> — {v.meaning}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 3. Example with Calculation */}
          <div className="space-y-2.5 rounded-lg border border-primary/20 bg-primary/5 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                Example with Calculation
              </p>
              <Badge variant="outline" className="text-[11px]">
                {entry.example.isIllustrativeProjection
                  ? 'Illustrative Projection'
                  : 'Illustrative Example'}
              </Badge>
            </div>

            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Input Values
              </p>
              <ul className="space-y-0.5 text-xs text-foreground">
                {entry.example.inputs.map((inp) => (
                  <li key={inp}>• {inp}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Step-by-Step Calculation
              </p>
              <div className="space-y-1 rounded-md border bg-background/80 p-2.5 text-xs text-foreground sm:text-sm">
                {entry.example.steps.map((step) => (
                  <p key={step}>{step}</p>
                ))}
              </div>
            </div>

            <div className="rounded-md border border-primary/30 bg-background px-3 py-2">
              <p className="text-xs font-semibold text-primary sm:text-sm">
                Final Result: {entry.example.result}
              </p>
            </div>
          </div>

          {/* 4. What does the result mean? */}
          <div className="space-y-1 rounded-lg border bg-muted/20 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              What does the result mean?
            </p>
            <p className="text-xs leading-relaxed text-foreground sm:text-sm">
              {entry.example.meaning}
            </p>
          </div>

          {/* Source & Edge Cases */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2 rounded-lg border bg-muted/20 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Data Source
              </p>
              <p className="text-xs leading-relaxed text-foreground">{entry.dataSource}</p>
              <details className="pt-1 text-xs text-muted-foreground">
                <summary className="cursor-pointer font-medium hover:text-foreground">
                  Technical Implementation Details
                </summary>
                <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                  Source module: {entry.sourceFile}
                </p>
              </details>
            </div>
            <div className="space-y-1 rounded-lg border bg-muted/20 p-3">
              <p className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                Edge Cases &amp; Limitations
              </p>
              <ul className="space-y-1 text-xs text-muted-foreground">
                {entry.edgeCases.map((ec) => (
                  <li key={ec}>• {ec}</li>
                ))}
              </ul>
            </div>
          </div>

          {entry.crossReferences && entry.crossReferences.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs text-muted-foreground">
              <span>Also used in:</span>
              {entry.crossReferences.map((ref) => (
                <Badge key={ref} variant="outline" className="text-[11px]">
                  {ref}
                </Badge>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function HowItsCalculatedExplorer({
  initialCategory = 'all',
}: {
  initialCategory?: MethodologyCategoryId | 'all';
}) {
  const [query, setQuery] = React.useState('');
  const [selectedCategory, setSelectedCategory] = React.useState<
    MethodologyCategoryId | 'all'
  >(initialCategory);
  const [expandedIds, setExpandedIds] = React.useState<Record<string, boolean>>(() => {
    const first = FORMULA_REGISTRY[0];
    return first ? { [first.id]: true } : {};
  });

  React.useEffect(() => {
    setSelectedCategory(initialCategory);
  }, [initialCategory]);

  const filtered = React.useMemo(
    () => searchFormulas(query, selectedCategory),
    [query, selectedCategory],
  );

  const grouped = React.useMemo(() => {
    return METHODOLOGY_CATEGORIES.map((cat) => ({
      category: cat,
      items: filtered.filter((f) => f.category === cat.id),
    })).filter((g) => g.items.length > 0);
  }, [filtered]);

  const toggleId = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const allExpanded =
    filtered.length > 0 && filtered.every((f) => Boolean(expandedIds[f.id]));

  const toggleAll = () => {
    if (allExpanded) {
      setExpandedIds({});
    } else {
      const next: Record<string, boolean> = {};
      for (const f of filtered) next[f.id] = true;
      setExpandedIds(next);
    }
  };

  return (
    <div className="space-y-5">
      {/* Search & Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search formulas, metrics, variables (e.g. ROAS, CAC, Z-test, Marginal)..."
            aria-label="Search formulas"
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">
            {filtered.length} of {FORMULA_REGISTRY.length} formulas
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={toggleAll}
            disabled={filtered.length === 0}
          >
            {allExpanded ? 'Collapse All' : 'Expand All'}
          </Button>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div
        className="flex flex-wrap gap-1.5"
        role="tablist"
        aria-label="Formula categories"
      >
        <button
          type="button"
          role="tab"
          aria-selected={selectedCategory === 'all'}
          onClick={() => setSelectedCategory('all')}
          className={cn(
            'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
            selectedCategory === 'all'
              ? 'border-primary bg-primary text-primary-foreground'
              : 'bg-card text-muted-foreground hover:bg-accent hover:text-foreground',
          )}
        >
          All Modules ({FORMULA_REGISTRY.length})
        </button>
        {METHODOLOGY_CATEGORIES.map((cat) => {
          const count = FORMULA_REGISTRY.filter((f) => f.category === cat.id).length;
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(cat.id)}
              className={cn(
                'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                active
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'bg-card text-muted-foreground hover:bg-accent hover:text-foreground',
              )}
            >
              {cat.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Formula Sections */}
      {grouped.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-2 text-sm font-medium text-foreground">
            No formulas matched &ldquo;{query}&rdquo;
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Try clearing your search or switching to All Modules.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {grouped.map(({ category, items }) => (
            <section key={category.id} className="space-y-3">
              <div className="border-b pb-2">
                <h2 className="text-sm font-semibold text-foreground sm:text-base">
                  {category.label}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {category.description}
                </p>
              </div>
              <div className="space-y-2.5">
                {items.map((entry) => (
                  <FormulaCard
                    key={entry.id}
                    entry={entry}
                    expanded={Boolean(expandedIds[entry.id])}
                    onToggle={() => toggleId(entry.id)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
