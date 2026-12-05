import { ChevronRight, LayoutGrid, LogOut, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import Avatar from '@/components/common/Avatar';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { ORG_NAV, PLATFORM_NAV } from '@/components/navigation/navConfig';
import { useAuth } from '@/app/providers/authContext';
import { useNotificationSummary } from '@/hooks/useNotificationSummary';
import { cn } from '@/utils/cn';

function canSee(auth, item) {
  if (!item.perm) return true;
  if (!auth.canAny(item.perm)) return false;
  if (item.module && !auth.canAccessModule(item.module)) return false;
  return true;
}

function filterSections(nav, auth, enforce) {
  if (!enforce) return nav;
  return nav
    .map((section) => ({
      ...section,
      items: section.items
        .filter((item) => canSee(auth, item))
        .map((item) =>
          item.children ? { ...item, children: item.children.filter((c) => canSee(auth, c)) } : item
        )
        .filter((item) => !item.children || item.children.length),
    }))
    .filter((s) => s.items.length);
}

const SHORT_LABELS = {
  Dashboard: 'Home',
  Taxation: 'Tax',
  Organisations: 'Orgs',
  'Platform Users': 'Users',
  'Audit Logs': 'Audit',
};

function matchesPath(pathname, item) {
  if (item.children) {
    return item.children.some((c) => (c.end ? pathname === c.to : pathname.startsWith(c.to)));
  }
  if (!item.to) return false;
  return item.end ? pathname === item.to : pathname.startsWith(item.to);
}

function BottomSheetDrawer({ open, onClose, title, subtitle, footer, children }) {
  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent
        side='bottom'
        showCloseButton={false}
        className='max-h-[85dvh] gap-0 rounded-t-2xl border-0 bg-white p-0 shadow-pop'
      >
        <div className='flex justify-center pt-2.5 pb-1'>
          <span className='h-1 w-10 rounded-full bg-slate-300' aria-hidden='true' />
        </div>
        <div className='flex items-center justify-between gap-3 border-b border-line px-5 py-3'>
          <div className='min-w-0'>
            <SheetTitle className='text-base font-bold text-ink'>{title}</SheetTitle>
            {subtitle ? <SheetDescription className='mt-0.5 text-xs text-ink-muted'>{subtitle}</SheetDescription> : <SheetDescription className='sr-only'>{title}</SheetDescription>}
          </div>
          <button
            type='button'
            onClick={onClose}
            aria-label='Close menu'
            className='inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-muted hover:bg-slate-100 hover:text-ink'
          >
            <X size={18} />
          </button>
        </div>
        <div className={cn('min-h-0 flex-1 overflow-y-auto px-4 py-3.5', !footer && 'pb-[calc(1.25rem+var(--safe-bottom))]')}>
          {children}
        </div>
        {footer ? (
          <div className='shrink-0 border-t border-line bg-slate-50/70 px-4 py-3 pb-[calc(0.875rem+var(--safe-bottom))]'>
            {footer}
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function ProfileBlock({ user, roleLabel }) {
  return (
    <div className='rounded-xl border border-line bg-slate-50/70 p-3.5'>
      <div className='flex items-center gap-3'>
        <Avatar name={user.name} size='md' />
        <div className='min-w-0 flex-1'>
          <p className='truncate text-sm font-semibold text-ink'>{user.name}</p>
          <p className='truncate text-xs font-medium text-ink-soft'>{roleLabel}</p>
          <p className='truncate text-xs text-ink-muted'>{user.email}</p>
        </div>
      </div>
    </div>
  );
}

function SignOutFooter({ onSignOut }) {
  return (
    <button
      type='button'
      onClick={onSignOut}
      className='flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-danger-100 bg-danger-50/80 px-4 py-2.5 text-sm font-semibold text-danger-700 transition-colors hover:bg-danger-100/80 active:bg-danger-100'
    >
      <LogOut size={16} />
      Sign out
    </button>
  );
}

export default function BottomNav({ platform = false }) {
  const auth = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [activeSheet, setActiveSheet] = useState(null); // null | 'more' | item.id

  const { unreadCount: unread } = useNotificationSummary({ platform });

  useEffect(() => {
    setActiveSheet(null);
  }, [pathname]);

  const sections = useMemo(
    () => filterSections(platform ? PLATFORM_NAV : ORG_NAV, auth, !platform),
    [platform, auth]
  );

  const roleLabel = platform ? auth.user.role : auth.roles.map((r) => r.name).join(', ');

  const handleSignOut = async () => {
    setActiveSheet(null);
    await auth.signOut();
    navigate('/login', { replace: true });
  };

  // Platform portal: 4 primary tabs + More sheet (Settings, Profile, Switch user, Sign out).
  if (platform) {
    const allPlatformItems = sections.flatMap((s) => s.items);
    const primaryPlatformItems = allPlatformItems.slice(0, 4);
    const morePlatformItems = allPlatformItems.slice(4);
    const moreActive = activeSheet === 'more' || morePlatformItems.some((item) => matchesPath(pathname, item));

    return (
      <>
        <nav
          aria-label='Mobile navigation'
          className='no-print fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-navy/95 backdrop-blur-md lg:hidden safe-bottom'
        >
          <ul className='mx-auto grid h-[var(--bottom-nav-h)] max-w-xl grid-cols-5 items-center px-1'>
            {primaryPlatformItems.map((item) => {
              const Icon = item.icon;
              const active = !activeSheet && matchesPath(pathname, item);
              return (
                <li key={item.id} className='h-full'>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={() => setActiveSheet(null)}
                    className='flex h-full flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-medium transition-colors'
                  >
                    <span
                      className={cn(
                        'inline-flex h-8 w-12 items-center justify-center rounded-full transition-colors',
                        active ? 'bg-brand text-white shadow-sm' : 'text-slate-400'
                      )}
                    >
                      <Icon size={19} strokeWidth={active ? 2.25 : 1.9} />
                    </span>
                    <span className={cn('truncate keep-clip', active ? 'font-semibold text-white' : 'text-slate-400')}>
                      {SHORT_LABELS[item.label] || item.label}
                    </span>
                  </NavLink>
                </li>
              );
            })}
            <li className='h-full'>
              <button
                type='button'
                onClick={() => setActiveSheet((prev) => (prev === 'more' ? null : 'more'))}
                aria-expanded={activeSheet === 'more'}
                aria-haspopup='dialog'
                className='flex h-full w-full flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-medium transition-colors'
              >
                <span
                  className={cn(
                    'inline-flex h-8 w-12 items-center justify-center rounded-full transition-colors',
                    moreActive ? 'bg-brand text-white shadow-sm' : 'text-slate-400'
                  )}
                >
                  <LayoutGrid size={19} strokeWidth={moreActive ? 2.25 : 1.9} />
                </span>
                <span className={cn('truncate keep-clip', moreActive ? 'font-semibold text-white' : 'text-slate-400')}>
                  More
                </span>
              </button>
            </li>
          </ul>
        </nav>

        <BottomSheetDrawer
          open={activeSheet === 'more'}
          onClose={() => setActiveSheet(null)}
          title='More'
          subtitle='Platform administration'
          footer={<SignOutFooter onSignOut={handleSignOut} />}
        >
          <div className='space-y-5'>
            <ProfileBlock user={auth.user} roleLabel={roleLabel} />
            {morePlatformItems.length ? (
              <div>
                <p className='mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-ink-faint'>Administration</p>
                <div className='space-y-1.5'>
                  {morePlatformItems.map((item) => {
                    const Icon = item.icon;
                    const isCurrent = matchesPath(pathname, item);
                    return (
                      <button
                        key={item.id}
                        type='button'
                        onClick={() => {
                          setActiveSheet(null);
                          navigate(item.to);
                        }}
                        className={cn(
                          'flex min-h-12 w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors',
                          isCurrent
                            ? 'border-brand bg-brand-50 text-brand-700'
                            : 'border-line bg-white text-ink hover:bg-slate-50'
                        )}
                      >
                        <span
                          className={cn(
                            'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                            isCurrent ? 'bg-brand text-white' : 'bg-slate-100 text-ink-soft'
                          )}
                        >
                          <Icon size={17} />
                        </span>
                        <span className='flex-1 text-sm font-semibold'>{item.label}</span>
                        <ChevronRight size={16} className='shrink-0 text-ink-faint' />
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        </BottomSheetDrawer>
      </>
    );
  }

  // Organisation portal: up to 4 primary tabs + "More" sheet (always shown for Profile & Sign out).
  const allItems = sections.flatMap((s) => s.items);
  const byId = Object.fromEntries(allItems.map((i) => [i.id, i]));

  const preferredPrimaryIds = ['dashboard', 'clients', 'legal', 'taxation', 'billing', 'reports'];
  const primaryItems = [];
  for (const id of preferredPrimaryIds) {
    if (byId[id] && primaryItems.length < 4) {
      primaryItems.push(byId[id]);
    }
  }
  const primaryIdSet = new Set(primaryItems.map((i) => i.id));
  const moreSections = sections
    .map((s) => ({ ...s, items: s.items.filter((i) => !primaryIdSet.has(i.id)) }))
    .filter((s) => s.items.length > 0);
  const moreItems = moreSections.flatMap((s) => s.items);
  const moreActive = activeSheet === 'more' || moreItems.some((item) => matchesPath(pathname, item));

  const openDepartment = activeSheet && activeSheet !== 'more' ? byId[activeSheet] : null;
  const colCount = primaryItems.length + 1;

  return (
    <>
      <nav
        aria-label='Mobile navigation'
        className='no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 shadow-[0_-4px_20px_rgba(14,27,43,0.06)] backdrop-blur-md lg:hidden safe-bottom'
      >
        <ul
          className='mx-auto grid h-[var(--bottom-nav-h)] max-w-2xl items-center px-1.5'
          style={{ gridTemplateColumns: `repeat(${Math.max(colCount, 1)}, minmax(0, 1fr))` }}
        >
          {primaryItems.map((item) => {
            const Icon = item.icon;
            const active = activeSheet === item.id || (!activeSheet && matchesPath(pathname, item));
            const label = SHORT_LABELS[item.label] || item.label;

            if (item.children && item.children.length > 1) {
              return (
                <li key={item.id} className='h-full'>
                  <button
                    type='button'
                    onClick={() => setActiveSheet((prev) => (prev === item.id ? null : item.id))}
                    aria-expanded={activeSheet === item.id}
                    aria-haspopup='dialog'
                    className='flex h-full w-full flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-medium transition-colors'
                  >
                    <span
                      className={cn(
                        'inline-flex h-8 w-12 items-center justify-center rounded-full transition-colors',
                        active ? 'bg-brand-100 text-brand-700' : 'text-ink-muted'
                      )}
                    >
                      <Icon size={19} strokeWidth={active ? 2.25 : 1.9} />
                    </span>
                    <span className={cn('truncate keep-clip', active ? 'font-semibold text-brand-700' : 'text-ink-muted')}>
                      {label}
                    </span>
                  </button>
                </li>
              );
            }

            const target = item.children?.[0]?.to || item.to;
            const isEnd = item.children?.[0]?.end ?? item.end;
            return (
              <li key={item.id} className='h-full'>
                <NavLink
                  to={target}
                  end={isEnd}
                  onClick={() => setActiveSheet(null)}
                  className='flex h-full flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-medium transition-colors'
                >
                  <span
                    className={cn(
                      'inline-flex h-8 w-12 items-center justify-center rounded-full transition-colors',
                      active ? 'bg-brand-100 text-brand-700' : 'text-ink-muted'
                    )}
                  >
                    <Icon size={19} strokeWidth={active ? 2.25 : 1.9} />
                  </span>
                  <span className={cn('truncate keep-clip', active ? 'font-semibold text-brand-700' : 'text-ink-muted')}>
                    {label}
                  </span>
                </NavLink>
              </li>
            );
          })}

          <li className='h-full'>
            <button
              type='button'
              onClick={() => setActiveSheet((prev) => (prev === 'more' ? null : 'more'))}
              aria-expanded={activeSheet === 'more'}
              aria-haspopup='dialog'
              className='flex h-full w-full flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-medium transition-colors'
            >
              <span
                className={cn(
                  'relative inline-flex h-8 w-12 items-center justify-center rounded-full transition-colors',
                  moreActive ? 'bg-brand-100 text-brand-700' : 'text-ink-muted'
                )}
              >
                <LayoutGrid size={19} strokeWidth={moreActive ? 2.25 : 1.9} />
                {unread > 0 ? (
                  <span className='absolute right-2.5 top-1 h-2 w-2 rounded-full bg-danger-600 ring-2 ring-white' aria-hidden='true' />
                ) : null}
              </span>
              <span className={cn('truncate keep-clip', moreActive ? 'font-semibold text-brand-700' : 'text-ink-muted')}>
                More
              </span>
            </button>
          </li>
        </ul>
      </nav>

      {/* Department sub-route sheet */}
      <BottomSheetDrawer
        open={Boolean(openDepartment)}
        onClose={() => setActiveSheet(null)}
        title={openDepartment?.label || ''}
        subtitle='Choose a workspace screen'
      >
        {openDepartment ? (
          <div className='grid grid-cols-2 gap-2.5 sm:grid-cols-3'>
            {openDepartment.children.map((child) => {
              const ChildIcon = child.icon;
              const isCurrent = child.end ? pathname === child.to : pathname.startsWith(child.to);
              return (
                <button
                  key={child.to}
                  type='button'
                  onClick={() => {
                    setActiveSheet(null);
                    navigate(child.to);
                  }}
                  className={cn(
                    'flex min-h-[68px] flex-col items-start justify-between gap-2 rounded-xl border p-3.5 text-left transition-all',
                    isCurrent
                      ? 'border-brand bg-brand-50/80 text-brand-700 shadow-xs'
                      : 'border-line bg-white text-ink hover:border-brand-200 hover:bg-slate-50'
                  )}
                >
                  <span
                    className={cn(
                      'inline-flex h-8 w-8 items-center justify-center rounded-lg',
                      isCurrent ? 'bg-brand text-white' : 'bg-slate-100 text-ink-soft'
                    )}
                  >
                    <ChildIcon size={17} />
                  </span>
                  <span className='text-[13px] font-semibold leading-tight'>{child.label}</span>
                </button>
              );
            })}
          </div>
        ) : null}
      </BottomSheetDrawer>

      {/* More hub sheet with Profile + Modules + Sign out */}
      <BottomSheetDrawer
        open={activeSheet === 'more'}
        onClose={() => setActiveSheet(null)}
        title='More'
        subtitle={auth.organisation?.name || 'Organisation workspace'}
        footer={<SignOutFooter onSignOut={handleSignOut} />}
      >
        <div className='space-y-5'>
          <ProfileBlock user={auth.user} roleLabel={roleLabel} />

          {moreSections.map((section) => (
            <div key={section.section}>
              <p className='mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-ink-faint'>{section.section}</p>
              <div className='space-y-1.5'>
                {section.items.map((item) => {
                  const Icon = item.icon;
                  if (item.children) {
                    return (
                      <div key={item.id} className='rounded-xl border border-line bg-slate-50/60 p-2.5'>
                        <div className='mb-2 flex items-center gap-2 px-1 text-xs font-semibold text-ink-soft'>
                          <Icon size={15} className='text-brand-700' />
                          {item.label}
                        </div>
                        <div className='grid grid-cols-2 gap-1.5 sm:grid-cols-4'>
                          {item.children.map((child) => {
                            const ChildIcon = child.icon;
                            const isCurrent = child.end ? pathname === child.to : pathname.startsWith(child.to);
                            return (
                              <button
                                key={child.to}
                                type='button'
                                onClick={() => {
                                  setActiveSheet(null);
                                  navigate(child.to);
                                }}
                                className={cn(
                                  'flex items-center gap-2 rounded-lg border px-2.5 py-2.5 text-left text-[13px] font-medium transition-colors',
                                  isCurrent
                                    ? 'border-brand bg-brand-50 font-semibold text-brand-700'
                                    : 'border-line bg-white text-ink hover:bg-slate-50'
                                )}
                              >
                                <ChildIcon size={15} className='shrink-0' />
                                <span className='truncate'>{child.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  }

                  const isCurrent = matchesPath(pathname, item);
                  return (
                    <button
                      key={item.id}
                      type='button'
                      onClick={() => {
                        setActiveSheet(null);
                        navigate(item.to);
                      }}
                      className={cn(
                        'flex min-h-12 w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors',
                        isCurrent
                          ? 'border-brand bg-brand-50 text-brand-700'
                          : 'border-line bg-white text-ink hover:bg-slate-50'
                      )}
                    >
                      <span
                        className={cn(
                          'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                          isCurrent ? 'bg-brand text-white' : 'bg-slate-100 text-ink-soft'
                        )}
                      >
                        <Icon size={17} />
                      </span>
                      <span className='flex-1 text-sm font-semibold'>{item.label}</span>
                      {item.id === 'notifications' && unread > 0 ? (
                        <span className='inline-flex min-w-5 items-center justify-center rounded-full bg-danger-600 px-1.5 py-0.5 text-[11px] font-bold text-white'>
                          {unread}
                        </span>
                      ) : null}
                      <ChevronRight size={16} className='shrink-0 text-ink-faint' />
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </BottomSheetDrawer>
    </>
  );
}
