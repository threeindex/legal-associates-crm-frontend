import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getLanguage, setLanguage } from '@/services/api/session';
import { useAuth } from '@/app/providers/authContext';
import { getTour, tourForPath, normalizeHelpLocale } from '@/help';
import PageTourOverlay from './PageTourOverlay';
import { PageTourContext, hasTourSeen, markTourSeen } from './PageTourContext';

const TOUR_DEST = {
  dashboard: '/',
  clients: '/clients',
  'legal-dashboard': '/legal',
  'legal-documents': '/legal/documents',
  'legal-templates': '/legal/templates',
  'legal-renewals': '/legal/renewals',
  'legal-reports': '/legal/reports',
  billing: '/billing/quotations',
  'tax-dashboard': '/taxation',
  'tax-registrations': '/taxation/registrations',
  'tax-filings': '/taxation/filings',
  'tax-calendar': '/taxation/calendar',
  'tax-reports': '/taxation/reports',
  settings: '/settings/profile',
};

/** Let the page paint before auto-starting the tour. */
const AUTO_TOUR_DELAY_MS = 1400;
/** Brief settle after navigating to a tour target route. */
const NAV_SETTLE_MS = 420;

export default function PageTourProvider({ children }) {
  const auth = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [activeTourId, setActiveTourId] = useState(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [locale, setLocale] = useState(() => normalizeHelpLocale(getLanguage()));
  const autoOfferedRef = useRef(new Set());

  const tour = activeTourId ? getTour(activeTourId, auth) : null;

  const stopTour = useCallback(() => {
    if (activeTourId && auth.user?.id) markTourSeen(auth.user.id, activeTourId);
    setActiveTourId(null);
    setStepIndex(0);
  }, [activeTourId, auth.user?.id]);

  const startTour = useCallback(
    (tourId, { navigateIfNeeded = true } = {}) => {
      const next = getTour(tourId, auth);
      if (!next) return false;
      const onPath = next.routeMatch(pathname);
      if (!onPath && navigateIfNeeded) {
        const dest = TOUR_DEST[tourId] || null;
        if (dest) navigate(dest);
        window.setTimeout(() => {
          // Re-check after navigation in case permissions differ.
          if (!getTour(tourId, auth)) return;
          setActiveTourId(tourId);
          setStepIndex(0);
          setLocale(normalizeHelpLocale(getLanguage()));
        }, NAV_SETTLE_MS);
        return true;
      }
      setActiveTourId(tourId);
      setStepIndex(0);
      setLocale(normalizeHelpLocale(getLanguage()));
      return true;
    },
    [auth, navigate, pathname]
  );

  const startTourForCurrentPage = useCallback(() => {
    const match = tourForPath(pathname, auth);
    if (!match) return false;
    return startTour(match.id, { navigateIfNeeded: false });
  }, [pathname, auth, startTour]);

  // First visit to a page: auto-offer the matching tour (permission-filtered).
  // E2E sets lacrm.tour.auto=0 so suite logins are not blocked by the overlay.
  useEffect(() => {
    if (!auth?.user?.id || auth.loading) return undefined;
    if (pathname.startsWith('/help')) return undefined;
    if (activeTourId) return undefined;
    try {
      if (window.localStorage.getItem('lacrm.tour.auto') === '0') return undefined;
    } catch {
      // ignore
    }

    const match = tourForPath(pathname, auth);
    if (!match) return undefined;

    const key = `${auth.user.id}:${match.id}`;
    if (autoOfferedRef.current.has(key)) return undefined;
    if (hasTourSeen(auth.user.id, match.id)) return undefined;

    const timer = window.setTimeout(() => {
      autoOfferedRef.current.add(key);
      setActiveTourId(match.id);
      setStepIndex(0);
      setLocale(normalizeHelpLocale(getLanguage()));
    }, AUTO_TOUR_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [pathname, auth, activeTourId]);

  // Close the overlay when the user leaves the tour's page (or permissions drop all steps).
  // Without this, the fixed inset-0 backdrop keeps blocking clicks on unrelated routes.
  useEffect(() => {
    if (!activeTourId) return;
    if (!tour || !tour.routeMatch(pathname)) {
      setActiveTourId(null);
      setStepIndex(0);
    }
  }, [pathname, activeTourId, tour]);

  const onLocaleChange = useCallback((code) => {
    const next = normalizeHelpLocale(code);
    setLocale(next);
    setLanguage(next);
  }, []);

  const onNext = useCallback(() => {
    if (!tour) return;
    if (stepIndex >= tour.steps.length - 1) {
      stopTour();
      return;
    }
    setStepIndex((i) => i + 1);
  }, [tour, stepIndex, stopTour]);

  const onBack = useCallback(() => {
    setStepIndex((i) => Math.max(0, i - 1));
  }, []);

  // Keep step index in range if the filtered tour shrank.
  useEffect(() => {
    if (!tour) return;
    if (stepIndex > tour.steps.length - 1) setStepIndex(Math.max(0, tour.steps.length - 1));
  }, [tour, stepIndex]);

  const value = useMemo(
    () => ({
      startTour,
      startTourForCurrentPage,
      stopTour,
      activeTourId,
      hasTourForPath: Boolean(tourForPath(pathname, auth)),
      isTourSeen: (id) => hasTourSeen(auth.user?.id, id),
    }),
    [startTour, startTourForCurrentPage, stopTour, activeTourId, pathname, auth]
  );

  return (
    <PageTourContext.Provider value={value}>
      {children}
      {tour ? (
        <PageTourOverlay
          tour={tour}
          stepIndex={stepIndex}
          locale={locale}
          onLocaleChange={onLocaleChange}
          onBack={onBack}
          onNext={onNext}
          onSkip={stopTour}
        />
      ) : null}
    </PageTourContext.Provider>
  );
}
