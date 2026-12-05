import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { cn } from '@/utils/cn';

/**
 * Master-detail left Categories sidebar with search and per-category live item counts.
 */
export default function CategoryRail({
  categories = [],
  countsByCategory = {},
  totalCount = 0,
  selectedId = '',
  onSelect,
  allLabel = 'All items',
}) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter((c) => c.name.toLowerCase().includes(q));
  }, [categories, query]);

  return (
    <div className='flex h-full flex-col'>
      <div className='flex h-[88px] shrink-0 flex-col justify-between border-b border-line px-4 py-3'>
        <div className='flex items-center gap-2 pr-9'>
          <h2 className='text-sm font-bold text-ink'>Categories</h2>
          <span className='inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-50 px-1.5 text-[11px] font-semibold text-brand-700'>
            {categories.length}
          </span>
        </div>
        <div className='relative'>
          <Search size={14} className='pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-faint' />
          <input
            type='text'
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Search categories'
            className='h-8 w-full rounded-lg border border-line bg-slate-50 pl-8 pr-2.5 text-xs text-ink placeholder:text-ink-faint transition-colors focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/15'
          />
        </div>
      </div>

      <nav aria-label='Categories' className='min-h-0 flex-1 overflow-y-auto p-2'>
        <button
          type='button'
          onClick={() => onSelect('')}
          className={cn(
            'mb-0.5 flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-[13px] transition-colors',
            selectedId === '' ? 'bg-brand-50 font-semibold text-brand-700' : 'font-medium text-ink-soft hover:bg-slate-50 hover:text-ink'
          )}
        >
          <span className='truncate'>{allLabel}</span>
          <span
            className={cn(
              'inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums',
              selectedId === '' ? 'bg-brand-100 text-brand-700' : 'bg-slate-100 text-ink-muted'
            )}
          >
            {totalCount}
          </span>
        </button>

        {filtered.map((c) => {
          const count = countsByCategory[c.id] || 0;
          const active = selectedId === c.id;
          return (
            <button
              key={c.id}
              type='button'
              onClick={() => onSelect(c.id)}
              className={cn(
                'mb-0.5 flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-[13px] transition-colors',
                active ? 'bg-brand-50 font-semibold text-brand-700' : 'font-medium text-ink-soft hover:bg-slate-50 hover:text-ink'
              )}
            >
              <span className='truncate'>{c.name}</span>
              <span
                className={cn(
                  'inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums',
                  active ? 'bg-brand-100 text-brand-700' : 'bg-slate-100 text-ink-muted'
                )}
              >
                {count}
              </span>
            </button>
          );
        })}

        {filtered.length === 0 ? <p className='px-3 py-4 text-center text-xs text-ink-faint'>No matching categories</p> : null}
      </nav>
    </div>
  );
}
