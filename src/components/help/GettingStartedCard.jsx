import { Check, Circle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardBody, CardHeader } from '@/components/common/Card';
import Button from '@/components/common/Button';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { getLanguage, setLanguage } from '@/services/api/session';
import { CHECKLIST_INTRO, GETTING_STARTED_ITEMS, normalizeHelpLocale, pick } from '@/help';
import { hasTourSeen, usePageTourOptional } from './PageTourContext';
import HelpLocaleSwitch from './HelpLocaleSwitch';
import { useMemo, useState } from 'react';

function dismissKey(userId) {
  return `lacrm.checklist.dismissed.${userId || 'anon'}`;
}

function signalsFrom({ auth, lookups, dashboard }) {
  const profile = lookups?.settings?.profile;
  const hasOrgProfile = Boolean(profile?.name);
  const hasBranch = (lookups?.branches?.length || auth.branches?.length || 0) > 0;
  const userCount = lookups?.users?.length || 0;
  const hasExtraUser = userCount > 1;
  const hasClient = (dashboard?.clients?.activeCount || 0) > 0;
  const sawDashboardTour = hasTourSeen(auth.user?.id, 'dashboard');
  return { hasOrgProfile, hasBranch, hasExtraUser, hasClient, sawDashboardTour };
}

export default function GettingStartedCard({ dashboard }) {
  const auth = useAuth();
  const lookups = useLookups();
  const tour = usePageTourOptional();
  const [locale, setLocale] = useState(() => normalizeHelpLocale(getLanguage()));
  const [dismissed, setDismissed] = useState(() => {
    try {
      return window.localStorage.getItem(dismissKey(auth.user?.id)) === '1';
    } catch {
      return false;
    }
  });

  const signals = useMemo(() => signalsFrom({ auth, lookups, dashboard }), [auth, lookups, dashboard]);
  const items = GETTING_STARTED_ITEMS.map((item) => ({
    ...item,
    done: Boolean(signals[item.doneWhen]),
  }));
  const doneCount = items.filter((i) => i.done).length;
  const allDone = doneCount === items.length;

  const showFull = auth.isOrgAdmin || auth.can('settings.organisation.manage');

  if (dismissed) return null;

  if (!showFull) {
    return (
      <Card data-testid='getting-started-card'>
        <CardBody className='flex flex-wrap items-center justify-between gap-3 py-4'>
          <div>
            <p className='text-sm font-semibold text-ink'>{pick(locale, CHECKLIST_INTRO.learnBasics)}</p>
            <p className='mt-0.5 text-sm text-ink-muted'>
              {pick(locale, {
                en: 'Short guides in English, Hindi or Gujarati explain each screen.',
                hi: 'Eng / हिं / ગુ में छोटी गाइड हर स्क्रीन समझाती हैं।',
                gu: 'Eng / હિં / ગુમાં ટૂંકી માર્ગદર્શિકા દરેક સ્ક્રીન સમજાવે છે.',
              })}
            </p>
          </div>
          <div className='flex items-center gap-2'>
            <HelpLocaleSwitch
              value={locale}
              onChange={(c) => {
                setLocale(c);
                setLanguage(c);
              }}
            />
            <Button size='sm' to='/help/getting-started'>
              {pick(locale, CHECKLIST_INTRO.learnBasics)}
            </Button>
          </div>
        </CardBody>
      </Card>
    );
  }

  return (
    <Card data-testid='getting-started-card'>
      <CardHeader
        title={pick(locale, CHECKLIST_INTRO.title)}
        description={`${doneCount} / ${items.length}`}
        actions={
          <HelpLocaleSwitch
            value={locale}
            onChange={(c) => {
              setLocale(c);
              setLanguage(c);
            }}
          />
        }
      />
      <CardBody className='space-y-3'>
        <p className='text-sm text-ink-muted'>{pick(locale, CHECKLIST_INTRO.body)}</p>
        <ul className='space-y-2'>
          {items.map((item) => (
            <li
              key={item.id}
              className={`grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-2 rounded-xl border border-line px-3 py-2.5 sm:grid-cols-[auto_minmax(0,1fr)_auto] ${item.done ? 'bg-white' : 'bg-slate-50/60'}`}
              data-testid={`getting-started-item-${item.id}`}
            >
              <span className='mt-0.5 text-brand-600'>
                {item.done ? <Check size={18} aria-label='Done' /> : <Circle size={18} className='text-ink-faint' aria-hidden />}
              </span>
              <div className='min-w-0 flex-1'>
                <p className={`text-sm font-semibold ${item.done ? 'text-ink-muted line-through' : 'text-ink'}`}>
                  {pick(locale, item.title)}
                </p>
                {/* Phones: a finished step collapses to its title so the open steps stand out. */}
                <p className={`mt-0.5 text-xs text-ink-muted ${item.done ? 'hidden sm:block' : ''}`}>{pick(locale, item.hint)}</p>
              </div>
              {/* Phones: actions sit under the text (full width) instead of squeezing it. */}
              <div className={`col-start-2 flex flex-wrap gap-1.5 sm:col-start-3 sm:row-start-1 ${item.done ? 'hidden sm:flex' : ''}`}>
                {item.to ? (
                  <Link
                    to={item.to}
                    className='rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-slate-50 sm:px-2.5 sm:py-1'
                  >
                    {pick(locale, CHECKLIST_INTRO.open)}
                  </Link>
                ) : null}
                {item.tourId && tour ? (
                  <button
                    type='button'
                    className='rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 sm:px-2.5 sm:py-1'
                    onClick={() => tour.startTour(item.tourId)}
                    data-testid={`getting-started-tour-${item.id}`}
                  >
                    {pick(locale, CHECKLIST_INTRO.showMe)}
                  </button>
                ) : item.helpSlug ? (
                  <Link
                    to={`/help/${item.helpSlug}`}
                    className='rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 sm:px-2.5 sm:py-1'
                  >
                    {pick(locale, CHECKLIST_INTRO.showMe)}
                  </Link>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
        {(allDone || doneCount > 0) && (
          <button
            type='button'
            data-testid='getting-started-dismiss'
            className='text-sm font-semibold text-ink-muted hover:text-ink'
            onClick={() => {
              try {
                window.localStorage.setItem(dismissKey(auth.user?.id), '1');
              } catch {
                // ignore
              }
              setDismissed(true);
            }}
          >
            {pick(locale, CHECKLIST_INTRO.dismiss)}
          </button>
        )}
      </CardBody>
    </Card>
  );
}
