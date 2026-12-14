import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { isTimeZone, parseDates, parseHours, type Agenda } from '../features/scheduling/agenda.ts';

/** Monorepo root (apps/api/src/config → ../../../..). Relative paths in the .env start here. */
export const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'] as const;

const schema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  HOST: z.string().min(1).default('127.0.0.1'),
  DATA_DIR: z.string().min(1).default('data'),
  TEMPLATE_DIR: z.string().min(1).default('templates/draft'),
  DS_DOCS_FILE: z.string().min(1).default('packages/beam-ds/docs/components.md'),
  RUNTIME_NODE_MODULES: z.string().min(1).default('node_modules'),
  WEB_DIST_DIR: z.string().min(1).default('apps/web/dist'),
  CORS_ORIGINS: z.string().default(''),
  ANTHROPIC_API_KEY: z.string().optional(),
  AGENT_MODEL: z.string().min(1).default('claude-opus-5-5'),
  // Claude Opus 5.5 defaults to medium; building several screens is agentic work, so high.
  AGENT_EFFORT: z.enum(EFFORTS).default('high'),
  AGENT_MAX_TURNS: z.coerce.number().int().positive().default(60),
  AGENT_FIX_ATTEMPTS: z.coerce.number().int().min(0).default(2),
  // Spend cap per agent run, in dollars. Empty = no cap.
  AGENT_MAX_BUDGET_USD: z.coerce.number().positive().optional(),
  COMMAND_TIMEOUT_SECONDS: z.coerce.number().int().positive().default(180),
  // Public address of the Studio, for the links in notifications and invites. Empty = no links.
  PUBLIC_URL: z.url().optional(),
  // Calendar for calls with the Beam team.
  SCHEDULING_TIMEZONE: z.string().default('America/Sao_Paulo').refine(isTimeZone, 'unknown time zone'),
  SCHEDULING_HOURS: z
    .string()
    .default('09:00-12:00,14:00-18:00')
    .transform((value, context) => {
      const windows = parseHours(value);
      if (!windows) {
        context.addIssue({ code: 'custom', message: 'use comma-separated HH:MM-HH:MM windows that do not overlap' });
        return z.NEVER;
      }
      return windows;
    }),
  SCHEDULING_SLOT_MINUTES: z.coerce.number().int().min(15).max(240).default(30),
  SCHEDULING_DAYS_AHEAD: z.coerce.number().int().min(1).max(90).default(14),
  SCHEDULING_MIN_NOTICE_HOURS: z.coerce.number().int().min(0).max(720).default(24),
  SCHEDULING_CLOSED_DATES: z
    .string()
    .default('')
    .transform((value, context) => {
      const dates = parseDates(value);
      if (!dates) {
        context.addIssue({ code: 'custom', message: 'use comma-separated YYYY-MM-DD dates' });
        return z.NEVER;
      }
      return dates;
    }),
  // Fixed meeting room (Meet, Teams, Zoom). Goes in the invite and on the confirmation screen.
  SCHEDULING_MEETING_URL: z.url().optional(),
  // Receives a JSON POST (with a "text" field, accepted by Slack and Teams) for every call booked or canceled.
  SCHEDULING_WEBHOOK_URL: z.url().optional(),
});

export type AgentEffort = (typeof EFFORTS)[number];

export interface Settings {
  port: number;
  host: string;
  dataDir: string;
  workspacesDir: string;
  previewsDir: string;
  stateFile: string;
  /** Where Claude Code keeps conversations: in the data volume, so `resume` survives restarts. */
  agentConfigDir: string;
  templateDir: string;
  dsDocsFile: string;
  /** node_modules with react, @beam/ds and typescript: each workspace points to it through a symlink. */
  runtimeNodeModules: string;
  webDistDir: string;
  corsOrigins: string[];
  agentConfigured: boolean;
  agentModel: string;
  agentEffort: AgentEffort;
  agentMaxTurns: number;
  agentFixAttempts: number;
  agentMaxBudgetUsd: number | undefined;
  commandTimeoutMs: number;
  /** No trailing slash. null = notifications carry no links. */
  publicUrl: string | null;
  /** Publications: the brief as it was when published. */
  publicationsDir: string;
  scheduling: SchedulingSettings;
}

export interface SchedulingSettings extends Agenda {
  meetingUrl: string | null;
  webhookUrl: string | null;
}

const fromRoot = (value: string) => path.resolve(ROOT_DIR, value);

export function loadSettings(env: NodeJS.ProcessEnv = process.env): Settings {
  // Empty variables in the .env count as missing (they use the default).
  const present = Object.fromEntries(Object.entries(env).filter(([, value]) => value !== undefined && value !== ''));
  const parsed = schema.safeParse(present);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ');
    throw new Error(`Invalid configuration: ${problems}`);
  }
  const values = parsed.data;
  const dataDir = fromRoot(values.DATA_DIR);
  return {
    port: values.PORT,
    host: values.HOST,
    dataDir,
    workspacesDir: path.join(dataDir, 'workspaces'),
    previewsDir: path.join(dataDir, 'previews'),
    stateFile: path.join(dataDir, 'state.json'),
    publicationsDir: path.join(dataDir, 'publications'),
    agentConfigDir: path.join(dataDir, 'agent-sessions'),
    templateDir: fromRoot(values.TEMPLATE_DIR),
    dsDocsFile: fromRoot(values.DS_DOCS_FILE),
    runtimeNodeModules: fromRoot(values.RUNTIME_NODE_MODULES),
    webDistDir: fromRoot(values.WEB_DIST_DIR),
    corsOrigins: values.CORS_ORIGINS.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    agentConfigured: Boolean(values.ANTHROPIC_API_KEY),
    agentModel: values.AGENT_MODEL,
    agentEffort: values.AGENT_EFFORT,
    agentMaxTurns: values.AGENT_MAX_TURNS,
    agentFixAttempts: values.AGENT_FIX_ATTEMPTS,
    agentMaxBudgetUsd: values.AGENT_MAX_BUDGET_USD,
    commandTimeoutMs: values.COMMAND_TIMEOUT_SECONDS * 1000,
    publicUrl: values.PUBLIC_URL?.replace(/\/+$/, '') ?? null,
    scheduling: {
      timeZone: values.SCHEDULING_TIMEZONE,
      windows: values.SCHEDULING_HOURS,
      slotMinutes: values.SCHEDULING_SLOT_MINUTES,
      daysAhead: values.SCHEDULING_DAYS_AHEAD,
      minNoticeHours: values.SCHEDULING_MIN_NOTICE_HOURS,
      closedDates: values.SCHEDULING_CLOSED_DATES,
      meetingUrl: values.SCHEDULING_MEETING_URL ?? null,
      webhookUrl: values.SCHEDULING_WEBHOOK_URL ?? null,
    },
  };
}
