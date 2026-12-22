# Mistral_5F - Screeps Colony Simulation

A next-generation Screeps bot featuring full colony simulation with economy, combat, and expansion capabilities.

## Architecture Overview

```
                    ┌─────────────────────┐
                    │   Colony Manager    │  ← Central brain
                    │  (colony-manager)   │
                    └──────────┬──────────┘
                               │
        ┌──────────────────────┼──────────────────────┐
        │                      │                      │
        ▼                      ▼                      ▼
┌───────────────┐    ┌─────────────────┐    ┌──────────────────┐
│  Room Manager │    │  Creep Director │    │  Combat Module   │
│ (per room)    │    │  (adaptive AI)  │    │  (combined arms) │
└───────────────┘    └─────────────────┘    └──────────────────┘
        │                      │                      │
        └──────────────────────┼──────────────────────┘
                               │
              ┌────────────────┴────────────────┐
              ▼                                 ▼
    ┌──────────────────┐            ┌──────────────────────┐
    │ Expansion Planner│            │  Resource Network    │
    │ (smart eval)     │            │ (multi-room logistics)│
    └──────────────────┘            └──────────────────────┘
```

## Modules

### Colony Manager (`colony-manager.js`)
The central coordinator that ties all subsystems together.
- Discovers and manages all owned rooms
- Coordinates high-level strategy
- Manages spawning based on colony needs
- Monitors colony health

### Room Manager (`room-manager.js`)
Handles economy and defense for a single room.
- Analyzes room resources and needs
- Tracks construction, repair, and energy targets
- Assesses threats and military needs
- Reports room status

### Creep Director (`creep-director.js`)
Adaptive AI for creep behavior and task assignment.
- Automatically assigns roles based on creep body
- Executes role-specific behaviors (harvest, build, combat, etc.)
- Adapts behavior based on colony needs
- Supports 9 different creep roles

### Combat Module (`combat-module.js`)
Combined arms combat coordination.
- Assesses threats across all rooms
- Coordinates defense for rooms under attack
- Plans and executes raid operations
- Manages military reinforcement requests

### Expansion Planner (`expansion-planner.js`)
Smart room evaluation and expansion.
- Scans for expansion candidates
- Evaluates rooms based on sources, minerals, exits
- Plans and executes room claiming
- Manages claimer creep spawning

### Resource Network (`resource-network.js`)
Multi-room logistics and resource distribution.
- Discovers storage across all rooms
- Analyzes resource flow (surplus/deficit)
- Plans and executes inter-room transfers
- Manages hauler assignment for logistics

## Creep Roles

| Role | Description |
|------|-------------|
| `harvester` | Harvests energy from sources |
| `upgrader` | Upgrades room controller |
| `builder` | Constructs buildings |
| `repairer` | Repairs damaged structures |
| `hauler` | Transports energy between storage and spawn |
| `scout` | Explores and scouts areas |
| `soldier` | Melee combat unit |
| `siege` | Ranged attack unit |
| `healer` | Heals injured creeps |
| `claimer` | Claims new rooms |

## Usage

### Deployment
1. Copy all files from `Mistral_5F/` to your Screeps script
2. Set `main.js` as your entry point
3. Deploy to your private server

### Console Commands
```javascript
// Get colony status
Mistral_5F.status()

// Reinitialize colony manager
Mistral_5F.init()

// Get specific room info
Mistral_5F.room('E1N1')
```

### Debug Toggles
Set these in Memory for verbose logging:
- `Memory.LogErrors = true` - Enable error logging
- `Memory.LogDebug = true` - Enable debug logging

## Features

- ✅ Multi-room support from day one
- ✅ Adaptive creep AI that responds to colony needs
- ✅ Combined arms combat (raiders, defenders, siege)
- ✅ Smart expansion with room evaluation
- ✅ Multi-room resource logistics
- ✅ Automatic spawning based on needs
- ✅ Threat assessment and defense coordination
