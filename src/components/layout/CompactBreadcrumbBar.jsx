import { ChevronRight, Home } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/utils/cn';
import { genericTitle, useIsRootScreen } from '@/components/navigation/mobileScreen';

/**
 * Slim top breadcrumb bar for split-pane and detail workspaces.
 * Supports an optional onNavigate(to, event) guard (for example, unsaved changes in editors).
 */
export default function CompactBreadcrumbBar({ breadcrumbs = [], homeTo = '/', onNavigate, right, className }) {
  // Below lg, pushed screens get a back button and title in the top bar instead of a trail.
  const pushed = !useIsRootScreen();
  const { pathname } = useLocation();
  // Detail screens: the top bar shows a generic name, so the record name leads this bar instead.
  const recordName = pushed && genericTitle(pathname) ? breadcrumbs[breadcrumbs.length - 1]?.label : null;
  if (!breadcrumbs.length && !right) return null;

  const handleLinkClick = (to, e) => {
    if (!onNavigate) return;
    const allow = onNavigate(to, e);
    if (allow === false) e.preventDefault();
  };

  return (
    <div
      className={cn(
        'no-print flex min-h-11 shrink-0 items-center justify-between gap-2 border-b border-line bg-white px-3.5 py-1.5 sm:px-5',
        pushed && !right && !recordName && 'max-lg:hidden',
        pushed && !recordName && 'max-lg:justify-end',
        className
      )}
    >
      {recordName ? (
        <p className='min-w-0 flex-1 truncate keep-clip text-[15px] font-bold leading-tight tracking-tight text-ink lg:hidden'>
          {recordName}
        </p>
      ) : null}
      <nav aria-label='Breadcrumb' className={cn('flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden text-[13px] text-ink-muted', pushed && 'max-lg:hidden')}>
        {homeTo ? (
          <>
            <Link
              to={homeTo}
              onClick={(e) => handleLinkClick(homeTo, e)}
              aria-label='Dashboard'
              className='inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-slate-100 hover:text-ink'
            >
              <Home size={14} />
            </Link>
            {breadcrumbs.length ? <ChevronRight size={13} className='shrink-0 text-ink-faint' /> : null}
          </>
        ) : null}
        {breadcrumbs.map((b, i) => {
          const isLast = i === breadcrumbs.length - 1;
          const isMiddle = breadcrumbs.length > 2 && i > 0 && !isLast;
          return (
            <span
              key={`${b.label}-${i}`}
              className={cn(
                'min-w-0 items-center gap-1.5',
                isMiddle ? 'hidden sm:inline-flex' : 'inline-flex'
              )}
            >
              {b.to && !isLast ? (
                <Link
                  to={b.to}
                  onClick={(e) => handleLinkClick(b.to, e)}
                  className='max-w-[140px] truncate transition-colors hover:text-brand-700 hover:underline sm:max-w-[200px]'
                >
                  {b.label}
                </Link>
              ) : (
                <span className={cn('max-w-[180px] truncate sm:max-w-[280px]', isLast ? 'font-semibold text-brand-700' : 'text-ink-soft')}>
                  {b.label}
                </span>
              )}
              {!isLast ? <ChevronRight size={13} className='shrink-0 text-ink-faint' /> : null}
            </span>
          );
        })}
      </nav>
      {right ? (
        <div className='no-scrollbar flex min-w-0 max-w-[min(100%,22rem)] shrink-0 items-center justify-end gap-1.5 overflow-x-auto overflow-y-hidden overscroll-x-contain sm:max-w-none sm:gap-2 sm:overflow-visible'>
          {right}
        </div>
      ) : null}
    </div>
  );
}
