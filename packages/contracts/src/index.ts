/**
 * HTTP contract between the front end (apps/web) and the API (apps/api). Types only: nothing here ends up in the bundle.
 */

/** provisioning: setting up the workspace. working: the agent is running. */
export type DraftStatus = 'provisioning' | 'ready' | 'working' | 'error';

/** Step in progress, for the Studio progress bar. null = nothing running. */
export type DraftPhase = 'workspace' | 'generating' | 'checks' | 'preview';

export type MessageRole = 'user' | 'agent' | 'activity';

export interface Draft {
  id: string;
  name: string;
  /** Company or team that asked for the draft. */
  client: string | null;
  status: DraftStatus;
  phase: DraftPhase | null;
  /** Typecheck and build from the last agent run. null = not run yet. */
  checksPassed: boolean | null;
  /** Changes with every published preview; the front end uses it to reload the iframe. null = no preview. */
  previewVersion: string | null;
  errorMessage: string | null;
  /** Version delivered to Beam. The agent can keep changing the screens: the publication does not change. null = never published. */
  publication: Publication | null;
  /** Call booked with the Beam team. null = none (or canceled). */
  meeting: Meeting | null;
  createdAt: string;
  updatedAt: string;
}

export interface Publication {
  /** Preview version frozen when publishing. */
  version: string;
  publishedAt: string;
}

export interface MeetingContact {
  name: string;
  email: string;
  phone: string | null;
}

export interface Meeting {
  /** Start and end in ISO 8601 (UTC). The front end shows them in the viewer's time zone. */
  start: string;
  end: string;
  /** Time zone of the Beam calendar (SCHEDULING_TIMEZONE). */
  timeZone: string;
  contact: MeetingContact;
  /** What the client wants to discuss. */
  notes: string | null;
  /** Fixed meeting room (SCHEDULING_MEETING_URL), when configured. */
  joinUrl: string | null;
  scheduledAt: string;
}

/** Publishes the current preview version and books (or reschedules) the call. */
export interface PublishRequest {
  /** Start of one of the slots from GET /scheduling/slots. */
  slot: string;
  contact: { name: string; email: string; phone?: string };
  notes?: string;
}

/** Free slots in the Beam calendar. */
export interface SchedulingSlots {
  timeZone: string;
  durationMinutes: number;
  /** Start times in ISO 8601 (UTC), in order. */
  slots: string[];
}

/** What Beam receives: the draft and the brief as they were when published. */
export interface PublishedDraft {
  draft: Draft;
  brief: Brief;
}

export interface AttachmentInfo {
  name: string;
  contentType: string;
  /** Relative to the workspace, where the agent reads the file. */
  path: string;
  /** Present when the attachment is a sketch drawn over the preview. */
  sketch?: SketchInfo;
}

/** Continuous area of a sketch. The numbers appear on the image so the client can refer to them ("in 1, a chart"). */
export interface SketchRegion {
  number: number;
  /** Position and size as a % of the visible screen area (0 to 100). */
  x: number;
  y: number;
  width: number;
  height: number;
  /** What is under the sketch, read from the preview itself: 'button "Save"', 'heading "Assets"'. */
  anchors: string[];
}

export interface SketchInfo {
  /** Prototype screen the client sketched on. null if the preview did not report it. */
  screen: { id: string; title: string } | null;
  /** Size of the visible preview area, in px. */
  viewport: { width: number; height: number };
  regions: SketchRegion[];
}

/** Sketch drawn on the preview: the image (screen + numbered strokes) and where each area is. */
export interface SketchUpload extends SketchInfo {
  image: AttachmentUpload;
}

export const MAX_SKETCH_REGIONS = 9;
export const SKETCH_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: string;
  attachments: AttachmentInfo[];
}

export interface CreateDraftRequest {
  name: string;
  client?: string;
  /** First description of the need. When present, the agent starts as soon as the workspace is ready. */
  initialPrompt?: string;
}

export interface AttachmentUpload {
  name: string;
  contentType: string;
  /** Base64 content. */
  data: string;
}

export interface SendMessageRequest {
  content: string;
  attachments?: AttachmentUpload[];
  /** One sketch per message; the text says what goes in each area. */
  sketch?: SketchUpload;
}

export interface Brief {
  /** Markdown of the BRIEF.md the agent maintains. */
  content: string;
  updatedAt: string | null;
}

export interface HealthResponse {
  status: 'ok';
  /** false when ANTHROPIC_API_KEY is missing: the Studio warns that the agent will not run. */
  agentConfigured: boolean;
}

export interface ApiErrorBody {
  error: string;
  details?: unknown;
}

export const MAX_ATTACHMENTS = 5;
export const MAX_ATTACHMENT_BYTES = 5_000_000;
export const ALLOWED_ATTACHMENT_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/pdf',
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/json',
] as const;
