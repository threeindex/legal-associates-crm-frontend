import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import { Card, CardBody } from '@/components/common/Card';
import HelpLocaleSwitch from '@/components/help/HelpLocaleSwitch';
import { usePageTourOptional } from '@/components/help/PageTourContext';
import { getArticle, normalizeHelpLocale, pick } from '@/help';
import { getLanguage, setLanguage } from '@/services/api/session';
import { useAuth } from '@/app/providers/authContext';

export default function HelpArticlePage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const auth = useAuth();
  const tour = usePageTourOptional();
  const article = useMemo(() => getArticle(slug), [slug]);
  const [locale, setLocale] = useState(() => normalizeHelpLocale(getLanguage()));
  const supportEmail = auth.announcement?.supportEmail;

  if (!article) {
    return <Navigate to='/help' replace />;
  }

  return (
    <div
      data-testid='help-article-page'
      data-slug={article.slug}
      className='flex min-h-[calc(100dvh-8rem)] flex-col'
    >
      <PageHeader
        title={pick(locale, article.title)}
        subtitle={pick(locale, article.summary)}
        breadcrumbs={[
          { label: pick(locale, { en: 'Help Center', hi: 'सहायता केंद्र', gu: 'મદદ કેન્દ્ર' }), to: '/help' },
          { label: pick(locale, article.title) },
        ]}
        actions={
          <div className='flex flex-wrap items-center gap-2'>
            <HelpLocaleSwitch
              value={locale}
              onChange={(c) => {
                setLocale(c);
                setLanguage(c);
              }}
            />
            {article.relatedTour ? (
              <Button
                icon={Compass}
                data-testid='help-article-start-tour'
                onClick={() => tour?.startTour(article.relatedTour)}
              >
                {pick(locale, {
                  en: 'Start page tour',
                  hi: 'पेज टूर शुरू करें',
                  gu: 'પેજ ટૂર શરૂ કરો',
                })}
              </Button>
            ) : null}
            {article.relatedPath ? (
              <Button variant='secondary' onClick={() => navigate(article.relatedPath)}>
                {pick(locale, { en: 'Open the screen', hi: 'स्क्रीन खोलें', gu: 'સ્ક્રીન ખોલો' })}
              </Button>
            ) : null}
          </div>
        }
      />

      <Card>
        <CardBody className='space-y-4 py-5 text-sm leading-relaxed text-ink'>
          {article.body.map((para, i) => (
            <p key={i}>{pick(locale, para)}</p>
          ))}
        </CardBody>
      </Card>

      <div className='mt-6'>
        <Link to='/help' className='inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline'>
          <ArrowLeft size={16} />
          {pick(locale, { en: 'All guides', hi: 'सभी गाइड', gu: 'બધી માર્ગદર્શિકા' })}
        </Link>
      </div>

      {supportEmail ? (
        <footer className='mt-auto flex w-full flex-col items-center gap-1 px-4 pb-4 pt-10 text-center'>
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
        </footer>
      ) : null}
    </div>
  );
}
