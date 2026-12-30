// Just enough of React to call the photo hook from a script.
export const useCallback = (f) => f;
export const useMemo = (f) => f();
export const useEffect = (f) => void f();
export const useSyncExternalStore = (subscribe, get) => (subscribe(() => {}), get());
export default { useCallback, useEffect, useSyncExternalStore };
