import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const LayoutSurfaceContext = createContext({
  bleed: false,
  acquireBleed: () => () => {},
});

export function LayoutSurfaceProvider({ children }) {
  const [count, setCount] = useState(0);

  const acquireBleed = useCallback(() => {
    setCount((c) => c + 1);
    return () => setCount((c) => Math.max(0, c - 1));
  }, []);

  const value = useMemo(() => ({ bleed: count > 0, acquireBleed }), [count, acquireBleed]);
  return <LayoutSurfaceContext.Provider value={value}>{children}</LayoutSurfaceContext.Provider>;
}

export function useLayoutSurface() {
  return useContext(LayoutSurfaceContext);
}

/**
 * Call in any full-bleed / split-pane view to opt out of .page-main padding
 * and lock the route surface to the remaining viewport height under the topbar.
 */
export function useFullBleedLayout(enabled = true) {
  const { acquireBleed } = useContext(LayoutSurfaceContext);
  useEffect(() => {
    if (!enabled) return undefined;
    return acquireBleed();
  }, [enabled, acquireBleed]);
}
