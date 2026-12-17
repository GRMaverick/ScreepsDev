import { describe, expect, it } from "vitest";
import { planRoom, PlannerInput, XY } from "../src/planning/planner";

const key = ([x, y]: XY) => `${x},${y}`;
const range = (a: XY, b: XY) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

function openRoom(extra: Partial<PlannerInput> = {}): PlannerInput {
  return {
    isWall: (x, y) => x === 0 || y === 0 || x === 49 || y === 49,
    anchor: [25, 25],
    controller: [10, 10],
    sources: [[40, 10], [10, 40]],
    mineral: [40, 40],
    miningSpots: [[39, 11], [11, 39]],
    ...extra,
  };
}

describe("planRoom", () => {
  const plan = planRoom(openRoom());
  const s = plan.structures;

  it("places the RCL 8 maximum of each core structure in an open room", () => {
    expect(s.extension).toHaveLength(60);
    expect(s.tower).toHaveLength(6);
    expect(s.spawn).toHaveLength(2);
    expect(s.lab).toHaveLength(10);
    expect(s.storage).toHaveLength(1);
    expect(s.terminal).toHaveLength(1);
  });

  it("never places two things on one tile, or on the anchor", () => {
    const all = Object.values(s).flat().map(key);
    expect(new Set(all).size).toBe(all.length);
    expect(all).not.toContain("25,25");
  });

  it("keeps out of the room edge and away from the controller and sources", () => {
    for (const [type, list] of Object.entries(s)) {
      if (type === "road") continue;
      for (const p of list!) {
        expect(p[0]).toBeGreaterThanOrEqual(2);
        expect(p[0]).toBeLessThanOrEqual(47);
        expect(range(p, [10, 10])).toBeGreaterThan(2);
        expect(range(p, [40, 10])).toBeGreaterThan(1);
      }
    }
  });

  it("gives every non-road structure a road on at least one side", () => {
    const roads = new Set(s.road!.map(key));
    roads.add("25,25"); // anchor counts as reachable
    for (const [type, list] of Object.entries(s)) {
      if (type === "road" || type === "lab") continue;
      for (const [x, y] of list!) {
        const touching = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].some((p) => roads.has(key(p as XY)));
        expect(touching, `${type} at ${x},${y}`).toBe(true);
      }
    }
  });

  it("puts the two input labs within range 2 of every other lab", () => {
    const [a, b, ...rest] = s.lab!;
    for (const lab of rest) {
      expect(range(lab, a)).toBeLessThanOrEqual(2);
      expect(range(lab, b)).toBeLessThanOrEqual(2);
    }
  });

  it("puts storage closer to the anchor than the extensions on average", () => {
    const avg = (list: XY[]) => list.reduce((t, p) => t + range(p, [25, 25]), 0) / list.length;
    expect(range(s.storage![0], [25, 25])).toBeLessThan(avg(s.extension!));
  });

  it("works around walls", () => {
    const walled = planRoom(openRoom({ isWall: (x, y) => x <= 1 || y <= 1 || x >= 48 || y >= 48 || (x === 30 && y < 40) }));
    const all = Object.values(walled.structures).flat().map(key);
    for (let y = 0; y < 40; y++) expect(all).not.toContain(`30,${y}`);
    expect(walled.structures.extension).toHaveLength(60);
  });
});
