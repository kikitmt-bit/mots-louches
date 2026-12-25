// L'application : accueil, salon, partie.
import * as E from "./engine.js";
import { face, badge, icon, preload } from "./faces.js";
import { qrSvg } from "./qr.js";
import { makeHost, bossOf, isTv, TV } from "./host.js";
import { play, buzz, unlock, isMuted, setMuted, isMusic, setMusic, music, isReady } from "./sound.js";
import { REACT, sticker, throwReaction, announce, confetti, drawTeams, stopDraw } from "./fx.js";

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const params = new URLSearchParams(location.search), LOCAL = params.get("local");
const TELE = params.has("tele"), FAST = params.has("rapide"); // TELE : cet écran est le plateau commun (télé ou tablette)
const PRE = LOCAL ? `ml_${LOCAL}_` : "ml_";
const store = { get(k) { try { return localStorage.getItem(PRE + k); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(PRE + k) : localStorage.setItem(PRE + k, v); } catch {} } };
const T = { r: "Moustaches", b: "Binocles", n: "Touriste", k: "Mémé Tromblon" };
const safe = (t) => (T[t] ? t : "");

let net = null, host = null, ready = null;
let code = null, meta = null, members = {}, st = null, priv = null;
let targets = new Set(), clueN = 1, warned = null; // ce que prépare le Cerveau, sur son téléphone seulement
let sel = null, pending = null, lastId = 0, hostGone = 0, endSeen = null, unsub = [], wake = null;

const uid = () => net && net.uid;
const name = (u) => esc(isTv(members[u]) ? "La télé" : (members[u] && members[u].name) || (st && ((st.bots && st.bots[u]) || (st.guests && st.guests[u]))) || "?");
const online = (u) => !!(st && (E.isBot(st, u) || E.isGuest(st, u))) || (!!members[u] && members[u].online !== false);
const people = () => Object.keys(members).filter((u) => online(u) && !isTv(members[u])); // un téléphone chacun
const guests = () => Object.keys((st && st.guests) || {}); // les joueurs sans téléphone
const count = () => people().length + guests().length;
const hasTv = () => Object.values(members).some((m) => isTv(m) && m.online !== false);
const mine = () => (st && E.actor(st, uid())) || {};
const hand = () => (playing() && (st.share || {})[uid()]) || ""; // téléphone que l'équipe se passe : "r", "b", ou "rb" pour les deux
const turnKey = () => `${st.gid}:${st.turn}:${(st.log || []).length}`; // change dès que l'indice est donné ou que le tour passe
let opened = ""; // le tour pour lequel le Cerveau a dit « c'est moi » ; ailleurs, la grille secrète reste cachée
const veiled = () => !!hand() && opened !== turnKey();
const gated = () => veiled() && st.phase !== "guess" && hand().includes(st.turn);
const boss = () => meta && bossOf(members, meta.host);
const isBoss = () => TELE || boss() === uid();
const isHost = () => meta && meta.host === uid();
const playing = () => E.isPlaying(st);
const myTurn = () => playing() && (mine().team === st.turn || mine().team === "x");
const canPick = () => st.phase === "guess" && (TELE || (myTurn() && mine().role === "op"));
const canAim = () => st.phase === "clue" && myTurn() && mine().role === "spy" && !gated();
const soloOp = () => { const l = E.opsOf(st, safe(st.turn)); return !hasTv() && l.length === 1 ? l[0] : null; }; // une seule personne devine : on lui parle à elle, pas à « l'équipe »
const canCover = () => st.phase === "cover" && myTurn() && mine().role === "spy" && !gated();
const present = () => ({ players: Object.fromEntries(Object.entries(st.players).filter(([u]) => online(u) || guests().length)) }); // entre joueurs qui se partagent les téléphones, un téléphone en veille n'enlève personne
const problem = () => E.startProblem(present(), hasTv()) || (guests().length && !people().length ? "Il faut au moins un téléphone" : null);
const sfx = (n, x) => { if (TELE || !hasTv()) play(n, x); }; // avec une télé, c'est elle qui fait les bruits

// ---------- connexion ----------
function connect() {
  return (ready ??= import(LOCAL ? "./localnet.js" : "./net.js").then(async (m) => { await m.init(); net = m; }).catch((e) => { ready = null; throw e; }));
}
const ROOM = TELE ? "teleroom" : "room";
function say(t) { $("#home-msg").textContent = t; }
let toastT;
function toast(t) { $("#toast").textContent = t; $("#toast").hidden = false; clearTimeout(toastT); toastT = setTimeout(() => ($("#toast").hidden = true), 3000); }
function show(id) { document.body.dataset.screen = id; for (const s of ["home", "lobby", "game"]) $("#" + s).hidden = s !== id; if (id !== "game") delete document.body.dataset.turn; }

async function enter(create) {
  const n = TELE ? TV : $("#in-name").value.trim();
  if (!n || (!TELE && n === TV)) { say("Écris d'abord ton prénom."); $("#in-name").focus(); return; }
  if (!TELE) store.set("name", n);
  let c = $("#in-code").value.trim().toUpperCase();
  if (!create && !/^[A-Z]{4}$/.test(c)) { say("Le code fait 4 lettres."); $("#in-code").focus(); return; }
  say(create ? "Création de la partie…" : "Connexion…");
  $("#btn-create").disabled = $("#btn-join").disabled = true;
  try {
    await connect();
    if (create) {
      const abc = "ABCDEFGHJKLMNPRSTUVWXYZ";
      do c = Array.from({ length: 4 }, () => abc[Math.floor(Math.random() * abc.length)]).join(""); while (await net.getMeta(c));
      await net.createRoom(c);
      await net.joinRoom(c, { name: n, joined: Date.now() });
      const s = E.newRoom(); s.opts.custom = E.cleanCustom(store.get("custom") || ""); s.opts.family = !store.get("piment");
      await net.writeState(c, s);
    } else {
      if (!(await net.getMeta(c))) { say(`Aucune partie avec le code ${c}.`); store.set(ROOM, null); return; }
      await net.joinRoom(c, { name: n, joined: Date.now() });
      const s = await net.readState(c);
      if (s && s.game !== E.GAME) { net.leave(c); say("Ce code est celui d'un autre jeu."); store.set(ROOM, null); return; }
    }
    say("");
    open(c);
  } catch (e) { console.error(e); say("Connexion impossible. Vérifie ton réseau et réessaie."); }
  finally { $("#btn-create").disabled = $("#btn-join").disabled = false; }
}

function open(c) {
  code = c; st = null; queue = []; holding = false; autoSent = false;
  store.set(ROOM, c);
  history.replaceState(null, "", link(c, LOCAL, TELE));
  host = makeHost(net, c, () => members, FAST ? 150 : 2200);
  unsub = [
    net.listenMeta(c, (m) => { meta = m; host.wanted = isHost(); if (host.wanted) host.become(); else host.stop(); render(); }),
    net.listenMembers(c, (m) => { members = m || {}; host.sync(); render(); sitDown(); }),
    net.listenPrivate(c, (p) => { priv = p; render(); }),
    net.listenState(c, (s) => { if (s && s.game === E.GAME) { queue.push(s); if (!holding) nextState(); } }),
  ];
  keepAwake();
}
function link(c, local, tele) { return `${location.origin}${location.pathname}?${local ? `local=${encodeURIComponent(local)}&` : ""}${tele ? "tele&" : ""}r=${c}`; }
// En arrivant au salon, on est placé tout seul dans une équipe (et on peut en changer).
let autoSent = false;
function sitDown() {
  if (TELE || autoSent || !st || st.phase !== "lobby" || !members[uid()] || !meta) return;
  autoSent = true;
  if (!st.players[uid()]) act("seat", { auto: true });
}
const home = () => { const q = [LOCAL && `local=${encodeURIComponent(LOCAL)}`, TELE && "tele"].filter(Boolean).join("&"); return location.pathname + (q ? "?" + q : ""); };
async function quit() {
  if (!(await ask("Quitter la partie ?", "Tu pourras revenir avec le code.", "Quitter"))) return;
  if (!playing() && !TELE) act("seat", { team: null }); // il part vraiment : sa place se libère
  unsub.forEach((f) => f && f()); host.stop(); store.set(ROOM, null);
  try { await Promise.race([net.leave(code), new Promise((r) => setTimeout(r, 1500))]); } catch {}
  location.href = home();
}

function act(t, data = {}) {
  lastId = Math.max(Date.now(), lastId + 1, ((st && st.done[uid()]) || 0) + 1);
  pending = { id: lastId, at: Date.now() };
  net.sendAct(code, { id: lastId, t, ...data }).catch((e) => { console.error(e); toast("Action non envoyée, réessaie."); });
}

