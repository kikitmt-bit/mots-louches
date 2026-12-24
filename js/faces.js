// Les visages : tes images si elles existent (js/images.js), sinon des bouilles dessinées.
import { IMAGES } from "./images.js";
const INK = "#1B1730";
const SKIN = ["#F6C9A0", "#E9A877", "#B97849", "#8A5433", "#FFD9BD"];
const HAIR = ["#2B2140", "#7A3E1D", "#D98A1F", "#C9C4D6", "#A3271F"];
const at = (a, n) => a[((n % a.length) + a.length) % a.length];

function head(i, skin) {
  const s = [[27, 31], [31, 27], [24, 33], [29, 29]][i % 4];
  return `<ellipse cx="${50 - s[0]}" cy="55" rx="6" ry="8" fill="${skin}"/><ellipse cx="${50 + s[0]}" cy="55" rx="6" ry="8" fill="${skin}"/><ellipse cx="50" cy="54" rx="${s[0]}" ry="${s[1]}" fill="${skin}"/>`;
}
const eyes = (i, y = 50) => [
  `<circle cx="40" cy="${y}" r="5.5" fill="#fff"/><circle cx="60" cy="${y}" r="5.5" fill="#fff"/><circle cx="42" cy="${y}" r="2.4" fill="${INK}"/><circle cx="62" cy="${y}" r="2.4" fill="${INK}"/>`,
  `<path d="M34 ${y}q6-6 12 0M54 ${y}q6-6 12 0" fill="none"/>`,
  `<circle cx="40" cy="${y}" r="6.5" fill="#fff"/><circle cx="60" cy="${y}" r="4.5" fill="#fff"/><circle cx="39" cy="${y}" r="2.2" fill="${INK}"/><circle cx="61" cy="${y}" r="2.2" fill="${INK}"/>`][i % 3];
const nose = (i) => [`<path d="M50 52q8 9-1 10" fill="none"/>`, `<circle cx="50" cy="59" r="5" fill="#EE8A6B"/>`, `<path d="M47 60q3 4 6 0" fill="none"/>`][i % 3];

const tops = [
  (c) => `<path d="M23 46q0-27 27-27t27 27q-9-13-27-13T23 46z" fill="${c}"/>`,
  (c) => `<path d="M24 44q-4-22 14-25 22-8 34 8 8 8 4 18-6-12-18-12-20 3-34 11z" fill="${c}"/>`,
  (c) => `<path d="M22 50q-9-8 0-15-2-12 10-13 6-10 17-5 12-6 19 4 12 0 11 13 8 8 0 16-2-13-13-15-16 3-31 0-12 3-13 15z" fill="${c}"/>`,
  () => `<path d="M40 24q2-8 5 0M50 23q2-9 4 0M59 25q3-7 4 1" fill="none"/>`,
  (c) => `<path d="M45 26q-4-18 6-21 10 4 5 21z" fill="${c}"/>`,
];
const mous = [
  (c) => `<path d="M50 65q-9-7-18 0-6 4-11 0 3 12 15 10 9-1 14-6 5 5 14 6 12 2 15-10-5 4-11 0-9-7-18 0z" fill="${c}"/>`,
  (c) => `<path d="M33 76q0-13 17-13t17 13q-8-5-17-5t-17 5z" fill="${c}"/>`,
  (c) => `<path d="M34 64h32v8H34z" fill="${c}"/>`,
  (c) => `<path d="M31 88V66q0-4 19-4t19 4v22l-8-1V71H39v16z" fill="${c}"/>`,
];
const specs = [
  `<circle cx="38" cy="50" r="12" fill="#fff"/><circle cx="62" cy="50" r="12" fill="#fff"/>`,
  `<path d="M24 41h23v17H24zM53 41h23v17H53z" fill="#fff"/>`,
  `<path d="M22 38q14 4 25 3 0 19-12 18-12-2-13-21zM78 38q-14 4-25 3 0 19 12 18 12-2 13-21z" fill="#FFD23F"/>`,
];

