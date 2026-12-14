/** State in a JSON file. Enough for a single replica with a persistent volume. */
import type { AttachmentInfo, Message, MessageRole } from '@beam/contracts';
import { Mutex, readJson, writeJsonAtomic } from '../../shared/json-file.ts';
import { nowIso, uuid } from '../../shared/ids.ts';
import type { DraftRecord } from './drafts.types.ts';

interface State {
  drafts: Record<string, DraftRecord>;
  messages: Record<string, Message[]>;
}

export class DraftStore {
  private readonly file: string;
  private readonly mutex = new Mutex();
  private state: State;

  private constructor(file: string, state: State) {
    this.file = file;
    this.state = state;
  }

  static async open(file: string): Promise<DraftStore> {
    const saved = await readJson<State>(file);
    // Drafts saved before publishing existed lack its fields.
    const drafts = Object.fromEntries(
      Object.entries(saved?.drafts ?? {}).map(([id, draft]) => [
        id,
        { ...draft, publication: draft.publication ?? null, meeting: draft.meeting ?? null },
      ]),
    );
    return new DraftStore(file, { drafts, messages: saved?.messages ?? {} });
  }

  list(): DraftRecord[] {
    return Object.values(this.state.drafts).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  get(id: string): DraftRecord | undefined {
    return this.state.drafts[id];
  }

  save(record: DraftRecord): Promise<DraftRecord> {
    return this.mutex.run(async () => {
      this.state.drafts[record.id] = record;
      await this.flush();
      return record;
    });
  }

  update(id: string, changes: Partial<Omit<DraftRecord, 'id' | 'createdAt'>>): Promise<DraftRecord> {
    return this.mutex.run(async () => {
      const current = this.state.drafts[id];
      if (!current) throw new Error(`Draft ${id} does not exist.`);
      const updated = { ...current, ...changes, updatedAt: nowIso() };
      this.state.drafts[id] = updated;
      await this.flush();
      return updated;
    });
  }

  listMessages(id: string): Message[] {
    return [...(this.state.messages[id] ?? [])];
  }

  addMessage(id: string, role: MessageRole, content: string, attachments: AttachmentInfo[] = []): Promise<Message> {
    const message: Message = { id: uuid(), role, content, createdAt: nowIso(), attachments };
    return this.mutex.run(async () => {
      (this.state.messages[id] ??= []).push(message);
      await this.flush();
      return message;
    });
  }

  private flush(): Promise<void> {
    return writeJsonAtomic(this.file, this.state);
  }
}
