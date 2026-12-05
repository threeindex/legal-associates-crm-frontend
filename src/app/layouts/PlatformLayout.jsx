import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import BottomNav from '@/components/navigation/BottomNav';
import SidebarNav, { BrandMark, SidebarCollapseButton } from '@/components/navigation/Sidebar';
import Topbar from '@/components/navigation/Topbar';
import { PLATFORM_NAV } from '@/components/navigation/navConfig';
import { useSidebarCollapsed } from '@/hooks/useSidebarCollapsed';
import { cn } from '@/utils/cn';
import { LayoutSurfaceProvider, useLayoutSurface } from './LayoutSurfaceContext';
import RouteOutlet from './RouteOutlet';

/** onToggle is passed only to the desktop sidebar, which is the only place the collapse control appears. */
function SidebarBody({ onNavigate, collapsed = false, onToggle }) {
  return (
    <div className='flex h-full flex-col bg-navy'>
      <div className={cn('flex h-[var(--topbar-h)] shrink-0 items-center border-b border-white/10', collapsed ? 'justify-center' : 'px-5')}>
        <BrandMark dark product subtitle='SuperAdmin portal' collapsed={collapsed} />
      </div>
      <div className={cn('min-h-0 flex-1 overflow-y-auto overflow-x-hidden py-5', collapsed ? 'px-2' : 'px-3')}>
        <SidebarNav nav={PLATFORM_NAV} dark enforcePermissions={false} collapsed={collapsed} onExpand={onToggle} onNavigate={onNavigate} />
      </div>
      <div className='shrink-0 border-t border-white/10 safe-bottom'>
        {collapsed ? null : (
          <div className='sidebar-fade w-65 px-5 pb-1 pt-3.5'>
            <p className='text-xs font-semibold text-white'>Platform administration</p>
            <p className='text-xs text-slate-400'>No access to organisation business records</p>
          </div>
        )}
        {onToggle ? (
          <div className={cn('py-3', collapsed ? 'px-2' : 'px-3')}>
            <SidebarCollapseButton dark collapsed={collapsed} onToggle={onToggle} />
          </div>
        ) : null}
      </div>
    </div>
  );
}

function PlatformMainSurface() {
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

export default function PlatformLayout() {
  const { collapsed, toggle, animating } = useSidebarCollapsed();

  return (
    <div className='flex h-dvh max-h-dvh overflow-hidden bg-canvas'>
      <aside
        data-sidebar-animating={animating || undefined}
        className={cn('fixed inset-y-0 left-0 z-40 hidden overflow-hidden transition-[width] duration-200 motion-reduce:transition-none lg:block', collapsed ? 'w-18' : 'w-66')}
      >
        <SidebarBody collapsed={collapsed} onToggle={toggle} />
      </aside>
      <div className={cn('flex h-dvh max-h-dvh min-h-0 min-w-0 flex-1 flex-col overflow-hidden transition-[padding] duration-200 motion-reduce:transition-none lg:pl-66', collapsed && 'lg:pl-18')}>
        <Topbar platform />
        <LayoutSurfaceProvider>
          <PlatformMainSurface />
        </LayoutSurfaceProvider>
        <BottomNav platform />
      </div>
    </div>
  );
}
