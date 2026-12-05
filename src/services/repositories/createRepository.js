import { del, get, list as listPages, patch as patchReq, post } from '@/services/api/httpClient';
import { RepositoryError, fail } from '@/services/api/errors';
import { invalidateQueries } from '@/services/api/queryBus';

export { RepositoryError, fail };

export const tick = () => Promise.resolve();

/**
 * API-backed repository factory keeping the contract:
 * list, getById, create, update, archive, restore, validate, collection.
 */
export function createRepository({
  endpoint,
  collection,
  validate,
  mapOut,
  mapCreate,
  mapUpdate,
  archiveAction = 'archive',
  restoreAction = 'restore',
}) {
  const toOut = (row) => (row && mapOut ? mapOut(row) : row);

  return {
    collection,
    validate: (payload, ctx = { mode: 'create' }) => validate?.(payload, ctx),
    async list(predicate, params) {
      const rows = await listPages(endpoint, params);
      const mapped = mapOut ? rows.map(mapOut) : rows;
      return predicate ? mapped.filter(predicate) : mapped;
    },
    async getById(id) {
      if (!id) return null;
      try {
        const row = await get(`${endpoint}/${id}`);
        return toOut(row);
      } catch (err) {
        if (err?.code === 'NOT_FOUND' || err?.status === 404) return null;
        throw err;
      }
    },
    async create(payload) {
      if (validate) validate(payload, { mode: 'create' });
      const body = mapCreate ? mapCreate(payload) : payload;
      const created = await post(endpoint, body);
      invalidateQueries();
      return toOut(created);
    },
    async update(id, patch) {
      const body = mapUpdate ? mapUpdate(patch) : patch;
      const updated = await patchReq(`${endpoint}/${id}`, body);
      invalidateQueries();
      return toOut(updated);
    },
    async archive(id, reason) {
      const body = reason !== undefined ? { reason } : {};
      const updated = await post(`${endpoint}/${id}/${archiveAction}`, body);
      invalidateQueries();
      return toOut(updated);
    },
    async restore(id) {
      const updated = await post(`${endpoint}/${id}/${restoreAction}`, {});
      invalidateQueries();
      return toOut(updated);
    },
    async remove(id) {
      const result = await del(`${endpoint}/${id}`);
      invalidateQueries();
      return result;
    },
  };
}
