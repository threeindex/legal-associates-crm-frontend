import { useCallback, useEffect, useRef, useState } from 'react';

const STORAGE_KEY = 'lacrm.sidebar.collapsed';

function readStored() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

/** How long the sidebar width animation and the label fade take, with a little spare. */
const ANIMATION_MS = 450;

/**
 * Desktop sidebar collapse state, remembered across reloads. Mobile uses its own sheet and ignores this.
 * animating is true briefly after a toggle so the layout can fade labels in while the width settles.
 */
export function useSidebarCollapsed() {
  const [collapsed, setCollapsed] = useState(readStored);
  const [animating, setAnimating] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, collapsed ? '1' : '0');
    } catch {
      // Storage can be blocked (private mode). The toggle still works for the session.
    }
  }, [collapsed]);

  const toggle = useCallback(() => {
    setAnimating(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAnimating(false), ANIMATION_MS);
    setCollapsed((value) => !value);
  }, []);

  return { collapsed, toggle, animating };
}
