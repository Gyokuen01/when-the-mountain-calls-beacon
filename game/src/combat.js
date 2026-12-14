// combat.js — the ordinary encounter: four real choices, odds shown first.
import { TILE } from './config.js';
import { tileAt } from './world.js';

export function adjacentFoe(state) {
  const region = state.world.regions[state.region - 1];
  return region.foes.find((f) => Math.abs(f.x - state.x) + Math.abs(f.y - state.y) === 1) || null;
}
export function terrainName(tile) {
  return {
    [TILE.chasm]: 'chasm', [TILE.thorn]: 'thorn', [TILE.ice]: 'ice',
    [TILE.high]: 'high ground', [TILE.dark]: 'dark', [TILE.cold]: 'cold wind',
    [TILE.rune]: 'curse rune', [TILE.river]: 'melt river', [TILE.wall]: 'rock',
  }[tile] || 'open snow';
}
function behind(state, foe) {
  const dx = Math.sign(foe.x - state.x); const dy = Math.sign(foe.y - state.y);
  const region = state.world.regions[state.region - 1];
  return { x: foe.x + dx, y: foe.y + dy, tile: tileAt(region, foe.x + dx, foe.y + dy), dx, dy };
}
export function strikeOdds(state) {
  let odds = 75;
  const region = state.world.regions[state.region - 1];
  if (tileAt(region, state.x, state.y) === TILE.high) odds += 15;
  if (tileAt(region, state.x, state.y) === TILE.dark && !state.gear.has('torch')) odds -= 25;
  if (state.morale <= 0) odds -= 10;
  return Math.max(35, Math.min(95, odds));
}
export function gearVerb(state) {
  if (state.gear.has('torch')) return { key: '4', label: 'Flare torch', detail: 'blind 2 turns, 2 dmg, -1 stamina' };
  if (state.gear.has('rope')) return { key: '4', label: 'Lash rope', detail: 'tangle foe, it loses its turn' };
  if (state.gear.has('charm')) return { key: '4', label: 'Echo charm', detail: '+2 morale, foe hesitates' };
  if (state.gear.has('potion')) return { key: '4', label: 'Throw potion', detail: '3 dmg sure hit' };
  return { key: '4', label: 'Flee step', detail: 'give ground, +1 stamina' };
}
// The choice box the judge (and player) reads before committing a turn.
export function encounterChoices(state, foe) {
  const back = behind(state, foe);
  const shoveResult = back.tile === TILE.chasm || back.tile === TILE.river
    ? `into ${terrainName(back.tile)}: it falls, over`
     : back.tile === TILE.thorn ? 'into thorn: 3 dmg, stuck 1 turn'
       : back.tile === TILE.ice ? 'onto ice: slides 2 tiles away'
         : back.tile === TILE.wall ? 'into rock: 2 dmg'
           : `back: space to breathe`;
  return [
    { key: '1', label: `Strike ${foe.name}`, detail: `${strikeOdds(state)}%, ${state.gear.has('blade') ? 4 : 3} dmg${tileAt(state.world.regions[state.region - 1], state.x, state.y) === TILE.high ? ' (high +15%)' : ''}` },
    { key: '2', label: 'Shove', detail: `${shoveResult}; 80%` },
    { key: '3', label: 'Brace', detail: `halve hit ${foe.dmg}->${Math.ceil(foe.dmg / 2)}, riposte 2, +1 stam` },
    gearVerb(state),
  ];
}
export function foeIntent(state, foe) {
  if (foe.blind > 0) return 'blinded: will stumble';
  if (foe.hp <= 2) return 'wounded: may flee if shoved';
  const dist = Math.abs(foe.x - state.x) + Math.abs(foe.y - state.y);
  return dist === 1 ? `will hit for ${foe.dmg} next turn` : 'hunting toward you';
}
