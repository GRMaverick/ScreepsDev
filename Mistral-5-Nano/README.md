# Mistral-5-Nano Screeps Bot

A self-contained Screeps bot that manages a single-room colony through RCL 2.

## Overview

This bot implements a focused colony manager that:
- Harvests energy from sources
- Upgrades the room controller to RCL 2 (50,000 energy)
- Constructs extensions (up to 5 at RCL 2)
- Maintains creep population appropriate for the current RCL

## Architecture

### Core Files

- **`main.js`** - Entry point, exports the game loop
- **`colony.js`** - Main colony manager: spawning, construction, creep coordination
- **`config.js`** - Creep role definitions and body generation
- **`constants.js`** - Game constants (costs, RCL requirements)
- **`tasks.js`** - Task definitions (harvest, upgrade, build, transfer)
- **`utilities.js`** - Helper functions for room/creep queries
- **`room.planner.js`** - Extension placement planner

### Creep Roles

- **`role.harvester.js`** - Harvests energy and delivers to spawn/extensions
- **`role.upgrader.js`** - Harvests energy and upgrades the controller
- **`role.builder.js`** - Harvests energy, builds construction sites, delivers energy

## Strategy

1. **RCL 1**: Spawn 1 Harvester + 1 Upgrader
2. **Energy accumulation**: Harvesters fill extensions and spawn
3. **RCL 2 progress**: Upgraders push controller toward 50,000 energy
4. **Extension construction**: Once controller hits RCL 2, builder constructs 5 extensions
5. **Sustain**: Continuous upgrading and energy delivery

## Usage

Deploy these files to your Screeps environment. The bot auto-detects the first owned room and begins management.

Debug flags can be set in `Memory`:
- `Memory.LogColony` - Colony manager logs
- `Memory.LogTasks` - Task execution logs
- `Memory.LogErrors` - Error logging
