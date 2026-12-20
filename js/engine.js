// Les règles du jeu, sans affichage ni réseau. Seul le téléphone de l'hôte exécute apply().
// Types de cartes : r = Moustaches (rouge), b = Binocles (bleu), n = Touriste (neutre), k = Mémé Gâchette (assassin)
import { CATS, SPICY_MAX, PER_CAT } from "./words.js";

export const GAME = "mots-louches";
export const VERSION = 1;
export const other = (t) => (t === "r" ? "b" : "r");
export const norm = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/gi, "oe").toLowerCase().trim();

export function newRoom() {
  return { game: GAME, v: VERSION, seq: 0, phase: "lobby", players: {}, bots: {}, opts: { family: false, timer: 0, custom: [] }, score: { r: 0, b: 0 }, used: [], done: {}, first: null };
}

export function shuffle(a, rand = Math.random) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export const spyOf = (st, team) => Object.keys(st.players).find((u) => st.players[u].team === team && st.players[u].role === "spy") || null;
export const opsOf = (st, team) => Object.keys(st.players).filter((u) => st.players[u].team === team && st.players[u].role === "op");

// Peut-on lancer ? Soit deux équipes complètes, soit une seule équipe complète (2-3 joueurs) contre une équipe fantôme.
export function startProblem(st) {
  const full = (t) => spyOf(st, t) && opsOf(st, t).length > 0;
  const empty = (t) => !spyOf(st, t) && !opsOf(st, t).length;
  if (empty("r") && empty("b")) return "Choisissez vos équipes";
  for (const t of ["r", "b"]) {
    if (full(t) || (empty(t) && full(other(t)))) continue;
    const name = t === "r" ? "Moustaches" : "Binocles";
    return spyOf(st, t) ? `Il manque un Indic chez les ${name}` : `Il manque un Cerveau chez les ${name}`;
  }
  return null;
}

// Tire 25 mots au hasard dans tout le dictionnaire, en mélangeant les familles (3 au plus par famille)
// et en dosant le piment (3 au plus, aucun en version famille). Les mots déjà vus dans ce salon passent en dernier.
export const ALL = Object.entries(CATS).flatMap(([cat, c]) => (c.words).map((w) => ({ w, cat, spicy: !!c.spicy })));
export function drawWords(opts, used = [], rand = Math.random) {
  const seen = new Set(used.map(norm)), taken = new Set(), out = [], per = {};
  let spicy = 0;
  const add = (w) => { taken.add(norm(w)); out.push(w); };
  for (const w of shuffle(opts.custom || [], rand)) { if (out.length >= 6) break; if (!taken.has(norm(w))) add(w); }
  const pool = ALL.filter((x) => !(opts.family && x.spicy));
  const order = [...shuffle(pool.filter((x) => !seen.has(norm(x.w))), rand), ...shuffle(pool.filter((x) => seen.has(norm(x.w))), rand)];
  for (const strict of [true, false]) for (const x of order) {
    if (out.length >= 25) break;
    if (taken.has(norm(x.w)) || (x.spicy && spicy >= SPICY_MAX) || (strict && (per[x.cat] || 0) >= PER_CAT)) continue;
    add(x.w); per[x.cat] = (per[x.cat] || 0) + 1; if (x.spicy) spicy++;
  }
  return shuffle(out, rand);
}

export function cleanCustom(text) {
  const seen = new Set();
  return String(text).split(/[\n,;]+/).map((w) => w.replace(/\s+/g, " ").trim().slice(0, 18)).filter((w) => w && !seen.has(norm(w)) && seen.add(norm(w))).slice(0, 80);
}

