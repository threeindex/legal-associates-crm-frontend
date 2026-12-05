import {
  BellRing,
  Building2,
  Database,
  History,
  KeyRound,
  Layers,
  MapPin,
  MessageSquareText,
  SlidersHorizontal,
  Tags,
  Users,
  WalletCards,
  CreditCard,
} from 'lucide-react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import SplitWorkspace from '@/components/layout/SplitWorkspace';
import { useAuth } from '@/app/providers/authContext';
import { cn } from '@/utils/cn';

const SETTINGS_GROUPS = [
  {
    label: 'Organisation',
    items: [
      { label: 'Organisation Profile', to: '/settings/profile', icon: Building2, perm: ['settings.organisation.manage'] },
      { label: 'Branches', to: '/settings/branches', icon: MapPin, perm: ['settings.branches.manage'] },
      { label: 'Departments', to: '/settings/departments', icon: Layers, perm: ['settings.organisation.manage'] },
    ],
  },
  {
    label: 'People & Access',
    items: [
      { label: 'Users', to: '/settings/users', icon: Users, perm: ['settings.users.manage'] },
      { label: 'Roles & Permissions', to: '/settings/roles', icon: KeyRound, perm: ['settings.roles.manage'] },
    ],
  },
  {
    label: 'Documents & Messaging',
    items: [
      { label: 'Document Categories', to: '/settings/categories', icon: Tags, perm: ['settings.organisation.manage'] },
      { label: 'Reminder Settings', to: '/settings/reminders', icon: BellRing, perm: ['settings.organisation.manage'] },
      { label: 'Message Templates', to: '/settings/messages', icon: MessageSquareText, perm: ['settings.organisation.manage'] },
    ],
  },
  {
    label: 'Billing & Tax',
    items: [
      { label: 'Billing Settings', to: '/settings/billing', icon: WalletCards, perm: ['settings.organisation.manage'] },
      { label: 'Payment Modes', to: '/settings/payment-modes', icon: CreditCard, perm: ['settings.organisation.manage'] },
      { label: 'Filing Configuration', to: '/settings/filing-config', icon: SlidersHorizontal, perm: ['settings.organisation.manage'] },
    ],
  },
  {
    label: 'System',
    items: [
      { label: 'Audit Logs', to: '/settings/audit', icon: History, perm: ['settings.audit.view'] },
      { label: 'Demo Data', to: '/settings/data', icon: Database, perm: ['settings.organisation.manage'] },
    ],
  },
];

export default function SettingsLayout() {
  const auth = useAuth();
  const { pathname } = useLocation();

  const visibleGroups = SETTINGS_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((item) => !item.perm || auth.canAny(item.perm)),
  })).filter((g) => g.items.length > 0);

  const currentItem = visibleGroups.flatMap((g) => g.items).find((i) => pathname.startsWith(i.to));

  const railHeader = (
    <div className='px-4 py-3.5 pr-11'>
      <h2 className='text-sm font-bold text-ink'>Settings</h2>
      <p className='mt-0.5 text-xs text-ink-muted'>Workspace &amp; administration</p>
    </div>
  );

  const rail = (
    <nav aria-label='Settings sections' data-tour-id='settings-rail' className='space-y-4 p-3'>
      {visibleGroups.map((group) => (
        <div key={group.label}>
          <p className='mb-1.5 px-2.5 text-[11px] font-bold uppercase tracking-wider text-ink-faint'>{group.label}</p>
          <div className='space-y-0.5'>
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors',
                      isActive ? 'bg-brand-50 font-semibold text-brand-700' : 'font-medium text-ink-soft hover:bg-slate-50 hover:text-ink'
                    )
                  }
                >
                  <Icon size={15} className='shrink-0' />
                  <span className='truncate'>{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <SplitWorkspace
      breadcrumbs={[{ label: 'Settings', to: '/settings/profile' }, ...(currentItem ? [{ label: currentItem.label }] : [])]}
      railHeader={railHeader}
      rail={rail}
      railTitle='Settings'
      railWidth='lg:w-[260px]'
      bodyClassName='p-4 sm:p-6'
    >
      <div className='mx-auto max-w-6xl'>
        <Outlet />
      </div>
    </SplitWorkspace>
  );
}
