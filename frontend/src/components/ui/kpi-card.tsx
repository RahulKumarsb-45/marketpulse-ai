import * as React from 'react';
import { HelpCircle, Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface KpiCardProps {
  label: string;
  value: string;
  changePct?: number | null;
  tooltip: string;
  icon: React.ComponentType<{ className?: string }>;
  invertTrendColor?: boolean;
}

export function KpiCard({
  label,
  value,
  changePct,
  tooltip,
  icon: Icon,
  invertTrendColor = false,
}: KpiCardProps) {
  const hasChange = changePct !== undefined && changePct !== null && Number.isFinite(changePct);
  const isUp = hasChange && changePct > 0;
  const isDown = hasChange && changePct < 0;

  const isPositiveOutcome = invertTrendColor ? isDown : isUp;
  const isNegativeOutcome = invertTrendColor ? isUp : isDown;

  return (
    <Card className="transition-all hover:border-primary/30 hover:shadow-elevated">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">{label}</span>
            <span title={tooltip} aria-label={tooltip} className="text-muted-foreground/70 hover:text-foreground">
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </div>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>

        <p className="mt-2.5 text-2xl font-bold tracking-tight tabular-nums text-foreground">
          {value}
        </p>

        <div className="mt-2 flex items-center gap-1.5 text-xs">
          {hasChange ? (
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium tabular-nums',
                isPositiveOutcome &&
                  'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
                isNegativeOutcome &&
                  'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300',
                !isPositiveOutcome &&
                  !isNegativeOutcome &&
                  'bg-secondary text-secondary-foreground',
              )}
            >
              {isUp ? (
                <TrendingUp className="h-3 w-3" aria-hidden="true" />
              ) : isDown ? (
                <TrendingDown className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Minus className="h-3 w-3" aria-hidden="true" />
              )}
              {changePct > 0 ? `+${changePct.toFixed(1)}%` : `${changePct.toFixed(1)}%`}
            </span>
          ) : (
            <span className="text-muted-foreground">-- vs prior period</span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
