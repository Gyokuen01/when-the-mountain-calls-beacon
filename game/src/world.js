// world.js — builds the nine seeded regions of the pass, and changes them.
import { MAP, REGION_COUNT, REGION_NAMES, QUESTS, GEAR, TILE, FOE_TYPES } from './config.js';
import { makeRng } from './rng.js';

const GEAR_BY_REGION = { 1: 'torch', 2: 'rope', 3: 'boots', 4: 'cloak', 5: 'charm', 6: 'blade', 7: 'potion' };
const HAZARD_BY_REGION = {
  1: [], 2: ['thorn'], 3: ['high'], 4: ['thorn', 'ice'], 5: ['dark'],
  6: ['cold', 'chasm'], 7: ['ice', 'chasm'], 8: ['rune', 'dark'], 9: ['high', 'chasm'],
};
const FOES_BY_REGION = {
  1: ['r'], 2: ['b', 'r'], 3: ['b'], 4: ['r', 'w'], 5: ['b', 'b'],
  6: ['w'], 7: ['g'], 8: ['g', 'b'], 9: [],
};

function blankRegion(index) {
  const tiles = [];
  for (let y = 0; y < MAP.rows; y += 1) {
    const row = [];
    for (let x = 0; x < MAP.cols; x += 1) {
      const edge = x === 0 || y === 0 || x === MAP.cols - 1 || y === MAP.rows - 1;
      row.push(edge ? TILE.wall : TILE.floor);
    }
    tiles.push(row);
  }
  return {
    index, name: REGION_NAMES[index - 1], tiles,
    foes: [], items: [], visited: false, changed: false,
    altitude: 900 + index * 310,
  };
}
function scatter(region, rng, glyph, count, keepClear) {
  let placed = 0; let guard = 0;
  while (placed < count && guard < 600) {
    guard += 1;
    const x = rng.int(2, MAP.cols - 3);
    const y = rng.int(2, MAP.rows - 3);
    if (region.tiles[y][x] !== TILE.floor) continue;
    if (keepClear.some(([cx, cy]) => Math.abs(cx - x) + Math.abs(cy - y) < 3)) continue;
    region.tiles[y][x] = glyph; placed += 1;
  }
}
function carvePath(region, rng) {
  // A guaranteed winding corridor west door -> east door, so no seed soft-locks.
  let y = Math.floor(MAP.rows / 2);
  for (let x = 1; x < MAP.cols - 1; x += 1) {
    region.tiles[y][x] = TILE.floor;
    if (rng.chance(0.35)) y = Math.max(2, Math.min(MAP.rows - 3, y + rng.pick([-1, 1])));
    region.tiles[y][x] = TILE.floor;
  }
  return y;
}
export function buildWorld(seed) {
  const rng = makeRng(seed * 7919 + 13);
  const quest = QUESTS[Math.abs(seed) % QUESTS.length];
  const regions = [];
  for (let index = 1; index <= REGION_COUNT; index += 1) {
    const region = blankRegion(index);
    const midY = Math.floor(MAP.rows / 2);
    region.tiles[midY][0] = TILE.west;
    region.tiles[midY][MAP.cols - 1] = index < REGION_COUNT ? TILE.east : TILE.wall;
    scatter(region, rng, TILE.wall, 26 + index * 3, [[1, midY], [MAP.cols - 2, midY]]);
    for (const hazard of HAZARD_BY_REGION[index]) {
      scatter(region, rng, TILE[hazard], hazard === 'chasm' ? 9 : 13, [[1, midY], [MAP.cols - 2, midY]]);
    }
    scatter(region, rng, TILE.high, 6, [[1, midY]]);
    const endY = carvePath(region, rng);
    // Join the carved corridor to both doors so every seed is traversable.
    for (let y = Math.min(endY, midY); y <= Math.max(endY, midY); y += 1) {
      region.tiles[y][MAP.cols - 3] = TILE.floor;
    }
    region.tiles[midY][1] = TILE.floor;
    region.tiles[midY][2] = TILE.floor;
    region.tiles[midY][MAP.cols - 2] = TILE.floor;
    if (index === 2) {
      for (let y = midY - 2; y <= midY; y += 1) region.tiles[y][8] = TILE.floor;
      region.tiles[midY - 2][8] = TILE.sign;
    }
    if (index === 3) {
      for (let y = midY - 2; y <= midY; y += 1) region.tiles[y][10] = TILE.floor;
      region.tiles[midY - 2][10] = TILE.cairn;
    }
    const gearId = GEAR_BY_REGION[index];
    if (gearId) {
      const gear = GEAR.find((g) => g.id === gearId);
      const gx = 6 + index * 2; const gy = midY - 3;
      region.items.push({ kind: 'gear', id: gearId, glyph: gear.glyph, x: gx, y: gy });
      // A short spur from the corridor guarantees the gear can be reached.
      for (let y = gy; y <= midY; y += 1) region.tiles[y][gx] = TILE.floor;
    }
    if (index === 9) {
      region.items.push({ kind: 'quest', id: quest.id, glyph: quest.id === 'beast' ? 'M' : '*', x: MAP.cols - 5, y: midY });
      if (quest.id === 'beast') {
        region.foes.push(makeFoe('M', MAP.cols - 5, midY));
        region.items.pop();
      }
      region.tiles[midY][MAP.cols - 5] = TILE.high;
    }
    for (const glyph of FOES_BY_REGION[index]) {
      const x = rng.int(14, MAP.cols - 4);
      const y = rng.int(3, MAP.rows - 4);
      if (region.tiles[y][x] !== TILE.wall) region.foes.push(makeFoe(glyph, x, y));
    }
    regions.push(region);
  }
  return { seed, quest, regions, passChanged: false };
}
export function makeFoe(glyph, x, y) {
  const base = FOE_TYPES[glyph];
  return { glyph, x, y, hp: base.hp, maxHp: base.hp, dmg: base.dmg, name: base.name, intent: 'hunt', blind: 0 };
}
// The twist on the way back: rockfall, a new shortcut, meltwater, migration.
export function changePass(world) {
  if (world.passChanged) return [];
  world.passChanged = true;
  const notes = [];
  for (const region of world.regions) {
    region.changed = true;
    let rock = 0; let melt = 0;
    for (let y = 1; y < MAP.rows - 1; y += 1) {
      for (let x = 1; x < MAP.cols - 1; x += 1) {
        const t = region.tiles[y][x];
        if (t === TILE.ice) { region.tiles[y][x] = TILE.river; melt += 1; }
        if (t === TILE.floor && (x * 7 + y * 13 + region.index) % 29 === 0 && rock < 5) {
          region.tiles[y][x] = TILE.rockfall; rock += 1;
        }
      }
    }
    region.tiles[2][Math.floor(MAP.cols / 2)] = TILE.shortcut;
    if (region.index <= 6 && region.foes.length < 3) {
      region.foes.push(makeFoe(region.index % 2 ? 'w' : 'b', MAP.cols - 8, 4));
    }
    if (melt) notes.push(`Region ${region.index}: ice melted to river (=), rope crosses.`);
  }
  notes.unshift('ROCKFALL! Old paths blocked (O), a shortcut (+) opened, beasts migrated down.');
  return notes;
}
export function tileAt(region, x, y) {
  if (x < 0 || y < 0 || x >= MAP.cols || y >= MAP.rows) return TILE.wall;
  return region.tiles[y][x];
}
