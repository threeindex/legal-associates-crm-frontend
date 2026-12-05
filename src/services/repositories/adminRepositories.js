import { del, get, list as listPages, patch as patchReq, post, put } from '@/services/api/httpClient';
import { invalidateQueries } from '@/services/api/queryBus';
import { createRepository, fail } from './createRepository';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* Platform: organisations */

function validateOrganisation(payload) {
  const fields = {};
  if (!payload.name?.trim()) fields.name = 'Organisation name is required.';
  if (!/^[A-Z]{2,8}$/.test(payload.code || '')) fields.code = 'Use 2 to 8 capital letters.';
  if (!payload.orgAdminName?.trim()) fields.orgAdminName = 'OrgAdmin name is required.';
  if (!EMAIL.test(payload.orgAdminEmail || '')) fields.orgAdminEmail = 'Enter a valid email address.';
  if (!/^\d{10}$/.test(payload.orgAdminMobile || '')) fields.orgAdminMobile = 'Enter a 10 digit mobile number.';
  if (Object.keys(fields).length) fail('Please correct the highlighted fields.', { fields });
}

const orgBase = createRepository({
  endpoint: '/platform/organisations',
  collection: 'organisations',
  validate: validateOrganisation,
});

export const organisationRepository = {
  ...orgBase,
  async create(payload) {
    validateOrganisation(payload);
    const res = await post('/platform/organisations', {
      name: payload.name?.trim(),
      code: payload.code?.trim().toUpperCase(),
      orgAdminName: payload.orgAdminName?.trim(),
      orgAdminEmail: payload.orgAdminEmail?.trim(),
      orgAdminMobile: payload.orgAdminMobile?.trim() || '',
      city: payload.city?.trim() || '',
      state: payload.state?.trim() || '',
      notes: payload.notes?.trim() || '',
    });
    invalidateQueries();
    return res?.organisation || res;
  },
  async update(id, patch) {
    let orgAdminEmail = patch.orgAdminEmail;
    if (!orgAdminEmail) {
      const current = await orgBase.getById(id);
      orgAdminEmail = current?.orgAdminEmail;
    }
    const body = {
      name: patch.name,
      orgAdminName: patch.orgAdminName,
      orgAdminEmail,
      orgAdminMobile: patch.orgAdminMobile ?? '',
      city: patch.city ?? '',
      state: patch.state ?? '',
      notes: patch.notes ?? '',
    };
    const updated = await patchReq(`/platform/organisations/${id}`, body);
    invalidateQueries();
    return updated;
  },
  async retryProvisioning(id) {
    const res = await post(`/platform/organisations/${id}/retry-provisioning`, {});
    invalidateQueries();
    return res?.organisation || res;
  },
  async setStatus(id, status) {
    const updated = await patchReq(`/platform/organisations/${id}/status`, { status });
    invalidateQueries();
    return updated;
  },
  async initiatePasswordReset(id) {
    const res = await post(`/platform/organisations/${id}/reset-admin-password`, {});
    invalidateQueries();
    return res;
  },
};

export const platformDashboardRepository = {
  async get() {
    return get('/platform/dashboard');
  },
};

const toBackendPlatformRole = (role) => (role === 'Support Analyst' ? 'Support' : role);
const toUiPlatformRole = (role) => (role === 'Support' ? 'Support Analyst' : role);

export const platformUserRepository = createRepository({
  endpoint: '/platform/users',
  collection: 'platformUsers',
  mapOut: (u) => ({ ...u, role: toUiPlatformRole(u.role) }),
  mapCreate: (payload) => ({
    name: payload.name?.trim(),
    email: payload.email?.trim(),
    mobile: payload.mobile || '',
    role: toBackendPlatformRole(payload.role),
  }),
  mapUpdate: (payload) => ({
    ...(payload.name !== undefined ? { name: payload.name?.trim() } : {}),
    ...(payload.email !== undefined ? { email: payload.email?.trim() } : {}),
    ...(payload.mobile !== undefined ? { mobile: payload.mobile || '' } : {}),
    ...(payload.role !== undefined ? { role: toBackendPlatformRole(payload.role) } : {}),
  }),
});

export const platformAuditRepository = {
  async list(predicate) {
    const rows = await listPages('/platform/audit');
    return predicate ? rows.filter(predicate) : rows;
  },
};

