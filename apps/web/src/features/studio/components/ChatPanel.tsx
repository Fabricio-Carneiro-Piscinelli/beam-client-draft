import { Fragment, useEffect, useMemo, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Draft, Message } from '@beam/contracts';
import { Banner, EmptyState, Spinner } from '@beam/ds';
import { MessageSquareText } from '@beam/ds/icons';
import { isBusy } from '../../drafts/queries';
import { useSendMessage } from '../hooks';
import { messagesQuery } from '../queries';
import { Composer } from './Composer';
import { ActivityGroup, AgentMessage, UserMessage } from './MessageItem';

type Block = { kind: 'message'; message: Message } | { kind: 'activity'; key: string; messages: Message[] };

/** Groups consecutive activities into one block. */
function toBlocks(messages: Message[]): Block[] {
  const blocks: Block[] = [];
  for (const message of messages) {
    const last = blocks.at(-1);
    if (message.role !== 'activity') blocks.push({ kind: 'message', message });
    else if (last?.kind === 'activity') last.messages.push(message);
    else blocks.push({ kind: 'activity', key: message.id, messages: [message] });
  }
  return blocks;
}

export function ChatPanel({ draft, agentConfigured }: { draft: Draft; agentConfigured: boolean }) {
  const busy = isBusy(draft);
  const messages = useQuery(messagesQuery(draft.id, busy));
  const send = useSendMessage(draft.id);
  const blocks = useMemo(() => toBlocks(messages.data ?? []), [messages.data]);
  const scroller = useRef<HTMLDivElement>(null);
  const count = messages.data?.length ?? 0;

  // Scrolls down to the last message when something new arrives.
  useEffect(() => {
    const element = scroller.current;
    if (element) element.scrollTo({ top: element.scrollHeight, behavior: count > 0 ? 'smooth' : 'auto' });
  }, [count, busy]);

  const disabledReason = !agentConfigured
    ? 'The agent is not configured: set ANTHROPIC_API_KEY in the API .env.'
    : draft.status === 'provisioning'
      ? 'Setting up the draft…'
      : draft.status === 'working'
        ? 'The agent is working. You can reply when it finishes.'
        : undefined;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto p-5" ref={scroller}>
        {messages.isPending ? (
          <div className="flex justify-center p-10 text-fg-muted">
            <Spinner label="Loading conversation" />
          </div>
        ) : messages.error ? (
          <Banner tone="negative" title="Could not load the conversation">
            {messages.error.message}
          </Banner>
        ) : blocks.length === 0 ? (
          <EmptyState
            plain
            icon={MessageSquareText}
            title="Tell us what the client needs"
            description="Who uses it, what task they want to get done, what data shows up and what happens at each step. The agent designs the screens with the Beam Design System and writes down the scope."
          />
        ) : (
          <div className="flex flex-col gap-4">
            {blocks.map((block) => (
              <Fragment key={block.kind === 'message' ? block.message.id : block.key}>
                {block.kind === 'activity' ? (
                  <ActivityGroup messages={block.messages} />
                ) : block.message.role === 'user' ? (
                  <UserMessage draftId={draft.id} message={block.message} />
                ) : (
                  <AgentMessage message={block.message} />
                )}
              </Fragment>
            ))}
            {draft.status === 'working' && (
              <div className="inline-flex items-center gap-2 text-sm text-fg-muted">
                <Spinner size="sm" /> The agent is working…
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3 border-t border-line-subtle px-5 pt-3 pb-4">
        {draft.status === 'error' && draft.errorMessage && (
          <Banner tone="negative" title="The last run failed">
            {draft.errorMessage} Send a new message to try again.
          </Banner>
        )}
        {send.error && (
          <Banner tone="negative" onDismiss={() => send.reset()} dismissLabel="Close">
            {send.error.message}
          </Banner>
        )}
        <Composer
          draftId={draft.id}
          onSend={(body) => send.mutateAsync(body)}
          sending={send.isPending}
          disabled={busy || !agentConfigured}
          disabledReason={disabledReason}
        />
      </div>
    </div>
  );
}
