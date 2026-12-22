# Mistral_5F - Screeps Bot

A full-colony Screeps bot built with the **PPAE (Perception → Planning → Arbitration → Execution)** architecture pattern.

## Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│                    MAIN LOOP                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────┐│
│  │PERCEPTION│→│ PLANNING │→│ARBITRATION│→│EXECUTE││
│  │          │  │          │  │          │  │      ││
│  │• Scan    │  │• Goals   │  │• Priority│  │• Act ││
│  │  rooms   │  │• Tasks   │  │• Assign  │  │  on  ││
│  │• Creeps  │  │• Spawn   │  │• Resolve │  │  plans│
│  │• Resources│ │  needs   │  │  conflicts│ │      ││
│  │• Threats │  │          │  │          │  │      ││
│  └──────────┘  └──────────┘  └──────────┘  └──────┘│
│       ↑                              │               │
│       └────────── MEMORY ────────────┘               │
└─────────────────────────────────────────────────────┘
```

## Directory Structure

```
Mistral_5F/
├── main.js                 # Entry point, module loading
├── core/
│   ├── kernel.js           # PPAE pipeline runner, CPU bucket management
│   ├── memory.js           # Memory schema, initialization, cleanup
│   └── constants.js        # Game constants, roles, priorities, body templates
├── perception/
│   ├── rooms.js            # Room scanning, threat detection, intel gathering
│   ├── creeps.js           # Creep state aggregation
│   └── resources.js        # Resource tracking, energy flow
├── planning/
│   ├── colony.js           # Colony-level goals (RCL, expansion, strategy)
│   ├── economy.js          # Harvest/build/upgrade task generation
│   ├── military.js         # Defense/offense planning
│   └── spawning.js         # Spawn request aggregation
├── arbitration/
│   ├── priorities.js       # Task priority resolution and scoring
│   ├── assignments.js      # Creep-to-task matching
│   └── spawnQueue.js       # Central spawn queue management
├── execution/
│   ├── creeps.js           # Creep action execution
│   ├── spawns.js           # Spawn command execution
│   └── structures.js       # Tower, link, terminal actions
├── roles/
│   ├── harvester.js        # Energy harvesting behavior
│   ├── hauler.js           # Logistics/transport behavior
│   ├── builder.js          # Construction and repair behavior
│   ├── upgrader.js         # Controller upgrading behavior
│   ├── defender.js         # Military combat behavior
│   └── claimer.js          # Room claiming/reserving behavior
└── utils/
    ├── pathing.js          # Pathfinding utilities
    ├── bodyFactory.js      # Creep body composition
    └── logger.js           # Centralized logging
```

## Design Decisions

| Decision | Choice |
|----------|--------|
| **Language** | Plain JavaScript (no build step) |
| **Architecture** | PPAE Pipeline |
| **Memory** | Hybrid (room-local + empire coordination) |
| **Creep ID** | UUID + memory-driven behavior |
| **Spawning** | Central empire-wide queue |
| **CPU Management** | Bucket-aware (graceful degradation) |

## phases

| Phase | Name | Status | Description |
|-------|------|--------|-------------|
| 1 | Foundation | 🔄 In Progress | PPAE kernel, multi-room bootstrapping, basic economy |
| 2 | Economy | ⬜ Planned | Container mining, haulers, extensions, towers, storage |
| 3 | Defense | ⬜ Planned | Threat detection, tower automation, defender spawning |
| 4 | Expansion | ⬜ Planned | Remote harvesting, reserving, multi-room logistics |
| 5 | Warfare | ⬜ Planned | Attack squads, dismantlers, raid logic |

## Private Server Setup (Steam Client)

1. Install Screeps via Steam
2. Launch the game and select "Private Server" from the server dropdown
3. Click "Install" to set up the local server
4. Once running, connect with the Steam client
5. In the script editor, create a new branch called `Mistral_5F`
6. Copy all files from this directory into the branch
7. Set `main.js` as the main module
8. Commit and watch your bot come alive!

### Alternative: Standalone Server

```bash
# Install
npm install screeps

# Initialize (requires Steam Web API key)
npx screeps init

# Start server
npx screeps start
```

Then connect via Steam client: "Change server" → `localhost:21025`

## CPU Bucket Management

The bot scales behavior based on `Game.cpu.bucket`:

| Bucket Level | Behavior |
|--------------|----------|
| **Critical** (<1000) | Survival mode: execution only |
| **Low** (<5000) | Perception + execution only |
| **Normal** (<9000) | Full PPAE pipeline |
| **High** (9500+) | Full pipeline + advanced processing |

## Debugging

Enable debug categories in `core/constants.js`:

```javascript
module.exports.DEBUG = {
    PERCEPTION: true,
    PLANNING: true,
    ARBITRATION: true,
    EXECUTION: true,
    SPAWNING: true,
    COMBAT: true,
    CPU: true
};
```

## License

MIT
