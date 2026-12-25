// Les règles du jeu, sans affichage ni réseau. Seul le téléphone de l'hôte exécute apply().
// Types de cartes : r = Moustaches (rouge), b = Binocles (bleu), n = Touriste (neutre), k = Mémé Tromblon (assassin)
import { CATS, SPICY_MAX, PER_CAT } from "./words.js";

export const GAME = "mots-louches";
export const VERSION = 2;
export const other = (t) => (t === "r" ? "b" : "r");
export const norm = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/gi, "oe").toLowerCase().trim();

export function newRoom() {
  return { game: GAME, v: VERSION, seq: 0, phase: "lobby", players: {}, bots: {}, guests: {}, share: {}, opts: { family: true, timer: 0, custom: [], loose: false }, auto: {}, brains: {}, score: { r: 0, b: 0 }, used: [], done: {}, first: null };
}

export function shuffle(a, rand = Math.random) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Équipes : r, b, ou x = l'unique Indic d'un duel à 3, qui devine pour les deux Cerveaux.
export const spyOf = (st, team) => Object.keys(st.players).find((u) => st.players[u].team === team && st.players[u].role === "spy") || null;
export const ownOps = (st, team) => Object.keys(st.players).filter((u) => st.players[u].team === team && st.players[u].role === "op");
export const opsOf = (st, team) => [...ownOps(st, team), ...ownOps(st, "x")];
export const teamOf = (st, team) => Object.keys(st.players).filter((u) => st.players[u].team === team);
export const isPlaying = (st) => !!st && ["clue", "guess", "cover"].includes(st.phase);
const TEAMS = ["r", "b"];

// ---------- joueurs sans téléphone ----------
// st.guests = { id: prénom } : inscrits au salon par quelqu'un d'autre. Ce sont des joueurs comme les autres (équipe, tour de Cerveau).
// st.share = { téléphone: "r" | "b" | "rb" } : les téléphones qu'une équipe (ou les deux) se passe de main en main pendant la manche.
export const isGuest = (st, u) => !!(st.guests && st.guests[u]);
const guestsOf = (st) => Object.keys(st.guests || {});

// Ce que ce téléphone peut faire maintenant. Partagé, il sert au Cerveau tant qu'il faut un indice, puis aux Indics.
export function actor(st, uid) {
  const hand = isPlaying(st) && (st.share || {})[uid];
  if (!hand) return st.players[uid];
  return hand.includes(st.turn) ? { team: st.turn, role: st.phase === "guess" ? "op" : "spy" } : { team: hand, role: "spy" };
}

// Répartit les téléphones au lancement. Si tout le monde a le sien, rien à partager.
// Sinon chaque équipe en a au moins un (une équipe qui en a deux en prête un à celle qui n'en a pas) ; s'il n'y en a qu'un en tout, il sert aux deux.
export function sharePhones(st, phones, prev = {}) {
  const teams = TEAMS.filter((t) => teamOf(st, t).length), own = { r: [], b: [] }, spare = [], share = {};
  if (!guestsOf(st).length || !phones.length) return share;
  if (phones.length === 1) return { [phones[0]]: teams.join("") };
  for (const u of phones) (own[(st.players[u] || {}).team] || spare).push(u);
  for (const t of teams) if (!own[t].length) {
    const from = spare.length ? spare : own[other(t)], u = from.find((x) => (prev || {})[x] === t) || from.find((x) => x !== spyOf(st, other(t)));
    own[t] = from.splice(from.indexOf(u), 1);
  }
  for (const t of teams) {
    if (own[t].includes(spyOf(st, t)) && own[t].length > 1) continue; // le Cerveau garde le sien, les Indics en ont un autre (une télé ne suffit pas : on ne peut pas toujours y toucher les mots)
    share[own[t].find((x) => (prev || {})[x] === t) || own[t][0]] = t;
  }
  return share;
}
// Plus aucun téléphone allumé ne peut jouer ce tour (seulement quand on se partage les téléphones).
export const stranded = (st, phones, board) => isPlaying(st) && guestsOf(st).length > 0 && !(board && st.phase === "guess")
  && !phones.some((u) => { const p = actor(st, u); return p && p.team === st.turn && p.role === (st.phase === "guess" ? "op" : "spy"); });

