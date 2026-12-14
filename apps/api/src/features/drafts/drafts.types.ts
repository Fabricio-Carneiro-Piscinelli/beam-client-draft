import type { Draft } from '@beam/contracts';

/** What is persisted. The extra fields never leave the API. */
export interface DraftRecord extends Draft {
  workspace: string;
  /** The agent's conversation, resumed on every message. */
  sessionId: string | null;
}

export function toDraft(record: DraftRecord): Draft {
  const { workspace: _workspace, sessionId: _sessionId, ...draft } = record;
  return draft;
}