async function keepAwake() {
  if (!code || wake || !navigator.wakeLock || document.hidden) return;
  try { wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => (wake = null)); } catch {}
}
document.addEventListener("visibilitychange", () => {
  if (!code) return;
  if (!LOCAL) net.setOnline(code, !document.hidden).catch(() => {});
  if (!document.hidden) keepAwake();
});

let offSince = 0;
// Si l'hôte est parti (ou ne répond plus), un autre téléphone prend le relais.
setInterval(() => {
  if (!code || !meta || !st) return;
  host.tick();
  if (playing() && !holding) { drawTime(); drawBar(); }
  music(TELE && (st.phase === "lobby" || playing()));
  offSince = net.connected ? 0 : offSince || Date.now();
  $("#offline").hidden = !offSince || Date.now() - offSince < 2500;
  if (isHost() || !net.connected || document.hidden) { hostGone = 0; return; }
  const stuck = pending && Date.now() - pending.at > 6000;
  if (online(meta.host)) hostGone = 0; else hostGone ||= Date.now();
  const first = Object.keys(members).filter(online).sort()[0] === uid();
  if (stuck || (hostGone && first && Date.now() - hostGone > 4000)) { hostGone = 0; if (pending) pending.at = Date.now(); net.setHost(code).catch((e) => console.error("relais", e)); }
}, 500);

// ---------- réactions aux changements ----------
const LINES = {
  ok: ["Bien vu !", "Quel flair !", "Trop fort.", "Les doigts dans le nez."],
  wrong: ["Cadeau pour l'équipe d'en face.", "Ils vous remercient.", "Aïe aïe aïe."],
  fant: ["Cadeau pour le fantôme.", "Le fantôme vous remercie.", "Aïe aïe aïe."],
  n: ["Il cherchait juste la plage.", "Il voulait une photo.", "Perdu, comme vous."],
};
let flashT, holding = false, queue = [], susp = null;

// Mémé dort entre les deux équipes. À chaque erreur (visible de tous), son sommeil est plus léger : c'est du décor, seul son mot la fait tirer.
const HUMEUR = [["dort", "Mémé dort"], ["oeil", "Mémé ouvre un œil…"], ["gronde", "Mémé est réveillée, et de mauvais poil !"], ["1", "Mémé sort le tromblon !"]];
const humeur = (s) => { const n = (s.log || []).reduce((a, l) => a + (l.hits || []).filter((h) => h.t !== l.team).length, 0); return s.last && s.last.t === "k" ? 3 : n >= 6 ? 3 : n >= 4 ? 2 : n >= 2 ? 1 : 0; };
const memeImg = (n) => `<img src="images/meme-${HUMEUR[n][0]}.webp" alt="" draggable="false">`;
const memePic = (n) => memeImg(n) + (n ? "" : "<i>z</i><i>z</i><i>z</i>");
const tir = () => `<div class="tir">${memeImg(2)}<div class="arme">${memeImg(3)}</div></div><i class="coup"></i>`; // au coup de feu, tout devient noir

// Les états arrivent dans l'ordre. Avant de montrer une carte retournée, un court suspense : la carte tremble, tambour.
function nextState() {
  const s = queue.shift(); if (!s) return;
  const p = st, l = s.last, reveal = p && p.gid === s.gid && l && l.by && l.tn !== (p.last && p.last.tn);
  const go = () => { susp = null; holding = false; st = s; onState(p); nextState(); };
  if (!reveal || FAST || document.hidden || queue.length > 1) return go();
  holding = true; susp = l.i; sel = null; render(); sfx("drum"); setTimeout(go, 850);
}

function flash(l, team, after, eveil) {
  const t = safe(l.t), f = $("#flash"), el = $("#grid").children[l.i], r = el && el.getBoundingClientRect();
  const pick = (a) => a[l.tn % a.length], ok = l.by && t === team, cur = st.log[st.log.length - 1];
  const sub = !l.by ? (l.why === "bonus" ? "Un mot recouvert, c'est cadeau." : "L'équipe fantôme a trouvé un mot.") : t === "k" ? "Elle s'est réveillée. C'est perdu !" : t === "n" ? pick(LINES.n) : ok ? pick(LINES.ok) : pick(st.ghost ? LINES.fant : LINES.wrong);
  sfx(t === "k" ? "meme" : t === "n" ? "meh" : ok ? "good" : l.by ? "bad" : "flip", ok && cur ? cur.hits.filter((h) => h.t === team).length - 1 : 0);
  buzz(t === "k" ? [40, 700, 40, 180, 40, 500, 700] : ok ? 40 : [80, 60, 80]);
  clearTimeout(flashT);
  const show = TELE || !hasTv(); // avec une télé, tout le monde regarde la télé
  if (show) {
    if (r) { f.style.setProperty("--x", r.left + r.width / 2 + "px"); f.style.setProperty("--y", r.top + r.height / 2 + "px"); }
    f.hidden = true; f.className = "t-" + t;
    f.innerHTML = `${t === "k" ? "" : `<img class="sun" src="css/rayons.webp" alt="">`}<b class="wd">${esc(st.words[l.i])}</b>${t === "k" ? tir() : `<div class="big">${face(t, l.i)}</div>`}<strong>${t === "k" ? T.k : t === "n" ? "Un touriste" : T[t]}</strong><span>${sub}</span>${t !== "k" && eveil ? `<em class="eveil">${memeImg(eveil)}<b>${HUMEUR[eveil][1]}</b></em>` : ""}`;
    void f.offsetWidth; f.hidden = false;
  }
  flashT = setTimeout(() => { f.hidden = true; if (st.phase === "end") endDialog(); else after && after(); }, FAST ? 250 : t === "k" ? 4600 : eveil ? 2500 : 1700);
  f.classList.toggle("lent", !!eveil && t !== "k");
}

function onState(p) {
  if (pending && st.done[uid()] >= pending.id) pending = null;
  if (sel != null && (st.rev[sel] || !canPick())) sel = null;
  const fresh = !p, newRound = p && p.gid !== st.gid && playing(), flipped = p && !newRound && st.phase !== "lobby" && st.last && st.last.tn !== (p.last && p.last.tn);
  if ($("#dlg").open && (newRound || (p && st.phase === "lobby" && p.phase !== "lobby"))) $("#dlg").close();
  const aim = canAim() && (fresh || newRound || p.phase !== "clue" || p.turn !== st.turn);
  if (aim || newRound) { targets.clear(); clueN = 1; warned = null; }
  if (st.phase === "lobby" && p && p.phase !== "lobby") autoSent = false;
  render(); sitDown();
  const team = T[safe(st.turn)], swap = p && !newRound && playing() && p.turn !== st.turn;
  const call = () => { if (aim || canCover()) { play("mine"); buzz(120); } else sfx("turn"); announce(aim && !hand() ? "À toi !" : `Au tour des ${team}`, aim && !hand() ? "Trouve un indice" : "", safe(st.turn), heads(safe(st.turn))); };
  if (flipped) flash(st.last, p.turn, swap ? call : null, humeur(st) > humeur(p) ? humeur(st) : 0);
  else if (st.phase === "end" && endSeen !== st.gid && $("#flash").hidden) endDialog();
  else if (newRound) {
    const me = mine(), h = hand();
    play("mine"); if (h) announce(h === "rb" ? `Les ${team} commencent` : `Téléphone des ${T[h]}`, h === "rb" ? "Un seul téléphone : passez-le vous" : (st.players[uid()] || {}).team !== h ? "Prête-le-leur, ils n'en ont pas" : `Les ${team} commencent`, h === "rb" ? safe(st.turn) : h, heads(h === "rb" ? safe(st.turn) : h));
    else announce(TELE || !me.team ? `Les ${team} commencent` : me.role === "spy" ? "Tu es le Cerveau" : "Tu es Indic", TELE || !me.team ? "25 mots sur la table" : me.team === "x" ? "pour les deux équipes" : st.ghost ? "contre l'équipe fantôme" : `chez les ${T[me.team]}`, me.team === "b" || me.team === "r" ? me.team : safe(st.turn), TELE || !me.team || me.team === "x" ? heads(safe(st.turn)) : pic(uid(), me.team));
  } else if (p && st.whistle && st.whistle.tn !== (p.whistle && p.whistle.tn)) { sfx("whistle"); announce("Indice refusé !", `${plain(st.whistle.by)} a sifflé la faute`, safe(st.turn), pic(st.whistle.by, (st.players[st.whistle.by] || {}).team)); }
  else if (swap) call();
  if (p && p.phase === "clue" && st.phase === "guess") {
    sfx("clue"); if (!(mine().role === "spy" && mine().team === st.turn)) announce(`${st.clue.w.toUpperCase()} ${st.clue.n}`, hand().includes(st.turn) ? (soloOp() ? `Passe le téléphone à ${plain(soloOp())}` : `Montre le téléphone aux ${team}`) : `L'indice des ${team}`, safe(st.turn), pic(E.spyOf(st, st.turn), st.turn));
    if (myTurn() && mine().role === "op") buzz([60, 40, 60]);
  }
  if (p && !newRound && playing() && p.turn === st.turn && !p.deadline && st.deadline && !st.opts.timer) { sfx("hourglass"); announce("Plus qu'une minute !", "Le sablier est lancé", safe(st.turn), heads(safe(st.turn))); }
  if (p && st.react && st.react.id !== (p.react && p.react.id)) { throwReaction(st.react.e, T[(st.share || {})[st.react.u]] || plain(st.react.u)); sfx("react" + st.react.e); }
  if (p && st.phase === "lobby" && st.draw && st.draw !== p.draw) {
    const all = Object.entries(st.players);
    if (TELE || !hasTv()) drawTeams(all.map(([u, x]) => ({ team: x.team, spy: x.role === "spy", html: who(u, x.team) })), T, all.every(([, x]) => x.team === "r"), sfx);
  } else if (st.phase !== "lobby") stopDraw();
  if (p && st.phase === "lobby" && Object.keys(st.players).length > Object.keys(p.players).length) sfx("join");
}
const plain = (u) => (members[u] && members[u].name) || (st.bots && st.bots[u]) || (st.guests && st.guests[u]) || "?";

