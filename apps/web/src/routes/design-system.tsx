import { createFileRoute, stripSearchParams } from '@tanstack/react-router';
import { z } from 'zod';
import { DesignSystemPage } from '../features/design-system/DesignSystemPage';
import { DS_SECTIONS } from '../features/design-system/search';

const search = z.object({
  section: z.enum(DS_SECTIONS).default('components').catch('components'),
});

export const Route = createFileRoute('/design-system')({
  validateSearch: search,
  search: { middlewares: [stripSearchParams({ section: 'components' })] },
  component: DesignSystemPage,
});
