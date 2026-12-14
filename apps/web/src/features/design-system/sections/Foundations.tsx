import { cn, Text } from '@beam/ds';
import { SectionTitle, Specimen } from './Specimen';

/** Each sample spells out the whole class: Tailwind only generates what it finds written in the code. */
const SEMANTIC: Array<{ className: string; token: string; label: string }> = [
  { className: 'bg-action', token: 'action', label: 'Primary action' },
  { className: 'bg-link', token: 'link', label: 'Link' },
  { className: 'bg-positive', token: 'positive', label: 'Positive' },
  { className: 'bg-warning', token: 'warning', label: 'Warning' },
  { className: 'bg-negative', token: 'negative', label: 'Negative' },
  { className: 'bg-info', token: 'info', label: 'Info' },
  { className: 'bg-manage', token: 'manage', label: 'Manage' },
  { className: 'bg-insights', token: 'insights', label: 'Insights' },
  { className: 'bg-integrate', token: 'integrate', label: 'Integrate' },
];

const SURFACES: Array<{ className: string; token: string }> = [
  { className: 'bg-surface', token: 'surface' },
  { className: 'bg-surface-canvas', token: 'surface-canvas' },
  { className: 'bg-surface-muted', token: 'surface-muted' },
  { className: 'bg-surface-strong', token: 'surface-strong' },
  { className: 'bg-surface-selected', token: 'surface-selected' },
  { className: 'bg-line', token: 'line' },
  { className: 'bg-line-strong', token: 'line-strong' },
  { className: 'bg-fg-heading', token: 'fg-heading' },
  { className: 'bg-fg', token: 'fg' },
  { className: 'bg-fg-muted', token: 'fg-muted' },
  { className: 'bg-fg-subtle', token: 'fg-subtle' },
];

const SCALES: Array<{ name: string; steps: string[] }> = [
  { name: 'neutral', steps: ['0', '50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'] },
  { name: 'blue', steps: ['50', '100', '200', '300', '400', '500', '600'] },
  { name: 'green', steps: ['50', '100', '200', '300', '400', '500', '600'] },
  { name: 'yellow', steps: ['50', '100', '200', '300', '400', '500', '600'] },
  { name: 'red', steps: ['50', '100', '200', '300', '400', '500', '600'] },
  { name: 'violet', steps: ['50', '100', '200', '300', '400', '500', '600'] },
];

/** From which scale step the label turns white (contrast). */
const DARK_FROM: Record<string, number> = { neutral: 600, yellow: 500 };

const TYPE_SCALE: Array<{ className: string; sample: string }> = [
  { className: 'text-3xl font-semibold', sample: 'Page title' },
  { className: 'text-2xl font-semibold', sample: 'Panel title' },
  { className: 'text-xl font-semibold', sample: 'Card title' },
  { className: 'text-lg font-medium', sample: 'Highlight' },
  { className: 'text-md', sample: 'Body text, 14px' },
  { className: 'text-ui', sample: 'Buttons, fields and menus, 13px' },
  { className: 'text-sm', sample: 'Tables and metadata, 12px' },
  { className: 'text-xs', sample: 'Captions and counters' },
];

const SPACES = [1, 2, 3, 4, 6, 8, 12] as const;
const RADII = ['rounded-sm', 'rounded-md', 'rounded-lg', 'rounded-xl', 'rounded-2xl', 'rounded-full'];
const SHADOWS = ['shadow-sm', 'shadow-md', 'shadow-drawer', 'shadow-modal', 'shadow-action'];

function Swatch({ className, token, label }: { className: string; token: string; label?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className={cn('size-10 flex-none rounded-md border border-line-subtle', className)} />
      <div className="flex min-w-0 flex-col">
        {label && (
          <Text as="span" size="sm" weight="medium" tone="heading">
            {label}
          </Text>
        )}
        <Text as="span" size="xs" tone="subtle" mono truncate>
          {token}
        </Text>
      </div>
    </div>
  );
}

export function Foundations() {
  return (
    <div className="flex flex-col gap-6">
      <SectionTitle description="Extracted from the platform CSS at beamdynamics.io (Beam Design System 2.0) and published as a Tailwind CSS v4 theme. Every screen uses these classes, never loose hex values.">
        Foundations
      </SectionTitle>

      <Specimen title="Semantic colors" usage="bg-action · text-negative · border-positive">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3">
          {SEMANTIC.map((color) => (
            <Swatch key={color.token} {...color} />
          ))}
        </div>
      </Specimen>

      <Specimen title="Surfaces, borders and text" usage="bg-surface-muted · border-line-subtle · text-fg-muted">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3">
          {SURFACES.map((surface) => (
            <Swatch key={surface.token} {...surface} />
          ))}
        </div>
      </Specimen>

      <Specimen title="Scales" usage="bg-blue-400 · text-green-600">
        <div className="flex flex-col gap-3">
          {SCALES.map((scale) => (
            <div key={scale.name} className="grid grid-cols-[80px_minmax(0,1fr)] items-center gap-3">
              <Text as="span" size="sm" weight="medium" tone="heading">
                {scale.name}
              </Text>
              <div className="flex overflow-hidden rounded-md border border-line-subtle">
                {scale.steps.map((step) => (
                  <span
                    key={step}
                    className={cn(
                      'flex-1 pt-3 pb-1 text-center font-mono text-2xs',
                      Number(step) >= (DARK_FROM[scale.name] ?? 400) ? 'text-white' : 'text-fg-heading',
                    )}
                    // Computed color: the theme is `static`, so every variable exists on :root.
                    style={{ background: `var(--color-${scale.name}-${step})` }}
                    title={`${scale.name}-${step}`}
                  >
                    {step}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Specimen>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Specimen title="Typography" usage="Poppins · JetBrains Mono">
          <div className="flex flex-col gap-3">
            {TYPE_SCALE.map((type) => (
              <div key={type.className} className="grid grid-cols-[150px_minmax(0,1fr)] items-center gap-3">
                <Text as="span" size="xs" tone="subtle" mono>
                  {type.className}
                </Text>
                <span className={cn('text-fg-heading', type.className)}>{type.sample}</span>
              </div>
            ))}
            <Text mono>font-mono · IDs, codes and serial numbers</Text>
          </div>
        </Specimen>

        <Specimen title="Spacing, radius and shadow" usage="gap-4 · rounded-lg · shadow-md">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              {SPACES.map((step) => (
                <div key={step} className="grid grid-cols-[64px_minmax(0,1fr)] items-center gap-3">
                  <Text as="span" size="xs" tone="subtle" mono>
                    {step * 4}px · {step}
                  </Text>
                  <span className="h-3 rounded-sm bg-blue-300" style={{ width: `calc(var(--spacing) * ${step})` }} />
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-3">
              {RADII.map((radius) => (
                <span
                  key={radius}
                  className={cn('grid h-12 w-24 place-items-center border border-line bg-surface-canvas font-mono text-xs text-fg-muted', radius)}
                >
                  {radius}
                </span>
              ))}
            </div>
            <div className="flex flex-wrap gap-4 overflow-hidden rounded-lg bg-surface-canvas p-5">
              {SHADOWS.map((shadow) => (
                <span
                  key={shadow}
                  className={cn('grid h-12 w-28 place-items-center rounded-md bg-surface font-mono text-xs text-fg-muted', shadow)}
                >
                  {shadow}
                </span>
              ))}
            </div>
          </div>
        </Specimen>
      </div>
    </div>
  );
}
