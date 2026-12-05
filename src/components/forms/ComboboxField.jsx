import { useMemo, useState } from 'react';
import { Check, ChevronDown, Plus } from 'lucide-react';
import { cn } from '@/utils/cn';
import { inputClasses } from './Inputs';
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover';

const CREATE = '__create__';

/**
 * Searchable picker on the shadcn Popover. Options: { value, label, description, keywords }.
 * Type to filter, use arrow keys and Enter to choose. onCreate(query) adds an inline "create new" row.
 */
export default function ComboboxField({
  value,
  onChange,
  options,
  placeholder = 'Search',
  invalid,
  disabled,
  id,
  onCreate,
  createLabel = 'Create new',
  emptyText = 'No matches found',
  'data-testid': dataTestId,
}) {
  const [open, setOpen] = useState(false);
  // null while the user has not typed, so the input shows the selected label.
  const [query, setQuery] = useState(null);
  const [active, setActive] = useState(0);
  const selected = options.find((o) => o.value === value) || null;
  const term = (query ?? '').trim().toLowerCase();

  const rows = useMemo(() => {
    const matches = !term
      ? options
      : options.filter((o) => `${o.label} ${o.description || ''} ${o.keywords || ''}`.toLowerCase().includes(term));
    const list = matches.slice(0, 60).map((o) => ({ ...o, _create: false }));
    if (onCreate) list.push({ value: CREATE, label: createLabel, _create: true });
    return list;
  }, [options, term, onCreate, createLabel]);

  const close = () => {
    setOpen(false);
    setQuery(null);
    setActive(0);
  };

  const choose = (row) => {
    if (!row) return;
    if (row._create) onCreate?.((query ?? '').trim());
    else onChange(row.value);
    close();
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((i) => (rows.length ? (i + step + rows.length) % rows.length : 0));
    } else if (e.key === 'Enter' && open) {
      e.preventDefault();
      choose(rows[active]);
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      close();
    }
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => (next ? setOpen(true) : close())}
      modal={false}
    >
      <PopoverAnchor asChild>
        <div className='relative'>
          <input
            id={id}
            role='combobox'
            aria-expanded={open}
            aria-autocomplete='list'
            autoComplete='off'
            disabled={disabled}
            placeholder={placeholder}
            data-testid={dataTestId}
            value={query ?? selected?.label ?? ''}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
              setOpen(true);
            }}
            onKeyDown={onKeyDown}
            className={cn(inputClasses(invalid), 'h-10 pr-9')}
          />
          <button
            type='button'
            tabIndex={-1}
            aria-label='Toggle options'
            disabled={disabled}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => (open ? close() : setOpen(true))}
            className='absolute inset-y-0 right-0 flex w-9 items-center justify-center text-ink-muted disabled:opacity-40'
          >
            <ChevronDown size={16} />
          </button>
        </div>
      </PopoverAnchor>
      <PopoverContent
        align='start'
        sideOffset={6}
        onOpenAutoFocus={(e) => e.preventDefault()}
        className='z-70 max-h-72 w-(--radix-popper-anchor-width) min-w-64 overflow-auto rounded-md border border-line bg-white p-1 shadow-pop'
      >
        {rows.length === 0 ? <p className='px-3 py-3 text-sm text-ink-muted'>{emptyText}</p> : null}
        {rows.map((row, index) => {
          const isActive = index === active;
          if (row._create) {
            return (
              <button
                key={CREATE}
                type='button'
                role='option'
                data-create='true'
                aria-selected={isActive}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(row)}
                className={cn(
                  'flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm font-semibold text-brand-700',
                  isActive && 'bg-brand-50'
                )}
              >
                <Plus size={16} />
                {term ? `${createLabel}: ${(query ?? '').trim()}` : createLabel}
              </button>
            );
          }
          const isSelected = selected?.value === row.value;
          return (
            <button
              key={String(row.value)}
              type='button'
              role='option'
              aria-selected={isSelected}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(index)}
              onClick={() => choose(row)}
              className={cn(
                'flex w-full cursor-pointer items-center justify-between gap-3 rounded-sm px-3 py-2 text-left text-sm',
                isActive && 'bg-brand-50'
              )}
            >
              <span className='min-w-0'>
                <span className='block truncate font-medium text-ink'>{row.label}</span>
                {row.description ? <span className='block truncate text-xs text-ink-muted'>{row.description}</span> : null}
              </span>
              <Check size={16} className={cn('shrink-0 text-brand', !isSelected && 'invisible')} />
            </button>
          );
        })}
      </PopoverContent>
    </Popover>
  );
}
