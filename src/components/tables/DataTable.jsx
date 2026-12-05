import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Download, EllipsisVertical, Search, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { cn } from '@/utils/cn';
import Button, { IconButton } from '@/components/common/Button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { EmptyState, TableSkeleton } from '@/components/common/States';
import { Select } from '@/components/forms/Select';
import { downloadCsv } from '@/utils/csv';
import { formatNumber } from '@/utils/format';

const PAGE_SIZES = [10, 20, 50];
// Stable fallbacks: a fresh `[]` / `{}` default on every render would hand TanStack a new
// `data` array each render, which (with auto page reset) re-renders forever and locks the tab.
const NO_FILTER_DEFS = [];
const NO_FILTERS = {};

// Below md the search field is narrow, so the placeholder falls back to a short word
// instead of being cut off. The full wording stays on desktop and in aria-label.
const MOBILE_QUERY = '(max-width: 767px)';
function subscribeMobile(cb) {
  const mq = window.matchMedia(MOBILE_QUERY);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}
const getMobile = () => window.matchMedia(MOBILE_QUERY).matches;
const getMobileServer = () => false;

function RowMenu({ actions }) {
  const visible = actions.filter((a) => !a.hidden);
  if (!visible.length) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type='button'
          aria-label='Row actions'
          onClick={(e) => e.stopPropagation()}
          className='inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-slate-100 hover:text-ink'
        >
          <EllipsisVertical size={18} />
        </button>
      </DropdownMenuTrigger>
      {/* Portalled content still bubbles through React, so clicks must not reach the row. */}
      <DropdownMenuContent
        align='end'
        onClick={(e) => e.stopPropagation()}
        className='z-[70] w-52 rounded-xl border border-line bg-white p-1 shadow-pop'
      >
        {visible.map((a) => (
          <DropdownMenuItem
            key={a.label}
            disabled={a.disabled}
            title={a.disabled ? a.disabledReason : undefined}
            onSelect={() => a.onClick()}
            className={cn(
              'gap-2.5 rounded-lg px-3 py-2.5 text-sm data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40',
              a.danger ? 'text-danger-700 focus:bg-danger-50' : 'text-ink focus:bg-slate-100'
            )}
          >
            {a.icon ? <a.icon size={16} /> : null}
            {a.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function columnLabel(colDef) {
  if (typeof colDef.header === 'string') return colDef.header;
  return colDef.id || colDef.accessorKey || '';
}

function isStatusCell(cell) {
  const id = String(cell.column.id || '').toLowerCase();
  const key = String(cell.column.columnDef.accessorKey || '').toLowerCase();
  return id === 'status' || key === 'status' || key === 'displaystatus';
}

/**
 * Data table on TanStack Table with search, filters, sorting, pagination, row actions
 * and optional browser CSV export.
 * Automatically renders a native card list + filter bottom sheet on mobile (< md).
 */
export default function DataTable({
  columns,
  data = [],
  loading = false,
  searchPlaceholder = 'Search',
  searchTourId,
  filterDefs = NO_FILTER_DEFS,
  rowActions,
  onRowClick,
  exportConfig,
  canExport = true,
  toolbar,
  empty,
  initialSort,
  initialFilters,
  pageSize = 10,
  className,
  minWidth = 760,
  dense = false,
  mobileCard,
}) {
  const isMobile = useSyncExternalStore(subscribeMobile, getMobile, getMobileServer);
  const [globalFilter, setGlobalFilter] = useState('');
  const [filters, setFilters] = useState(initialFilters || NO_FILTERS);
  const [sorting, setSorting] = useState(initialSort ? [initialSort] : []);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // With no active filter, hand TanStack the caller's own array so its row models are
  // not rebuilt on every render (it treats a new `data` reference as "data changed").
  const filtered = useMemo(() => {
    const active = filterDefs.filter((f) => {
      const v = filters[f.key];
      return v && v !== 'all';
    });
    if (!active.length) return data;
    return data.filter((row) => active.every((f) => f.match(row, filters[f.key])));
  }, [data, filterDefs, filters]);

  const allColumns = useMemo(() => {
    if (!rowActions) return columns;
    return [
      ...columns,
      {
        id: '__actions',
        header: '',
        enableSorting: false,
        meta: { className: 'w-12 text-right' },
        cell: ({ row }) => <RowMenu actions={rowActions(row.original)} />,
      },
    ];
  }, [columns, rowActions]);

  const table = useReactTable({
    data: filtered,
    columns: allColumns,
    state: { globalFilter, sorting },
    onSortingChange: (updater) => {
      setSorting(updater);
      table.setPageIndex(0);
    },
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: 'includesString',
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    // Auto reset re-queues a page reset on every data change; after a click that state
    // update runs synchronously in a microtask, so an unstable `data` prop becomes an
    // endless microtask loop that freezes the whole tab. Pages are reset explicitly
    // (search/filter handlers) and clamped below instead.
    autoResetPageIndex: false,
    initialState: { pagination: { pageSize } },
  });

  const rows = table.getRowModel().rows;
  const total = table.getFilteredRowModel().rows.length;
  const { pageIndex, pageSize: size } = table.getState().pagination;
  const lastPageIndex = Math.max(0, Math.ceil(total / size) - 1);

  // Keep the page in range when rows disappear (archive, refetch, filter).
  useEffect(() => {
    if (pageIndex > lastPageIndex) table.setPageIndex(lastPageIndex);
  }, [pageIndex, lastPageIndex, table]);
  const from = total === 0 ? 0 : pageIndex * size + 1;
  const to = Math.min((pageIndex + 1) * size, total);
  const activeFilterCount = Object.values(filters).filter((v) => v && v !== 'all').length;
  const hasFilters = Boolean(globalFilter) || activeFilterCount > 0;

  const exportRows = () => {
    const rowsToExport = table.getSortedRowModel().rows.map((r) => r.original);
    downloadCsv(exportConfig.filename, rowsToExport, exportConfig.columns);
  };

  return (
    <div className={cn('overflow-hidden rounded-card border border-line bg-white shadow-card', className)}>
      {/* Toolbar */}
      <div className='flex flex-col gap-2 border-b border-line px-3 py-2.5 sm:px-4 sm:py-3 md:flex-row md:flex-wrap md:items-center md:gap-3'>
        <div className='flex items-center gap-2 md:min-w-52 md:flex-1 md:max-w-sm'>
          <div className='relative min-w-0 flex-1'>
            <Search size={15} className='pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted' />
            <input
              data-testid='table-search'
              data-tour-id={searchTourId || undefined}
              value={globalFilter}
              onChange={(e) => {
                setGlobalFilter(e.target.value);
                table.setPageIndex(0);
              }}
              placeholder={isMobile ? 'Search' : searchPlaceholder}
              aria-label={searchPlaceholder}
              className='h-9 w-full rounded-full border border-line-strong bg-white pl-9 pr-8 text-[13px] placeholder:text-ink-faint md:text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 md:h-10'
            />
            {globalFilter ? (
              <button
                type='button'
                aria-label='Clear search'
                onClick={() => {
                  setGlobalFilter('');
                  table.setPageIndex(0);
                }}
                className='absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-muted hover:text-ink'
              >
                <X size={14} />
              </button>
            ) : null}
          </div>

          {/* Mobile filter sheet trigger (compact side-by-side) */}
          {filterDefs.length > 0 ? (
            <button
              type='button'
              onClick={() => setMobileFiltersOpen(true)}
              aria-label={activeFilterCount > 0 ? `Filters (${activeFilterCount} active)` : 'Filters'}
              className={cn(
                'relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors md:hidden',
                activeFilterCount > 0
                  ? 'border-brand bg-brand-50 text-brand-700'
                  : 'border-line-strong bg-white text-ink-soft hover:bg-slate-50 hover:text-ink'
              )}
            >
              <SlidersHorizontal size={15} />
              {activeFilterCount > 0 ? (
                <span className='absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white'>
                  {activeFilterCount}
                </span>
              ) : null}
            </button>
          ) : null}

          {/* Mobile compact Export CSV icon button (same row as search & filters) */}
          {exportConfig ? (
            <button
              type='button'
              onClick={exportRows}
              disabled={!canExport || total === 0}
              aria-label='Export CSV'
              title={!canExport ? 'Your role does not include export' : total === 0 ? 'Nothing to export' : 'Export CSV'}
              className='inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line-strong bg-white text-ink-soft transition-colors hover:bg-slate-50 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 md:hidden'
            >
              <Download size={15} />
            </button>
          ) : null}
        </div>

        {/* Desktop inline filters */}
        {filterDefs.map((f) => (
          <div key={f.key} className='hidden w-44 md:block'>
            <Select
              value={filters[f.key] || 'all'}
              onChange={(v) => {
                setFilters((s) => ({ ...s, [f.key]: v }));
                table.setPageIndex(0);
              }}
              options={[{ value: 'all', label: `All ${f.label.toLowerCase()}` }, ...f.options]}
              className='h-10 rounded-full'
            />
          </div>
        ))}

        {hasFilters ? (
          <Button
            variant='ghost'
            size='sm'
            className='hidden md:inline-flex'
            onClick={() => {
              setGlobalFilter('');
              setFilters(NO_FILTERS);
              table.setPageIndex(0);
            }}
          >
            Clear filters
          </Button>
        ) : null}

        {toolbar || exportConfig ? (
          <div className={cn('flex flex-wrap items-center justify-between gap-2 md:ml-auto md:justify-end', !toolbar && 'hidden md:flex')}>
            {toolbar}
            {exportConfig ? (
              <Button
                variant='secondary'
                size='sm'
                icon={Download}
                className='hidden md:inline-flex'
                onClick={exportRows}
                disabled={!canExport || total === 0}
                disabledReason={!canExport ? 'Your role does not include export' : 'Nothing to export'}
              >
                Export CSV
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Body */}
      {loading ? (
        <TableSkeleton cols={Math.min(columns.length, 6)} />
      ) : rows.length === 0 ? (
        hasFilters ? (
          <EmptyState
            icon={Search}
            title='No matching records'
            description='Try a different search or clear the filters.'
            action={
              <Button
                variant='secondary'
                onClick={() => {
                  setGlobalFilter('');
                  setFilters({});
                  table.setPageIndex(0);
                }}
              >
                Clear filters
              </Button>
            }
          />
        ) : (
          empty || <EmptyState title='Nothing here yet' description='Records will appear here once they are added.' />
        )
      ) : (
        <>
          {/* Mobile card list (< md) */}
          <div className='divide-y divide-line md:hidden'>
            {rows.map((row) => {
              if (mobileCard) {
                return (
                  <div
                    key={row.id}
                    onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                    className={cn('p-4 transition-colors', onRowClick && 'cursor-pointer active:bg-brand-50/60')}
                  >
                    {mobileCard(row.original, rowActions ? <RowMenu actions={rowActions(row.original)} /> : null)}
                  </div>
                );
              }

              const visibleCells = row.getVisibleCells();
              const actionCell = visibleCells.find((c) => c.column.id === '__actions');
              const dataCells = visibleCells.filter((c) => c.column.id !== '__actions');
              const primaryCell = dataCells[0];
              const statusCell = dataCells.slice(1).find(isStatusCell);
              const detailCells = dataCells.slice(1).filter((c) => c !== statusCell).slice(0, 4);

              return (
                <div
                  key={row.id}
                  onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                  className={cn(
                    'px-3.5 py-3 transition-colors',
                    onRowClick && 'cursor-pointer active:bg-brand-50/60'
                  )}
                >
                  <div className='flex items-start justify-between gap-2'>
                    <div className='min-w-0 flex-1'>
                      {primaryCell ? flexRender(primaryCell.column.columnDef.cell, primaryCell.getContext()) : null}
                    </div>
                    <div className='flex shrink-0 items-center gap-1'>
                      {statusCell ? flexRender(statusCell.column.columnDef.cell, statusCell.getContext()) : null}
                      {actionCell ? flexRender(actionCell.column.columnDef.cell, actionCell.getContext()) : null}
                    </div>
                  </div>
                  {detailCells.length > 0 ? (
                    <dl className='mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-line/70 pt-2'>
                      {detailCells.map((cell) => {
                        const label = columnLabel(cell.column.columnDef);
                        return (
                          <div key={cell.id} className='min-w-0'>
                            {label ? (
                              <dt className='text-[10px] font-semibold uppercase tracking-wide text-ink-muted'>{label}</dt>
                            ) : null}
                            <dd className='mt-0.5 truncate text-xs text-ink'>
                              {flexRender(cell.column.columnDef.cell, cell.getContext())}
                            </dd>
                          </div>
                        );
                      })}
                    </dl>
                  ) : null}
                </div>
              );
            })}
          </div>

          {/* Desktop & tablet table (>= md) */}
          <div className='relative hidden overflow-x-auto md:block'>
            <table className='w-full text-left text-sm' style={{ minWidth }}>
              <thead className='bg-slate-50/90'>
                {table.getHeaderGroups().map((hg) => (
                  <tr key={hg.id}>
                    {hg.headers.map((h) => {
                      const sortable = h.column.getCanSort();
                      const dir = h.column.getIsSorted();
                      return (
                        <th
                          key={h.id}
                          scope='col'
                          className={cn(
                            'whitespace-nowrap border-b border-line px-4 py-3 text-xs font-semibold uppercase tracking-wide text-ink-muted',
                            h.column.columnDef.meta?.className
                          )}
                        >
                          {h.isPlaceholder ? null : sortable ? (
                            <button
                              type='button'
                              onClick={h.column.getToggleSortingHandler()}
                              className='inline-flex items-center gap-1.5 uppercase hover:text-ink'
                            >
                              {flexRender(h.column.columnDef.header, h.getContext())}
                              {dir === 'asc' ? <ArrowUp size={13} /> : dir === 'desc' ? <ArrowDown size={13} /> : <ArrowUpDown size={13} className='opacity-40' />}
                            </button>
                          ) : (
                            flexRender(h.column.columnDef.header, h.getContext())
                          )}
                        </th>
                      );
                    })}
                  </tr>
                ))}
              </thead>
              <tbody className='divide-y divide-line'>
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                    className={cn('transition-colors', onRowClick && 'cursor-pointer hover:bg-brand-50/50')}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        className={cn('px-4 align-middle text-ink', dense ? 'py-2.5' : 'py-3.5', cell.column.columnDef.meta?.className)}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Pagination */}
      {!loading && total > 0 ? (
        <div className='flex flex-wrap items-center justify-between gap-3 border-t border-line px-3.5 py-3 text-[13px] text-ink-muted sm:px-4'>
          <p className='tabular-nums'>
            Showing {formatNumber(from)}–{formatNumber(to)} of {formatNumber(total)}
          </p>
          <div className='flex items-center gap-3'>
            <div className='hidden items-center gap-2 sm:flex'>
              <span>Rows</span>
              <div className='w-20'>
                <Select
                  value={size}
                  onChange={(v) => table.setPageSize(Number(v))}
                  options={PAGE_SIZES.map((n) => ({ value: n, label: String(n) }))}
                  className='h-8 rounded-full px-3 text-[13px]'
                />
              </div>
            </div>
            <div className='flex items-center gap-1'>
              <IconButton icon={ChevronLeft} label='Previous page' size='sm' variant='outline' disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()} />
              <span className='px-2 font-medium tabular-nums text-ink'>
                {pageIndex + 1} / {Math.max(table.getPageCount(), 1)}
              </span>
              <IconButton icon={ChevronRight} label='Next page' size='sm' variant='outline' disabled={!table.getCanNextPage()} onClick={() => table.nextPage()} />
            </div>
          </div>
        </div>
      ) : null}

      {/* Mobile Filters Bottom Sheet */}
      {filterDefs.length > 0 ? (
        <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
          <SheetContent side='bottom' showCloseButton={false} className='max-h-[80dvh] gap-0 rounded-t-2xl border-0 bg-white p-0 shadow-pop'>
            <div className='flex justify-center pt-2.5 pb-1'>
              <span className='h-1 w-10 rounded-full bg-slate-300' aria-hidden='true' />
            </div>
            <div className='flex items-center justify-between border-b border-line px-5 py-3'>
              <div>
                <SheetTitle className='text-base font-bold text-ink'>Filters</SheetTitle>
                <SheetDescription className='text-xs text-ink-muted'>Narrow down the displayed records</SheetDescription>
              </div>
              <IconButton icon={X} label='Close filters' size='sm' onClick={() => setMobileFiltersOpen(false)} />
            </div>
            <div className='min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4'>
              {filterDefs.map((f) => (
                <div key={f.key}>
                  <label className='mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-muted'>{f.label}</label>
                  <Select
                    value={filters[f.key] || 'all'}
                    onChange={(v) => {
                      setFilters((s) => ({ ...s, [f.key]: v }));
                      table.setPageIndex(0);
                    }}
                    options={[{ value: 'all', label: `All ${f.label.toLowerCase()}` }, ...f.options]}
                  />
                </div>
              ))}
            </div>
            <div className='flex items-center justify-between gap-2 border-t border-line bg-slate-50/70 px-5 py-3.5 pb-[calc(0.875rem+var(--safe-bottom))]'>
              <Button
                variant='ghost'
                size='sm'
                disabled={!hasFilters}
                onClick={() => {
                  setGlobalFilter('');
                  setFilters({});
                  table.setPageIndex(0);
                }}
              >
                Reset all
              </Button>
              <Button size='sm' onClick={() => setMobileFiltersOpen(false)}>
                Show {formatNumber(total)} result{total === 1 ? '' : 's'}
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      ) : null}
    </div>
  );
}
