import * as React from 'react';
import { cn } from '@/lib/utils';

export interface BarChartItem {
  label: string;
  value: number;
  displayValue: string;
  sublabel?: string;
}

interface HorizontalBarChartProps {
  title: string;
  description?: string;
  items: BarChartItem[];
  barClassName?: string;
}

export function HorizontalBarChart({
  title,
  description,
  items,
  barClassName = 'bg-primary',
}: HorizontalBarChartProps) {
  const max = Math.max(...items.map((i) => Math.max(0, i.value)), 0);

  return (
    <div className="space-y-3 rounded-xl border bg-card p-5 shadow-soft print:break-inside-avoid print:space-y-2 print:p-3.5">
      <div>
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
      </div>

      {items.length === 0 ? (
        <p className="py-4 text-xs text-muted-foreground">No data to visualize.</p>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => {
            const pct = max > 0 ? Math.max(0, Math.min(100, (item.value / max) * 100)) : 0;
            return (
              <div key={item.label} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-foreground">
                    {item.label}
                    {item.sublabel && (
                      <span className="ml-1.5 font-normal text-muted-foreground">
                        {item.sublabel}
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 tabular-nums font-medium text-foreground">
                    {item.displayValue}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn('h-full rounded-full transition-all', barClassName)}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
