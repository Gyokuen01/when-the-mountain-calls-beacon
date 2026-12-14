// main.js — game state and turn rules for the Last Watch at Pos Sembilan.
import { MAP, REGION_COUNT, TILE, START, ECHO_EVERY } from './config.js';
import { makeRng, seedFromUrl } from './rng.js';
import { buildWorld, changePass, tileAt, makeFoe } from './world.js';
import { adjacentFoe } from './combat.js';
import { draw } from './render.js';
import { bindKeys } from './input.js';
import { stageShot } from './shots.js';

export function newGame(seed) {
  const world = buildWorld(seed);
  return {
    world, seed, rng: makeRng(seed * 31 + 7),
    region: 1, x: 2, y: Math.floor(MAP.rows / 2),
    hp: START.hp, maxHp: START.hp, stamina: START.stamina, morale: START.morale,
    gear: new Set(), potions: 0, turn: 0, foesDown: 0, choicesMade: 0,
    clueSeen: false, questDone: false, carrying: false,
    phase: 'title', echoPending: false, braced: false,
    log: ['The mountain called your name at 02:47.', 'Pos Sembilan answered. It was your own voice.'],
    decisions: [], outcome: null,
  };
}
function say(state, line) {
  state.log.push(line);
  if (state.log.length > 5) state.log.shift();
}
function regionOf(state) { return state.world.regions[state.region - 1]; }
function spendTurn(state) {
  state.turn += 1;
  if (state.carrying && state.turn % 3 === 0) state.stamina = Math.max(0, state.stamina - 1);
  if (state.turn % ECHO_EVERY === 0 && state.phase === 'play') {
    state.echoPending = true;
    say(state, 'ECHO CALL: the mountain calls your name. [A]nswer [I]gnore [E]cho back');
  }
  foesAct(state);
  if (state.hp <= 0 && state.phase === 'play') endRun(state, false, 'The pass keeps you. Death ends the run.');
}
function foesAct(state) {
  const region = regionOf(state);
  for (const foe of region.foes) {
    if (foe.hp <= 0) continue;
    if (foe.blind > 0) { foe.blind -= 1; continue; }
    const dist = Math.abs(foe.x - state.x) + Math.abs(foe.y - state.y);
    if (dist === 1) {
      let dmg = foe.dmg;
      if (state.braced) { dmg = Math.ceil(dmg / 2); foe.hp -= 2; say(state, `Riposte! ${foe.name} takes 2.`); }
      state.hp -= dmg;
      say(state, `${foe.name} hits you for ${dmg}. HP ${Math.max(0, state.hp)}/${state.maxHp}.`);
      state.braced = false;
    } else if (dist <= 7) {
      const dx = Math.sign(state.x - foe.x); const dy = Math.sign(state.y - foe.y);
      const tryMove = (nx, ny) => {
        const t = tileAt(region, nx, ny);
        if (t === TILE.wall || t === TILE.chasm || t === TILE.rockfall) return false;
        if (region.foes.some((f) => f !== foe && f.x === nx && f.y === ny)) return false;
        foe.x = nx; foe.y = ny; return true;
      };
      if (Math.abs(state.x - foe.x) >= Math.abs(state.y - foe.y)) {
        if (!tryMove(foe.x + dx, foe.y)) tryMove(foe.x, foe.y + dy);
      } else if (!tryMove(foe.x, foe.y + dy)) tryMove(foe.x + dx, foe.y);
    }
  }
  region.foes = region.foes.filter((f) => {
    if (f.hp > 0) return true;
    state.foesDown += 1; say(state, `${f.name} is down.`);
    if (f.glyph === 'M') completeQuest(state);
    return false;
  });
}
function completeQuest(state) {
  if (state.questDone) return;
  state.questDone = true;
  say(state, state.world.quest.done);
  for (const note of changePass(state.world)) say(state, note);
  say(state, 'Now turn back: return west to Region 1 and leave by <. The pass has changed.');
}
function endRun(state, won, line) {
  state.phase = 'end';
  state.outcome = { won, line, turns: state.turn, foes: state.foesDown, choices: state.choicesMade };
}
function hazardCost(state, tile) {
  if (tile === TILE.thorn && !state.gear.has('boots')) { state.hp -= 2; say(state, 'Thorn tears you: -2 HP. Boots would open this.'); }
  if (tile === TILE.dark && !state.gear.has('torch')) { state.morale -= 1; say(state, 'Dark presses in: -1 morale. A torch would open this.'); }
  if (tile === TILE.cold && !state.gear.has('cloak')) { state.stamina = Math.max(0, state.stamina - 2); say(state, 'Wind teeth bite: -2 stamina. A cloak would open this.'); }
  if (tile === TILE.rune && !state.gear.has('charm')) { state.morale -= 2; say(state, 'Curse rune whispers: -2 morale. A charm would open this.'); }
}
export function move(state, dx, dy) {
  if (state.phase === 'title') { state.phase = 'play'; return; }
  if (state.phase !== 'play' || state.echoPending) return;
  const region = regionOf(state);
  const nx = state.x + dx; const ny = state.y + dy;
  const foe = region.foes.find((f) => f.x === nx && f.y === ny);
  if (foe) { choose(state, '1'); return; }
  const tile = tileAt(region, nx, ny);
  if (tile === TILE.wall || tile === TILE.rockfall) { say(state, 'Rock. No way through.'); return; }
  if ((tile === TILE.chasm || tile === TILE.river) && !state.gear.has('rope')) {
    say(state, `${tile === TILE.river ? 'Melt river' : 'Chasm'}: you need the Rope (Region 2) — or shove a foe in.`); return;
  }
  if (tile === TILE.east && state.region < REGION_COUNT) {
    state.region += 1; state.x = 1; state.y = Math.floor(MAP.rows / 2);
    regionOf(state).visited = true;
    say(state, `Region ${state.region}/9: ${regionOf(state).name}, ${regionOf(state).altitude} m.`);
    spendTurn(state); return;
  }
  if (tile === TILE.west) {
    if (state.region === 1) {
      if (state.questDone) endRun(state, true, 'You came down alive. The last watch is over — you may go home.');
      else say(state, 'Not yet. The quest is east: ' + state.world.quest.verb + '.');
      return;
    }
    state.region -= 1; state.x = MAP.cols - 2; state.y = Math.floor(MAP.rows / 2);
    say(state, `Back to Region ${state.region}/9: ${regionOf(state).name}${state.world.passChanged ? ' — CHANGED' : ''}.`);
    spendTurn(state); return;
  }
  if (tile === TILE.shortcut) {
    state.x = nx; state.y = ny;
    say(state, 'Shortcut (+) through the rockfall: stamina +2, the old path is gone.');
    state.stamina = Math.min(12, state.stamina + 2);
    spendTurn(state); return;
  }
  state.x = nx; state.y = ny;
  if (tile === TILE.ice && !state.gear.has('boots')) {
    const sx = nx + dx; const sy = ny + dy;
    if (tileAt(region, sx, sy) !== TILE.wall) { state.x = sx; state.y = sy; say(state, 'Ice! You slide. Boots would stop this.'); }
  }
  hazardCost(state, tileAt(region, state.x, state.y));
  if (tile === TILE.cairn) { state.clueSeen = true; say(state, 'TRUE CLUE: ' + state.world.quest.clue); }
  if (tile === TILE.sign) say(state, 'False sign: "Summit this way, easy!" It points at a chasm. Ignore it.');
  pickUp(state);
  spendTurn(state);
}
function pickUp(state) {
  const region = regionOf(state);
  const item = region.items.find((i) => i.x === state.x && i.y === state.y);
  if (!item) return;
  region.items = region.items.filter((i) => i !== item);
  if (item.kind === 'gear') {
    if (item.id === 'potion') { state.potions += 1; say(state, 'Potion taken. [P] drink +6 HP, or throw it with choice 4.'); }
    else { state.gear.add(item.id); say(state, `Gear: ${item.id} taken. It opens danger — and adds a verb.`); }
  }
  if (item.kind === 'quest') {
    if (state.world.quest.id === 'relic') { state.carrying = true; say(state, 'Sun Relic taken: heavy, -1 stamina every 3 turns.'); completeQuest(state); }
    if (state.world.quest.id === 'curse') {
      if (state.gear.has('charm')) say(state, 'Your charm sings; the Curse Stone splits cleanly.');
      else { state.hp -= 6; say(state, 'No charm: you pay 6 HP to break the curse by hand.'); }
      completeQuest(state);
    }
  }
}
export function choose(state, key) {
  if (state.phase !== 'play') return;
  if (state.echoPending) { answerEcho(state, key); return; }
  const foe = adjacentFoe(state);
  if (!foe) {
    if (key === 'p' || key === 'P') drinkPotion(state);
    return;
  }
  state.choicesMade += 1;
  const region = regionOf(state);
  if (key === '1') {
    const odds = tileAt(region, state.x, state.y) === TILE.high ? 90 : 75;
    if (state.rng.chance(odds / 100)) {
      const dmg = state.gear.has('blade') ? 4 : 3;
      foe.hp -= dmg; say(state, `Strike hits ${foe.name} for ${dmg}. Its HP ${Math.max(0, foe.hp)}/${foe.maxHp}.`);
      state.decisions.push(`Struck ${foe.name} (${odds}%)`);
    } else { say(state, `Strike misses ${foe.name}. It answers next.`); state.decisions.push('Struck and missed'); }
  } else if (key === '2') {
    state.stamina = Math.max(0, state.stamina - 2);
    const dx = Math.sign(foe.x - state.x); const dy = Math.sign(foe.y - state.y);
    const bx = foe.x + dx; const by = foe.y + dy;
    const back = tileAt(region, bx, by);
    if (!state.rng.chance(0.8)) { say(state, 'Shove fails; you are exposed.'); state.decisions.push('Shove failed'); }
    else if (back === TILE.chasm || back === TILE.river) {
      say(state, `Shoved ${foe.name} into the ${back === TILE.river ? 'river' : 'chasm'}! Fight over, no HP spent.`);
      foe.hp = 0; state.decisions.push(`Shoved ${foe.name} into terrain`);
    } else if (back === TILE.thorn) { foe.x = bx; foe.y = by; foe.hp -= 3; foe.blind = 1; say(state, `Shoved ${foe.name} into thorn: 3 dmg, stuck.`); state.decisions.push('Shoved into thorn'); }
    else if (back === TILE.ice) { foe.x = bx + dx; foe.y = by + dy; say(state, `Shoved ${foe.name} onto ice: it slides away.`); state.decisions.push('Shoved onto ice'); }
    else if (back === TILE.wall || back === TILE.rockfall) { foe.hp -= 2; say(state, `Shoved ${foe.name} into rock: 2 dmg.`); state.decisions.push('Shoved into rock'); }
    else { foe.x = bx; foe.y = by; say(state, `Shoved ${foe.name} back. Space to breathe, +choice next turn.`); state.decisions.push('Shoved for space'); }
  } else if (key === '3') {
    state.braced = true;
    state.stamina = Math.min(12, state.stamina + 1);
    say(state, `Braced: next hit halved, riposte 2 ready. Stamina ${state.stamina}.`);
    state.decisions.push('Braced for riposte');
  } else if (key === '4') {
    if (state.gear.has('torch')) { foe.blind = 2; foe.hp -= 2; state.stamina = Math.max(0, state.stamina - 1); say(state, `Torch flare! ${foe.name} blinded 2 turns, 2 dmg.`); state.decisions.push('Flared torch'); }
    else if (state.gear.has('rope')) { foe.blind = 1; say(state, `Rope lash! ${foe.name} is tangled and loses its turn.`); state.decisions.push('Lashed rope'); }
    else if (state.gear.has('charm')) { state.morale += 2; foe.blind = 1; say(state, 'Charm echoes back. Morale +2, foe hesitates.'); state.decisions.push('Echoed charm'); }
    else if (state.potions > 0) { state.potions -= 1; foe.hp -= 3; say(state, `Potion thrown: ${foe.name} takes 3 sure dmg.`); state.decisions.push('Threw potion'); }
    else { state.stamina = Math.min(12, state.stamina + 1); say(state, 'You give ground, watching its intent.'); state.decisions.push('Gave ground'); }
  } else return;
  if (state.decisions.length > 3) state.decisions.shift();
  spendTurn(state);
}
function drinkPotion(state) {
  if (state.potions <= 0) { say(state, 'No potion. One waits in Region 7.'); return; }
  state.potions -= 1; state.hp = Math.min(state.maxHp, state.hp + 6);
  say(state, `Potion drunk: HP ${state.hp}/${state.maxHp}.`);
  spendTurn(state);
}
function answerEcho(state, key) {
  const k = String(key).toLowerCase();
  if (k === 'a') {
    state.echoPending = false; state.morale += 2;
    const region = regionOf(state);
    region.foes.push(makeFoe('E', Math.min(MAP.cols - 3, state.x + 3), state.y));
    say(state, 'You answered. Morale +2, the way east feels clear — and your echo steps out of the snow.');
    state.decisions.push('Answered the mountain');
  } else if (k === 'i') {
    state.echoPending = false; state.morale -= 2;
    say(state, 'You ignore the call. Morale -2. It will call again in 14 turns.');
    state.decisions.push('Ignored the call');
  } else if (k === 'e') {
    if (!state.gear.has('charm') && !state.gear.has('torch')) { say(state, 'Echo back needs Charm or Torch. Answer or ignore.'); return; }
    state.echoPending = false; state.stamina = Math.min(12, state.stamina + 3); state.morale += 1;
    say(state, 'You echo back with gear in hand: +3 stamina, +1 morale, no echo foe. Gear changed the choice.');
    state.decisions.push('Echoed back with gear');
  } else return;
  if (state.decisions.length > 3) state.decisions.shift();
  state.choicesMade += 1;
}
export function restart(state) {
  const fresh = newGame(state.seed + 1);
  Object.assign(state, fresh);
  state.phase = 'play';
}
const canvas = typeof document !== 'undefined' ? document.getElementById('game') : null;
if (canvas) {
  const params = new URLSearchParams(window.location.search);
  const state = newGame(seedFromUrl(window.location.search));
  const shot = params.get('shot');
  if (shot) stageShot(state, shot, { move, choose, completeQuest, endRun, say });
  const render = () => draw(canvas.getContext('2d'), state);
  bindKeys(state, { move, choose, restart }, render);
  render();
}