const PLATFORM_SETTINGS_KEYS = [
  'platformName',
  'supportEmail',
  'defaultTimeZone',
  'defaultLocale',
  'defaultCurrency',
  'sessionTimeoutMinutes',
  'requireStrongPasswords',
  'allowOrgSelfRegistration',
  'maintenanceMessage',
];

export const platformSettingsRepository = {
  async get() {
    return get('/platform/settings');
  },
  async update(patch) {
    const body = {};
    PLATFORM_SETTINGS_KEYS.forEach((k) => {
      if (patch[k] !== undefined) body[k] = patch[k];
    });
    const updated = await put('/platform/settings', body);
    invalidateQueries();
    return updated;
  },
};

/* Organisation: permission registry, users, roles, branches, departments */

export const permissionRegistryRepository = {
  collection: 'permissionRegistry',
  async list(predicate) {
    const rows = await get('/permission-registry');
    const arr = Array.isArray(rows) ? rows : [];
    return predicate ? arr.filter(predicate) : arr;
  },
};

const userBase = createRepository({
  endpoint: '/users',
  collection: 'users',
  archiveAction: 'deactivate',
  restoreAction: 'reactivate',
  mapCreate: (payload) => ({
    ...(payload.employeeId ? { employeeId: payload.employeeId.trim() } : {}),
    name: payload.name?.trim(),
    email: payload.email?.trim(),
    phone: payload.phone || '',
    designation: payload.designation || '',
    branchIds: payload.branchIds || [],
    departmentIds: payload.departmentIds || [],
    roleIds: payload.roleIds || [],
    provisioning: payload.provisioning || 'invitation',
  }),
  mapUpdate: (payload) => ({
    ...(payload.name !== undefined ? { name: payload.name?.trim() } : {}),
    ...(payload.email !== undefined ? { email: payload.email?.trim() } : {}),
    ...(payload.phone !== undefined ? { phone: payload.phone || '' } : {}),
    ...(payload.designation !== undefined ? { designation: payload.designation || '' } : {}),
    ...(payload.branchIds !== undefined ? { branchIds: payload.branchIds } : {}),
    ...(payload.departmentIds !== undefined ? { departmentIds: payload.departmentIds } : {}),
    ...(payload.roleIds !== undefined ? { roleIds: payload.roleIds } : {}),
  }),
});

export const userRepository = {
  ...userBase,
  async deactivate(id) {
    const res = await post(`/users/${id}/deactivate`, {});
    invalidateQueries();
    return res;
  },
  async reactivate(id) {
    const res = await post(`/users/${id}/reactivate`, {});
    invalidateQueries();
    return res;
  },
  async resetPassword(id) {
    const res = await post(`/users/${id}/reset-password`, {});
    invalidateQueries();
    return res;
  },
};

const roleBase = createRepository({
  endpoint: '/roles',
  collection: 'roles',
});

export const roleRepository = {
  ...roleBase,
  async list(predicate) {
    const rows = await get('/roles');
    const arr = Array.isArray(rows) ? rows : [];
    return predicate ? arr.filter(predicate) : arr;
  },
  async create(payload) {
    const created = await post('/roles', {
      name: payload.name?.trim(),
      description: payload.description || '',
      scope: payload.scope || 'Assigned',
      permissions: payload.permissions || [],
    });
    invalidateQueries();
    return created;
  },
  async duplicate(id, name) {
    const created = await post(`/roles/${id}/duplicate`, { name });
    invalidateQueries();
    return created;
  },
  async savePermissions(id, { permissions, scope }) {
    const updated = await put(`/roles/${id}/permissions`, { permissions, scope });
    invalidateQueries();
    return updated;
  },
  async remove(id) {
    const res = await post(`/roles/${id}/archive`, {});
    invalidateQueries();
    return res;
  },
};

const mapBranchOut = (b) => {
  if (!b) return b;
  const departmentIds = b.departmentIds || b.enabledDepartments || [];
  return { ...b, departmentIds, enabledDepartments: departmentIds };
};

const mapBranchWrite = (payload) => {
  const out = {
    ...(payload.name !== undefined ? { name: payload.name?.trim() } : {}),
    ...(payload.code !== undefined ? { code: payload.code?.trim().toUpperCase() } : {}),
    ...(payload.address !== undefined ? { address: payload.address || '' } : {}),
    ...(payload.city !== undefined ? { city: payload.city || '' } : {}),
    ...(payload.state !== undefined ? { state: payload.state || '' } : {}),
    ...(payload.pincode !== undefined ? { pincode: payload.pincode || '' } : {}),
    ...(payload.phone !== undefined ? { phone: payload.phone || '' } : {}),
    ...(payload.email !== undefined ? { email: payload.email || '' } : {}),
    ...(payload.managerId !== undefined ? { managerId: payload.managerId || null } : {}),
  };
  const depts = payload.departmentIds ?? payload.enabledDepartments;
  if (depts !== undefined) out.departmentIds = depts;
  return out;
};

