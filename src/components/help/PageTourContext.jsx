import { createContext, useContext } from 'react';

export const PageTourContext = createContext(null);

export function usePageTour() {
  const ctx = useContext(PageTourContext);
  if (!ctx) throw new Error('usePageTour must be used inside PageTourProvider');
  return ctx;
}

/** Safe hook when the provider might be absent (e.g. platform layout). */
export function usePageTourOptional() {
  return useContext(PageTourContext);
}

export function tourSeenKey(userId, tourId) {
  return `lacrm.tour.seen.${userId || 'anon'}.${tourId}`;
}

export function markTourSeen(userId, tourId) {
  try {
    window.localStorage.setItem(tourSeenKey(userId, tourId), '1');
  } catch {
    // ignore
  }
}

export function hasTourSeen(userId, tourId) {
  try {
    return window.localStorage.getItem(tourSeenKey(userId, tourId)) === '1';
  } catch {
    return false;
  }
}
