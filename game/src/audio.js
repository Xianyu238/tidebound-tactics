// Tidebound Tactics — tiny WebAudio synth for UI and combat feedback.
let ctx = null;
export let soundOn = true;
export function toggleSound() { soundOn = !soundOn; return soundOn; }

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null) {
  if (!soundOn) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + dur);
  } catch { /* audio is decoration only */ }
}

export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.06),
  move: () => tone(330, 0.12, 'sine', 0.07, 440),
  hit: () => { tone(180, 0.16, 'square', 0.1, 70); tone(90, 0.2, 'sine', 0.14, 50); },
  miss: () => tone(520, 0.14, 'sine', 0.06, 240),
  heal: () => { tone(523, 0.14, 'sine', 0.08); setTimeout(() => tone(784, 0.18, 'sine', 0.08), 90); },
  blast: () => tone(140, 0.35, 'sawtooth', 0.13, 40),
  death: () => tone(300, 0.4, 'triangle', 0.11, 60),
  phase: () => { tone(440, 0.12, 'triangle', 0.08); setTimeout(() => tone(587, 0.16, 'triangle', 0.08), 110); },
  victory: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.11), i * 150)),
  defeat: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.11), i * 180)),
};