function render() {
  if (!code || !st || !meta) return;
  if (st.phase === "lobby") { show("lobby"); renderLobby(); } else { show("game"); renderGame(); }
}

// ---------- salon ----------
const html = new Map(); // n'écrit dans la page que ce qui a changé
function put(s, h) { if (html.get(s) === h) return; html.set(s, h); $(s).innerHTML = h; }

// Chaque joueur a une tête de son équipe, toujours la même pendant la soirée.
const pic = (u, t) => (t !== "r" && t !== "b" ? face("n", 1) : face(t, Math.max(0, E.teamOf(st, t).indexOf(u)) + (t === "b" ? 1 : 0)));
const mug = (u, t) => `<span class="mug">${pic(u, t)}</span>`;
const heads = (t) => E.teamOf(st, t).slice(0, 4).map((u) => pic(u, t)).join("") || face(t, 0) + face(t, 1);
function who(u, t) {
  const edit = st.phase === "lobby" && E.isGuest(st, u) && !TELE, tag = edit ? "button" : "span"; // sans téléphone : on le touche pour le changer de place ou le retirer
  return `<${tag} class="p ${online(u) ? "" : "off"}${edit ? " edit" : ""}" ${edit ? `data-guest="${esc(u)}" aria-label="Changer ${name(u)}"` : ""}>${mug(u, t)}<span>${name(u)}${u === uid() ? " (toi)" : E.isBot(st, u) ? " <i>(robot)</i>" : online(u) ? "" : " <i>(absent)</i>"}</span></${tag}>`;
}
function teamHtml(t) {
  const me = uid(), spy = E.spyOf(st, t), ops = E.ownOps(st, t), p = mine(), n = E.teamOf(st, t).length, x = E.teamOf(st, "x")[0];
  const on = (role) => p.team === t && p.role === role;
  const btn = (role, text, off) => (TELE ? "" : `<button data-seat="${t}:${role}" aria-pressed="${on(role)}" ${off ? "disabled" : ""}>${on(role) ? "C'est toi" : text}</button>`);
  return `<div class="team ${t}"><span class="wm">${badge(t)}</span><h2>${badge(t)}${T[t]}</h2>
    <div class="role"><p>Le Cerveau</p><div class="who">${spy ? who(spy, t) : `<i>${n ? "Tiré au sort" : "Place libre"}</i>`}</div>${btn("spy", "Être le Cerveau", spy && spy !== me && online(spy) && !E.isBot(st, spy) && !E.isGuest(st, spy))}</div>
    <div class="role grow"><p>${ops.length === 1 && !hasTv() ? "L'Indic" : "Les Indics"}</p><div class="who">${ops.map((u) => who(u, t)).join("") || (x ? `<i>${name(x)}, pour les deux</i>` : "") || (hasTv() && n ? `<i>Ceux qui jouent sur ${TELE ? "cet écran" : "la télé"}</i>` : !n && E.teamOf(st, E.other(t)).length > 1 && count() < 4 ? "<i>Un fantôme</i>" : "<i>Personne</i>")}</div>${btn("op", "Être Indic")}</div></div>`;
}
// Combien de téléphones ? La réponse, pour ceux qui sont là.
function phonesHtml() {
  const n = count(), p = people().length, g = guests().length, s = (k, w) => `${k} ${w}${k > 1 ? "s" : ""}`;
  if (n < 2) return "Écris le prénom de tout le monde, même de ceux qui n'ont pas de téléphone. <b>Un seul téléphone suffit. Le mieux, c'est deux : un par équipe.</b>";
  const head = `<b>${s(n, "joueur")}, ${s(p, "téléphone")} : `;
  if (!g) return `${head}chacun le sien.</b> Quelqu'un n'a pas de téléphone ? Écris son prénom.`;
  if (n < 4) return `${head}ça marche.</b> Vous jouerez ensemble contre un fantôme. Deux équipes à partir de 4 joueurs.`;
  if (p < 2) return `${head}ça marche,</b> vous vous le passerez. Le mieux, c'est deux, un par équipe : entrez le code sur un autre téléphone.`;
  return `${head}${hasTv() ? "avec la télé, c'est l'idéal,</b>" : "parfait,</b>"} chaque équipe aura le sien.`;
}
const tvAddress = () => `${location.host}${location.pathname.replace(/index\.html$/, "")}tv`;
function renderLobby() {
  $("#lobby-code").textContent = code;
  $("#add").hidden = TELE; if (!pending) adding = [];
  put("#names", [...people(), ...guests()].map((u) => { const t = (st.players[u] || {}).team, g = E.isGuest(st, u); return `<${g ? "button" : "span"} class="nom ${safe(t)}" ${g ? `data-guest="${esc(u)}" aria-label="Changer ${name(u)}"` : ""}>${g ? "" : icon("phone")}${name(u)}</${g ? "button" : "span"}>`; }).join(""));
  put("#phones", phonesHtml());
  put("#qr", qrSvg(link(code), { dark: "#1B1730", light: "#FFFDF6", size: 124 }));
  put("#teams", teamHtml("r") + teamHtml("b"));
  put("#tvlink", TELE ? "" : hasTv() ? `<b class="pill on">${icon("tv")}Télé connectée</b>` : `<button class="pill" data-do="tvhelp">${icon("tv")}Télé ou tablette (facultatif)</button>`);
  const rest = people().filter((u) => !st.players[u]), x = E.teamOf(st, "x")[0], h = isBoss(), o = st.opts;
  const bots = Object.keys(st.bots || {}).length, missing = ["r", "b"].some((t) => !E.spyOf(st, t) || !E.opsOf(st, t).length);
  put("#benched", (x ? `<p class="duel">${who(x, "x")} <span>devine pour les deux équipes</span></p>` : "")
    + (rest.length ? `<p>Sans équipe pour l'instant : <b>${rest.map(name).join(", ")}</b></p>` : "")
    + (h && people().length === 3 && !guests().length && !x && !bots && !hasTv() ? `<p class="pills"><button class="pill" data-do="duel">Vous êtes trois : faire un duel de Cerveaux</button></p>` : "")
    + (h && !TELE && !x && !guests().length ? `<p class="pills">${missing && (bots || people().length < 3) ? `<button class="pill" data-do="bots">${bots ? "Compléter avec des robots" : "Essayer avec des robots"}</button>` : ""}${bots ? `<button class="pill" data-do="nobots">Retirer les robots</button>` : ""}</p>` : ""));
  $("#opts").hidden = !h || TELE;
  if (h && !TELE) {
    const box = (id, on, l, s) => `<label class="check"><input type="checkbox" id="${id}" ${on ? "checked" : ""}><span>${l}<small>${s}</small></span></label>`;
    put("#o-packs", `<legend>Les mots</legend>${box("o-piment", !o.family, "Avec piment", "Ajoute des mots coquins et des gros mots, trois au plus par grille. Entre adultes !")}${box("o-loose", o.loose, "Indices à rallonge", "Autorise les noms composés et les titres : New York, Star Wars")}`);
    put("#o-timer", [[0, "Libre"], [60, "1 min"], [120, "2 min"], [180, "3 min"]].map(([v, l]) => `<button type="button" data-timer="${v}" aria-pressed="${o.timer === v}">${l}</button>`).join(""));
    if (document.activeElement !== $("#o-custom")) $("#o-custom").value = o.custom.join(", ");
    $("#opts-sum").textContent = `(${[o.family ? "toute la famille" : "avec piment", o.timer ? `${o.timer / 60} min par tour` : "", o.loose ? "indices à rallonge" : "", o.custom.length ? `${o.custom.length} mot${o.custom.length > 1 ? "s" : ""} à vous` : ""].filter(Boolean).join(", ")})`;
  }
  const why = problem(), ghost = !why && ["r", "b"].some((t) => !E.teamOf(present(), t).length), alone = count() + bots < (hasTv() ? 1 : 2), first = !st.draw && count() > 3; // d'abord le tirage, ensuite la partie
  put("#lobby-foot", (st.score.r + st.score.b ? `<p class="small">Manches gagnées : Moustaches ${+st.score.r}, Binocles ${+st.score.b}</p>` : "") + (h
    ? `${ghost ? `<p class="small">Une seule équipe : vous jouerez ensemble contre une équipe fantôme.</p>` : ""}<div class="row"><button class="btn ${first ? "" : "ghost"}" data-do="mix" ${alone ? "disabled" : ""}>Tirer au sort</button><button class="btn grow ${first ? "ghost" : ""}" data-do="start" ${why ? "disabled" : ""}>${alone ? (TELE ? "En attente de joueurs…" : "Ajoute des joueurs") : why || "Lancer la partie"}</button></div>`
    : `<p><b>${why ? why + "." : "Tout est prêt."}</b> ${name(boss())} lancera la partie.</p>`));
}

