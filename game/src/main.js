// Tidebound Tactics — input, sidebar UI, animation and phase flow.
import { TILE, CLASSES } from './config.js';
import {
  newGame, reachableTiles, targetsInRange, forecast, attack, useSpecial,
  specialTargets, startPhase, turnOrder, unitAt, terrainAt, stats, dist,
} from './engine.js';
import { planEnemyTurn, enemyOrder } from './ai.js';
import { drawBoard } from './render.js';
import { sfx, toggleSound } from './audio.js';

const $ = id => document.getElementById(id);
const canvas = $('board'), ctx = canvas.getContext('2d');

let state, selected = null, mode = 'move'; // move | attack | special
let hover = null, busy = false;
const view = {
  positions: new Map(), floaters: [], blasts: [],
  projectiles: [], particles: [], flashes: new Map(), confetti: false,
};

function burst(x, y, color, n = 14, speed = 0.55) {
  const now = performance.now();
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = (0.25 + Math.random() * 0.75) * speed;
    view.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.35,
      r: 2.4 + Math.random() * 3.4, color, at: now, life: 620 + Math.random() * 380,
    });
  }
}

function reset(seed = 7) {
  state = newGame(seed);
  selected = null; mode = 'move'; busy = false;
  view.state = state; view.positions.clear(); view.floaters = []; view.blasts = [];
  view.projectiles = []; view.particles = []; view.flashes.clear(); view.confetti = false;
  state.log = ['The reef horde surges onto the shore. Hold the lighthouse!'];
  $('overlay').classList.add('hidden');
  refresh();
}

function reachable() {
  if (!selected || selected.moved || selected.acted || busy) return [];
  return reachableTiles(state, selected);
}
function attackTargets() {
  if (!selected || selected.acted || busy || state.phase !== 'player') return [];
  return targetsInRange(state, selected);
}
function specialList() {
  if (!selected || selected.acted || busy || !stats(selected).special) return [];
  return specialTargets(state, selected);
}

function refresh() {
  view.state = state;
  view.selected = selected;
  view.reachable = mode === 'move' ? reachable() : [];
  view.attackIds = new Set((mode !== 'special' ? attackTargets() : []).map(u => u.id));
  const specials = mode === 'special' ? specialList() : [];
  view.specialIds = new Set(specials.filter(t => t.id).map(u => u.id));
  view.specialTiles = specials.filter(t => !t.id);
  view.hover = hover;
  // red attack-range ring around the selected unit (its strike zone)
  view.attackTiles = [];
  if (selected && !selected.acted && state.phase === 'player' && !state.over && mode !== 'special') {
    const [lo, hi] = stats(selected).range;
    for (let y = 0; y < 9; y++) for (let x = 0; x < 12; x++) {
      const d = Math.abs(x - selected.x) + Math.abs(y - selected.y);
      if (d >= lo && d <= hi) view.attackTiles.push({ x, y });
    }
  }

  const banner = $('phase-banner');
  banner.textContent = state.over
    ? (state.over === 'victory' ? 'VICTORY!' : 'DEFEAT')
    : `${state.phase === 'player' ? 'PLAYER' : 'ENEMY'} PHASE · TURN ${state.turn}`;
  banner.className = 'phase ' + (state.phase === 'player' ? 'player' : 'enemy');

  const crew = state.units.filter(u => u.alive && u.side === 'player');
  const horde = state.units.filter(u => u.alive && u.side === 'enemy');
  $('crew-hp').textContent = `${crew.length} units · ${crew.reduce((s, u) => s + u.hp, 0)} HP`;
  $('horde-hp').textContent = `${horde.length} left · ${horde.reduce((s, u) => s + u.hp, 0)} HP`;
  $('objective').textContent = !horde.length ? 'The shore is safe!'
    : state.wave === 2
      ? `★ WAVE 2 — slay the Reef Tyrant and ${horde.length - 1} remaining raiders!`
      : `Defeat all ${horde.length} reef creatures — beware what rises when the horde breaks…`;

  renderUnitPanel();
  renderOrder();
  $('battle-log').innerHTML = state.log.slice(0, 6).map(l => `<li>${l}</li>`).join('');
  $('btn-end').disabled = busy || state.phase !== 'player' || !!state.over;
  const canAct = selected && !selected.acted && !busy && state.phase === 'player' && !state.over;
  $('btn-attack').disabled = !canAct || !attackTargets().length;
  $('btn-special').disabled = !canAct || !specialList().length;
  $('btn-special').textContent = selected && stats(selected).special
    ? '★ ' + stats(selected).special.name : 'Special';
  $('btn-wait').disabled = !canAct;
}

