/**
 * The heap: data kept in the JS global scope between ticks.
 *
 * Memory is JSON-parsed every tick and costs CPU to read and write. The heap is free to
 * use but is wiped without warning on a "global reset" (code upload, server restart, or
 * the VM being recycled). So:
 *   - Memory holds what must survive a reset: plans, creep roles, long-lived decisions.
 *   - The heap holds anything that can be rebuilt: game-object lookups, path caches,
 *     cost matrices, room analysis.
 * Everything stored here must be safe to lose at any moment.
 */

interface CacheEntry {
  value: unknown;
  expires: number;
}

const cache = new Map<string, CacheEntry>();

/** Tick of the last global reset. */
export const resetTick = Game.time;

/** Ticks since the last global reset; 0 on the first tick after a reset. */
export function ticksSinceReset(): number {
  return Game.time - resetTick;
}

/**
 * Return a cached value, computing it if missing or older than `ttl` ticks.
 * Use `ttl = Infinity` for values that only change on a global reset (e.g. terrain analysis).
 *
 * Never cache live game objects (creeps, structures) across ticks: they are new objects
 * each tick. Cache ids or positions and look the objects up again.
 */
export function cached<T>(key: string, ttl: number, compute: () => T): T {
  const hit = cache.get(key);
  if (hit && hit.expires > Game.time) return hit.value as T;
  const value = compute();
  cache.set(key, { value, expires: ttl === Infinity ? Infinity : Game.time + ttl });
  return value;
}

/** Drop one cached value, e.g. after building a structure that changes a cost matrix. */
export function invalidate(key: string): void {
  cache.delete(key);
}

/** Drop every cached value whose key starts with `prefix`. */
export function invalidatePrefix(prefix: string): void {
  for (const key of cache.keys()) {
    if (key.startsWith(prefix)) cache.delete(key);
  }
}

/** Remove expired entries. Call occasionally so the heap doesn't grow without bound. */
export function sweepCache(): void {
  for (const [key, entry] of cache) {
    if (entry.expires <= Game.time) cache.delete(key);
  }
}

/** A heap object scoped to a key (e.g. a room name) that persists until reset. */
const scopes = new Map<string, Record<string, unknown>>();
export function heapScope<T extends object>(key: string, init: () => T): T {
  let scope = scopes.get(key);
  if (!scope) {
    scope = init() as Record<string, unknown>;
    scopes.set(key, scope);
  }
  return scope as T;
}
