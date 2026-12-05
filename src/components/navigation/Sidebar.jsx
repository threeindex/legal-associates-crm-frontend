import { ChevronDown, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { cn } from '@/utils/cn';
import { useAuth } from '@/app/providers/authContext';

function initialsFromName(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return 'OR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

/**
 * White-label aware mark. Pass `title` / `logoUrl` for a tenant org; omit them for
 * the product brand (login + platform console).
 */
export function BrandMark({
  dark = false,
  title = 'Legal Associates',
  subtitle,
  logoUrl,
  collapsed = false,
  product = false,
}) {
  const label = title || 'Legal Associates';
  const showProductIcon = product || (!logoUrl && title === 'Legal Associates');

  return (
    <div className={cn('flex items-center gap-3', collapsed && 'justify-center')}>
      {logoUrl ? (
        <img
          src={logoUrl}
          alt=''
          className='h-10 w-10 shrink-0 rounded-xl object-cover shadow-sm ring-1 ring-black/5'
        />
      ) : showProductIcon ? (
        <span className='inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-white shadow-sm'>
          <svg viewBox='0 0 24 24' width='22' height='22' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
            <path d='M12 3v18M7 21h10M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z' />
          </svg>
        </span>
      ) : (
        <span
          className={cn(
            'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[13px] font-bold tracking-wide shadow-sm',
            dark ? 'bg-white/15 text-white' : 'bg-brand text-white'
          )}
          aria-hidden='true'
        >
          {initialsFromName(label)}
        </span>
      )}
      {collapsed ? (
        <span className='sr-only'>
          {label}
          {subtitle ? `, ${subtitle}` : ''}
        </span>
      ) : (
        <div className='sidebar-fade min-w-0 leading-tight'>
          <p className={cn('truncate text-[15px] font-bold tracking-tight', dark ? 'text-white' : 'text-ink')}>{label}</p>
          {subtitle ? (
            <p className={cn('truncate text-xs font-medium', dark ? 'text-slate-400' : 'text-ink-muted')}>{subtitle}</p>
          ) : null}
        </div>
      )}
    </div>
  );
}

function canSee(auth, item) {
  if (!item.perm) return true;
  if (!auth.canAny(item.perm)) return false;
  if (item.module && !auth.canAccessModule(item.module)) return false;
  return true;
}

function filterNav(nav, auth, enforce) {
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

/** Dedicated collapse control that sits at the bottom of the desktop sidebar. */
export function SidebarCollapseButton({ collapsed, onToggle, dark = false }) {
  const Icon = collapsed ? ChevronsRight : ChevronsLeft;
  return (
    <button
      type='button'
      onClick={onToggle}
      aria-expanded={!collapsed}
      aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      className={cn(
        'flex min-h-10 items-center rounded-md py-2.5 text-sm font-medium transition-colors',
        collapsed ? 'mx-auto w-10 justify-center px-0' : 'w-full gap-3 px-3',
        dark ? 'text-slate-300 hover:bg-white/5 hover:text-white' : 'text-ink-soft hover:bg-slate-100 hover:text-ink'
      )}
    >
      <Icon size={18} className='shrink-0' />
      {collapsed ? null : <span className='sidebar-fade whitespace-nowrap'>Collapse</span>}
    </button>
  );
}

/**
 * Primary navigation. When collapsed it shows icons only. Every row, heading and gap keeps the
 * height it has when expanded, so nothing moves vertically: labels move to title and screen-reader
 * text, section headings become dividers, and an open department's pages show as dots.
 */
export default function SidebarNav({ nav, dark = false, enforcePermissions = true, collapsed = false, onExpand, onNavigate }) {
  const auth = useAuth();
  const { pathname } = useLocation();
  const sections = filterNav(nav, auth, enforcePermissions);
  const [open, setOpen] = useState({});

  const matchesChild = (c) => (c.end ? pathname === c.to : pathname.startsWith(c.to));
  const isOpen = (item) => {
    if (open[item.id] !== undefined) return open[item.id];
    return item.children.some(matchesChild);
  };

  const linkBase = cn(
    'group flex min-h-10 items-center rounded-md py-2.5 text-sm font-medium transition-colors',
    collapsed ? 'mx-auto w-10 justify-center px-0' : 'gap-3 px-3'
  );
  const linkTone = (active) =>
    dark
      ? active
        ? 'bg-white/10 text-white'
        : 'text-slate-300 hover:bg-white/5 hover:text-white'
      : active
        ? 'bg-brand-100 text-brand-700 font-semibold'
        : 'text-ink-soft hover:bg-slate-100 hover:text-ink';

  return (
    <nav aria-label='Primary' className='space-y-6'>
      {sections.map((section, sectionIndex) => (
        <div key={section.section}>
          {collapsed ? (
            <p className='mb-2 flex h-[1.5em] items-center justify-center text-[11px]'>
              <span className='sr-only'>{section.section}</span>
              {sectionIndex > 0 ? <span aria-hidden='true' className={cn('block h-px w-8', dark ? 'bg-white/10' : 'bg-line')} /> : null}
            </p>
          ) : (
            <p className={cn('sidebar-fade mb-2 whitespace-nowrap px-3 text-[11px] font-semibold uppercase tracking-wider', dark ? 'text-slate-500' : 'text-ink-faint')}>
              {section.section}
            </p>
          )}
          <ul className='space-y-1.5'>
            {section.items.map((item) => {
              if (!item.children) {
                return (
                  <li key={item.id}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={onNavigate}
                      title={collapsed ? item.label : undefined}
                      data-testid={`nav-${item.id}`}
                      className={({ isActive }) => cn(linkBase, linkTone(isActive))}
                    >
                      <item.icon size={18} className='shrink-0' />
                      {collapsed ? <span className='sr-only'>{item.label}</span> : <span className='sidebar-fade whitespace-nowrap'>{item.label}</span>}
                    </NavLink>
                  </li>
                );
              }

              const hasActiveChild = item.children.some(matchesChild);
              return (
                <li key={item.id}>
                  <button
                    type='button'
                    data-testid={`nav-${item.id}`}
                    onClick={collapsed ? onExpand : () => setOpen((s) => ({ ...s, [item.id]: !isOpen(item) }))}
                    aria-expanded={collapsed ? undefined : isOpen(item)}
                    title={collapsed ? item.label : undefined}
                    className={cn(linkBase, !collapsed && 'w-full', collapsed ? linkTone(hasActiveChild) : linkTone(false))}
                  >
                    <item.icon size={18} className='shrink-0' />
                    {collapsed ? (
                      <span className='sr-only'>{item.label}</span>
                    ) : (
                      <>
                        <span className='sidebar-fade flex-1 whitespace-nowrap text-left'>{item.label}</span>
                        <ChevronDown size={16} className={cn('sidebar-fade shrink-0 transition-transform', isOpen(item) && 'rotate-180')} />
                      </>
                    )}
                  </button>
                  {collapsed && isOpen(item) ? (
                    <ul className='mt-1 space-y-1.5'>
                      {item.children.map((c) => (
                        <li key={c.to}>
                          <NavLink
                            to={c.to}
                            end={c.end}
                            onClick={onNavigate}
                            title={c.label}
                            className={({ isActive }) => cn('mx-auto flex h-9 w-9 items-center justify-center rounded-md transition-colors', linkTone(isActive))}
                          >
                            <c.icon size={16} className='shrink-0' />
                            <span className='sr-only'>{c.label}</span>
                          </NavLink>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {!collapsed && isOpen(item) ? (
                    <ul className={cn('sidebar-fade ml-5 mt-1 space-y-1.5 border-l pl-3', dark ? 'border-white/10' : 'border-line')}>
                      {item.children.map((c) => (
                        <li key={c.to}>
                          <NavLink
                            to={c.to}
                            end={c.end}
                            onClick={onNavigate}
                            className={({ isActive }) => cn('block min-h-9 whitespace-nowrap rounded-md px-3 py-2 text-[13px] font-medium transition-colors', linkTone(isActive))}
                          >
                            {c.label}
                          </NavLink>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
