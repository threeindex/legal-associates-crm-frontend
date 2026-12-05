import { CircleAlert, Inbox, Info, ShieldAlert, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/utils/cn';
import Button from './Button';

export function EmptyState({ icon: Icon = Inbox, title, description, action, helpTo, helpLabel = 'Learn how', className }) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-14 text-center', className)}>
      <span className='mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600'>
        <Icon size={26} />
      </span>
      <h3 className='text-base font-semibold text-ink'>{title}</h3>
      {description ? <p className='mt-1 max-w-md text-sm text-ink-muted'>{description}</p> : null}
      {action ? <div className='mt-5'>{action}</div> : null}
      {helpTo ? (
        <Link
          to={helpTo}
          data-testid='empty-state-help-link'
          className={cn('text-sm font-semibold text-brand-700 hover:underline', action ? 'mt-3' : 'mt-5')}
        >
          {helpLabel}
        </Link>
      ) : null}
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', description, onRetry }) {
  return (
    <div className='flex flex-col items-center justify-center px-6 py-14 text-center'>
      <span className='mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-danger-50 text-danger-600'>
        <CircleAlert size={26} />
      </span>
      <h3 className='text-base font-semibold text-ink'>{title}</h3>
      {description ? <p className='mt-1 max-w-md text-sm text-ink-muted'>{description}</p> : null}
      {onRetry ? (
        <Button variant='secondary' className='mt-5' onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}

export function AccessDenied({ message, homePath = '/' }) {
  return (
    <div data-testid='access-denied' className='mx-auto flex max-w-lg flex-col items-center px-6 py-20 text-center'>
      <span className='mb-5 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-warning-50 text-warning-600'>
        <ShieldAlert size={30} />
      </span>
      <h1 className='text-2xl font-bold text-ink'>You do not have access to this page</h1>
      <p className='mt-2 text-sm text-ink-muted'>
        {message || 'Your role does not include this area. Ask an Organisation Admin to review your permissions.'}
      </p>
      <div className='mt-6 flex gap-2'>
        <Button to={homePath}>Go to dashboard</Button>
      </div>
    </div>
  );
}

export function NotFoundState({ title = 'Record not found', description, backTo, backLabel = 'Go back' }) {
  return (
    <div className='mx-auto flex max-w-lg flex-col items-center px-6 py-20 text-center'>
      <span className='mb-5 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-500'>
        <TriangleAlert size={30} />
      </span>
      <h1 className='text-2xl font-bold text-ink'>{title}</h1>
      <p className='mt-2 text-sm text-ink-muted'>
        {description || 'It may have been archived, or the link may be out of date.'}
      </p>
      {backTo ? (
        <Link to={backTo} className='mt-6 text-sm font-semibold text-brand-700 hover:underline'>
          {backLabel}
        </Link>
      ) : null}
    </div>
  );
}

export function Skeleton({ className }) {
  return <div className={cn('animate-pulse rounded-md bg-slate-200/70', className)} />;
}

export function TableSkeleton({ rows = 6, cols = 5 }) {
  return (
    <div className='divide-y divide-line'>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className='flex items-center gap-4 px-5 py-4'>
          {Array.from({ length: cols }).map((__, c) => (
            <Skeleton key={c} className={cn('h-4', c === 0 ? 'w-1/4' : 'flex-1')} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div>
      <Skeleton className='mb-3 h-4 w-40' />
      <Skeleton className='mb-8 h-9 w-72' />
      <div className='mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className='h-28 rounded-card' />
        ))}
      </div>
      <Skeleton className='h-72 rounded-card' />
    </div>
  );
}

const NOTE_TONES = {
  info: 'border-info-100 bg-info-50 text-info-700',
  warning: 'border-warning-100 bg-warning-50 text-warning-700',
  danger: 'border-danger-100 bg-danger-50 text-danger-700',
  brand: 'border-brand-200 bg-brand-50 text-brand-800',
};

/** Callout used for demo disclosures and validation notes. */
export function Note({ tone = 'info', title, children, className, ...rest }) {
  return (
    <div
      className={cn('flex items-start gap-3 rounded-xl border px-4 py-3.5 text-[13px] leading-relaxed', NOTE_TONES[tone], className)}
      {...rest}
    >
      <Info size={18} className='mt-0.5 shrink-0' aria-hidden='true' />
      <div className='min-w-0 flex-1'>
        {title ? <p className='font-semibold leading-snug'>{title}</p> : null}
        {children ? <div className={cn(title && 'mt-1', 'text-[13px] leading-relaxed opacity-90')}>{children}</div> : null}
      </div>
    </div>
  );
}
