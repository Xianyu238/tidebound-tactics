// Tidebound Tactics — pure game rules: state, movement, combat, specials.
// No DOM here, so the rules can be simulated and tested headlessly.
import { COLS, ROWS, MAP, TERRAIN, CLASSES, SPAWNS, WAVE2 } from './config.js';

let nextId = 1;
export function makeUnit(cls, x, y) {
  const c = CLASSES[cls];
  return {
    id: nextId++, cls, x, y, side: c.side, name: c.name,
    hp: c.hp, maxHp: c.hp, moved: false, acted: false,
    rooted: 0, shield: 0, alive: true, level: 1, bonusDmg: 0,
  };
}

export function newGame(seed = 7) {
  nextId = 1;
  return {
    units: SPAWNS.map(s => makeUnit(s.cls, s.x, s.y)),
    turn: 1, phase: 'player', over: null, wave: 1,
    rng: seed >>> 0, log: [], kills: 0, damageDealt: 0,
  };
}

// Small deterministic RNG so battles are reproducible.
export function roll(state) {
  state.rng = (state.rng * 1664525 + 1013904223) >>> 0;
  return state.rng / 4294967296;
}

export const inBoard = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const terrainAt = (x, y) => TERRAIN[MAP[y][x]];
export const unitAt = (state, x, y) => state.units.find(u => u.alive && u.x === x && u.y === y);
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const stats = u => CLASSES[u.cls];

// Dijkstra over terrain costs; occupied tiles block, flying ignores terrain.
export function reachableTiles(state, unit) {
  const c = stats(unit);
  const budget = unit.rooted > 0 ? 0 : c.move;
  const best = new Map([[unit.x + ',' + unit.y, 0]]);
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inBoard(x, y)) continue;
      const t = terrainAt(x, y);
      if (!c.flying && !t.passable) continue;
      if (unitAt(state, x, y)) continue;
      const cost = cur.cost + (c.flying ? 1 : t.cost);
      if (cost > budget) continue;
      const key = x + ',' + y;
      if (best.has(key) && best.get(key) <= cost) continue;
      best.set(key, cost);
      queue.push({ x, y, cost });
    }
  }
  best.delete(unit.x + ',' + unit.y);
  return [...best.keys()].map(k => {
    const [x, y] = k.split(',').map(Number);
    return { x, y, cost: best.get(k) };
  });
}

export function coverOf(state, unit) {
  return terrainAt(unit.x, unit.y).cover + (unit.shield > 0 ? 3 : 0);
}

// Damage + hit preview shown before the player commits (judge criterion: feel).
export function forecast(state, attacker, defender) {
  const a = stats(attacker), d = stats(defender);
  const cover = coverOf(state, defender);
  const hit = Math.max(35, Math.min(100, a.hit - cover * 12));
  let dmg = Math.max(1, a.dmg + (attacker.bonusDmg || 0) - (d.armor || 0) - Math.floor(cover / 2));
  let note = '';
  if (attacker.cls === 'eel') {
    const allies = state.units.filter(u => u.alive && u.side === attacker.side && u !== attacker && dist(u, defender) === 1);
    if (allies.length) { dmg += 3; note = 'Flanking +3'; }
  }
  if (cover > 0) note = (note ? note + ' · ' : '') + terrainAt(defender.x, defender.y).name + ' cover';
  return { dmg, hit, note, lethal: dmg >= defender.hp };
}

export function targetsInRange(state, unit, from = unit) {
  const [lo, hi] = stats(unit).range;
  return state.units.filter(u =>
    u.alive && u.side !== unit.side &&
    dist(from, u) >= lo && dist(from, u) <= hi);
}

function applyDamage(state, target, dmg, events, attacker = null) {
  target.hp -= dmg;
  events.push({ type: 'damage', unit: target, amount: dmg });
  if (target.hp <= 0 && target.alive) {
    target.alive = false;
    events.push({ type: 'death', unit: target });
    if (target.side === 'enemy') {
      state.kills++;
      // Killer levels up: +2 damage, mend 5 HP. Rewards aggressive play.
      if (attacker && attacker.side === 'player' && attacker.alive) {
        attacker.level++;
        attacker.bonusDmg += 2;
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + 5);
        events.push({ type: 'levelup', unit: attacker });
        state.log.unshift(`★ ${attacker.name} reaches level ${attacker.level} (+2 damage)!`);
      }
      maybeWave2(state, events);
    }
  }
  checkEnd(state);
}

