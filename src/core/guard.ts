import { logger } from "./log";

const log = logger("guard");

/**
 * Runs `fn`, logging any exception instead of letting it end the tick.
 * Wrap each independent system (each room, each creep) so one bug can't stop the rest.
 */
export function guard<T>(label: string, fn: () => T): T | undefined {
  try {
    return fn();
  } catch (e) {
    const err = e as Error;
    log.error(`${label}: ${err && err.stack ? err.stack : String(e)}`);
    return undefined;
  }
}
