# Beam Client Draft

A Beam client describes a need in a chat. An Anthropic agent (Claude Agent SDK) sketches navigable
screens with the Beam Design System and keeps a scope (`BRIEF.md`) for the Beam team to build from.

It follows the same design as `omnicloud-mfe-studio-orchestrator`, which runs one workspace per item from a
template. The agent runs on every message, limited by `PreToolUse` hooks. Each run is followed by the
typecheck and the build, and failures go back to the agent to fix. State lives in a JSON file and is
recovered when the server restarts.

## Flow

1. **New draft** (name, client and, optionally, the first description): the API copies `templates/draft` to
   `data/workspaces/<id>` and publishes the preview of the welcome screen.
2. **Each chat message** (with optional attachments: screenshots, PDFs, spreadsheets) runs the agent in the
   workspace. It creates the screens in `src/screens/`, registers each one in `src/screens/index.ts` and
   updates `BRIEF.md`.
3. **Checks**: `tsc --noEmit` and the esbuild bundle. If they fail, the agent gets the errors and tries to
   fix them up to `AGENT_FIX_ATTEMPTS` times.
4. **Preview**: the bundle is published to `data/previews/<id>/<version>` and shows up in the Studio iframe.
   The **Scope** tab shows `BRIEF.md`, which can be copied or downloaded.

The chat shows the phases (agent designing → checking → publishing) and the agent's activity, such as
edited files, commands and check results.

Before each run, the Studio files in the workspace (prototype shell, `main.tsx`, `styles.css`, configs,
`AGENTS.md` and the DS catalog) are refreshed from the template. A fix in the template therefore reaches
existing drafts, and what belongs to the agent (`src/screens/`, `src/components/`, `src/data/`,
`BRIEF.md`) is left untouched.

When every check error is in those Studio files, the agent is not asked to fix them, because it could not
change them. The chat says where the error is. Once it is fixed, the **Rebuild the preview** button (the
hammer in the preview toolbar, or `POST /api/drafts/:id/rebuild`) reruns typecheck, build and preview
without calling the agent.

## Sketches

In the Studio, **Sketch** turns on a drawing layer over the preview. The client sketches where they want
something. Nearby strokes form an area, and each area gets a number. Then they say in the chat what goes in
each one ("1: bookings chart; 2: remove the Status column").

1. The Studio asks the preview, over `postMessage`, for an image of the visible part of the screen and for
   what is under each area. The shell bridge (`templates/draft/src/shell/studio-bridge.tsx`) answers, using
   `modern-screenshot` and `elementFromPoint`. The preview stays isolated in its opaque origin, and the
   Studio never reads its DOM.
2. The Studio combines the image with the numbered strokes and sends it with the message (`sketch` in
   `SendMessageRequest`).
3. The API saves the image to `.draft/uploads/` and builds the prompt with the screen, each area's position
   in % and what was under it (`title "Bookings"`, `column "Status" of table "Upcoming bookings"`). The
   template's `AGENTS.md` explains to the agent how to read this.
4. The chat shows the sketch thumbnail (`GET /api/drafts/:id/uploads/:name`, images only).

Previews built before the bridge existed do not answer the capture request. In that case the sketch goes on
a white background, but with the positions. **Rebuild the preview** refreshes the shell and fixes it.

## Publishing and the call with Beam

When the draft looks good, the client clicks **Publish and schedule a call** in the Studio header:

