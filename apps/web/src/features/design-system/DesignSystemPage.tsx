import { getRouteApi } from '@tanstack/react-router';
import { Badge, PageHeader, Tabs } from '@beam/ds';
import { Components } from './sections/Components';
import { Foundations } from './sections/Foundations';
import type { DsSection } from './search';

const route = getRouteApi('/design-system');

/** The @beam/ds showcase: what the agent has available to design the screens. */
export function DesignSystemPage() {
  const { section } = route.useSearch();
  const navigate = route.useNavigate();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={
          <>
            Beam Design System <Badge tone="neutral">2.0</Badge>
          </>
        }
        subtitle="Tokens and components extracted from beamdynamics.io, as a Tailwind CSS theme. The agent builds the draft screens with these alone; the catalog it reads is in packages/beam-ds/docs/components.md."
      />
      <Tabs<DsSection>
        label="Sections"
        value={section}
        onChange={(next) => void navigate({ search: { section: next }, replace: true })}
        items={[
          { id: 'components', label: 'Components' },
          { id: 'foundations', label: 'Foundations' },
        ]}
      />
      {section === 'components' ? <Components /> : <Foundations />}
    </div>
  );
}
