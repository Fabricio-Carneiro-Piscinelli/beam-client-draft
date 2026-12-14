// Registry of the draft screens, in the order they appear in the prototype.
// Every new screen goes here. The first one is the preview start screen.
import type { ScreenDefinition } from '../shell';
import { Welcome } from './Welcome';

export const screens: ScreenDefinition[] = [
  {
    id: 'welcome',
    title: 'Home',
    description: 'Placeholder screen: goes away when the agent creates the draft screens.',
    component: Welcome,
    frame: 'none',
  },
];
