import { useEffect, useId, useRef, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Native-style screen chrome for phones and tablets.
 *
 * Tab roots (the destinations in the bottom bar) keep the brand header. Every other screen is a
 * "pushed" screen: the top bar shows a back button and the screen name, like a native app.
 * Pages publish their name (and where Back should go) with useScreenMeta; PageHeader and
 * SplitWorkspace do this for every page, so individual pages need no extra code.
 */

const ROOT_PATHS = new Set([
  '/',
  '/clients',
  '/legal',
  '/taxation',
  '/platform',
  '/platform/organisations',
  '/platform/users',
  '/platform/audit',
]);

export function isRootPath(pathname) {
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return ROOT_PATHS.has(clean);
}

/**
 * Detail, create and edit screens get a short generic name in the top bar ("Client details"),
 * because the specific record name (client, invoice, document) is shown in the page itself.
 */
const GENERIC_TITLES = [
  [/^\/clients\/[^/]+$/, 'Client details'],
  [/^\/referrals\/[^/]+$/, 'Referral details'],
  [/^\/legal\/documents\/new$/, 'New document'],
  [/^\/legal\/documents\/[^/]+\/edit$/, 'Edit document'],
  [/^\/legal\/documents\/[^/]+$/, 'Document details'],
  [/^\/legal\/templates\/[^/]+$/, 'Template details'],
  [/^\/taxation\/clients\/[^/]+$/, 'Client details'],
  [/^\/billing\/quotations\/new$/, 'New quotation'],
  [/^\/billing\/quotations\/[^/]+\/edit$/, 'Edit quotation'],
  [/^\/billing\/quotations\/[^/]+$/, 'Quotation details'],
  [/^\/billing\/invoices\/new$/, 'New invoice'],
  [/^\/billing\/invoices\/[^/]+\/edit$/, 'Edit invoice'],
  [/^\/billing\/invoices\/[^/]+$/, 'Invoice details'],
  [/^\/platform\/organisations\/new$/, 'New organisation'],
  [/^\/platform\/organisations\/[^/]+$/, 'Organisation details'],
];

export function genericTitle(pathname) {
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return GENERIC_TITLES.find(([re]) => re.test(clean))?.[1] || null;
}

/** True when the current screen is a tab root (brand header) rather than a pushed screen. */
export function useIsRootScreen() {
  const { pathname } = useLocation();
  return isRootPath(pathname);
}

// ---- tiny external store: which mounted components describe the current screen ----
let entries = [];
let snapshot = null;
const listeners = new Set();

function emit() {
  const best = entries.reduce((acc, e) => (!acc || e.priority >= acc.priority ? e : acc), null);
  snapshot = best ? { title: best.title, backTo: best.backTo, guard: best.guard } : null;
  listeners.forEach((l) => l());
}

function subscribe(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

const getSnapshot = () => snapshot;

/**
 * Describe the current screen. Higher priority wins when several components publish.
 * title: screen name. backTo: where Back goes when there is no history. guard: () => boolean,
 * return false to block leaving (for example unsaved changes).
 */
export function useScreenMeta({ title, backTo, guard, priority = 1 }) {
  const id = useId();
  // The guard usually changes identity on every render; keep the latest one in a ref.
  const guardRef = useRef(guard);
  useEffect(() => {
    guardRef.current = guard;
  });
  const hasGuard = Boolean(guard);
  useEffect(() => {
    if (typeof title !== 'string' || !title) return undefined;
    const stableGuard = hasGuard ? () => guardRef.current?.() !== false : undefined;
    entries = [...entries.filter((e) => e.id !== id), { id, title, backTo, guard: stableGuard, priority }];
    emit();
    return () => {
      entries = entries.filter((e) => e.id !== id);
      emit();
    };
  }, [id, title, backTo, hasGuard, priority]);
}

export function useScreenMetaValue() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/** Readable name from the URL, used for the moment before a page has published its own. */
export function fallbackTitle(pathname) {
  const parts = pathname.split('/').filter(Boolean);
  const last = parts[parts.length - 1] || '';
  if (!last || /\d/.test(last)) return 'Details';
  return last.replace(/[-_]/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
}

/** Parent route used when the app was opened directly on a pushed screen. */
export function parentPath(pathname, platform = false) {
  const parts = pathname.split('/').filter(Boolean);
  parts.pop();
  const parent = `/${parts.join('/')}`;
  if (parent === '/' || !parts.length) return platform ? '/platform' : '/';
  return parent;
}