// ---------- partie ----------
const turnName = () => (st.phase === "end" ? st.win : st.turn);
function renderGame() {
  const p = mine(), key = st.key || (p.role === "spy" && !veiled() && priv && priv.gid === st.gid ? priv.key : null), turn = safe(st.turn), over = st.phase === "end";
  document.body.dataset.turn = safe(turnName());
  const role = over ? ["Partie finie", ""] : hand() ? (hand() === "rb" ? ["Au tour des", T[turn]] : ["Téléphone", T[hand()]]) : !p.team ? ["Tu regardes", ""] : p.team === "x" ? ["Indic", "des deux équipes"] : [p.role === "spy" ? "Cerveau" : "Indic", T[p.team]];
  const sc = (t) => `<div class="score ${t} ${!over && turn === t ? "on" : ""}" role="img" aria-label="${T[t]} : ${+st.left[t]} mots restants">${badge(t)}${+st.left[t]}</div>`;
  put("#g-top", TELE ? `<span>Pour rejoindre : <b>${esc(code)}</b></span><div class="meme n${humeur(st)}">${memePic(humeur(st))}</div><span class="tools">${[["music", isMusic() ? "Couper la musique" : "Remettre la musique", isMusic() ? "music" : "nomusic"], ["mute", isMuted() ? "Remettre le son" : "Couper le son", isMuted() ? "mute" : "sound"], ["full", "Plein écran", "full"], ["menu", "Menu", "menu"]].map(([d, l, i]) => `<button class="ico" data-do="${d}" aria-label="${l}" title="${l}">${icon(i)}</button>`).join("")}</span>`
    : `${sc("r")}<div class="meme n${humeur(st)}" role="img" aria-label="${HUMEUR[humeur(st)][1]}">${memePic(humeur(st))}</div><div id="g-mid"><b>${role[0]}</b><span>${role[1]}</span></div>${sc("b")}<button class="ico" data-do="menu" aria-label="Menu">${icon("menu")}</button>`);
  put("#dodo", memePic(humeur(st)));
  const spy = E.spyOf(st, turn);
  put("#g-clue", over ? `<span class="say">${st.win === st.ghost ? "L'équipe fantôme gagne" : `Les ${T[safe(st.win)]} gagnent`}</span>`
    : st.phase === "cover" ? `<span class="say">${canCover() ? (st.cover === st.ghost ? "L'équipe fantôme joue" : "Indice refusé : c'est cadeau") : st.cover === st.ghost ? `${name(spy)} fait jouer l'équipe fantôme` : `${name(spy)} recouvre un mot`}</span>`
    : st.phase === "clue" ? `${canAim() ? "" : `<span class="mug think">${pic(spy, turn)}</span>`}<span class="say">${canAim() ? `Trouve un indice pour ${soloOp() ? name(soloOp()) : "ton équipe"}` : `${name(spy)} cherche un indice<span class="dt"><i></i><i></i><i></i></span>`}</span><span class="time" hidden></span>`
    : `<span class="mug">${pic(spy, turn)}</span><button class="bulle" data-do="clues" aria-label="Revoir les indices"><span class="clueword">${esc(st.clue.w)}</span><span class="cluenum">${esc(st.clue.n)}</span></button><span class="cote"><span class="tries">${tries()}</span><span class="time" hidden></span></span>`);
  $("#gate").hidden = !gated();
  if (gated()) put("#gate", `<div class="mug">${pic(spy, turn)}</div><p>Passe le téléphone à</p><strong>${name(spy)}</strong><p>Cerveau des ${T[turn]}</p><button class="btn" data-do="open">C'est moi, ${name(spy)}</button><p class="small">La grille secrète va s'afficher. <br>Les autres, on ne regarde pas !</p><button class="pill" data-do="menu">${icon("menu")}Menu</button>`);
  for (const t of ["r", "b"]) put("#panel-" + t, panel(t));
  drawGrid(key);
  drawBar();
  drawTime();
  fitClue();
}
const tries = () => (st.guesses > 20 ? "Illimité" : st.clue.n !== "∞" && st.tried >= st.clue.n ? "Bonus" : `${+st.guesses} essai${st.guesses > 1 ? "s" : ""}`);
function panel(t) {
  const ghost = t === st.ghost, ops = E.opsOf(st, t), spy = E.spyOf(st, t), log = (st.log || []).filter((l) => l.team === t).slice(-4).reverse();
  return `<span class="wm">${badge(t)}</span><h2>${T[t]}</h2><div class="left"><b>${+st.left[t]}</b><span>mot${st.left[t] > 1 ? "s" : ""}<br>à trouver</span></div>
    <div class="crew">${ghost ? `<p class="fant">Équipe fantôme</p>` : `${spy ? `<div class="boss"><small>Le Cerveau</small>${who(spy, t)}</div>` : ""}${ops.map((u) => who(u, st.players[u].team)).join("")}`}</div>
    <ul class="log">${log.map((l) => `<li class="${l.refused ? "refused" : ""}"><b>${esc(l.w)} ${esc(l.n)}</b><span>${l.hits.map((h) => `<i class="hit-${safe(h.t)}"></i>`).join("")}</span></li>`).join("")}</ul>`;
}

function drawGrid(key) {
  const g = $("#grid"), pick = canPick() && !holding, aim = canAim(), cover = canCover();
  g.className = `${key ? "spy" : ""} ${pick ? "pick" : ""}`;
  if (g.dataset.gid !== st.gid) {
    g.dataset.gid = st.gid;
    g.innerHTML = st.words.map((w, i) => `<button class="card" style="--i:${(i % 5) + Math.floor(i / 5)}" data-i="${i}" data-was="${safe(st.rev[i])}"><span class="m"></span><span class="f"></span><span class="w">${esc(w).replace(/-/g, "-<wbr>")}</span><span class="kb"></span></button>`).join("");
    if (!st.rev.some(Boolean)) { g.classList.add("deal"); setTimeout(() => g.classList.remove("deal"), 900); }
  }
  [...g.children].forEach((c, i) => {
    const t = safe(st.rev[i]), k = key ? safe(key[i]) : "", [m, f, , kb] = c.children, own = k && k === mine().team;
    if (t && c.dataset.was !== t) c.dataset.pop = Date.now() + 2200;
    if (t && !f.innerHTML) f.innerHTML = face(t, i);
    c.dataset.was = t;
    const aimed = !t && own && targets.has(i), can = !t && (pick || (aim && own) || (cover && k === st.cover));
    c.className = `card${t ? ` rev t-${t}` : ""}${k ? ` key-${k}` : ""}${sel === i ? " sel" : ""}${aimed ? " tgt" : ""}${cover && can ? " can" : ""}${susp === i ? " susp" : ""}${c.dataset.pop > Date.now() ? " pop" : ""}`;
    if (k && c.dataset.k !== k) { c.dataset.k = k; kb.innerHTML = badge(k); }
    c.disabled = !can;
    c.setAttribute("aria-label", st.words[i] + (t ? `, ${T[t]}` : k ? `, secret : ${T[k]}` : ""));
    const marks = t ? "" : Object.keys(st.marks).filter((u) => st.marks[u] === i && u !== uid()).map((u) => `<b>${T[(st.share || {})[u]] || name(u)}</b>`).join("");
    if (c.dataset.m !== marks) { c.dataset.m = marks; m.innerHTML = marks; }
  });
  fit();
}