// Renvoie un message si l'indice est interdit, sinon null.
export function clueProblem(st, word) {
  const w = String(word || "").trim();
  if (!w) return "Écris un indice";
  if (/\s/.test(w)) return "Un seul mot, sans espace";
  if (w.length > 24) return "C'est trop long";
  if (!/^[\p{L}\p{N}'’-]+$/u.test(w)) return "Des lettres uniquement";
  const stem = (x) => norm(x).replace(/(es|s|x)$/, "");
  for (let i = 0; i < 25; i++) {
    if (st.rev[i]) continue;
    const parts = [st.words[i], ...st.words[i].split(/[\s-]+/).filter((p) => p.length > 3)];
    if (parts.some((p) => stem(p) === stem(w))) return `« ${st.words[i]} » est sur la table`;
  }
  return null;
}

function start(st, env) {
  if (startProblem(st)) return false;
  const none = (t) => !spyOf(st, t) && !opsOf(st, t).length;
  st.ghost = none("r") ? "r" : none("b") ? "b" : null;
  st.first = st.ghost ? other(st.ghost) : st.first ? other(st.first) : env.rand() < 0.5 ? "r" : "b";
  st.turn = st.first;
  st.words = drawWords(st.opts, st.used, env.rand);
  st.used = [...st.used, ...st.words].slice(-400);
  env.key = shuffle([...Array(9).fill(st.first), ...Array(8).fill(other(st.first)), ...Array(7).fill("n"), "k"], env.rand);
  Object.assign(st, { phase: "clue", gid: Math.floor(env.rand() * 1e9).toString(36), rev: Array(25).fill(""), left: { [st.first]: 9, [other(st.first)]: 8 }, clue: null, guesses: 0, marks: {}, log: [], knows: {}, last: null, win: null, why: null, key: null, tn: (st.tn || 0) + 1 });
  for (const t of ["r", "b"]) if (spyOf(st, t)) st.knows[spyOf(st, t)] = t;
  clock(st, env);
  return true;
}

const clock = (st, env) => { st.deadline = st.opts.timer && !st.win ? env.now + st.opts.timer * 1000 : 0; };

function finish(st, env, team, why) {
  st.win = team; st.why = why; st.phase = "end"; st.key = env.key; st.deadline = 0; st.marks = {};
  st.score[team]++;
}

function flip(st, env, i, by) {
  const t = env.key[i];
  st.rev[i] = t; st.tn++;
  st.last = { i, t, by, tn: st.tn };
  const cur = st.log[st.log.length - 1];
  if (by && cur) cur.hits.push({ w: st.words[i], t });
  if (st.left[t]) st.left[t]--;
  if (t === "k") finish(st, env, other(st.turn), "meme");
  else if (t !== "n" && st.left[t] === 0) finish(st, env, t, "mots");
  return t;
}

function endTurn(st, env) {
  st.marks = {}; st.clue = null; st.phase = "clue"; st.tn++;
  st.turn = other(st.turn);
  if (st.ghost === st.turn) { // l'équipe fantôme trouve un de ses mots à chaque tour
    const mine = env.key.map((t, i) => (t === st.ghost && !st.rev[i] ? i : -1)).filter((i) => i >= 0);
    flip(st, env, mine[Math.floor(env.rand() * mine.length)], null);
    if (st.win) return;
    st.turn = other(st.ghost);
  }
  clock(st, env);
}

// Applique une action d'un joueur. Renvoie true si elle est acceptée.
// env : { host, now, rand, online(uid), key } ; env.key (la grille secrète) est rempli par « start ».
export function apply(st, env, uid, a) {
  const p = st.players[uid] || null, isHost = uid === env.host, playing = st.phase === "clue" || st.phase === "guess";
  const myTurn = playing && p && p.team === st.turn;
  switch (a.t) {
    case "seat": {
      if (a.team == null) { delete st.players[uid]; return true; }
      if (!["r", "b"].includes(a.team)) return false;
      const role = a.role === "spy" ? "spy" : "op";
      if (playing) {
        if (a.team === st.ghost) return false;
        if (st.knows[uid] && (role !== "spy" || st.knows[uid] !== a.team)) return false; // a vu la grille secrète
        if (p && p.team !== a.team) return false;
      }
      if (role === "spy") {
        const cur = spyOf(st, a.team);
        if (cur && cur !== uid) { if (env.online(cur) && !isBot(st, cur)) return false; /* on peut prendre la place d'un joueur de test */ st.players[cur].role = "op"; if (playing) delete st.players[cur]; }
        if (playing) st.knows[uid] = a.team;
      }
      st.players[uid] = { team: a.team, role };
      return true;
    }
    case "mix": {
      if (st.phase !== "lobby" || !isHost) return false;
      const all = shuffle((a.uids || []).filter((u) => env.online(u)), env.rand);
      st.players = {};
      const solo = all.length < 4;
      all.forEach((u, i) => { const team = solo || i % 2 === 0 ? "r" : "b"; st.players[u] = { team, role: spyOf(st, team) ? "op" : "spy" }; });
      return true;
    }
    case "bots": { // remplit les places vides avec des joueurs de test
      if (!isHost || st.phase !== "lobby") return false;
      st.bots ||= {};
      const free = BOT_NAMES.filter((n) => !Object.values(st.bots).includes(n));
      const add = (team, role) => { const u = "bot-" + Math.floor(env.rand() * 1e9).toString(36); st.bots[u] = free.shift() || "Robot"; st.players[u] = { team, role }; };
      for (const t of ["r", "b"]) { if (!spyOf(st, t)) add(t, "spy"); if (!opsOf(st, t).length) add(t, "op"); }
      return true;
    }
    case "nobots":
      if (!isHost || st.phase !== "lobby") return false;
      for (const u of Object.keys(st.bots || {})) delete st.players[u];
      st.bots = {};
      return true;
    case "opts":
      if (!isHost || st.phase !== "lobby") return false;
      if (typeof a.family === "boolean") st.opts.family = a.family;
      if ([0, 60, 120, 180].includes(a.timer)) st.opts.timer = a.timer;
      if (typeof a.custom === "string") st.opts.custom = cleanCustom(a.custom);
      return true;
    case "start":
      if (!isHost || playing) return false;
      // on oublie les joueurs partis, pour ne pas lancer avec un Cerveau absent
      for (const u of Object.keys(st.players)) if (!env.online(u)) delete st.players[u];
      return start(st, env);
    case "lobby":
      if (!isHost || st.phase === "lobby") return false;
      Object.assign(st, { phase: "lobby", key: null, deadline: 0, marks: {}, win: null, last: null });
      return true;
    case "clue": {
      if (st.phase !== "clue" || !myTurn || p.role !== "spy" || clueProblem(st, a.word)) return false;
      const n = a.n === "∞" ? "∞" : Math.max(0, Math.min(9, Math.floor(+a.n) || 0));
      st.clue = { w: String(a.word).trim(), n };
      st.guesses = n === "∞" || n === 0 ? 99 : n + 1;
      st.tried = 0; st.phase = "guess"; st.marks = {}; st.tn++;
      st.log.push({ team: st.turn, ...st.clue, hits: [] });
      clock(st, env);
      return true;
    }
    case "mark":
      if (st.phase !== "guess" || !myTurn || p.role !== "op" || a.tn !== st.tn) return false;
      if (a.i == null || st.rev[a.i] !== "") delete st.marks[uid]; else st.marks[uid] = a.i;
      return true;
    case "guess":
      // tn : si deux joueurs valident en même temps, seul le premier compte
      if (st.phase !== "guess" || !myTurn || p.role !== "op" || a.tn !== st.tn || st.rev[a.i] !== "") return false;
      for (const u of Object.keys(st.marks)) if (st.marks[u] === a.i) delete st.marks[u];
      st.tried++;
      if (flip(st, env, a.i, uid) !== st.turn) { if (!st.win) endTurn(st, env); } else if (!st.win && --st.guesses <= 0) endTurn(st, env);
      return true;
    case "pass":
      if (st.phase !== "guess" || !myTurn || p.role !== "op" || a.tn !== st.tn || !st.tried) return false;
      endTurn(st, env);
      return true;
  }
  return false;
}

// ---------- joueurs de test ----------
export const BOT_NAMES = ["Robert le Robot", "Bip-Bip", "Gégé 3000", "Ordi-Nathalie", "Mme Michu", "Le Grille-Pain"];
const BOT_CLUES = ["Vacances", "Danger", "Soirée", "Famille", "Argent", "Musique", "Sport", "Amour", "Bizarre", "Chaleur", "Hiver", "Bruit", "Mystère", "Enfance", "Fatigue", "Voyage", "Bonheur", "Colère", "Gourmandise", "Lumière"];
export const isBot = (st, u) => !!(st.bots && st.bots[u]);

// Le coup qu'un joueur de test doit jouer maintenant, ou null. Il triche un peu (il connaît la grille) pour que la partie avance.
// Un Indic de test ne joue que si aucun vrai Indic de son équipe n'est là.
export function botMove(st, env) {
  if (!st.bots || !Object.keys(st.bots).length || !env.key) return null;
  if (st.phase === "clue") {
    const u = spyOf(st, st.turn);
    if (!isBot(st, u)) return null;
    const word = shuffle(BOT_CLUES, env.rand).find((w) => !clueProblem(st, w)) || "Truc";
    return { u, a: { t: "clue", word, n: 1 + Math.floor(env.rand() * 2) } };
  }
  if (st.phase !== "guess") return null;
  const ops = opsOf(st, st.turn);
  if (ops.some((u) => !isBot(st, u) && env.online(u))) return null;
  const u = ops.find((x) => isBot(st, x));
  if (!u) return null;
  const dice = [...`${st.gid}${st.tn}`].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 1000, 7) / 1000; // même décision à chaque instant du tour
  if (st.tried && dice < 0.35) return { u, a: { t: "pass", tn: st.tn } };
  const free = st.rev.map((r, i) => (r ? -1 : i)).filter((i) => i >= 0);
  const mine = free.filter((i) => env.key[i] === st.turn);
  const i = st.marks[u] != null && !st.rev[st.marks[u]] ? st.marks[u] : env.rand() < 0.6 && mine.length ? mine[Math.floor(env.rand() * mine.length)] : free[Math.floor(env.rand() * free.length)];
  return { u, a: st.marks[u] === i ? { t: "guess", i, tn: st.tn } : { t: "mark", i, tn: st.tn } }; // il montre d'abord son choix, puis le retourne
}

// Chrono : la recherche s'arrête à la fin du temps ; pour l'indice, il ne fait que mettre la pression.
export function timeUp(st, env) {
  if (st.phase !== "guess" || !st.deadline || env.now < st.deadline) return false;
  endTurn(st, env);
  return true;
}
