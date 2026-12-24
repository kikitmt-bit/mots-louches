// Tous les sons sont fabriqués dans le navigateur (aucun fichier) : une petite boîte à instruments, un écho de pièce,
// les bruitages du jeu, et une musique d'enquête (contrebasse, balais, vibraphone) pour la télé.
let ctx = null, out = null, wet = null, noiseBuf = null, muted = false, musicOn = true;
try { muted = localStorage.getItem("ml_muted") === "1"; musicOn = localStorage.getItem("ml_music") !== "0"; } catch {}
const VOL = 0.55;
export const isMuted = () => muted;
export const isMusic = () => musicOn;
export const isReady = () => !!ctx && ctx.state === "running";
export function setMuted(m) { muted = m; try { localStorage.setItem("ml_muted", m ? "1" : "0"); } catch {} if (out) out.gain.value = m ? 0 : VOL; }

export function build(c) { // c : le vrai contexte audio, ou un contexte de test
  ctx = c;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(ctx.destination);
  out = ctx.createGain(); out.gain.value = muted ? 0 : VOL; out.connect(comp);
  const n = ctx.sampleRate, ir = ctx.createBuffer(2, n * 1.1, n);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); }
  const conv = ctx.createConvolver(); conv.buffer = ir; wet = ctx.createGain(); wet.gain.value = 0.35; wet.connect(conv); conv.connect(out);
  noiseBuf = ctx.createBuffer(1, n * 2, n); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
export function unlock() {
  if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; build(new AC()); }
  if (ctx.state === "suspended") ctx.resume();
}

// ---------- instruments ---------- (at : dans combien de secondes, d : durée, v : volume)
function voice(at, d, v, attack = 0.005, echo = 0.4, dest = null) {
  const t = ctx.currentTime + at, g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  g.connect(dest || out);
  if (echo) { const s = ctx.createGain(); s.gain.value = echo; g.connect(s); s.connect(wet); }
  return { t, g, end: t + d + 0.05 };
}
function osc(o, f, f2, at, d, v, opt = {}) {
  const { t, g, end } = voice(at, d, v, opt.attack, opt.echo, opt.dest), x = ctx.createOscillator();
  x.type = o; x.frequency.setValueAtTime(f, t); if (f2 !== f) x.frequency.exponentialRampToValueAtTime(f2, t + d * (opt.glide || 1));
  let last = x;
  if (opt.lp) { const q = ctx.createBiquadFilter(); q.type = "lowpass"; q.frequency.setValueAtTime(opt.lp, t); if (opt.lp2) q.frequency.exponentialRampToValueAtTime(opt.lp2, t + d); q.Q.value = opt.q || 1; x.connect(q); last = q; }
  last.connect(g); x.start(t); x.stop(end);
}
function noise(at, d, v, type, f, f2 = f, q = 1, opt = {}) {
  const { t, g, end } = voice(at, d, v, opt.attack, opt.echo ?? 0.2, opt.dest), s = ctx.createBufferSource(), b = ctx.createBiquadFilter();
  s.buffer = noiseBuf; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + d);
  s.connect(b); b.connect(g); s.start(t, Math.random()); s.stop(end);
}
const N = (m) => 440 * Math.pow(2, (m - 69) / 12); // note MIDI → fréquence
const marimba = (m, at, v = 0.3, dest) => { osc("sine", N(m), N(m), at, 0.42, v, { dest }); osc("sine", N(m) * 4, N(m) * 4, at, 0.09, v * 0.35, { dest }); };
const vibes = (m, at, v = 0.1, dest) => { osc("sine", N(m), N(m), at, 1.6, v, { echo: 0.8, dest }); osc("sine", N(m) * 3.99, N(m) * 3.99, at, 0.5, v * 0.25, { dest }); };
const brass = (m, at, d = 0.2, v = 0.13, m2 = m) => { for (const k of [1, 1.005]) osc("sawtooth", N(m) * k, N(m2) * k, at, d, v, { attack: 0.02, lp: 2600, lp2: 700, q: 2 }); };
const thud = (at, v = 0.6) => osc("sine", 150, 42, at, 0.22, v, { echo: 0.3 });
const snare = (at, v = 0.2) => { noise(at, 0.09, v, "highpass", 1800); osc("triangle", 210, 150, at, 0.06, v * 0.7); };

