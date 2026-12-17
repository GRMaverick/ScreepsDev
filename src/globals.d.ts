// The Screeps runtime provides a minimal console; declare just what we use.
declare const console: { log(...args: unknown[]): void };

// The sandbox's global object. Survives between ticks until a global reset.
declare const global: Record<string, any>;

interface Memory {
  /** Schema version, see core/memory.ts. */
  version?: number;
  /** Minimum log level, see core/log.ts. */
  logLevel?: number;
  /** Disable parsed-Memory reuse, see core/memory.ts. */
  noHeapMemory?: boolean;
}
