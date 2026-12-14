// Preview frame: prototype bar + Beam app. Managed by the Studio: do not edit.
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AppShell, BeamLogo, EmptyState, Rail, RailItem, Text } from '@beam/ds';
import { ChevronLeft, ChevronRight, TriangleAlert } from '@beam/ds/icons';
import { PrototypeProvider, usePrototype, type ScreenDefinition } from './prototype';
import { StudioBridge } from './studio-bridge';

const NAV_BUTTON =
  'grid size-7 cursor-pointer place-items-center rounded-md border border-white/20 text-white transition-colors hover:bg-white/10';

function PrototypeBar() {
  const { screens, current, go } = usePrototype();
  const index = current ? screens.indexOf(current) : -1;
  const step = (delta: number) => {
    const next = screens[(index + delta + screens.length) % screens.length];
    if (next) go(next.id);
  };
  return (
    <div className="flex h-11 flex-none items-center gap-3 bg-void px-4 text-sm text-on-dark" role="banner">
      <BeamLogo tone="white" height={13} />
      <span className="text-on-dark-muted">Draft</span>
      <select
        aria-label="Screen"
        className="h-7 max-w-70 cursor-pointer rounded-md border border-white/20 bg-white/5 px-2 text-sm text-white"
        value={current?.id ?? ''}
        onChange={(event) => go(event.target.value)}
      >
        {screens.map((screen, position) => (
          <option key={screen.id} value={screen.id} className="text-black">
            {position + 1}. {screen.title}
          </option>
        ))}
      </select>
      <button type="button" className={NAV_BUTTON} aria-label="Previous screen" onClick={() => step(-1)}>
        <ChevronLeft size={14} />
      </button>
      <button type="button" className={NAV_BUTTON} aria-label="Next screen" onClick={() => step(1)}>
        <ChevronRight size={14} />
      </button>
      <span className="min-w-0 flex-1 truncate text-on-dark-muted" title={current?.description}>
        {current?.description}
      </span>
      <span className="text-on-dark-muted">
        {index + 1}/{screens.length}
      </span>
    </div>
  );
}

class ScreenErrorBoundary extends Component<{ screenId: string; children: ReactNode }, { error: Error | null }> {
  override state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  override componentDidUpdate(previous: { screenId: string }) {
    if (previous.screenId !== this.props.screenId && this.state.error) this.setState({ error: null });
  }

  override render() {
    if (this.state.error) {
      return (
        <EmptyState
          icon={TriangleAlert}
          title="This screen failed to render"
          description={<Text mono size="sm">{this.state.error.message}</Text>}
        />
      );
    }
    return this.props.children;
  }
}

function CurrentScreen() {
  const { screens, current, go } = usePrototype();
  if (!current) {
    return <EmptyState title="No screens yet" description="The agent has not created any screen for this draft." />;
  }
  const Screen = current.component;
  const content = (
    <ScreenErrorBoundary screenId={current.id}>
      <Screen key={current.id} />
    </ScreenErrorBoundary>
  );
  if (current.frame === 'none') return <div className="h-full overflow-auto">{content}</div>;

  const railScreens = screens.filter((screen) => screen.rail);
  const activeRail = current.rail ? current.id : current.railParent;
  return (
    <AppShell
      rail={
        railScreens.length > 0 ? (
          <Rail>
            {railScreens.map((screen) => (
              <RailItem
                key={screen.id}
                icon={screen.rail!.icon}
                label={screen.rail!.label}
                active={screen.id === activeRail}
                onClick={() => go(screen.id)}
              />
            ))}
          </Rail>
        ) : undefined
      }
    >
      {content}
    </AppShell>
  );
}

export function PreviewShell({ screens }: { screens: ScreenDefinition[] }) {
  return (
    <PrototypeProvider screens={screens}>
      <StudioBridge />
      <div className="flex h-full flex-col">
        <PrototypeBar />
        <div className="min-h-0 flex-1">
          <CurrentScreen />
        </div>
      </div>
    </PrototypeProvider>
  );
}
