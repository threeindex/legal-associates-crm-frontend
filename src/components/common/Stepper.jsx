import { Check } from 'lucide-react';
import { cn } from '@/utils/cn';

/**
 * Multi-step form progress. steps: array of labels, current: zero-based index.
 * Phones get a compact "Step 1 of 3" header with a segmented bar; wider screens get the full
 * numbered trail joined by connector lines.
 */
export default function Stepper({ steps, current, className }) {
  const next = steps[current + 1];
  return (
    <div className={cn('mb-4 sm:mb-6', className)}>
      <div className='sm:hidden' aria-hidden='true'>
        <div className='flex items-baseline justify-between gap-3'>
          <p className='text-[15px] font-semibold leading-snug text-ink'>{steps[current]}</p>
          <p className='shrink-0 text-xs font-medium tabular-nums text-ink-muted'>
            Step {current + 1} of {steps.length}
          </p>
        </div>
        <div className='mt-2 flex gap-1.5'>
          {steps.map((label, i) => (
            <span
              key={label}
              className={cn('h-1.5 flex-1 rounded-full transition-colors', i < current ? 'bg-success-600' : i === current ? 'bg-brand' : 'bg-slate-200')}
            />
          ))}
        </div>
        {next ? <p className='mt-1.5 text-xs text-ink-muted'>Next: {next}</p> : null}
      </div>

      <ol className='sr-only sm:not-sr-only sm:flex sm:items-center sm:gap-3' aria-label='Progress'>
        {steps.map((label, i) => {
          const done = i < current;
          const isCurrent = i === current;
          return (
            <li key={label} aria-current={isCurrent ? 'step' : undefined} className={cn('flex items-center gap-3', i < steps.length - 1 && 'flex-1')}>
              <span
                className={cn(
                  'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold',
                  done ? 'bg-success-600 text-white' : isCurrent ? 'bg-brand text-white' : 'bg-slate-200 text-slate-600'
                )}
              >
                {done ? <Check size={16} /> : i + 1}
              </span>
              <span className={cn('whitespace-nowrap text-sm font-semibold', isCurrent ? 'text-ink' : 'text-ink-muted')}>{label}</span>
              {i < steps.length - 1 ? <span className={cn('h-px min-w-6 flex-1', done ? 'bg-success-600' : 'bg-line-strong')} /> : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
