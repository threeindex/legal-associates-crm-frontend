import { useEffect, useRef, useState } from 'react';
import { formatDate, formatINR } from '@/utils/format';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function onDate(iso) {
  return ISO_DATE.test(iso || '') ? ` on ${formatDate(iso)}` : '';
}

/** Draft note for recording a payment. A smaller amount than the balance is a part payment. */
export function paymentNote({ amount, outstanding, number, clientName, userName, mode, date }) {
  const received = Number(amount);
  const due = Number(outstanding);
  const hasAmount = Number.isFinite(received) && received > 0;
  const money = formatINR(hasAmount ? received : due || 0);
  const part = hasAmount && Number.isFinite(due) && due > 0 && received < due - 0.001;
  const kind = part ? 'Part payment' : 'Full payment';
  const against = number ? ` against ${number}` : '';
  const client = clientName && clientName !== 'Unknown client' ? ` for ${clientName}` : '';
  const who = userName ? ` by ${userName}` : '';
  const via = mode ? ` via ${mode}` : '';
  return `${kind} of ${money} received${against}${client}${who}${via}${onDate(date)}.`;
}

/** Draft note when an agreement fee is marked collected. */
export function feeCollectedNote({ amount, documentNumber, userName }) {
  const doc = documentNumber ? ` for ${documentNumber}` : '';
  const who = userName ? ` by ${userName}` : '';
  return `Collected ${formatINR(amount)}${doc}${who}.`;
}

/** Draft note when a filing status changes. The acknowledgement number stays blank. */
export function filingStatusNote({ status, period, date, userName }) {
  const span = period ? ` for ${period}` : '';
  const who = userName ? ` by ${userName}` : '';
  return `Marked ${status || 'updated'}${span}${onDate(date)}${who}.`;
}

/**
 * Invoice payment mode. Keeps UPI when that name is enabled, otherwise the first enabled mode.
 * Pass null while organisation settings are still loading so the field stays on UPI.
 */
export function preferredPaymentMode(modes, fallback = 'UPI') {
  if (!modes) return fallback;
  const enabled = modes.filter((m) => m.enabled);
  if (!enabled.length) return fallback;
  return (enabled.find((m) => m.name === fallback) || enabled[0]).name;
}

/** Agreement-fee mode id. Prefers an enabled mode named UPI, otherwise the first enabled mode. */
export function preferredFeeModeId(modes) {
  const enabled = (modes || []).filter((m) => m.enabled);
  if (!enabled.length) return '';
  return (enabled.find((m) => m.name === 'UPI') || enabled[0]).id;
}

/** Quotation department. Taxation only when that is the user's single department. */
export function defaultQuotationDepartment(departmentIds = []) {
  return departmentIds.length === 1 && departmentIds[0] === 'dept_tax' ? 'Taxation' : 'Legal';
}

/** City and state from the user's first branch. State falls back to Maharashtra. */
export function branchPlace(user, branches = []) {
  const branch = branches.find((b) => b.id === user?.branchIds?.[0]);
  return {
    city: branch?.city || '',
    state: branch?.state || 'Maharashtra',
  };
}

/** The id of the only active row, or an empty list when there is a real choice. */
export function onlyId(rows) {
  const active = (rows || []).filter((r) => !r.status || r.status === 'Active');
  return active.length === 1 ? [active[0].id] : [];
}

/**
 * Keeps `value` equal to `draft` until the user edits it.
 * A new `resetKey` (another invoice, fee, or filing) accepts the next draft again.
 */
export function useDraftText(draft, resetKey) {
  const edited = useRef(false);
  const keyRef = useRef(resetKey);
  const [value, setValue] = useState(draft);

  useEffect(() => {
    if (keyRef.current !== resetKey) {
      keyRef.current = resetKey;
      edited.current = false;
    }
    if (!edited.current) setValue(draft);
  }, [draft, resetKey]);

  const update = (next) => {
    edited.current = true;
    setValue(next);
  };

  return [value, update];
}