function sit(st, env, uid) { // une place d'office, dans l'équipe la moins nombreuse
  st.auto[uid] = true; st.players[uid] = { team: teamOf(st, "b").length < teamOf(st, "r").length ? "b" : "r", role: "op" };
  settle(st, env);
}
function addGuest(st, env, name, seat) {
  const g = "inv-" + Math.floor(env.rand() * 1e9).toString(36);
  (st.guests ||= {})[g] = name;
  if (seat) st.players[g] = seat; else sit(st, env, g);
  return g;
}
function dropGuest(st, g) { delete st.guests[g]; delete st.players[g]; delete st.auto[g]; }
// Quand on se partage les téléphones, un téléphone en veille ne fait pas disparaître son propriétaire : il est là, dans la pièce.
function keepAbsent(st, env) {
  if (!guestsOf(st).length) return;
  for (const u of Object.keys(st.players)) if (!env.online(u) && env.nameOf(u)) { const g = addGuest(st, env, env.nameOf(u), st.players[u]); st.auto[g] = true; st.brains[g] = st.brains[u] || 0; delete st.players[u]; delete st.auto[u]; }
}

// Peut-on lancer ? Deux équipes de 2, ou une seule équipe contre une équipe fantôme, ou un duel à 3.
// Le Cerveau manquant est tiré au sort au lancement. Avec une télé ou une tablette (board), les Indics y jouent sans téléphone.
export function startProblem(st, board = false) {
  const n = (t) => teamOf(st, t).length, need = board || teamOf(st, "x").length ? 1 : 2;
  if (!n("r") && !n("b")) return "Choisissez vos équipes";
  for (const t of ["r", "b"]) {
    if (n(t) >= need || (!n(t) && n(other(t)) >= need && !teamOf(st, "x").length)) continue;
    const name = t === "r" ? "Moustaches" : "Binocles";
    return spyOf(st, t) ? `Il manque un Indic chez les ${name}` : `Il manque du monde chez les ${name}`;
  }
  return null;
}

// Les joueurs qui n'ont rien choisi (auto) sont placés tout seuls : ensemble à 2 ou 3, puis répartis en deux équipes égales.
function settle(st, env) {
  const auto = (t) => teamOf(st, t).filter((u) => st.auto[u]).sort((a, b) => (st.players[a].role === "spy") - (st.players[b].role === "spy")), n = (t) => teamOf(st, t).length;
  const move = (u, t) => { st.players[u] = { team: t, role: "op" }; };
  const x = teamOf(st, "x")[0];
  if (x) { if (n("r") + n("b") < 3) return; move(x, n("r") > n("b") ? "b" : "r"); st.auto[x] = true; }
  if (n("r") + n("b") < 4) {
    const fixed = (t) => teamOf(st, t).some((u) => !st.auto[u]), t = fixed("b") && !fixed("r") ? "b" : "r";
    if (!fixed(other(t))) for (const u of auto(other(t))) move(u, t);
    return;
  }
  for (const t of ["r", "b"]) while (n(t) - n(other(t)) > 1 && auto(t).length) move(auto(t)[0], other(t));
}
function drawSpies(st, env) {
  for (const t of ["r", "b"]) if (!spyOf(st, t) && teamOf(st, t).length) {
    const real = teamOf(st, t).filter((u) => !isBot(st, u)), all = real.length ? real : teamOf(st, t);
    const least = Math.min(...all.map((u) => st.brains[u] || 0));
    st.players[shuffle(all.filter((u) => (st.brains[u] || 0) === least), env.rand)[0]].role = "spy";
  }
}
// Entre deux manches, chacun son tour de faire le Cerveau (duel à 3 : les rôles tournent).
function rotate(st) {
  const x = teamOf(st, "x")[0];
  if (x) { const r = spyOf(st, "r"), b = spyOf(st, "b"); if (r && b) { st.players[r] = { team: "b", role: "spy" }; st.players[b] = { team: "x", role: "op" }; st.players[x] = { team: "r", role: "spy" }; } return; }
  for (const t of ["r", "b"]) {
    const old = spyOf(st, t), ops = ownOps(st, t), real = ops.filter((u) => !isBot(st, u)), next = (real.length ? real : ops).sort((a, b) => (st.brains[a] || 0) - (st.brains[b] || 0))[0];
    if (old && next) { st.players[old].role = "op"; st.players[next].role = "spy"; }
  }
}

