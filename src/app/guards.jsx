import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/app/providers/authContext';
import { AccessDenied } from '@/components/common/States';

/** Sends signed-out visitors to the sign-in screen and keeps the portals apart. */
export function RequireOrgSession() {
  const auth = useAuth();
  const location = useLocation();
  if (auth.loading) return null;
  if (!auth.isAuthenticated) return <Navigate to='/login' replace state={{ from: location.pathname }} />;
  if (auth.kind === 'platform') return <Navigate to='/platform' replace />;
  return <Outlet />;
}

export function RequirePlatformSession() {
  const auth = useAuth();
  const location = useLocation();
  if (auth.loading) return null;
  if (!auth.isAuthenticated) return <Navigate to='/login' replace state={{ from: location.pathname }} />;
  if (auth.kind !== 'platform') return <Navigate to='/' replace />;
  return <Outlet />;
}

/**
 * Page level guard. Passes when the user holds any of the listed permissions and, when a
 * module is named, has that department enabled.
 */
export function Guard({ perm, module, children }) {
  const auth = useAuth();
  const permitted = !perm || auth.canAny(Array.isArray(perm) ? perm : [perm]);
  const moduleOk = !module || auth.canAccessModule(module);
  if (!permitted || !moduleOk) {
    return (
      <AccessDenied
        message={
          !moduleOk
            ? 'This department is not enabled for your branch or your account. Ask an Organisation Admin to update your access.'
            : undefined
        }
      />
    );
  }
  return children;
}
