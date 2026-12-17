import { guard } from "./core/guard";
import { logger } from "./core/log";

const log = logger("main");

// Runs once per global reset (code upload, server restart, or VM recycle).
log.info("Global reset");

export const loop = (): void => {
  guard("tick", () => {
    // Systems are added here in later steps.
  });
};
