"""Teste tout dans Chrome, sans toucher à Firebase. Usage : python tests/test.py   (captures dans tests/captures/)"""
import functools, http.server, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "tests" / "captures"; OUT.mkdir(exist_ok=True)

class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript"}
    def log_message(self, *a): pass

srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=str(ROOT)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{srv.server_port}/"
errors = []

# 2000 parties au hasard jouées par le moteur seul, avec des tentatives de triche
SIM = """async () => {
  const E = await import('./js/engine.js'); const bad = []; const ok = (c, m) => { if (!c) bad.push(m); };
  const stat = { meme: 0, mots: 0 };
  for (let n = 0; n < 2000; n++) {
    const st = E.newRoom(), env = { host: 'a', now: 0, rand: Math.random, online: () => true, key: null };
    const go = (u, a) => E.apply(st, env, u, a), ghost = n % 3 === 0;
    go('a', { t: 'seat', team: 'r', role: 'spy' }); go('b', { t: 'seat', team: 'r', role: 'op' });
    ok(!go('c', { t: 'seat', team: 'r', role: 'spy' }), 'deux cerveaux');
    if (!ghost) { go('c', { t: 'seat', team: 'b', role: 'spy' }); ok(!go('a', { t: 'start' }), 'lancée incomplète'); go('d', { t: 'seat', team: 'b', role: 'op' }); }
    ok(!go('b', { t: 'start' }), 'lancée par un autre'); ok(go('a', { t: 'start' }), 'lancement');
    ok(new Set(st.words.map(E.norm)).size === 25, '25 mots différents'); ok(st.key === null, 'grille visible');
    ok(!go('a', { t: 'seat', team: 'r', role: 'op' }), 'cerveau devenu indic');
    let k = 0;
    while (st.phase !== 'end' && k++ < 300) {
      const t = st.turn, spy = t === 'r' ? 'a' : 'c', op = t === 'r' ? 'b' : 'd';
      ok(!go(op, { t: 'clue', word: 'xyzzy', n: 1 }), 'indic donne un indice');
      ok(!go(spy, { t: 'clue', word: st.words[st.rev.indexOf('')], n: 1 }), 'indice interdit accepté');
      ok(go(spy, { t: 'clue', word: 'xyzzy', n: 2 }), 'indice'); ok(!go(op, { t: 'pass', tn: st.tn }), 'passe sans essai');
      let g = 0;
      while (st.phase === 'guess') {
        const free = st.rev.map((x, i) => x ? -1 : i).filter((i) => i >= 0), i = free[Math.floor(Math.random() * free.length)], tn = st.tn;
        ok(go(op, { t: 'guess', i, tn }), 'essai'); ok(!go(op, { t: 'guess', i: free.find((x) => x !== i), tn }), 'double essai'); g++;
      }
      ok(g <= 3, "trop d'essais");
    }
    ok(st.phase === 'end', 'sans fin'); stat[st.why]++;
    for (const t of ['r', 'b']) ok(st.left[t] === env.key.filter((x, i) => x === t && !st.rev[i]).length, 'compte');
    ok(st.why === 'meme' || !st.left[st.win], 'gagnant');
  }
  const c = E.drawWords({ custom: ['Zaza', 'Bibi'] }); ok(c.includes('Zaza') && c.length === 25, 'mots perso');
  const cat = Object.fromEntries(E.ALL.map((x) => [x.w, x])), spice = [0, 0, 0, 0];
  let used = [];
  for (let n = 0; n < 3000; n++) {
    const fam = n % 4 === 0, g = E.drawWords({ family: fam }, used), per = {};
    ok(g.length === 25 && new Set(g.map(E.norm)).size === 25, 'grille de 25');
    const s = g.filter((w) => cat[w].spicy).length; spice[s]++;
    ok(!fam || s === 0, 'piment en version famille'); ok(s <= 3, 'trop de piment');
    g.forEach((w) => (per[cat[w].cat] = (per[cat[w].cat] || 0) + 1)); ok(Math.max(...Object.values(per)) <= 3, 'famille trop présente');
    used = [...used, ...g].slice(-400);
  }
  return { bad: [...new Set(bad)], stat, piment_par_grille: spice, mots: E.ALL.length };
}"""

