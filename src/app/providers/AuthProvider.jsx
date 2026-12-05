import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from './authContext';
import { authApi } from '@/services/api/authApi';
import { setUnauthorizedHandler } from '@/services/api/httpClient';
import { invalidateQueries } from '@/services/api/queryBus';
import { clearChallenge, clearSession, getSession, setSession } from '@/services/api/session';
import { lookupRepository } from '@/services/repositories';
import {
  MODULE_DEPARTMENT,
  applyScope,
  clientScopeFor,
  hasAnyPermission,
  hasPermission,
} from '@/utils/permissions';

const EMPTY_AUTH = {
  loading: false,
  isAuthenticated: false,
  kind: null,
  user: null,
  roles: [],
  organisation: null,
  branches: [],
  permissions: [],
  scope: 'Own',
  isOrgAdmin: false,
  blocked: null,
  announcement: null,
};

export default function AuthProvider({ children }) {
  const navigate = useNavigate();
  const hasStoredTokens = Boolean(getSession()?.accessToken || getSession()?.refreshToken);
  const [state, setState] = useState(() => ({ ...EMPTY_AUTH, loading: hasStoredTokens }));
  const hydratingRef = useRef(null);

  const hydrate = useCallback(async () => {
    if (hydratingRef.current) return hydratingRef.current;

    const task = (async () => {
      const session = getSession();
      if (!session?.accessToken && !session?.refreshToken) {
        setState(EMPTY_AUTH);
        return null;
      }
      try {
        const me = await authApi.me();
        if (me?.type === 'platform') {
          setState({
            loading: false,
            isAuthenticated: true,
            kind: 'platform',
            user: me,
            roles: [],
            organisation: null,
            branches: [],
            permissions: [],
            scope: 'Organisation',
            isOrgAdmin: false,
            blocked: null,
            announcement: me.announcement || null,
          });
          return me;
        }

        const lookups = await lookupRepository.get().catch(() => null);
        const allRoles = lookups?.roles || [];
        const roleIds = me?.roleIds || [];
        const roles = roleIds.map((id) => allRoles.find((r) => r.id === id) || { id, name: id });

        setState({
          loading: false,
          isAuthenticated: true,
          kind: 'org',
          user: me,
          roles,
          organisation: {
            code: me.orgCode,
            name: me.orgName || me.orgCode,
            // Optional white-label mark when the tenant supplies one.
            logoUrl: me.logoUrl || me.orgLogoUrl || null,
            status: 'Active',
          },
          branches: lookups?.branches || [],
          permissions: me.permissions || [],
          scope: me.scope || 'Own',
          isOrgAdmin: Boolean(me.isOrgAdmin),
          blocked: null,
          announcement: me.announcement || null,
        });
        return me;
      } catch (err) {
        if (err?.status === 401 || err?.code === 'UNAUTHORIZED' || err?.status === 403) {
          clearSession();
        }
        setState(EMPTY_AUTH);
        return null;
      }
    })();

    hydratingRef.current = task;
    try {
      return await task;
    } finally {
      hydratingRef.current = null;
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setState(EMPTY_AUTH);
      navigate('/login', { replace: true });
    });
    return () => setUnauthorizedHandler(null);
  }, [navigate]);

  useEffect(() => {
    if (hasStoredTokens) {
      hydrate();
    }
  }, [hasStoredTokens, hydrate]);

  const completeSession = useCallback(
    async ({ portal = 'org', orgCode, accessToken, refreshToken, user }) => {
      const resolvedPortal = user?.type || portal || 'org';
      const resolvedOrgCode = user?.orgCode || orgCode;
      setSession({
        portal: resolvedPortal,
        ...(resolvedPortal === 'org' && resolvedOrgCode ? { orgCode: resolvedOrgCode.trim().toUpperCase() } : {}),
        accessToken,
        refreshToken,
      });
      clearChallenge();
      const me = await hydrate();
      invalidateQueries();
      return me || user;
    },
    [hydrate]
  );

  const signIn = useCallback(
    async ({ portal = 'org', orgCode, email, password }) => {
      const res = await authApi.login({ portal, orgCode, email, password });
      if (res?.requiresPasswordChange) {
        return {
          requiresPasswordChange: true,
          challengeToken: res.challengeToken,
          portal,
          orgCode: orgCode?.trim().toUpperCase() || '',
          email,
        };
      }
      const user = await completeSession({
        portal,
        orgCode,
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
        user: res.user,
      });
      return { requiresPasswordChange: false, user };
    },
    [completeSession]
  );

  const signOut = useCallback(async () => {
    try {
      if (getSession()?.accessToken) {
        await authApi.logout();
      }
    } catch {
      // Best-effort server revocation
    } finally {
      clearSession();
      clearChallenge();
      setState(EMPTY_AUTH);
      invalidateQueries();
    }
  }, []);

  const refreshUser = useCallback(() => hydrate(), [hydrate]);

  const value = useMemo(() => {
    const can = (key) => state.kind === 'org' && !state.blocked && hasPermission(state.permissions, key);
    const canAny = (keys) => state.kind === 'org' && !state.blocked && hasAnyPermission(state.permissions, keys);
    const canAccessModule = (module) => {
      const dept = MODULE_DEPARTMENT[module];
      if (!dept) return true;
      if (state.scope === 'Organisation' || state.isOrgAdmin) return true;
      const user = state.user;
      if (!user) return false;
      if (!(user.departmentIds || []).includes(dept)) return false;
      const hasBranchDeptData = state.branches.some(
        (b) => (b.enabledDepartments && b.enabledDepartments.length) || (b.departmentIds && b.departmentIds.length)
      );
      if (!hasBranchDeptData) return true;
      return state.branches.some(
        (b) => (user.branchIds || []).includes(b.id) && (b.enabledDepartments || b.departmentIds || []).includes(dept)
      );
    };

    return {
      loading: state.loading,
      isAuthenticated: state.isAuthenticated,
      kind: state.kind,
      user: state.user,
      roles: state.roles,
      organisation: state.organisation,
      branches: state.branches,
      permissions: state.permissions,
      scope: state.scope,
      blocked: state.blocked,
      isOrgAdmin: state.isOrgAdmin,
      announcement: state.announcement,
      can,
      canAny,
      canAccessModule,
      scopeRows: (rows, spec) => applyScope(state.user, state.scope, rows, spec),
      scopeClients: (rows) => applyScope(state.user, clientScopeFor(state.scope), rows, { assigneeKey: 'assignedTo' }),
      signIn,
      signOut,
      refreshUser,
      completeSession,
    };
  }, [state, signIn, signOut, refreshUser, completeSession]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
