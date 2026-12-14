import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Draft } from '@beam/contracts';
import { Banner, Button, Spinner, Text } from '@beam/ds';
import { Check, Copy, Download } from '@beam/ds/icons';
import { fromNow } from '../../../shared/lib/format';
import { Markdown } from '../../../shared/ui/Markdown';
import { isBusy } from '../../drafts/queries';
import { briefQuery } from '../queries';

function slug(name: string): string {
  return (
    name
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'draft'
  );
}

/** The BRIEF.md the agent keeps: the scope the Beam team uses to build. */
export function BriefPane({ draft }: { draft: Draft }) {
  const brief = useQuery(briefQuery(draft.id, isBusy(draft)));
  const [copied, setCopied] = useState(false);

  if (brief.isPending) {
    return (
      <div className="flex justify-center p-12 text-fg-muted">
        <Spinner label="Loading scope" />
      </div>
    );
  }
  if (brief.error) {
    return (
      <div className="min-h-0 flex-1 overflow-y-auto px-8 py-6">
        <Banner tone="negative" title="Could not load the scope">
          {brief.error.message}
        </Banner>
      </div>
    );
  }

  const content = brief.data.content;
  const copy = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([content], { type: 'text/markdown;charset=utf-8' }));
    const link = Object.assign(document.createElement('a'), { href: url, download: `${slug(draft.name)}-scope.md` });
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-8 py-6">
      <article className="mx-auto flex max-w-205 flex-col gap-5 rounded-lg border border-line-subtle bg-surface px-8 py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Text size="sm" tone="subtle">
            {brief.data.updatedAt ? `Updated ${fromNow(brief.data.updatedAt)}` : 'The agent fills in this scope during the conversation.'}
          </Text>
          <div className="flex items-center gap-2">
            <Button size="sm" icon={copied ? Check : Copy} onClick={() => void copy()}>
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <Button size="sm" icon={Download} onClick={download}>
              Download .md
            </Button>
          </div>
        </div>
        <Markdown>{content}</Markdown>
      </article>
    </div>
  );
}
