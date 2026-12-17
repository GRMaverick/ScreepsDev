import { logger } from "./log";

const log = logger("cpu");

/**
 * CPU scheduling.
 *
 * Each account gets a CPU limit per tick plus a "bucket" (up to 10,000) that fills with
 * unused CPU and drains when a tick goes over the limit. If the bucket empties, ticks get
 * cut short mid-way and the code stops running properly. So:
 *
 *   - Critical work (spawning, creeps, traffic) runs every tick no matter what.
 *   - Periodic work (planning, construction, cleanup) runs on an interval via `runEvery`,
 *     spread across ticks so it doesn't all land on the same one.
 *   - When the bucket is low, intervals stretch and optional work is skipped.
 *
 * Everything run through the scheduler is timed. Type `cpu()` in the console for a report.
 */

export type CpuMode = "normal" | "saving" | "emergency";

/** Bucket thresholds for each mode. */
const SAVING_BELOW = 3000;
const EMERGENCY_BELOW = 500;

export function cpuMode(): CpuMode {
  const bucket = Game.cpu.bucket;
  if (bucket < EMERGENCY_BELOW) return "emergency";
  if (bucket < SAVING_BELOW) return "saving";
  return "normal";
}

/** Is there CPU to spare this tick for optional work? */
export function hasSpareCpu(): boolean {
  if (cpuMode() === "emergency") return false;
  // Leave headroom so critical work later in the tick isn't cut off.
  return Game.cpu.getUsed() < Game.cpu.limit * (cpuMode() === "saving" ? 0.6 : 0.9);
}

interface Stat {
  avg: number;
  max: number;
  runs: number;
}
const stats = new Map<string, Stat>();

/** Run `fn` and record its CPU under `name`. */
export function measure<T>(name: string, fn: () => T): T {
  const start = Game.cpu.getUsed();
  try {
    return fn();
  } finally {
    const used = Game.cpu.getUsed() - start;
    const s = stats.get(name) ?? { avg: used, max: 0, runs: 0 };
    s.avg = s.avg * 0.95 + used * 0.05;
    s.max = Math.max(s.max, used);
    s.runs++;
    stats.set(name, s);
  }
}

/** Small stable hash so tasks with the same interval run on different ticks. */
function offset(name: string, interval: number): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) | 0;
  return Math.abs(h) % interval;
}

/**
 * Run `fn` every `interval` ticks (stretched x2 in saving mode, skipped in emergency).
 * Returns true if it ran.
 */
export function runEvery(name: string, interval: number, fn: () => void): boolean {
  const mode = cpuMode();
  if (mode === "emergency") return false;
  const every = mode === "saving" ? interval * 2 : interval;
  if ((Game.time + offset(name, every)) % every !== 0) return false;
  if (!hasSpareCpu()) return false;
  measure(name, fn);
  return true;
}

/** End-of-tick bookkeeping: mode changes and optional pixel generation. */
export function endTick(): void {
  const mode = cpuMode();
  if (mode !== lastMode) {
    log.warn(`CPU mode ${lastMode} -> ${mode} (bucket ${Game.cpu.bucket})`);
    lastMode = mode;
  }
  // A full bucket can be traded for a pixel. Off by default: it empties the bucket.
  if (Memory.generatePixels && Game.cpu.bucket >= 10000 && typeof Game.cpu.generatePixel === "function") {
    Game.cpu.generatePixel();
  }
}
let lastMode: CpuMode = "normal";

/** Console report: `cpu()`. */
global.cpu = (): string => {
  const rows = [...stats.entries()]
    .sort((a, b) => b[1].avg - a[1].avg)
    .map(([name, s]) => `${name.padEnd(28)} avg ${s.avg.toFixed(2).padStart(6)}  max ${s.max.toFixed(2).padStart(6)}  runs ${s.runs}`);
  return [`bucket ${Game.cpu.bucket}  mode ${cpuMode()}  limit ${Game.cpu.limit}`, ...rows].join("\n");
};
