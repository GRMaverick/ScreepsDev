import { Colony } from "./colony";

const colonies = new Map<string, Colony>();

/** Rebuild the colony list for this tick: one Colony per room whose controller is ours. */
export function refreshColonies(): Colony[] {
  const creepsByColony: Record<string, Creep[]> = {};
  for (const name in Game.creeps) {
    const creep = Game.creeps[name];
    (creepsByColony[creep.memory.colony] ??= []).push(creep);
  }

  const active: Colony[] = [];
  for (const roomName in Game.rooms) {
    const room = Game.rooms[roomName];
    if (!room.controller?.my) continue;
    let colony = colonies.get(roomName);
    if (!colony) {
      colony = new Colony(roomName);
      colonies.set(roomName, colony);
    }
    colony.refresh(room, creepsByColony[roomName] ?? []);
    active.push(colony);
  }

  // Forget rooms we no longer own; reassign their creeps to the first remaining colony.
  for (const name of colonies.keys()) {
    if (!active.some((c) => c.name === name)) colonies.delete(name);
  }
  if (active.length > 0) {
    for (const name in creepsByColony) {
      if (colonies.has(name)) continue;
      for (const creep of creepsByColony[name]) {
        creep.memory.colony = active[0].name;
      }
    }
  }
  return active;
}

export function getColony(name: string): Colony | undefined {
  return colonies.get(name);
}