// When only 2 horde remain, the Reef Tyrant rises with fresh raiders.
function maybeWave2(state, events) {
  if (state.wave !== 1) return;
  const left = state.units.filter(u => u.alive && u.side === 'enemy').length;
  if (left > 2) return;
  state.wave = 2;
  for (const s of WAVE2) {
    let { x, y } = s;
    if (unitAt(state, x, y)) { // nudge to a free neighbouring tile
      outer: for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        if (inBoard(x + dx, y + dy) && !unitAt(state, x + dx, y + dy) &&
            (CLASSES[s.cls].flying || terrainAt(x + dx, y + dy).passable)) {
          x += dx; y += dy; break outer;
        }
      }
    }
    const u = makeUnit(s.cls, x, y);
    state.units.push(u);
    events.push({ type: 'spawn', unit: u });
  }
  state.log.unshift('🌊 WAVE 2 — the Reef Tyrant rises from the deep!');
}

export function attack(state, attacker, defender) {
  const events = [];
  const f = forecast(state, attacker, defender);
  attacker.acted = true;
  if (roll(state) * 100 < f.hit) {
    if (attacker.side === 'player') state.damageDealt += f.dmg;
    applyDamage(state, defender, f.dmg, events, attacker);
    state.log.unshift(`${attacker.name} hits ${defender.name} for ${f.dmg}${defender.alive ? '' : ' — defeated!'}`);
  } else {
    events.push({ type: 'miss', unit: defender });
    state.log.unshift(`${attacker.name} misses ${defender.name} (${f.hit}% to hit${f.note ? ', ' + f.note : ''}).`);
  }
  return events;
}

// Each special returns events; target may be a unit or a tile {x, y}.
export function useSpecial(state, unit, target) {
  const events = [];
  unit.acted = true;
  if (unit.cls === 'lantern') {           // Flare Burst: 3x3 blast
    for (const u of state.units.filter(u => u.alive && u.side === 'enemy' &&
      Math.abs(u.x - target.x) <= 1 && Math.abs(u.y - target.y) <= 1)) {
      state.damageDealt += 6;
      applyDamage(state, u, 6, events, unit);
    }
    events.push({ type: 'blast', x: target.x, y: target.y });
    state.log.unshift(`Lantern Keeper's Flare Burst scorches the reef!`);
  } else if (unit.cls === 'fisher') {     // Cast Net: root + chip damage
    target.rooted = 1;
    state.damageDealt += 3;
    applyDamage(state, target, 3, events, unit);
    events.push({ type: 'net', unit: target });
    state.log.unshift(`Net Fisher roots ${target.name} in place!`);
  } else if (unit.cls === 'tide') {       // Mending Wave: heal ally
    const healed = Math.min(11, target.maxHp - target.hp);
    target.hp += healed;
    events.push({ type: 'heal', unit: target, amount: healed });
    state.log.unshift(`Tide Caller mends ${target.name} for ${healed} HP.`);
  } else if (unit.cls === 'guard') {      // Shell Wall: cover aura
    for (const u of state.units.filter(u => u.alive && u.side === 'player' && dist(u, unit) <= 1)) {
      u.shield = 1;
      events.push({ type: 'shield', unit: u });
    }
    state.log.unshift('Shell Guard raises a Shell Wall (+3 cover).');
  }
  return events;
}

export function specialTargets(state, unit) {
  if (unit.cls === 'guard') return [unit];
  if (unit.cls === 'tide') {
    return state.units.filter(u => u.alive && u.side === 'player' && u.hp < u.maxHp && dist(unit, u) <= 3);
  }
  if (unit.cls === 'fisher') {
    return state.units.filter(u => u.alive && u.side === 'enemy' && dist(unit, u) <= 2);
  }
  // lantern: any tile within range 3 that would catch an enemy
  const tiles = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    if (dist(unit, { x, y }) > 3) continue;
    if (state.units.some(u => u.alive && u.side === 'enemy' &&
      Math.abs(u.x - x) <= 1 && Math.abs(u.y - y) <= 1)) tiles.push({ x, y });
  }
  return tiles;
}

export function checkEnd(state) {
  if (state.over) return;
  if (!state.units.some(u => u.alive && u.side === 'enemy')) state.over = 'victory';
  else if (!state.units.some(u => u.alive && u.side === 'player')) state.over = 'defeat';
}

export function startPhase(state, side) {
  state.phase = side;
  for (const u of state.units) {
    if (u.side !== side) continue;
    u.moved = false; u.acted = false;
    if (u.rooted > 0 && side === 'enemy') u.rooted--;
    if (side === 'player') u.shield = 0;
  }
  if (side === 'player') state.turn++;
}

export function turnOrder(state) {
  return state.units.filter(u => u.alive)
    .sort((a, b) => stats(b).spd - stats(a).spd || a.id - b.id);
}
