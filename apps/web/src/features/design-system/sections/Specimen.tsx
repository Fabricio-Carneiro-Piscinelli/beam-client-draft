import type { ReactNode } from 'react';
import { Card, Code, Text } from '@beam/ds';

/** Showcase block: component name, how to use it and the live example. */
export function Specimen({ title, usage, children }: { title: string; usage?: string; children: ReactNode }) {
  return (
    <Card title={title} meta={usage && <Code>{usage}</Code>} padding="lg">
      <div className="flex flex-col gap-4">{children}</div>
    </Card>
  );
}

export function SectionTitle({ children, description }: { children: ReactNode; description?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className="text-xl font-semibold text-fg-heading">{children}</h2>
      {description && <Text tone="muted">{description}</Text>}
    </div>
  );
}
