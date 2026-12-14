import { Link, Outlet, useMatchRoute, useMatches } from '@tanstack/react-router';
import type { LucideIcon } from '@beam/ds/icons';
import { AppShell, BeamLogoSimple, Icon, Rail, railItemClasses } from '@beam/ds';
import { FileStack, Palette } from '@beam/ds/icons';

function RailLink({ to, icon, label, active }: { to: '/' | '/design-system'; icon: LucideIcon; label: string; active: boolean }) {
  return (
    <Link to={to} className={railItemClasses(active)} aria-label={label} title={label} aria-current={active ? 'page' : undefined}>
      <Icon icon={icon} size={20} tone="inherit" />
    </Link>
  );
}

export function AppLayout() {
  const matchRoute = useMatchRoute();
  const flush = useMatches({ select: (matches) => matches.some((match) => match.staticData.layout === 'flush') });
  const inDesignSystem = Boolean(matchRoute({ to: '/design-system' }));

  return (
    <AppShell
      flush={flush}
      rail={
        <Rail label="Main navigation" logo={<BeamLogoSimple tone="blue" height={16} aria-label="Beam" />}>
          <RailLink to="/" icon={FileStack} label="Drafts" active={!inDesignSystem} />
          <RailLink to="/design-system" icon={Palette} label="Design System" active={inDesignSystem} />
        </Rail>
      }
    >
      <Outlet />
    </AppShell>
  );
}
