// Tidebound Tactics — enemy AI: advance, pick the best shot, prefer kills
// and wounded targets, and value cover when it cannot attack.
import { reachableTiles, targetsInRange, forecast, terrainAt, dist, stats } from './engine.js';

function scoreShot(state, enemy, from, target) {
  const ghost = { ...enemy, x: from.x, y: from.y };
  const f = forecast(state, ghost, target);
  let score = f.dmg * (f.hit / 100) * 10;
  if (f.lethal) score += 120;
  score += (target.maxHp - target.hp) * 1.5;          // finish the wounded
  if (target.cls === 'tide' || target.cls === 'lantern') score += 18; // hunt support
  score += terrainAt(from.x, from.y).cover * 6;       // prefer cover
  return score;
}

// Returns { moveTo: {x,y}|null, target: unit|null } for one enemy activation.
export function planEnemyTurn(state, enemy) {
  const spots = [{ x: enemy.x, y: enemy.y }, ...reachableTiles(state, enemy)];
  let best = null;
  for (const spot of spots) {
    for (const target of targetsInRange(state, enemy, spot)) {
      const score = scoreShot(state, enemy, spot, target);
      if (!best || score > best.score) best = { score, moveTo: spot, target };
    }
  }
  if (best) {
    const stay = best.moveTo.x === enemy.x && best.moveTo.y === enemy.y;
    return { moveTo: stay ? null : best.moveTo, target: best.target };
  }
  // No shot: advance toward the nearest crew member, favouring cover.
  const foes = state.units.filter(u => u.alive && u.side === 'player');
  let bestSpot = null, bestScore = -Infinity;
  for (const spot of spots) {
    const nearest = Math.min(...foes.map(f => dist(spot, f)));
    const ranged = stats(enemy).range[1] > 1;
    const ideal = ranged ? 3 : 1;
    const score = -Math.abs(nearest - ideal) * 10 + terrainAt(spot.x, spot.y).cover * 5;
    if (score > bestScore) { bestScore = score; bestSpot = spot; }
  }
  const stay = !bestSpot || (bestSpot.x === enemy.x && bestSpot.y === enemy.y);
  return { moveTo: stay ? null : bestSpot, target: null };
}

export function enemyOrder(state) {
  return state.units
    .filter(u => u.alive && u.side === 'enemy')
    .sort((a, b) => stats(b).spd - stats(a).spd);
}
