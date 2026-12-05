import { today } from './format';

export const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

/**
 * Pure calculation for a single line item.
 * taxMode: 'intra' splits GST into CGST and SGST, 'inter' uses IGST.
 */
export function calcLine(item, taxMode = 'intra') {
  const qty = Number(item.qty) || 0;
  const rate = Number(item.rate) || 0;
  const discountPct = Number(item.discountPct) || 0;
  const gstRate = Number(item.gstRate) || 0;
  const gross = round2(qty * rate);
  const discount = round2((gross * discountPct) / 100);
  const taxable = round2(gross - discount);
  const tax = round2((taxable * gstRate) / 100);
  const cgst = taxMode === 'intra' ? round2(tax / 2) : 0;
  const sgst = taxMode === 'intra' ? round2(tax - cgst) : 0;
  const igst = taxMode === 'inter' ? tax : 0;
  return {
    ...item,
    gross,
    discount,
    taxable,
    cgst,
    sgst,
    igst,
    tax,
    total: round2(taxable + tax),
  };
}

export function calcDocument({ items = [], taxMode = 'intra' } = {}) {
  const lines = items.map((it) => calcLine(it, taxMode));
  const sum = (key) => round2(lines.reduce((acc, l) => acc + l[key], 0));
  const subtotal = sum('gross');
  const discountTotal = sum('discount');
  const taxable = sum('taxable');
  const cgst = sum('cgst');
  const sgst = sum('sgst');
  const igst = sum('igst');
  const taxTotal = round2(cgst + sgst + igst);
  const exact = round2(taxable + taxTotal);
  const total = Math.round(exact);
  const roundOff = round2(total - exact);
  return { lines, subtotal, discountTotal, taxable, cgst, sgst, igst, taxTotal, roundOff, total };
}

export function sumPayments(payments = []) {
  return round2(payments.reduce((acc, p) => acc + (Number(p.amount) || 0), 0));
}

/** Derived invoice view: totals, paid, outstanding and display status. */
export function summariseInvoice(invoice, payments = [], on = today()) {
  const totals = calcDocument(invoice);
  const own = payments.filter((p) => p.invoiceId === invoice.id);
  const paid = sumPayments(own);
  const outstanding = round2(Math.max(totals.total - paid, 0));
  let status = invoice.status;
  if (invoice.status === 'Issued') {
    if (outstanding <= 0 && totals.total > 0) status = 'Paid';
    else if (invoice.dueDate && invoice.dueDate < on) status = 'Overdue';
    else if (paid > 0) status = 'Partially Paid';
  }
  return { ...invoice, totals, total: totals.total, paid, outstanding, displayStatus: status, payments: own };
}

export function summariseQuotation(quotation, on = today()) {
  const totals = calcDocument(quotation);
  let displayStatus = quotation.status;
  if (['Draft', 'Sent'].includes(quotation.status) && quotation.expiryDate && quotation.expiryDate < on) {
    displayStatus = 'Expired';
  }
  return { ...quotation, totals, total: totals.total, displayStatus };
}

export function gstModeFor(orgStateCode, clientStateCode) {
  if (!orgStateCode || !clientStateCode) return 'intra';
  return orgStateCode === clientStateCode ? 'intra' : 'inter';
}
