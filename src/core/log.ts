/** Small levelled logger. Change `Log.level` from the console: `Memory.logLevel = 0`. */
export enum LogLevel {
  Debug = 0,
  Info = 1,
  Warn = 2,
  Error = 3,
}

const LABELS = ["DEBUG", "INFO", "WARN", "ERROR"];
const COLOURS = ["#888888", "#ffffff", "#ffcc00", "#ff5555"];

function currentLevel(): LogLevel {
  const fromMemory = (Memory as { logLevel?: LogLevel }).logLevel;
  return fromMemory ?? LogLevel.Info;
}

function write(level: LogLevel, tag: string, message: string): void {
  if (level < currentLevel()) return;
  const text = `[${Game.time}] ${LABELS[level]} [${tag}] ${message}`;
  console.log(`<span style="color:${COLOURS[level]}">${text}</span>`);
}

/** Create a logger bound to a tag, e.g. `const log = logger("spawn")`. */
export function logger(tag: string) {
  return {
    debug: (msg: string) => write(LogLevel.Debug, tag, msg),
    info: (msg: string) => write(LogLevel.Info, tag, msg),
    warn: (msg: string) => write(LogLevel.Warn, tag, msg),
    error: (msg: string) => write(LogLevel.Error, tag, msg),
  };
}