// ---------- bruitages ----------
let streak = 0;
const S = {
  tap: () => { osc("triangle", 620, 880, 0, 0.08, 0.6, { echo: 0 }); noise(0, 0.02, 0.2, "highpass", 3000, 3000, 1, { echo: 0 }); },
  join: () => { osc("sine", 380, 760, 0, 0.09, 0.3); marimba(79, 0.09, 0.2); },
  drum: () => { for (let i = 0; i < 17; i++) snare(i * 0.047 + (i % 2) * 0.006, 0.05 + i * 0.011); osc("sawtooth", 90, 190, 0, 0.82, 0.07, { attack: 0.5, lp: 500 }); },
  flip: () => noise(0, 0.2, 1.4, "bandpass", 700, 4200, 0.8),
  turn: () => { marimba(67, 0, 0.3); marimba(72, 0.12, 0.3); },
  mine: () => { [67, 72, 76].forEach((m, i) => marimba(m, i * 0.09, 0.35)); vibes(79, 0.3, 0.16); },
  clue: () => { for (let i = 0; i < 5; i++) noise(i * 0.06, 0.03, 0.3, "bandpass", 2600 + (i % 3) * 500, 1800, 3, { echo: 0.1 }); vibes(88, 0.36, 0.3); vibes(95, 0.36, 0.12); },
  good: () => { const up = Math.min(streak, 5) * 2; S.flip(); [60, 64, 67, 72].forEach((m, i) => marimba(m + up, 0.05 + i * 0.07, 0.36)); brass(72 + up, 0.34, 0.32, 0.09); brass(76 + up, 0.34, 0.32, 0.07); },
  meh: () => { S.flip(); osc("triangle", N(72), N(63), 0.05, 0.4, 0.25, { glide: 0.8 }); osc("triangle", N(69), N(58), 0.32, 0.55, 0.22); noise(0.72, 0.03, 0.35, "highpass", 3500); noise(0.8, 0.04, 0.3, "highpass", 2500); }, // boing, puis clic d'appareil photo
  bad: () => { S.flip(); [[58, 0.05, 0.22], [57, 0.3, 0.22], [56, 0.55, 0.22]].forEach(([m, t, d]) => brass(m, t, d, 0.15)); brass(55, 0.8, 0.75, 0.16, 52); },
  meme: () => { // le fusil s'arme, elle tire, l'écho reste
    noise(0.75, 0.05, 0.5, "bandpass", 1500, 900, 4); noise(0.95, 0.06, 0.55, "bandpass", 2200, 1200, 4); // réglé sur la scène : elle arme, puis tire à 1,5 s
    noise(1.5, 0.9, 0.8, "lowpass", 5000, 130, 0.7, { echo: 0.8 }); thud(1.5, 0.8); osc("square", 110, 28, 1.5, 0.35, 0.22);
    [51, 54, 57].forEach((m) => osc("sawtooth", N(m), N(m - 12), 2.1, 1.7, 0.07, { attack: 0.05, lp: 1300, lp2: 250, echo: 0.8 }));
  },
  win: () => {
    [[60, 0], [60, 0.14], [60, 0.28], [67, 0.42], [64, 0.7], [67, 0.84], [72, 0.98]].forEach(([m, t], i, a) => { const d = i === a.length - 1 ? 0.95 : 0.17; brass(m, t, d, 0.12); brass(m + 4, t, d, 0.08); brass(m + 7, t, d, 0.06); });
    [0, 0.42, 0.7, 0.98].forEach((t) => thud(t, 0.5)); [0.14, 0.28, 0.84].forEach((t) => snare(t, 0.2)); noise(0.98, 1.2, 0.18, "highpass", 5000, 3000);
  },
  lose: () => { [60, 58, 56, 55].forEach((m, i) => brass(m, i * 0.24, i === 3 ? 0.9 : 0.22, 0.12)); },
  tick: () => { osc("square", 1250, 1000, 0, 0.07, 0.6, { echo: 0.2 }); noise(0, 0.03, 0.8, "bandpass", 2400, 2000, 3, { echo: 0.1 }); },
  tock: () => { osc("square", 830, 660, 0, 0.07, 0.6, { echo: 0.2 }); noise(0, 0.03, 0.8, "bandpass", 1500, 1200, 3, { echo: 0.1 }); },
  timeup: () => { for (let i = 0; i < 6; i++) { osc("square", 1900, 1900, i * 0.07, 0.05, 0.22); osc("square", 2500, 2500, i * 0.07 + 0.035, 0.05, 0.22); } },
  hourglass: () => { noise(0, 0.7, 0.16, "highpass", 3000, 7000); osc("triangle", 500, 1000, 0.05, 0.25, 0.2); osc("triangle", 500, 1000, 0.35, 0.25, 0.2); },
  whistle: () => { for (const [t, d] of [[0, 0.16], [0.22, 0.5]]) for (let i = 0; i < d / 0.03; i++) osc("square", i % 2 ? 2350 : 2150, i % 2 ? 2150 : 2350, t + i * 0.03, 0.045, 0.28); },
  react0: () => { osc("sine", 700, 180, 0, 0.2, 0.2); noise(0.2, 0.16, 0.5, "lowpass", 1600, 300); }, // tomate
  react1: () => [76, 81, 88].forEach((m, i) => vibes(m, i * 0.06, 0.18)),
  react2: () => osc("sawtooth", 80, 52, 0, 0.7, 0.2, { attack: 0.25, lp: 420 }), // ronflement
  react3: () => { osc("triangle", 300, 520, 0, 0.16, 0.25); osc("triangle", 380, 820, 0.17, 0.22, 0.25); },
  react4: () => { marimba(72, 0, 0.25); marimba(76, 0.1, 0.25); },
};
export function play(n, info) {
  if (n === "good") streak = info || 0;
  if (ctx && !muted && S[n]) try { S[n](); } catch (e) { console.warn("son", e); }
}
export function buzz(p) { try { navigator.vibrate && navigator.userActivation?.hasBeenActive && navigator.vibrate(p); } catch {} }
export const SOUNDS = Object.keys(S);