function renderUnitPanel() {
  const u = hover?.unit || selected;
  if (!u) {
    $('unit-name').textContent = 'Select a unit';
    $('unit-role').textContent = 'Click one of your blue crew on the shore.';
    $('unit-stats').innerHTML = '';
    $('forecast').classList.add('hidden');
    return;
  }
  const c = stats(u);
  $('unit-name').textContent = u.name + (u.level > 1 ? `  ★Lv${u.level}` : '') +
    (u.side === 'enemy' ? '  (enemy)' : '');
  $('unit-role').textContent = c.role + (c.special ? ` · ★ ${c.special.desc}` : '');
  const ratio = Math.max(0, u.hp / u.maxHp * 100);
  $('unit-stats').innerHTML = `
    <div class="hpbar"><i class="${ratio < 35 ? 'low' : ''}" style="width:${ratio}%"></i></div>
    <div class="stat-grid">
      <div class="stat"><b>${Math.max(0, u.hp)}/${u.maxHp}</b><span>HP</span></div>
      <div class="stat"><b>${c.dmg + (u.bonusDmg || 0)}</b><span>Damage</span></div>
      <div class="stat"><b>${c.range[0] === c.range[1] ? c.range[0] : c.range.join('–')}</b><span>Range</span></div>
      <div class="stat"><b>${u.rooted > 0 ? '⚓ 0' : c.move}</b><span>Move</span></div>
    </div>`;
  // damage forecast when hovering an attackable enemy
  const fc = $('forecast');
  if (selected && hover?.unit && hover.unit.side === 'enemy' && attackTargets().includes(hover.unit)) {
    const f = forecast(state, selected, hover.unit);
    fc.innerHTML = `⚔ <b>${selected.name}</b> → <b>${hover.unit.name}</b>: ` +
      `<b>${f.dmg} damage</b>, <b>${f.hit}%</b> to hit` +
      (f.note ? ` (${f.note})` : '') + (f.lethal ? ' · <b>LETHAL!</b>' : '');
    fc.classList.remove('hidden');
  } else if (hover && !hover.unit) {
    const t = terrainAt(hover.x, hover.y);
    fc.innerHTML = `${t.name}${t.cover ? ` · +${t.cover} cover` : ''}${t.cost > 1 && t.passable ? ' · slow going' : ''}`;
    fc.classList.remove('hidden');
  } else fc.classList.add('hidden');
}

function renderOrder() {
  $('turn-order').innerHTML = turnOrder(state).map(u => {
    const done = u.side === state.phase && u.acted;
    const active = selected === u;
    return `<li class="${done ? 'done' : ''} ${active ? 'active' : ''}">
      <span class="dot" style="background:${CLASSES[u.cls].color}"></span>
      ${u.name}${u.level > 1 ? ' ★' + u.level : ''}${done ? ' ✓' : ''}<span class="hp">${Math.max(0, u.hp)} HP · SPD ${stats(u).spd}</span></li>`;
  }).join('');
}

function toast(text) {
  const el = $('toast');
  el.textContent = text;
  el.classList.remove('hidden');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.add('hidden'), 1600);
}

