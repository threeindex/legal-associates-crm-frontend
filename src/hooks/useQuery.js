import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { queryBus } from '@/services/api/queryBus';
import { clearRequestCache } from '@/services/api/requestCache';

export function useStoreVersion() {
  return useSyncExternalStore(queryBus.subscribe, queryBus.getVersion);
}

/**
 * Async data hook backed by the query invalidation bus. It re-runs whenever a mutation
 * invalidates queries, keeps the previous result visible while refreshing, and exposes
 * loading and error states.
 *
 * Pass `{ enabled: false }` to hold the request until the data is actually needed (for example
 * while a drawer or modal is closed). Nothing is fetched until it becomes true.
 */
export function useQuery(fn, deps = [], { enabled = true } = {}) {
  const version = useStoreVersion();
  const [state, setState] = useState({ data: undefined, loading: enabled, error: null });
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setState((s) => (s.loading ? { ...s, loading: false } : s));
      return undefined;
    }
    let alive = true;
    setState((s) => (s.data === undefined && !s.loading ? { ...s, loading: true } : s));
    Promise.resolve()
      .then(() => fnRef.current())
      .then((data) => {
        if (!alive) return;
        setState({ data, loading: false, error: null });
      })
      .catch((error) => {
        if (!alive) return;
        setState((s) => ({ ...s, loading: false, error }));
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, nonce, enabled, ...deps]);

  // A manual refetch means "get it again from the server", so it skips the short GET cache.
  const refetch = useCallback(() => {
    clearRequestCache();
    setNonce((n) => n + 1);
  }, []);
  return { ...state, refetch };
}
