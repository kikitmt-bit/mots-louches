// L'application : accueil, salon, partie.
import * as E from "./engine.js";
import { face, badge, preload } from "./faces.js";
import { qrSvg } from "./qr.js";
import { makeHost } from "./host.js";
import { play, buzz, unlock, isMuted, setMuted } from "./sound.js";

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const params = new URLSearchParams(location.search), LOCAL = params.get("local");
const PRE = LOCAL ? `ml_${LOCAL}_` : "ml_";
const store = { get(k) { try { return localStorage.getItem(PRE + k); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(PRE + k) : localStorage.setItem(PRE + k, v); } catch {} } };
const T = { r: "Moustaches", b: "Binocles", n: "Touriste", k: "Mémé Gâchette" };
const safe = (t) => (T[t] ? t : "");

let net = null, host = null, ready = null;
let code = null, meta = null, members = {}, st = null, priv = null;
let sel = null, pending = null, lastId = 0, hostGone = 0, endSeen = null, unsub = [], wake = null;

const uid = () => net && net.uid;
const name = (u) => esc((members[u] && members[u].name) || (st && st.bots && st.bots[u]) || "?");
const online = (u) => !!(st && st.bots && st.bots[u]) || (!!members[u] && members[u].online !== false);
const mine = () => (st && st.players[uid()]) || {};
const isHost = () => meta && meta.host === uid();
const playing = () => st && (st.phase === "clue" || st.phase === "guess");
const myTurn = () => playing() && mine().team === st.turn;

// ---------- connexion ----------
function connect() {
  return (ready ??= import(LOCAL ? "./localnet.js" : "./net.js").then(async (m) => { await m.init(); net = m; }).catch((e) => { ready = null; throw e; }));
}
function say(t) { $("#home-msg").textContent = t; }
let toastT;
function toast(t) { $("#toast").textContent = t; $("#toast").hidden = false; clearTimeout(toastT); toastT = setTimeout(() => ($("#toast").hidden = true), 3000); }
function show(id) { for (const s of ["home", "lobby", "game"]) $("#" + s).hidden = s !== id; if (id !== "game") delete document.body.dataset.turn; }

async function enter(create) {
  const n = $("#in-name").value.trim();
  if (!n) { say("Écris d'abord ton prénom."); $("#in-name").focus(); return; }
  store.set("name", n);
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
      const s = E.newRoom(); s.opts.custom = E.cleanCustom(store.get("custom") || "");
      await net.writeState(c, s);
    } else {
      if (!(await net.getMeta(c))) { say(`Aucune partie avec le code ${c}.`); store.set("room", null); return; }
      await net.joinRoom(c, { name: n, joined: Date.now() });
      const s = await net.readState(c);
      if (s && s.game !== E.GAME) { net.leave(c); say("Ce code est celui d'un autre jeu."); store.set("room", null); return; }
    }
    say("");
    open(c);
  } catch (e) { console.error(e); say("Connexion impossible. Vérifie ton réseau et réessaie."); }
  finally { $("#btn-create").disabled = $("#btn-join").disabled = false; }
}

