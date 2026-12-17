import { describe, expect, it } from "vitest";
import { bodyCost, buildBody, MAX_BODY_PARTS } from "../src/spawning/body";

describe("buildBody", () => {
  it("repeats the pattern as far as energy allows", () => {
    const body = buildBody({ pattern: [WORK, CARRY, MOVE] }, 650)!;
    expect(body).toEqual([WORK, WORK, WORK, CARRY, CARRY, CARRY, MOVE, MOVE, MOVE]);
    expect(bodyCost(body)).toBe(600);
  });

  it("returns null when not even one repeat fits", () => {
    expect(buildBody({ pattern: [WORK, CARRY, MOVE] }, 199)).toBeNull();
  });

  it("respects maxRepeats and prefix", () => {
    const body = buildBody({ prefix: [MOVE], pattern: [WORK], maxRepeats: 5 }, 10_000)!;
    expect(body.filter((p) => p === WORK)).toHaveLength(5);
    expect(body[body.length - 1]).toBe(MOVE);
  });

  it("never exceeds 50 parts", () => {
    const body = buildBody({ pattern: [CARRY, MOVE] }, 100_000)!;
    expect(body.length).toBe(MAX_BODY_PARTS);
  });

  it("honours minRepeats", () => {
    expect(buildBody({ pattern: [WORK, MOVE], minRepeats: 3 }, 300)).toBeNull();
  });
});
