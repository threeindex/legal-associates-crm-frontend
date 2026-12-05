import { get, list as listPages, patch as patchReq, post } from '@/services/api/httpClient';
import { invalidateQueries } from '@/services/api/queryBus';
import { createRepository, fail } from './createRepository';

export const filingTypeRepository = createRepository({
  endpoint: '/taxation/filing-types',
  collection: 'filingTypes',
});

const profileBase = createRepository({
  endpoint: '/taxation/profiles',
  collection: 'taxProfiles',
});

export const taxProfileRepository = {
  ...profileBase,
  async forClient(clientId) {
    if (!clientId) return null;
    const rows = await listPages('/taxation/profiles', { clientId });
    return rows.find((p) => p.clientId === clientId) || null;
  },
};

export const registrationRepository = createRepository({
  endpoint: '/taxation/registrations',
  collection: 'taxRegistrations',
});

const scheduleBase = createRepository({
  endpoint: '/taxation/schedules',
  collection: 'filingSchedules',
});

export const scheduleRepository = {
  ...scheduleBase,
  async setActive(id, active) {
    const updated = await post(`/taxation/schedules/${id}/set-active`, { active });
    invalidateQueries();
    return updated;
  },
  async generateAll(horizonDays = 40) {
    const res = await post('/taxation/schedules/generate-all', { horizonDays });
    invalidateQueries();
    return typeof res === 'number' ? res : res?.created ?? res?.generated ?? 0;
  },
};

const filingBase = createRepository({
  endpoint: '/taxation/filings',
  collection: 'filingRecords',
});

export const filingRepository = {
  ...filingBase,
  async updateStatus(id, status, { ackNumber, filedOn, note } = {}) {
    const updated = await patchReq(`/taxation/filings/${id}/status`, {
      status,
      ...(ackNumber !== undefined ? { ackNumber } : {}),
      ...(filedOn !== undefined ? { filedOn } : {}),
      ...(note !== undefined ? { note } : {}),
    });
    invalidateQueries();
    return updated;
  },
  async overrideDueDate(id, dueDate, reason) {
    const updated = await post(`/taxation/filings/${id}/due-date-override`, {
      dueDate,
      reason,
    });
    invalidateQueries();
    return updated;
  },
  async assign(id, userId) {
    const updated = await post(`/taxation/filings/${id}/assign`, { userId });
    invalidateQueries();
    return updated;
  },
  async addNote(id, text) {
    if (!text?.trim()) fail('Write a note first.');
    const updated = await post(`/taxation/filings/${id}/notes`, { text: text.trim() });
    invalidateQueries();
    return updated;
  },
};

export const taxReportRepository = {
  get: (params) => get('/taxation/reports', params),
};
