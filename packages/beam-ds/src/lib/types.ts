/** Spacing scale (multiples of 4px), the same as Tailwind's classes: 3 = 12px (gap-3), 6 = 24px. */
export type Space = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 8 | 10 | 12;

/** Tag and Badge colors. */
export type Tone = 'neutral' | 'blue' | 'violet' | 'yellow' | 'green' | 'red' | 'teal' | 'orange' | 'pink';

/** Operational state (asset in use, under maintenance, down...). */
export type StatusTone = 'positive' | 'warning' | 'negative' | 'info' | 'off';

/** Colors of chart series, legends and progress bars. */
export type ChartColor =
  | 'blue'
  | 'lightBlue'
  | 'green'
  | 'darkGreen'
  | 'yellow'
  | 'orange'
  | 'red'
  | 'violet'
  | 'teal'
  | 'neutral';

/** gap-* per scale value: classes must appear whole in the code for Tailwind to generate them. */
export const GAP: Record<Space, string> = {
  0: 'gap-0',
  1: 'gap-1',
  2: 'gap-2',
  3: 'gap-3',
  4: 'gap-4',
  5: 'gap-5',
  6: 'gap-6',
  8: 'gap-8',
  10: 'gap-10',
  12: 'gap-12',
};

const CHART_COLORS: Record<ChartColor, string> = {
  blue: 'var(--color-blue-400)',
  lightBlue: 'var(--color-blue-300)',
  green: 'var(--color-green-400)',
  darkGreen: 'var(--color-green-600)',
  yellow: 'var(--color-yellow-400)',
  orange: 'var(--color-orange-400)',
  red: 'var(--color-red-400)',
  violet: 'var(--color-violet-400)',
  teal: 'var(--color-teal-400)',
  neutral: 'var(--color-neutral-600)',
};

/** Order used when a series does not set a color. */
export const CHART_PALETTE: ChartColor[] = ['blue', 'green', 'lightBlue', 'yellow', 'violet', 'teal', 'orange', 'red'];

/** CSS value of the color (var(--color-…)), for computed styles such as chart widths and gradients. */
export function chartColor(color: ChartColor | undefined, index: number): string {
  return CHART_COLORS[color ?? CHART_PALETTE[index % CHART_PALETTE.length]!];
}
