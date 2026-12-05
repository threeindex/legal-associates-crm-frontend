import { cn } from '@/utils/cn';

export function Card({ className, children, as: Tag = 'section', ...props }) {
  return (
    <Tag className={cn('rounded-card border border-line bg-white shadow-card', className)} {...props}>
      {children}
    </Tag>
  );
}

export function CardHeader({ title, description, actions, className }) {
  return (
    <div className={cn('flex items-start justify-between gap-2.5 rounded-t-card border-b border-brand-200/60 bg-brand-100/70 px-4 py-3 sm:gap-3 sm:px-5 sm:py-4', className)}>
      <div className='min-w-0 flex-1'>
        <h2 className='text-[15px] font-semibold leading-snug text-ink'>{title}</h2>
        {description ? <p className='mt-0.5 text-xs text-ink-muted sm:text-[13px]'>{description}</p> : null}
      </div>
      {actions ? <div className='-my-1 flex shrink-0 flex-wrap items-center justify-end gap-2'>{actions}</div> : null}
    </div>
  );
}

export function CardBody({ className, children }) {
  return <div className={cn('p-4 sm:p-5', className)}>{children}</div>;
}

/** Label and value list for detail pages. */
export function DetailList({ items, columns = 2, className }) {
  const cols = columns === 1 ? '' : columns === 3 ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-2';
  return (
    <dl className={cn('grid gap-x-6 gap-y-3.5 sm:gap-x-8 sm:gap-y-4', cols, className)}>
      {items
        .filter((i) => !i.hidden)
        .map((item) => (
          <div key={item.label} className={cn('min-w-0', item.wide && 'sm:col-span-full')}>
            <dt className='text-[11px] font-semibold uppercase tracking-wide text-ink-muted sm:text-xs'>{item.label}</dt>
            <dd className='mt-1 break-words text-sm text-ink'>
              {item.value === undefined || item.value === null || item.value === '' ? (
                <span className='text-ink-faint'>Not provided</span>
              ) : (
                item.value
              )}
            </dd>
          </div>
        ))}
    </dl>
  );
}
