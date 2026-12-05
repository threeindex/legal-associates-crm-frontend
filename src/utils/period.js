import { addDays, parseDate, today } from './format';

export const PERIODS = [
  { value: 'all', label: 'All time' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: 'fy', label: 'This financial year' },
];

export function periodStart(period, on = today()) {
  if (period === '30d') return addDays(on, -30);
  if (period === '90d') return addDays(on, -90);
  if (period === 'fy') {
    const d = parseDate(on);
    const year = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
    return `${year}-04-01`;
  }
  return null;
}

/** True when an ISO date or datetime falls inside the chosen period. Empty values are excluded from bounded periods. */
export function inPeriod(iso, period) {
  const start = periodStart(period);
  if (!start) return true;
  if (!iso) return false;
  const day = String(iso).slice(0, 10);
  return day >= start && day <= today();
}
