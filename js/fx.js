// Les effets par-dessus le jeu : confettis de fin, réactions qui traversent l'écran, bandeau d'annonce.
const INK = "#1B1730";
const calm = () => matchMedia("(prefers-reduced-motion:reduce)").matches;

// Réactions dessinées (les mêmes sur tous les écrans, contrairement aux émojis)
const ink = `stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;
export const REACT = [
  ["Tomate", `<circle cx="32" cy="37" r="22" fill="#E5342B" ${ink}/><path d="M32 17l-5-9M32 18q-9-7-16 0 8 1 9 7 4-3 7-1 5-3 8 1 1-6 8-7-8-7-16 0z" fill="#3E8E6A" ${ink}/><path d="M19 38q1-8 7-10" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`],
  ["Bravo", `<path d="M32 6l8 17 19 2-14 13 4 19-17-10-17 10 4-19L5 25l19-2z" fill="#FFC72C" ${ink}/><path d="M25 32v4M39 32v4M25 42q7 6 14 0" fill="none" ${ink}/>`],
  ["Dormir", `<path d="M8 10h20L9 32h20M34 24h14L35 40h14M42 46h11L43 57h11" fill="none" stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>`],
  ["Quoi ?!", `<path d="M6 10h52v34H34L20 57V44H6z" fill="#FFFDF6" ${ink}/><path d="M20 21q1-5 7-5t6 6q0 4-6 6M27 35v.5M43 17v11M43 35v.5" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`],
  ["Amour", `<path d="M32 56Q4 36 7 20 11 6 23 9q7 2 9 9 2-7 9-9 12-3 16 11 3 16-25 36z" fill="#F0709B" ${ink}/><path d="M16 23q1-6 6-6" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`],
];
export const sticker = (i) => `<svg viewBox="0 0 64 64" aria-hidden="true">${REACT[i][1]}</svg>`;

export function throwReaction(i, who) {
  const el = document.createElement("div"), x = 12 + Math.random() * 76, y = 22 + Math.random() * 45;
  el.className = `react react-${i}`; el.style.left = x + "%"; if (i === 0) el.style.top = y + "%"; // la tomate s'écrase, les autres montent
  el.innerHTML = sticker(i) + `<b></b>`; el.lastChild.textContent = who;
  document.body.append(el); setTimeout(() => el.remove(), 2600);
}

let annT;
export function announce(big, small, tone, heads = "") {
  const el = document.querySelector("#announce");
  el.hidden = true; el.className = tone ? "a-" + tone : ""; el.innerHTML = `<div><span class="hd">${heads}</span><small></small><strong></strong></div>`;
  el.querySelector("small").textContent = small || ""; el.querySelector("strong").textContent = big;
  el.hidden = false; // le texte garde une taille qui tient sur une ligne
  const s = el.querySelector("strong"), room = innerWidth * 0.86; s.style.fontSize = ""; if (s.scrollWidth > room) s.style.fontSize = (parseFloat(getComputedStyle(s).fontSize) * room) / s.scrollWidth + "px";
  el.hidden = true; void el.offsetWidth; el.hidden = false; clearTimeout(annT); annT = setTimeout(() => (el.hidden = true), document.body.classList.contains("fast") ? 250 : 2000);
}

// Le tirage au sort : les noms tombent un par un dans leur équipe, puis les Cerveaux sont désignés.
// list : [{ team, spy, html }] dans l'ordre du tirage ; solo : une seule équipe, on ne tire que le Cerveau.
let drawT = [];
export function stopDraw() { drawT.forEach(clearTimeout); drawT = []; document.querySelector("#draw").hidden = true; }
export function drawTeams(list, names, solo, sound) {
  stopDraw();
  const el = document.querySelector("#draw"), step = document.body.classList.contains("fast") ? 20 : Math.min(650, 4200 / list.length), later = (f, t) => drawT.push(setTimeout(f, t));
  el.className = solo ? "solo" : "";
  el.innerHTML = `<h2>${solo ? "Qui sera le Cerveau ?" : "Tirage au sort"}</h2><div class="cols">${(solo ? ["r"] : ["r", "b"]).map((t) => `<div class="col ${t}"><h3>${names[t]}</h3></div>`).join("")}</div>`;
  el.hidden = false; sound("drum");
  list.forEach((x, i) => later(() => { const d = document.createElement("div"); d.className = "tk" + (x.spy ? " spy" : ""); d.innerHTML = x.html; el.querySelector(".col." + x.team).append(d); sound("join"); }, 500 + i * step));
  const end = 500 + list.length * step + 250;
  later(() => { el.classList.add("done"); sound("mine"); }, end);
  later(stopDraw, end + (step === 20 ? 200 : 2800));
}

// Confettis en forme de moustaches ou de lunettes, dessinés par-dessus la fenêtre de fin.
const SHAPE = {
  r: new Path2D("M0 -5Q-9 -14 -18 -6 -24 -1 -29 -5q2 15 15 14 9-1 14-7 5 6 14 7 13 1 15-14-5 4-11-1-9-8-18 1z"),
  b: (() => { const p = new Path2D(); p.arc(-13, 0, 9, 0, 7); p.moveTo(22, 0); p.arc(13, 0, 9, 0, 7); p.moveTo(-4, -1); p.quadraticCurveTo(0, -5, 4, -1); return p; })(),
};
export function confetti(host, team) {
  if (calm()) return;
  const c = document.createElement("canvas"), g = c.getContext("2d"); c.className = "confetti"; host.append(c);
  const W = (c.width = innerWidth), H = (c.height = innerHeight), S = Math.max(1, Math.min(W, H) / 520), t0 = performance.now();
  const col = team === "r" ? ["#E5342B", "#FFC72C", "#FFFDF6", INK] : ["#1F55D6", "#FFC72C", "#FFFDF6", "#8DB4FF"];
  const P = Array.from({ length: 90 }, (_, i) => ({ x: Math.random() * W, y: -Math.random() * H * 0.9 - 30, vx: (Math.random() - 0.5) * 60 * S, vy: (150 + Math.random() * 190) * S, a: Math.random() * 6, va: (Math.random() - 0.5) * 7, c: col[i % 4], k: i % 3, s: S * (0.5 + Math.random() * 0.5) }));
  let last = t0;
  (function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000); last = t; g.clearRect(0, 0, W, H);
    for (const p of P) {
      p.x += (p.vx + Math.sin(t / 400 + p.a) * 30) * dt; p.y += p.vy * dt; p.a += p.va * dt;
      g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(p.s, p.s * Math.cos(t / 260 + p.va)); g.fillStyle = g.strokeStyle = p.c; g.lineWidth = 5;
      if (p.k) g.fillRect(-7, -5, 14, 10); else if (team === "r") g.fill(SHAPE.r); else g.stroke(SHAPE.b);
      g.restore();
    }
    if (c.isConnected && t - t0 < 7000) requestAnimationFrame(frame); else c.remove();
  })(t0);
}
