import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarCheck, FileText, Handshake, Receipt, Scale, Search, Users } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { sharedRepository } from '@/services/repositories';
import { EmptyState } from '@/components/common/States';
import { useAuth } from '@/app/providers/authContext';
import { searchAccessiblePages } from '@/components/navigation/searchablePages';

/** Fewest characters before search runs. Shorter words match too much to be useful. */
const MIN_CHARS = 2;
/** Wait for a pause in typing so each keystroke does not become a request. */
const DEBOUNCE_MS = 300;

const GROUP_ICONS = {
  Pages: Search,
  Clients: Users,
  'Legal documents': Scale,
  Quotations: FileText,
  Invoices: Receipt,
  Filings: CalendarCheck,
  Referrals: Handshake,
};

/**
 * Combines:
 * 1) Local page jumps the user is allowed to open (nav / settings / help)
 * 2) Server entity search (clients, docs, invoices…) which already applies scope
 */
export default function GlobalSearch({ open, onClose }) {
  const auth = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [state, setState] = useState({ term: '', results: [], loading: false, failed: false });
  const term = q.trim();
  const ready = term.length >= MIN_CHARS;

  const pageResults = useMemo(
    () => (open && ready ? searchAccessiblePages(auth, term) : []),
    [open, ready, term, auth]
  );

  useEffect(() => {
    if (open) setQ('');
  }, [open]);

  useEffect(() => {
    if (!open || !ready) return undefined;
    let alive = true;
    setState((s) => ({ ...s, loading: true, failed: false }));
    const timer = setTimeout(async () => {
      try {
        const res = await sharedRepository.search(term);
        if (alive) setState({ term, results: res?.results || [], loading: false, failed: false });
      } catch {
        if (alive) setState({ term, results: [], loading: false, failed: true });
      }
    }, DEBOUNCE_MS);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [open, ready, term]);

  const entityResults =
    ready && state.term === term
      ? state.results.map((r) => ({ ...r, key: r.id, icon: GROUP_ICONS[r.group] || Search }))
      : [];
  const pageRows = pageResults.map((r) => ({
    ...r,
    key: r.id,
    icon: r.icon || GROUP_ICONS.Pages,
  }));
  const results = [...pageRows, ...entityResults];
  const searching = ready && state.term !== term;
  const showEmpty = !searching && !state.failed && results.length === 0;

  const go = (to) => {
    onClose();
    navigate(to);
  };

  const grouped = results.reduce((acc, r) => {
    (acc[r.group] ||= []).push(r);
    return acc;
  }, {});

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose?.()}>
      <DialogContent
        showCloseButton={false}
        className='top-[max(1rem,calc(var(--safe-top)+0.75rem))] w-[calc(100%-1.5rem)] max-w-xl translate-y-0 gap-0 overflow-hidden rounded-2xl border-0 bg-white p-0 shadow-pop sm:top-[12vh] sm:w-full sm:max-w-xl'
      >
        <DialogTitle className='sr-only'>Search</DialogTitle>
        <DialogDescription className='sr-only'>
          Search pages you can open, plus clients, documents, quotations, invoices and referrals
        </DialogDescription>
        <div className='flex items-center gap-3 border-b border-line px-4 transition-colors focus-within:border-brand focus-within:ring-2 focus-within:ring-inset focus-within:ring-brand/20'>
          <Search size={18} className='text-ink-muted' />
          <input
            autoFocus
            data-testid='global-search-input'
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && results[0]) go(results[0].to);
            }}
            placeholder='Search pages, clients, documents, invoices…'
            className='h-14 w-full bg-transparent text-[15px] outline-none placeholder:text-ink-faint'
            aria-label='Global search'
          />
        </div>
        <div className='max-h-[55vh] overflow-y-auto p-2'>
          {!term ? (
            <p className='px-3 py-8 text-center text-sm text-ink-muted'>
              Jump to a page you can open, or search clients, numbers, PAN, GSTIN and mobile. Results follow your role.
            </p>
          ) : !ready ? (
            <p className='px-3 py-8 text-center text-sm text-ink-muted'>Keep typing to search.</p>
          ) : searching && pageRows.length === 0 ? (
            <p className='px-3 py-8 text-center text-sm text-ink-muted'>Searching</p>
          ) : state.failed && results.length === 0 ? (
            <EmptyState icon={Search} title='Search is not available' description='Check your connection and try again.' className='py-8' />
          ) : showEmpty ? (
            <EmptyState icon={Search} title='No results' description='Try a different spelling or fewer words.' className='py-8' />
          ) : (
            <>
              {Object.entries(grouped).map(([group, rows]) => (
                <div key={group} className='mb-2' data-testid={group === 'Pages' ? 'global-search-pages' : undefined}>
                  <p className='px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-faint'>{group}</p>
                  {rows.map((r) => (
                    <button
                      key={r.key}
                      type='button'
                      data-testid={r.to === '/help' ? 'global-search-page-help' : undefined}
                      onClick={() => go(r.to)}
                      className='flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-brand-50'
                    >
                      <span className='inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-ink-soft'>
                        <r.icon size={17} />
                      </span>
                      <span className='min-w-0'>
                        <span className='block truncate text-sm font-semibold text-ink'>{r.title}</span>
                        <span className='block truncate text-xs text-ink-muted'>{r.sub}</span>
                      </span>
                    </button>
                  ))}
                </div>
              ))}
              {searching ? (
                <p className='px-3 py-2 text-center text-xs text-ink-muted'>Searching records…</p>
              ) : null}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