1. They pick a free slot on the Beam schedule (in the browser's time zone) and say who the team should talk
   to (name, email, optional phone and the agenda).
2. The API freezes the current preview version and copies `BRIEF.md` (`data/publications/<id>/`). The client
   can keep talking to the agent: the delivered version stays up (the preview does not delete it) until they
   publish again.
3. The slot is booked through a single queue, so two drafts never get the same slot (the second one gets a
   409 and the schedule in the modal refreshes).
4. The chat records the publication, the team is notified (webhook or log) and the client can download the
   `.ics` invite.

Afterwards, the header shows the call and a menu to see what Beam received (`/published/<id>`: frozen screens
and scope, with the call alongside), download the invite, reschedule or cancel. If the screens changed after
publishing, **Publish changes** shows up. Canceling the call does not undo the publication.

The draft list shows each draft's call and, above it, the upcoming calls in order.

The schedule is configured in `.env` (`SCHEDULING_*`): time zone, weekday windows, length, how many days are
shown, minimum notice and closed days. There is no Google Calendar or Outlook integration: availability is
the configuration minus the calls already booked here. With `SCHEDULING_WEBHOOK_URL`, every call scheduled,
rescheduled or canceled triggers a JSON POST with a `text` field (a format Slack and Teams accept) and the
call data.

| Route | Purpose |
|---|---|
| `GET /api/scheduling/slots?draft=<id>` | Free slots (with `draft`, includes the slot that draft already has). |
| `POST /api/drafts/:id/publication` | Publishes the current version and schedules or reschedules the call (`PublishRequest`). |
| `GET /api/drafts/:id/publication` | The draft and the scope as they were when published. |
| `DELETE /api/drafts/:id/meeting` | Cancels the call; the publication stays. |
| `GET /api/drafts/:id/meeting.ics` | The call invite. |
| `GET /api/drafts/:id/published/` | Published screens, with the same sandbox CSP as the preview. |

## Structure

An npm workspaces monorepo, all TypeScript. Front end and back end are organized by feature (feature-first).

```
apps/
  api/                    Express 5 + TypeScript running directly on Node (no build)
    src/
      config/             environment variables (zod)
      features/
        agent/            Claude Agent SDK runner, policies (hooks) and prompts
        attachments/      chat attachments → the workspace's .draft/uploads
        checks/           typecheck + preview bundle
        drafts/           routes, service (orchestration), JSON store, workspace
        health/
        preview/          builder (esbuild), published versions, route with sandbox CSP
        publication/      publish to Beam, schedule/cancel the call, .ics invite, notification (webhook)
        scheduling/       Beam schedule: free slots by time zone, weekdays and notice
        sketches/         client sketches → image + prompt with the areas
      shared/             errors, logger, commands, atomic JSON
    test/                 vitest + supertest (fake agent and checks; one test runs real tsc/esbuild)
  web/                    React 19 + Vite + TanStack (Router, Query, Form) + Tailwind CSS v4
    src/
      routes/             TanStack Router file routes: search params (zod) and loaders
      routeTree.gen.ts    generated by the router plugin (do not edit)
      app/                router, QueryClient, layout (DS AppShell + Rail), error and 404
      features/
        drafts/           list, creation (TanStack Form), status, queries
        publication/      publish and schedule (TanStack Form), call in the header, published page
        studio/           chat, composer, phases, preview, sketch, scope, queries
        design-system/    showcase of tokens and components
      shared/             HTTP client, formatting, files, Markdown
packages/
  contracts/              HTTP contract types between web and api
  beam-ds/                Beam Design System: Tailwind theme and React components
    src/styles/theme.css  Beam tokens (@theme) + base; imported by the app and by the drafts
    docs/components.md    catalog the agent reads (copied to docs/beam-ds.md in each draft)
templates/
  draft/                  base project for each draft: prototype shell, AGENTS.md, BRIEF.md
```

## Running locally

Requirements: Node 22.18 or newer (the API uses Node's native type stripping; tested on Node 24).

```bash
npm install
cp .env.example .env      # fill in ANTHROPIC_API_KEY
npm run dev               # API at http://127.0.0.1:4000, web at http://localhost:5173 (proxies /api)
```

Without `ANTHROPIC_API_KEY`, the app opens and creates drafts, but the chat says the agent is not configured.

For production, a single process serves the API and the built front end:

```bash
npm run build             # builds apps/web
npm start                 # API + front end at http://127.0.0.1:4000
```

Or with Docker (data in the `beam-data` volume):

```bash
docker compose up --build # http://localhost:4000
```

## Front end

- **TanStack Router**, with file routes in `apps/web/src/routes`. The Vite plugin generates
  `src/routeTree.gen.ts` on `dev` and `build`. The file is kept in the repository so `typecheck` works
  without a build first; if it is missing or stale, run `npm run dev` or `npm run build -w @beam/web`.
  The routes are:
  - `/`: draft list, with each draft's call and the upcoming calls.
  - `/drafts/$draftId?tab=screens|brief&device=desktop|tablet|mobile`: Studio.
  - `/published/$draftId?tab=screens|brief`: what Beam received (read-only).
  - `/design-system?section=components|foundations`: DS showcase.

  Search params are validated with zod: an invalid value falls back to the default, and the default is
  dropped from the URL (`stripSearchParams`). Pages read params and search with `getRouteApi`, typed end to
  end.
- **TanStack Query** holds the cache. Route loaders call `ensureQueryData`, and the router preloads a route
  when the mouse hovers a link. While the agent works, the draft, chat and scope queries poll.
- **TanStack Form** with a zod schema in the new-draft modal and in the publish-and-schedule modal.
- **TanStack Table** inside the DS `DataTable` (sorting and selection).
- **TanStack Store** for the sketch state, shared between the preview, where you draw, and the composer,
  where it goes along with the message.
- **Tailwind CSS v4**: `src/styles.css` imports Tailwind and the DS theme (`@beam/ds/theme.css`). The theme
  clears Tailwind's default palette, so only the Beam colors, text sizes, radii and shadows exist.

## Tests

```bash
npm run typecheck         # api, web, beam-ds, contracts and the draft template
npm test                  # API tests
```

The tests do not call the Anthropic API: the agent is replaced by a fake that writes a screen.

## Beam Design System

`packages/beam-ds` was extracted from [beamdynamics.io](https://www.beamdynamics.io). The tokens come from
`assets/css/platform.css` ("Beam Design System 2.0") and from `site.css`:

- Poppins and JetBrains Mono typography;
- action blue `#1371FE` and the `#1371FE → #00F0FF` gradient strip;
- 56px rail and 4/6/8px radii;
- product colors: Manage (blue), Insights (yellow) and Integrate (violet).

The tokens are the Tailwind CSS v4 theme (`src/styles/theme.css`), with semantic names:

- `bg-surface`, `bg-surface-muted`, `text-fg-heading`, `text-fg-muted`, `border-line`;
- states: `bg-action`, `text-positive`, `text-warning`, `text-negative`;
- products: `text-manage`, `text-insights`, `text-integrate`;
- `neutral`, `blue`, `green`, `yellow`, `red`, `violet` scales;
- text from `text-2xs` to `text-3xl`, with `text-ui` (13px) for controls.

Tailwind's default palette is removed, so `bg-sky-500` does not exist and generates no CSS. The DS also
exports `cn()` (clsx + tailwind-merge configured with these tokens), and `className` on any component
overrides its classes without conflicts.

The components cover what the platform screens use:

- layout, page header and tabs;
- table with selection and row actions;
- status and tags;
- cards and KPIs;
- bar and donut charts;
- timeline;
- forms;
- drawer, modal and action menu.

- The showcase is at **/design-system** in the app.
- `theme.css` has an `@source` pointing at the components, so whoever imports the theme (the app and each
  draft) generates the DS classes with no extra configuration. Fonts are separate, in `@beam/ds/fonts.css`,
  imported from JS so the bundler copies the files.
- The agent reads `docs/components.md` (props and examples for each component) and the rules in the
  template's `AGENTS.md`: DS components first, Tailwind classes for layout, Beam tokens only, no `.css`
  files, no arbitrary colors (`bg-[#…]`) and no `style` for color or typography.

## Preview

Each check produces an IIFE bundle (`app.js`, `app.css` and fonts) with esbuild. An esbuild plugin runs the
draft's `src/styles.css` through Tailwind (`@tailwindcss/postcss`), which looks for classes in the agent's
screens and in the DS components, so `app.css` only carries the classes in use. The API serves that bundle
at `/api/drafts/:id/preview/`. The page goes out with `Content-Security-Policy: sandbox allow-scripts
allow-forms allow-modals`, so it runs in an opaque origin: the agent-generated code cannot reach cookies or
the app API. The Studio iframe repeats the same `sandbox`.

The prototype uses hash navigation (`#/screen?param=value`). A dark bar at the top switches screens, and the
side rail is built from the registered screens.

## Agent safety

- Allowed tools: `Read`, `Glob`, `Grep`, `Write`, `Edit` and `Bash`. No `WebFetch`, `WebSearch` or
  subagents.
- `PreToolUse` hooks (`apps/api/src/features/agent/agent.policy.ts`), which block the action if the hook
  itself fails:
  - writes only in `src/screens/`, `src/components/`, `src/data/` and `BRIEF.md`. The prototype shell,
    `package.json` and the configs are out of reach;
  - reads only inside the workspace, without `.git/`, `.env*`, `.npmrc` and `.draft/` (except
    `.draft/uploads`, where attachments live). Symlinks are resolved before the check;
  - bash only with `npm run typecheck`, `npx tsc --noEmit` and `ls` on relative paths, without shell
    metacharacters.
- Attachments: only the `ALLOWED_ATTACHMENT_TYPES` types, at most 5 per message, up to 5 MB each, with
  sanitized file names.
- Agent conversations live in `data/agent-sessions` (`CLAUDE_CONFIG_DIR`), so `resume` works after a server
  restart.
- `AGENT_MAX_TURNS` and `AGENT_MAX_BUDGET_USD` limit each run.
- The agent writes everything in English (screens, sample data, `BRIEF.md` and replies).

## Differences from the reference orchestrator

- **Preview**: instead of one `npm run dev` per item on its own port, the API builds the bundle with esbuild
  and serves the static files. There are no per-draft processes to manage.
- **Publishing without git**: there is no GitLab. The deliverable is the published version of the draft
  (screens + `BRIEF.md`), delivered together with the call scheduled with the team.
- **No Figma and no visual validation**: the design comes from the DS and from what the client describes or
  attaches.
- **No authentication**: anyone with access to the app sees every draft. Before exposing it to clients, add
  sign-in and separate drafts per client.

## Environment variables

See `.env.example`. The main ones:

| Variable | Default | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | (empty) | Required for the agent to run. |
| `AGENT_MODEL` | `claude-opus-5-5` | Agent model. |
| `AGENT_EFFORT` | `high` | Effort (`low` to `max`). |
| `AGENT_MAX_TURNS` | `60` | Turns per run. |
| `AGENT_FIX_ATTEMPTS` | `2` | Fix rounds after failed checks. |
| `AGENT_MAX_BUDGET_USD` | (empty) | Spend cap per run. |
| `DATA_DIR` | `data` | Workspaces, previews, state and conversations. |
| `PORT` / `HOST` | `4000` / `127.0.0.1` | API address. |
| `PUBLIC_URL` | (empty) | Studio address, for the links in notifications and invites. |
| `SCHEDULING_TIMEZONE` | `America/Sao_Paulo` | Beam schedule time zone. |
| `SCHEDULING_HOURS` | `09:00-12:00,14:00-18:00` | Call windows on weekdays. |
| `SCHEDULING_SLOT_MINUTES` | `30` | Call length. |
| `SCHEDULING_DAYS_AHEAD` | `14` | Days shown to the client. |
| `SCHEDULING_MIN_NOTICE_HOURS` | `24` | Minimum notice. |
| `SCHEDULING_CLOSED_DATES` | (empty) | Holidays and breaks, `YYYY-MM-DD`. |
| `SCHEDULING_MEETING_URL` | (empty) | Fixed meeting room for the call. |
| `SCHEDULING_WEBHOOK_URL` | (empty) | Team notification (JSON POST); empty = log only. |
