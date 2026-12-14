// Tidebound Tactics — canvas renderer: sunlit shore, readable grid,
// distinct unit silhouettes, range overlays that never hide the board.
import { COLS, ROWS, TILE, MAP, CLASSES } from './config.js';

const TILE_COLORS = {
  g: ['#86d154', '#79c248'], s: ['#f6da9c', '#efcd85'], '~': ['#63d2e2', '#4fb9cc'],
  W: ['#1f86c2', '#155e8f'], R: ['#a7b4be', '#8b98a3'], K: ['#46b893', '#2f9673'],
  L: ['#dbe5ee', '#b6c2cf'],
};
const TILE_DARK = { g: '#5da83a', s: '#dfb96e', '~': '#35a3ba', W: '#0f4d78', R: '#77858f', K: '#247a5c', L: '#9fb0bf' };

// Deterministic per-tile decoration so the shore looks hand-scattered.
function scatter(x, y, n) {
  let h = (x * 374761393 + y * 668265263 + n * 2246822519) >>> 0;
  h = (h ^ (h >> 13)) * 1274126177 >>> 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

function drawTerrain(ctx, time) {
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const ch = MAP[y][x], px = x * TILE, py = y * TILE;
    const grad = ctx.createLinearGradient(px, py, px + TILE * 0.4, py + TILE);
    grad.addColorStop(0, TILE_COLORS[ch][(x + y) % 2]);
    grad.addColorStop(1, TILE_DARK[ch]);
    ctx.fillStyle = grad;
    ctx.fillRect(px, py, TILE, TILE);
    // sunlit top edge gives every tile a soft bevel
    ctx.fillStyle = 'rgba(255,255,255,.16)';
    ctx.fillRect(px, py, TILE, 3);
    if (ch === 'g') {                       // meadow patches, tufts, flowers, bushes
      ctx.fillStyle = 'rgba(56,128,44,.35)';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(px + 12 + scatter(x, y, i + 20) * 42, py + 12 + scatter(y, x, i + 20) * 42,
          13 + scatter(x, y, i + 30) * 10, 7, scatter(x, y, i) * 3, 0, 7);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(38,96,34,.6)'; ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const gx = px + 7 + scatter(x, y, i) * 50, gy = py + 14 + scatter(y, x, i) * 44;
        ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 9);
        ctx.moveTo(gx + 4, gy); ctx.lineTo(gx + 7, gy - 10);
        ctx.moveTo(gx + 2, gy); ctx.lineTo(gx + 2, gy - 11); ctx.stroke();
      }
      if (scatter(x, y, 9) > 0.55) {        // flower cluster
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = ['#fff7ae', '#ffd1e8', '#ffffff'][i % 3];
          ctx.beginPath();
          ctx.arc(px + 12 + scatter(x, y, 40 + i) * 42, py + 12 + scatter(y, x, 40 + i) * 42, 2.8, 0, 7);
          ctx.fill();
        }
      }
      if (scatter(x, y, 11) > 0.78) {       // round bush with berries
        const bx = px + 18 + scatter(x, y, 12) * 28, by = py + 20 + scatter(y, x, 12) * 26;
        ctx.fillStyle = 'rgba(0,0,0,.18)';
        ctx.beginPath(); ctx.ellipse(bx, by + 11, 15, 5, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#2f7d3a';
        ctx.beginPath(); ctx.arc(bx - 8, by + 3, 10, 0, 7); ctx.arc(bx + 8, by + 3, 10, 0, 7);
        ctx.arc(bx, by - 5, 12, 0, 7); ctx.fill();
        ctx.fillStyle = '#57b368';
        ctx.beginPath(); ctx.arc(bx - 4, by - 8, 7, 0, 7); ctx.fill();
        ctx.fillStyle = '#ff8fab';
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc(bx - 9 + scatter(x, y, 50 + i) * 18, by - 8 + scatter(y, x, 50 + i) * 13, 2, 0, 7);
          ctx.fill();
        }
      }
    } else if (ch === 's') {                // sand ripples + shells
      ctx.strokeStyle = 'rgba(190,150,80,.5)'; ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const sy = py + 14 + i * 18 + scatter(x, y, i) * 6;
        ctx.beginPath(); ctx.arc(px + 16 + i * 16, sy, 9, 0.2, Math.PI - 0.2); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(170,125,60,.55)';   // speckles
      for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        ctx.arc(px + 6 + scatter(x, y, 60 + i) * 53, py + 6 + scatter(y, x, 60 + i) * 53, 1.4, 0, 7);
        ctx.fill();
      }
      if (scatter(x, y, 13) > 0.7) {            // starfish
        const sx = px + 16 + scatter(x, y, 14) * 34, sy = py + 16 + scatter(y, x, 14) * 34;
        ctx.fillStyle = '#fb923c'; ctx.save(); ctx.translate(sx, sy);
        ctx.rotate(scatter(x, y, 15) * 3);
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2, r = i % 2 ? 3.5 : 8;
          ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath(); ctx.fill(); ctx.restore();
      }
    } else if (ch === '~' || ch === 'W') {  // animated wavelets
      ctx.strokeStyle = ch === 'W' ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.6)';
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 3; i++) {
        const wy = py + 14 + i * 20, off = Math.sin(time / 700 + x + i * 2) * 4;
        ctx.beginPath();
        ctx.arc(px + 16 + off, wy, 8, Math.PI * 1.05, Math.PI * 1.95);
        ctx.arc(px + 42 + off, wy, 8, Math.PI * 1.05, Math.PI * 1.95);
        ctx.stroke();
      }
      // twinkling sun sparkles on the water
      for (let i = 0; i < 3; i++) {
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(time / 900 + scatter(x, y, 70 + i) * 9));
        ctx.fillStyle = `rgba(255,255,255,${0.75 * tw})`;
        const sx = px + 9 + scatter(x, y, 70 + i) * 47, sy = py + 9 + scatter(y, x, 70 + i) * 47;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 4); ctx.lineTo(sx + 1.6, sy - 1.6); ctx.lineTo(sx + 4, sy);
        ctx.lineTo(sx + 1.6, sy + 1.6); ctx.lineTo(sx, sy + 4); ctx.lineTo(sx - 1.6, sy + 1.6);
        ctx.lineTo(sx - 4, sy); ctx.lineTo(sx - 1.6, sy - 1.6);
        ctx.closePath(); ctx.fill();
      }
      if (ch === 'W' && scatter(x, y, 3) > 0.62) {  // dark reef shadow below
        ctx.fillStyle = 'rgba(6,50,80,.35)';
        ctx.beginPath();
        ctx.ellipse(px + 18 + scatter(x, y, 4) * 30, py + 20 + scatter(y, x, 4) * 28, 15, 8, 0.6, 0, 7);
        ctx.fill();
      }
    } else if (ch === 'R') {                // reef rock cluster, shaded facets
      ctx.fillStyle = 'rgba(0,0,0,.2)';
      ctx.beginPath(); ctx.ellipse(px + 33, py + 52, 26, 7, 0, 0, 7); ctx.fill();
      for (const [ox, oy, r] of [[22, 42, 16], [43, 32, 13], [35, 50, 11]]) {
        const rg = ctx.createLinearGradient(px + ox - r, py + oy - r, px + ox + r, py + oy);
        rg.addColorStop(0, '#c3ced6'); rg.addColorStop(0.55, '#8b98a3'); rg.addColorStop(1, '#5f6d78');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.moveTo(px + ox - r, py + oy);
        ctx.lineTo(px + ox - r * 0.45, py + oy - r * 0.95);
        ctx.lineTo(px + ox + r * 0.3, py + oy - r * 1.1);
        ctx.lineTo(px + ox + r, py + oy - r * 0.35);
        ctx.lineTo(px + ox + r * 0.8, py + oy);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(40,55,68,.45)'; ctx.lineWidth = 1.4; ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,.65)';
      ctx.beginPath(); ctx.arc(px + 17, py + 30, 3.6, 0, 7); ctx.fill();
      ctx.fillStyle = '#fda4af';            // coral dots
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(px + 14 + scatter(x, y, 80 + i) * 38, py + 38 + scatter(y, x, 80 + i) * 16, 2.4, 0, 7);
        ctx.fill();
      }
    } else if (ch === 'K') {                // kelp fronds swaying
      ctx.strokeStyle = '#146c50'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const kx = px + 12 + i * 14, sway = Math.sin(time / 600 + x * 2 + i) * 5;
        ctx.beginPath(); ctx.moveTo(kx, py + TILE - 6);
        ctx.quadraticCurveTo(kx + sway, py + 34, kx - sway, py + 12); ctx.stroke();
        ctx.fillStyle = 'rgba(52,211,153,.8)';    // small leaves hugging the frond
        for (let j = 0; j < 3; j++) {
          const ly = py + 48 - j * 14, lx = kx + sway * (j - 1) * 0.6;
          ctx.save(); ctx.translate(lx, ly); ctx.rotate((j % 2 ? -1.15 : -0.45) + sway * 0.03);
          ctx.beginPath(); ctx.ellipse(4.5, 0, 5, 2.4, 0, 0, 7); ctx.fill(); ctx.restore();
        }
      }
      ctx.lineCap = 'butt';
    } else if (ch === 'L') {                // the lighthouse
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(px + 22, py + 16, 21, 44);
      ctx.fillStyle = '#e11d48'; ctx.fillRect(px + 22, py + 26, 21, 10); ctx.fillRect(px + 22, py + 46, 21, 10);
      ctx.fillStyle = '#334155'; ctx.beginPath();
      ctx.moveTo(px + 18, py + 16); ctx.lineTo(px + 32, py + 4); ctx.lineTo(px + 47, py + 16); ctx.fill();
      const glow = 0.55 + Math.sin(time / 500) * 0.25;
      ctx.fillStyle = `rgba(255,240,170,${glow})`;
      ctx.beginPath(); ctx.arc(px + 32, py + 13, 10, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff7cc'; ctx.beginPath(); ctx.arc(px + 32, py + 13, 4.5, 0, 7); ctx.fill();
    }
  }
  // animated shoreline foam wherever land meets water
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    if (!'gsLK'.includes(MAP[y][x])) continue;
    const px = x * TILE, py = y * TILE;
    const edges = [
      [x + 1, y, px + TILE, py, px + TILE, py + TILE],
      [x - 1, y, px, py, px, py + TILE],
      [x, y + 1, px, py + TILE, px + TILE, py + TILE],
      [x, y - 1, px, py, px + TILE, py],
    ];
    for (const [nx, ny, x1, y1, x2, y2] of edges) {
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || !'~W'.includes(MAP[ny][nx])) continue;
      const lap = 2.5 + Math.sin(time / 650 + x * 1.3 + y) * 1.6;
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = lap;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = lap + 3.5;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
  }
  // lighthouse light beam sweeping the shore
  ctx.save();
  ctx.translate(TILE / 2, 3 * TILE + 13);
  const beamA = Math.sin(time / 2600) * 0.5 - 0.15;
  ctx.rotate(beamA);
  const beam = ctx.createLinearGradient(0, 0, 340, 0);
  beam.addColorStop(0, 'rgba(255,242,180,.34)');
  beam.addColorStop(1, 'rgba(255,242,180,0)');
  ctx.fillStyle = beam;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(340, -52); ctx.lineTo(340, 52); ctx.closePath(); ctx.fill();
  ctx.restore();
  // grid
  ctx.strokeStyle = 'rgba(8,47,73,.22)'; ctx.lineWidth = 1;
  for (let x = 0; x <= COLS; x++) { ctx.beginPath(); ctx.moveTo(x * TILE, 0); ctx.lineTo(x * TILE, ROWS * TILE); ctx.stroke(); }
  for (let y = 0; y <= ROWS; y++) { ctx.beginPath(); ctx.moveTo(0, y * TILE); ctx.lineTo(COLS * TILE, y * TILE); ctx.stroke(); }
}

