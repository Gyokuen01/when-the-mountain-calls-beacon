// config.js — every constant the Last Watch is tuned by, in one place.
export const VIEW = { width: 1280, height: 640 };
export const MAP = { cols: 34, rows: 16, cell: 23, x: 24, y: 118 };
export const REGION_COUNT = 9;
export const REGION_NAMES = [
  'Foothill Pines', 'False-Sign Slope', 'Cairn of the True Clue',
  'Thorn Stair', 'Dark Gallery', 'Wind Teeth',
  'Ice Mirror', 'Echo Hollow', 'Pos Sembilan — Summit',
];
export const QUESTS = [
  { id: 'relic', verb: 'Recover the Sun Relic', noun: 'Sun Relic',
    clue: 'The cairn hums warm: the Relic sleeps east, heavy as guilt.',
    done: 'Relic in hand. It is heavy. The pass knows you took it.' },
  { id: 'curse', verb: 'Break the Summit Curse', noun: 'Curse Stone',
    clue: 'The cairn is cold on one side: bring a charm, or pay in blood.',
    done: 'The Curse Stone cracks. Something stops whispering.' },
  { id: 'beast', verb: 'Drive Out the Mountain Beast', noun: 'Mountain Beast',
    clue: 'Claw marks on the cairn: the Beast fears the chasm edge.',
    done: 'The Beast flees into cloud. The summit is quiet — for now.' },
];
export const GEAR = [
  { id: 'torch', glyph: 'T', name: 'Torch', opens: 'dark gallery', verb: 'Flare: blind foe, 2 dmg' },
  { id: 'rope', glyph: 'R', name: 'Rope', opens: 'chasm + river', verb: 'Lash: pull foe 1 tile' },
  { id: 'boots', glyph: 'B', name: 'Boots', opens: 'thorn + ice', verb: 'Kick: shove +1 tile' },
  { id: 'cloak', glyph: 'K', name: 'Cloak', opens: 'wind teeth cold', verb: 'Wrap: brace, +stamina' },
  { id: 'charm', glyph: 'C', name: 'Charm', opens: 'curse runes', verb: 'Echo back: reveal + morale' },
  { id: 'blade', glyph: 'S', name: 'Blade', opens: 'tough hides', verb: 'Strike hits for 4' },
  { id: 'potion', glyph: 'P', name: 'Potion', opens: 'a bad turn', verb: 'Drink +6 HP / throw 3 dmg' },
];
export const TILE = {
  wall: '#', floor: '.', high: '^', thorn: '%', ice: '*', chasm: '~',
  dark: 'd', cold: 'c', rune: 'x', east: '>', west: '<', cairn: '!',
  sign: '?', shortcut: '+', rockfall: 'O', river: '=',
};
export const TILE_LEGEND = [
  '@ you    b/r/w/g foes    M Beast    E echo',
  '# rock   ^ high ground   % thorn    * ice',
  '~ chasm  d dark          c cold     x curse rune',
  '> east   < west          ! true clue ? false sign',
  'T R B K C S P gear        + shortcut O rockfall',
];
export const FOE_TYPES = {
  b: { name: 'cave bat', hp: 3, dmg: 1, speed: 1 },
  r: { name: 'rockrat', hp: 4, dmg: 1, speed: 1 },
  w: { name: 'pass wolf', hp: 6, dmg: 2, speed: 1 },
  g: { name: 'goat wraith', hp: 7, dmg: 2, speed: 1 },
  E: { name: 'your echo', hp: 6, dmg: 2, speed: 1 },
  M: { name: 'Mountain Beast', hp: 14, dmg: 3, speed: 1 },
};
export const ECHO_EVERY = 14;
export const START = { hp: 20, stamina: 10, morale: 5 };
export const CREDITS = 'ASCII art drawn in code; no external assets.';
