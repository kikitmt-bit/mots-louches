// Petits sons fabriqués dans le navigateur (aucun fichier).
let ctx = null, out = null, muted = false;
try { muted = localStorage.getItem("ml_muted") === "1"; } catch {}
export const isMuted = () => muted;
export function setMuted(m) { muted = m; try { localStorage.setItem("ml_muted", m ? "1" : "0"); } catch {} if (out) out.gain.value = m ? 0 : 0.4; }
export function unlock() {
  if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ctx = new AC(); out = ctx.createGain(); out.gain.value = muted ? 0 : 0.4; out.connect(ctx.destination); }
  if (ctx.state === "suspended") ctx.resume();
}
function tone(type, f, f2, at, d, peak = 0.3) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.05);
}
const S = {
  tap: () => tone("triangle", 700, 900, 0, 0.06, 0.15),
  clue: () => { tone("square", 440, 440, 0, 0.1, 0.12); tone("square", 660, 660, 0.12, 0.18, 0.12); },
  good: () => [523, 659, 784].forEach((f, i) => tone("triangle", f, f, i * 0.08, 0.25)),
  meh: () => tone("sawtooth", 260, 130, 0, 0.35, 0.14),
  bad: () => { tone("sawtooth", 330, 300, 0, 0.2, 0.14); tone("sawtooth", 220, 110, 0.2, 0.45, 0.16); },
  meme: () => { [0, 0.16, 0.32].forEach((t) => tone("square", 180, 40, t, 0.14, 0.5)); tone("sawtooth", 400, 50, 0.55, 1.1, 0.25); },
  win: () => [523, 523, 523, 659, 784, 1047].forEach((f, i) => tone("square", f, f, i * 0.13, 0.22, 0.14)),
  turn: () => tone("sine", 600, 900, 0, 0.2, 0.25),
};
export function play(n) { if (ctx && !muted && S[n]) S[n](); }
export function buzz(p) { try { navigator.vibrate && navigator.userActivation?.hasBeenActive && navigator.vibrate(p); } catch {} }