// Chaque mot prend la plus grande taille qui tient dans sa carte : les mots longs restent entiers.
const pen = document.createElement("canvas").getContext("2d");
function fit() {
  const g = $("#grid"); if ($("#game").hidden || !g.children.length) return;
  g.classList.toggle("mini", g.children[0].clientHeight < 58); // clavier ouvert ou petit écran : pas de place pour les emblèmes
  const css = getComputedStyle(document.documentElement), W0 = g.children[0].clientWidth - (TELE ? 16 : 5), H = g.children[0].clientHeight, spy = g.classList.contains("spy");
  const side = spy && H < 58 && innerHeight <= 520 && innerWidth > innerHeight ? 34 : 0; // téléphone couché : l'emblème est à gauche du mot
  const big = Math.max(11, Math.min(H * 0.37, W0 * 0.42, 72)), W = W0 - side;
  pen.font = `700 100px ${css.getPropertyValue("--cond")}`;
  const len = (x) => pen.measureText(x).width, sp = len(" ");
  for (const c of g.children) {
    const parts = st.words[c.dataset.i].toUpperCase().split(/(?<=-)|\s+/), one = Math.max(...parts.map(len)), rev = c.classList.contains("rev"), el = c.children[2];
    let size = Math.min(rev ? big * 0.6 : big, (W / one) * 100);
    const lines = () => { let n = 1, x = 0; for (const p of parts) { const w = (len(p) * size) / 100; if (x && x + w + (sp * size) / 100 > W) { n++; x = w; } else x += w + (sp * size) / 100; } return n; };
    const room = rev ? H * 0.45 : H - (spy && H >= 58 ? 21 : 6);
    while (size > 9 && lines() * size * 1.04 > room) size -= 1;
    el.style.fontSize = size + "px";
    el.style.transform = !rev && lines() === 1 && size < big * 0.7 ? `scaleY(${Math.min(1.6, (big * 0.7) / size)})` : ""; // un mot long gagne en hauteur ce qu'il perd en largeur
  }
}
// L'indice aussi reste entier, sur une seule ligne.
function fitClue() {
  const css = getComputedStyle(document.documentElement), len = (x) => pen.measureText(x).width;
  const cw = $(".clueword"); if (!cw) return;
  $("#g-clue").classList.toggle("long", !TELE && st.clue.w.length > 11); cw.style.fontSize = "1px";
  const box = $("#g-clue"), used = [...box.children].filter((e) => !e.hidden).reduce((a, e) => a + e.offsetWidth + (TELE ? 26 : 9), 0);
  pen.font = `400 100px ${css.getPropertyValue("--display")}`;
  cw.style.fontSize = Math.max(9, Math.min(TELE ? innerHeight * 0.085 : 32, ((box.clientWidth - used - 8) / len(st.clue.w.toUpperCase())) * 100)) + "px";
}
const refit = () => { fit(); fitClue(); };
addEventListener("resize", refit);
if (document.fonts) document.fonts.addEventListener("loadingdone", refit);

let barKey = "";
const NUMS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, "∞"];
const stickers = () => { const p = mine(); return TELE || !st.players[uid()] || (p.role === "spy" && st.phase === "guess" && myTurn()) ? "" : `<div class="stickers">${REACT.map(([l], i) => `<button data-react="${i}" aria-label="${l}">${sticker(i)}</button>`).join("")}</div>`; };
function drawBar() {
  const p = mine(); let k, h, wait = "";
  const turn = safe(st.turn), spy = p.team && p.team !== "x" && E.spyOf(st, p.team), absent = playing() && p.role === "op" && p.team !== "x" && !guests().length && (!spy || !online(spy)) && E.ownOps(st, p.team).length > (hasTv() ? 0 : 1);
  const hurry = ["clue", "guess"].includes(st.phase) && !st.ghost && !st.deadline && net.now() - st.since > E.HURRY_AFTER + 500 && (TELE || hand() === "rb" || (p.team && p.team !== "x" && !myTurn())) ? `<button class="btn ghost slim" data-do="hurry">Lancer le sablier</button>` : "";
  if (st.phase === "end") h = `<button class="btn" data-do="end">Voir le résultat</button>`;
  else if (gated()) h = "";
  else if (E.stranded(st, people(), hasTv())) h = `<span class="grow">Le téléphone des ${T[turn]} est en veille ou parti.</span>${TELE ? "" : `<button class="btn" data-do="relay">Continuer ici</button>`}`;
  else if (canCover()) h = `<span class="grow">${st.cover === st.ghost ? `Touche le mot des ${T[safe(st.ghost)]} que le fantôme va trouver` : "Touche un de tes mots pour le recouvrir"}</span>`;
  else if (canAim()) {
    k = "clue" + st.gid + st.tn; // ne pas redessiner pendant que le Cerveau écrit
    h = `<form id="clue-form" novalidate><p id="clue-err" class="msg" role="alert"></p><p class="tip small">Touche tes mots pour les compter</p><input id="clue-w" aria-label="Ton indice" placeholder="Ton indice" maxlength="28" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send"><div class="step" role="group" aria-label="Nombre de mots"><button type="button" data-step="-1" aria-label="Moins">–</button><output id="clue-n">${clueN}</output><button type="button" data-step="1" aria-label="Plus">+</button></div><button class="btn">Envoyer</button></form>`;
  } else if (canPick()) {
    h = sel != null ? `<button class="btn" data-do="guess">Retourner « ${esc(st.words[sel])} »</button>` : `<span class="grow">${soloOp() && !hand() ? (st.tried ? "Touche un autre mot" : "Touche un mot, puis retourne-le") : st.tried ? "Touchez un autre mot" : TELE ? "Touchez un mot, ici ou sur un téléphone" : hand() ? "Touchez un mot, puis retournez-le" : "Touche un mot pour le proposer à ton équipe"}</span>`;
    if (st.tried) h += `<button class="btn ghost" data-do="pass">${soloOp() ? "Je m'arrête là" : "On s'arrête là"}</button>`;
    else if (hand() === "rb" && sel == null) h += `<button class="btn ghost slim" data-do="contest">Indice interdit ?</button>`;
    h += hurry;
  } else if (absent) h = `<span class="grow">Votre Cerveau est absent.</span><button class="btn" data-do="takespy">Prendre sa place</button>`;
  else if (TELE) h = `<span class="grow">${st.phase === "clue" ? ["Chut, ça réfléchit… et Mémé dort.", "Chut… Mémé a déjà un œil ouvert.", "Chut… Mémé ne dort plus.", "Plus un geste, Mémé vise."][humeur(st)] : "Un instant…"}</span>${hurry}`;
  else if (!p.team) h = E.teamOf(st, "x").length ? "<span>Duel en cours. Tu joueras à la prochaine !</span>" : ["r", "b"].filter((t) => t !== st.ghost).map((t) => `<button class="btn ghost" data-seat="${t}:op">Aider les ${T[t]}</button>`).join("");
  else {
    wait = st.phase === "guess" ? (myTurn() ? `${soloOp() ? name(soloOp()) : "Ton équipe"} cherche. Reste de marbre.` : `Les ${T[turn]} cherchent…`) : myTurn() ? `${name(E.spyOf(st, turn))} réfléchit…` : `C'est aux ${T[turn]} de jouer`;
    const whistle = st.phase === "guess" && p.role === "spy" && p.team !== st.turn ? `<button class="btn ghost slim" data-do="contest">Indice interdit ?</button>` : "";
    h = `<div class="wait"><span>${wait}</span>${hurry || whistle}</div>${stickers()}`;
  }
  k ??= h;
  if (k !== barKey) { barKey = k; $("#g-bar").innerHTML = h; }
}
function setN(n) { clueN = n; const o = $("#clue-n"); if (o) o.textContent = n; }

