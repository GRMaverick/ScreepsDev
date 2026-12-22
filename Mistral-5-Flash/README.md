# Mistral-5-Flash Screeps Bot

A single-room colony bot for [Screeps](https://screeps.com) designed to bootstrap from RCL 1 and sustain a Room Controller at **Level 2**.

## Overview

This bot autonomously manages a single-room colony with three creep roles, dynamically scaling body compositions based on available energy capacity. It handles everything needed to reach RCL 2 (45,000 upgrade energy + 5 extensions) and maintain it indefinitely.

## Features

- **Autonomous bootstrapping** - Starts from a single spawn with zero creeps
- **Dynamic body scaling** - Creeps grow larger as energy capacity increases
- **Priority-based spawning** - Responds to colony needs (no harvesters, controller downgrade warnings, etc.)
- **Automatic construction** - Plans and places 5 extensions, source containers, and roads
- **Controller sustainment** - Monitors downgrade timer and prioritizes upgrading when critical
- **Energy logistics** - Harvesters deliver to spawn/extensions; upgraders and builders self-sufficient

## Architecture

```
main.js                  → Entry point, calls colony manager
├── manager.colony.js    → High-level coordination, status reporting
├── manager.spawn.js     → Spawn queue with priority system
├── manager.construction.js → Extension/container/road planning
├── role.harvester.js    → Harvest → Deliver state machine
├── role.upgrader.js     → Harvest → Upgrade state machine
├── role.builder.js      → Harvest → Build/Repair/Upgrade state machine
├── utilities.js         → Pathfinding, body calculation, helpers
└── config.js            → All tunable constants
```

## Creep Roles

### Harvester
- **Purpose**: Primary energy income
- **Behavior**: Harvests from sources (or picks up dropped energy), delivers to spawn/extensions/towers
- **RCL 1 target**: 2 | **RCL 2 target**: 2
- **Fallback**: Upgrades controller when no energy targets need filling

### Upgrader
- **Purpose**: Reach and maintain RCL 2
- **Behavior**: Harvests energy (prefers containers/dropped), upgrades controller
- **RCL 1 target**: 1 | **RCL 2 target**: 2
- **Critical**: Spawned urgently when controller downgrade timer < 4000 ticks

### Builder
- **Purpose**: Construction and maintenance
- **Behavior**: Harvests energy, then prioritizes: construction sites → repairs → filling extensions → upgrading
- **RCL 1 target**: 1 | **RCL 2 target**: 1

## RCL 2 Requirements

| Requirement | Value | Handled By |
|-------------|-------|------------|
| Upgrade energy (RCL 1→2) | 45,000 | Upgraders + Harvesters (fallback) |
| Extensions | 5 | Construction Manager + Builders |
| Energy capacity | 550 (300 spawn + 250 ext) | Automatic via extensions |

## Body Scaling

Bodies scale dynamically based on `room.energyCapacityAvailable`:

| Energy Cap | Harvester | Upgrader | Builder |
|-----------|-----------|----------|---------|
| 300 (RCL 1) | W,C,M (200) | W,C,M (200) | W,C,M (200) |
| 550 (RCL 2) | 3W,2C,3M (550) | 3W,2C,3M (550) | 2W,3C,4M (550) |
| 800+ | 5W,2C,5M (850) | 5W,2C,5M (850) | 3W,3C,5M (700) |

*W=WORK, C=CARRY, M=MOVE*

## Installation

1. Copy all files from `Mistral-5-Flash/` to your Screeps code directory
2. Set `main.js` as your main module (or require it from your existing main)
3. Deploy to your Screeps server

### File list:
```
Mistral-5-Flash/
├── main.js
├── config.js
├── utilities.js
├── manager.colony.js
├── manager.spawn.js
├── manager.construction.js
├── role.harvester.js
├── role.upgrader.js
└── role.builder.js
```

## Configuration

Edit `config.js` to tune:
- `ROLE_TARGETS` - Creep counts per RCL
- `BODY_TEMPLATES` - Body compositions at different energy levels
- `CRITICAL_DOWNGRADE_TICKS` - When to panic about controller downgrade
- `REPAIR_THRESHOLD` - When builders repair structures
- `LOG_LEVEL` - Debug logging toggles

## Colony Status

Every 100 ticks, the bot logs a status report:
```
[M5F:STATUS] === Colony Status (Tick 12345) ===
[M5F:STATUS] RCL: 2 | Progress: 12000/45000 | Downgrade: 18000
[M5F:STATUS] Energy: 480/550 | Extensions: 5/5
[M5F:STATUS] Creeps: 2H/2U/1B
[M5F:STATUS] Uptime: 12345 ticks
```

## Design Decisions

1. **No dedicated hauler role** - At RCL 2, harvesters deliver directly. Haulers add complexity without benefit at this scale.
2. **State machines over task queues** - Simpler, more robust for small colonies. Each role has 2 states (harvesting/working).
3. **Builders as generalists** - One builder handles construction, repair, and backup upgrading. Specialist roles are overkill for RCL 2.
4. **Ring-based extension placement** - Extensions placed in rings 2-4 tiles from spawn for compact, defensible layout.
5. **Energy reserve of 0** - At RCL 2, all energy should be working. Reserve can be tuned if needed.

## License

MIT
