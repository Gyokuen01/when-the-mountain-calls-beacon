// shots.js — stages honest, reachable states for the four screenshots.
import { MAP, TILE } from './config.js';
import { makeFoe } from './world.js';

function giveGear(state, ids) {
  for (const id of ids) state.gear.add(id);
}
export function stageShot(state, shot, helpers) {
  state.phase = 'play';
  if (shot === 'cover') {
    state.phase = 'title';
    state.region = 1; state.x = 3; state.y = Math.floor(MAP.rows / 2);
    state.log = ['Seed 7: one quest, nine regions, one @.', 'The mountain called at 02:47. Answer by climbing.'];
    return;
  }
  if (shot === 'fight') {
    // Ordinary encounter, Region 4: wolf beside @, thorn behind the wolf,
    // @ on high ground — all four choices read differently here.
    state.region = 4; state.turn = 41; state.clueSeen = true;
    giveGear(state, ['torch', 'rope', 'boots']);
    state.hp = 16; state.stamina = 8; state.morale = 6; state.potions = 1;
    const region = state.world.regions[3];
    state.x = 15; state.y = 8;
    region.tiles[8][15] = TILE.high;
    region.tiles[8][16] = TILE.floor;
    region.tiles[8][17] = TILE.thorn;
    region.tiles[7][15] = TILE.floor; region.tiles[9][15] = TILE.floor;
    region.foes = [makeFoe('w', 16, 8), makeFoe('r', 21, 5)];
    state.log = [
      'Region 4/9 Thorn Stair: a pass wolf steps in.',
      'You hold high ground (^). Thorn (%) waits behind it.',
      'Choose: strike, shove into thorn, brace, or flare.',
    ];
    state.decisions = ['Read the true clue', 'Took Boots'];
    return;
  }
  if (shot === 'return') {
    state.region = 3; state.turn = 168; state.clueSeen = true;
    giveGear(state, ['torch', 'rope', 'boots', 'cloak', 'charm', 'blade']);
    state.hp = 13; state.stamina = 7; state.morale = 7; state.potions = 1;
    state.carrying = state.world.quest.id === 'relic';
    helpers.completeQuest(state);
    const region = state.world.regions[2];
    state.x = 12; state.y = 8;
    region.tiles[8][12] = TILE.floor;
    region.foes = [makeFoe('w', 19, 6)];
    state.log = [
      'Quest done. ROCKFALL: old path blocked (O).',
      'A shortcut (+) opened; ice melted to river (=).',
      'Beasts migrated down. Return west through it.',
    ];
    state.decisions = ['Echoed back with gear', 'Shoved foe into terrain'];
    return;
  }
  if (shot === 'end') {
    state.region = 1; state.turn = 214; state.clueSeen = true;
    giveGear(state, ['torch', 'rope', 'boots', 'cloak', 'charm', 'blade']);
    state.hp = 11; state.stamina = 6; state.morale = 8;
    state.foesDown = 9; state.choicesMade = 23;
    state.questDone = true; state.world.passChanged = true;
    state.decisions = ['Shoved Beast toward chasm', 'Echoed back', 'Braced, riposted'];
    state.log = ['You left by < in Region 1, alive.', 'The radio at Pos Sembilan is silent now.'];
    helpers.endRun(state, true, 'You came down alive. The last watch is over — you may go home.');
  }
}