export const branchRepository = createRepository({
  endpoint: '/branches',
  collection: 'branches',
  mapOut: mapBranchOut,
  mapCreate: mapBranchWrite,
  mapUpdate: mapBranchWrite,
});

export const departmentRepository = createRepository({
  endpoint: '/departments',
  collection: 'departments',
  mapCreate: (payload) => ({
    name: payload.name?.trim(),
    code: payload.code?.trim().toUpperCase(),
    description: payload.description || '',
  }),
  mapUpdate: (payload) => ({
    ...(payload.name !== undefined ? { name: payload.name?.trim() } : {}),
    ...(payload.code !== undefined ? { code: payload.code?.trim().toUpperCase() } : {}),
    ...(payload.description !== undefined ? { description: payload.description || '' } : {}),
  }),
});

/* Organisation settings */

export const settingsRepository = {
  async get() {
    return get('/settings');
  },
  async updateSection(section, patch) {
    const updated = await patchReq(`/settings/${section}`, patch);
    invalidateQueries();
    return updated;
  },
  async replaceSection(section, value) {
    const updated = await put(`/settings/${section}`, value);
    invalidateQueries();
    return updated;
  },
  async workspaceStats() {
    return get('/settings/workspace-stats');
  },
  async exportSnapshot() {
    const data = await get('/settings/export');
    return typeof data === 'string' ? data : JSON.stringify(data, null, 2);
  },
  async resetDemoData() {
    const res = await post('/settings/reset-demo', {});
    invalidateQueries();
    return res;
  },
};

/* Notifications, attachments, activity, lookups, dashboard, search, reminders, reports */

export const lookupRepository = {
  async get() {
    const data = await get('/lookups');
    if (data?.branches) {
      data.branches = data.branches.map(mapBranchOut);
    }
    return data;
  },
};

export const notificationRepository = {
  async list(params) {
    const rows = await listPages('/notifications', params);
    return rows.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  },
  async listForUser(_userId) {
    return this.list();
  },
  /**
   * What the bell needs: the newest few notifications and the exact unread count.
   * Two small requests instead of loading every notification.
   */
  async summary(limit = 8) {
    const [latest, unread] = await Promise.all([
      get('/notifications', { page: 1, limit, sortBy: 'createdAt', sortOrder: 'desc' }, { rawEnvelope: true }),
      get('/notifications', { page: 1, limit: 1, unread: 'true' }, { rawEnvelope: true }),
    ]);
    return { latest: latest?.data || [], unreadCount: unread?.meta?.total ?? 0 };
  },
  async markRead(id, read = true) {
    const res = await patchReq(`/notifications/${id}/read`, { read });
    invalidateQueries();
    return res;
  },
  async markAllRead(_userId) {
    const res = await patchReq('/notifications/read-all', {});
    invalidateQueries();
    return res;
  },
};

export const attachmentRepository = {
  async list(predicate, params) {
    const rows = await listPages('/attachments', params);
    return predicate ? rows.filter(predicate) : rows;
  },
  async add({ ownerType, ownerId, clientId, name, sizeKb, mimeType, description }) {
    if (!name) fail('Choose a file to attach.');
    const created = await post('/attachments', {
      ownerType,
      ownerId,
      clientId,
      name,
      sizeKb: sizeKb || 1,
      ...(mimeType ? { mimeType } : {}),
      description: description || '',
    });
    invalidateQueries();
    return created;
  },
  async remove(id) {
    const res = await del(`/attachments/${id}`);
    invalidateQueries();
    return res;
  },
};

export const auditRepository = {
  async list(predicate, params) {
    const rows = await listPages('/audit-logs', params);
    const sorted = [...rows].sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
    return predicate ? sorted.filter(predicate) : sorted;
  },
};

export const sharedRepository = {
  dashboard: () => get('/dashboard'),
  search: (q) => get('/search', { q }),
  remindersSummary: () => get('/reminders/summary'),
  syncReminders: async () => {
    const res = await post('/reminders/sync', {});
    invalidateQueries();
    return res;
  },
  reports: (params) => get('/reports', params),
};
