import type { Colony } from "../../colony/colony";
import { siteContainer, siteFor } from "../../mining/sites";
import { travelTo } from "../../movement/move";
import { markWorking } from "../../movement/traffic";

/**
 * Static miner: walks to its mining site once and harvests forever.
 * Energy drops into the container underneath (or onto the ground until it's built);
 * haulers carry it away. The single CARRY part lets it build and repair its own container.
 */
export function runMiner(creep: Creep, colony: Colony): void {
  const site = siteFor(colony, creep.memory.source);
  const source = creep.memory.source ? Game.getObjectById(creep.memory.source) : null;
  if (!site || !source) return;

  if (!creep.pos.isEqualTo(site.pos)) {
    travelTo(creep, site.pos, 0);
    return;
  }

  // Range 0: never shoved off the mining tile.
  markWorking(creep, site.pos, 0);

  const container = siteContainer(site);
  if (creep.store[RESOURCE_ENERGY] > 0) {
    if (!container) {
      const build = site.pos.lookFor(LOOK_CONSTRUCTION_SITES)[0];
      if (build) {
        creep.build(build);
        return;
      }
    } else if (container.hits < container.hitsMax * 0.8) {
      creep.repair(container);
      return;
    }
  }

  creep.harvest(source);
}