let lastSec = null;
function drawTime() {
  const el = $("#g-clue .time"); if (!el) return;
  const s = st && st.deadline ? Math.max(0, Math.ceil((st.deadline - net.now()) / 1000)) : null;
  el.hidden = s == null; if (s == null) { lastSec = null; return; }
  el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  el.classList.toggle("low", s <= 10);
  if (s !== lastSec && lastSec != null && s <= 10) sfx(s === 0 ? "timeup" : s % 2 ? "tick" : "tock");
  lastSec = s;
}

// ---------- fenêtres ----------
const fr = (t) => t.replace(/ ([?!»:;])/g, "\u00a0$1").replace(/« /g, "«\u00a0"); // jamais de « ? » seul en début de ligne
let answer = null;
function ask(title, text, yes) { // une question du jeu, à la place des fenêtres grises du navigateur
  $("#ask").innerHTML = fr(`<h2>${title}</h2><p>${text}</p><div class="row two"><button class="btn ghost" data-do="no">Annuler</button><button class="btn grow" data-do="yes">${yes}</button></div>`);
  $("#ask").showModal(); return new Promise((r) => (answer = r));
}
const reply = (v) => { const f = answer; answer = null; if ($("#ask").open) $("#ask").close(); f && f(v); };
$("#ask").addEventListener("close", () => reply(false));
function dialog(h, cls = "") { $("#dlg").className = cls; $("#dlg-in").innerHTML = fr(h); if (!$("#dlg").open) $("#dlg").showModal(); $("#dlg").scrollTop = 0; }
const hist = () => ((st.log || []).length ? `<h3>Les indices</h3><ul class="hist">${st.log.map((l) => `<li class="${safe(l.team)}"><b>${esc(l.w)} ${esc(l.n)}</b>${l.by ? ` <small>${name(l.by)}</small>` : ""}${l.refused ? " <small>(refusé)</small>" : ""}<br>${l.hits.map((x) => `<em class="hit-${safe(x.t)}">${esc(x.w)}</em>`).join("") || "Rien trouvé"}</li>`).join("")}</ul>` : "");
// Les règles, une image à la fois
function rules(k = 0) {
  const mc = (w, t = "", tag = "", i = 0) => `<div class="mc ${t}">${t && t !== "kr" ? `<span>${face(t, i)}</span>` : ""}<b>${w}</b>${tag ? `<em>${tag}</em>` : ""}</div>`;
  const seuls = st && (st.phase === "lobby" ? count() < 4 && ["r", "b"].some((t) => !E.teamOf(st, t).length) && count() > 1 : !!st.ghost); // à 2 ou 3 : une seule équipe, contre un fantôme
  const pages = [
    [seuls ? "Vous contre un fantôme" : "Deux équipes, 25 mots", `<div class="demo"><div class="lineup ${seuls ? "fantome" : ""}">${face("r", 0)}${face("r", 1)}${face("b", 1)}${face("b", 0)}</div><div class="mcs">${mc("Sac")}${mc("Océan")}${mc("Curé")}${mc("Zoo")}</div></div>`,
      seuls ? `Sur 25 mots, neuf sont <b>à vous</b>, huit <b>au fantôme</b>. Retrouvez <b>tous les vôtres</b> avant lui. Seul votre Cerveau sait où ils sont.` : `Une partie des mots est aux <b>Moustaches</b>, une autre aux <b>Binocles</b>. La première équipe qui retrouve <b>tous ses mots</b> gagne. Seuls les deux Cerveaux savent où ils sont.`],
    ["Un mot, un chiffre", `<div class="demo"><div class="talk"><span class="mug">${face("r", 0)}</span><span class="bulle"><span class="clueword">Vacances</span><span class="cluenum">3</span></span></div><div class="mcs">${mc("Plage", "kr")}${mc("Avion", "kr")}${mc("Tong", "kr")}</div></div>`,
      `<b>Le Cerveau</b> donne un seul mot et un chiffre. « Vacances 3 » veut dire&nbsp;: trois de nos mots ont un rapport avec les vacances.<br><small>Pas de mot visible sur la table, pas de mot de la même famille, et aucune grimace.</small>`],
    ["Touchez, retournez", `<div class="demo"><div class="mcs">${mc("Plage", "r", "À vous&nbsp;: continuez", 1)}${mc("Pont", "n", "À personne&nbsp;: c'est fini", 1)}${mc("Zoo", "b", seuls ? "Au fantôme&nbsp;: cadeau&nbsp;!" : "En face&nbsp;: cadeau&nbsp;!", 1)}</div></div>`,
      `${seuls && count() === 2 ? "<b>L'Indic</b> touche un mot, puis le retourne" : "<b>Les Indics</b> discutent, touchent un mot, puis le retournent"}. Tant que c'est bon, vous continuez, jusqu'à <b>un essai de plus</b> que le chiffre. Sinon, ${seuls ? "le tour est fini, et votre Cerveau choisit un mot que le fantôme trouve" : "c'est à l'autre équipe"}.`],
    ["Ne réveillez pas Mémé", `<div class="demo night"><div class="lineup one">${face("k")}</div></div>`,
      `Un seul mot sur les 25 fait tirer <b>Mémé Tromblon</b>. ${seuls ? "Si vous le retournez, c'est perdu, tout de suite" : "L'équipe qui le retourne a perdu, tout de suite"}.<br><small>Les autres erreurs troublent juste son sommeil.</small>`],
  ];
  k = Math.max(0, Math.min(pages.length - 1, k)); const [t, d, x] = pages[k], last = k === pages.length - 1;
  dialog(`<div class="pg">${d}<h2>${t}</h2><p>${x}</p></div>
  ${last ? `<details class="more"><summary>Les petits détails</summary><div class="stack">
  <p><b>Combien de téléphones ?</b> Un seul suffit, quel que soit le nombre de joueurs : on se le passe. Le mieux, c'est deux, un par équipe. Et si chacun a le sien, c'est encore plus confortable. Le jeu dit toujours à qui passer le téléphone.</p>
  <p><b>Le Cerveau d'en face a triché ?</b> L'autre Cerveau peut refuser son indice : le tour s'arrête, et il recouvre un de ses propres mots.</p>
  <p><b>Ils sont trop lents ?</b> Après 30 secondes, l'équipe qui attend peut lancer un sablier d'une minute.</p>
  <p><b>0</b> veut dire « aucun mot à nous là-dedans », <b>∞</b> « autant que vous voulez ».</p>
  <p><b>Les équipes :</b> choisissez vos places, ou touchez « Tirer au sort » : le hasard fait les équipes et désigne les Cerveaux.</p>
  <p><b>À 2 ou 3 :</b> une seule équipe, contre une équipe fantôme. À chaque tour, votre Cerveau choisit le mot qu'elle trouve. Moins elle en trouve, meilleur est votre score.</p>
  <p><b>À 3, en duel :</b> deux Cerveaux s'affrontent, et le troisième devine pour les deux.</p>
  <p><b>Avec une télé ou une tablette :</b> le plateau s'affiche en grand et on peut y toucher les mots. L'idéal à plusieurs : la télé et deux téléphones, un par équipe.</p></div></details>` : ""}
  <div class="pied"><div class="dots" aria-label="Page ${k + 1} sur ${pages.length}">${pages.map((_, i) => `<i class="${i === k ? "on" : ""}"></i>`).join("")}</div>
  <div class="row two">${k ? `<button class="btn ghost" data-page="${k - 1}">Retour</button>` : `<button class="btn ghost" data-do="close">Fermer</button>`}${last ? `<button class="btn grow" data-do="close">C'est compris</button>` : `<button class="btn grow" data-page="${k + 1}">Suivant</button>`}</div></div>`);
}
function clues() { dialog(`${hist() || "<p>Aucun indice pour l'instant.</p>"}<button class="btn" data-do="close">Fermer</button>`); }
function menu() {
  const list = (t) => `<p><b>${T[t]} :</b> ${t === st.ghost ? "équipe fantôme" : E.teamOf(st, t).map((u) => name(u) + (st.players[u].role === "spy" ? " (Cerveau)" : "") + (online(u) ? "" : " (absent)")).join(", ")}</p>`, x = E.teamOf(st, "x")[0];
  dialog(`<h2>Partie ${esc(code)}</h2>${list("r")}${list("b")}${x ? `<p><b>Indic des deux :</b> ${name(x)}</p>` : ""}
  <button class="btn" data-do="close">Reprendre</button><div class="duo">${TELE ? "" : `<button class="btn ghost" data-do="share">Inviter des amis</button>`}<button class="btn ghost" data-do="rules">Comment on joue ?</button>
  ${TELE ? "" : `<button class="btn ghost" data-do="mute">${isMuted() ? "Remettre le son" : "Couper le son"}</button>${hasTv() ? "" : `<button class="btn ghost" data-do="tvhelp">Ajouter une télé</button>`}`}
  ${isBoss() && playing() ? `<button class="btn ghost" data-do="lobby">Arrêter la manche</button>` : ""}<button class="btn ghost" data-do="quit">Quitter la partie</button></div>${hist()}`);
}
const TVGAIN = "<b>C'est facultatif, mais c'est l'idéal à plusieurs :</b> la télé pour tout le monde, et deux téléphones, un par équipe. La grille s'affiche en grand, avec les sons et la musique. On choisit les mots sur le téléphone, ou sur l'écran s'il est tactile.";
function tvhome() { // à l'accueil : à quoi sert la télé, avant de changer cet appareil en grand écran
  dialog(`<h2>Une télé ou une tablette ?</h2><p>${TVGAIN}</p><p>Crée d'abord la partie sur ton téléphone. Puis, sur la télé, ouvre <b class="addr">${esc(tvAddress())}</b> et tape le code de la partie.</p>
  <button class="btn" data-do="close">Compris</button><a class="btn ghost" href="?${LOCAL ? "local=tele&" : ""}tele">Cet appareil sera le plateau</a>`);
}
function tvhelp() {
  dialog(`<h2>Sur grand écran</h2><p>${TVGAIN}</p>
  <ol><li>Sur la télé ou la tablette, ouvre le navigateur à l'adresse<br><b class="addr">${esc(tvAddress())}</b></li><li>Tape le code <b>${esc(code)}</b>.</li></ol>
  <button class="btn" data-do="close">Compris</button><button class="btn ghost" data-do="betv">Cet appareil sera le plateau</button>`);
}
const RATE = ["", "Ouf, c'était moins une.", "Pas mal du tout.", "Du travail propre.", "De vrais professionnels.", "Le fantôme n'en revient pas.", "Vous lisez dans les pensées ?", "Légendaire.", "Trop beau. Montrez vos manches."];
const PRIZE = {
  meme: (a) => ["A réveillé Mémé", ""], cerveau: (a) => ["Cerveau en or", `${a.n} mots avec « ${esc(a.w).replace(/ (\S+)$/, "\u00a0$1")} »`], flair: (a) => ["Meilleur flair", `${a.n} bons mots`],
  double: (a) => ["Agent double", `${a.n} mots offerts en face`], guide: (a) => ["Guide touristique", `${a.n} touristes trouvés`],
};
// Mémé a toujours le dernier mot
function motDeMeme(w, lost) {
  const o = E.other(w), reste = +st.left[o], n = [...String(st.gid)].reduce((a, c) => a + c.charCodeAt(0), 0), un = (a) => a[n % a.length];
  if (st.why === "meme") return un(["Qui a touché à mon mot ?", "On ne réveille pas une dame à cette heure-ci.", "Je vous avais prévenus.", "La prochaine fois, je vise."]);
  if (lost) return "Battus par un fantôme. À mon âge, on aura tout vu.";
  if (st.ghost) return un(["Un fantôme de moins dans mon salon.", "Vous l'avez vexé. Il va bouder dans l'armoire.", "J'ai dormi comme un bébé. Vous avez fini ?"]);
  if (reste === 1) return un([`À un mot près, les ${T[o]}. J'en ai renversé ma tisane.`, `Un mot, les ${T[o]}. Il vous manquait un mot.`]);
  if (reste >= 5) return un([`Les ${T[o]} ? Même mon chat joue mieux.`, `Encore ${reste} mots, les ${T[o]} ? Je me recouche.`]);
  return un(["J'ai dormi comme un bébé. Vous avez fini ?", `Bravo les ${T[w]}. Les autres, à la vaisselle.`, "Pas un coup de feu. Je m'ennuie."]);
}
function endDialog() {
  const first = endSeen !== st.gid; endSeen = st.gid;
  const w = safe(st.win), lost = w === st.ghost, x = E.teamOf(st, "x")[0], left = st.ghost && !lost ? +st.left[st.ghost] : 0;
  const devins = Object.values(st.players).filter((p) => p.role === "op").length; // « meilleur flair » n'a pas de sens quand une seule personne devine
  const prizes = E.awards(st, (u) => isTv(members[u])).filter((a) => a.id !== "flair" || devins > 1).map((a) => { const [title, more] = PRIZE[a.id](a), t = (st.players[a.u] || {}).team; return `<li>${t ? mug(a.u, t) : `<span class="mug">${face("n", 2)}</span>`}<span><b>${title}</b><br>${name(a.u)}${more ? `, ${more}` : ""}</span></li>`; }).join("");
  const wait = people().filter((u) => !st.players[u]);
  dialog(`<img class="sun" src="css/rayons.webp" alt=""><div class="lineup">${(lost ? [face("k")] : E.teamOf(st, w).slice(0, 4).map((u) => pic(u, w)).concat(x ? [face("n", 1)] : [])).map((f, i) => `<span style="--i:${i}">${f}</span>`).join("")}</div>
  <h2>${lost ? "L'équipe fantôme gagne" : st.ghost ? "Le fantôme est battu !" : `Les ${T[w]} gagnent !`}</h2>
  <p class="why">${st.why === "meme" ? (st.ghost ? "Vous avez réveillé Mémé." : `Les ${T[E.other(w)]} ont réveillé Mémé.`) : lost ? "Elle a trouvé tous ses mots avant vous." : left ? `<b>Score : ${left} sur 8.</b> ${RATE[left]}` : x ? `${name(E.spyOf(st, w))} gagne avec ${name(x)}.` : "Tous leurs mots sont trouvés."}</p>
  <div class="mot"><span class="mug">${memeImg(st.why === "meme" ? 3 : 2)}</span><span class="bulle">${motDeMeme(w, lost)}</span></div>
  <div class="tally">${["r", "b"].map((t) => `<span class="${t}">${st.ghost ? `<em>${t === st.ghost ? "Fantôme" : "Vous"}</em>` : badge(t)}${+st.score[t]}</span>`).join("<small>manches<br>gagnées</small>")}</div>
  ${prizes ? `<ul class="prizes">${prizes}</ul>` : ""}
  ${wait.length ? `<p>${wait.map(name).join(", ")} ${wait.length > 1 ? "attendent" : "attend"} une place : passez par « Équipes ».</p>` : ""}
  ${(st.log || []).length ? `<details class="played"><summary>Revoir les indices</summary>${hist()}</details>` : ""}
  <div class="bas">${isBoss() ? `<div class="row two"><button class="btn ghost" data-do="start">Rejouer<small>mêmes rôles</small></button><button class="btn grow" data-do="rotate">Rejouer<small>${!st.ghost ? "nouveaux Cerveaux" : E.teamOf(st, E.other(st.ghost)).length === 2 && !hasTv() ? "on échange" : "nouveau Cerveau"}</small></button></div>` : `<p>${name(boss())} peut relancer une manche.</p>`}
  <div class="pills">${isBoss() ? `<button class="pill" data-do="lobby">${icon("people")}Équipes et mots</button>` : ""}<button class="pill" data-do="close">${icon("grid")}Voir la grille</button></div></div>`, `fin ${lost ? "k" : w}`);
  if (first) { sfx(lost ? "lose" : "win"); if (!lost) confetti($("#dlg"), w); }
}
function guestDialog(g) {
  const p = st.players[g] || {}, b = (t, role, text) => `<button class="btn ghost" data-place="${esc(g)}:${t}:${role}">${text}</button>`, spy = (t) => { const s = E.spyOf(st, t); return s !== g && (!s || E.isGuest(st, s)); };
  dialog(`<h2>${name(g)}</h2><p>Joue sans téléphone.</p>${["r", "b"].map((t) => (spy(t) ? b(t, "spy", `Cerveau des ${T[t]}`) : "") + (p.team === t && p.role === "op" ? "" : b(t, "op", `Indic chez les ${T[t]}`))).join("")}
  <button class="btn ghost" data-place="${esc(g)}">Retirer de la partie</button><button class="btn" data-do="close">Fermer</button>`);
}
async function share() {
  const url = link(code);
  try {
    if (navigator.share && matchMedia("(pointer:coarse)").matches) await navigator.share({ title: "Mémé Tromblon", text: `Viens jouer à Mémé Tromblon ! Code : ${code}`, url });
    else { await navigator.clipboard.writeText(url); toast("Lien copié. Envoie-le à tes amis."); }
  } catch (e) { if (e.name !== "AbortError") dialog(`<h2>Le lien de la partie</h2><input class="copy" readonly value="${esc(url)}" aria-label="Lien de la partie"><button class="btn" data-do="close">Fermer</button>`); }
}

// Inscrire quelqu'un qui n'a pas de téléphone. Les prénoms pas encore reçus par l'arbitre repartent avec le suivant.
let adding = [];
function addGuest() {
  const i = $("#in-guest"), n = i.value.replace(/\s+/g, " ").trim();
  i.focus(); if (!n) return;
  const twin = [...people(), ...guests()].map(plain).concat(adding).find((x) => E.norm(x) === E.norm(n));
  if (twin) return toast(`${twin} est déjà là. Ajoute une initiale ?`);
  i.value = ""; adding.push(n); play("tap"); act("guest", { names: adding });
}

// ---------- clics ----------
function launch(rotate) {
  if (st.phase === "end" && problem()) return act("lobby"); // quelqu'un est parti : on refait les équipes
  act("start", { rotate });
}
function full() { const d = document; if (d.fullscreenElement) d.exitFullscreen(); else if (d.documentElement.requestFullscreen) d.documentElement.requestFullscreen().catch(() => {}); }
const DO = {
  rules, menu, clues, tvhelp, tvhome, share, quit, end: endDialog,
  close: () => $("#dlg").close(),
  mute: () => { setMuted(!isMuted()); if (TELE) render(); else menu(); },
  music: () => { setMusic(!isMusic()); render(); },
  full,
  betv: async () => { act("seat", { team: null }); store.set(ROOM, null); try { await Promise.race([net.leave(code), new Promise((r) => setTimeout(r, 1500))]); } catch {} location.href = link(code, LOCAL && "tele", true); },
  open: () => { opened = turnKey(); targets.clear(); clueN = 1; warned = null; barKey = ""; renderGame(); },
  relay: () => act("relay"),
  mix: () => act("mix", { uids: [...people(), ...Object.keys(st.bots || {})] }),
  duel: () => act("duel", { uids: people() }),
  bots: () => act("bots"),
  nobots: () => act("nobots"),
  start: () => launch(false),
  rotate: () => launch(true),
  hurry: () => act("hurry"),
  contest: async () => { const tn = st.tn; if (await ask("Refuser cet indice ?", "À faire s'il contient un mot de la table, un mot de la même famille, ou s'il parle de la place ou des lettres des mots. Leur tour s'arrête et tu recouvres un de tes mots.", "Refuser l'indice")) act("contest", { tn }); },
  lobby: async () => { if (st.phase === "end" || (await ask("Arrêter la manche ?", "Tout le monde revient au salon.", "Arrêter"))) act("lobby"); },
  yes: () => reply(true), no: () => reply(false),
  guess: () => { if (sel != null) act("guess", { i: sel, tn: st.tn }); },
  pass: () => act("pass", { tn: st.tn }),
  takespy: () => act("seat", { team: mine().team, role: "spy" }),
};
let reactAt = 0;
// Télécommande : les flèches se déplacent de carte en carte.
document.addEventListener("keydown", (e) => {
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -5, ArrowDown: 5 }[e.key]; if (!TELE || !step || $("#dlg").open) return;
  const a = document.activeElement, i = a && a.dataset ? +a.dataset.i : NaN, cards = $("#grid").children, btn = $("#g-bar button");
  let to = null;
  if ($("#game").hidden || (a && a.closest("#g-top") && step < 5)) return;
  if (!Number.isInteger(i)) to = step === -5 ? cards[22] : cards[12];
  else for (let j = i + step; j >= -5 && j < 30; j += step) { if (j < 0) { to = $("#g-top button"); break; } if (j > 24) { to = btn; break; } if (!cards[j].disabled) { to = cards[j]; break; } }
  if (to) { e.preventDefault(); to.focus(); }
});
document.addEventListener("click", (e) => {
  unlock();
  if (e.target === $("#dlg") && !$("#dlg").classList.contains("fin")) return $("#dlg").close();
  $("#wake").hidden = true;
  if (e.target.closest("#draw")) return stopDraw(); // on peut passer l'animation
  const b = e.target.closest("button"); if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.page) { play("tap"); rules(+d.page); }
  else if (d.do) DO[d.do]();
  else if (d.seat) { const [team, role] = d.seat.split(":"); play("tap"); act("seat", st.phase === "lobby" && mine().team === team && mine().role === role ? { team: null } : { team, role }); }
  else if (d.guest) guestDialog(d.guest);
  else if (d.place) { const [g, team, role] = d.place.split(":"); $("#dlg").close(); act(team ? "seat" : "noguest", { who: g, team, role }); }
  else if (d.timer) act("opts", { timer: +d.timer });
  else if (d.step) { play("tap"); setN(NUMS[Math.max(0, Math.min(NUMS.length - 1, NUMS.indexOf(clueN) + +d.step))]); }
  else if (d.react) { if (!pending && Date.now() - reactAt > 1200) { reactAt = Date.now(); act("react", { e: +d.react }); } }
  else if (d.i && !holding) {
    const i = +d.i; play("tap");
    if (canCover()) act("cover", { i, tn: st.tn });
    else if (canAim()) { targets.has(i) ? targets.delete(i) : targets.add(i); setN(targets.size || 1); renderGame(); }
    else { sel = sel === i ? null : i; act("mark", { i: sel, tn: st.tn }); renderGame(); }
  }
});
document.addEventListener("change", (e) => {
  if (e.target.id === "o-piment") { store.set("piment", e.target.checked ? "1" : null); act("opts", { family: !e.target.checked }); }
  if (e.target.id === "o-loose") act("opts", { loose: e.target.checked });
  if (e.target.id === "o-custom") { store.set("custom", e.target.value); act("opts", { custom: e.target.value }); }
});
document.addEventListener("submit", (e) => {
  e.preventDefault();
  if (e.target.id === "home-form") enter(false);
  if (e.target.id === "add-form") addGuest();
  if (e.target.id === "clue-form") {
    const w = $("#clue-w").value, near = E.clueWarn(st, w), why = E.clueProblem(st, w) || (near && warned !== w ? `Trop proche de « ${near} » ? Renvoie si tu es sûr` : null);
    $("#clue-err").textContent = why ? why + "." : "";
    warned = w;
    if (!why) { $("#clue-w").blur(); act("clue", { word: w, n: clueN }); }
  }
});
$("#btn-create").onclick = () => enter(true);

