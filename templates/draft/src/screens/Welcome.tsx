import { BeamLogo, Text } from '@beam/ds';

/** Placeholder screen of a newly created draft. Remove it from the registry once there are real screens. */
export function Welcome() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-10 text-center">
      <BeamLogo height={24} />
      <Text size="lg" tone="heading" weight="semibold">
        Your draft is ready
      </Text>
      <Text tone="muted" className="max-w-[46ch]">
        Describe what you need in the chat. The screens show up here, navigable, built with the Beam Design System.
      </Text>
    </div>
  );
}
