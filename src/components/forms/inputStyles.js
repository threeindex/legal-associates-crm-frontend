import { cn } from '@/utils/cn';

/** Shared look of every text-like control: text, textarea, select, combobox and date picker. */
export const inputClasses = (invalid) =>
  cn(
    'block w-full rounded-md border bg-white px-3 text-sm text-ink shadow-[0_1px_0_rgba(14,27,43,0.02)] transition-colors placeholder:text-ink-faint',
    'focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-ink-muted',
    invalid
      ? 'border-danger-600 focus:border-danger-600 focus:ring-danger-600/20 focus-visible:border-danger-600 focus-visible:ring-danger-600/20'
      : 'border-line-strong hover:border-slate-400'
  );
