// sound-synth.js — tiny WebAudio synth: clicks, card plays, hits, win/lose stings.
let ctx = null, muted = false;
export const isMuted = () => muted;
export function toggleMute() { muted = !muted; return muted; }
function tone(freq, dur = 0.12, type = 'sine', gain = 0.12, slide = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ctx.currentTime + dur);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
  } catch { /* audio unavailable */ }
}
export const sfx = {
  click: () => tone(660, 0.06, 'triangle', 0.06),
  play: () => { tone(320, 0.1, 'triangle', 0.1, 240); },
  hit: () => tone(140, 0.16, 'sawtooth', 0.1, -70),
  counter: () => { tone(880, 0.12, 'square', 0.07); setTimeout(() => tone(1320, 0.14, 'square', 0.07), 70); },
  draw: () => tone(520, 0.07, 'sine', 0.05, 160),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.11), i * 130)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.26, 'sine', 0.11), i * 160)),
  thunder: () => tone(70, 0.5, 'sawtooth', 0.05, -35),
};
