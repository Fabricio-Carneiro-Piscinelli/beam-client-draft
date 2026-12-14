import { useState } from 'react';
import type { AttachmentInfo, Message } from '@beam/contracts';
import { Icon, Link, Tag, TagList, Text } from '@beam/ds';
import {
  CircleAlert,
  CircleCheck,
  Eye,
  FileImage,
  FilePen,
  FileText,
  Info,
  Sparkles,
  Terminal,
  type LucideIcon,
} from '@beam/ds/icons';
import { formatTime } from '../../../shared/lib/format';
import { Markdown } from '../../../shared/ui/Markdown';
import { uploadUrl } from '../api';

/** Sketch thumbnail, which opens the full image in a new tab. */
function SketchThumbnail({ draftId, file }: { draftId: string; file: AttachmentInfo }) {
  const sketch = file.sketch!;
  const count = sketch.regions.length;
  const src = uploadUrl(draftId, file.path);
  return (
    <a href={src} target="_blank" rel="noopener noreferrer" className="group flex flex-col gap-1" title="Open the sketch">
      <img
        src={src}
        alt={`Sketch${sketch.screen ? ` on "${sketch.screen.title}"` : ''}`}
        loading="lazy"
        className="max-h-44 w-full rounded-md border border-blue-200 bg-surface object-cover object-top group-hover:border-action"
      />
      <Text as="span" size="xs" tone="muted">
        Sketch{sketch.screen ? ` on "${sketch.screen.title}"` : ''} · {count === 1 ? '1 area' : `${count} areas`}
      </Text>
    </a>
  );
}

export function UserMessage({ draftId, message }: { draftId: string; message: Message }) {
  const sketches = message.attachments.filter((file) => file.sketch);
  const files = message.attachments.filter((file) => !file.sketch);
  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex max-w-[88%] flex-col gap-2 rounded-lg rounded-br-sm bg-blue-50 px-3 py-2 text-fg-heading">
        {sketches.map((file) => (
          <SketchThumbnail key={file.path} draftId={draftId} file={file} />
        ))}
        {message.content && <p className="whitespace-pre-wrap wrap-anywhere">{message.content}</p>}
        {files.length > 0 && (
          <TagList>
            {files.map((file) => (
              <Tag key={file.path} icon={file.contentType.startsWith('image/') ? FileImage : FileText}>
                {file.name}
              </Tag>
            ))}
          </TagList>
        )}
      </div>
      <Text as="span" size="xs" tone="subtle">
        {formatTime(message.createdAt)}
      </Text>
    </div>
  );
}

export function AgentMessage({ message }: { message: Message }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid size-7 flex-none place-items-center rounded-full bg-headbar text-fg-on-action" aria-hidden>
        <Sparkles size={14} />
      </span>
      <div className="flex min-w-0 flex-col gap-1 pt-[3px]">
        <Markdown>{message.content}</Markdown>
        <Text as="span" size="xs" tone="subtle">
          {formatTime(message.createdAt)}
        </Text>
      </div>
    </div>
  );
}

function activityIcon(content: string): { icon: LucideIcon; tone: 'muted' | 'positive' | 'warning' | 'action' } {
  if (content.startsWith('Edited ')) return { icon: FilePen, tone: 'muted' };
  if (content.startsWith('$ ')) return { icon: Terminal, tone: 'muted' };
  if (content.startsWith('Checks:')) {
    return content.includes('failed') ? { icon: CircleAlert, tone: 'warning' } : { icon: CircleCheck, tone: 'positive' };
  }
  if (content.startsWith('Preview updated')) return { icon: Eye, tone: 'action' };
  return { icon: Info, tone: 'muted' };
}

const VISIBLE_ACTIVITY = 4;

/** Consecutive agent activities (edited files, commands, checks) in a compact block. */
export function ActivityGroup({ messages }: { messages: Message[] }) {
  const [expanded, setExpanded] = useState(false);
  const hidden = expanded ? 0 : Math.max(0, messages.length - VISIBLE_ACTIVITY);
  const visible = messages.slice(hidden);

  return (
    <ul className="flex flex-col gap-1 rounded-md bg-surface-canvas px-3 py-2 text-sm text-fg-muted">
      {hidden > 0 && (
        <li>
          <Link onClick={() => setExpanded(true)}>Show {hidden} earlier activities</Link>
        </li>
      )}
      {visible.map((message) => {
        const { icon, tone } = activityIcon(message.content);
        const command = message.content.startsWith('$ ');
        return (
          <li key={message.id} className="flex min-w-0 items-start gap-2">
            <Icon icon={icon} size={14} tone={tone} className="mt-[3px]" />
            <span className={command ? 'min-w-0 truncate font-mono text-xs' : 'min-w-0 wrap-anywhere'}>{message.content}</span>
          </li>
        );
      })}
    </ul>
  );
}
