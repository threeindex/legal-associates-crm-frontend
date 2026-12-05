import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Compass, Search } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import { Card, CardBody } from '@/components/common/Card';
import Button from '@/components/common/Button';
import HelpLocaleSwitch from '@/components/help/HelpLocaleSwitch';
import { usePageTourOptional } from '@/components/help/PageTourContext';
import { normalizeHelpLocale, pick, searchArticles } from '@/help';
import { getLanguage, setLanguage } from '@/services/api/session';
import { useAuth } from '@/app/providers/authContext';

const TOPIC_LABELS = {
  basics: { en: 'Basics', hi: 'मूल बातें', gu: 'મૂળ વાતો' },
  clients: { en: 'Clients', hi: 'क्लाइंट', gu: 'ક્લાયન્ટ' },
  legal: { en: 'Legal', hi: 'लीगल', gu: 'લીગલ' },
  billing: { en: 'Billing', hi: 'बिलिंग', gu: 'બિલિંગ' },
  taxation: { en: 'Taxation', hi: 'टैक्सेशन', gu: 'ટેક્સેશન' },
  settings: { en: 'Settings', hi: 'सेटिंग्स', gu: 'સેટિંગ્સ' },
};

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

export default function HelpCenterPage() {
  const auth = useAuth();
  const tour = usePageTourOptional();
  const [locale, setLocale] = useState(() => normalizeHelpLocale(getLanguage()));
  const [q, setQ] = useState('');
  const articles = useMemo(
    () => searchArticles(q).filter((a) => articleVisible(a, auth)),
    [q, auth]
  );
  const supportEmail = auth.announcement?.supportEmail;

  return (
    <div data-testid='help-center-page' className='flex min-h-[calc(100dvh-8rem)] flex-col'>
      <PageHeader
        title={pick(locale, { en: 'Help Center', hi: 'सहायता केंद्र', gu: 'મદદ કેન્દ્ર' })}
        subtitle={pick(locale, {
          en: 'Plain guides for everyday work. Written for people who know legal and tax work, not software.',
          hi: 'रोज़मर्रा के काम की सरल गाइड। कानूनी/कर जानने वालों के लिए — सॉफ़्टवेयर विशेषज्ञता की ज़रूरत नहीं।',
          gu: 'રોજિંદા કામની સરળ માર્ગદર્શિકા. કાનૂની/કર જાણનારા માટે — સોફ્ટવેર નિષ્ણાત હોવું જરૂરી નથી.',
        })}
        actions={
          <div className='flex flex-wrap items-center gap-2'>
            <HelpLocaleSwitch
              value={locale}
              onChange={(c) => {
                setLocale(c);
                setLanguage(c);
              }}
            />
            {tour?.hasTourForPath ? (
              <Button
                variant='secondary'
                icon={Compass}
                data-testid='help-start-page-tour'
                onClick={() => tour.startTourForCurrentPage()}
              >
                {pick(locale, { en: 'Tour this page', hi: 'इस पेज का टूर', gu: 'આ પેજનો ટૂર' })}
              </Button>
            ) : null}
          </div>
        }
      />

      <div className='mb-5 flex flex-col gap-3 sm:flex-row sm:items-center'>
        <label className='relative block min-w-0 flex-1'>
          <Search size={16} className='pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted' />
          <input
            data-testid='help-search'
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={pick(locale, {
              en: 'Search guides…',
              hi: 'गाइड खोजें…',
              gu: 'માર્ગદર્શિકા શોધો…',
            })}
            className='h-10 w-full rounded-lg border border-line bg-white pl-9 pr-3 text-sm outline-none focus:border-brand-400'
          />
        </label>
      </div>

      <div className='grid gap-3 sm:grid-cols-2 xl:grid-cols-3'>
        {articles.map((article) => (
          <Link key={article.slug} to={`/help/${article.slug}`} data-testid={`help-article-card-${article.slug}`}>
            <Card className='h-full transition-shadow hover:shadow-card'>
              <CardBody className='space-y-2 py-4'>
                <span className='inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-brand-700'>
                  <BookOpen size={13} />
                  {pick(locale, TOPIC_LABELS[article.topic] || { en: article.topic })}
                </span>
                <h2 className='text-base font-bold text-ink'>{pick(locale, article.title)}</h2>
                <p className='text-sm text-ink-muted'>{pick(locale, article.summary)}</p>
              </CardBody>
            </Card>
          </Link>
        ))}
      </div>

      {!articles.length ? (
        <p className='mt-8 text-center text-sm text-ink-muted'>
          {pick(locale, { en: 'No guides match that search.', hi: 'कोई गाइड नहीं मिली।', gu: 'કોઈ માર્ગદર્શિકા મળી નથી.' })}
        </p>
      ) : null}

      <footer className='mt-auto flex w-full flex-col items-center justify-end gap-1 px-4 pb-4 pt-12 text-center'>
        {supportEmail ? (
          <p className='w-full text-sm text-ink-muted'>
            {pick(locale, {
              en: 'Still stuck? Email support:',
              hi: 'फिर भी अटकें? सहायता ईमेल:',
              gu: 'હજુ અટવાયા? સપોર્ટ ઇમેઇલ:',
            })}{' '}
            <a className='font-semibold text-brand-700 hover:underline' href={`mailto:${supportEmail}`}>
              {supportEmail}
            </a>
          </p>
        ) : null}
        <p className='w-full text-xs text-ink-faint'>
          {pick(locale, {
            en: `${articles.length} guides available`,
            hi: `${articles.length} गाइड उपलब्ध`,
            gu: `${articles.length} માર્ગદર્શિકા ઉપલબ્ધ`,
          })}
        </p>
      </footer>
    </div>
  );
}
