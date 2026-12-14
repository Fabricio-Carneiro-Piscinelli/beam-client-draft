/** Runs the agent (Claude Agent SDK) inside a draft's workspace. */
import path from 'node:path';
import { query, type HookCallback, type Options, type SDKMessage } from '@anthropic-ai/claude-agent-sdk';
import type { Settings } from '../../config/env.ts';
import { checkCommand, checkRead, checkWrite } from './agent.policy.ts';
import { SYSTEM_PROMPT_APPEND } from './agent.prompts.ts';
import { AgentError, type AgentRunInput, type AgentRunner } from './agent.types.ts';

const WRITE_TOOLS = ['Write', 'Edit'];
const READ_TOOLS = ['Read', 'Glob', 'Grep'];
const TOOLS = [...READ_TOOLS, ...WRITE_TOOLS, 'Bash'];

function deny(reason: string) {
  return {
    hookSpecificOutput: {
      hookEventName: 'PreToolUse' as const,
      permissionDecision: 'deny' as const,
      permissionDecisionReason: reason,
    },
  };
}

function field(input: unknown, name: string): string | undefined {
  const value = (input as Record<string, unknown> | null)?.[name];
  return typeof value === 'string' ? value : undefined;
}

/** Chat activity line for the tools that change something. */
function describeTool(name: string, input: unknown, workspace: string): string | null {
  const file = field(input, 'file_path');
  if ((name === 'Write' || name === 'Edit') && file) {
    return `Edited ${path.relative(workspace, path.resolve(workspace, file))}`;
  }
  if (name === 'Bash') return `$ ${field(input, 'command') ?? ''}`;
  return null;
}

export class ClaudeAgentRunner implements AgentRunner {
  private readonly settings: Settings;

  constructor(settings: Settings) {
    this.settings = settings;
  }

  async run({ workspace, prompt, sessionId, context, emit, signal }: AgentRunInput): Promise<string | null> {
    const guardFiles: HookCallback = async (input) => {
      if (input.hook_event_name !== 'PreToolUse') return {};
      const reason = WRITE_TOOLS.includes(input.tool_name)
        ? checkWrite(field(input.tool_input, 'file_path') ?? '', workspace)
        : checkRead(field(input.tool_input, 'file_path') ?? field(input.tool_input, 'path'), workspace);
      return reason ? deny(reason) : {};
    };
    const guardBash: HookCallback = async (input) => {
      if (input.hook_event_name !== 'PreToolUse') return {};
      const reason = checkCommand(field(input.tool_input, 'command') ?? '');
      return reason ? deny(reason) : {};
    };

    const abortController = new AbortController();
    const onAbort = () => abortController.abort();
    signal.addEventListener('abort', onAbort, { once: true });

    const options: Options = {
      cwd: workspace,
      model: this.settings.agentModel,
      effort: this.settings.agentEffort,
      maxTurns: this.settings.agentMaxTurns,
      maxBudgetUsd: this.settings.agentMaxBudgetUsd,
      systemPrompt: { type: 'preset', preset: 'claude_code', append: `${SYSTEM_PROMPT_APPEND}\n\n${context}` },
      // Loads the template's CLAUDE.md (which points to AGENTS.md).
      settingSources: ['project'],
      tools: TOOLS,
      allowedTools: TOOLS,
      permissionMode: 'acceptEdits',
      // env replaces the process env: pass on what is needed and keep conversations in the data volume.
      env: {
        ...process.env,
        CLAUDE_CONFIG_DIR: this.settings.agentConfigDir,
        CLAUDE_AGENT_SDK_CLIENT_APP: 'beam-client-draft/0.1.0',
      },
      abortController,
      hooks: {
        PreToolUse: [
          { matcher: [...READ_TOOLS, ...WRITE_TOOLS].join('|'), hooks: [guardFiles], onFailure: 'block' },
          { matcher: 'Bash', hooks: [guardBash], onFailure: 'block' },
        ],
      },
    };

    let currentSession = sessionId;
    let receivedReply = false;

    const consume = async (runOptions: Options): Promise<void> => {
      for await (const message of query({ prompt, options: runOptions }) as AsyncIterable<SDKMessage>) {
        if (message.type === 'system' && message.subtype === 'init') {
          currentSession = message.session_id;
        } else if (message.type === 'assistant' && message.parent_tool_use_id === null) {
          receivedReply = true;
          for (const block of message.message.content) {
            if (block.type === 'text' && block.text.trim()) {
              await emit('agent', block.text.trim());
            } else if (block.type === 'tool_use') {
              const activity = describeTool(block.name, block.input, workspace);
              if (activity) await emit('activity', activity);
            }
          }
        } else if (message.type === 'result') {
          currentSession = message.session_id;
          if (message.subtype !== 'success') {
            const detail = message.errors.filter(Boolean).join(' ') || message.subtype;
            throw new AgentError(`The agent stopped with an error (${detail}).`, currentSession);
          }
        }
      }
    };

    try {
      try {
        await consume({ ...options, resume: sessionId ?? undefined });
      } catch (error) {
        // Resuming a conversation that no longer exists (history deleted) fails before any
        // reply. In that case the request runs in a new conversation.
        if (!sessionId || receivedReply || signal.aborted) throw error;
        await emit(
          'activity',
          'The previous conversation history no longer exists: the agent started a new conversation and will reread the draft.',
        );
        currentSession = null;
        await consume(options);
      }
    } catch (error) {
      if (error instanceof AgentError) throw error;
      if (signal.aborted) throw new AgentError('Run interrupted: the server is shutting down.', currentSession);
      const message = error instanceof Error ? error.message : String(error);
      throw new AgentError(`Failed to run the agent: ${message}`, currentSession);
    } finally {
      signal.removeEventListener('abort', onAbort);
    }
    return currentSession;
  }
}
