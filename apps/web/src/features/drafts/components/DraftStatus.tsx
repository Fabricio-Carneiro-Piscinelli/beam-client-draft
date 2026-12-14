import type { Draft, DraftPhase } from '@beam/contracts';
import { Status } from '@beam/ds';

export const PHASE_LABELS: Record<DraftPhase, string> = {
  workspace: 'Setting up the draft',
  generating: 'Agent designing',
  checks: 'Checking',
  preview: 'Publishing the preview',
};

/** Draft state in the product's vocabulary. */
export function DraftStatus({ draft }: { draft: Pick<Draft, 'status' | 'phase'> }) {
  switch (draft.status) {
    case 'provisioning':
      return <Status tone="info">Setting up</Status>;
    case 'working':
      return <Status tone="info">{draft.phase ? PHASE_LABELS[draft.phase] : 'Working'}</Status>;
    case 'error':
      return <Status tone="negative">Error</Status>;
    case 'ready':
      return <Status tone="positive">Ready</Status>;
  }
}
