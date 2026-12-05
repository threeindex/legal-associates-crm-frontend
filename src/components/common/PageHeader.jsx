import { ChevronRight } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/utils/cn';
import { genericTitle, useIsRootScreen, useScreenMeta } from '@/components/navigation/mobileScreen';

export default function PageHeader({ title, subtitle, breadcrumbs = [], actions, meta, compact = false, className }) {
  // Below lg, pushed screens show their name in the top bar next to a back button, so the page
  // keeps its heading only for screen readers and the breadcrumb trail is replaced by Back.
  const isRoot = useIsRootScreen();
  const { pathname } = useLocation();
  const pushed = !isRoot;
  // Detail screens show a generic name in the top bar, so the record name stays in the page.
  // Create screens have no record name yet, so their heading would only repeat the top bar.
  const hideHeading = pushed && (!genericTitle(pathname) || /\/new\/?$/.test(pathname));
  const backTo = [...breadcrumbs].reverse().find((b) => b.to)?.to;
  useScreenMeta({ title: typeof title === 'string' ? title : undefined, backTo, priority: 2 });

  return (
    <div className={cn(compact ? 'mb-3.5 sm:mb-4' : 'mb-4 sm:mb-6', pushed && 'max-lg:mb-3', className)}>
      {breadcrumbs.length ? (
        <nav
          aria-label='Breadcrumb'
          className={cn('flex flex-wrap items-center gap-1 text-xs text-ink-muted sm:text-[13px]', compact ? 'mb-1' : 'mb-1.5 sm:mb-2', pushed && 'max-lg:hidden')}
        >
          {breadcrumbs.map((b, i) => (
            <span key={`${b.label}-${i}`} className='inline-flex items-center gap-1'>
              {b.to ? (
                <Link to={b.to} className='hover:text-brand-700 hover:underline'>
                  {b.label}
                </Link>
              ) : (
                <span className='font-medium text-ink-soft'>{b.label}</span>
              )}
              {i < breadcrumbs.length - 1 ? <ChevronRight size={13} className='text-ink-faint' /> : null}
            </span>
          ))}
        </nav>
      ) : null}
      {/*
        Titles are never truncated: they wrap onto a second line instead. The block sizes to its
        content (grow, not flex-1) so a long title pushes the actions onto their own row rather
        than being squeezed into an ellipsis.
      */}
      <div className='flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5 sm:items-start'>
        <div className={cn('min-w-0 max-w-full grow', hideHeading && !meta && 'max-lg:sr-only')}>
          <div className='flex flex-wrap items-center gap-x-2 gap-y-1'>
            <h1
              className={cn(
                'text-balance break-words font-bold leading-tight tracking-tight text-ink',
                compact ? 'text-lg sm:text-2xl' : 'text-xl sm:text-[28px]',
                hideHeading && 'max-lg:sr-only'
              )}
            >
              {title}
            </h1>
            {meta}
          </div>
          {subtitle ? (
            <p className={cn('hidden max-w-3xl text-sm text-ink-muted sm:block', compact ? 'mt-0.5' : 'mt-1', hideHeading && 'max-lg:hidden')}>{subtitle}</p>
          ) : null}
        </div>
        {actions ? <div className='flex max-w-full flex-wrap items-center gap-2 [&>*]:shrink-0'>{actions}</div> : null}
      </div>
    </div>
  );
}