// Tire 25 mots au hasard dans tout le dictionnaire, en mélangeant les familles (3 au plus par famille)
// et en dosant le piment (3 au plus, aucun sans l'option). Jamais deux mots qui se ressemblent dans la même grille (Baguette et Baguette magique, Dent et Dentiste). Les mots déjà vus dans ce salon passent en dernier.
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
    if (taken.has(norm(x.w)) || (x.spicy && spicy >= SPICY_MAX) || out.some((w) => alike(w, x.w)) || (strict && (per[x.cat] || 0) >= PER_CAT)) continue;
    add(x.w); per[x.cat] = (per[x.cat] || 0) + 1; if (x.spicy) spicy++;
  }
  return shuffle(out, rand);
}

export function cleanCustom(text) {
  const seen = new Set();
  return String(text).split(/[\n,;]+/).map((w) => w.replace(/\s+/g, " ").trim().slice(0, 18)).filter((w) => w && !seen.has(norm(w)) && seen.add(norm(w))).slice(0, 80);
}

// Renvoie un message si l'indice est interdit, sinon null.
const stem = (x) => norm(x).replace(/[sx]$/, "");
const partsOf = (word) => [word, ...word.split(/[\s'’-]+/).filter((p) => p.length > 3)];
export function clueProblem(st, word) {
  const w = String(word || "").trim().replace(/\s+/g, " "), loose = !!st.opts.loose;
  if (!w) return "Écris un indice";
  if (!loose && /\s/.test(w)) return "Un seul mot, sans espace";
  if (w.split(" ").length > 3) return "Trois mots au plus";
  if (w.length > (loose ? 28 : 24)) return "C'est trop long";
  if (!/^[\p{L}\p{N}'’. -]+$/u.test(w)) return "Des lettres uniquement";
  for (let i = 0; i < 25; i++) if (!st.rev[i] && partsOf(st.words[i]).some((p) => partsOf(w).some((q) => stem(p) === stem(q)))) return `« ${st.words[i]} » est sur la table`;
  return null;
}
// Un indice qui ressemble trop à un mot de la table (Prince / Princesse) : on prévient, sans interdire.
const near = (a, b) => { const [s, l] = a.length < b.length ? [a, b] : [b, a]; let k = 0; while (k < s.length && s[k] === l[k]) k++; return s.length > 3 && (l.includes(s) || (k >= 5 && k >= s.length * 0.65)); };
const alike = (x, y) => partsOf(x).some((p) => partsOf(y).some((q) => near(stem(p), stem(q))));
export const clueWarn = (st, word) => st.words.find((x, i) => !st.rev[i] && alike(x, word)) || null;

function start(st, env) {
  if (startProblem(st, env.board()) || (guestsOf(st).length && !env.phones().length)) return false;
  drawSpies(st, env);
  st.share = guestsOf(st).length ? sharePhones(st, env.phones(), st.share) : {};
  const none = (t) => !teamOf(st, t).length;
  st.ghost = none("r") ? "r" : none("b") ? "b" : null;
  st.first = st.ghost ? other(st.ghost) : st.first ? other(st.first) : env.rand() < 0.5 ? "r" : "b";
  st.turn = st.first;
  st.words = drawWords(st.opts, st.used, env.rand);
  st.used = [...st.used, ...st.words].slice(-400);
  env.key = shuffle([...Array(9).fill(st.first), ...Array(8).fill(other(st.first)), ...Array(7).fill("n"), "k"], env.rand);
  Object.assign(st, { phase: "clue", gid: Math.floor(env.rand() * 1e9).toString(36), rev: Array(25).fill(""), left: { [st.first]: 9, [other(st.first)]: 8 }, clue: null, cover: null, whistle: null, react: null, guesses: 0, marks: {}, log: [], knows: {}, last: null, win: null, why: null, key: null, tn: (st.tn || 0) + 1 });
  for (const t of ["r", "b"]) if (spyOf(st, t)) { const u = spyOf(st, t); if (!isGuest(st, u)) st.knows[u] = t; st.brains[u] = (st.brains[u] || 0) + 1; }
  Object.assign(st.knows, st.share); // la grille secrète va aussi aux téléphones qu'on se passe
  clock(st, env);
  return true;
}

export const HURRY_AFTER = 30000, HURRY = 60000; // sans chrono, l'autre équipe peut lancer un sablier d'une minute après 30 secondes
const clock = (st, env) => { st.since = env.now; st.deadline = st.opts.timer && !st.win ? env.now + st.opts.timer * 1000 : 0; };

function finish(st, env, team, why) {
  st.win = team; st.why = why; st.phase = "end"; st.key = env.key; st.deadline = 0; st.marks = {};
  st.score[team]++;
}

function flip(st, env, i, by) {
  const t = env.key[i];
  st.rev[i] = t; st.tn++;
  st.last = { i, t, by, tn: st.tn };
  const cur = st.log[st.log.length - 1];
  if (by && cur) cur.hits.push({ w: st.words[i], t, by });
  if (st.left[t]) st.left[t]--;
  if (t === "k") finish(st, env, other(st.turn), "meme");
  else if (t !== "n" && st.left[t] === 0) finish(st, env, t, "mots");
  return t;
}

// Phase « cover » : le Cerveau de l'équipe st.turn recouvre lui-même un mot de la couleur st.cover, puis donne son indice.
// Elle sert à l'équipe fantôme (il choisit quel mot elle « trouve ») et à punir un indice refusé (il recouvre un mot à lui).
function endTurn(st, env, refused = false) {
  st.marks = {}; st.clue = null; st.phase = "clue"; st.tn++; st.cover = null;
  st.turn = other(st.turn);
  if (st.ghost === st.turn) { st.turn = other(st.ghost); st.cover = st.ghost; } else if (refused && st.left[st.turn] > 1) st.cover = st.turn;
  if (st.cover) st.phase = "cover";
  clock(st, env);
}

// Applique une action d'un joueur. Renvoie true si elle est acceptée.
// env : { boss(uid) = peut lancer et régler, tv(uid), board() = une télé est là, phones() = les téléphones allumés, nameOf(uid), now, rand, online(uid), key } ; env.key (la grille secrète) est rempli par « start ».
export function apply(st, env, uid, a) {
  const playing = isPlaying(st), isHost = env.boss(uid);
  st.auto ||= {}; st.brains ||= {};
  // sur la télé ou la tablette commune, n'importe quel Indic de l'équipe qui joue touche les mots
  const hand = playing && (st.share || {})[uid], p = actor(st, uid) || (env.tv(uid) && playing ? { team: st.turn, role: "op" } : null);
  const myTurn = playing && p && (p.team === st.turn || p.team === "x");
  switch (a.t) {
    case "seat": {
      if (a.who) { // la place d'un joueur sans téléphone
        const cur = spyOf(st, a.team);
        if (playing || !isGuest(st, a.who) || !TEAMS.includes(a.team) || (a.role === "spy" && cur && cur !== a.who && !isGuest(st, cur))) return false;
        if (a.role === "spy" && cur) st.players[cur].role = "op";
        st.players[a.who] = { team: a.team, role: a.role === "spy" ? "spy" : "op" }; delete st.auto[a.who];
        settle(st, env);
        return true;
      }
      if (env.tv(uid) || hand) return false;
      // inscrit d'abord par son prénom, il arrive avec son téléphone : il reprend sa place au lieu d'être compté deux fois
      const me = env.nameOf && norm(env.nameOf(uid) || ""), twin = me && a.team !== null && guestsOf(st).find((g) => norm(st.guests[g]) === me && (!playing || (st.players[g].team === a.team && st.players[g].role === "op")));
      if (twin) {
        if (!st.players[uid]) { st.players[uid] = st.players[twin]; if (st.auto[twin]) st.auto[uid] = true; st.brains[uid] = st.brains[twin] || 0; }
        dropGuest(st, twin);
        if (a.auto) return true;
      }
      if (a.auto) {
        if (st.phase !== "lobby" || st.players[uid]) return false;
        sit(st, env, uid);
        return true;
      }
      if (a.team == null) { delete st.players[uid]; delete st.auto[uid]; return true; }
      if (!["r", "b"].includes(a.team)) return false;
      const role = a.role === "spy" ? "spy" : "op";
      if (playing) {
        if (a.team === st.ghost) return false;
        if (st.knows[uid] && (role !== "spy" || st.knows[uid] !== a.team)) return false; // a vu la grille secrète
        if (p && p.team !== a.team) return false;
      }
      if (role === "spy") {
        const cur = spyOf(st, a.team);
        if (cur && cur !== uid) { if (env.online(cur) && !isBot(st, cur) && (playing || !isGuest(st, cur))) return false; /* on peut prendre la place d'un robot */ st.players[cur].role = "op"; if (playing) delete st.players[cur]; }
        if (playing) st.knows[uid] = a.team;
      }
      st.players[uid] = { team: a.team, role }; delete st.auto[uid];
      if (!playing) settle(st, env);
      return true;
    }
    case "guest": { // inscrit des joueurs sans téléphone (plusieurs prénoms d'un coup ; un prénom déjà inscrit est ignoré)
      if (st.phase !== "lobby") return false;
      let ok = false;
      for (const x of (a.names || []).slice(0, 20)) {
        const name = String(x).replace(/\s+/g, " ").trim().slice(0, 14);
        if (!name || guestsOf(st).length >= 20 || Object.values(st.guests || {}).some((g) => norm(g) === norm(name))) continue;
        for (const u of Object.keys(st.bots || {})) delete st.players[u];
        st.bots = {}; addGuest(st, env, name); ok = true;
      }
      return ok;
    }
    case "noguest":
      if (st.phase !== "lobby" || !isGuest(st, a.who)) return false;
      dropGuest(st, a.who); settle(st, env);
      return true;
    case "relay": // le téléphone qu'une équipe se passait s'est éteint : on répartit ceux qui restent
      if (env.tv(uid) || !stranded(st, env.phones(), env.board())) return false;
      st.share = sharePhones(st, env.phones(), st.share); Object.assign(st.knows, st.share);
      return true;
    case "mix": {
      if (st.phase !== "lobby" || !isHost) return false;
      keepAbsent(st, env);
      const all = shuffle([...(a.uids || []).filter((u) => env.online(u) && !env.tv(u) && !isGuest(st, u)), ...guestsOf(st)], env.rand), solo = all.length < 4 && !env.board();
      st.players = {}; st.auto = {};
      if (!all.length) return false;
      const flip = env.rand() < 0.5 ? 1 : 0; // à nombre impair, l'équipe la plus nombreuse est aussi tirée au sort
      all.forEach((u, i) => { st.players[u] = { team: solo || (i + flip) % 2 === 0 ? "r" : "b", role: "op" }; st.auto[u] = true; });
      drawSpies(st, env);
      st.draw = a.id || 1; // tous les écrans montrent le tirage
      return true;
    }
    case "duel": { // à 3 : deux Cerveaux s'affrontent, le troisième devine pour les deux
      const all = shuffle((a.uids || []).filter((u) => env.online(u) && !env.tv(u) && !isBot(st, u)), env.rand);
      if (st.phase !== "lobby" || !isHost || all.length !== 3 || guestsOf(st).length) return false;
      st.bots = {}; st.auto = {};
      st.players = { [all[0]]: { team: "r", role: "spy" }, [all[1]]: { team: "b", role: "spy" }, [all[2]]: { team: "x", role: "op" } };
      return true;
    }
    case "bots": { // remplit les places vides avec des robots
      if (!isHost || st.phase !== "lobby" || guestsOf(st).length) return false;
      st.bots ||= {};
      const free = BOT_NAMES.filter((n) => !Object.values(st.bots).includes(n));
      const add = (team, role) => { const u = "bot-" + Math.floor(env.rand() * 1e9).toString(36); st.bots[u] = free.shift() || "Robot"; st.players[u] = { team, role }; };
      for (const u of teamOf(st, "x")) st.players[u].team = "r";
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
      if (typeof a.loose === "boolean") st.opts.loose = a.loose;
      if (typeof a.family === "boolean") st.opts.family = a.family;
      if ([0, 60, 120, 180].includes(a.timer)) st.opts.timer = a.timer;
      if (typeof a.custom === "string") st.opts.custom = cleanCustom(a.custom);
      return true;
    case "start":
      if (!isHost || playing) return false;
      keepAbsent(st, env);
      // on oublie les joueurs partis, pour ne pas lancer avec un Cerveau absent
      for (const u of Object.keys(st.players)) if (!env.online(u)) delete st.players[u];
      if (st.phase === "lobby") settle(st, env); else if (a.rotate) rotate(st);
      return start(st, env);
    case "lobby":
      if (!isHost || st.phase === "lobby") return false;
      Object.assign(st, { phase: "lobby", key: null, deadline: 0, marks: {}, win: null, last: null, cover: null, share: {} });
      return true;
    case "cover":
      if (st.phase !== "cover" || !myTurn || p.role !== "spy" || a.tn !== st.tn || st.rev[a.i] !== "" || env.key[a.i] !== st.cover) return false;
      flip(st, env, a.i, null);
      if (!st.win) { st.last.why = st.cover === st.ghost ? "ghost" : "bonus"; st.cover = null; st.phase = "clue"; clock(st, env); }
      return true;
    case "contest": // le Cerveau adverse refuse l'indice : le tour s'arrête et il recouvre un de ses mots
      if (st.phase !== "guess" || st.ghost || !p || a.tn !== st.tn || (hand !== "rb" && (p.role !== "spy" || p.team === st.turn))) return false;
      st.log[st.log.length - 1].refused = true;
      endTurn(st, env, true);
      st.whistle = { by: hand ? spyOf(st, st.turn) : uid, tn: st.tn };
      return true;
    case "hurry": // sablier : l'équipe qui attend (ou la télé) presse l'autre
      if (!["clue", "guess"].includes(st.phase) || st.ghost || st.deadline || env.now - st.since < HURRY_AFTER || (!env.tv(uid) && hand !== "rb" && (!p || p.team === st.turn || p.team === "x"))) return false;
      st.deadline = env.now + HURRY;
      return true;
    case "react": // petite réaction ; un Cerveau dont l'équipe cherche doit rester de marbre
      if (!playing || !st.players[uid] || !(a.e >= 0 && a.e < 5) || (p.role === "spy" && st.phase === "guess" && p.team === st.turn)) return false;
      st.react = { u: uid, e: Math.floor(a.e), id: a.id };
      return true;
    case "clue": {
      if (st.phase !== "clue" || !myTurn || p.role !== "spy" || clueProblem(st, a.word)) return false;
      const n = a.n === "∞" ? "∞" : Math.max(0, Math.min(9, Math.floor(+a.n) || 0));
      st.clue = { w: String(a.word).trim().replace(/\s+/g, " "), n };
      st.guesses = n === "∞" || n === 0 ? 99 : n + 1;
      st.tried = 0; st.phase = "guess"; st.marks = {}; st.tn++;
      st.log.push({ team: st.turn, by: hand ? spyOf(st, st.turn) : uid, ...st.clue, hits: [] });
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
      // sur un téléphone partagé, on ne sait pas qui a touché le mot (« # »), sauf s'il n'y a qu'un Indic
      if (flip(st, env, a.i, !hand ? uid : opsOf(st, st.turn).length === 1 ? opsOf(st, st.turn)[0] : "#") !== st.turn) { if (!st.win) endTurn(st, env); } else if (!st.win && --st.guesses <= 0) endTurn(st, env);
      return true;
    case "pass":
      if (st.phase !== "guess" || !myTurn || p.role !== "op" || a.tn !== st.tn || !st.tried) return false;
      endTurn(st, env);
      return true;
  }
  return false;
}

// ---------- robots ----------
export const BOT_NAMES = ["Robert le Robot", "Bip-Bip", "Gégé 3000", "Ordi-Nathalie", "Mme Michu", "Le Grille-Pain"];
const BOT_CLUES = ["Vacances", "Danger", "Soirée", "Famille", "Argent", "Musique", "Sport", "Amour", "Bizarre", "Chaleur", "Hiver", "Bruit", "Mystère", "Enfance", "Fatigue", "Voyage", "Bonheur", "Colère", "Gourmandise", "Lumière"];
export const isBot = (st, u) => !!(st.bots && st.bots[u]);

// Le coup qu'un joueur de test doit jouer maintenant, ou null. Il triche un peu (il connaît la grille) pour que la partie avance.
// Un Indic de test ne joue que si aucun vrai Indic de son équipe n'est là.
export function botMove(st, env) {
  if (!st.bots || !Object.keys(st.bots).length || !env.key) return null;
  if (st.phase === "cover") {
    const u = spyOf(st, st.turn), can = st.rev.map((r, i) => (!r && env.key[i] === st.cover ? i : -1)).filter((i) => i >= 0);
    return isBot(st, u) && can.length ? { u, a: { t: "cover", i: can[Math.floor(env.rand() * can.length)], tn: st.tn } } : null;
  }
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

// Le palmarès de fin de manche, tiré du journal des indices.
export function awards(st, tv = () => false) {
  const isTv = (u) => u === "#" || tv(u);
  const out = [], good = {}, tour = {}, gift = {}, add = (o, u) => { if (u && !isTv(u)) o[u] = (o[u] || 0) + 1; };
  let best = null, killer = null;
  for (const l of st.log || []) {
    const mine = l.hits.filter((h) => h.t === l.team).length;
    if (mine > 1 && (!best || mine > best.k)) best = { k: mine, l };
    for (const h of l.hits) { add(h.t === l.team ? good : h.t === "n" ? tour : h.t === "k" ? {} : gift, h.by); if (h.t === "k" && !isTv(h.by)) killer = h.by; }
  }
  const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1])[0];
  if (killer) out.push({ id: "meme", u: killer, t: "k" });
  if (best) out.push({ id: "cerveau", u: best.l.by, t: best.l.team, n: best.k, w: `${best.l.w} ${best.l.n}` });
  if (top(good) && top(good)[1] > 1) out.push({ id: "flair", u: top(good)[0], n: top(good)[1] });
  if (top(gift) && top(gift)[1] > 1) out.push({ id: "double", u: top(gift)[0], n: top(gift)[1] });
  if (top(tour) && top(tour)[1] > 1) out.push({ id: "guide", u: top(tour)[0], n: top(tour)[1] });
  return out.slice(0, 4);
}

// Chrono : la recherche s'arrête à la fin du temps ; pour l'indice, il ne fait que mettre la pression.
export function timeUp(st, env) {
  if (st.phase !== "guess" || !st.deadline || env.now < st.deadline) return false;
  endTurn(st, env);
  return true;
}
