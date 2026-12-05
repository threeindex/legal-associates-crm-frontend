/**
 * UI level permission helpers. Used to drive navigation, routes, actions,
 * and client-side scope filtering from server-provided permissions and scope.
 */

export const SCOPES = ['Own', 'Assigned', 'Department', 'Branch', 'Organisation'];
export const SCOPE_RANK = { Own: 1, Assigned: 2, Department: 3, Branch: 4, Organisation: 5 };

export function matchesPattern(pattern, key) {
  if (pattern === '*') return true;
  if (pattern.endsWith('.*')) return key.startsWith(pattern.slice(0, -1));
  return pattern === key;
}

export function hasPermission(patterns = [], key) {
  return patterns.some((p) => matchesPattern(p, key));
}

export function hasAnyPermission(patterns = [], keys = []) {
  return keys.some((k) => hasPermission(patterns, k));
}

export function allPermissionKeys(registry = []) {
  return registry.flatMap((r) => r.actions.map((a) => `${r.resource}.${a}`));
}

/** Expand wildcard patterns into explicit keys (used by the permission matrix editor). */
export function expandPermissions(patterns = [], registry = []) {
  const keys = allPermissionKeys(registry);
  return keys.filter((k) => hasPermission(patterns, k));
}

export function mergeRolePermissions(roles = []) {
  const set = new Set();
  roles.forEach((r) => (r.permissions || []).forEach((p) => set.add(p)));
  return [...set];
}

export function highestScope(roles = []) {
  return roles.reduce(
    (best, r) => (SCOPE_RANK[r.scope] > SCOPE_RANK[best] ? r.scope : best),
    roles.length ? roles[0].scope : 'Own'
  );
}

/**
 * Filter rows by the user's record visibility scope.
 * spec: { branchKey, assigneeKey, creatorKey }
 */
export function applyScope(user, scope, rows = [], spec = {}) {
  if (!user) return [];
  const { branchKey = 'branchId', assigneeKey = 'assignedTo', creatorKey = 'createdBy' } = spec;
  if (scope === 'Organisation') return rows;
  const inBranch = (r) => !r[branchKey] || (user.branchIds || []).includes(r[branchKey]);
  if (scope === 'Branch' || scope === 'Department') return rows.filter(inBranch);
  if (scope === 'Assigned') {
    return rows.filter((r) => r[assigneeKey] === user.id || r[creatorKey] === user.id);
  }
  return rows.filter((r) => r[creatorKey] === user.id);
}

/** Client Master is a shared directory: visible across the user's branches unless org wide. */
export function clientScopeFor(scope) {
  return scope === 'Organisation' ? 'Organisation' : 'Branch';
}

export const MODULE_DEPARTMENT = {
  legal: 'dept_legal',
  taxation: 'dept_tax',
};
