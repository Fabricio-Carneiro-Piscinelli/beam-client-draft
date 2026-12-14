# Beam Design System: catalog

Tokens and components of the Beam platform screens (asset, contract, license, scheduling and
maintenance management for broadcast, media and AV). Extracted from beamdynamics.io:
`assets/css/platform.css` ("Beam Design System 2.0") and `assets/css/site.css`.

```tsx
import { PageHeader, Button, DataTable, Status } from '@beam/ds';
import { Plus, Camera } from '@beam/ds/icons'; // every Lucide icon: https://lucide.dev/icons
```

Styling is **Tailwind CSS v4** with the Beam theme (`@beam/ds/theme.css`), already loaded by the app.
The theme replaces Tailwind's palette, text scale, radii and shadows with Beam's: only Beam colors
exist. Do not create `.css` files, do not use `style` for color or font, and do not use arbitrary
color values (`bg-[#…]`, `text-[…px]`).

## How a Beam screen is built

The product has a gradient strip at the top (headbar), an icon rail on the left and the main area
with 36/40px padding. Inside the main area, the order is always:

1. `PageHeader`: 24px title, main action (`Button variant="primary" size="lg"`) on the right.
2. `Tabs`: list views (All, In use, In repair) with counters.
3. Toolbar: `Inline` with `SearchInput`, filters (`Button size="sm"`) and actions on the right.
4. Content: `DataTable`, or a grid of `Card`s for dashboards.
5. Item detail: a `Drawer` from the list, or a record screen with a side column of fields
   (`KeyValueList variant="filled"`) and panels (`Card padding="lg"`) on the right.

Visual rules:

