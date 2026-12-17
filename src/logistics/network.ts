import type { Colony } from "../colony/colony";
import type { Task } from "../tasks/task";

/**
 * The logistics network matches energy that's available (offers) with places that want it
 * (requests), once per colony per tick.
 *
 * Instead of each role searching the room for "something to fill", every source and sink
 * of energy is listed here with a priority. Haulers and workers then claim the best match
 * for them. Claims are subtracted immediately, and tasks already in creep memory are
 * counted as reservations, so two creeps don't race for the same 50 energy.
 */

/** Lower = more urgent. */
export const RequestPriority = {
  Spawn: 0, // spawns and extensions
  Tower: 1,
  Creep: 3, // workers building or upgrading
  Storage: 9, // sink for anything left over
} as const;

/** Lower = preferred source. */
export const OfferPriority = {
  Decaying: 0, // dropped energy, tombstones, ruins
  Mining: 1, // containers at sources
  Storage: 5,
} as const;

interface Entry {
  id: Id<_HasId>;
  pos: RoomPosition;
  amount: number;
  priority: number;
}

interface Offer extends Entry {
  kind: "pickup" | "withdraw";
}

export class LogisticsNetwork {
  offers: Offer[] = [];
  requests: Entry[] = [];

  /** Rebuild offers and requests for this tick. */
  refresh(colony: Colony): void {
    this.offers = [];
    this.requests = [];
    const room = colony.room;

    // --- Offers ---
    for (const r of room.find(FIND_DROPPED_RESOURCES)) {
      if (r.resourceType === RESOURCE_ENERGY && r.amount >= 25) {
        this.offers.push({ id: r.id, pos: r.pos, amount: r.amount, priority: OfferPriority.Decaying, kind: "pickup" });
      }
    }
    for (const t of [...room.find(FIND_TOMBSTONES), ...room.find(FIND_RUINS)]) {
      if (t.store[RESOURCE_ENERGY] > 0) {
        this.offers.push({ id: t.id, pos: t.pos, amount: t.store[RESOURCE_ENERGY], priority: OfferPriority.Decaying, kind: "withdraw" });
      }
    }
    for (const s of room.find(FIND_STRUCTURES)) {
      if (s.structureType === STRUCTURE_CONTAINER && s.store[RESOURCE_ENERGY] >= 50) {
        this.offers.push({ id: s.id, pos: s.pos, amount: s.store[RESOURCE_ENERGY], priority: OfferPriority.Mining, kind: "withdraw" });
      }
    }
    const storage = room.storage;
    if (storage && storage.my && storage.store[RESOURCE_ENERGY] > 0) {
      this.offers.push({ id: storage.id, pos: storage.pos, amount: storage.store[RESOURCE_ENERGY], priority: OfferPriority.Storage, kind: "withdraw" });
    }

    // --- Requests ---
    for (const s of colony.spawnEnergyTargets) {
      this.requests.push({ id: s.id, pos: s.pos, amount: s.store.getFreeCapacity(RESOURCE_ENERGY), priority: RequestPriority.Spawn });
    }
    for (const s of room.find(FIND_MY_STRUCTURES)) {
      if (s.structureType === STRUCTURE_TOWER && s.store.getFreeCapacity(RESOURCE_ENERGY) >= 200) {
        this.requests.push({ id: s.id, pos: s.pos, amount: s.store.getFreeCapacity(RESOURCE_ENERGY), priority: RequestPriority.Tower });
      }
    }
    // Workers busy building/upgrading ask to be topped up, so they don't walk back for energy.
    for (const c of colony.creepsByRole.worker ?? []) {
      const t = c.memory.task?.type;
      const free = c.store.getFreeCapacity(RESOURCE_ENERGY);
      if ((t === "build" || t === "upgrade" || t === "repair") && free >= c.store.getCapacity() / 2) {
        this.requests.push({ id: c.id, pos: c.pos, amount: free, priority: RequestPriority.Creep });
      }
    }
    if (storage && storage.my && storage.store.getFreeCapacity() > 0) {
      this.requests.push({ id: storage.id, pos: storage.pos, amount: storage.store.getFreeCapacity(), priority: RequestPriority.Storage });
    }

    // --- Reservations from tasks already in progress ---
    for (const c of colony.creeps) {
      const task = c.memory.task;
      if (!task?.amount) continue;
      const list: Entry[] = task.type === "transfer" ? this.requests : this.offers;
      const entry = list.find((e) => e.id === task.target);
      if (entry) entry.amount -= task.amount;
    }
  }

  /**
   * Best energy pickup for `creep`: decaying energy first, then whatever's biggest and closest.
   * `maxPriority` limits which offers count (e.g. haulers don't pull from storage).
   */
  claimOffer(creep: Creep, maxPriority: number = OfferPriority.Storage): Task | null {
    const want = creep.store.getFreeCapacity(RESOURCE_ENERGY);
    let best: Offer | undefined;
    let bestScore = -Infinity;
    for (const o of this.offers) {
      if (o.priority > maxPriority || o.amount <= 0) continue;
      const amount = Math.min(o.amount, want);
      // Prefer full loads, nearby, and lower priority tiers.
      const score = amount / (creep.pos.getRangeTo(o.pos) + 5) - o.priority * 10;
      if (score > bestScore) {
        best = o;
        bestScore = score;
      }
    }
    if (!best) return null;
    const amount = Math.min(best.amount, want);
    best.amount -= amount;
    return { type: best.kind, target: best.id, amount };
  }

  /** Most urgent, then closest, place to deliver the energy `creep` is carrying. */
  claimRequest(creep: Creep, maxPriority: number = RequestPriority.Storage): Task | null {
    const have = creep.store[RESOURCE_ENERGY];
    let best: Entry | undefined;
    for (const r of this.requests) {
      if (r.priority > maxPriority || r.amount <= 0 || r.id === creep.id) continue;
      if (
        !best ||
        r.priority < best.priority ||
        (r.priority === best.priority && creep.pos.getRangeTo(r.pos) < creep.pos.getRangeTo(best.pos))
      ) {
        best = r;
      }
    }
    if (!best) return null;
    const amount = Math.min(best.amount, have);
    best.amount -= amount;
    return { type: "transfer", target: best.id, amount };
  }
}