// ---------- la musique ---------- 8 mesures en boucle, jazz de détective, tout doux
const BASS = [[45, 48, 52, 55], [50, 53, 57, 56], [45, 43, 41, 40], [44, 47, 50, 52], [45, 52, 48, 45], [41, 45, 48, 47], [47, 50, 53, 52], [52, 50, 47, 44]];
const CHORD = [[60, 64, 67], [60, 65, 69], [60, 64, 69], [59, 62, 68], [60, 64, 67], [57, 60, 64], [57, 62, 65], [56, 62, 64]];
let bus = null, timer = null, bar = 0, nextBar = 0;
export function scoreBar(i, at, dest) {
  const b = 60 / 108, sw = b * 0.66;
  BASS[i % 8].forEach((m, k) => { osc("triangle", N(m - 12), N(m - 12), at + k * b, 0.48, 0.5, { lp: 700, lp2: 180, echo: 0.15, dest }); noise(at + k * b, 0.02, 0.06, "bandpass", 900, 700, 2, { echo: 0, dest }); });
  for (let k = 0; k < 4; k++) { noise(at + k * b, 0.12, 0.05, "highpass", 6000, 4500, 1, { echo: 0.1, dest }); if (k % 2) noise(at + k * b + sw, 0.06, 0.04, "highpass", 7000, 7000, 1, { echo: 0.1, dest }); }
  if (i % 2 === 0) CHORD[i % 8].forEach((m) => vibes(m + 12, at + sw, 0.05, dest));
  else if (i % 4 === 3) [2, 1, 0].forEach((c, k) => vibes(CHORD[i % 8][c] + 12, at + b * 2 + k * sw, 0.06, dest));
}
export function music(want) {
  const go = want && musicOn && isReady() && !muted && !document.hidden;
  if (go && !timer) {
    bus = ctx.createGain(); bus.gain.setValueAtTime(0.0001, ctx.currentTime); bus.gain.linearRampToValueAtTime(0.42, ctx.currentTime + 2); bus.connect(out);
    nextBar = ctx.currentTime + 0.1;
    timer = setInterval(() => { while (nextBar < ctx.currentTime + 1.2) { scoreBar(bar++, Math.max(0, nextBar - ctx.currentTime), bus); nextBar += (60 / 108) * 4; } }, 300);
  } else if (!go && timer) {
    clearInterval(timer); timer = null;
    const old = bus; old.gain.cancelScheduledValues(ctx.currentTime); old.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.25); setTimeout(() => old.disconnect(), 2500);
  }
}
export function setMusic(m) { musicOn = m; try { localStorage.setItem("ml_music", m ? "1" : "0"); } catch {} }
