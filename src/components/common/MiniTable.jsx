import { cn } from '@/utils/cn';

/**
 * Small static table for detail pages and dashboards. Use DataTable for full lists.
 * Renders stacked mobile list items below sm to avoid horizontal scrolling on phones.
 */
export default function MiniTable({ columns, rows, empty = 'Nothing to show.', onRowClick, rowKey = (r) => r.id, className }) {
  if (!rows.length) return <p className='px-5 py-8 text-center text-sm text-ink-muted'>{empty}</p>;

  const primaryCol = columns[0];
  const trailingCol = columns.length > 1 ? columns[columns.length - 1] : null;
  const middleCols = columns.length > 2 ? columns.slice(1, -1) : [];

  return (
    <div className={cn('relative', className)}>
      {/* Mobile stacked list (< sm) */}
      <ul className='divide-y divide-line sm:hidden'>
        {rows.map((r) => (
          <li
            key={rowKey(r)}
            onClick={onRowClick ? () => onRowClick(r) : undefined}
            className={cn(
              'px-4 py-3 text-sm transition-colors',
              onRowClick && 'cursor-pointer active:bg-brand-50/60'
            )}
          >
            <div className='flex items-start justify-between gap-3'>
              <div className='min-w-0 flex-1 text-ink'>{primaryCol.cell(r)}</div>
              {trailingCol ? <div className='shrink-0 text-right'>{trailingCol.cell(r)}</div> : null}
            </div>
            {middleCols.length > 0 ? (
              <div className='mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted'>
                {middleCols.map((c) => (
                  <span key={c.header} className='inline-flex items-center gap-1'>
                    <span className='text-ink-faint'>{c.header}:</span>
                    <span className='text-ink-soft'>{c.cell(r)}</span>
                  </span>
                ))}
              </div>
            ) : null}
          </li>
        ))}
      </ul>

      {/* Tablet & Desktop table (>= sm) */}
      <div className='hidden overflow-x-auto sm:block'>
        <table className='w-full min-w-[480px] text-left text-sm'>
          <thead>
            <tr className='border-b border-line bg-slate-50/80'>
              {columns.map((c) => (
                <th key={c.header} scope='col' className={cn('whitespace-nowrap px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-ink-muted', c.className)}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className='divide-y divide-line'>
            {rows.map((r) => (
              <tr key={rowKey(r)} onClick={onRowClick ? () => onRowClick(r) : undefined} className={cn('transition-colors', onRowClick && 'cursor-pointer hover:bg-brand-50/50')}>
                {columns.map((c) => (
                  <td key={c.header} className={cn('px-5 py-3 align-middle', c.className)}>
                    {c.cell(r)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