function drawn(t, i) {
  const skin = at(SKIN, i * 2 + (t === "b" ? 1 : 0)), hair = at(HAIR, i + (t === "b" ? 2 : 0));
  let g = "";
  if (t === "r") g = `<path d="M18 100q2-18 32-18t32 18z" fill="#fff"/>` + head(i, skin) + tops[i % 5](hair) + eyes(i) + nose(i + 1) + mous[i % 4](hair);
  if (t === "b") g = `<path d="M18 100q2-18 32-18t32 18z" fill="#FFD23F"/>` + head(i + 1, skin) + tops[(i + 2) % 5](hair) + specs[i % 3]
    + `<path d="M47 49h6"/><circle cx="${40 + (i % 3)}" cy="50" r="3" fill="${INK}"/><circle cx="${60 + (i % 3)}" cy="50" r="3" fill="${INK}"/>` + nose(i)
    + [`<path d="M41 73q9 8 18 0" fill="none"/>`, `<path d="M42 74h16" fill="none"/>`, `<path d="M40 71h20q-2 11-10 11t-10-11z" fill="#A3271F"/>`][i % 3];
  if (t === "n") g = `<path d="M16 100q2-18 34-18t34 18z" fill="${at(["#3FB68B", "#F28CB1", "#FF9F1C"], i)}"/><path d="M30 87l5 5M44 85l4 6M62 85l-3 6M70 91l5-3"/>` + head(i + 2, skin) + eyes(i + 1, 53) + nose(i)
    + `<path d="M44 75q6 ${i % 2 ? 5 : -4} 12 0" fill="none"/><path d="M29 40q1-21 21-21t21 21q10 2 12 9-33-9-66 0 2-7 12-9z" fill="${at(["#F4E3B5", "#fff", "#8ED1FC"], i)}"/>`;
  if (t === "k") g = `<path d="M14 100q2-20 36-20t36 20z" fill="#3FB68B"/><path d="M36 88q14 9 28 0" fill="none" stroke="#fff" stroke-dasharray="1 5" stroke-width="5"/><circle cx="50" cy="15" r="12" fill="#D9D5E6"/><path d="M20 56q-5-34 30-36 35 2 30 36z" fill="#D9D5E6"/>`
    + `<ellipse cx="50" cy="55" rx="26" ry="28" fill="#F6C9A0"/><path d="M25 48q8-20 25-18 17-2 25 18-10-9-25-9t-25 9z" fill="#D9D5E6"/><circle cx="39" cy="53" r="9" fill="#fff"/><circle cx="61" cy="53" r="9" fill="#fff"/><path d="M48 53h4M29 43l16 5M71 43l-16 5"/><circle cx="41" cy="54" r="2.6" fill="${INK}"/><circle cx="59" cy="54" r="2.6" fill="${INK}"/><path d="M50 58q5 6 0 7" fill="none"/><path d="M39 72q11 9 22 0-11-3-22 0z" fill="#E5342B"/><path d="M64 90l28-8 3 8-19 5-2 7h-9z" fill="#5B5670"/>`;
  return `<svg viewBox="0 0 100 100" aria-hidden="true" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${g}</svg>`;
}

export function face(t, i = 0) {
  const list = IMAGES[t] || [];
  return list.length ? `<img src="images/${encodeURIComponent(at(list, i))}" alt="" draggable="false">` : drawn(t, i);
}
export function preload() { for (const u of ["css/rayons.webp", "images/meme-dort.webp", "images/meme-oeil.webp", "images/meme-gronde.webp", "images/fumee.webp", "images/boum.webp"]) new Image().src = u; for (const l of Object.values(IMAGES)) for (const f of l) new Image().src = `images/${encodeURIComponent(f)}`; }

// Petits emblèmes des équipes (lisibles aussi pour les daltoniens)
export const badge = (t) => ({
  r: `<svg viewBox="0 0 60 24" class="bdg" aria-hidden="true"><path fill="currentColor" d="M30 7Q21-2 12 6 6 11 1 7q2 15 15 14 9-1 14-7 5 6 14 7 13 1 15-14-5 4-11-1-9-8-18 1z"/></svg>`,
  b: `<svg viewBox="0 0 60 24" class="bdg" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="4"><circle cx="15" cy="12" r="9"/><circle cx="45" cy="12" r="9"/><path d="M24 11q6-5 12 0"/></g></svg>`,
  n: `<svg viewBox="0 0 60 24" class="bdg" aria-hidden="true"><path fill="currentColor" d="M16 14Q17 2 30 2t14 12q10 2 13 8-27-6-54 0 3-6 13-8z"/></svg>`,
  k: `<svg viewBox="0 0 60 24" class="bdg" aria-hidden="true"><path fill="currentColor" d="M3 1l10 5h20l3-4h4l-1 4q14 1 18 15l-11 1q-3-8-12-8h-1l-2 5h-6l1-5H13L3 20z"/></svg>`,
})[t] || "";

// Les petites icônes des boutons
const I = { menu: "M4 7h16M4 12h16M4 17h16", help: "M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.200-1.5 2.4M12 18v.2", back: "M15 5l-7 7 7 7", tv: "M4 5h16v11H4zM9 20h6M12 16v4", games: "M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z", full: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5", share: "M12 15V4M8 8l4-4 4 4M5 13v7h14v-7", sound: "M4 9v6h4l5 4V5L8 9zM16.5 9q2 3 0 6M19 6.500q4 5.500 0 11", mute: "M4 9v6h4l5 4V5L8 9zM17 9.500l5 5M22 9.500l-5 5", music: "M9 18V6l10-2v12M9 18a2.500 2 0 1 1-5 0 2.500 2 0 0 1 5 0zM19 16a2.500 2 0 1 1-5 0 2.500 2 0 0 1 5 0z", nomusic: "M9 18V6l10-2v12M9 18a2.500 2 0 1 1-5 0 2.500 2 0 0 1 5 0zM4 4l16 17", grid: "M4 5h16v14H4zM4 12h16M9.300 5v14M14.700 5v14", people: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 19q0-5 6-5t6 5M16 11a2.500 2.500 0 1 0 0-5M17 14q5 0 5 5" };
export const icon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