// ---------- démarrage ----------
$("#home-faces").innerHTML = `<span class="vise">${memeImg(3)}</span>`;
// à l'accueil, son tromblon suit le doigt ou la souris
addEventListener("pointermove", (e) => { if (!$("#home").hidden) $("#home-faces").style.setProperty("--vx", (e.clientX / innerWidth - 0.5).toFixed(3)); });
for (const [q, i] of [["#btn-rules", "help"], ["#btn-tele", "tv"], ["#btn-games", "games"]]) $(q).insertAdjacentHTML("afterbegin", icon(i));
document.querySelectorAll("[data-ic]").forEach((b) => b.insertAdjacentHTML("afterbegin", icon(b.dataset.ic)));
$("#in-name").value = store.get("name") || "";
const invite = (params.get("r") || "").toUpperCase().slice(0, 4), room = invite || store.get(ROOM) || "";
$("#in-code").value = room;
document.body.classList.toggle("tv", TELE); document.body.classList.toggle("fast", FAST);
if (TELE) { $("#btn-create").textContent = "Nouvelle partie sur cet écran"; $("#btn-join").textContent = "Afficher"; $("#home .lead").textContent = "Le plateau s'affiche ici. Vos téléphones servent de manettes."; }
else if (/^[A-Z]{4}$/.test(invite)) { document.body.classList.add("invited"); $("#home .lead").innerHTML = `On t'attend dans la partie <b>${invite}</b>.`; $("#btn-join").textContent = "Entrer dans la partie"; }
if (TELE) $("#btn-tele").hidden = true;
preload();
// lien d'invitation et prénom déjà connu, ou page rechargée : on entre directement
if (/^[A-Z]{4}$/.test(invite) && (TELE || store.get("name"))) { enter(false); if (TELE) setTimeout(() => { $("#wake").hidden = isReady(); }, 1500); }
else connect().catch(() => {});
if ("serviceWorker" in navigator && !LOCAL && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
