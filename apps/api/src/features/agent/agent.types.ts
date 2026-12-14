import type { MessageRole } from '@beam/contracts';

/** Posts a message to the draft chat while the agent works. */
export type Emit = (role: MessageRole, content: string) => Promise<void>;

export interface AgentRunInput {
  workspace: string;
  prompt: string;
  /** The agent's previous conversation in this draft; null starts a new one. */
  sessionId: string | null;
  /** Draft context (name, client), appended to the system prompt. */
  context: string;
  emit: Emit;
  signal: AbortSignal;
}

export interface AgentRunner {
  /** Runs the agent in the workspace and returns the conversation id, to resume on the next message. */
  run(input: AgentRunInput): Promise<string | null>;
}

export class AgentError extends Error {
  override name = 'AgentError';
  readonly sessionId: string | null;

  constructor(message: string, sessionId: string | null) {
    super(message);
    this.sessionId = sessionId;
  }
}
