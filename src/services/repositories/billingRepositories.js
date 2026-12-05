import { get, list as listPages, patch as patchReq, post } from '@/services/api/httpClient';
import { invalidateQueries } from '@/services/api/queryBus';
import { createRepository } from './createRepository';
import { round2, summariseInvoice, summariseQuotation } from '@/utils/calc';

function normaliseItems(items = []) {
  return items.map((it) => ({
    ...(it.id ? { id: it.id } : {}),
    description: it.description,
    sac: it.sac || '',
    qty: Number(it.qty),
    rate: Number(it.rate),
    discountPct: Number(it.discountPct) || 0,
    gstRate: Number(it.gstRate) || 0,
  }));
}

const quotationBase = createRepository({
  endpoint: '/billing/quotations',
  collection: 'quotations',
  mapCreate: (payload) => ({
    ...payload,
    items: normaliseItems(payload.items || []),
  }),
  mapUpdate: (patch) => ({
    ...patch,
    ...(patch.items ? { items: normaliseItems(patch.items) } : {}),
  }),
});

export const quotationRepository = {
  ...quotationBase,
  async listWithTotals() {
    const rows = await listPages('/billing/quotations');
    return rows.map((q) => (q.totals && q.total !== undefined ? q : summariseQuotation(q)));
  },
  async setStatus(id, status) {
    const updated = await patchReq(`/billing/quotations/${id}/status`, { status });
    invalidateQueries();
    return updated;
  },
  async convertToInvoice(id, { issueNow = true } = {}) {
    const invoice = await post(`/billing/quotations/${id}/convert-to-invoice`, { issueNow });
    invalidateQueries();
    return invoice;
  },
};

const invoiceBase = createRepository({
  endpoint: '/billing/invoices',
  collection: 'invoices',
  mapCreate: (payload) => ({
    ...payload,
    items: normaliseItems(payload.items || []),
  }),
  mapUpdate: (patch) => ({
    ...patch,
    ...(patch.items ? { items: normaliseItems(patch.items) } : {}),
  }),
});

export const invoiceRepository = {
  ...invoiceBase,
  async listWithTotals() {
    const rows = await listPages('/billing/invoices');
    if (rows.every((i) => i.totals && i.outstanding !== undefined && i.paid !== undefined)) {
      return rows;
    }
    const payments = await listPages('/billing/payments');
    return rows.map((i) => (i.totals && i.outstanding !== undefined ? i : summariseInvoice(i, payments)));
  },
  async getWithTotals(id) {
    const inv = await invoiceBase.getById(id);
    if (!inv) return null;
    if (inv.totals && Array.isArray(inv.payments) && inv.outstanding !== undefined) {
      return inv;
    }
    const payments = inv.payments || (await listPages('/billing/payments', { invoiceId: id }));
    return summariseInvoice(inv, payments);
  },
  async issue(id) {
    const updated = await post(`/billing/invoices/${id}/issue`, {});
    invalidateQueries();
    return updated;
  },
  async cancel(id, reason) {
    const updated = await post(`/billing/invoices/${id}/cancel`, { reason });
    invalidateQueries();
    return updated;
  },
};

export const paymentRepository = {
  async list(predicate, params) {
    const rows = await listPages('/billing/payments', params);
    return predicate ? rows.filter(predicate) : rows;
  },
  async record(invoiceId, { amount, date, mode, reference, note, receiptName }) {
    const created = await post(`/billing/invoices/${invoiceId}/payments`, {
      amount: round2(amount),
      date,
      mode,
      reference: reference || '',
      note: note || '',
      receiptName: receiptName || '',
    });
    invalidateQueries();
    return created;
  },
};

export const billingReportRepository = {
  get: (params) => get('/billing/reports', params),
};
