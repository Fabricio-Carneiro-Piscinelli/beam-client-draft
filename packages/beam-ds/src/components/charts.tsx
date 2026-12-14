import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import { chartColor, type ChartColor } from '../lib/types';

/* ---------- Legend ---------- */

export interface LegendItem {
  label: ReactNode;
  color?: ChartColor;
  value?: ReactNode;
}

export function Legend({ items, vertical = false }: { items: LegendItem[]; vertical?: boolean }) {
  return (
    <div className={cn('flex text-sm text-fg-muted', vertical ? 'flex-col gap-1.5' : 'mt-2.5 flex-wrap gap-x-3.5 gap-y-1.5')}>
      {items.map((item, index) => (
        <span key={index} className="flex items-center gap-1.5">
          <i className="size-2.5 flex-none rounded-[3px]" style={{ background: chartColor(item.color, index) }} />
          {item.label}
          {item.value !== undefined && <b className="ml-auto pl-3 font-semibold text-fg-heading">{item.value}</b>}
        </span>
      ))}
    </div>
  );
}

/* ---------- BarChart ---------- */

export interface BarChartSeries {
  label: string;
  color?: ChartColor;
}

export interface BarChartDatum {
  /** X-axis label (month, category). */
  label: string;
  /** One value per series, in the order of `series`. Series are stacked. */
  values: number[];
}

export interface BarChartProps {
  data: BarChartDatum[];
  series: BarChartSeries[];
  /** Height of the chart area in px. Default 230. */
  height?: number;
  /** Y-axis divisions. Default 5. */
  ticks?: number;
  formatValue?: (value: number) => string;
  /** Shows the total above each column. */
  showTotals?: boolean;
  /** Index of the highlighted column (e.g. current month). */
  highlightIndex?: number;
  showLegend?: boolean;
}

function niceMax(value: number, ticks: number): number {
  if (value <= 0) return ticks;
  const rough = value / ticks;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((candidate) => candidate >= rough) ?? rough;
  return step * ticks;
}

const compact = new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 });

/** Stacked columns with grid, Y axis and legend ("Spend over time"). */
export function BarChart({
  data,
  series,
  height = 230,
  ticks = 5,
  formatValue = (value) => compact.format(value),
  showTotals = false,
  highlightIndex,
  showLegend = true,
}: BarChartProps) {
  const totals = data.map((datum) => datum.values.reduce((sum, value) => sum + value, 0));
  const max = niceMax(Math.max(0, ...totals), ticks);
  const axis = Array.from({ length: ticks + 1 }, (_, index) => max - (max / ticks) * index);
  const plotHeight = height - 24;

  return (
    <figure>
      <div className="relative pl-11">
        <div className="relative" style={{ height }}>
          <div
            className="absolute inset-x-0 top-0 bottom-6 border-b border-l border-b-line border-l-line-subtle"
            style={{
              backgroundImage: 'linear-gradient(to bottom, var(--color-line-subtle) 1px, transparent 1px)',
              backgroundSize: `100% ${100 / ticks}%`,
            }}
          />
          <div
            className="absolute top-0 bottom-6 -left-11 -my-[5px] flex w-[38px] flex-col justify-between text-right text-2xs leading-[10px] text-fg-muted"
            aria-hidden
          >
            {axis.map((value, index) => (
              <span key={index}>{formatValue(value)}</span>
            ))}
          </div>
          <div className="absolute inset-0 flex">
            {data.map((datum, index) => (
              <div
                key={datum.label}
                className={cn(
                  'flex min-w-0 flex-1 flex-col items-center justify-end',
                  index === highlightIndex && 'bg-linear-to-b from-transparent to-action/6',
                )}
              >
                {showTotals && (
                  <span className="mb-0.5 whitespace-nowrap text-2xs leading-[14px] font-semibold text-fg-heading">
                    {formatValue(totals[index]!)}
                  </span>
                )}
                <div className="flex w-[min(28px,60%)] flex-col-reverse" title={`${datum.label}: ${formatValue(totals[index]!)}`}>
                  {datum.values.map((value, serie) => (
                    <i
                      key={serie}
                      className="block last:rounded-t-[4px]"
                      style={{ height: `${(value / max) * plotHeight}px`, background: chartColor(series[serie]?.color, serie) }}
                    />
                  ))}
                </div>
                <span className="h-6 whitespace-nowrap pt-1.5 text-2xs leading-[14px] text-fg-muted">{datum.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      {showLegend && series.length > 1 && (
        <figcaption className="pl-11">
          <Legend items={series.map((serie) => ({ label: serie.label, color: serie.color }))} />
        </figcaption>
      )}
    </figure>
  );
}

/* ---------- DonutChart ---------- */

export interface DonutSegment {
  label: string;
  value: number;
  color?: ChartColor;
}

export interface DonutChartProps {
  segments: DonutSegment[];
  /** Diameter in px. Default 132. */
  size?: number;
  thickness?: number;
  /** Large number in the center (default: sum of the values). */
  centerValue?: ReactNode;
  centerLabel?: ReactNode;
  showLegend?: boolean;
  formatValue?: (value: number) => string;
}

/** Breakdown by status/category ("By status"), with legend and values alongside. */
export function DonutChart({
  segments,
  size = 132,
  thickness = 22,
  centerValue,
  centerLabel,
  showLegend = true,
  formatValue = (value) => String(value),
}: DonutChartProps) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  let cursor = 0;
  const stops = segments.map((segment, index) => {
    const start = cursor;
    cursor += total > 0 ? (segment.value / total) * 360 : 0;
    return `${chartColor(segment.color, index)} ${start}deg ${cursor}deg`;
  });
  const background = total > 0 ? `conic-gradient(${stops.join(', ')})` : 'var(--color-surface-strong)';

  return (
    <div className="flex items-center gap-6">
      <div
        className="relative flex-none rounded-full"
        style={{ width: size, height: size, background }}
        role="img"
        aria-label={segments.map((segment) => `${segment.label}: ${formatValue(segment.value)}`).join(', ')}
      >
        <div
          className="absolute flex flex-col items-center justify-center rounded-full bg-surface text-center text-2xs leading-[14px] text-fg-muted"
          style={{ inset: thickness }}
        >
          <b className="text-xl font-semibold text-fg-heading">{centerValue ?? formatValue(total)}</b>
          {centerLabel}
        </div>
      </div>
      {showLegend && (
        <div className="min-w-0 flex-1">
          <Legend
            vertical
            items={segments.map((segment) => ({ label: segment.label, color: segment.color, value: formatValue(segment.value) }))}
          />
        </div>
      )}
    </div>
  );
}
