import { useState } from 'react';
import {
  ActionMenu,
  Avatar,
  Badge,
  Banner,
  BarChart,
  BeamLogo,
  Breadcrumbs,
  Button,
  Card,
  Checkbox,
  Code,
  Count,
  DataTable,
  DonutChart,
  Drawer,
  EmptyState,
  Grid,
  IconButton,
  Inline,
  KeyValueList,
  Kpi,
  KpiGroup,
  Modal,
  Pagination,
  ProgressBar,
  RadioGroup,
  SearchInput,
  SegmentedControl,
  Select,
  Spinner,
  Stack,
  StatCard,
  Status,
  Switch,
  Tabs,
  Tag,
  TagList,
  Text,
  TextArea,
  TextField,
  Thumbnail,
  Timeline,
  UserLabel,
  ValueChange,
  type StatusTone,
} from '@beam/ds';
import {
  Calendar,
  Camera,
  Download,
  Filter,
  Hash,
  MapPin,
  Package,
  Pencil,
  Plus,
  Trash2,
  Wrench,
} from '@beam/ds/icons';
import { SectionTitle, Specimen } from './Specimen';

interface Asset {
  id: string;
  name: string;
  serial: string;
  category: string;
  location: string;
  status: { tone: StatusTone; label: string };
  owner: string;
}

const ASSETS: Asset[] = [
  { id: 'A-1042', name: 'Sony FX9', serial: 'FX9-77812', category: 'Camera', location: 'Studio A', status: { tone: 'positive', label: 'Available' }, owner: 'Marina Costa' },
  { id: 'A-1043', name: 'Canon CN-E 24-105', serial: 'CN-55120', category: 'Lens', location: 'Field crew NY', status: { tone: 'info', label: 'In use' }, owner: 'Rafael Lima' },
  { id: 'A-1044', name: 'Blackmagic ATEM 4 M/E', serial: 'ATM-09931', category: 'Switcher', location: 'Control room 2', status: { tone: 'warning', label: 'In maintenance' }, owner: 'Júlia Alves' },
  { id: 'A-1045', name: 'Sennheiser EW-DX', serial: 'EWD-44210', category: 'Audio', location: 'Storeroom', status: { tone: 'negative', label: 'Missing' }, owner: 'Pedro Souza' },
];

