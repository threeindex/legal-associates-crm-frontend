import { Bell, ChevronLeft, CircleHelp, Compass, LogOut, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { cn } from '@/utils/cn';
import Avatar from '@/components/common/Avatar';
import Badge from '@/components/common/Badge';
import { IconButton } from '@/components/common/Button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useAuth } from '@/app/providers/authContext';
import { usePageTourOptional } from '@/components/help/PageTourContext';
import { useNotificationSummary } from '@/hooks/useNotificationSummary';
import NotificationPopover from './NotificationPopover';
import GlobalSearch from './GlobalSearch';
import { fallbackTitle, genericTitle, isRootPath, parentPath, useScreenMetaValue } from './mobileScreen';

function NotificationBell() {
  const { latest, unreadCount: unread } = useNotificationSummary();
  const [open, setOpen] = useState(false);
  return (
    <NotificationPopover open={open} onOpenChange={setOpen} notifications={latest} unreadCount={unread}>
      <button
        type='button'
        data-testid='notifications-bell'
        aria-label={`Notifications, ${unread} unread`}
        aria-haspopup='dialog'
        className='relative inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-slate-100'
      >
        <Bell size={20} />
        {unread > 0 ? (
          <span className='absolute right-1 top-1 inline-flex min-w-4.5 items-center justify-center rounded-full bg-danger-600 px-1 text-[10px] font-bold leading-4.5 text-white'>
            {unread}
          </span>
        ) : null}
      </button>
    </NotificationPopover>
  );
}

export default function Topbar({ platform = false }) {
  const auth = useAuth();
  const navigate = useNavigate();
  const tour = usePageTourOptional();
  const [search, setSearch] = useState(false);

  useEffect(() => {
    if (platform) return undefined;
    const handler = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearch(true);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [platform]);

  const roleLabel = platform ? auth.user.role : auth.roles.map((r) => r.name).join(', ');

  // Below lg, pushed screens swap the brand for a native-style back button and the screen name.
  const { pathname } = useLocation();
  const pushed = !isRootPath(pathname);
  const screen = useScreenMetaValue();
  const screenTitle = genericTitle(pathname) || screen?.title || fallbackTitle(pathname);
  const goBack = () => {
    if (screen?.guard && screen.guard() === false) return;
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate(screen?.backTo || parentPath(pathname, platform));
  };

  return (
    <header
      className={cn(
        'no-print z-30 shrink-0 border-b safe-top',
        platform ? 'border-navy-700 bg-white/95 backdrop-blur-md' : 'border-line bg-white/95 backdrop-blur-md'
      )}
    >
      <div className='flex h-[var(--topbar-h)] items-center gap-2.5 page-gutter sm:gap-3'>
        {pushed ? (
          <div className='flex min-w-0 flex-1 items-center gap-2 lg:hidden'>
            <button
              type='button'
              onClick={goBack}
              aria-label='Back'
              className='-ml-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-ink transition-colors active:bg-slate-200'
            >
              <ChevronLeft size={22} strokeWidth={2.25} className='-ml-0.5' />
            </button>
            <p className='keep-clip min-w-0 truncate text-[17px] font-bold leading-tight tracking-tight text-ink'>{screenTitle}</p>
          </div>
        ) : null}

        {/* Mobile/tablet compact brand identity (tab roots only) */}
        <Link
          to={platform ? '/platform' : '/'}
          className={cn('flex min-w-0 items-center gap-2 lg:hidden', pushed && 'max-lg:hidden')}
        >
          {!platform && auth.organisation?.logoUrl ? (
            <img src={auth.organisation.logoUrl} alt='' className='h-8 w-8 shrink-0 rounded-lg object-cover shadow-xs ring-1 ring-black/5' />
          ) : (
            <span className={cn('inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white shadow-xs', platform ? 'bg-navy' : 'bg-brand')}>
              {platform ? (
                <svg viewBox='0 0 24 24' width='17' height='17' fill='none' stroke='currentColor' strokeWidth='2.1' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
                  <path d='M12 3v18M7 21h10M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z' />
                </svg>
              ) : (
                <span className='text-[11px] font-bold tracking-wide'>
                  {String(auth.organisation?.name || 'OR')
                    .trim()
                    .split(/\s+/)
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((p) => p[0])
                    .join('')
                    .toUpperCase() || 'OR'}
                </span>
              )}
            </span>
          )}
          <span className='min-w-0 leading-tight sm:hidden'>
            <span className='block truncate text-[13px] font-bold tracking-tight text-ink'>
              {platform ? 'Legal Associates' : auth.organisation?.name || 'Organisation'}
            </span>
            <span className='block truncate text-[11px] font-medium text-ink-muted'>
              {platform ? 'Platform console' : 'Organisation portal'}
            </span>
          </span>
        </Link>

        {!platform ? (
          <button
            type='button'
            data-testid='global-search-trigger'
            onClick={() => setSearch(true)}
            className={cn('hidden h-10 w-full max-w-md items-center gap-2.5 rounded-lg border border-line-strong bg-slate-50/90 px-3.5 text-left text-sm text-ink-muted transition-colors hover:border-brand-300 hover:bg-white sm:flex', pushed && 'max-lg:hidden')}
          >
            <Search size={16} className='shrink-0' />
            <span className='flex-1 truncate'>Search clients, documents, invoices</span>
            <kbd className='hidden rounded-md border border-line-strong bg-white px-1.5 py-0.5 text-[11px] font-semibold text-ink-muted md:inline'>Ctrl K</kbd>
          </button>
        ) : (
          <Badge tone='dark' className={cn('hidden sm:inline-flex', pushed && 'max-lg:hidden')}>
            Platform console
          </Badge>
        )}

        <div className='ml-auto flex items-center gap-1.5 sm:gap-2'>
          {!platform ? <IconButton icon={Search} label='Search' onClick={() => setSearch(true)} className={cn('sm:hidden', pushed && 'max-sm:hidden')} /> : null}
          {!platform ? (
            <IconButton
              icon={CircleHelp}
              label='Help'
              data-tour-id='tour-help'
              data-testid='topbar-help'
              onClick={() => navigate('/help')}
              className='hidden sm:inline-flex'
            />
          ) : null}
          {!platform ? <NotificationBell /> : null}
          <div className='hidden lg:block'>
            <DropdownMenu>
              <DropdownMenuTrigger
                data-testid='user-menu'
                className='flex items-center gap-2.5 rounded-full py-1 pl-1 pr-3 outline-none transition-colors hover:bg-slate-100'
              >
                <Avatar name={auth.user.name} />
                <span className='text-left leading-tight'>
                  <span className='block max-w-40 truncate text-[13px] font-semibold text-ink'>{auth.user.name}</span>
                  <span className='block max-w-40 truncate text-xs text-ink-muted'>{roleLabel}</span>
                </span>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align='end'
                onCloseAutoFocus={(e) => e.preventDefault()}
                className='z-[70] w-64 rounded-xl border border-line bg-white p-1 shadow-pop'
              >
                <div className='border-b border-line px-3 py-2.5'>
                  <p className='truncate text-sm font-semibold text-ink'>{auth.user.name}</p>
                  <p className='truncate text-xs text-ink-muted'>{auth.user.email}</p>
                </div>
                {!platform ? (
                  <>
                    <DropdownMenuItem
                      data-testid='user-menu-help'
                      onSelect={() => navigate('/help')}
                      className='gap-2.5 rounded-lg px-3 py-2.5 text-sm text-ink focus:bg-slate-50'
                    >
                      <CircleHelp size={16} /> Help Center
                    </DropdownMenuItem>
                    {tour?.hasTourForPath ? (
                      <DropdownMenuItem
                        data-testid='user-menu-tour'
                        onSelect={() => tour.startTourForCurrentPage()}
                        className='gap-2.5 rounded-lg px-3 py-2.5 text-sm text-ink focus:bg-slate-50'
                      >
                        <Compass size={16} /> Tour this page
                      </DropdownMenuItem>
                    ) : null}
                  </>
                ) : null}
                <DropdownMenuItem
                  data-testid='logout-button'
                  onSelect={async () => {
                    await auth.signOut();
                    navigate('/login', { replace: true });
                  }}
                  className='gap-2.5 rounded-lg px-3 py-2.5 text-sm text-danger-700 focus:bg-danger-50 focus:text-danger-700'
                >
                  <LogOut size={16} /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
      {!platform ? <GlobalSearch open={search} onClose={() => setSearch(false)} /> : null}
    </header>
  );
}
