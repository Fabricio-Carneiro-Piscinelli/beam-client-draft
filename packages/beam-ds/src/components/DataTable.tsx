import { useMemo, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import {
  createSortedRowModel,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_datetime,
  sortFn_text,
  tableFeatures,
  useTable,
  type ColumnDef,
  type RowData,
  type RowSelectionState,
  type SortingState,
  type Updater,
} from '@tanstack/react-table';
import { cn } from '../lib/cn';
import { Icon } from './Icon';
import { EmptyState } from './feedback';

/** TanStack Table features used by the table: client-side sorting and row selection. */
const features = tableFeatures({
  rowSortingFeature,
  rowSelectionFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric, text: sortFn_text, datetime: sortFn_datetime, basic: sortFn_basic },
});
type Features = typeof features;

export type SortValue = string | number | Date | boolean | null | undefined;

export interface DataTableColumn<Row> {
  /** Column identifier; without `render`, it is also the key read from each row. */
  key: string;
  header: ReactNode;
  /** Grid track: "2fr", "120px", "minmax(0, 1fr)". Default "minmax(0, 1fr)". */
  width?: string;
  align?: 'start' | 'center' | 'end';
  /** Allows wrapping (default: truncates with an ellipsis). */
  wrap?: boolean;
  render?: (row: Row) => ReactNode;
  /** Sorts when the header is clicked (asc → desc → unsorted). */
  sortable?: boolean;
  /** Value used for sorting. Default: row[key]. Use it when the cell shows something else (e.g. status). */
  sortValue?: (row: Row) => SortValue;
}

export interface DataTableProps<Row> {
  columns: DataTableColumn<Row>[];
  rows: Row[];
  /** Default: row.id. */
  getRowId?: (row: Row, index: number) => string;
  onRowClick?: (row: Row) => void;
  /** Shows checkboxes. With selectedIds/onSelectionChange the selection is controlled. */
  selectable?: boolean;
  selectedIds?: string[];
  onSelectionChange?: (ids: string[]) => void;
  /** Initial order, e.g. { key: 'updatedAt', desc: true }. The column must be `sortable`. */
  defaultSort?: { key: string; desc?: boolean };
  /** Content on the right of each row, usually an <ActionMenu>. */
  rowActions?: (row: Row) => ReactNode;
  /** Shown when there are no rows. */
  empty?: ReactNode;
  label?: string;
  selectAllLabel?: string;
  selectRowLabel?: string;
}

function defaultRowId(row: unknown, index: number): string {
  const id = (row as { id?: unknown }).id;
  return id === undefined || id === null ? String(index) : String(id);
}

function readKey(row: unknown, key: string): unknown {
  return (row as Record<string, unknown>)[key];
}

function cellValue(row: unknown, key: string): ReactNode {
  const value = readKey(row, key);
  if (value === null || value === undefined) return '—';
  if (typeof value === 'string' || typeof value === 'number') return value;
  return String(value);
}

const ALIGN = { start: '', center: 'justify-self-center text-center', end: 'justify-self-end text-end' } as const;
const CELLS = 'grid min-w-0 flex-1 items-center gap-x-4 px-3';
const CHECKBOX = 'm-0 size-4 cursor-pointer accent-action';

const cellClass = (column: Pick<DataTableColumn<unknown>, 'wrap' | 'align'>) =>
  cn('min-w-0', column.wrap ? 'overflow-hidden break-words' : 'truncate', ALIGN[column.align ?? 'start']);

/**
 * The product's table: a subtle header and each row as a rounded gray block.
 * Columns use CSS grid, so `width` accepts fr, px or minmax(). Sorting and selection come from
 * TanStack Table.
 */
