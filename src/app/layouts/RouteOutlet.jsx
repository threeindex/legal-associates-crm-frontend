import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { PageSkeleton } from '@/components/common/States';

/** Lazy pages suspend here, inside the layout, so the sidebar and topbar stay on screen. */
export default function RouteOutlet() {
  const { pathname } = useLocation();
  return (
    <Suspense key={pathname.split('/').slice(0, 3).join('/')} fallback={<PageSkeleton />}>
      <Outlet />
    </Suspense>
  );
}
