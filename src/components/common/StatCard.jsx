import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/utils/cn';

const ICON_TONES = {
  brand: 'bg-brand-100 text-brand-700',
  success: 'bg-success-50 text-success-700',
  warning: 'bg-warning-50 text-warning-700',
  danger: 'bg-danger-50 text-danger-700',
  info: 'bg-info-50 text-info-700',
  violet: 'bg-violet-50 text-violet-600',
  neutral: 'bg-slate-100 text-slate-600',
};

export default function StatCard({ label, value, hint, icon: Icon, tone = 'brand', to, onClick, active = false, className }) {
  const interactive = Boolean(to || onClick);
  const valueClass = 'whitespace-nowrap font-bold leading-none tracking-tight tabular-nums text-ink';

  const body = (
    <div
      className={cn(
        '@container h-full rounded-card border bg-white p-3 shadow-card transition-all sm:p-4',
        active ? 'border-brand ring-2 ring-brand/15' : 'border-line',
        interactive && 'cursor-pointer hover:border-brand-300 hover:shadow-pop active:scale-[0.99]',
        className
      )}
    >
      {/*
        Phones: fixed-height rows first (icon, then number), variable-length text last. Labels wrap
        to a different number of lines in each card, so putting them below the number keeps the
        icon, number and label start aligned across every card in a row at any screen width.
      */}
      <div className='flex h-full flex-col text-left sm:hidden @[17rem]:flex-row @[17rem]:items-center @[17rem]:gap-3'>
        <div className='flex h-7 items-center justify-between @[17rem]:h-auto @[17rem]:order-first'>
          {Icon ? (
            <span className={cn('inline-flex h-7 w-7 items-center justify-center rounded-lg @[17rem]:h-10 @[17rem]:w-10 @[17rem]:rounded-xl', ICON_TONES[tone])}>
              <Icon size={14} className='@[17rem]:size-5' />
            </span>
          ) : (
            <span />
          )}
          {interactive ? <ChevronRight size={15} className='text-ink-faint @[17rem]:hidden' aria-hidden='true' /> : null}
        </div>
        {/* Wide card (e.g. the odd one spanning the row): one compact line instead of a tall block. */}
        <div className='min-w-0 @[17rem]:flex-1'>
        <p title={typeof value === 'string' ? value : undefined} className={cn(valueClass, 'mt-2.5 truncate @[17rem]:mt-0', String(value).length > 9 ? 'text-lg' : 'text-xl')}>{value}</p>
        <p className='mt-1.5 text-xs font-semibold leading-tight text-ink-soft'>{label}</p>
          {hint ? <p className='mt-0.5 text-[11px] leading-tight text-ink-muted'>{hint}</p> : null}
        </div>
        {interactive ? <ChevronRight size={16} className='hidden shrink-0 text-ink-faint @[17rem]:block' aria-hidden='true' /> : null}
      </div>

      {/* Tablet and desktop: label, number and hint on the left, icon on the right. */}
      <div className='hidden items-start justify-between gap-3 sm:flex'>
        <div className='min-w-0 flex-1 text-left'>
          <p className='text-[13px] font-medium leading-snug text-ink-muted'>{label}</p>
          <p className={cn(valueClass, 'mt-1.5 text-2xl')}>{value}</p>
          {hint ? <p className='mt-1.5 text-xs leading-snug text-ink-muted'>{hint}</p> : null}
        </div>
        {Icon ? (
          <span className={cn('inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', ICON_TONES[tone])}>
            <Icon size={20} />
          </span>
        ) : null}
      </div>
    </div>
  );
  if (to) {
    return (
      <Link to={to} className='block h-full'>
        {body}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type='button' onClick={onClick} aria-pressed={active} className='block h-full w-full text-left'>
        {body}
      </button>
    );
  }
  return body;
}
