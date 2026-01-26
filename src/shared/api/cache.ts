type CacheEntry<T> = { at: number; value: T };
const mem = new Map<string, CacheEntry<unknown>>();

export function getCache<T>(key: string, maxAgeMs: number): T | null {
  const entry = mem.get(key) as CacheEntry<T> | undefined;
  if (!entry) return null;
  if (Date.now() - entry.at > maxAgeMs) return null;
  return entry.value;
}

export function setCache<T>(key: string, value: T) {
  mem.set(key, { at: Date.now(), value });
}
