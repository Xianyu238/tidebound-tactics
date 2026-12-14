// Tidebound Tactics — board, terrain and unit-class definitions (all original).
export const COLS = 12;
export const ROWS = 9;
export const TILE = 65;

// g grass · s sand · ~ shallows · W deep water · R reef rock · K kelp bed · L lighthouse
export const MAP = [
  'gggss~~WWWWW',
  'ggKgs~R~WWWW',
  'ggggss~~~WRW',
  'LggKss~~K~WW',
  'ggggsss~~RWW',
  'ggKggss~~~WW',
  'ggggss~K~~WW',
  'ggsggs~~R~WW',
  'gggss~~WWWWW',
];

export const TERRAIN = {
  g: { name: 'Meadow', cost: 1, cover: 0, passable: true },
  s: { name: 'Sand', cost: 1, cover: 0, passable: true },
  '~': { name: 'Shallows', cost: 2, cover: 1, passable: true },
  W: { name: 'Deep water', cost: 99, cover: 0, passable: false },
  R: { name: 'Reef rock', cost: 2, cover: 2, passable: true },
  K: { name: 'Kelp bed', cost: 2, cover: 2, passable: true },
  L: { name: 'Lighthouse', cost: 99, cover: 0, passable: false },
};

// move = movement points, range = [min, max] attack distance (Manhattan),
// dmg = base damage, hit = base hit %, spd = turn-order speed.
export const CLASSES = {
  lantern: {
    name: 'Lantern Keeper', side: 'player', role: 'Ranged · burns from afar',
    hp: 20, move: 4, range: [2, 3], dmg: 8, hit: 90, spd: 7, color: '#f59e0b',
    special: { name: 'Flare Burst', desc: 'Blast a 3×3 area for 6 damage (range 3).' },
  },
  fisher: {
    name: 'Net Fisher', side: 'player', role: 'Melee · roots prey in his net',
    hp: 28, move: 5, range: [1, 1], dmg: 9, hit: 95, spd: 8, color: '#0ea5e9',
    special: { name: 'Cast Net', desc: 'Root an enemy in place for a turn (range 2, 3 dmg).' },
  },
  tide: {
    name: 'Tide Caller', side: 'player', role: 'Support · heals and pushes',
    hp: 18, move: 4, range: [1, 2], dmg: 6, hit: 90, spd: 6, color: '#2dd4bf',
    special: { name: 'Mending Wave', desc: 'Heal an ally for 11 HP (range 3).' },
  },
  guard: {
    name: 'Shell Guard', side: 'player', role: 'Tank · shields neighbours',
    hp: 36, move: 3, range: [1, 1], dmg: 7, hit: 95, spd: 4, color: '#a78bfa',
    special: { name: 'Shell Wall', desc: 'You and adjacent allies gain +3 cover this round.' },
  },
  crab: {
    name: 'Crab Brute', side: 'enemy', role: 'Armoured melee brute',
    hp: 26, move: 3, range: [1, 1], dmg: 7, hit: 85, spd: 3, color: '#ef4444', armor: 1,
  },
  eel: {
    name: 'Eel Striker', side: 'enemy', role: 'Fast, strikes twice as hard when flanking',
    hp: 14, move: 6, range: [1, 1], dmg: 5, hit: 95, spd: 9, color: '#84cc16',
  },
  gull: {
    name: 'Gull Raider', side: 'enemy', role: 'Flies over water and rocks',
    hp: 13, move: 6, range: [1, 1], dmg: 6, hit: 90, spd: 10, color: '#f8fafc', flying: true,
  },
  urchin: {
    name: 'Urchin Spitter', side: 'enemy', role: 'Spits spines from the shallows',
    hp: 13, move: 3, range: [2, 3], dmg: 5, hit: 85, spd: 5, color: '#c084fc',
  },
  tyrant: {
    name: 'Reef Tyrant', side: 'enemy', role: '★ ELITE · the horde\'s armoured king',
    hp: 30, move: 3, range: [1, 1], dmg: 7, hit: 85, spd: 4, color: '#b91c1c', armor: 2, elite: true,
  },
};

// Second wave: when the horde is nearly broken, its king rises from the deep.
export const WAVE2 = [
  { cls: 'tyrant', x: 8, y: 4 },
  { cls: 'eel', x: 8, y: 2 },
  { cls: 'gull', x: 9, y: 6 },
];

export const SPAWNS = [
  { cls: 'guard', x: 2, y: 4 },
  { cls: 'fisher', x: 2, y: 2 },
  { cls: 'lantern', x: 1, y: 3 },
  { cls: 'tide', x: 1, y: 6 },
  { cls: 'crab', x: 7, y: 4 },
  { cls: 'crab', x: 8, y: 6 },
  { cls: 'eel', x: 7, y: 1 },
  { cls: 'gull', x: 9, y: 2 },
  { cls: 'urchin', x: 8, y: 4 },
  { cls: 'eel', x: 7, y: 7 },
];