function floatersFrom(events) {
  const now = performance.now();
  for (const e of events) {
    if (e.type === 'damage') {
      view.floaters.push({ x: e.unit.x, y: e.unit.y, text: '-' + e.amount, color: '#fca5a5', at: now });
      view.flashes.set(e.unit.id, now);
      burst(e.unit.x, e.unit.y, '#f87171', 12);
    }
    if (e.type === 'miss') view.floaters.push({ x: e.unit.x, y: e.unit.y, text: 'MISS', color: '#e2e8f0', at: now });
    if (e.type === 'heal') {
      view.floaters.push({ x: e.unit.x, y: e.unit.y, text: '+' + e.amount, color: '#86efac', at: now });
      burst(e.unit.x, e.unit.y, '#4ade80', 12, 0.4);
    }
    if (e.type === 'death') {
      view.floaters.push({ x: e.unit.x, y: e.unit.y, text: 'KO!', color: '#ffd166', at: now });
      burst(e.unit.x, e.unit.y, '#ffd166', 26, 0.8);
      sfx.death();
    }
    if (e.type === 'levelup') {
      view.floaters.push({ x: e.unit.x, y: e.unit.y, text: '★ LEVEL UP!', color: '#ffd166', at: now });
      burst(e.unit.x, e.unit.y, '#ffd166', 22, 0.65);
    }
    if (e.type === 'spawn') {
      burst(e.unit.x, e.unit.y, '#7dd3fc', 20, 0.7);
      if (e.unit.cls === 'tyrant') toast('🌊 WAVE 2 — THE REEF TYRANT RISES!');
    }
    if (e.type === 'blast') { view.blasts.push({ x: e.x, y: e.y, at: now }); sfx.blast(); }
    if (e.type === 'net') view.floaters.push({ x: e.unit.x, y: e.unit.y, text: 'ROOTED ⚓', color: '#7dd3fc', at: now });
    if (e.type === 'shield') view.floaters.push({ x: e.unit.x, y: e.unit.y, text: '🛡+3', color: '#c4b5fd', at: now });
  }
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function animateMove(unit, to) {
  const from = { x: unit.x, y: unit.y };
  const t0 = performance.now(), dur = 320;
  view.positions.set(unit.id, { ...from });
  await new Promise(resolve => {
    const step = now => {
      const k = Math.min(1, (now - t0) / dur);
      const e = 1 - (1 - k) * (1 - k);
      view.positions.set(unit.id, { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e - Math.sin(k * Math.PI) * 0.18 });
      if (k < 1) requestAnimationFrame(step); else resolve();
    };
    requestAnimationFrame(step);
  });
  unit.x = to.x; unit.y = to.y;
  view.positions.delete(unit.id);
}

function select(unit) {
  selected = unit; mode = 'move';
  if (unit) sfx.select();
  refresh();
}

function afterAction() {
  if (state.over) return showEnd();
  const next = state.units.find(u => u.alive && u.side === 'player' && !u.acted);
  select(next || null);
  if (!next) toast('All crew acted — end the phase!');
}

const PROJ_COLORS = { lantern: '#fbbf24', tide: '#2dd4bf', urchin: '#c084fc', gull: '#e2e8f0' };

async function animateStrike(attacker, target) {
  const ranged = stats(attacker).range[1] > 1;
  if (ranged) {
    view.projectiles.push({
      x1: attacker.x, y1: attacker.y, x2: target.x, y2: target.y,
      color: PROJ_COLORS[attacker.cls] || '#fca5a5', at: performance.now(), dur: 380,
    });
    await sleep(380);
  } else {  // melee lunge toward the target and back
    const dx = Math.sign(target.x - attacker.x) * 0.42;
    const dy = Math.sign(target.y - attacker.y) * 0.42;
    const t0 = performance.now();
    await new Promise(resolve => {
      const step = now => {
        const k = Math.min(1, (now - t0) / 300);
        const e = Math.sin(k * Math.PI);
        view.positions.set(attacker.id, { x: attacker.x + dx * e, y: attacker.y + dy * e });
        if (k < 1) requestAnimationFrame(step);
        else { view.positions.delete(attacker.id); resolve(); }
      };
      requestAnimationFrame(step);
    });
  }
}

async function playerAttack(target) {
  busy = true; refresh();
  await animateStrike(selected, target);
  const events = attack(state, selected, target);
  floatersFrom(events);
  if (events.some(e => e.type === 'damage')) sfx.hit(); else sfx.miss();
  await sleep(520);
  busy = false;
  afterAction();
}

async function playerSpecial(target) {
  busy = true; refresh();
  if (selected.cls !== 'guard') {
    view.projectiles.push({
      x1: selected.x, y1: selected.y, x2: target.x, y2: target.y,
      color: { lantern: '#f97316', fisher: '#38bdf8', tide: '#4ade80' }[selected.cls] || '#a855f7',
      at: performance.now(), dur: 400,
    });
    await sleep(400);
  } else burst(selected.x, selected.y, '#c4b5fd', 18, 0.6);
  const events = useSpecial(state, selected, target);
  floatersFrom(events);
  if (selected.cls === 'tide') sfx.heal();
  await sleep(560);
  busy = false;
  afterAction();
}

async function enemyPhase() {
  busy = true; selected = null;
  startPhase(state, 'enemy');
  toast('⚔ ENEMY PHASE');
  sfx.phase(); refresh();
  await sleep(750);
  for (const enemy of enemyOrder(state)) {
    if (!enemy.alive || state.over) break;
    selected = enemy; refresh();
    await sleep(330);
    const plan = planEnemyTurn(state, enemy);
    if (plan.moveTo) { await animateMove(enemy, plan.moveTo); enemy.moved = true; sfx.move(); }
    if (plan.target && plan.target.alive) {
      await animateStrike(enemy, plan.target);
      const events = attack(state, enemy, plan.target);
      floatersFrom(events);
      if (events.some(e => e.type === 'damage')) sfx.hit(); else sfx.miss();
      refresh();
      await sleep(560);
    } else { enemy.acted = true; state.log.unshift(`${enemy.name} advances through the surf.`); }
    refresh();
    if (state.over) break;
    await sleep(220);
  }
  selected = null; busy = false;
  if (state.over) return showEnd();
  startPhase(state, 'player');
  toast(`☀ PLAYER PHASE · TURN ${state.turn}`);
  sfx.phase();
  afterAction();
}

function showEnd() {
  refresh();
  const win = state.over === 'victory';
  $('overlay-title').textContent = win ? '🏆 VICTORY!' : '🌊 DEFEAT';
  $('overlay-text').textContent = win
    ? 'The reef horde retreats into the deep. The lighthouse burns bright tonight.'
    : 'The tide takes the shore… but the lantern can be lit again.';
  $('overlay-stats').innerHTML = `
    <div class="stat"><b>${state.turn}</b><span>Turns</span></div>
    <div class="stat"><b>${state.kills}</b><span>Defeated</span></div>
    <div class="stat"><b>${state.damageDealt}</b><span>Damage dealt</span></div>
    <div class="stat"><b>${state.units.filter(u => u.alive && u.side === 'player').length}/4</b><span>Crew standing</span></div>`;
  $('overlay').classList.remove('hidden');
  view.confetti = win;
  if (win) sfx.victory(); else sfx.defeat();
}

function tileFromEvent(ev) {
  const r = canvas.getBoundingClientRect();
  const x = Math.floor((ev.clientX - r.left) / r.width * canvas.width / TILE);
  const y = Math.floor((ev.clientY - r.top) / r.height * canvas.height / TILE);
  return { x, y, unit: unitAt(state, x, y) };
}

canvas.addEventListener('mousemove', ev => { hover = tileFromEvent(ev); refresh(); });
canvas.addEventListener('mouseleave', () => { hover = null; refresh(); });
canvas.addEventListener('click', async ev => {
  if (busy || state.over || state.phase !== 'player') return;
  const t = tileFromEvent(ev);
  if (mode === 'special' && selected) {
    const target = specialList().find(s => s.x === t.x && s.y === t.y);
    if (target) return playerSpecial(target);
    mode = 'move'; return refresh();
  }
  if (selected && t.unit && attackTargets().includes(t.unit)) return playerAttack(t.unit);
  if (t.unit && t.unit.side === 'player' && !t.unit.acted) return select(t.unit);
  if (selected && !selected.moved && reachable().some(r => r.x === t.x && r.y === t.y)) {
    busy = true; refresh();
    await animateMove(selected, t);
    selected.moved = true; sfx.move(); busy = false;
    if (!attackTargets().length && !specialList().length) toast('No target in range — Wait, or pick another unit.');
    return refresh();
  }
  if (t.unit) { selected = t.unit; mode = 'move'; return refresh(); }
});

$('btn-attack').onclick = () => { mode = 'attack'; toast('Click a red-ringed enemy'); refresh(); };
$('btn-special').onclick = () => {
  if (selected?.cls === 'guard') return playerSpecial(selected);
  mode = 'special'; toast('★ ' + stats(selected).special.name + ' — click a purple target'); refresh();
};
$('btn-wait').onclick = () => { if (selected) { selected.acted = true; state.log.unshift(`${selected.name} holds position.`); afterAction(); } };
$('btn-end').onclick = () => { if (!busy && state.phase === 'player') enemyPhase(); };
$('btn-restart').onclick = () => reset((Math.random() * 1e9) | 0);
$('btn-again').onclick = () => reset((Math.random() * 1e9) | 0);
$('btn-help').onclick = () => $('help').classList.remove('hidden');
$('btn-help-close').onclick = () => $('help').classList.add('hidden');
$('btn-sound').onclick = ev => { ev.target.textContent = 'Sound: ' + (toggleSound() ? 'on' : 'off'); };

document.addEventListener('keydown', ev => {
  if (busy || state.over) return;
  if (ev.key === 'Tab') {
    ev.preventDefault();
    const ready = state.units.filter(u => u.alive && u.side === 'player' && !u.acted);
    if (ready.length) select(ready[(ready.indexOf(selected) + 1) % ready.length]);
  } else if (ev.key === ' ' && state.phase === 'player') { ev.preventDefault(); enemyPhase(); }
  else if (ev.key === 'Escape') { mode = 'move'; refresh(); }
  else if ((ev.key === 'w' || ev.key === 'W') && selected && !selected.acted) $('btn-wait').click();
});

// ---- staged scenes for screenshots (?shot=start|play|battle|end) ----
function stage(name) {
  const by = cls => state.units.find(u => u.cls === cls && u.alive);
  if (name === 'start') {
    select(state.units.find(u => u.cls === 'fisher'));
    toast('Select a unit — blue tiles are its move range');
  } else if (name === 'play') {
    // cover: Wave 2 — the crowned Reef Tyrant rises, lantern lines up the shot
    const pos = { guard: [4, 4], fisher: [5, 2], lantern: [5, 4], tide: [3, 6] };
    for (const [cls, [x, y]] of Object.entries(pos)) { const u = by(cls); u.x = x; u.y = y; }
    const crabs = state.units.filter(u => u.cls === 'crab');
    crabs[0].alive = false; crabs[1].x = 8; crabs[1].y = 6; crabs[1].hp = 15;
    const eels = state.units.filter(u => u.cls === 'eel');
    eels[0].x = 7; eels[0].y = 2; eels[0].hp = 8; eels[1].alive = false;
    by('gull').x = 9; by('gull').y = 3; by('gull').hp = 10;
    by('urchin').x = 8; by('urchin').y = 3; by('urchin').hp = 7;
    by('guard').hp = 24; by('fisher').hp = 19; by('fisher').level = 2; by('fisher').bonusDmg = 2;
    by('lantern').level = 2; by('lantern').bonusDmg = 2;
    // spawn the Tyrant exactly as Wave 2 does
    state.wave = 2; state.kills = 2;
    const tyrant = { ...crabs[0], id: 99, cls: 'tyrant', name: 'Reef Tyrant', x: 7, y: 4,
      hp: 24, maxHp: 30, alive: true, level: 1, bonusDmg: 0, rooted: 0, shield: 0 };
    state.units.push(tyrant);
    state.turn = 6;
    state.log = ['🌊 WAVE 2 — the Reef Tyrant rises from the deep!',
      '★ Net Fisher reaches level 2 (+2 damage)!',
      'Lantern Keeper\'s Flare Burst scorches the reef!',
      'Tide Caller mends Shell Guard for 9 HP.'];
    select(by('lantern'));
    hover = { x: 7, y: 4, unit: tyrant };
    const now = performance.now();
    view.projectiles = [{ x1: 5, y1: 4, x2: 7, y2: 4, color: '#fbbf24', at: now - 1500, dur: 3400 }];
    burst(7, 4, '#7dd3fc', 16, 0.7);
    for (const pt of view.particles) pt.life = 4200;
    toast('🌊 WAVE 2 — THE REEF TYRANT RISES!');
    refresh();
  } else if (name === 'battle') {
    const pos = { guard: [5, 4], fisher: [5, 3], lantern: [4, 5], tide: [4, 6] };
    for (const [cls, [x, y]] of Object.entries(pos)) { const u = by(cls); u.x = x; u.y = y; }
    state.units.filter(u => u.cls === 'crab')[0].hp = 12;
    by('eel').x = 6; by('eel').y = 3; by('eel').hp = 8;
    by('gull').x = 7; by('gull').y = 5; by('urchin').hp = 6;
    by('guard').hp = 21; by('fisher').hp = 15; by('tide').hp = 12;
    state.turn = 5; state.phase = 'enemy';
    state.log = ['Crab Brute slams Shell Guard for 7.', 'Gull Raider dives on Tide Caller!',
      'Lantern Keeper\'s Flare Burst scorches the reef!'];
    selected = state.units.filter(u => u.cls === 'crab')[0];
    const now = performance.now();
    view.floaters = [
      { x: 5, y: 4, text: '-7', color: '#fca5a5', at: now - 150 },
      { x: 4, y: 6, text: 'MISS', color: '#e2e8f0', at: now - 350 },
      { x: 7, y: 4, text: '-5', color: '#ffd166', at: now - 550 },
    ];
    view.blasts = [{ x: 7, y: 4, at: now - 200 }];
    view.projectiles = [{ x1: 8, y1: 4, x2: 5, y2: 4, color: '#c084fc', at: now - 1400, dur: 3200 }];
    burst(5, 4, '#f87171', 14);
    burst(7, 4, '#fbbf24', 18, 0.75);
    for (const pt of view.particles) pt.life = 4200;
    toast('⚔ ENEMY PHASE');
    refresh();
  } else if (name === 'end') {
    for (const u of state.units) if (u.side === 'enemy') u.alive = false;
    state.kills = 9; state.turn = 9; state.damageDealt = 186; state.over = 'victory'; state.wave = 2;
    by('guard').hp = 14; by('fisher').hp = 11; by('lantern').hp = 18; by('tide').hp = 9;
    showEnd();
  }
}

reset(7);
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stage(shot);

function frame(now) {
  view.floaters = view.floaters.filter(f => now - f.at < 1200);
  view.blasts = view.blasts.filter(b => now - b.at < 600);
  view.projectiles = view.projectiles.filter(p => now - p.at < p.dur + 60);
  view.particles = view.particles.filter(p => now - p.at < p.life);
  drawBoard(ctx, view, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
