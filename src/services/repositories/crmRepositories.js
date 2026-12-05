import { get, patch as patchReq, post } from '@/services/api/httpClient';
import { invalidateQueries } from '@/services/api/queryBus';
import { createRepository } from './createRepository';

export const PAN_PATTERN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
export const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

const clientBase = createRepository({
  endpoint: '/clients',
  collection: 'clients',
});

export const clientRepository = {
  ...clientBase,
  async findDuplicates(payload, excludeId = null) {
    return post('/clients/duplicates-check', {
      name: payload.name || '',
      mobile: payload.mobile || '',
      email: payload.email || '',
      pan: payload.pan || '',
      gstin: payload.gstin || '',
      ...(excludeId ? { excludeId } : {}),
    });
  },
  async create(payload, { departmentId } = {}) {
    const created = await post('/clients', {
      ...payload,
      ...(departmentId ? { departmentId } : {}),
    });
    invalidateQueries();
    return created;
  },
  async update(id, patch) {
    const updated = await patchReq(`/clients/${id}`, patch);
    invalidateQueries();
    return updated;
  },
  async linkDepartment(clientId, departmentId) {
    const updated = await post(`/clients/${clientId}/link-department`, { departmentId });
    invalidateQueries();
    return updated;
  },
  async assign(clientId, userId) {
    const updated = await post(`/clients/${clientId}/assign`, { userId });
    invalidateQueries();
    return updated;
  },
  async archive(id, reason) {
    const updated = await post(`/clients/${id}/archive`, reason !== undefined ? { reason } : {});
    invalidateQueries();
    return updated;
  },
  async restore(id) {
    const updated = await post(`/clients/${id}/restore`, {});
    invalidateQueries();
    return updated;
  },
  async getById(id) {
    if (!id) return null;
    try {
      return await get(`/clients/${id}`);
    } catch (err) {
      if (err?.code === 'NOT_FOUND' || err?.status === 404) return null;
      throw err;
    }
  },
};

const referralBase = createRepository({
  endpoint: '/referrals',
  collection: 'referrals',
});

export const referralRepository = {
  ...referralBase,
  async findDuplicates(payload, excludeId = null) {
    return post('/referrals/duplicates-check', {
      name: payload.name || '',
      mobile: payload.mobile || '',
      ...(excludeId ? { excludeId } : {}),
    });
  },
};