export function DataTable<Row extends RowData>({
  columns,
  rows,
  getRowId = defaultRowId,
  onRowClick,
  selectable = false,
  selectedIds,
  onSelectionChange,
  defaultSort,
  rowActions,
  empty,
  label,
  selectAllLabel = 'Select all',
  selectRowLabel = 'Select row',
}: DataTableProps<Row>) {
  const [sorting, setSorting] = useState<SortingState>(defaultSort ? [{ id: defaultSort.key, desc: defaultSort.desc ?? false }] : []);
  const [ownSelection, setOwnSelection] = useState<RowSelectionState>({});
  const rowSelection = useMemo<RowSelectionState>(
    () => (selectedIds ? Object.fromEntries(selectedIds.map((id) => [id, true as const])) : ownSelection),
    [selectedIds, ownSelection],
  );

  const columnDefs = useMemo(
    () =>
      columns.map(
        (column): ColumnDef<Features, Row> => ({
          id: column.key,
          accessorFn: (row) => (column.sortValue ? column.sortValue(row) : readKey(row, column.key)),
          enableSorting: column.sortable ?? false,
          sortUndefined: 'last',
        }),
      ),
    [columns],
  );

  const onRowSelectionChange = (updater: Updater<RowSelectionState>) => {
    const next = typeof updater === 'function' ? updater(rowSelection) : updater;
    if (!selectedIds) setOwnSelection(next);
    onSelectionChange?.(Object.keys(next).filter((id) => next[id]));
  };

  const table = useTable({
    features,
    columns: columnDefs,
    data: rows,
    getRowId,
    state: { sorting, rowSelection },
    onSortingChange: setSorting,
    onRowSelectionChange,
    enableRowSelection: selectable,
    enableMultiSort: false,
  });

  const template = columns.map((column) => column.width ?? 'minmax(0, 1fr)').join(' ');
  const tableRows = table.getRowModel().rows;

  return (
    <div className="flex flex-col gap-2" role="table" aria-label={label}>
      <div className="flex min-h-8 items-center whitespace-nowrap text-sm text-fg-subtle" role="row">
        {selectable && (
          <span className="flex w-7 flex-none items-center">
            <input
              type="checkbox"
              className={CHECKBOX}
              aria-label={selectAllLabel}
              checked={table.getIsAllRowsSelected()}
              ref={(element) => {
                if (element) element.indeterminate = table.getIsSomeRowsSelected() && !table.getIsAllRowsSelected();
              }}
              onChange={table.getToggleAllRowsSelectedHandler()}
            />
          </span>
        )}
        <div className={CELLS} style={{ gridTemplateColumns: template }}>
          {columns.map((column) => {
            const state = table.getColumn(column.key);
            const sorted = state?.getIsSorted() ?? false;
            const canSort = state?.getCanSort() ?? false;
            return (
              <span
                key={column.key}
                role="columnheader"
                aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : canSort ? 'none' : undefined}
                className={cellClass(column)}
              >
                {canSort ? (
                  <button
                    type="button"
                    className={cn('inline-flex max-w-full cursor-pointer items-center gap-1 hover:text-fg-heading', sorted && 'text-fg-heading')}
                    onClick={state?.getToggleSortingHandler()}
                  >
                    <span className="truncate">{column.header}</span>
                    <Icon
                      icon={sorted === 'asc' ? ArrowUp : sorted === 'desc' ? ArrowDown : ChevronsUpDown}
                      size={12}
                      tone={sorted ? 'inherit' : 'muted'}
                    />
                  </button>
                ) : (
                  column.header
                )}
              </span>
            );
          })}
        </div>
        {rowActions && <span className="w-11 flex-none" />}
      </div>

      {tableRows.length === 0 && <div className="py-6">{empty ?? <EmptyState title="No results" plain />}</div>}

      {tableRows.map((row) => {
        const selected = row.getIsSelected();
        const open = onRowClick ? () => onRowClick(row.original) : undefined;
        const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
          if (open && event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            open();
          }
        };
        return (
          <div key={row.id} role="row" aria-selected={selectable ? selected : undefined} className="flex items-stretch">
            {selectable && (
              <span className="flex w-7 flex-none items-center">
                <input
                  type="checkbox"
                  className={CHECKBOX}
                  aria-label={selectRowLabel}
                  checked={selected}
                  onChange={row.getToggleSelectedHandler()}
                />
              </span>
            )}
            <div
              className={cn(
                CELLS,
                'min-h-12 rounded-lg bg-surface-muted py-2 text-fg',
                selected && 'bg-surface-selected ring-1 ring-blue-200 ring-inset',
                open && 'cursor-pointer transition-colors hover:bg-surface-strong',
              )}
              style={{ gridTemplateColumns: template }}
              tabIndex={open ? 0 : undefined}
              onClick={open}
              onKeyDown={open ? onKeyDown : undefined}
            >
              {columns.map((column) => (
                <span key={column.key} role="cell" className={cellClass(column)}>
                  {column.render ? column.render(row.original) : cellValue(row.original, column.key)}
                </span>
              ))}
            </div>
            {rowActions && <span className="flex w-11 flex-none items-center justify-end">{rowActions(row.original)}</span>}
          </div>
        );
      })}
    </div>
  );
}