export function Components() {
  const [tab, setTab] = useState('all');
  const [segment, setSegment] = useState('month');
  const [selected, setSelected] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [radio, setRadio] = useState('daily');
  const [enabled, setEnabled] = useState(true);
  const [checked, setChecked] = useState(true);
  const [drawer, setDrawer] = useState<Asset | null>(null);
  const [modal, setModal] = useState(false);
  const [query, setQuery] = useState('');
  const term = query.trim().toLowerCase();
  const assets = term ? ASSETS.filter((asset) => `${asset.name} ${asset.serial} ${asset.location}`.toLowerCase().includes(term)) : ASSETS;

  return (
    <Stack gap={6}>
      <SectionTitle description="The same components the agent uses in the draft screens (@beam/ds).">Components</SectionTitle>

      <Specimen title="Brand" usage='<BeamLogo variant="full|symbol" tone height trademark />'>
        <div className="flex flex-wrap items-center gap-8">
          <BeamLogo height={28} />
          <BeamLogo height={28} trademark />
          <BeamLogo variant="symbol" height={28} />
          <div className="flex items-center gap-6 rounded-lg bg-void px-5 py-3">
            <BeamLogo tone="white" height={20} />
            <BeamLogo variant="symbol" tone="white" height={20} />
          </div>
          <span className="inline-flex items-center gap-2 text-fg-muted">
            <BeamLogo variant="symbol" tone="current" height={16} label={null} />
            <Text as="span" size="sm" tone="muted">
              tone="current" inherits the text color
            </Text>
          </span>
        </div>
      </Specimen>

      <Specimen title="Buttons" usage="<Button variant size icon loading />">
        <Inline gap={3} wrap>
          <Button variant="primary" size="lg" icon={Plus}>
            Add asset
          </Button>
          <Button variant="primary">Save</Button>
          <Button>Secondary</Button>
          <Button variant="ghost" icon={Filter}>
            Filters
          </Button>
          <Button variant="danger" icon={Trash2}>
            Delete
          </Button>
          <Button variant="link">View history</Button>
          <Button variant="primary" loading>
            Saving
          </Button>
          <Button size="sm" icon={Download}>
            Export
          </Button>
          <IconButton icon={Pencil} label="Edit" />
          <IconButton icon={Trash2} label="Delete" variant="ghost" />
        </Inline>
      </Specimen>

      <Specimen title="Navigation" usage="Tabs · SegmentedControl · Breadcrumbs · Pagination">
        <Breadcrumbs items={[{ label: 'Manage', onClick: () => undefined }, { label: 'Assets', onClick: () => undefined }, { label: 'Sony FX9' }]} />
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { id: 'all', label: 'All', count: 240 },
            { id: 'use', label: 'In use', count: 58 },
            { id: 'maintenance', label: 'In maintenance', count: 7 },
          ]}
        />
        <Tabs
          variant="underline"
          value={tab}
          onChange={setTab}
          items={[
            { id: 'all', label: 'Details', icon: Package },
            { id: 'use', label: 'Schedule', icon: Calendar },
            { id: 'maintenance', label: 'Maintenance', icon: Wrench },
          ]}
        />
        <Inline justify="between" wrap gap={4}>
          <SegmentedControl
            value={segment}
            onChange={setSegment}
            options={[
              { value: 'week', label: 'Week' },
              { value: 'month', label: 'Month' },
              { value: 'year', label: 'Year' },
            ]}
          />
          <div className="min-w-70">
            <Pagination page={page} pageSize={25} total={240} onPageChange={setPage} previousLabel="Previous page" nextLabel="Next page" />
          </div>
        </Inline>
      </Specimen>

      <Specimen title="Table" usage="<DataTable columns rows selectable sortable rowActions /> · TanStack Table">
        <Inline justify="between" wrap gap={3}>
          <div className="w-65">
            <SearchInput placeholder="Search assets" aria-label="Search assets" value={query} onChange={(event) => setQuery(event.target.value)} />
          </div>
          <Inline gap={2}>
            {selected.length > 0 && <Text size="sm" tone="muted">{selected.length} selected</Text>}
            <Button size="sm" icon={Filter}>
              Filters
            </Button>
          </Inline>
        </Inline>
        <DataTable
          label="Assets"
          rows={assets}
          defaultSort={{ key: 'name', desc: false }}
          empty={<EmptyState icon={Package} title="No assets found" description="Try another search term." />}
          getRowId={(asset) => asset.id}
          selectable
          selectedIds={selected}
          onSelectionChange={setSelected}
          onRowClick={setDrawer}
          rowActions={(asset) => (
            <ActionMenu
              label={`Actions for ${asset.name}`}
              items={[
                { label: 'Edit', icon: Pencil, onSelect: () => setDrawer(asset) },
                { label: 'Schedule maintenance', icon: Wrench, onSelect: () => undefined },
                { label: 'Delete', icon: Trash2, danger: true, onSelect: () => setModal(true) },
              ]}
            />
          )}
          columns={[
            {
              key: 'name',
              header: 'Asset',
              width: 'minmax(0, 2fr)',
              sortable: true,
              render: (asset) => (
                <Inline gap={3}>
                  <Thumbnail icon={Camera} />
                  <Stack gap={0}>
                    <Text size="sm" weight="medium" tone="heading">
                      {asset.name}
                    </Text>
                    <Text size="xs" tone="subtle" mono>
                      {asset.serial}
                    </Text>
                  </Stack>
                </Inline>
              ),
            },
            { key: 'category', header: 'Category', sortable: true, render: (asset) => <Tag>{asset.category}</Tag> },
            { key: 'location', header: 'Location', sortable: true },
            { key: 'status', header: 'Status', sortable: true, sortValue: (asset) => asset.status.label, render: (asset) => <Status tone={asset.status.tone}>{asset.status.label}</Status> },
            { key: 'owner', header: 'Owner', width: 'minmax(0, 1.4fr)', render: (asset) => <UserLabel name={asset.owner} /> },
          ]}
        />
      </Specimen>

      <Grid columns="repeat(auto-fit, minmax(320px, 1fr))" gap={6}>
        <Specimen title="Status, tags and identity">
          <Inline gap={4} wrap>
            <Status tone="positive">Available</Status>
            <Status tone="info">In use</Status>
            <Status tone="warning">In maintenance</Status>
            <Status tone="negative">Expired</Status>
            <Status tone="off">Inactive</Status>
          </Inline>
          <TagList>
            <Tag>Camera</Tag>
            <Tag tone="blue">Manage</Tag>
            <Tag tone="yellow">Insights</Tag>
            <Tag tone="violet">Integrate</Tag>
            <Tag tone="green" icon={MapPin}>
              Studio A
            </Tag>
          </TagList>
          <Inline gap={3} wrap>
            <Avatar name="Marina Costa" />
            <Avatar name="Rafael Lima" tone="violet" />
            <Avatar name="Júlia Alves" tone="green" size="lg" />
            <UserLabel name="Pedro Souza" detail="Maintenance technician" tone="yellow" />
          </Inline>
          <Inline gap={3} wrap>
            <Badge>Beta</Badge>
            <Badge tone="blue">New</Badge>
            <Count>12</Count>
            <Count active>3</Count>
            <Code>FX9-77812</Code>
          </Inline>
        </Specimen>

        <Specimen title="Forms" usage="TextField · Select · TextArea · Checkbox · RadioGroup · Switch">
          <Grid columns={2} gap={4}>
            <TextField label="Asset name" required placeholder="Sony FX9" />
            <TextField label="Serial number" icon={Hash} placeholder="FX9-00000" />
            <Select
              label="Category"
              placeholder="Select"
              options={[
                { value: 'camera', label: 'Camera' },
                { value: 'lens', label: 'Lens' },
                { value: 'audio', label: 'Audio' },
              ]}
            />
            <TextField label="Purchase date" type="date" error="Enter the purchase date." />
          </Grid>
          <TextArea label="Notes" hint="Visible to the whole team." rows={3} />
          <Inline gap={6} wrap align="start">
            <RadioGroup
              name="frequency"
              label="Frequency"
              value={radio}
              onChange={setRadio}
              options={[
                { value: 'daily', label: 'Daily' },
                { value: 'weekly', label: 'Weekly' },
              ]}
            />
            <Stack gap={3}>
              <Checkbox label="Requires a check-in checklist" checked={checked} onChange={(event) => setChecked(event.target.checked)} />
              <Switch label="Notify owner" checked={enabled} onChange={setEnabled} />
            </Stack>
          </Inline>
        </Specimen>
      </Grid>

      <Specimen title="Cards and indicators" usage="Card · KpiGroup · StatCard · KeyValueList · ProgressBar">
        <KpiGroup>
          <Kpi label="Active assets" value="1,284" caption="across 6 locations" color="blue" />
          <Kpi label="Utilization" value="72%" delta="+4.2%" trend="up" color="green" />
          <Kpi label="In maintenance" value="37" delta="+5" trend="down" color="yellow" />
          <Kpi label="Inventory value" value="$3.4M" caption="depreciated" color="violet" />
        </KpiGroup>
        <Grid columns="repeat(auto-fit, minmax(240px, 1fr))" gap={4}>
          <StatCard label="Bookings today" value="42" caption="8 awaiting pickup" />
          <StatCard label="Contracts expiring" value="5" caption="in the next 30 days" tone="warning" />
          <Card title="Sony FX9" meta="A-1042" icon={Camera} actions={<IconButton icon={Pencil} label="Edit" variant="ghost" size="sm" />}>
            <KeyValueList
              items={[
                { label: 'Location', value: 'Studio A', icon: MapPin },
                { label: 'Next maintenance', value: 'Jan 12, 2027', icon: Wrench },
              ]}
            />
          </Card>
          <Card title="Storeroom capacity" variant="muted">
            <Stack gap={3}>
              <ProgressBar label="Cameras" valueLabel="18 of 25" value={72} color="blue" />
              <ProgressBar
                label="Occupancy by type"
                size="lg"
                segments={[
                  { value: 45, color: 'blue', label: 'Cameras' },
                  { value: 25, color: 'green', label: 'Lenses' },
                  { value: 15, color: 'yellow', label: 'Audio' },
                ]}
              />
            </Stack>
          </Card>
        </Grid>
      </Specimen>

      <Grid columns="minmax(0, 3fr) minmax(0, 2fr)" gap={6}>
        <Specimen title="Bar chart" usage="<BarChart data series />">
          <BarChart
            highlightIndex={5}
            series={[
              { label: 'Maintenance', color: 'blue' },
              { label: 'Rentals', color: 'green' },
              { label: 'Purchases', color: 'yellow' },
            ]}
            data={[
              { label: 'Jul', values: [12, 8, 20] },
              { label: 'Aug', values: [15, 10, 6] },
              { label: 'Sep', values: [9, 14, 12] },
              { label: 'Oct', values: [18, 9, 4] },
              { label: 'Nov', values: [11, 16, 9] },
              { label: 'Dec', values: [21, 12, 15] },
            ]}
            formatValue={(value) => `$${value}k`}
          />
        </Specimen>
        <Specimen title="Donut" usage="<DonutChart segments />">
          <DonutChart
            centerValue="1,284"
            centerLabel="assets"
            segments={[
              { label: 'Available', value: 812, color: 'green' },
              { label: 'In use', value: 398, color: 'blue' },
              { label: 'Maintenance', value: 37, color: 'yellow' },
              { label: 'Missing', value: 37, color: 'red' },
            ]}
          />
        </Specimen>
      </Grid>

      <Grid columns="repeat(auto-fit, minmax(320px, 1fr))" gap={6}>
        <Specimen title="Timeline" usage="<Timeline items />">
          <Timeline
            items={[
              {
                id: '1',
                day: 'Today',
                title: (
                  <>
                    Status changed to <ValueChange from="Available" to="In use" />
                  </>
                ),
                time: '2:32 PM',
                actor: 'Rafael Lima',
              },
              { id: '2', title: 'Booking created for the Regional Cup event', time: '9:10 AM', actor: 'Marina Costa', actorTone: 'violet' },
              { id: '3', day: 'Yesterday', title: 'Maintenance completed', time: '5:45 PM', icon: Wrench, body: 'Temperature sensor replaced and filter cleaned.' },
            ]}
          />
        </Specimen>

        <Specimen title="Feedback" usage="Banner · EmptyState · Spinner">
          <Banner tone="info" title="Annual inventory">
            The count starts on Jan 15. Book equipment ahead of time.
          </Banner>
          <Banner tone="warning">3 license contracts expire this week.</Banner>
          <Banner tone="positive">Check-in checklist completed.</Banner>
          <Banner tone="negative" title="Sync failed">
            Could not import the spreadsheet.
          </Banner>
          <Inline gap={3}>
            <Spinner size="sm" />
            <Spinner />
            <Spinner size="lg" />
          </Inline>
          <EmptyState icon={Package} title="No assets at this location" description="Register or transfer assets here." action={<Button icon={Plus}>Add asset</Button>} />
        </Specimen>
      </Grid>

      <Specimen title="Overlays" usage="Drawer · Modal · ActionMenu">
        <Inline gap={3}>
          <Button onClick={() => setDrawer(ASSETS[0] ?? null)}>Open drawer</Button>
          <Button variant="danger" onClick={() => setModal(true)}>
            Open modal
          </Button>
          <ActionMenu
            alignStart
            items={[
              { label: 'Duplicate', onSelect: () => undefined },
              { label: 'Archive', onSelect: () => undefined, disabled: true },
              { label: 'Delete', danger: true, onSelect: () => setModal(true) },
            ]}
          />
        </Inline>
      </Specimen>

      <Drawer
        open={drawer !== null}
        onClose={() => setDrawer(null)}
        title={drawer?.name ?? ''}
        meta={drawer && <Code>{drawer.id}</Code>}
        closeLabel="Close"
        footer={
          <>
            <Button onClick={() => setDrawer(null)}>Cancel</Button>
            <Button variant="primary">Save</Button>
          </>
        }
      >
        {drawer && (
          <Stack gap={5}>
            <Status tone={drawer.status.tone}>{drawer.status.label}</Status>
            <KeyValueList
              variant="filled"
              items={[
                { label: 'Serial number', value: drawer.serial },
                { label: 'Category', value: drawer.category },
                { label: 'Location', value: drawer.location },
                { label: 'Owner', value: <UserLabel name={drawer.owner} /> },
              ]}
            />
          </Stack>
        )}
      </Drawer>

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        size="sm"
        title="Delete asset?"
        description="The booking and maintenance history will be removed too."
        closeLabel="Close"
        footer={
          <>
            <Button onClick={() => setModal(false)}>Cancel</Button>
            <Button variant="danger" onClick={() => setModal(false)}>
              Delete
            </Button>
          </>
        }
      />
    </Stack>
  );
}
