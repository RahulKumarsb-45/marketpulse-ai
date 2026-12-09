'use client';

import { BookOpen } from 'lucide-react';
import { PublicShell } from '@/components/layout/public-shell';
import { Badge } from '@/components/ui/badge';
import { HowItsCalculatedExplorer } from '@/features/methodology/how-its-calculated-explorer';
import { FORMULA_REGISTRY } from '@/lib/methodology-registry';

export default function MethodologyPage() {
  return (
    <PublicShell>
      <div className="space-y-6">
        <div className="space-y-2 border-b pb-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="gap-1">
              <BookOpen className="h-3.5 w-3.5 text-primary" />
              Methodology Reference
            </Badge>
            <Badge variant="secondary">
              {FORMULA_REGISTRY.length} Verified Formulas
            </Badge>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            How It’s Calculated
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Formulas, Methodology &amp; Metric Definitions across Dashboard KPIs,
            Campaign Management, Analytics &amp; BI, Investment Simulator, Experiment
            Lab, and AI Analyst.
          </p>
        </div>

        <HowItsCalculatedExplorer />
      </div>
    </PublicShell>
  );
}