function open(c) {
  code = c; st = null;
  store.set("room", c);
  history.replaceState(null, "", link(c, LOCAL));
  host = makeHost(net, c, () => members, params.has("rapide") ? 150 : 2200);
  unsub = [
    net.listenMeta(c, (m) => { meta = m; host.wanted = isHost(); if (host.wanted) host.become(); else host.stop(); render(); }),
    net.listenMembers(c, (m) => { members = m || {}; host.sync(); render(); }),
    net.listenPrivate(c, (p) => { priv = p; render(); }),
    net.listenState(c, (s) => { if (s && s.game === E.GAME) { const p = st; st = s; onState(p); } }),
  ];
  keepAwake();
}
function link(c, local) { return `${location.origin}${location.pathname}?${local ? `local=${encodeURIComponent(local)}&` : ""}r=${c}`; }
async function quit() {
  if (!confirm("Quitter la partie ? Tu pourras revenir avec le code.")) return;
  unsub.forEach((f) => f && f()); host.stop(); store.set("room", null);
  try { await Promise.race([net.leave(code), new Promise((r) => setTimeout(r, 1500))]); } catch {}
  location.href = location.pathname + (LOCAL ? `?local=${encodeURIComponent(LOCAL)}` : "");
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

// Si l'hôte est parti (ou ne répond plus), un autre téléphone prend le relais.
setInterval(() => {
  if (!code || !meta || !st) return;
  host.tick();
  drawTime();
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
  n: ["Il cherchait juste la plage.", "Il voulait une photo.", "Perdu, comme vous."],
};
let flashT;
function flash(l, team) {
  const t = safe(l.t), f = $("#flash"), el = $("#grid").children[l.i], r = el && el.getBoundingClientRect();
  const pick = (a) => a[l.tn % a.length], ok = l.by && t === team;
  const sub = !l.by ? "L'équipe fantôme marque un point." : t === "k" ? "Elle s'est réveillée. C'est perdu !" : t === "n" ? pick(LINES.n) : ok ? pick(LINES.ok) : pick(LINES.wrong);
  if (r) { f.style.setProperty("--x", r.left + r.width / 2 + "px"); f.style.setProperty("--y", r.top + r.height / 2 + "px"); }
  f.hidden = true; f.className = "t-" + t;
  f.innerHTML = `<div class="big">${face(t, l.i)}</div><strong>${t === "k" ? T.k : t === "n" ? "Un touriste" : T[t]}</strong><span>${sub}</span>`;
  void f.offsetWidth; f.hidden = false;
  play(t === "k" ? "meme" : t === "n" ? "meh" : ok ? "good" : "bad"); buzz(t === "k" ? [200, 80, 200, 80, 400] : ok ? 40 : [80, 60, 80]);
  clearTimeout(flashT);
  flashT = setTimeout(() => { f.hidden = true; if (st.phase === "end") endDialog(); }, t === "k" ? 3200 : 1700);
}

function onState(p) {
  if (pending && st.done[uid()] >= pending.id) pending = null;
  if (sel != null && (st.phase !== "guess" || st.rev[sel] || !myTurn())) sel = null;
  const newRound = p && p.gid !== st.gid, flipped = p && !newRound && st.phase !== "lobby" && st.last && st.last.tn !== (p.last && p.last.tn);
  if ($("#dlg").open && (newRound || (p && st.phase === "lobby" && p.phase !== "lobby"))) $("#dlg").close();
  render();
  if (flipped) flash(st.last, p.turn);
  else if (st.phase === "end" && endSeen !== st.gid && $("#flash").hidden) endDialog();
  if (p && p.phase === "clue" && st.phase === "guess") { play("clue"); if (myTurn() && mine().role === "op") buzz([60, 40, 60]); }
  if (st.phase === "clue" && myTurn() && mine().role === "spy" && (!p || newRound || p.phase !== "clue" || p.turn !== st.turn)) { if (!flipped) play("turn"); buzz(120); }
}

function render() {
  if (!code || !st || !meta) return;
  if (st.phase === "lobby") { show("lobby"); renderLobby(); } else { show("game"); renderGame(); }
}

// ---------- salon ----------
const html = new Map(); // n'écrit dans la page que ce qui a changé
function put(s, h) { if (html.get(s) === h) return; html.set(s, h); $(s).innerHTML = h; }

function teamHtml(t) {
  const me = uid(), spy = E.spyOf(st, t), ops = E.opsOf(st, t), p = mine();
  const on = (role) => p.team === t && p.role === role;
  const who = (u) => (u === me ? `${name(u)} (toi)` : E.isBot(st, u) ? `${name(u)} <i>(bot)</i>` : online(u) ? name(u) : `<i>${name(u)} (absent)</i>`);
  return `<div class="team ${t}"><h2>${T[t]}</h2><div class="pic">${face(t, t === "r" ? 0 : 1)}</div>
    <div><p>Le Cerveau</p><p class="who">${spy ? who(spy) : "<i>Place libre</i>"}</p></div>
    <button data-seat="${t}:spy" aria-pressed="${on("spy")}" ${spy && spy !== me && online(spy) && !E.isBot(st, spy) ? "disabled" : ""}>${on("spy") ? "C'est toi" : "Être le Cerveau"}</button>
    <div><p>Les Indics</p><p class="who">${ops.length ? ops.map(who).join("<br>") : "<i>Personne</i>"}</p></div>
    <button data-seat="${t}:op" aria-pressed="${on("op")}">${on("op") ? "C'est toi" : "Être Indic"}</button></div>`;
}
function renderLobby() {
  $("#lobby-code").textContent = code;
  put("#qr", qrSvg(link(code), { dark: "#1B1730", light: "#FFFDF6", size: 124 }));
  put("#teams", teamHtml("r") + teamHtml("b"));
  const rest = Object.keys(members).filter((u) => online(u) && !st.players[u]);
  const bots = Object.keys(st.bots || {}).length, missing = ["r", "b"].some((t) => !E.spyOf(st, t) || !E.opsOf(st, t).length);
  put("#benched", (rest.length ? `<p>Sans équipe pour l'instant : <b>${rest.map(name).join(", ")}</b></p>` : "")
    + (isHost() ? `<p>${missing ? `<button class="link" data-do="bots">+ ${bots ? "Compléter" : "Ajouter des joueurs de test"}</button>${bots ? "" : " pour essayer le jeu seul"}` : ""}${bots && missing ? " · " : ""}${bots ? `<button class="link" data-do="nobots">Retirer les joueurs de test</button>` : ""}</p>` : ""));
  const h = isHost(), o = st.opts;
  $("#opts").hidden = !h;
  if (h) {
    put("#o-packs", `<legend>Les mots</legend><label class="check"><input type="checkbox" id="o-family" ${o.family ? "checked" : ""}><span>Version famille<small>Sans les mots coquins ni les gros mots, pour jouer avec les enfants</small></span></label>`);
    put("#o-timer", [[0, "Libre"], [60, "1 min"], [120, "2 min"], [180, "3 min"]].map(([v, l]) => `<button type="button" data-timer="${v}" aria-pressed="${o.timer === v}">${l}</button>`).join(""));
    if (document.activeElement !== $("#o-custom")) $("#o-custom").value = o.custom.join(", ");
    $("#opts-sum").textContent = `(${[o.family ? "version famille" : "avec piment", o.timer ? `${o.timer / 60} min par tour` : "", o.custom.length ? `${o.custom.length} mots à vous` : ""].filter(Boolean).join(", ")})`;
  }
  const s = { players: Object.fromEntries(Object.entries(st.players).filter(([u]) => online(u))) };
  const why = E.startProblem(s), ghost = !why && ["r", "b"].some((t) => !E.spyOf(s, t));
  put("#lobby-foot", (st.score.r + st.score.b ? `<p class="small">Manches gagnées : Moustaches ${+st.score.r}, Binocles ${+st.score.b}</p>` : "") + (h
    ? `${ghost ? `<p class="small">Une seule équipe : vous jouerez contre une équipe fantôme.</p>` : ""}<div class="row"><button class="btn ghost" data-do="mix">Mélanger</button><button class="btn grow" data-do="start" ${why ? "disabled" : ""}>${why || "Lancer la partie"}</button></div>`
    : `<p><b>${why ? why + "." : "Tout est prêt."}</b> ${name(meta.host)} lancera la partie.</p>`));
}

// ---------- partie ----------
function renderGame() {
  const p = mine(), key = st.key || (p.role === "spy" && priv && priv.gid === st.gid ? priv.key : null), turn = safe(st.turn), over = st.phase === "end";
  document.body.dataset.turn = over ? safe(st.win) : turn;
  const role = over ? "Partie finie" : !p.team ? "Tu regardes" : `${p.role === "spy" ? "Cerveau" : "Indic"}, ${T[p.team]}`;
  const sc = (t) => `<div class="score ${t} ${!over && turn === t ? "on" : ""}" role="img" aria-label="${T[t]} : ${+st.left[t]} mots restants">${badge(t)}${+st.left[t]}</div>`;
  put("#g-top", `${sc("r")}<button id="g-menu" data-do="menu">${role}<u>Menu</u></button>${sc("b")}`);
  put("#g-clue", over ? `<span>${st.win === st.ghost ? "L'équipe fantôme gagne" : `Les ${T[safe(st.win)]} gagnent`}</span>`
    : st.phase === "clue" ? `<span>${p.role === "spy" && myTurn() ? "À toi de trouver un indice" : `${name(E.spyOf(st, turn))} cherche un indice pour les ${T[turn]}`}</span><span class="time" hidden></span>`
    : `<span class="clueword ${st.clue.w.length > 9 ? "long" : ""}">${esc(st.clue.w)}</span><span class="cluenum">${esc(st.clue.n)}</span><span class="small">Essais<br>restants : ${st.guesses > 20 ? "∞" : +st.guesses}</span><span class="time" hidden></span>`);
  drawGrid(key);
  drawBar();
  drawTime();
}

function drawGrid(key) {
  const g = $("#grid"), canPick = st.phase === "guess" && myTurn() && mine().role === "op";
  g.className = key ? "spy" : "";
  if (g.dataset.gid !== st.gid) {
    g.dataset.gid = st.gid;
    g.innerHTML = st.words.map((w, i) => `<button class="card" data-i="${i}" data-was="${safe(st.rev[i])}"><span class="m"></span><span class="f"></span><span class="w">${esc(w).replace(/-/g, "-<wbr>")}</span><span class="kb"></span></button>`).join("");
  }
  [...g.children].forEach((c, i) => {
    const t = safe(st.rev[i]), k = key ? safe(key[i]) : "", [m, f, , kb] = c.children;
    if (t && c.dataset.was !== t) c.dataset.pop = Date.now() + 2200;
    if (t && !f.innerHTML) f.innerHTML = face(t, i);
    c.dataset.was = t;
    c.className = `card${t ? ` rev t-${t}` : ""}${k ? ` key-${k}` : ""}${sel === i ? " sel" : ""}${c.dataset.pop > Date.now() ? " pop" : ""}`;
    if (k && c.dataset.k !== k) { c.dataset.k = k; kb.innerHTML = badge(k); }
    c.disabled = !!t || !canPick;
    c.setAttribute("aria-label", st.words[i] + (t ? `, ${T[t]}` : k ? `, secret : ${T[k]}` : ""));
    const marks = t ? "" : Object.keys(st.marks).filter((u) => st.marks[u] === i && u !== uid()).map((u) => `<b>${name(u)}</b>`).join("");
    if (c.dataset.m !== marks) { c.dataset.m = marks; m.innerHTML = marks; }
  });
  fit();
}

// Chaque mot prend la plus grande taille qui tient dans sa carte : les mots longs restent entiers.
const pen = document.createElement("canvas").getContext("2d");
function fit() {
  const g = $("#grid"); if ($("#game").hidden || !g.children.length) return;
  const big = innerWidth >= 700 && innerHeight >= 700 ? 34 : 21, w = g.children[0].clientWidth - 5;
  pen.font = `700 100px ${getComputedStyle(document.documentElement).getPropertyValue("--cond")}`;
  for (const c of g.children) {
    const one = Math.max(...st.words[c.dataset.i].toUpperCase().split(/(?<=-)|\s+/).map((x) => pen.measureText(x).width));
    const rev = c.classList.contains("rev"), size = Math.min(rev ? big * 0.62 : big, (w / one) * 100), el = c.children[2];
    el.style.fontSize = size + "px";
    el.style.transform = !rev && size < big * 0.8 ? `scaleY(${Math.min(1.7, (big * 0.8) / size)})` : ""; // un mot long gagne en hauteur ce qu'il perd en largeur
  }
}
addEventListener("resize", fit);
if (document.fonts) document.fonts.addEventListener("loadingdone", fit);

let barKey = "";
function drawBar() {
  const p = mine(); let k, h;
  const spy = p.team && E.spyOf(st, p.team), absent = playing() && p.role === "op" && (!spy || !online(spy)) && E.opsOf(st, p.team).length > 1;
  if (st.phase === "end") h = `<button class="btn" data-do="end">Voir le résultat</button>`;
  else if (st.phase === "clue" && myTurn() && p.role === "spy") {
    k = "clue" + st.gid + st.tn; // ne pas redessiner pendant que le Cerveau écrit
    h = `<form id="clue-form" novalidate><p id="clue-err" class="msg" role="alert"></p><input id="clue-w" aria-label="Ton indice" placeholder="Ton indice" maxlength="24" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send"><select id="clue-n" aria-label="Nombre de mots">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0, "∞"].map((n) => `<option>${n}</option>`).join("")}</select><button class="btn">Envoyer</button></form>`;
  } else if (st.phase === "guess" && myTurn() && p.role === "op") {
    h = sel != null ? `<button class="btn" data-do="guess">Retourner « ${esc(st.words[sel])} »</button>` : `<span class="grow">${st.tried ? "Touche un mot" : "Touche un mot pour le proposer à ton équipe"}</span>`;
    if (st.tried) h += `<button class="btn ghost" data-do="pass">On s'arrête là</button>`;
  } else if (absent) h = `<span class="grow">Votre Cerveau est absent.</span><button class="btn" data-do="takespy">Prendre sa place</button>`;
  else if (!p.team) h = ["r", "b"].filter((t) => t !== st.ghost).map((t) => `<button class="btn ghost" data-seat="${t}:op">Aider les ${T[t]}</button>`).join("");
  else if (st.phase === "guess") h = `<span>${myTurn() ? "Ton équipe cherche. Reste de marbre." : `Les ${T[safe(st.turn)]} cherchent…`}</span>`;
  else h = `<span>${myTurn() ? "Ton Cerveau réfléchit…" : `C'est aux ${T[safe(st.turn)]} de jouer`}</span>`;
  k ??= h;
  if (k !== barKey) { barKey = k; $("#g-bar").innerHTML = h; }
}

function drawTime() {
  const el = $("#g-clue .time"); if (!el) return;
  const s = st && st.deadline ? Math.max(0, Math.ceil((st.deadline - net.now()) / 1000)) : null;
  el.hidden = s == null; if (s == null) return;
  el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  el.classList.toggle("low", s <= 10);
}

// ---------- fenêtres ----------
function dialog(h) { $("#dlg-in").innerHTML = h; if (!$("#dlg").open) $("#dlg").showModal(); $("#dlg").scrollTop = 0; }
const hist = () => ((st.log || []).length ? `<h2>Les indices</h2><ul class="hist">${st.log.map((l) => `<li class="${safe(l.team)}"><b>${esc(l.w)} ${esc(l.n)}</b><br>${l.hits.map((x) => `<em class="hit-${safe(x.t)}">${esc(x.w)}</em>`).join("") || "Rien trouvé"}</li>`).join("")}</ul>` : "");
function rules() {
  dialog(`<h2>Comment on joue ?</h2><div class="lineup">${face("r", 0)}${face("b", 1)}${face("n", 0)}${face("k")}</div>
  <p>Deux équipes, 25 mots. La première qui retrouve <b>tous ses mots</b> gagne.</p>
  <ol><li>Dans chaque équipe, <b>le Cerveau</b> voit la grille secrète : quels mots sont à qui.</li>
  <li>Il donne <b>un seul mot et un chiffre</b>. « Océan 3 » veut dire : trois de nos mots ont un rapport avec l'océan.</li>
  <li><b>Les Indics</b> touchent un mot pour le proposer, puis valident pour le retourner. Vous avez droit à un essai de plus que le chiffre.</li>
  <li>Un mot à vous : continuez. Un touriste ou un mot adverse : c'est à l'autre équipe.</li>
  <li><b>Mémé Gâchette</b> : partie perdue, tout de suite.</li></ol>
  <p><b>Pour le Cerveau :</b> pas de mot visible sur la table, pas de mot de la même famille, et aucune grimace.</p>
  <p><b>0</b> veut dire « aucun mot à nous là-dedans », <b>∞</b> « autant que vous voulez ».</p>
  <p><b>À 2 ou 3 :</b> formez une seule équipe. Une équipe fantôme trouve un de ses mots à chaque tour.</p><button class="btn" data-do="close">Fermer</button>`);
}
function menu() {
  const list = (t) => `<p><b>${T[t]} :</b> ${t === st.ghost ? "équipe fantôme" : Object.keys(st.players).filter((u) => st.players[u].team === t).map((u) => name(u) + (st.players[u].role === "spy" ? " (Cerveau)" : "") + (online(u) ? "" : " (absent)")).join(", ")}</p>`;
  dialog(`<h2>Partie ${esc(code)}</h2>${list("r")}${list("b")}${hist()}
  <button class="btn" data-do="close">Reprendre</button><button class="btn ghost" data-do="share">Inviter des amis</button><button class="btn ghost" data-do="rules">Règles</button>
  <button class="btn ghost" data-do="mute">${isMuted() ? "Remettre le son" : "Couper le son"}</button>
  ${isHost() && playing() ? `<button class="btn ghost" data-do="lobby">Arrêter et revenir au salon</button>` : ""}<button class="btn ghost" data-do="quit">Quitter</button>`);
}
function endDialog() {
  const first = endSeen !== st.gid; endSeen = st.gid;
  const w = safe(st.win), ghost = w === st.ghost;
  if (first && !ghost) play("win");
  dialog(`<div class="lineup">${ghost ? face("k") : [0, 1, 2].map((i) => face(w, i)).join("")}</div>
  <h2>${ghost ? "L'équipe fantôme gagne" : `Les ${T[w]} gagnent !`}</h2>
  <p>${st.why === "meme" ? `Les ${T[E.other(w)]} ont réveillé Mémé Gâchette.` : ghost ? "Elle a trouvé tous ses mots avant vous." : "Tous leurs mots sont trouvés."}</p>
  <p><b>Manches gagnées :</b> Moustaches ${+st.score.r}, Binocles ${+st.score.b}</p>
  ${isHost() ? `<button class="btn" data-do="start">Rejouer, mêmes équipes</button><button class="btn ghost" data-do="lobby">Changer les équipes ou les mots</button>` : `<p>${name(meta.host)} peut relancer une manche.</p>`}
  <button class="btn ghost" data-do="close">Voir la grille</button>${hist()}`);
}
async function share() {
  const url = link(code);
  try {
    if (navigator.share && matchMedia("(pointer:coarse)").matches) await navigator.share({ title: "Mots Louches", text: `Viens jouer à Mots Louches ! Code : ${code}`, url });
    else { await navigator.clipboard.writeText(url); toast("Lien copié. Envoie-le à tes amis."); }
  } catch (e) { if (e.name !== "AbortError") prompt("Copie ce lien :", url); }
}

// ---------- clics ----------
const DO = {
  rules, menu, share, quit, end: endDialog,
  close: () => $("#dlg").close(),
  mute: () => { setMuted(!isMuted()); menu(); },
  mix: () => act("mix", { uids: [...Object.keys(members).filter(online), ...Object.keys(st.bots || {})] }),
  bots: () => act("bots"),
  nobots: () => act("nobots"),
  start: () => {
    if (st.phase === "end" && E.startProblem({ players: Object.fromEntries(Object.entries(st.players).filter(([u]) => online(u))) })) { act("lobby"); return; } // quelqu'un est parti : on refait les équipes
    act("start");
  },
  lobby: () => { if (st.phase === "end" || confirm("Arrêter cette manche pour tout le monde ?")) act("lobby"); },
  guess: () => { if (sel != null) act("guess", { i: sel, tn: st.tn }); },
  pass: () => act("pass", { tn: st.tn }),
  takespy: () => act("seat", { team: mine().team, role: "spy" }),
};
document.addEventListener("click", (e) => {
  unlock();
  if (e.target === $("#dlg")) return $("#dlg").close();
  const b = e.target.closest("button"); if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.do) DO[d.do]();
  else if (d.seat) { const [team, role] = d.seat.split(":"); play("tap"); act("seat", st.phase === "lobby" && mine().team === team && mine().role === role ? { team: null } : { team, role }); }
  else if (d.timer) act("opts", { timer: +d.timer });
  else if (d.i) { play("tap"); sel = sel === +d.i ? null : +d.i; act("mark", { i: sel, tn: st.tn }); renderGame(); }
});
document.addEventListener("change", (e) => {
  if (e.target.id === "o-family") act("opts", { family: e.target.checked });
  if (e.target.id === "o-custom") { store.set("custom", e.target.value); act("opts", { custom: e.target.value }); }
});
document.addEventListener("submit", (e) => {
  e.preventDefault();
  if (e.target.id === "home-form") enter(false);
  if (e.target.id === "clue-form") {
    const w = $("#clue-w").value, why = E.clueProblem(st, w), n = $("#clue-n").value;
    $("#clue-err").textContent = why ? why + "." : "";
    if (!why) { $("#clue-w").blur(); act("clue", { word: w, n: n === "∞" ? n : +n }); }
  }
});
$("#btn-create").onclick = () => enter(true);

// ---------- démarrage ----------
$("#home-faces").innerHTML = face("r", 0) + face("b", 1) + face("k") + face("n", 0);
$("#in-name").value = store.get("name") || "";
const room = (params.get("r") || store.get("room") || "").toUpperCase().slice(0, 4);
$("#in-code").value = room;
preload();
if (params.get("r") && store.get("name") && store.get("room") === room) enter(false); // page rechargée en pleine partie
else connect().catch(() => {});
if ("serviceWorker" in navigator && !LOCAL && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
