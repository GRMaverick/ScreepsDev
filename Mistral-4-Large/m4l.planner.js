const config = require('m4l.config');

// Builds and caches a room layout: extension spots around the spawn, road
// paths from the spawn to every source and the controller, and container
// spots next to sources and the controller. run() then keeps the allowed
// structures for the current RCL constructed.

function buildLayout(room) {
  const layout = { extensions: [], roads: [], containers: [] };
  const spawn = room.find(FIND_MY_SPAWNS)[0];
  if (!spawn) return layout;

  const terrain = room.getTerrain();
  const inBounds = (x, y) => x >= 1 && x <= 48 && y >= 1 && y <= 48;

  // Extension spots: ring around the spawn, nearest first.
  const spots = [];
  for (let dx = -2; dx <= 2; dx++) {
    for (let dy = -2; dy <= 2; dy++) {
      if (dx === 0 && dy === 0) continue;
      const x = spawn.pos.x + dx;
      const y = spawn.pos.y + dy;
      if (!inBounds(x, y)) continue;
      if (terrain.get(x, y) === TERRAIN_MASK_WALL) continue;
      spots.push({ x, y, d: Math.max(Math.abs(dx), Math.abs(dy)) });
    }
  }
  spots.sort((a, b) => a.d - b.d);
  layout.extensions = spots.slice(0, 10);

  // Road paths from the spawn to each source and to the controller.
  const roadSet = {};
  const targets = room.find(FIND_SOURCES).map((s) => s.pos);
  if (room.controller) targets.push(room.controller.pos);
  for (const target of targets) {
    const result = PathFinder.search(
      spawn.pos,
      { pos: target, range: 1 },
      {
        plainCost: 2,
        swampCost: 10,
        maxRooms: 1,
        roomCallback: (roomName) => {
          const r = Game.rooms[roomName];
          if (!r) return false;
          const costs = new PathFinder.CostMatrix();
          r.find(FIND_STRUCTURES).forEach((s) => {
            if (s.structureType === STRUCTURE_ROAD) costs.set(s.pos.x, s.pos.y, 1);
            else if (s.structureType !== STRUCTURE_CONTAINER) costs.set(s.pos.x, s.pos.y, 255);
          });
          r.find(FIND_CONSTRUCTION_SITES).forEach((s) => {
            if (s.structureType === STRUCTURE_ROAD) costs.set(s.pos.x, s.pos.y, 1);
          });
          return costs;
        },
      }
    );
    for (const step of result.path) roadSet[step.x + ',' + step.y] = { x: step.x, y: step.y };
  }
  layout.roads = Object.values(roadSet);

  // Container spots adjacent to sources and the controller (unlocked at RCL 2).
  const adjacent = (pos) => {
    const out = [];
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        if (dx === 0 && dy === 0) continue;
        const x = pos.x + dx;
        const y = pos.y + dy;
        if (inBounds(x, y) && terrain.get(x, y) !== TERRAIN_MASK_WALL) out.push({ x, y });
      }
    }
    return out;
  };
  room.find(FIND_SOURCES).forEach((s) => {
    layout.containers = layout.containers.concat(adjacent(s.pos));
  });
  if (room.controller) layout.containers = layout.containers.concat(adjacent(room.controller.pos));
  layout.containers = layout.containers.slice(0, 5);

  return layout;
}

function limitFor(type, rcl) {
  const table = CONTROLLER_STRUCTURES[type] || {};
  return table[rcl] || 0;
}

module.exports.run = function (room) {
  if (!room.controller || !room.controller.my) return;
  if (room.memory.plannerTick && Game.time - room.memory.plannerTick < config.plannerInterval) return;
  room.memory.plannerTick = Game.time;

  if (!room.memory.layout) room.memory.layout = buildLayout(room);
  const layout = room.memory.layout;

  const structures = room.find(FIND_STRUCTURES);
  const sites = room.find(FIND_CONSTRUCTION_SITES);
  let siteCount = sites.length;
  if (siteCount >= config.maxConstructionSites) return;

  const occupied = {};
  for (const s of structures) occupied[s.pos.x + ',' + s.pos.y] = true;
  for (const s of sites) occupied[s.pos.x + ',' + s.pos.y] = true;

  const terrain = room.getTerrain();
  const place = (x, y, type) => {
    if (siteCount >= config.maxConstructionSites) return false;
    if (x < 1 || x > 48 || y < 1 || y > 48) return false;
    if (terrain.get(x, y) === TERRAIN_MASK_WALL) return false;
    if (occupied[x + ',' + y]) return false;
    if (room.createConstructionSite(x, y, type) === OK) {
      occupied[x + ',' + y] = true;
      siteCount++;
      return true;
    }
    return false;
  };

  const rcl = room.controller.level;
  const countOf = (type) =>
    structures.filter((s) => s.structureType === type).length +
    sites.filter((s) => s.structureType === type).length;

  const extLimit = limitFor(STRUCTURE_EXTENSION, rcl);
  let extPlaced = countOf(STRUCTURE_EXTENSION);
  for (const p of layout.extensions) {
    if (extPlaced >= extLimit) break;
    if (place(p.x, p.y, STRUCTURE_EXTENSION)) extPlaced++;
  }

  const containerLimit = limitFor(STRUCTURE_CONTAINER, rcl);
  if (containerLimit > 0) {
    let containersPlaced = countOf(STRUCTURE_CONTAINER);
    for (const p of layout.containers) {
      if (containersPlaced >= containerLimit) break;
      if (place(p.x, p.y, STRUCTURE_CONTAINER)) containersPlaced++;
    }
  }

  // Roads last, keeping headroom under the site cap.
  for (const p of layout.roads) {
    if (siteCount >= config.maxConstructionSites - 10) break;
    place(p.x, p.y, STRUCTURE_ROAD);
  }
};
