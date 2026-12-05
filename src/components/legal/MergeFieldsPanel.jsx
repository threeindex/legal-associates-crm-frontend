import { Check, ChevronDown, ChevronsRight, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { cn } from '@/utils/cn';

/**
 * Docked side panel listing every merge field (or form value) that can be inserted into the
 * editor. Full labels wrap instead of being cut off, the token sits under its label, a search
 * box narrows long lists, groups collapse, and fields already used in the text are ticked.
 *
 * groups: [{ label, fields: [{ key, label, text? }] }]
 * insertValues: list form values (insert the value) instead of {{tokens}}.
 */
export default function MergeFieldsPanel({ groups, insertValues = false, usedKeys, onInsert, onClose, className }) {
  const [query, setQuery] = useState('');
  const [collapsed, setCollapsed] = useState(() => new Set());

  const q = query.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      groups
        .map((g) => ({
          ...g,
          fields: g.fields.filter((f) => {
            if (insertValues && !f.text) return false;
            if (!q) return true;
            return f.label.toLowerCase().includes(q) || f.key.toLowerCase().includes(q) || (f.text || '').toLowerCase().includes(q);
          }),
        }))
        .filter((g) => g.fields.length),
    [groups, q, insertValues]
  );

  const toggleGroup = (label) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });

  const title = insertValues ? 'Insert value' : 'Insert field';

  return (
    <aside
      data-testid='merge-fields-panel'
      aria-label={title}
      className={cn('no-print relative h-full min-h-0 w-72 shrink-0 flex-col overflow-hidden border-l border-line bg-white', className)}
    >
      <div className='flex items-start justify-between gap-2 border-b border-line px-4 py-3'>
        <div className='min-w-0'>
          <h2 className='text-sm font-bold text-ink'>{title}</h2>
          <p className='mt-0.5 text-xs text-ink-muted'>Click to add it where the cursor is.</p>
        </div>
        <button
          type='button'
          onClick={onClose}
          title='Collapse panel'
          aria-label='Collapse fields panel'
          className='inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-line bg-white text-ink-muted transition-colors hover:bg-slate-100 hover:text-ink'
        >
          <ChevronsRight size={15} />
        </button>
      </div>

      <div className='border-b border-line px-3 py-2.5'>
        <div className='relative'>
          <Search size={14} className='pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted' />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Search fields'
            aria-label='Search fields'
            data-testid='merge-fields-search'
            className='h-9 w-full rounded-lg border border-line-strong bg-white pl-8 pr-8 text-[13px] placeholder:text-ink-faint focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20'
          />
          {query ? (
            <button
              type='button'
              aria-label='Clear search'
              onClick={() => setQuery('')}
              className='absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1 text-ink-muted hover:text-ink'
            >
              <X size={13} />
            </button>
          ) : null}
        </div>
      </div>

      <div className='relative min-h-0 flex-1 overflow-y-auto px-2 py-2'>
        {filtered.length ? (
          filtered.map((group) => {
            const open = q || !collapsed.has(group.label);
            return (
              <section key={group.label} className='mb-1.5'>
                <button
                  type='button'
                  onClick={() => toggleGroup(group.label)}
                  aria-expanded={!!open}
                  className='flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-[11px] font-bold uppercase tracking-wider text-ink-faint hover:text-ink-muted'
                >
                  <span className='min-w-0 truncate'>
                    {group.label} <span className='font-semibold normal-case tracking-normal'>({group.fields.length})</span>
                  </span>
                  <ChevronDown size={14} className={cn('shrink-0 transition-transform', !open && '-rotate-90')} />
                </button>
                {open ? (
                  <ul className='space-y-0.5'>
                    {group.fields.map((f) => {
                      const used = !insertValues && usedKeys?.has(f.key);
                      return (
                        <li key={f.key}>
                          <button
                            type='button'
                            data-testid={`merge-field-${f.key}`}
                            // Keep the editor selection so the text lands at the cursor.
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => onInsert(insertValues ? f.text : `{{${f.key}}}`)}
                            className='group relative flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-brand-50 focus-visible:bg-brand-50 focus-visible:outline-none'
                          >
                            <span className='min-w-0 flex-1'>
                              <span className='block text-[13px] font-medium leading-snug text-ink'>{f.label}</span>
                              <span className='mt-0.5 block break-all font-mono text-[11px] leading-snug text-ink-muted group-hover:text-brand-700'>
                                {insertValues ? f.text : `{{${f.key}}}`}
                              </span>
                            </span>
                            {used ? (
                              <span title='Already used in this text' className='mt-0.5 inline-flex shrink-0 items-center text-success-600'>
                                <Check size={14} />
                                <span className='sr-only'>Used</span>
                              </span>
                            ) : null}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </section>
            );
          })
        ) : (
          <p className='px-2 py-6 text-center text-xs text-ink-muted'>{q ? `No field matches "${query}".` : 'No fields to insert yet.'}</p>
        )}
      </div>
    </aside>
  );
}
