import { Building2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import BottomNav from '@/components/navigation/BottomNav';
import SidebarNav, { BrandMark, SidebarCollapseButton } from '@/components/navigation/Sidebar';
import Topbar from '@/components/navigation/Topbar';
import { ORG_NAV } from '@/components/navigation/navConfig';
import { useAuth } from '@/app/providers/authContext';
import { useSidebarCollapsed } from '@/hooks/useSidebarCollapsed';
import { cn } from '@/utils/cn';
import Button from '@/components/common/Button';
import { EmptyState } from '@/components/common/States';
import PageTourProvider from '@/components/help/PageTourProvider';
import { LayoutSurfaceProvider, useLayoutSurface } from './LayoutSurfaceContext';
import RouteOutlet from './RouteOutlet';

function resolveActiveBranch(auth) {
  const branches = auth.branches || [];
  const assigned = (auth.user?.branchIds || [])
    .map((id) => branches.find((b) => b.id === id))
    .filter(Boolean);
  if (assigned.length === 1) return { name: assigned[0].name, detail: 'Active branch' };
  if (assigned.length > 1) {
    return { name: assigned[0].name, detail: `+${assigned.length - 1} more branch${assigned.length > 2 ? 'es' : ''}` };
  }
  if (branches.length === 1) return { name: branches[0].name, detail: 'Active branch' };
  if (auth.scope === 'Organisation' && branches.length) {
    return { name: branches[0].name, detail: 'Primary branch' };
  }
  return { name: 'No branch assigned', detail: 'Assign a branch in Settings' };
}

/** onToggle is passed only to the desktop sidebar, which is the only place the collapse control appears. */
function SidebarBody({ onNavigate, orgName, orgLogoUrl, branchName, branchDetail, collapsed = false, onToggle }) {
  return (
    <div className='flex h-full flex-col'>
      <div className={cn('flex h-[var(--topbar-h)] shrink-0 items-center border-b border-line', collapsed ? 'justify-center' : 'px-5')}>
        <BrandMark
          title={orgName || 'Organisation'}
          subtitle={orgName ? 'Organisation portal' : undefined}
          logoUrl={orgLogoUrl}
          collapsed={collapsed}
        />
      </div>
      <div className={cn('min-h-0 flex-1 overflow-y-auto overflow-x-hidden py-5', collapsed ? 'px-2' : 'px-3')}>
        <SidebarNav nav={ORG_NAV} collapsed={collapsed} onExpand={onToggle} onNavigate={onNavigate} />
      </div>
      <div className='shrink-0 border-t border-line safe-bottom'>
        {collapsed ? null : (
          <div className='sidebar-fade w-65 px-5 pb-1 pt-3.5'>
            <p className='truncate text-xs font-semibold text-ink'>{branchName}</p>
            <p className='truncate text-xs text-ink-muted'>{branchDetail}</p>
          </div>
        )}
        {onToggle ? (
          <div className={cn('py-3', collapsed ? 'px-2' : 'px-3')}>
            <SidebarCollapseButton collapsed={collapsed} onToggle={onToggle} />
          </div>
        ) : null}
      </div>
    </div>
  );
}

function OrgMainSurface() {
  const { bleed } = useLayoutSurface();
  const { pathname } = useLocation();
  const scrollerRef = useRef(null);

  useEffect(() => {
    scrollerRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <main
      ref={scrollerRef}
      className={
        bleed
          ? 'flex min-h-0 flex-1 flex-col overflow-hidden max-lg:pb-[calc(var(--bottom-nav-h)+var(--safe-bottom))]'
          : 'page-main min-h-0 flex-1 overflow-y-auto overscroll-y-contain'
      }
    >
      <div className={bleed ? 'flex h-full min-h-0 w-full flex-col overflow-hidden' : 'page-shell'}>
        <RouteOutlet />
      </div>
    </main>
  );
}

export default function OrgLayout() {
  const auth = useAuth();
  const { collapsed, toggle, animating } = useSidebarCollapsed();
  const navigate = useNavigate();

  if (auth.blocked === 'organisation_inactive') {
    return (
      <div className='flex min-h-dvh items-center justify-center bg-canvas p-6 safe-top safe-bottom'>
        <div className='w-full max-w-lg rounded-card border border-line bg-white p-6 shadow-card'>
          <EmptyState
            icon={Building2}
            title='This organisation is inactive'
            description='The platform administrator has deactivated this organisation. Business access is blocked and no data has been deleted.'
            action={
              <Button
                onClick={async () => {
                  await auth.signOut();
                  navigate('/login', { replace: true });
                }}
              >
                Back to sign in
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  const branch = resolveActiveBranch(auth);

  return (
    <PageTourProvider>
      <div className='flex h-dvh max-h-dvh overflow-hidden bg-canvas'>
        <aside
          data-sidebar-animating={animating || undefined}
          className={cn(
            'fixed inset-y-0 left-0 z-40 hidden overflow-hidden border-r border-line bg-white transition-[width] duration-200 motion-reduce:transition-none lg:block',
            collapsed ? 'w-18' : 'w-66'
          )}
        >
          <SidebarBody
            orgName={auth.organisation?.name}
            orgLogoUrl={auth.organisation?.logoUrl}
            branchName={branch.name}
            branchDetail={branch.detail}
            collapsed={collapsed}
            onToggle={toggle}
          />
        </aside>
        <div className={cn('flex h-dvh max-h-dvh min-h-0 min-w-0 flex-1 flex-col overflow-hidden transition-[padding] duration-200 motion-reduce:transition-none lg:pl-66', collapsed && 'lg:pl-18')}>
          <Topbar />
          <LayoutSurfaceProvider>
            <OrgMainSurface />
          </LayoutSurfaceProvider>
          <BottomNav />
        </div>
      </div>
    </PageTourProvider>
  );
}
