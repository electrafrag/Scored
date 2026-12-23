// In-memory stand-in so the data layer can run under Node in scripts/datatest.mts.
const m = new Map();
export default {
  getItem: async (k) => m.get(k) ?? null,
  setItem: async (k, v) => void m.set(k, v),
  getAllKeys: async () => [...m.keys()],
  multiRemove: async (keys) => keys.forEach((k) => m.delete(k)),
};
