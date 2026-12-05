import {
  Banknote,
  Bell,
  Building2,
  CalendarDays,
  ChartColumn,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  FileStack,
  FileText,
  FolderOpen,
  Handshake,
  History,
  Landmark,
  LayoutDashboard,
  Receipt,
  RefreshCw,
  Scale,
  Settings,
  ShieldCheck,
  UserCog,
  Users,
} from 'lucide-react';

/**
 * Navigation is data. Each item lists the permission keys that make it visible.
 * module: gates by department and branch enablement in addition to permissions.
 * Children carry an icon too: the collapsed sidebar shows them as icon tiles.
 */
export const ORG_NAV = [
  {
    section: 'Workspace',
    items: [
      { id: 'dashboard', label: 'Dashboard', to: '/', icon: LayoutDashboard, end: true },
      { id: 'clients', label: 'Clients', to: '/clients', icon: Users, perm: ['parties.view'] },
      { id: 'referrals', label: 'Referrals', to: '/referrals', icon: Handshake, perm: ['referrals.view'] },
    ],
  },
  {
    section: 'Departments',
    items: [
      {
        id: 'legal',
        label: 'Legal',
        icon: Scale,
        module: 'legal',
        perm: ['legal.documents.view', 'legal.templates.view', 'legal.renewals.view'],
        children: [
          { label: 'Dashboard', to: '/legal', end: true, icon: LayoutDashboard, perm: ['legal.documents.view', 'legal.renewals.view'] },
          { label: 'Clients', to: '/legal/clients', icon: Users, perm: ['parties.view'] },
          { label: 'Documents', to: '/legal/documents', icon: FileText, perm: ['legal.documents.view'] },
          { label: 'Templates', to: '/legal/templates', icon: FileStack, perm: ['legal.templates.view'] },
          { label: 'Renewals', to: '/legal/renewals', icon: RefreshCw, perm: ['legal.renewals.view'] },
          { label: 'Reports', to: '/legal/reports', icon: ChartColumn, perm: ['reports.view'] },
        ],
      },
      {
        id: 'taxation',
        label: 'Taxation',
        icon: Landmark,
        module: 'taxation',
        perm: ['taxation.clients.view', 'taxation.filings.view'],
        children: [
          { label: 'Dashboard', to: '/taxation', end: true, icon: LayoutDashboard, perm: ['taxation.filings.view', 'taxation.clients.view'] },
          { label: 'Clients', to: '/taxation/clients', icon: Users, perm: ['parties.view'] },
          { label: 'Registrations', to: '/taxation/registrations', icon: ClipboardCheck, perm: ['taxation.clients.view'] },
          { label: 'Filing Management', to: '/taxation/filings', icon: FolderOpen, perm: ['taxation.filings.view'] },
          { label: 'Filing Calendar', to: '/taxation/calendar', icon: CalendarDays, perm: ['taxation.filings.view'] },
          { label: 'Reports', to: '/taxation/reports', icon: ChartColumn, perm: ['reports.view'] },
        ],
      },
      {
        id: 'billing',
        label: 'Billing',
        icon: Receipt,
        perm: ['billing.quotations.view', 'billing.invoices.view', 'billing.payments.view', 'billing.agreement_fees.view'],
        children: [
          { label: 'Quotations', to: '/billing/quotations', icon: ClipboardList, perm: ['billing.quotations.view'] },
          { label: 'Invoices', to: '/billing/invoices', icon: FileText, perm: ['billing.invoices.view'] },
          { label: 'Payments', to: '/billing/payments', icon: CreditCard, perm: ['billing.payments.view'] },
          { label: 'Agreement Fees', to: '/billing/agreement-fees', icon: Banknote, perm: ['billing.agreement_fees.view'] },
        ],
      },
    ],
  },
  {
    section: 'Insights',
    items: [
      { id: 'notifications', label: 'Notifications', to: '/notifications', icon: Bell },
      { id: 'reports', label: 'Reports', to: '/reports', icon: ChartColumn, perm: ['reports.view'] },
    ],
  },
  {
    section: 'Administration',
    items: [
      {
        id: 'settings',
        label: 'Settings',
        to: '/settings',
        icon: Settings,
        perm: ['settings.users.manage', 'settings.roles.manage', 'settings.branches.manage', 'settings.organisation.manage', 'settings.audit.view'],
      },
    ],
  },
];

export const PLATFORM_NAV = [
  {
    section: 'Platform',
    items: [
      { id: 'p-dashboard', label: 'Dashboard', to: '/platform', icon: LayoutDashboard, end: true },
      { id: 'p-orgs', label: 'Organisations', to: '/platform/organisations', icon: Building2 },
      { id: 'p-users', label: 'Platform Users', to: '/platform/users', icon: UserCog },
      { id: 'p-audit', label: 'Audit Logs', to: '/platform/audit', icon: History },
      { id: 'p-settings', label: 'Settings', to: '/platform/settings', icon: ShieldCheck },
    ],
  },
];
