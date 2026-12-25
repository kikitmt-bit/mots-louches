// L'arbitre : un seul téléphone (l'hôte) applique les règles et écrit l'état. S'il disparaît, un autre prend le relais.
import * as E from "./engine.js";

// Une télé ou une tablette posée au milieu est un membre comme les autres, avec ce nom réservé.
export const TV = "#tele";
export const isTv = (m) => !!m && m.name === TV;
const on = (m) => !!m && m.online !== false;
// Qui lance et règle la partie : l'hôte, ou le premier téléphone arrivé si l'hôte est la télé (qui peut aussi lancer).
export function bossOf(members, host) {
  if (on(members[host]) && !isTv(members[host])) return host;
  return Object.keys(members).filter((u) => on(members[u]) && !isTv(members[u])).sort((a, b) => (members[a].joined || 0) - (members[b].joined || 0) || (a < b ? -1 : 1))[0] || null;
}

export function makeHost(net, code, getMembers, botDelay = 2200) {
  let st = null, key = null, active = false, busy = false, last = 0, botAt = 0, botFor = "";
  const acts = {}, unsub = {};
  const online = (u) => { if (st && (E.isBot(st, u) || E.isGuest(st, u))) return true; const m = getMembers()[u]; return !!m && m.online !== false; };
  const tv = (u) => isTv(getMembers()[u]);
  const phones = () => Object.keys(getMembers()).filter((u) => on(getMembers()[u]) && !tv(u)), nameOf = (u) => (tv(u) ? "" : (getMembers()[u] || {}).name);
  const env = () => ({ tv, phones, nameOf, board: () => Object.values(getMembers()).some((m) => isTv(m) && m.online !== false), boss: (u) => tv(u) || u === bossOf(getMembers(), net.uid), now: net.now(), rand: Math.random, online, key });
  const write = () => { st.seq++; net.writeState(code, st).catch((e) => console.error("écriture", e)); };
  const inGame = () => E.isPlaying(st);

  const shareKey = () => { for (const u of Object.keys(st.knows || {})) net.writePrivate(code, u, { gid: st.gid, key }).catch((e) => console.error("grille secrète", e)); };

  function run(u) {
    const a = acts[u];
    if (!active || !st || !a || !(a.id > (st.done[u] || 0))) return;
    const e = env(), gid = st.gid, knew = Object.keys(st.knows || {}).length;
    try { E.apply(st, e, u, a); } catch (err) { console.error("action refusée", err); }
    st.done[u] = a.id; // accusé de réception, même si l'action est refusée
    key = e.key;
    if (inGame() && (st.gid !== gid || Object.keys(st.knows).length !== knew)) shareKey();
    write();
  }
  function sync() {
    if (!active) return;
    for (const u of Object.keys(getMembers())) if (!unsub[u]) unsub[u] = net.listenAct(code, u, (a) => { acts[u] = a; run(u); });
  }
  function stop() { active = false; st = null; key = null; Object.values(unsub).forEach((f) => f()); for (const u in unsub) delete unsub[u]; }

  async function become() {
    if (active || busy) return;
    busy = true;
    try {
      const s = await net.readState(code);
      if (!s) st = E.newRoom();
      else if (s.game !== E.GAME) return;
      else st = s;
      key = st.key || null;
      if (inGame()) { // on relit la grille secrète chez les Cerveaux
        for (const u of Object.keys(st.knows)) { const p = await net.readPrivate(code, u); if (p && p.gid === st.gid) { key = p.key; break; } }
        if (!key) { Object.assign(st, { phase: "lobby", marks: {}, deadline: 0 }); console.error("grille secrète perdue"); }
        else if (st.deadline) st.deadline = Math.max(st.deadline, net.now() + 20000);
      }
      active = true; last = Date.now();
      write(); sync();
    } catch (e) { console.error("reprise impossible, nouvel essai", e); setTimeout(() => { busy = false; api.wanted && become(); }, 2000); }
    finally { busy = false; }
  }
  async function tick() {
    if (!active || busy) return;
    const t = Date.now(), gap = t - last; last = t;
    if (gap > 5000) { // téléphone réveillé : quelqu'un a peut-être pris le relais
      busy = true;
      try { const m = await net.getMeta(code); if (m && m.host !== net.uid) return stop(); } catch {} finally { busy = false; }
    }
    if (!active) return;
    const e = env();
    if (E.timeUp(st, e)) return write();
    // joueurs de test : ils attendent un peu avant chaque coup, comme de vrais joueurs
    const m = E.botMove(st, e);
    if (!m) { botFor = ""; return; }
    const k = `${st.gid}:${st.tn}:${m.a.t}`;
    if (k !== botFor) { botFor = k; botAt = t + botDelay * (m.a.t === "guess" ? 0.5 : 0.8 + Math.random() * 0.8); return; }
    if (t < botAt) return;
    botFor = "";
    if (E.apply(st, e, m.u, m.a)) write();
  }
  const api = { become, stop, sync, tick, wanted: false, get active() { return active; } };
  return api;
}
