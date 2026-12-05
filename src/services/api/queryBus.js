let version = 0;
const listeners = new Set();

export const queryBus = {
  getVersion: () => version,
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  invalidateQueries() {
    version += 1;
    listeners.forEach((fn) => fn());
  },
};

export function invalidateQueries() {
  queryBus.invalidateQueries();
}