- White background (`bg-surface`); blocks and table rows in light gray (`bg-surface-muted`).
- `action` blue (#1371FE) only for the main action, links and the active item. One primary action per screen.
- The state of something (in use, in repair, overdue) is a `Status`; a category/type is a `Tag`.
- Text: Poppins, 14px body (`text-md`), 12px in tables and metadata (`text-sm`), headings at 600.
- Large numbers (KPIs) at 32px/600; dashboard metrics in a `StatCard` (teal).
- Spacing in multiples of 4px, Tailwind's scale: `gap-3` = 12px, `p-4` = 16px, `mt-6` = 24px.
- DS components first. For the layout between them, Tailwind classes with the tokens below:
  `className="grid grid-cols-[2fr_1fr] gap-6"`, `className="mt-6 flex items-center gap-2"`.

## Tokens (Tailwind classes)

| Group | Classes |
|---|---|
| Surfaces | `bg-surface` (white), `bg-surface-canvas`, `bg-surface-muted` (blocks, rows), `bg-surface-strong`, `bg-surface-selected` |
| Text and icons | `text-fg-strong`, `text-fg-heading`, `text-fg` (body), `text-fg-muted`, `text-fg-subtle`, `text-fg-placeholder`, `text-link`, `text-icon` |
| Borders | `border-line`, `border-line-subtle`, `border-line-strong` (also `divide-*`, `ring-*`, `outline-*`) |
| States | `action` (+ `action-hover`, `action-pressed`), `positive`, `warning`, `negative`, `info`: `bg-action`, `text-negative`… |
| Products | `manage` (blue), `insights` (yellow), `integrate` (violet) |
| Primitives | `{neutral,blue,green,yellow,red,violet}-{50..600}` (neutral goes from 0 to 950), `{teal,orange}-{100,400,500,600}`, `pink-{100,400,600}` |
| Brand dark backgrounds | `bg-void`, `bg-deep`, `bg-night`, `bg-panel-dark`, `text-on-dark`, `text-on-dark-muted`; gradients `bg-headbar`, `bg-beta`, `text-gradient` |
| Text | `text-2xs` 10, `text-xs` 11, `text-sm` 12, `text-ui` 13 (controls), `text-md` 14 (body), `text-lg` 16, `text-xl` 18, `text-2xl` 24, `text-3xl` 32; `font-mono` for IDs |
| Space | Tailwind's default scale (4px per step): `gap-1` 4 … `gap-12` 48 |
| Radius | `rounded-sm` 4, `rounded-md` 6, `rounded-lg` 8 (product default), `rounded-xl` 12, `rounded-2xl` 20, `rounded-full` |
| Shadow | `shadow-sm`, `shadow-md`, `shadow-drawer`, `shadow-modal`, `shadow-action` |

Components that accept `className` (Card, Stack, Inline, Grid, Text, Heading, Button, Tag, Banner…)
merge classes with `cn()`: the class you pass wins over the component's.

## Layout

### `AppShell`, `Rail`, `RailItem`
The product frame. **Do not use them** in draft screens: the prototype shell already draws the frame
and the rail. Use them only if the screen has `frame: 'none'` and needs its own frame.

```tsx
<AppShell rail={<Rail><RailItem icon={Package} label="Assets" active /></Rail>}>…</AppShell>
```

### `PageHeader`
`title`, `subtitle?`, `beta?`, `breadcrumbs?` (a `<Breadcrumbs>`), `actions?`.

```tsx
<PageHeader
  title="Assets"
  breadcrumbs={<Breadcrumbs items={[{ label: 'Manage', onClick: () => go('dashboard') }, { label: 'Assets' }]} />}
  actions={<Button variant="primary" size="lg" icon={Plus}>Add asset</Button>}
/>
```

### `Stack`, `Inline`, `Grid`, `Divider`
Shortcuts for flex and grid with the spacing scale; Tailwind classes do the same.

- `Stack`: column flex. `gap` (Space, default 4), `direction`, `align` (start|center|end|stretch|baseline),
  `justify` (start|center|end|between), `wrap`, `grow`, `as`.
- `Inline`: center-aligned row, `gap` default 2. Toolbars and button groups.
- `Grid`: `columns` (number of equal columns or a template, e.g. `"2fr 1fr"`), `gap`.
  For responsive grids, use classes: `className="grid grid-cols-1 gap-4 lg:grid-cols-3"`.
- `Divider`: horizontal line; `vertical` to separate the items of an `Inline`.

```tsx
<Grid columns={4} gap={3}>…</Grid>
<Inline justify="between">…</Inline>
```

## Typography

- `Heading level={1|2|3|4}`: 24/18/16/14px, 600. `as` changes the element.
- `Text size="xs|sm|md|lg" tone="default|heading|muted|subtle|link|positive|warning|negative|inverse" weight mono truncate as`.
- `Overline`: 10px uppercase label (groups, metrics).
- `Link icon? iconRight? onClick`: an action that looks like a link ("View all").

## Actions

### `Button`
`variant`: `primary` | `secondary` (default, white with a border) | `ghost` | `danger` | `link`.
`size`: `sm` 32px (toolbars, tables) | `md` 36px (default) | `lg` 42px (main page action).
`icon?`, `iconRight?`, `loading?`, `fullWidth?` + `<button>` props.

```tsx
<Button variant="primary" size="lg" icon={Plus}>New work order</Button>
<Button size="sm" icon={SlidersHorizontal}>Filters</Button>
```

### `IconButton`
`icon`, `label` (required), `variant` (`ghost` default | `secondary` | `primary` | `danger`), `size`.

### `ActionMenu`
"…" menu: `items: { label, icon?, onSelect, danger?, disabled? }[]`, `label?`, `icon?`, `alignStart?`.

```tsx
<ActionMenu items={[
  { label: 'Edit', icon: Pencil, onSelect: () => setEditing(row) },
  { label: 'Retire asset', icon: Archive, danger: true, onSelect: () => setRetiring(row) },
]} />
```

## Navigation

- `Tabs items={[{ id, label, count?, icon? }]} value onChange variant="view|underline"`.
  `view` on lists; `underline` inside records and drawers.
- `SegmentedControl options={[{ value, label }]} value onChange`: Month/Quarter/Year.
- `Breadcrumbs items={[{ label, onClick? }]}`: the last item is the current page.
- `Pagination page pageSize total onPageChange summary? extra?`.

## Data

### `DataTable`
```tsx
<DataTable
  rows={assets}                       // each row needs an `id` (or pass getRowId)
  onRowClick={(asset) => go('asset-detail', { id: asset.id })}
  selectable selectedIds={selected} onSelectionChange={setSelected}
  rowActions={(asset) => <ActionMenu items={…} />}
  empty={<EmptyState title="No assets yet" />}
  columns={[
    { key: 'name', header: 'Name', width: '2fr', render: (a) => (
        <Inline gap={2}><Thumbnail icon={Camera} /><Text weight="medium" truncate>{a.name}</Text></Inline>) },
    { key: 'serial', header: 'Serial', render: (a) => <Code>{a.serial}</Code> },
    { key: 'status', header: 'Status', render: (a) => <Status tone={a.tone}>{a.status}</Status> },
    { key: 'owner', header: 'Owner', render: (a) => <UserLabel name={a.owner} /> },
    { key: 'value', header: 'Value', align: 'end', width: '120px' },
  ]}
/>
```
Column: `key`, `header`, `width?` (grid track: `2fr`, `120px`), `align?` (start|center|end),
`wrap?`, `render?`, `sortable?`, `sortValue?`. Without `render`, it shows `row[key]`.

Sorting and selection come from TanStack Table: `sortable` makes the header sort (asc, desc, unsorted)
by `row[key]`, or by `sortValue(row)` when the cell shows something else (status, formatted dates).
`defaultSort={{ key: 'dueDate', desc: true }}` sets the initial order.

```tsx
{ key: 'dueDate', header: 'Due', sortable: true, sortValue: (wo) => wo.dueDate, render: (wo) => formatDate(wo.dueDate) }
```

### Small elements
- `Status tone="positive|warning|negative|info|off"`: dot with a halo + text (operational state).
- `Tag tone="neutral|blue|violet|yellow|green|red|teal|orange|pink" icon?`: category. `TagList` groups them.
- `Avatar name tone="blue|violet|green|yellow|neutral" size="sm|md|lg|xl" src?`.
- `UserLabel name tone? detail?`: avatar + name (owner columns).
- `Count active?`: counter next to tabs/titles.
- `Badge tone="beta|blue|neutral"`: small uppercase badge.
- `Code`: serial number, ID, asset tag (monospace).
- `Thumbnail icon? src? size="sm|md|lg"`: equipment thumbnail.
- `Dot color`: color dot; `color` is a CSS value, e.g. `var(--color-positive)` or `chartColor('blue', 0)`.

### Cards and metrics
- `Card title? meta? icon? actions? variant="default|muted|selected" padding="none|md|lg" interactive?`.
  `padding="lg"` for record panels.
- `KpiGroup` + `Kpi label value caption? delta? trend="up|down" color?`: a row of KPIs with dividers.
- `StatCard label value caption? tone="teal|heading|positive|blue|warning|negative"`.
- `KeyValueList items={[{ label, value, icon? }]} variant="plain|filled"`: `filled` is the field column
  of the asset record.
- `ProgressBar value? color? segments? label? valueLabel? size="md|lg"`.

### Charts
Colors (`ChartColor`): `blue`, `lightBlue`, `green`, `darkGreen`, `yellow`, `orange`, `red`, `violet`,
`teal`, `neutral`. Without a color, a series gets the next one in the palette.

```tsx
<BarChart
  series={[{ label: 'Capex', color: 'blue' }, { label: 'Opex', color: 'lightBlue' }]}
  data={[{ label: 'Jan', values: [120000, 40000] }, { label: 'Feb', values: [90000, 52000] }]}
  formatValue={(v) => `$${(v / 1000).toFixed(0)}k`}
  highlightIndex={1}
/>
<DonutChart
  centerLabel="assets"
  segments={[{ label: 'In use', value: 412, color: 'green' }, { label: 'In repair', value: 37, color: 'yellow' }]}
/>
```
`BarChart`: `data`, `series`, `height?` (230), `ticks?`, `formatValue?`, `showTotals?`,
`highlightIndex?`, `showLegend?`. `DonutChart`: `segments`, `size?`, `thickness?`, `centerValue?`,
`centerLabel?`, `showLegend?`, `formatValue?`. `Legend items vertical?`.

### History
```tsx
<Timeline items={[
  { id: '1', day: 'Today', actor: 'Ana Souza', time: '10:42',
    title: <><b>Ana Souza</b> changed the status</>,
    body: <ValueChange from="In use" to="In repair" /> },
]} />
```

## Feedback

- `Banner tone="info|positive|warning|negative" title? icon? actions? onDismiss?`.
- `EmptyState title description? icon? action? plain?`.
- `Spinner size="sm|md|lg" label?`.

## Overlays

- `Drawer open onClose title meta? width? footer? actions?`: detail/editing from a list.
- `Modal open onClose title description? size="sm|md|lg" footer?`: confirmations and short forms.

Control `open` with `useState` in the screen itself.

## Forms

All of them accept `label`, `hint`, `error` and the element's native props.

- `TextField icon? size="sm|md"` (+ `type="date" | "number" | "email"`…).
- `SearchInput placeholder size` (default `sm`, for toolbars).
- `TextArea`.
- `Select options={[{ value, label }]} placeholder? size?`.
- `Checkbox label`, `RadioGroup name options value onChange inline?`, `Switch checked onChange label?`.
- `FormField label hint error required htmlFor` to wrap a custom control.

```tsx
<Stack gap={4}>
  <Grid columns={2}>
    <TextField label="Asset name" required placeholder="Sony HDC-5500" />
    <Select label="Category" placeholder="Select…" options={[{ value: 'camera', label: 'Camera' }]} />
  </Grid>
  <TextArea label="Notes" hint="Visible to the whole team" />
</Stack>
```

## Brand

`BeamLogo variant="full|symbol" tone="blue|white|current" height? trademark? label?`: the Beam logo.

- `full` (default) is the symbol with "BEAM"; `symbol` is the symbol only, for small spaces.
- `height` is the height of the mark itself in px (the SVG has no margin); the width keeps the aspect ratio.
- `tone="white"` on dark backgrounds; `current` inherits the text color.
- `label={null}` when the logo is decorative (the text "Beam" is already next to it).

```tsx
<BeamLogo height={20} />
<BeamLogo variant="symbol" tone="white" height={16} label={null} />
```
