// render.js — draws the ASCII pass and every panel the player decides from.
import { VIEW, MAP, REGION_COUNT, GEAR, TILE, TILE_LEGEND, CREDITS } from './config.js';
import { adjacentFoe, encounterChoices, foeIntent, terrainName } from './combat.js';
import { tileAt } from './world.js';

const INK = '#e8f1f2'; const DIM = '#8fa6b3'; const GOLD = '#ffd166';
const RED = '#ff6b6b'; const GREEN = '#7be0a3'; const CYAN = '#6ee7e0';
const TILE_COLORS = {
  '#': '#5b7183', '.': '#33505f', '^': GOLD, '%': '#b565d8', '*': CYAN,
  '~': '#4dabff', d: '#7a6a9b', c: '#a8d8ff', x: RED, '>': GREEN,
  '<': GREEN, '!': GOLD, '?': '#c9a86a', '+': GREEN, O: '#d98c5f', '=': '#4dabff',
};
function box(ctx, x, y, w, h, title) {
  ctx.fillStyle = '#101c26'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#2e4a5c'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
  if (title) {
    ctx.fillStyle = GOLD; ctx.font = 'bold 15px monospace';
    ctx.fillText(title, x + 12, y + 22);
  }
}
function lines(ctx, list, x, y, size = 14, color = INK, gap = 19) {
  ctx.font = `${size}px monospace`; ctx.fillStyle = color;
  list.forEach((line, i) => ctx.fillText(line, x, y + i * gap));
}
function bar(ctx, x, y, w, value, max, color, label) {
  ctx.fillStyle = DIM; ctx.font = '13px monospace'; ctx.fillText(label, x, y + 4);
  ctx.fillStyle = '#1d2f3d'; ctx.fillRect(x + 74, y - 9, w, 13);
  ctx.fillStyle = color;
  ctx.fillRect(x + 74, y - 9, Math.max(0, Math.min(w, w * value / max)), 13);
  ctx.fillStyle = INK; ctx.fillText(`${value}/${max}`, x + 82 + w, y + 4);
}
function drawMap(ctx, state) {
  const region = state.world.regions[state.region - 1];
  box(ctx, 16, 104, MAP.cols * MAP.cell + 16, MAP.rows * MAP.cell + 16, '');
  ctx.font = 'bold 19px monospace'; ctx.textAlign = 'center';
  for (let y = 0; y < MAP.rows; y += 1) {
    for (let x = 0; x < MAP.cols; x += 1) {
      const tile = region.tiles[y][x];
      const px = MAP.x + x * MAP.cell + MAP.cell / 2;
      const py = MAP.y + y * MAP.cell + 17;
      const dark = tile === TILE.dark && !state.gear.has('torch');
      ctx.fillStyle = dark ? '#241d33' : (TILE_COLORS[tile] || INK);
      ctx.fillText(dark ? '?' : tile, px, py);
    }
  }
  for (const item of region.items) {
    ctx.fillStyle = item.kind === 'quest' ? GOLD : GREEN;
    ctx.fillText(item.glyph, MAP.x + item.x * MAP.cell + MAP.cell / 2, MAP.y + item.y * MAP.cell + 17);
  }
  for (const foe of region.foes) {
    ctx.fillStyle = foe.glyph === 'M' ? RED : '#ff9f6e';
    ctx.fillText(foe.glyph, MAP.x + foe.x * MAP.cell + MAP.cell / 2, MAP.y + foe.y * MAP.cell + 17);
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillText('@', MAP.x + state.x * MAP.cell + MAP.cell / 2, MAP.y + state.y * MAP.cell + 17);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2;
  ctx.strokeRect(MAP.x + state.x * MAP.cell + 1, MAP.y + state.y * MAP.cell + 1, MAP.cell - 2, MAP.cell - 2);
  ctx.textAlign = 'left';
}
function drawHeader(ctx, state) {
  const region = state.world.regions[state.region - 1];
  ctx.fillStyle = '#0b1118'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = GOLD; ctx.font = 'bold 27px monospace';
  ctx.fillText('WHEN THE MOUNTAIN CALLS', 24, 38);
  ctx.fillStyle = INK; ctx.font = '16px monospace';
  ctx.fillText('The Last Watch at Pos Sembilan — an ASCII roguelike', 24, 62);
  ctx.fillStyle = DIM; ctx.font = '14px monospace';
  const pips = Array.from({ length: REGION_COUNT }, (_, i) => (i + 1 === state.region ? `[${i + 1}]` : `${i + 1}`)).join('-');
  ctx.fillText(`Seed ${state.seed}  Regions ${pips}  Turn ${state.turn}`, 24, 86);
  ctx.fillStyle = CYAN; ctx.font = 'bold 16px monospace';
  ctx.fillText(`Region ${state.region}/9 ${region.name} · ${region.altitude} m · standing on ${terrainName(tileAt(region, state.x, state.y))}`, 560, 38);
  ctx.fillStyle = INK; ctx.font = '15px monospace';
  ctx.fillText(`Quest: ${state.world.quest.verb}${state.questDone ? ' — DONE, return west' : ''}`, 560, 62);
  ctx.fillStyle = DIM; ctx.font = '13px monospace';
  ctx.fillText(`${state.world.passChanged ? 'PASS: CHANGED · ' : ''}${state.clueSeen ? `True clue: ${state.world.quest.clue}` : 'True clue: cairn (!) in Region 3.'}`, 560, 86);
}
function drawPanel(ctx, state) {
  const x = 824; const w = 432;
  box(ctx, x, 104, w, 150, 'ADVENTURER @');
  bar(ctx, x + 14, 146, 170, Math.max(0, state.hp), state.maxHp, RED, 'HP');
  bar(ctx, x + 14, 172, 170, state.stamina, 12, GREEN, 'Stamina');
  bar(ctx, x + 14, 198, 170, Math.max(0, state.morale), 10, CYAN, 'Morale');
  lines(ctx, [
    `Potions ${state.potions} [P] drink   Foes down ${state.foesDown}`,
    `Carrying: ${state.carrying ? 'Sun Relic (heavy)' : 'nothing heavy'}`,
  ], x + 14, 228, 13, DIM);
  box(ctx, x, 264, w, 150, 'GEAR — OPENS DANGER, ADDS A VERB');
  const gearLines = GEAR.map((g) => {
    const owned = g.id === 'potion' ? state.potions > 0 : state.gear.has(g.id);
    return `${owned ? '[x]' : '[ ]'} ${g.glyph} ${g.name.padEnd(7)} opens ${g.opens}`;
  });
  lines(ctx, gearLines, x + 14, 306, 13, INK, 16);
  const foe = adjacentFoe(state);
  box(ctx, x, 424, w, 150, state.echoPending ? 'ECHO CALL — CHOOSE' : foe ? `ENCOUNTER: ${foe.name} HP ${foe.hp}/${foe.maxHp}` : 'NEXT DECISION');
  if (state.echoPending) {
    lines(ctx, [
      'The mountain calls your name, in your voice.',
      '[A] Answer: +2 morale, your echo (E) appears',
      '[I] Ignore: -2 morale, call returns in 14 turns',
      '[E] Echo back (Charm/Torch): +3 stamina, safe',
    ], x + 14, 466, 14, GOLD, 22);
  } else if (foe) {
    lines(ctx, [`Intent: ${foeIntent(state, foe)}`], x + 14, 458, 13, RED);
    lines(ctx, encounterChoices(state, foe).map((c) => `[${c.key}] ${c.label}: ${c.detail}`), x + 14, 482, 13, INK, 21);
  } else {
    lines(ctx, [
      'Move: arrows / WASD. Bump a foe = Strike.',
      'Stand beside a foe to see 4 tactical choices.',
      'High ground ^, thorn %, ice *, chasm ~ all matter.',
      state.questDone ? 'Return west (<) through the CHANGED pass.' : 'Go east (>) through 9 regions. Gear first.',
    ], x + 14, 466, 13, DIM, 22);
  }
}
function drawBottom(ctx, state) {
  box(ctx, 16, 500, 792, 108, 'LOG — WHAT JUST HAPPENED');
  lines(ctx, state.log.slice(-4), 30, 538, 14, INK, 19);
  box(ctx, 824, 584, 432, 40, '');
  lines(ctx, [CREDITS], 836, 609, 11, DIM);
  lines(ctx, TILE_LEGEND, 30, 0, 1, '#0b1118', 1);
}
function drawOverlay(ctx, state) {
  if (state.phase === 'play') return;
  ctx.fillStyle = 'rgba(5,10,16,0.88)'; ctx.fillRect(70, 130, 680, 380);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.strokeRect(70, 130, 680, 380);
  ctx.textAlign = 'center';
  if (state.phase === 'title') {
    ctx.fillStyle = GOLD; ctx.font = 'bold 34px monospace';
    ctx.fillText('THE LAST WATCH', 410, 200);
    ctx.fillStyle = INK; ctx.font = '17px monospace';
    const quest = state.world.quest;
    [
      'At 02:47 the radio at Pos Sembilan called your name.',
      'The voice was yours. It said: come up, then go home.',
      '',
      `Seed ${state.seed} · Quest: ${quest.verb}`,
      'Cross 9 seeded regions. Find the true clue (!).',
      'Gear opens danger. Every encounter is a choice:',
      'Strike, Shove into terrain, Brace, or use gear.',
      'Finish the quest, then return through a changed pass.',
      'Death ends the run.',
      '',
      'Press any arrow / WASD to begin.',
    ].forEach((line, i) => ctx.fillText(line, 410, 240 + i * 24));
  } else if (state.phase === 'end' && state.outcome) {
    const o = state.outcome;
    ctx.fillStyle = o.won ? GREEN : RED; ctx.font = 'bold 34px monospace';
    ctx.fillText(o.won ? 'YOU CAME DOWN ALIVE' : 'THE MOUNTAIN KEEPS YOU', 410, 210);
    ctx.fillStyle = INK; ctx.font = '17px monospace';
    [
      o.line, '',
      `Outcome: ${o.won ? 'WIN' : 'DEATH'} · Seed ${state.seed} · Quest ${state.world.quest.verb}`,
      `Turns ${o.turns} · Foes down ${o.foes} · Tactical choices made ${o.choices}`,
      `Gear: ${[...state.gear].join(', ') || 'none'}`,
      `Decisions: ${state.decisions.join(' · ') || 'none'}`,
      '',
      'The radio is silent now. That is the twist:',
      'it only wanted someone to answer, once, and leave.',
      '',
      'Press R for a new seed.',
    ].forEach((line, i) => ctx.fillText(line, 410, 252 + i * 24));
  }
  ctx.textAlign = 'left';
}
export function draw(ctx, state) {
  drawHeader(ctx, state);
  drawMap(ctx, state);
  drawPanel(ctx, state);
  drawBottom(ctx, state);
  // Legend strip under the map, readable when the sheet is shrunk.
  ctx.fillStyle = DIM; ctx.font = '11px monospace';
  ctx.fillText('@ you · b/r/w/g foes · M Beast · E echo · # rock · ^ high · % thorn · * ice · ~ chasm · ! clue · ? false sign', 24, 624);
  drawOverlay(ctx, state);
}
