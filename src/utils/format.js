export const LOCALE = 'en-IN';
export const CURRENCY = 'INR';
export const TIME_ZONE = 'Asia/Kolkata';

const inrFormatter = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: CURRENCY,
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat(LOCALE);

export function formatINR(value) {
  return inrFormatter.format(Number(value) || 0);
}

export function formatINRCompact(value) {
  const n = Number(value) || 0;
  const abs = Math.abs(n);
  if (abs >= 1e7) return `${inrFormatter.format(n / 1e7).replace(/\.00$/, '')} Cr`;
  if (abs >= 1e5) return `${inrFormatter.format(n / 1e5).replace(/\.00$/, '')} L`;
  return inrFormatter.format(n);
}

export function formatNumber(value) {
  return numberFormatter.format(Number(value) || 0);
}

export function pad(n, size = 2) {
  return String(n).padStart(size, '0');
}

export function toISODate(date) {
  const d = date instanceof Date ? date : new Date(date);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function today() {
  return toISODate(new Date());
}

export function nowISO() {
  return new Date().toISOString();
}

export function parseDate(iso) {
  if (!iso) return null;
  if (iso instanceof Date) return iso;
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(iso);
}

export function addDays(iso, days) {
  const d = parseDate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function addMonths(iso, months) {
  const d = parseDate(iso);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last));
  return toISODate(d);
}

export function diffDays(a, b) {
  const da = parseDate(a);
  const db = parseDate(b);
  return Math.round((da - db) / 86400000);
}

export function daysFromToday(iso) {
  return diffDays(iso, today());
}

export function formatDate(iso) {
  if (!iso) return 'Not set';
  const d = parseDate(iso);
  if (Number.isNaN(d.getTime())) return 'Not set';
  return new Intl.DateTimeFormat(LOCALE, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: /^\d{4}-\d{2}-\d{2}$/.test(iso) ? undefined : TIME_ZONE,
  }).format(d);
}

export function formatDateTime(iso) {
  if (!iso) return 'Not set';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Not set';
  return new Intl.DateTimeFormat(LOCALE, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: TIME_ZONE,
  }).format(d);
}

export function formatMonthYear(iso) {
  const d = parseDate(iso);
  return new Intl.DateTimeFormat(LOCALE, { month: 'long', year: 'numeric' }).format(d);
}

export function relativeDays(iso) {
  if (!iso) return '';
  const n = daysFromToday(iso);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n === -1) return 'Yesterday';
  if (n > 0) return `In ${n} days`;
  return `${Math.abs(n)} days ago`;
}

export function relativeTime(iso) {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  const days = Math.round(hrs / 24);
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  return formatDate(iso);
}

export function initials(name = '') {
  const parts = String(name)
    .replace(/[^A-Za-z\s]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function titleCase(text = '') {
  return String(text)
    .replace(/[_.-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function financialYearOf(iso = today()) {
  const d = parseDate(iso);
  const startYear = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return `${startYear}-${String(startYear + 1).slice(2)}`;
}

export function normaliseMobile(value = '') {
  const digits = String(value).replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function plural(n, one, many) {
  return `${formatNumber(n)} ${n === 1 ? one : many || `${one}s`}`;
}