function drawHighlights(ctx, view, time) {
  const pulse = 0.5 + Math.sin(time / 260) * 0.18;
  // attack-range ring: every tile the selected unit can strike
  for (const t of view.attackTiles || []) {
    ctx.fillStyle = `rgba(239,68,68,${0.1 + 0.07 * pulse})`;
    ctx.fillRect(t.x * TILE + 2, t.y * TILE + 2, TILE - 4, TILE - 4);
    ctx.strokeStyle = 'rgba(252,165,165,.75)'; ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 4]); ctx.lineDashOffset = -time / 60;
    ctx.strokeRect(t.x * TILE + 3, t.y * TILE + 3, TILE - 6, TILE - 6);
    ctx.setLineDash([]);
  }
  for (const t of view.reachable || []) {
    ctx.fillStyle = `rgba(37,99,235,${0.34 * pulse + 0.16})`;
    ctx.fillRect(t.x * TILE + 2, t.y * TILE + 2, TILE - 4, TILE - 4);
    ctx.strokeStyle = 'rgba(147,197,253,.95)'; ctx.lineWidth = 2;
    ctx.strokeRect(t.x * TILE + 3, t.y * TILE + 3, TILE - 6, TILE - 6);
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.beginPath(); ctx.arc(t.x * TILE + TILE / 2, t.y * TILE + TILE / 2, 4, 0, 7); ctx.fill();
  }
  for (const t of view.specialTiles || []) {
    ctx.fillStyle = `rgba(168,85,247,${0.3 * pulse + 0.14})`;
    ctx.fillRect(t.x * TILE + 2, t.y * TILE + 2, TILE - 4, TILE - 4);
    ctx.strokeStyle = 'rgba(216,180,254,.95)'; ctx.lineWidth = 2;
    ctx.strokeRect(t.x * TILE + 3, t.y * TILE + 3, TILE - 6, TILE - 6);
  }
  if (view.hover && view.reachable?.some(t => t.x === view.hover.x && t.y === view.hover.y)) {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    ctx.strokeRect(view.hover.x * TILE + 2, view.hover.y * TILE + 2, TILE - 4, TILE - 4);
  }
  if (view.selected) {
    const s = view.selected;
    const cx = s.x * TILE + TILE / 2, cy = s.y * TILE + TILE / 2 - 3;
    const glow = ctx.createRadialGradient(cx, cy, 6, cx, cy, 46);
    glow.addColorStop(0, 'rgba(255,209,102,.55)');
    glow.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(cx, cy, 46, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, 28 + Math.sin(time / 200) * 2, 0, 7); ctx.stroke();
    // bouncing chevron above the active unit
    const by = cy - 44 + Math.sin(time / 240) * 3.5;
    ctx.fillStyle = '#ffd166'; ctx.strokeStyle = 'rgba(120,70,0,.8)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx, by + 9); ctx.lineTo(cx - 9, by - 4); ctx.lineTo(cx + 9, by - 4);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}

// One distinct silhouette per class, drawn with paths (no image assets).
function drawSymbol(ctx, cls, cx, cy, s) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (cls === 'lantern') {
    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 17);
    halo.addColorStop(0, 'rgba(255,223,107,.85)'); halo.addColorStop(1, 'rgba(255,223,107,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, 17, 0, 7); ctx.fill();
    ctx.fillStyle = '#92400e'; ctx.strokeStyle = '#451a03';
    ctx.beginPath(); ctx.moveTo(-9, -10); ctx.lineTo(9, -10); ctx.lineTo(6, -15); ctx.lineTo(-6, -15);
    ctx.closePath(); ctx.fill(); ctx.stroke();                    // cap
    ctx.fillStyle = '#ffdf6b'; ctx.fillRect(-7.5, -10, 15, 20);   // glass
    ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 2.4; ctx.strokeRect(-7.5, -10, 15, 20);
    ctx.fillStyle = '#fff7cc'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill();
    ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(0, 1, 3, 0, 7); ctx.fill();  // flame
    ctx.fillStyle = '#92400e'; ctx.fillRect(-9, 10, 18, 4);       // base
  } else if (cls === 'fisher') {
    ctx.fillStyle = 'rgba(125,211,252,.5)';
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.fill();
    ctx.strokeStyle = '#075985'; ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.stroke();
    ctx.lineWidth = 1.7; ctx.strokeStyle = '#0369a1';
    for (const o of [-8, -4, 0, 4, 8]) {
      ctx.beginPath(); ctx.moveTo(o, -12); ctx.lineTo(o, 12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-12, o); ctx.lineTo(12, o); ctx.stroke();
    }
    ctx.fillStyle = '#f97316';                                     // cork floats
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(Math.cos(a) * 13, Math.sin(a) * 13, 2.6, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#0c4a6e'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, 7); ctx.fill();
  } else if (cls === 'tide') {
    const rows = [['#0d9488', -8], ['#14b8a6', 0], ['#2dd4bf', 8]];
    for (const [col, oy] of rows) {
      ctx.fillStyle = col; ctx.strokeStyle = '#065f46'; ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-14, oy + 5);
      ctx.arc(-7, oy + 5, 7, Math.PI, 0);
      ctx.arc(7, oy + 5, 7, Math.PI, 0);
      ctx.lineTo(14, oy + 7); ctx.lineTo(-14, oy + 7);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = '#ecfeff';
    ctx.beginPath(); ctx.arc(0, -13, 3.4, 0, 7); ctx.fill();       // pearl drop
    ctx.strokeStyle = '#0d9488'; ctx.lineWidth = 1.6; ctx.stroke();
  } else if (cls === 'guard') {
    const shellG = ctx.createLinearGradient(0, -14, 0, 14);
    shellG.addColorStop(0, '#f5f3ff'); shellG.addColorStop(0.6, '#ddd6fe'); shellG.addColorStop(1, '#a78bfa');
    ctx.fillStyle = shellG; ctx.strokeStyle = '#5b21b6';
    ctx.beginPath(); ctx.moveTo(0, 13);
    for (let i = 0; i <= 6; i++) {
      const a = Math.PI + (i / 6) * Math.PI;
      ctx.lineTo(Math.cos(a) * 14, 13 + Math.sin(a) * 24);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 1.6;
    for (const a of [0.25, 0.5, 0.75]) {
      ctx.beginPath(); ctx.moveTo(0, 13);
      ctx.lineTo(Math.cos(Math.PI + a * Math.PI) * 14, 13 - Math.sin(a * Math.PI) * 24); ctx.stroke();
    }
  } else if (cls === 'tyrant') {          // the Reef Tyrant: crowned war-crab
    ctx.fillStyle = '#991b1b'; ctx.strokeStyle = '#450a0a'; ctx.lineWidth = 2.6;
    for (const m of [-1, 1]) {            // spiked legs
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(m * 10, 4 + i * 4); ctx.lineTo(m * 19, 9 + i * 4); ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(m * 16, -8, 7.5, 0, 7); ctx.fill(); ctx.stroke();  // claws
      ctx.fillStyle = '#fca5a5';
      ctx.beginPath(); ctx.arc(m * 18, -11, 3, 0, 7); ctx.fill();
      ctx.fillStyle = '#991b1b';
    }
    const shell = ctx.createLinearGradient(0, -12, 0, 12);
    shell.addColorStop(0, '#ef4444'); shell.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = shell;
    ctx.beginPath(); ctx.ellipse(0, 2, 14, 10.5, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(69,10,10,.7)'; ctx.lineWidth = 1.8;   // shell plates
    for (const o of [-7, 0, 7]) {
      ctx.beginPath(); ctx.arc(o, 3, 6.5, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    }
    ctx.fillStyle = '#ffd166'; ctx.strokeStyle = '#92400e'; ctx.lineWidth = 1.6;  // crown
    ctx.beginPath();
    ctx.moveTo(-8, -11); ctx.lineTo(-8, -18); ctx.lineTo(-4, -13); ctx.lineTo(0, -20);
    ctx.lineTo(4, -13); ctx.lineTo(8, -18); ctx.lineTo(8, -11); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-4.5, -2, 2.8, 0, 7); ctx.arc(4.5, -2, 2.8, 0, 7); ctx.fill();
    ctx.fillStyle = '#450a0a';
    ctx.beginPath(); ctx.arc(-4.5, -2, 1.4, 0, 7); ctx.arc(4.5, -2, 1.4, 0, 7); ctx.fill();
  } else if (cls === 'crab') {
    ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#7f1d1d';
    ctx.beginPath(); ctx.ellipse(0, 3, 12, 8, 0, 0, 7); ctx.fill(); ctx.stroke();
    for (const m of [-1, 1]) {
      ctx.beginPath(); ctx.arc(m * 15, -7, 6, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(m * 10, 8); ctx.lineTo(m * 17, 14); ctx.stroke();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-4, -3, 2.4, 0, 7); ctx.arc(4, -3, 2.4, 0, 7); ctx.fill();
  } else if (cls === 'eel') {
    ctx.strokeStyle = '#3f6212'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-13, 8);
    ctx.bezierCurveTo(-4, -10, 4, 10, 12, -8); ctx.stroke();
    ctx.fillStyle = '#365314'; ctx.beginPath(); ctx.arc(13, -9, 4.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(14.5, -10, 1.6, 0, 7); ctx.fill();
  } else if (cls === 'gull') {
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(-8, 2, 9, Math.PI * 1.05, Math.PI * 1.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(8, 2, 9, Math.PI * 1.1, Math.PI * 1.95); ctx.stroke();
    ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#475569'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 4, 6, 8, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(-3, 16); ctx.lineTo(3, 16); ctx.fill();
  } else if (cls === 'urchin') {
    ctx.strokeStyle = '#581c87'; ctx.lineWidth = 3;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
      ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); ctx.stroke();
    }
    ctx.fillStyle = '#7e22ce'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#f5d0fe'; ctx.beginPath(); ctx.arc(-2.5, -2.5, 2, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawUnit(ctx, unit, view, time) {
  const pos = view.positions?.get(unit.id) || unit;
  const cx = pos.x * TILE + TILE / 2, cy = pos.y * TILE + TILE / 2 - 3;
  const c = CLASSES[unit.cls];
  const spent = unit.side === 'player' && view.state.phase === 'player' && unit.acted;
  const R = c.elite ? 28 : 24;             // elites loom larger
  ctx.save();
  if (spent) ctx.globalAlpha = 0.55;
  // soft shadow + glossy team disc
  ctx.fillStyle = 'rgba(0,0,0,.3)';
  ctx.beginPath(); ctx.ellipse(cx, cy + R, R - 3, 6.5, 0, 0, 7); ctx.fill();
  const disc = ctx.createLinearGradient(cx, cy - R, cx, cy + R);
  if (unit.side === 'player') { disc.addColorStop(0, '#60a5fa'); disc.addColorStop(1, '#1d4ed8'); }
  else { disc.addColorStop(0, '#f87171'); disc.addColorStop(1, '#991b1b'); }
  ctx.fillStyle = disc;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
  ctx.strokeStyle = c.elite ? '#ffd166' : 'rgba(255,255,255,.85)';
  ctx.lineWidth = c.elite ? 3.4 : 2.2;
  ctx.beginPath(); ctx.arc(cx, cy, R - 1, 0, 7); ctx.stroke();
  const face = ctx.createRadialGradient(cx - 6, cy - 8, 4, cx, cy, R - 3);
  face.addColorStop(0, '#fffdf4'); face.addColorStop(1, '#fdeec9');
  ctx.fillStyle = face;
  ctx.beginPath(); ctx.arc(cx, cy, R - 3.5, 0, 7); ctx.fill();
  ctx.strokeStyle = c.color; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, R - 3.5, 0, 7); ctx.stroke();
  const bob = Math.sin(time / 480 + unit.id * 1.7) * 1.6;
  drawSymbol(ctx, unit.cls, cx, cy + bob, c.elite ? 1.12 : 1.05);
  // hit flash
  const flashAt = view.flashes?.get(unit.id);
  if (flashAt && time - flashAt < 260) {
    ctx.globalAlpha = 0.75 * (1 - (time - flashAt) / 260);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  // level stars under the disc
  if (unit.level > 1) {
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(90,50,0,.9)'; ctx.lineWidth = 3;
    const stars = '★'.repeat(Math.min(4, unit.level - 1));
    ctx.strokeText(stars, cx, cy - R - 4);
    ctx.fillText(stars, cx, cy - R - 4);
  }

  // status pips: rooted / shielded
  ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
  if (unit.rooted > 0) { ctx.fillStyle = '#075985'; ctx.fillText('⚓', cx - 20, cy - 16); }
  if (unit.shield > 0) { ctx.fillStyle = '#5b21b6'; ctx.fillText('🛡', cx + 20, cy - 16); }

  // HP bar with numbers
  const w = 46, ratio = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = 'rgba(4,24,38,.78)';
  ctx.beginPath(); ctx.roundRect(cx - w / 2 - 2, cy + R + 1, w + 4, 13, 4); ctx.fill();
  ctx.fillStyle = ratio > 0.5 ? '#4ade80' : ratio > 0.25 ? '#fbbf24' : '#f87171';
  if (ratio > 0) { ctx.beginPath(); ctx.roundRect(cx - w / 2, cy + R + 3, w * ratio, 9, 3); ctx.fill(); }
  ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif';
  ctx.fillText(`${Math.max(0, unit.hp)}/${unit.maxHp}`, cx, cy + R + 11.5);

  // attackable ring
  if (view.attackIds?.has(unit.id) || view.specialIds?.has(unit.id)) {
    const col = view.attackIds?.has(unit.id) ? '#ef4444' : '#a855f7';
    ctx.strokeStyle = col; ctx.lineWidth = 3.5;
    ctx.setLineDash([7, 5]); ctx.lineDashOffset = -time / 40;
    ctx.beginPath(); ctx.arc(cx, cy, R + 5, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(cx, cy - R - 16); ctx.lineTo(cx - 7, cy - R - 26); ctx.lineTo(cx + 7, cy - R - 26);
    ctx.fill();
  }
}

export function drawBoard(ctx, view, time) {
  drawTerrain(ctx, time);
  drawHighlights(ctx, view, time);
  // projectiles arc from attacker to target with a glowing trail
  for (const p of view.projectiles || []) {
    const k = Math.min(1, (time - p.at) / p.dur);
    const x = (p.x1 + (p.x2 - p.x1) * k) * TILE + TILE / 2;
    const y = (p.y1 + (p.y2 - p.y1) * k - Math.sin(k * Math.PI) * 0.55) * TILE + TILE / 2 - 6;
    for (let i = 1; i <= 5; i++) {
      const kk = Math.max(0, k - i * 0.045);
      const tx = (p.x1 + (p.x2 - p.x1) * kk) * TILE + TILE / 2;
      const ty = (p.y1 + (p.y2 - p.y1) * kk - Math.sin(kk * Math.PI) * 0.55) * TILE + TILE / 2 - 6;
      ctx.fillStyle = p.color + Math.round(140 - i * 24).toString(16).padStart(2, '0');
      ctx.beginPath(); ctx.arc(tx, ty, 6 - i * 0.8, 0, 7); ctx.fill();
    }
    const core = ctx.createRadialGradient(x, y, 1, x, y, 11);
    core.addColorStop(0, '#ffffff'); core.addColorStop(0.4, p.color); core.addColorStop(1, p.color + '00');
    ctx.fillStyle = core;
    ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill();
  }
  const units = view.state.units.filter(u => u.alive)
    .sort((a, b) => a.y - b.y);
  for (const u of units) drawUnit(ctx, u, view, time);

  for (const fx of view.blasts || []) {
    const age = (time - fx.at) / 550;
    if (age > 1) continue;
    ctx.fillStyle = `rgba(255,${170 - age * 80},40,${0.55 * (1 - age)})`;
    ctx.beginPath();
    ctx.arc(fx.x * TILE + TILE / 2, fx.y * TILE + TILE / 2, 30 + age * 75, 0, 7);
    ctx.fill();
  }
  // burst particles (hits, heals, deaths, level-ups, spawns)
  for (const pt of view.particles || []) {
    const age = (time - pt.at) / pt.life;
    if (age > 1) continue;
    const x = pt.x * TILE + TILE / 2 + pt.vx * age * TILE;
    const y = pt.y * TILE + TILE / 2 - 6 + pt.vy * age * TILE + age * age * 34;
    ctx.globalAlpha = 1 - age;
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(x, y, pt.r * (1 - age * 0.5), 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // victory confetti rain
  if (view.confetti) {
    const cols = ['#ffd166', '#38bdf8', '#f472b6', '#4ade80', '#a78bfa'];
    for (let i = 0; i < 90; i++) {
      const seed = scatter(i, 7, 3), speed = 0.05 + scatter(i, 9, 4) * 0.09;
      const y = ((seed + time * speed / 1000) % 1.15) * ROWS * TILE;
      const x = scatter(i, 5, 6) * COLS * TILE + Math.sin(time / 500 + i) * 16;
      ctx.save(); ctx.translate(x, y); ctx.rotate(time / 300 + i * 1.7);
      ctx.fillStyle = cols[i % cols.length];
      ctx.fillRect(-4, -2.5, 8, 5);
      ctx.restore();
    }
  }
  // soft vignette to focus the board
  const vg = ctx.createRadialGradient(COLS * TILE / 2, ROWS * TILE / 2, ROWS * TILE * 0.42,
    COLS * TILE / 2, ROWS * TILE / 2, COLS * TILE * 0.72);
  vg.addColorStop(0, 'rgba(4,24,38,0)');
  vg.addColorStop(1, 'rgba(4,24,38,.28)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, COLS * TILE, ROWS * TILE);
  // floating combat text
  ctx.textAlign = 'center';
  for (const f of view.floaters || []) {
    const age = (time - f.at) / 1100;
    if (age > 1) continue;
    ctx.globalAlpha = 1 - age * age;
    ctx.font = '900 24px sans-serif';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(4,24,38,.85)';
    const y = f.y * TILE + 18 - age * 42;
    ctx.strokeText(f.text, f.x * TILE + TILE / 2, y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x * TILE + TILE / 2, y);
    ctx.globalAlpha = 1;
  }
}
