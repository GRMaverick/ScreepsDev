import type { Colony } from "../../colony/colony";
import { OfferPriority } from "../../logistics/network";
import { runTask } from "../../tasks/task";

/**
 * Moves energy between the colony's logistics offers and requests.
 * Empty: claim the best pickup (never storage; storage is where leftovers go).
 * Carrying: claim the most urgent delivery.
 */
export function runHauler(creep: Creep, colony: Colony): void {
  if (runTask(creep)) return;

  const net = colony.logistics;
  const task =
    creep.store[RESOURCE_ENERGY] > 0
      ? net.claimRequest(creep)
      : net.claimOffer(creep, OfferPriority.Mining);
  if (task) {
    creep.memory.task = task;
    runTask(creep);
  } else if (creep.store[RESOURCE_ENERGY] > 0 && creep.store.getFreeCapacity() > 0) {
    // Partly full and nothing to deliver to: top up instead of idling.
    const top = net.claimOffer(creep, OfferPriority.Mining);
    if (top) creep.memory.task = top;
  }
}