with sync_playwright() as p:
    br = p.chromium.launch(channel="chrome")
    ctx = lambda: br.new_context(viewport={"width": 375, "height": 667}, device_scale_factor=2, has_touch=True)
    c = ctx()

    def player(n, room=None, context=None):
        pg = (context or c).new_page(); pg.set_default_timeout(8000)
        pg.on("pageerror", lambda e: errors.append(f"{n}: {e}"))
        pg.on("console", lambda m: errors.append(f"{n}: {m.text}") if m.type == "error" else None)
        pg.on("dialog", lambda d: d.accept())
        pg.goto(URL + f"?local={n}" + (f"&r={room}" if room else ""))
        return pg
    def join(n, room, context=None):
        pg = player(n, room, context); pg.fill("#in-name", n); pg.click("#btn-join"); pg.wait_for_selector("#lobby:not([hidden])"); return pg
    def shot(pg, n): pg.wait_for_timeout(200); pg.screenshot(path=str(OUT / f"{n}.png"))
    def clue(pg, w, n): pg.fill("#clue-w", w); pg.select_option("#clue-n", str(n)); pg.click("#clue-form .btn")

    a = player("Alice"); r = a.evaluate(SIM); print("moteur, 2000 parties :", r); assert not r["bad"]
    a.click("#btn-create"); assert "prénom" in a.inner_text("#home-msg")
    a.wait_for_timeout(300); assert a.evaluate("document.documentElement.scrollWidth <= innerWidth && document.querySelector('#home-faces').getBoundingClientRect().height < 160"), "accueil déborde"
    a.fill("#in-name", "Alice"); shot(a, "1-accueil")
    a.click("#btn-create"); a.wait_for_selector("#lobby:not([hidden])")
    code = a.inner_text("#lobby-code"); P = {"Alice": a}
    for n in ["Bruno", "Chloé", "David"]: P[n] = join(n, code)
    for n, s in [("Alice", "r:spy"), ("Bruno", "r:op"), ("Chloé", "b:spy"), ("David", "b:op")]:
        P[n].click(f'[data-seat="{s}"]'); P[n].wait_for_selector(f'[data-seat="{s}"][aria-pressed=true]')
    for q in (a, P["Bruno"]):
        wide = q.evaluate("[...document.querySelectorAll('#lobby *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).map(e => e.tagName + '.' + e.className)")
        assert not wide and q.evaluate("document.documentElement.scrollWidth <= innerWidth"), ("le salon déborde", wide)
        assert q.evaluate("document.querySelector('.team .pic').getBoundingClientRect().height < 120"), "portrait du salon trop grand"
    shot(a, "2-salon")
    a.click("summary"); a.check("#o-family"); a.wait_for_function("document.querySelector('#opts-sum').textContent.includes('famille')")
    a.fill("#o-custom", "Tonton Michel, <b>Zoé</b>, Photocopieuse"); a.locator("#o-custom").blur()
    a.click('[data-timer="120"]'); a.wait_for_selector('[data-timer="120"][aria-pressed=true]'); a.wait_for_function("document.querySelector('#opts-sum').textContent.includes('3 mots à vous')")
    shot(a, "2-reglages"); a.click("[data-do=start]")
    for pg in P.values(): pg.wait_for_function("document.querySelectorAll('.card').length===25")
    a.wait_for_selector(".card.key-k"); assert P["Bruno"].locator("[class*=key-]").count() == 0, "la grille secrète fuit"
    a.wait_for_timeout(600)
    over = a.evaluate("[...document.querySelectorAll('.card .w')].filter(e=>e.offsetWidth>e.parentElement.clientWidth).map(e=>e.textContent)"); assert not over, over
    print("plus petite taille de mot à 375 px :", a.evaluate("Math.min(...[...document.querySelectorAll('.card .w')].map(e=>parseFloat(getComputedStyle(e).fontSize)))"))
    spy, op = {"r": "Alice", "b": "Chloé"}, {"r": "Bruno", "b": "David"}
    turn = lambda pg: pg.evaluate("document.body.dataset.turn")
    def pick(t, kind):
        i = P[spy[t]].locator(f".card.key-{kind}:not(.rev)").first.get_attribute("data-i"); pg = P[op[t]]
        pg.click(f'.card[data-i="{i}"]'); pg.wait_for_selector("[data-do=guess]"); pg.wait_for_timeout(250); return pg

    t = turn(a); sp = P[spy[t]]; shot(sp, "3-cerveau")
    clue(sp, "deux mots", 2); assert "Un seul mot" in sp.inner_text("#clue-err")
    clue(sp, "anticonstitution", 2); P[op[t]].wait_for_selector(".clueword")
    pg = pick(t, t); shot(pg, "4-choix"); pg.click("[data-do=guess]"); a.wait_for_selector("#flash:not([hidden])"); a.wait_for_timeout(600); shot(a, "5-retournee"); a.wait_for_timeout(1500)
    pick(t, "n").click("[data-do=guess]"); a.wait_for_function(f"document.body.dataset.turn!=='{t}'"); a.wait_for_timeout(2000)

    # l'hôte (Alice) disparaît en pleine partie : un autre téléphone reprend, puis elle revient et retrouve sa place
    host = lambda pg: pg.evaluate(f"JSON.parse(localStorage.getItem('ml-test:{code}/meta')).host")
    a.close(); b = P["Bruno"]; b.wait_for_timeout(6000); assert host(b) != "local-Alice", "pas de relais"
    t = turn(b); a = P["Alice"] = player("Alice", code); a.wait_for_selector(".card.key-k")
    clue(P[spy[t]], "lointain", 1); P[op[t]].wait_for_selector(".clueword"); print("relais de l'hôte et retour en jeu : ok")
    a.wait_for_timeout(300); shot(P[op[t]], "6-partie")
    pg = pick(t, "k"); pg.click("[data-do=guess]"); pg.wait_for_selector("#flash.t-k"); pg.wait_for_timeout(900); shot(pg, "7-meme")
    for q in P.values(): q.wait_for_selector("#dlg[open]")
    shot(pg, "8-fin")
    next(q for q in P.values() if q.locator("#dlg [data-do=start]").count()).click("#dlg [data-do=start]")
    for q in P.values(): q.wait_for_function("!document.querySelector('#dlg').open && !document.querySelector('.card.rev')")
    for n, w, h in [("petit", 320, 568), ("paysage", 740, 360), ("tele", 1280, 800)]: b.set_viewport_size({"width": w, "height": h}); shot(b, f"9-{n}")
    print("partie à 4 et revanche : ok")

    c2 = ctx(); x = player("Xavier", context=c2); x.fill("#in-name", "Xavier"); x.click("#btn-create"); x.wait_for_selector("#lobby:not([hidden])")
    y = join("Yasmine", x.inner_text("#lobby-code"), c2); x.wait_for_function("document.querySelector('#benched').textContent.includes('Yasmine')")
    x.click("[data-do=mix]"); x.click("[data-do=start]:not([disabled])")
    for q in (x, y): q.wait_for_selector(".card")
    s, o = (x, y) if x.locator("#clue-form").count() else (y, x)
    clue(s, "lointain", 1); o.wait_for_selector(".clueword"); s.wait_for_selector(".card.key-n"); i = s.locator(".card.key-n").first.get_attribute("data-i")
    o.click(f'.card[data-i="{i}"]'); o.click("[data-do=guess]"); s.wait_for_selector("#clue-form")
    assert s.locator(".card.rev").count() == 2; print("partie à 2 contre le fantôme : ok")
    # seul contre les joueurs de test, sur téléphone
    c3 = ctx(); s = c3.new_page(); s.set_default_timeout(15000); s.on("pageerror", lambda e: errors.append(f"Solo: {e}")); s.on("dialog", lambda d: d.accept())
    s.goto(URL + "?local=Solo&rapide"); s.fill("#in-name", "Solo"); s.click("#btn-create"); s.wait_for_selector("#lobby:not([hidden])")
    s.click('[data-seat="r:op"]'); s.wait_for_selector('[data-seat="r:op"][aria-pressed=true]'); s.click("[data-do=bots]")
    s.wait_for_function("document.querySelectorAll('.team .who i').length >= 3"); shot(s, "10-bots-salon")
    s.click('[data-seat="r:spy"]'); s.wait_for_selector('[data-seat="r:spy"][aria-pressed=true]'); s.click('[data-seat="r:op"]'); s.wait_for_selector('[data-seat="r:op"][aria-pressed=true]')
    s.click("[data-do=bots]"); s.wait_for_function("document.querySelectorAll('.team.r .who')[0].textContent.includes('bot')")
    s.click("[data-do=start]:not([disabled])"); s.wait_for_selector(".card")
    t0 = time.time(); tours = 0
    while not s.locator("#dlg[open]").count() and time.time() - t0 < 90:
        if s.locator("[data-do=guess]").count() == 0 and "Touche un mot" in s.inner_text("#g-bar") and not s.locator("#flash:not([hidden])").count():
            i = s.locator(".card:not(.rev)").first.get_attribute("data-i"); s.click(f'.card[data-i="{i}"]'); s.wait_for_selector("[data-do=guess]"); s.click("[data-do=guess]"); tours += 1
            if tours == 1: s.wait_for_timeout(500); shot(s, "11-bots-partie")
        s.wait_for_timeout(250)
    assert s.locator("#dlg[open]").count(), "la partie contre les bots ne finit pas"
    print(f"seul contre les bots : partie finie en {time.time() - t0:.0f} s, {tours} cartes retournées par le joueur")
    print("ERREURS :", errors or "aucune"); br.close(); sys.exit(1 if errors else 0)
