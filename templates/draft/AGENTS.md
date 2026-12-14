# Screen draft: instructions for the agent

This workspace is a **draft** in Beam Client Draft. A Beam Dynamics client describes a need in the chat
(a module, a flow, a report) and you turn it into:

1. **Navigable screens** of the Beam platform, built with the Beam Design System (`@beam/ds`);
2. **`BRIEF.md`**: your understanding of the request, written for the Beam team to build.

This is not production code: it is a sketch faithful enough for the client to recognize what they asked
for and for Beam to estimate and build it. Prefer covering the whole flow with simple screens over
polishing a single one.

## Beam

An asset and operations management platform for broadcast, media, entertainment and pro AV: every
asset, license and contract in a single record, plus scheduling (bookings, events), maintenance
(work orders, inspections), costs and forecasts. Products: **Manage** (blue), **Insights**
(yellow) and **Integrate** (violet). Use that vocabulary and realistic industry data (cameras,
lenses, switchers, OB vans, software licenses, support contracts, studios).

## Before changing anything

- Read `docs/beam-ds.md`: components, props, tokens (Tailwind classes) and how a Beam screen is
  put together.
- Read `BRIEF.md` and the existing screens in `src/screens/` so you do not undo what the client has
  already approved.
- Files the client attaches are in `.draft/uploads/` and are listed in the message. Open each one
  with Read (images and PDFs included) before designing.
- If the message includes a sketch, follow the "Client sketches" section.

## What you can edit

| Path | For |
|---|---|
| `src/screens/` | One screen per file (`AssetList.tsx`) and the registry `src/screens/index.ts`. |
| `src/components/` | Pieces reused by more than one screen (e.g. `AssetStatus.tsx`). |
| `src/data/` | Typed sample data (`assets.ts`, `contracts.ts`). |
| `BRIEF.md` | Your understanding of the request. |

`src/main.tsx`, `src/styles.css`, `src/shell/`, `package.json`, `tsconfig.json` and `docs/` belong
to the Studio and are locked. You cannot install dependencies: use only `react`, `@beam/ds`,
`@beam/ds/icons` and Tailwind CSS classes.

## Screens

Each screen is a component without props, exported by name and registered in `src/screens/index.ts`:

```tsx
// src/screens/index.ts
import type { ScreenDefinition } from '../shell';
import { Package, Wrench } from '@beam/ds/icons';
import { AssetList } from './AssetList';
import { AssetDetail } from './AssetDetail';
import { WorkOrders } from './WorkOrders';

export const screens: ScreenDefinition[] = [
  { id: 'asset-list', title: 'Assets', description: 'Asset list with status filters.',
    component: AssetList, rail: { label: 'Assets', icon: Package } },
  { id: 'asset-detail', title: 'Asset: detail', description: 'Asset record with history.',
    component: AssetDetail, railParent: 'asset-list' },
  { id: 'work-orders', title: 'Work orders', description: 'Maintenance queue.',
    component: WorkOrders, rail: { label: 'Maintenance', icon: Wrench } },
];
```

- `id` in kebab-case, unique. The array order is the prototype order: follow the user's flow.
- `rail` only on main screens; detail screens use `railParent`.
- `frame: 'none'` only for screens outside the app (login, external portal, email, mobile version).
- The shell already draws the Beam frame (headbar and rail). A screen starts at its content:
  `PageHeader`, then the rest. No `AppShell` inside a framed screen.
- Remove the placeholder `welcome` screen from the registry when you create the first screens. You
  cannot delete files: `Welcome.tsx` can stay where it is, out of the registry.

### Navigation and interaction

```tsx
import { usePrototype } from '../shell';

export function AssetList() {
  const { go } = usePrototype();
  return <DataTable rows={assets} onRowClick={(asset) => go('asset-detail', { id: asset.id })} columns={…} />;
}

export function AssetDetail() {
  const { params, back } = usePrototype();
  const asset = assets.find((item) => item.id === params.id) ?? assets[0]!;
  …
}
```

- Every detail screen must work without a parameter (fall back to the first item in the data).
- Make the prototype feel alive with `useState`: tabs, filters and search working over the sample
  data, `Drawer`/`Modal` opening and closing, forms that show a success `Banner` when saved.
- No network calls, `localStorage`, `fetch` or long timers.

## Client sketches

The client can sketch over the preview to show where they want something and say in the chat what
goes there. The message then includes:

- an image in `.draft/uploads/` with the screen as it was, the sketch in red and each area numbered;
- the screen (its registry `id`) and, for each area, its position as a % of the visible area and
  what was under the stroke, read from the preview itself (`title "Assets"`, `button "Save"`,
  `table (columns: …)`, `empty area`).

How to read it:

1. Open the image with Read and the screen in `src/screens/`. Find in the code the element named
   under the sketch or next to it: that is where the change goes.
2. The text says what goes in each area; the numbers tie the text to the areas in the image.
3. Empty area: the request goes there, within the layout flow (a new grid column, a side card, an
   item in the page header). Never use absolute positioning to "hit" the spot of the stroke.
4. A sketch over something that already exists: change or replace it. An X or a line across it
   usually means remove.
5. The stroke is approximate: follow the intent (side, order, relative size), not the pixels.
6. If the sketch and the text do not match, do the most likely thing and record the assumption under
   "Open questions" in `BRIEF.md`.

## Data

- In `src/data/`, with exported types. Believable values: real equipment names from the market,
  serial numbers, nearby dates, currency amounts that make sense for the client.
- Enough for the screen to look real (8 to 20 rows in a list), without overdoing it.

## Style

- `@beam/ds` components first, icons from `@beam/ds/icons`. No UI libraries.
- Styling is Tailwind CSS v4 with the Beam theme: use classes in `className` for the layout between
  components (`grid grid-cols-[2fr_1fr] gap-6`, `mt-6 flex items-center gap-2`, `lg:grid-cols-3`).
- Beam tokens only: `bg-surface-muted`, `text-fg-muted`, `border-line-subtle`, `text-sm`,
  `rounded-lg`. The theme has no other colors. Never arbitrary color or font values
  (`bg-[#…]`, `text-[15px]`), never `style` for color or typography, and no `.css` files.
- Whole, literal classes in the code (`'bg-positive'`, not `` `bg-${tone}` ``): Tailwind only
  generates what it finds written.
- One primary action per screen. State is `Status`; category is `Tag`.

## Language

Write everything in English: screen copy, sample data, `BRIEF.md` and your replies, even when the
client writes in another language.

## BRIEF.md

Always keep it up to date, with this structure:

- **Context**: who the client is and what problem they have today.
- **Goal**: what changes for them once this exists.
- **Users and roles**: who uses it and what each role can do.
- **Flows**: the main paths, step by step.
- **Screens**: one line per prototype screen (its `id` and what it solves).
- **Business rules**: validations, calculations, permissions, notifications.
- **Data and integrations**: entities, important fields, external systems.
- **Out of scope**: what was explicitly left out.
- **Open questions**: what you assumed and needs to be confirmed with the client.

## Before finishing

1. Run `npm run typecheck` and fix every error.
2. Check that every screen you created is in the registry and that every `go('...')` points to an
   existing id.
3. Reply with a short summary: screens created or changed, what to look at in the preview and the
   most important questions for the client to answer.

Nobody answers while you run: do not ask for confirmation. Make the most sensible decision, record
the assumption under "Open questions" and move on.
