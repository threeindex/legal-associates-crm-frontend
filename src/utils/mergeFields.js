import { formatDate, formatINR } from './format';

export const MERGE_TOKEN = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;

export const CLIENT_MERGE_FIELDS = [
  { key: 'party_name', label: 'Client name' },
  { key: 'party_address', label: 'Client address' },
  { key: 'party_mobile', label: 'Client mobile' },
  { key: 'party_email', label: 'Client email' },
  { key: 'party_pan', label: 'Client PAN' },
];

export const ORG_MERGE_FIELDS = [
  { key: 'organisation_name', label: 'Organisation name' },
  { key: 'organisation_address', label: 'Organisation address' },
];

export const DOCUMENT_MERGE_FIELDS = [
  { key: 'document_number', label: 'Document number' },
  { key: 'agreement_start_date', label: 'Start date' },
  { key: 'agreement_end_date', label: 'End date' },
  { key: 'today_date', label: 'Today date' },
];

const MONEY_HINT = /(amount|rent|deposit|fee|consideration|duty)/;

export function buildMergeContext({ client, organisation, values = {}, document } = {}) {
  const ctx = {
    party_name: client?.name,
    party_address: client
      ? [client.address, client.city, client.state, client.pincode].filter(Boolean).join(', ')
      : '',
    party_mobile: client?.mobile,
    party_email: client?.email,
    party_pan: client?.pan,
    organisation_name: organisation?.name,
    organisation_address: organisation?.address,
    document_number: document?.documentNumber,
    agreement_start_date: document?.startDate ? formatDate(document.startDate) : '',
    agreement_end_date: document?.endDate ? formatDate(document.endDate) : '',
    today_date: formatDate(new Date().toISOString().slice(0, 10)),
  };
  Object.entries(values).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return;
    if (/date/.test(k) && /^\d{4}-\d{2}-\d{2}$/.test(v)) ctx[k] = formatDate(v);
    else if (MONEY_HINT.test(k) && !isNaN(Number(v))) ctx[k] = formatINR(v);
    else ctx[k] = v;
  });
  return ctx;
}

export function mergeTemplate(html = '', ctx = {}, { keepMissing = true } = {}) {
  return html.replace(MERGE_TOKEN, (match, key) => {
    const value = ctx[key];
    if (value === undefined || value === null || value === '') {
      return keepMissing ? match : '';
    }
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  });
}

export function findTokens(html = '') {
  const found = new Set();
  html.replace(MERGE_TOKEN, (_m, key) => {
    found.add(key);
    return _m;
  });
  return [...found];
}

export function fillMessage(text = '', values = {}) {
  return mergeTemplate(text, values, { keepMissing: true }).replace(/&amp;/g, '&');
}

/** Manual WhatsApp share link. Opening it does not send or deliver anything. */
export function whatsappLink(mobile, message) {
  const digits = String(mobile || '').replace(/\D/g, '');
  const phone = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
