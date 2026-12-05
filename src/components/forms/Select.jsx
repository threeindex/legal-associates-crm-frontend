import { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/utils/cn';
import { inputClasses } from './Inputs';
import {
  Select as UiSelect,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

// Radix Select cannot use an empty string as an item value, so the "clear" option uses a sentinel.
const NONE = '__none__';

const panelClass =
  'z-[70] max-h-72 w-max min-w-(--radix-select-trigger-width) max-w-[min(24rem,calc(100vw-2rem))] overflow-x-hidden overflow-y-auto rounded-md border border-line bg-white p-1 shadow-pop';

function OptionLabel({ option }) {
  return (
    <span className='min-w-0'>
      <span className='block truncate'>{option.label}</span>
      {option.description ? <span className='block truncate text-xs text-ink-muted'>{option.description}</span> : null}
    </span>
  );
}

export function Select({ value, onChange, options, placeholder = 'Select an option', invalid, disabled, id, className, allowClear, 'data-testid': dataTestId }) {
  const selected = options.find((o) => o.value === value);
  const hasValue = selected !== undefined;

  return (
    <UiSelect
      value={hasValue ? String(selected.value) : ''}
      disabled={disabled}
      onValueChange={(next) => {
        if (next === NONE) {
          onChange('');
          return;
        }
        const opt = options.find((o) => String(o.value) === next);
        onChange(opt ? opt.value : next);
      }}
    >
      <SelectTrigger
        id={id}
        data-testid={dataTestId}
        // The shadcn trigger sets data-[size=default]:h-9, which outranks a plain h-10; match it
        // so selects stay the same height as text inputs (h-10).
        className={cn(inputClasses(invalid), 'flex h-10 w-full items-center justify-between gap-2 text-left data-[size=default]:h-10', className)}
      >
        <span className={cn('truncate keep-clip', !hasValue && 'text-ink-faint')}>{hasValue ? selected.label : placeholder}</span>
      </SelectTrigger>
      <SelectContent position='popper' className={panelClass}>
        {allowClear ? (
          <SelectItem value={NONE} className='rounded-sm px-3 py-2 text-sm text-ink'>
            {placeholder}
          </SelectItem>
        ) : null}
        {options.map((o) => (
          <SelectItem
            key={String(o.value)}
            value={String(o.value)}
            disabled={o.disabled}
            className='rounded-sm px-3 py-2 text-sm text-ink'
          >
            <OptionLabel option={o} />
          </SelectItem>
        ))}
      </SelectContent>
    </UiSelect>
  );
}

/**
 * Multiple choice. Radix has no multi-select, so this is a Popover with a checkable list
 * that stays open while the user toggles options.
 */
export function MultiSelect({ value = [], onChange, options, placeholder = 'Select options', invalid, disabled, id }) {
  const [open, setOpen] = useState(false);
  const chosen = options.filter((o) => value.includes(o.value));
  const toggle = (optValue) => {
    onChange(value.includes(optValue) ? value.filter((v) => v !== optValue) : [...value, optValue]);
  };

  return (
    <Popover open={open} onOpenChange={setOpen} modal={false}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type='button'
          disabled={disabled}
          aria-haspopup='listbox'
          aria-expanded={open}
          className={cn(inputClasses(invalid), 'flex min-h-10 items-center justify-between gap-2 py-1.5 text-left')}
        >
          <span className='flex min-w-0 flex-wrap gap-1.5'>
            {chosen.length ? (
              chosen.map((o) => (
                <span key={o.value} className='rounded-full bg-brand-100 px-2.5 py-0.5 text-xs font-semibold text-brand-700'>
                  {o.label}
                </span>
              ))
            ) : (
              <span className='text-ink-faint'>{placeholder}</span>
            )}
          </span>
          <ChevronDown size={16} className='shrink-0 text-ink-muted' />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align='start'
        role='listbox'
        aria-multiselectable='true'
        className={cn(panelClass, 'w-(--radix-popover-trigger-width) p-1')}
      >
        {options.map((o) => {
          const isOn = value.includes(o.value);
          return (
            <button
              key={o.value}
              type='button'
              role='option'
              aria-selected={isOn}
              disabled={o.disabled}
              onClick={() => toggle(o.value)}
              className='flex w-full cursor-pointer select-none items-center justify-between gap-3 rounded-sm px-3 py-2 text-left text-sm text-ink hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-40'
            >
              <OptionLabel option={o} />
              <Check size={16} className={cn('shrink-0 text-brand', !isOn && 'invisible')} />
            </button>
          );
        })}
      </PopoverContent>
    </Popover>
  );
}
