import { CalendarDays } from 'lucide-react';
import { forwardRef, useState } from 'react';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/utils/cn';
import { formatDate } from '@/utils/format';
import { inputClasses } from './inputStyles';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Parses yyyy-mm-dd as a local date, so no timezone can shift it by a day. */
function fromIso(iso) {
  if (!ISO_DATE.test(iso || '')) return undefined;
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function toIso(date) {
  if (!date) return '';
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${mm}-${dd}`;
}

/**
 * Calendar date picker (shadcn Calendar in a popover). It replaces the browser's native date input
 * and keeps its contract: the value is an ISO yyyy-mm-dd string ('' when empty), min and max are
 * ISO strings, and onChange receives { target: { value, name } } so existing handlers work as is.
 */
const DatePicker = forwardRef(function DatePicker(
  { id, name, value, onChange, onBlur, min, max, invalid, disabled, placeholder = 'Select date', className, 'aria-label': ariaLabel, 'data-testid': dataTestId },
  ref
) {
  const [open, setOpen] = useState(false);
  const selected = fromIso(value);
  const minDate = fromIso(min);
  const maxDate = fromIso(max);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayAllowed = (!minDate || today >= minDate) && (!maxDate || today <= maxDate);
  const disabledDays = [minDate && { before: minDate }, maxDate && { after: maxDate }].filter(Boolean);
  const anchor = selected ?? (minDate && minDate > today ? minDate : maxDate && maxDate < today ? maxDate : today);

  const emit = (next) => {
    onChange?.({ target: { value: next, name, id }, type: 'change' });
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          ref={ref}
          id={id}
          name={name}
          type='button'
          disabled={disabled}
          onBlur={onBlur}
          aria-label={ariaLabel}
          data-testid={dataTestId}
          aria-invalid={invalid || undefined}
          className={cn(inputClasses(invalid), 'flex h-10 items-center justify-between gap-2 text-left', !selected && 'text-ink-faint', className)}
        >
          <span className='truncate keep-clip'>{selected ? formatDate(value) : placeholder}</span>
          <CalendarDays size={16} className='shrink-0 text-ink-muted' />
        </button>
      </PopoverTrigger>
      <PopoverContent align='start' className='z-[70] w-auto overflow-hidden rounded-md border-line p-0 shadow-pop'>
        <Calendar
          mode='single'
          required
          selected={selected}
          onSelect={(day) => emit(toIso(day))}
          defaultMonth={anchor}
          disabled={disabledDays}
          captionLayout='dropdown'
          startMonth={new Date(Math.min(2000, anchor.getFullYear()), 0)}
          endMonth={new Date(Math.max(2100, anchor.getFullYear()), 11)}
        />
        <div className='flex items-center justify-between border-t border-line px-3 py-2'>
          <button
            type='button'
            disabled={!value}
            onClick={() => emit('')}
            className='rounded-md px-2 py-1 text-xs font-semibold text-brand hover:bg-brand-50 disabled:cursor-not-allowed disabled:text-ink-faint disabled:hover:bg-transparent'
          >
            Clear
          </button>
          <button
            type='button'
            disabled={!todayAllowed}
            onClick={() => emit(toIso(today))}
            className='rounded-md px-2 py-1 text-xs font-semibold text-brand hover:bg-brand-50 disabled:cursor-not-allowed disabled:text-ink-faint disabled:hover:bg-transparent'
          >
            Today
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
});

export default DatePicker;
