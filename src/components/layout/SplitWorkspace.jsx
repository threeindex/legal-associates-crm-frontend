import { ChevronsLeft, ChevronsRight, PanelLeft, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useFullBleedLayout } from '@/app/layouts/LayoutSurfaceContext';
import CompactBreadcrumbBar from '@/components/layout/CompactBreadcrumbBar';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { useScreenMeta } from '@/components/navigation/mobileScreen';
import { cn } from '@/utils/cn';

/**
 * Full-bleed two-pane workspace: collapsible white left rail + independently scrollable right pane.
 * On screens below lg, the left rail opens as a smooth bottom sheet instead of pushing content down.
 */
export default function SplitWorkspace({
  breadcrumbs = [],
  homeTo = '/',
  onBreadcrumbNavigate,
  breadcrumbRight,
  railHeader,
  rail,
  railTitle = 'Details',
  railWidth = 'lg:w-[300px]',
  collapsible = true,
  defaultCollapsed = false,
  railClassName,
  header,
  children,
  bodyClassName,
  bodyNoScroll = false,
  bleed = true,
}) {
  useFullBleedLayout(bleed);
  const { pathname } = useLocation();

  // Publish the screen name and Back target for the mobile top bar.
  const lastCrumb = breadcrumbs[breadcrumbs.length - 1];
  const backTo = breadcrumbs.length > 1 ? [...breadcrumbs.slice(0, -1)].reverse().find((b) => b.to)?.to : undefined;
  useScreenMeta({
    title: lastCrumb?.label,
    backTo,
    guard: onBreadcrumbNavigate ? () => onBreadcrumbNavigate(backTo) : undefined,
    priority: 1,
  });
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [animating, setAnimating] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const timerRef = useRef(null);

  const toggleCollapsed = (next) => {
    setCollapsed(next);
    setAnimating(true);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setAnimating(false), 340);
  };

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  // Auto-close the mobile rail sheet when navigating to a new route (e.g. Settings sections).
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <div className='flex h-full min-h-0 w-full flex-col bg-canvas'>
      {breadcrumbs.length || breadcrumbRight || rail ? (
        <CompactBreadcrumbBar
          breadcrumbs={breadcrumbs}
          homeTo={homeTo}
          onNavigate={onBreadcrumbNavigate}
          right={
            rail || breadcrumbRight ? (
            <div className='flex flex-nowrap items-center gap-1.5 sm:gap-2'>
              {rail ? (
                <button
                  type='button'
                  onClick={() => setMobileOpen(true)}
                  className='inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-line-strong bg-white px-3 text-xs font-semibold text-ink shadow-xs transition-colors hover:bg-slate-50 lg:hidden'
                >
                  <PanelLeft size={14} className='text-brand-700' />
                  <span>{railTitle}</span>
                </button>
              ) : null}
              {breadcrumbRight}
            </div>
            ) : null
          }
        />
      ) : null}

      {/* Mobile / tablet slide-up rail sheet (< lg) */}
      {rail ? (
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent
            side='bottom'
            showCloseButton={false}
            className='max-h-[85dvh] gap-0 rounded-t-2xl border-0 bg-white p-0 shadow-pop lg:hidden'
          >
            <div className='flex justify-center pt-2.5 pb-1'>
              <span className='h-1 w-10 rounded-full bg-slate-300' aria-hidden='true' />
            </div>
            <div className='flex items-center justify-between border-b border-line px-4 py-2.5'>
              <SheetTitle className='text-sm font-bold text-ink'>{railTitle}</SheetTitle>
              <SheetDescription className='sr-only'>{railTitle} panel</SheetDescription>
              <button
                type='button'
                onClick={() => setMobileOpen(false)}
                aria-label={`Close ${railTitle}`}
                className='inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:bg-slate-100 hover:text-ink'
              >
                <X size={16} />
              </button>
            </div>
            <div className='min-h-0 flex-1 overflow-y-auto pb-[calc(1rem+var(--safe-bottom))]'>
              {railHeader ? <div className='border-b border-line bg-white'>{railHeader}</div> : null}
              <div onClick={() => { /* allow child links/buttons to work naturally */ }}>{rail}</div>
            </div>
          </SheetContent>
        </Sheet>
      ) : null}

      <div className='flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row'>
        {rail ? (
          <aside
            data-sidebar-animating={animating || undefined}
            className={cn(
              'no-print hidden shrink-0 bg-white transition-[width] duration-200 motion-reduce:transition-none lg:flex lg:h-full lg:overflow-hidden lg:border-r lg:border-line',
              collapsed ? 'lg:w-12 lg:flex-col' : cn('lg:min-h-0 lg:flex-col', railWidth),
              railClassName
            )}
          >
            {collapsed ? (
              <div className='sidebar-fade flex h-full flex-col items-center py-3'>
                <button
                  type='button'
                  onClick={() => toggleCollapsed(false)}
                  title={`Expand ${railTitle}`}
                  aria-label={`Expand ${railTitle}`}
                  className='inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-ink-soft transition-colors hover:bg-slate-100 hover:text-ink'
                >
                  <ChevronsRight size={15} />
                </button>
              </div>
            ) : (
              <div className='sidebar-fade relative flex h-full min-h-0 flex-1 flex-col overflow-hidden'>
                {collapsible ? (
                  <button
                    type='button'
                    onClick={() => toggleCollapsed(true)}
                    title={`Collapse ${railTitle}`}
                    aria-label={`Collapse ${railTitle}`}
                    className='absolute right-3 top-3 z-10 inline-flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-white text-ink-muted transition-colors hover:bg-slate-100 hover:text-ink'
                  >
                    <ChevronsLeft size={14} />
                  </button>
                ) : null}
                {railHeader ? <div className='shrink-0 border-b border-line bg-white'>{railHeader}</div> : null}
                <div className='min-h-0 flex-1 overflow-y-auto'>{rail}</div>
              </div>
            )}
          </aside>
        ) : null}

        <div className='flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden'>
          {header ? <div className='no-print shrink-0 border-b border-line bg-white'>{header}</div> : null}
          <div
            className={cn(
              'min-h-0 flex-1',
              bodyNoScroll ? 'flex flex-col overflow-hidden' : 'overflow-y-auto p-3.5 sm:p-5',
              bodyClassName
            )}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Divided section block inside a SplitWorkspace left rail. */
export function RailSection({ title, action, children, className }) {
  return (
    <div className={cn('border-b border-line px-4 py-3.5 last:border-b-0', className)}>
      {title || action ? (
        <div className='mb-2.5 flex items-center justify-between gap-2'>
          {title ? <p className='text-xs font-semibold uppercase tracking-wide text-ink-muted'>{title}</p> : null}
          {action}
        </div>
      ) : null}
      {children}
    </div>
  );
}

/** Compact label-value row inside a SplitWorkspace left rail. */
export function RailMeta({ label, value, hidden = false, className }) {
  if (hidden) return null;
  return (
    <div className={cn('min-w-0', className)}>
      <dt className='text-xs font-medium text-ink-muted'>{label}</dt>
      <dd className='mt-0.5 break-all text-sm font-medium leading-snug text-ink'>
        {value === undefined || value === null || value === '' ? <span className='font-normal text-ink-faint'>—</span> : value}
      </dd>
    </div>
  );
}
