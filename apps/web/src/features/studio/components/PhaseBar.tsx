import type { Draft, DraftPhase } from '@beam/contracts';
import { cn, Spinner } from '@beam/ds';
import { Check } from '@beam/ds/icons';
import { PHASE_LABELS } from '../../drafts/components/DraftStatus';

const AGENT_STEPS: DraftPhase[] = ['generating', 'checks', 'preview'];

/** Steps of the run in progress. Hidden when nothing is running. */
export function PhaseBar({ draft }: { draft: Pick<Draft, 'status' | 'phase'> }) {
  if (draft.status !== 'provisioning' && draft.status !== 'working') return null;
  const steps = draft.status === 'provisioning' ? (['workspace'] as DraftPhase[]) : AGENT_STEPS;
  const current = draft.phase ? steps.indexOf(draft.phase) : 0;

  return (
    <ol className="flex items-center gap-4 text-sm" aria-label="Progress">
      {steps.map((step, index) => {
        const state = index < current ? 'done' : index === current ? 'current' : 'todo';
        return (
          <li
            key={step}
            className={cn(
              'inline-flex items-center gap-2 whitespace-nowrap',
              // Dash between the steps.
              index > 0 && 'before:mr-2 before:h-px before:w-4 before:bg-line',
              state === 'current' && 'font-medium text-fg-heading',
              state === 'done' && 'text-fg-muted',
              state === 'todo' && 'text-fg-subtle',
            )}
            aria-current={state === 'current' ? 'step' : undefined}
          >
            {state === 'current' ? (
              <Spinner size="sm" />
            ) : (
              <span
                className={cn(
                  'grid size-3.5 place-items-center rounded-full border',
                  state === 'done' ? 'border-positive bg-positive text-fg-on-action' : 'border-line-strong',
                )}
              >
                {state === 'done' && <Check size={10} strokeWidth={3} />}
              </span>
            )}
            {PHASE_LABELS[step]}
          </li>
        );
      })}
    </ol>
  );
}
