import {
  Bell,
  BellRing,
  BookOpen,
  Building2,
  CircleHelp,
  Compass,
  CreditCard,
  Database,
  History,
  KeyRound,
  Layers,
  LayoutDashboard,
  MapPin,
  MessageSquareText,
  Settings,
  SlidersHorizontal,
  Tags,
  Users,
  WalletCards,
} from 'lucide-react';
import { ORG_NAV } from '@/components/navigation/navConfig';
import { HELP_ARTICLES } from '@/help';

/**
 * Extra always-on pages (not gated by module perms) plus keyword aliases
 * so queries like "help" or "tour" resolve without an API hit.
 */
const EXTRA_PAGES = [
  {
    id: 'page-help',
    title: 'Help Center',
    sub: 'Guides, FAQ and page tours',
    to: '/help',
    icon: CircleHelp,
    keywords: ['help', 'support', 'faq', 'guide', 'tour', 'docs', 'how to'],
  },
  {
    id: 'page-help-getting-started',
    title: 'Getting started',
    sub: 'Help guide · first day walkthrough',
    to: '/help/getting-started',
    icon: Compass,
    keywords: ['tour', 'walkthrough', 'getting started', 'onboarding', 'guide', 'help'],
  },
  {
    id: 'page-notifications',
    title: 'Notifications',
    sub: 'Reminders and alerts',
    to: '/notifications',
    icon: Bell,
    keywords: ['alerts', 'reminders', 'inbox', 'notification'],
  },
];

const SETTINGS_PAGES = [
  { title: 'Organisation Profile', to: '/settings/profile', icon: Building2, perm: ['settings.organisation.manage'], keywords: ['profile', 'gstin', 'pan', 'address', 'organisation'] },
  { title: 'Branches', to: '/settings/branches', icon: MapPin, perm: ['settings.branches.manage'], keywords: ['branch', 'office', 'location'] },
  { title: 'Departments', to: '/settings/departments', icon: Layers, perm: ['settings.organisation.manage'], keywords: ['department', 'legal', 'taxation'] },
  { title: 'Users', to: '/settings/users', icon: Users, perm: ['settings.users.manage'], keywords: ['people', 'invite', 'employee', 'staff'] },
  { title: 'Roles & Permissions', to: '/settings/roles', icon: KeyRound, perm: ['settings.roles.manage'], keywords: ['role', 'permission', 'access'] },
  { title: 'Document Categories', to: '/settings/categories', icon: Tags, perm: ['settings.organisation.manage'], keywords: ['category', 'document type'] },
  { title: 'Reminder Settings', to: '/settings/reminders', icon: BellRing, perm: ['settings.organisation.manage'], keywords: ['reminder', 'offset'] },
  { title: 'Message Templates', to: '/settings/messages', icon: MessageSquareText, perm: ['settings.organisation.manage'], keywords: ['sms', 'whatsapp', 'message', 'template'] },
  { title: 'Billing Settings', to: '/settings/billing', icon: WalletCards, perm: ['settings.organisation.manage'], keywords: ['bank', 'invoice footer', 'numbering'] },
  { title: 'Payment Modes', to: '/settings/payment-modes', icon: CreditCard, perm: ['settings.organisation.manage'], keywords: ['cash', 'upi', 'payment mode'] },
  { title: 'Filing Configuration', to: '/settings/filing-config', icon: SlidersHorizontal, perm: ['settings.organisation.manage'], keywords: ['filing type', 'gst', 'tax'] },
  { title: 'Audit Logs', to: '/settings/audit', icon: History, perm: ['settings.audit.view'], keywords: ['audit', 'history', 'log'] },
  { title: 'Demo Data', to: '/settings/data', icon: Database, perm: ['settings.organisation.manage'], keywords: ['demo', 'reset', 'seed'] },
];

function canSee(auth, { perm, module }) {
  if (perm?.length && !auth.canAny(perm)) return false;
  if (module && !auth.canAccessModule(module)) return false;
  return true;
}

function flattenNavPages() {
  const pages = [];
  for (const section of ORG_NAV) {
    for (const item of section.items) {
      if (item.children?.length) {
        for (const child of item.children) {
          pages.push({
            id: `page-${child.to}`,
            title: `${item.label} · ${child.label}`,
            sub: `${section.section} · ${item.label}`,
            to: child.to,
            icon: child.icon || item.icon || LayoutDashboard,
            perm: child.perm || item.perm,
            module: item.module,
            keywords: [item.label, child.label, section.section],
          });
        }
      } else if (item.to) {
        pages.push({
          id: `page-${item.to}`,
          title: item.label,
          sub: section.section,
          to: item.to,
          icon: item.icon || LayoutDashboard,
          perm: item.perm,
          module: item.module,
          keywords: [item.label, section.section],
        });
      }
    }
  }
  return pages;
}

function articleVisible(article, auth) {
  if (article.topic === 'legal') return auth.canAccessModule('legal') && auth.can('legal.documents.view');
  if (article.topic === 'taxation') return auth.canAccessModule('taxation') && auth.can('taxation.filings.view');
  if (article.topic === 'billing') {
    return auth.can('billing.quotations.view') || auth.can('billing.invoices.view');
  }
  if (article.topic === 'settings') {
    return (
      auth.can('settings.organisation.manage') ||
      auth.can('settings.users.manage') ||
      auth.can('settings.branches.manage') ||
      auth.can('settings.roles.manage') ||
      auth.can('settings.audit.view')
    );
  }
  if (article.topic === 'clients') return auth.can('parties.view');
  return true;
}

function helpArticlePages(auth) {
  return HELP_ARTICLES.filter((a) => articleVisible(a, auth)).map((a) => ({
    id: `help-${a.slug}`,
    title: a.title?.en || a.slug,
    sub: 'Help guide',
    to: `/help/${a.slug}`,
    icon: BookOpen,
    // Match on article copy only — avoid every guide appearing for the bare word "help".
    keywords: [a.slug, a.topic, a.summary?.en].filter(Boolean),
  }));
}

function matchesQuery(page, q) {
  const hay = [page.title, page.sub, page.to, ...(page.keywords || [])]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return hay.includes(q);
}

/** Pages the signed-in user may open, filtered by query + role/module access. */
export function searchAccessiblePages(auth, query) {
  const q = String(query || '')
    .trim()
    .toLowerCase();
  if (!q || !auth?.isAuthenticated || auth.kind !== 'org' || auth.blocked) return [];

  const catalog = [
    ...EXTRA_PAGES,
    ...flattenNavPages(),
    ...SETTINGS_PAGES.map((p) => ({
      id: `page-${p.to}`,
      title: p.title,
      sub: 'Settings',
      to: p.to,
      icon: p.icon || Settings,
      perm: p.perm,
      keywords: p.keywords,
    })),
    ...helpArticlePages(auth),
  ];

  const seen = new Set();
  const out = [];
  for (const page of catalog) {
    if (seen.has(page.to)) continue;
    if (!canSee(auth, page)) continue;
    if (!matchesQuery(page, q)) continue;
    seen.add(page.to);
    out.push({
      id: page.id,
      group: 'Pages',
      title: page.title,
      sub: page.sub,
      to: page.to,
      icon: page.icon,
    });
  }
  return out;
}
