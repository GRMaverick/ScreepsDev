# Mistral-4-Large

A self-contained Screeps bot that runs a **single-room colony** and keeps a
Room Controller sustained at **Level 2 (RCL 2)**.

## Layout

| File | Purpose |
| --- | --- |
| `main.js` | Entry point (`module.exports.loop`). Runs planner, spawner, and all creeps for every owned room. |
| `m4l.config.js` | Population targets, per-role body templates (largest affordable is used), repair threshold. |
| `m4l.utils.js` | Memory cleanup, body costing, role counting, shared energy sourcing. |
| `m4l.planner.js` | Caches a room layout and places extensions (up to the RCL limit), containers (RCL 2), and roads from spawn to sources/controller. |
| `m4l.spawn.js` | Spawns one creep per tick in priority order: harvester, upgrader, builder (if sites), repairer (if damaged). |
| `m4l.role.harvester.js` | Mines an assigned source; feeds spawn/extensions, then containers, then drops. |
| `m4l.role.upgrader.js` | Withdraws from containers/dropped energy (harvests as fallback) and upgrades the controller. |
| `m4l.role.builder.js` | Builds construction sites; upgrades the controller when idle. |
| `m4l.role.repairer.js` | Repairs damaged structures (roads first); upgrades the controller when idle. |

## Behaviour

- Bootstraps from RCL 1 with small creeps and scales body size with the room's
  energy capacity (up to 800 at RCL 2).
- At RCL 1 it builds 5 extensions and roads; at RCL 2 it adds the remaining 5
  extensions plus containers next to each source and the controller, so
  upgraders/builders can run off container energy.
- Population: 4 harvesters, 2 upgraders, and builders/repairers only while there
  is work for them.

## Deploying

Upload the contents of this folder as the bot's code root (so `main.js` is the
Screeps entry module). Module names are prefixed `m4l.` so they do not collide
with other files if the folder is deployed alongside the repository root files.
