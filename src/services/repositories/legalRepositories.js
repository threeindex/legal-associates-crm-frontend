import { get, list as listPages, patch as patchReq, post, put } from '@/services/api/httpClient';
import { invalidateQueries } from '@/services/api/queryBus';
import { createRepository, fail } from './createRepository';

export const categoryRepository = createRepository({
  endpoint: '/legal/categories',
  collection: 'documentCategories',
});

const tplBase = createRepository({
  endpoint: '/legal/templates',
  collection: 'legalTemplates',
});

export const templateRepository = {
  ...tplBase,
  async saveContent(id, { name, description, categoryId, content, note }) {
    const updated = await post(`/legal/templates/${id}/save-content`, {
      ...(name !== undefined ? { name } : {}),
      ...(description !== undefined ? { description } : {}),
      ...(categoryId !== undefined ? { categoryId } : {}),
      content,
      note: note || '',
    });
    invalidateQueries();
    return updated;
  },
  async setStatus(id, status) {
    const updated = await patchReq(`/legal/templates/${id}/status`, { status });
    invalidateQueries();
    return updated;
  },
};

function mapDocOut(doc) {
  if (!doc) return doc;
  const values = doc.values ?? doc.fieldValues ?? {};
  return { ...doc, values };
}

function validateDocument(doc, { category } = {}) {
  const fields = {};
  if (!doc.clientId) fields.clientId = 'Select a client.';
  if (!doc.categoryId) fields.categoryId = 'Select a category.';
  if (!doc.templateId) fields.templateId = 'Select a template.';
  if (!doc.title?.trim()) fields.title = 'Title is required.';
  (category?.fields || []).forEach((f) => {
    const val = doc.values?.[f.key];
    if (f.required && (val === undefined || val === '' || val === null)) {
      fields[`values.${f.key}`] = `${f.label} is required.`;
    }
  });
  if (doc.startDate && doc.endDate && doc.endDate < doc.startDate) {
    fields.endDate = 'End date must be on or after the start date.';
  }
  if (category?.hasRenewal && doc.status === 'Final' && !doc.renewalDate) {
    fields.renewalDate = 'Set a renewal date for this category.';
  }
  if (Object.keys(fields).length) fail('Please correct the highlighted fields.', { fields });
}

const docBase = createRepository({
  endpoint: '/legal/documents',
  collection: 'legalDocuments',
  mapOut: mapDocOut,
  validate: validateDocument,
});

export const documentRepository = {
  ...docBase,
  validate: (doc, ctx) => validateDocument(doc, ctx),
  async create(payload) {
    const created = await post('/legal/documents', payload);
    invalidateQueries();
    return mapDocOut(created);
  },
  async saveDraft(id, patch, label) {
    const updated = await post(`/legal/documents/${id}/draft`, {
      ...patch,
      ...(label ? { label } : {}),
    });
    invalidateQueries();
    return mapDocOut(updated);
  },
  async rebuildFromTemplate(id) {
    const updated = await post(`/legal/documents/${id}/rebuild`, {});
    invalidateQueries();
    return mapDocOut(updated);
  },
  async transition(id, to, { reason } = {}) {
    const updated = await post(`/legal/documents/${id}/transition`, {
      to,
      ...(reason !== undefined ? { reason } : {}),
    });
    invalidateQueries();
    return mapDocOut(updated);
  },
  async amend(id) {
    const updated = await post(`/legal/documents/${id}/amend`, {});
    invalidateQueries();
    return mapDocOut(updated);
  },
  async renew(id, payload) {
    const created = await post(`/legal/documents/${id}/renew`, payload);
    invalidateQueries();
    return mapDocOut(created);
  },
  async assign(id, userId) {
    const updated = await post(`/legal/documents/${id}/assign`, { userId });
    invalidateQueries();
    return mapDocOut(updated);
  },
  async logExport(id, { hideWatermark = false } = {}) {
    const res = await post(`/legal/documents/${id}/export-log`, { hideWatermark });
    invalidateQueries();
    return res;
  },
  async versionsOf(documentId) {
    if (!documentId) return [];
    try {
      const rows = await get(`/legal/documents/${documentId}/versions`);
      return Array.isArray(rows) ? rows : [];
    } catch (err) {
      if (err?.code === 'NOT_FOUND' || err?.status === 404) return [];
      throw err;
    }
  },
};

const renewalBase = createRepository({
  endpoint: '/legal/renewals',
  collection: 'renewals',
});

export const renewalRepository = {
  ...renewalBase,
  async updateStatus(id, status) {
    const updated = await patchReq(`/legal/renewals/${id}/status`, { status });
    invalidateQueries();
    return updated;
  },
  async snooze(id, until) {
    const updated = await post(`/legal/renewals/${id}/snooze`, { until });
    invalidateQueries();
    return updated;
  },
  async addNote(id, text) {
    if (!text?.trim()) fail('Write a note first.');
    const updated = await post(`/legal/renewals/${id}/notes`, { text: text.trim() });
    invalidateQueries();
    return updated;
  },
  async changeDueDate(id, dueDate) {
    const updated = await patchReq(`/legal/renewals/${id}/due-date`, { dueDate });
    invalidateQueries();
    return updated;
  },
};

export const feeRepository = {
  async list(predicate, params) {
    const rows = await listPages('/legal/agreement-fees', params);
    return predicate ? rows.filter(predicate) : rows;
  },
  async forDocument(documentId) {
    if (!documentId) return null;
    try {
      return await get(`/legal/agreement-fees/by-document/${documentId}`);
    } catch (err) {
      if (err?.code === 'NOT_FOUND' || err?.status === 404) return null;
      throw err;
    }
  },
  async save(documentId, { amount, paymentMode }) {
    const saved = await put(`/legal/agreement-fees/by-document/${documentId}`, {
      amount: Number(amount),
      paymentMode,
    });
    invalidateQueries();
    return saved;
  },
  async markCollected(id, referenceNote = '') {
    const updated = await post(`/legal/agreement-fees/${id}/collect`, { referenceNote });
    invalidateQueries();
    return updated;
  },
};

export const legalReportRepository = {
  get: (params) => get('/legal/reports', params),
};
