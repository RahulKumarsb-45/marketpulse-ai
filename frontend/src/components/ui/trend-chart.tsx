'use client';

import * as React from 'react';
import { BarChart3 } from 'lucide-react';
import { EmptyState } from '@/components/ui/empty-state';
import { formatMoney } from '@/lib/utils';

export interface TrendPoint {
  period: string;
  spend: string;
  revenue: string;
  leads: number;
  customers: number;
  conversions?: number;
}

interface TrendChartProps {
  series: TrendPoint[];
  currency: string;
}

export function TrendChart({ series, currency }: TrendChartProps) {
  const [showConversions, setShowConversions] = React.useState(false);
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);

  if (series.length === 0) {
    return (
      <EmptyState
        icon={BarChart3}
        title="No historical trend data yet"
        description="Log daily campaign performance records to visualize revenue, marketing spend, and conversion trends over time."
      />
    );
  }

  const width = 760;
  const height = 240;
  const padL = 16;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const revenues = series.map((d) => Math.max(0, Number(d.revenue) || 0));
  const spends = series.map((d) => Math.max(0, Number(d.spend) || 0));
  const convs = series.map((d) => Math.max(0, d.conversions ?? d.customers ?? 0));

  const maxMoney = Math.max(...revenues, ...spends, 1);
  const maxConv = Math.max(...convs, 1);

  const getX = (i: number) =>
    series.length === 1
      ? padL + innerW / 2
      : padL + (i / (series.length - 1)) * innerW;

  const getMoneyY = (val: number) => padT + innerH - (val / maxMoney) * innerH;
  const getConvY = (val: number) => padT + innerH - (val / maxConv) * innerH;

  const buildPath = (vals: number[], yFn: (v: number) => number) =>
    vals.map((v, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${yFn(v).toFixed(1)}`).join(' ');

  const revPath = buildPath(revenues, getMoneyY);
  const spendPath = buildPath(spends, getMoneyY);
  const convPath = buildPath(convs, getConvY);

  const areaPath =
    series.length > 1
      ? `${revPath} L ${getX(series.length - 1).toFixed(1)} ${(padT + innerH).toFixed(1)} L ${getX(0).toFixed(1)} ${(padT + innerH).toFixed(1)} Z`
      : '';

  const activePoint = hoveredIdx !== null ? series[hoveredIdx] : series[series.length - 1];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="h-2.5 w-2.5 rounded-full bg-chart-1" />
            Revenue
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="h-2.5 w-2.5 rounded-full bg-chart-2" />
            Marketing Spend
          </span>
          {showConversions && (
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-2.5 w-2.5 rounded-full bg-chart-3" />
              Customers / Conversions
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowConversions((v) => !v)}
          className="rounded-lg border px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          {showConversions ? 'Hide Conversions' : 'Show Conversions'}
        </button>
      </div>

      {/* Selected / Hovered Tooltip Bar */}
      {activePoint && (
        <div className="flex flex-wrap items-center gap-4 rounded-lg border bg-surface/70 px-3 py-2 text-xs">
          <span className="font-semibold text-foreground">{activePoint.period}</span>
          <span>
            Revenue:{' '}
            <strong className="tabular-nums text-foreground">
              {formatMoney(activePoint.revenue, currency)}
            </strong>
          </span>
          <span>
            Spend:{' '}
            <strong className="tabular-nums text-foreground">
              {formatMoney(activePoint.spend, currency)}
            </strong>
          </span>
          {showConversions && (
            <span>
              Conversions:{' '}
              <strong className="tabular-nums text-foreground">
                {(activePoint.conversions ?? activePoint.customers).toLocaleString()}
              </strong>
            </span>
          )}
        </div>
      )}

      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-56 w-full select-none"
          role="img"
          aria-label="Revenue and marketing spend trend chart"
        >
          <defs>
            <linearGradient id="revGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(var(--chart-1))" stopOpacity="0.22" />
              <stop offset="100%" stopColor="hsl(var(--chart-1))" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {[0.25, 0.5, 0.75, 1].map((frac) => {
            const y = padT + innerH * (1 - frac);
            return (
              <line
                key={frac}
                x1={padL}
                x2={width - padR}
                y1={y}
                y2={y}
                stroke="hsl(var(--border))"
                strokeDasharray="3 3"
              />
            );
          })}

          {areaPath && <path d={areaPath} fill="url(#revGradient)" />}

          <path
            d={revPath}
            fill="none"
            stroke="hsl(var(--chart-1))"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={spendPath}
            fill="none"
            stroke="hsl(var(--chart-2))"
            strokeWidth="2"
            strokeDasharray="5 4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {showConversions && (
            <path
              d={convPath}
              fill="none"
              stroke="hsl(var(--chart-3))"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {series.map((pt, i) => {
            const cx = getX(i);
            const cy = getMoneyY(revenues[i]);
            const isHovered = hoveredIdx === i;
            return (
              <g key={pt.period}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHovered ? 5 : 3}
                  fill="hsl(var(--chart-1))"
                  stroke="hsl(var(--card))"
                  strokeWidth="1.5"
                />
                <rect
                  x={cx - 12}
                  y={padT}
                  width={24}
                  height={innerH}
                  fill="transparent"
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              </g>
            );
          })}

          <text
            x={padL}
            y={height - 6}
            fontSize="10"
            fill="hsl(var(--muted-foreground))"
          >
            {series[0]?.period}
          </text>
          {series.length > 1 && (
            <text
              x={width - padR}
              y={height - 6}
              fontSize="10"
              textAnchor="end"
              fill="hsl(var(--muted-foreground))"
            >
              {series[series.length - 1]?.period}
            </text>
          )}
        </svg>
      </div>
    </div>
  );
}
