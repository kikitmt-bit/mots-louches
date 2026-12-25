"""Teste tout dans Chrome, sans toucher à Firebase. Captures dans tests/captures/.
Usage : python tests/test.py              (toutes les parties, en même temps)
        python tests/test.py quatre tele  (seulement celles-là : moteur, quatre, reprise, duo, bots, tele, tablette, duel)"""
import functools, http.server, subprocess, sys, threading, time
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "tests" / "captures"; OUT.mkdir(exist_ok=True)
PARTS = ["tele", "quatre", "reprise", "bots", "moteur", "duo", "tablette", "duel"] # les plus longues d'abord

if len(sys.argv) != 2: # chaque partie dans son propre processus, trois à la fois (au-delà, 8 Go de mémoire ne suivent plus)
    from concurrent.futures import ThreadPoolExecutor
    def one(n): r = subprocess.run([sys.executable, __file__, n], capture_output=True, encoding="utf-8", errors="replace"); return n, r.stdout + r.stderr, r.returncode
    t0 = time.time(); todo = sorted(sys.argv[1:] or PARTS, key=PARTS.index)
    with ThreadPoolExecutor(3) as pool: res = list(pool.map(one, todo))
    for n, txt, rc in res: print(f"[{'ok' if rc == 0 else 'ÉCHEC'}] {n}\n   " + "\n   ".join(txt.strip().splitlines()[-14:]))
    print(f"{sum(rc == 0 for *_, rc in res)} parties sur {len(res)} réussies en {time.time() - t0:.0f} s"); sys.exit(any(rc for *_, rc in res))

from playwright.sync_api import sync_playwright
PART, T0 = sys.argv[1], time.time()

class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript"}
    def log_message(self, *a): pass

class Srv(http.server.ThreadingHTTPServer): request_queue_size = 256 # plusieurs onglets demandent 30 images d'un coup
srv = Srv(("127.0.0.1", 0), functools.partial(H, directory=str(ROOT)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{srv.server_port}/"
errors = []
HERE = __file__
def crash(k, e, tb): # une panne courte à lire : la ligne du test, le message, les erreurs des pages
    while tb.tb_next and tb.tb_next.tb_frame.f_code.co_filename == HERE: tb = tb.tb_next
    print(f"ligne {tb.tb_lineno} : {str(e)[:250]}\nerreurs des pages : {errors}")
sys.excepthook = crash

# Des milliers de parties au hasard jouées par le moteur seul, avec des tentatives de triche
SIM = """async () => {
  const E = await import('./js/engine.js'); const bad = []; const ok = (c, m) => { if (!c) bad.push(m); };
  const stat = { meme: 0, mots: 0 };
  for (let n = 0; n < 2000; n++) {
    const st = E.newRoom(), env = { boss: (u) => u === 'a', tv: () => false, board: () => false, now: 0, rand: Math.random, online: () => true, key: null };
    const go = (u, a) => E.apply(st, env, u, a), ghost = n % 3 === 0;
    go('a', { t: 'seat', team: 'r', role: 'spy' }); go('b', { t: 'seat', team: 'r', role: 'op' });
    ok(!go('c', { t: 'seat', team: 'r', role: 'spy' }), 'deux cerveaux');
    ok(E.awards(st).length === 0, 'palmarès vide');
    if (!ghost) { go('c', { t: 'seat', team: 'b', role: 'spy' }); ok(!go('a', { t: 'start' }), 'lancée incomplète'); go('d', { t: 'seat', team: 'b', role: 'op' }); }
    ok(!go('b', { t: 'start' }), 'lancée par un autre'); ok(go('a', { t: 'start' }), 'lancement');
    ok(new Set(st.words.map(E.norm)).size === 25, '25 mots différents'); ok(st.key === null, 'grille visible');
    ok(!go('a', { t: 'seat', team: 'r', role: 'op' }), 'cerveau devenu indic');
    let k = 0;
    while (st.phase !== 'end' && k++ < 300) {
      const t = st.turn, spy = t === 'r' ? 'a' : 'c', op = t === 'r' ? 'b' : 'd';
      if (st.phase === 'cover') { // le Cerveau fait jouer le fantôme, ou recouvre un mot après un indice refusé
        const c = st.cover, i = env.key.findIndex((x, j) => x === c && !st.rev[j]), no = env.key.findIndex((x, j) => x !== c && !st.rev[j]);
        ok(ghost ? c === st.ghost : c === t, 'couleur à recouvrir'); ok(!go(op, { t: 'cover', i, tn: st.tn }) && !go(spy, { t: 'cover', i: no, tn: st.tn }), 'recouvre un mauvais mot');
        ok(!go(spy, { t: 'clue', word: 'xyzzy', n: 1 }), 'indice avant de recouvrir'); ok(go(spy, { t: 'cover', i, tn: st.tn }), 'recouvrir'); stat.cover = (stat.cover || 0) + 1; continue;
      }
      ok(!go(op, { t: 'clue', word: 'xyzzy', n: 1 }), 'indic donne un indice');
      ok(!go(spy, { t: 'clue', word: st.words[st.rev.indexOf('')], n: 1 }), 'indice interdit accepté');
      ok(go(spy, { t: 'clue', word: 'xyzzy', n: 2 }), 'indice'); ok(!go(op, { t: 'pass', tn: st.tn }), 'passe sans essai');
      if (!ghost && Math.random() < 0.05) { const l = st.left[t === 'r' ? 'b' : 'r']; ok(!go(spy, { t: 'contest', tn: st.tn }) && !go('d' === op ? 'b' : 'd', { t: 'contest', tn: st.tn }), 'mauvais arbitre'); ok(go(t === 'r' ? 'c' : 'a', { t: 'contest', tn: st.tn }) && st.turn !== t && st.phase === (l > 1 ? 'cover' : 'clue'), 'indice refusé'); stat.refus = (stat.refus || 0) + 1; continue; }
      if (ghost) ok(!go('b', { t: 'contest', tn: st.tn }), 'fantôme conteste');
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
  // salon : placement automatique, tirage des Cerveaux, rotation, duel, télé, sablier, réactions
  for (let n = 1; n <= 9; n++) for (const board of [false, true]) {
    const st = E.newRoom(), env = { boss: (u) => u === 'p0' || u === 'tv', tv: (u) => u === 'tv', board: () => board, now: 0, rand: Math.random, online: () => true, key: null }, go = (u, a) => E.apply(st, env, u, a);
    for (let i = 0; i < n; i++) go('p' + i, { t: 'seat', auto: true });
    const size = (t) => E.teamOf(st, t).length; ok(n < 4 ? size('b') === 0 && size('r') === n : Math.abs(size('r') - size('b')) < 2, 'placement à ' + n);
    ok(!go('tv', { t: 'seat', team: 'r', role: 'op' }), 'la télé prend une place');
    ok(go('p0', { t: 'start' }) === (n > 1 || board), `lancement à ${n} ${board}`); if (!E.isPlaying(st)) continue;
    for (const t of ['r', 'b']) if (size(t)) ok(E.spyOf(st, t), 'sans Cerveau');
    ok(!!st.ghost === n < 4, 'fantôme à ' + n);
    const spy = E.spyOf(st, st.turn); ok(!go(spy, { t: 'hurry' }), 'sablier trop tôt'); env.now = 31000;
    if (!st.ghost) { ok(!go(spy, { t: 'hurry' }), 'se presse soi-même'); ok(go(E.spyOf(st, E.other(st.turn)), { t: 'hurry' }) && st.deadline === 91000, 'sablier'); }
    ok(go(spy, { t: 'react', e: 1, id: 5 }), 'réaction'); ok(go(spy, { t: 'clue', word: 'xyzzy', n: 1 }), 'indice'); ok(!go(spy, { t: 'react', e: 1, id: 6 }), 'Cerveau pas de marbre');
    ok(go('tv', { t: 'guess', i: 0, tn: st.tn }), 'la télé touche un mot');
    const before = ['r', 'b'].map((t) => E.spyOf(st, t)); st.phase = 'end'; go('p0', { t: 'start', rotate: true });
    ['r', 'b'].forEach((t, i) => ok(size(t) < 2 || E.spyOf(st, t) !== before[i], 'pas de rotation'));
  }
  let plus = { r: 0, b: 0 };
  for (let k = 0; k < 400; k++) { // tirage au sort : équipes équilibrées, un Cerveau chacune, et vraiment au hasard
    const n = 2 + k % 8, st = E.newRoom(), env = { boss: (u) => u === 'p0', tv: () => false, board: () => false, now: 0, rand: Math.random, online: () => true, key: null }, U = Array.from({ length: n }, (_, i) => 'p' + i), size = (t) => E.teamOf(st, t).length;
    ok(!E.apply(st, env, 'p1', { t: 'mix', id: 7, uids: U }), 'tirage par un autre'); ok(E.apply(st, env, 'p0', { t: 'mix', id: 7, uids: U }) && st.draw === 7, 'tirage');
    ok(size('r') + size('b') === n && (n < 4 ? !size('b') : Math.abs(size('r') - size('b')) < 2), 'tirage déséquilibré'); ok(['r', 'b'].every((t) => !size(t) || E.spyOf(st, t)) && !E.startProblem(st), 'tirage sans Cerveau');
    if (n > 3) plus[st.players.p0.team]++;
  }
  ok(Math.min(plus.r, plus.b) > 90, 'tirage pas équitable ' + JSON.stringify(plus));
  { const st = E.newRoom(), env = { boss: (u) => u === 'a', tv: () => false, board: () => false, now: 0, rand: Math.random, online: () => true, key: null }, go = (u, a) => E.apply(st, env, u, a), U = ['a', 'b', 'c'];
    U.forEach((u) => go(u, { t: 'seat', auto: true })); ok(go('a', { t: 'duel', uids: U }) && !E.startProblem(st) && go('a', { t: 'start' }) && !st.ghost, 'duel');
    const x = E.teamOf(st, 'x')[0]; for (let k = 0; k < 2 && st.phase !== 'end'; k++) { go(E.spyOf(st, st.turn), { t: 'clue', word: 'xyzzy', n: 1 }); ok(go(x, { t: 'guess', i: st.rev.indexOf(''), tn: st.tn }), 'indic du duel'); if (st.phase === 'guess') go(x, { t: 'pass', tn: st.tn }); }
    st.phase = 'end'; go('a', { t: 'start', rotate: true }); ok(E.teamOf(st, 'x')[0] !== x && E.teamOf(st, 'x').length === 1, 'rotation du duel');
    go('a', { t: 'lobby' }); go('d', { t: 'seat', auto: true }); ok(!E.teamOf(st, 'x').length && E.teamOf(st, 'r').length === 2 && E.teamOf(st, 'b').length === 2, 'quatrième joueur après un duel'); }
  { const st = E.newRoom(); st.words = ['Princesse', 'Tour Eiffel', 'Rat', ...Array(22).fill('Zut')]; st.rev = Array(25).fill('');
    ok(E.clueProblem(st, 'princesses') && E.clueProblem(st, 'eiffel') && E.clueProblem(st, 'New York') && !E.clueProblem(st, 'château'), 'indices interdits');
    ok(E.clueWarn(st, 'prince') === 'Princesse' && !E.clueWarn(st, 'carat') && !E.clueWarn(st, 'fromage'), 'indices trop proches'); st.opts.loose = true; ok(!E.clueProblem(st, 'New York') && E.clueProblem(st, 'La tour Eiffel'), 'indices à rallonge'); }
  const c = E.drawWords({ custom: ['Zaza', 'Bibi'] }); ok(c.includes('Zaza') && c.length === 25, 'mots perso');
  const cat = Object.fromEntries(E.ALL.map((x) => [x.w, x])), spice = [0, 0, 0, 0];
  let used = [];
  for (let n = 0; n < 3000; n++) {
    const fam = n % 4 === 0, g = E.drawWords({ family: fam }, used), per = {};
    ok(g.length === 25 && new Set(g.map(E.norm)).size === 25, 'grille de 25');
    const s = g.filter((w) => cat[w].spicy).length; spice[s]++;
    { const P = (w) => [w, ...w.split(/[\\s'’-]+/)].map((x) => E.norm(x).replace(/[sx]$/, '')).filter((x) => x.length > 3); for (let i = 0; i < 25; i++) for (let j = 0; j < i; j++) if (P(g[i]).some((a) => P(g[j]).includes(a))) bad.push('mots voisins : ' + g[i] + ' / ' + g[j]); }
    ok(!fam || s === 0, 'piment en version famille'); ok(s <= 3, 'trop de piment');
    g.forEach((w) => (per[cat[w].cat] = (per[cat[w].cat] || 0) + 1)); ok(Math.max(...Object.values(per)) <= 3, 'famille trop présente');
    used = [...used, ...g].slice(-400);
  }
  return { bad: [...new Set(bad)], stat, piment_par_grille: spice, mots: E.ALL.length };
}"""


with sync_playwright() as p:
    br = p.chromium.launch(channel="chrome")
    ctx = lambda w=375, h=667, s=2: br.new_context(viewport={"width": w, "height": h}, device_scale_factor=s, has_touch=True)

    def player(n, room=None, context=None, more=""):
        pg = context.new_page(); pg.set_default_timeout(12000)
        pg.on("pageerror", lambda e: errors.append(f"{n}: {e}"))
        pg.on("console", lambda m: errors.append(f"{n}: {m.text}") if m.type == "error" else None)
        pg.on("requestfailed", lambda r: print("requête ratée :", r.url, r.failure) if "ABORTED" not in str(r.failure) else None)
        pg.on("dialog", lambda d: d.accept())
        pg.goto(URL + f"?local={n}{more}" + (f"&r={room}" if room else ""), wait_until="domcontentloaded")
        return pg
    def join(n, room, context, more=""):
        pg = player(n, room, context, more); pg.fill("#in-name", n); pg.click("#btn-join"); pg.wait_for_selector(".team button[aria-pressed=true], .duel"); return pg
    def create(n, context, more=""):
        pg = player(n, None, context, more); pg.fill("#in-name", n); pg.click("#btn-create"); pg.wait_for_selector(".team button[aria-pressed=true]"); return pg
    def seat(pg, s): pg.click(f'[data-seat="{s}"]:not([aria-pressed=true])') if pg.locator(f'[data-seat="{s}"][aria-pressed=true]').count() == 0 else None; pg.wait_for_selector(f'[data-seat="{s}"][aria-pressed=true]')
    def seat_all(P): # chacun quitte sa place, puis prend celle du test
        for q in P.values(): q.click(".team button[aria-pressed=true]"); q.wait_for_function("!document.querySelector('.team button[aria-pressed=true]')")
        for n, s in [("Alice", "r:spy"), ("Bruno", "r:op"), ("Chloé", "b:spy"), ("David", "b:op")]: seat(P[n], s)
    def shot(pg, n): pg.wait_for_timeout(200); pg.screenshot(path=str(OUT / f"{n}.png"))
    def calm(pg): pg.wait_for_function("document.querySelector('#announce').hidden && document.querySelector('#flash').hidden && !document.querySelector('.susp')")
    def clue(pg, w, n):
        pg.fill("#clue-w", w)
        for _ in range(12):
            v = pg.inner_text("#clue-n")
            if v == str(n): break
            pg.click(f"[data-step='{'1' if v != '∞' and int(v) < n else '-1'}']")
        pg.click("#clue-form .btn")
    def cover(pg): pg.wait_for_selector(".card.can"); calm(pg); pg.locator(".card.can").first.click(force=True); pg.wait_for_selector("#clue-form")
    turn = lambda pg: pg.evaluate("document.body.dataset.turn")
    def pick(spy, op, kind):
        i = spy.locator(f".card.key-{kind}:not(.rev)").first.get_attribute("data-i"); calm(op)
        op.click(f'.card[data-i="{i}"]'); op.wait_for_selector("[data-do=guess]"); op.wait_for_timeout(200); return op

    if PART == "moteur":
        a = player("Alice", None, ctx()); r = a.evaluate(SIM); print(r); assert not r["bad"], r["bad"]
        # tous les sons se fabriquent, s'entendent, et ne saturent pas
        son = a.evaluate("""async () => { const S = await import('./js/sound.js'); const out = {};
          for (const n of [...S.SOUNDS, 'musique']) { const c = new OfflineAudioContext(1, 48000 * (n === 'musique' ? 9 : 3.5), 48000); S.build(c);
            if (n === 'musique') for (let i = 0; i < 4; i++) S.scoreBar(i, i * 60 / 108 * 4); else S.play(n, 2);
            const d = (await c.startRendering()).getChannelData(0); let pk = 0, end = 0; for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > pk) pk = v; if (v > 0.004) end = i; }
            out[n] = [+pk.toFixed(2), +(end / 48000).toFixed(1)]; } return out; }""")
        print("sons [crête, durée en s] :", son); assert all(0.05 < v[0] < 1 for v in son.values()), son

    if PART == "quatre":
        c = ctx(); a = player("Alice", None, c)
        assert "par joueur" in a.inner_text("#btn-create"); a.click("#btn-tele"); assert "facultatif" in a.inner_text("#dlg-in"), "la télé doit être annoncée facultative"; a.click("#dlg [data-do=close]"); a.click("#btn-create"); assert "prénom" in a.inner_text("#home-msg")
        vp = a.viewport_size
        for w, h in ((320, 568), (360, 640), (vp["width"], vp["height"])): # même avec le message d'erreur, rien ne déborde et Mémé se voit en entier
            a.set_viewport_size({"width": w, "height": h}); a.wait_for_timeout(1000)
            assert a.evaluate("(() => { const d = document.documentElement, v = document.querySelector('.vise').getBoundingClientRect(); return d.scrollWidth <= innerWidth && d.scrollHeight <= innerHeight + 1 && v.height > 105 && v.bottom < innerHeight + 25 && v.top > document.querySelector('#home .links').getBoundingClientRect().bottom - 12; })()"), f"accueil déborde en {w}x{h}"
        a.fill("#in-name", "Alice"); shot(a, "1-accueil")
        a.click("#btn-create"); a.wait_for_selector(".team button[aria-pressed=true]")
        code = a.inner_text("#lobby-code"); P = {"Alice": a}
        b = P["Bruno"] = player("Bruno", code, c); assert not b.is_visible("#in-code") and code in b.inner_text(".lead"); shot(b, "1-invitation")
        b.fill("#in-name", "Bruno"); b.click("#btn-join"); b.wait_for_selector(".team button[aria-pressed=true]")
        for n in ["Chloé", "David"]: P[n] = join(n, code, c)
        a.wait_for_function("document.querySelectorAll('.team.r .p').length === 2 && document.querySelectorAll('.team.b .p').length === 2"); assert a.is_enabled("[data-do=start]"); print("quatre joueurs placés tout seuls : ok")
        a.click("[data-do=mix]"); b.wait_for_selector("#draw.done"); b.wait_for_timeout(500); shot(b, "2-tirage"); assert b.locator("#draw .tk").count() == 4; [q.wait_for_selector("#draw", state="hidden") for q in P.values()]
        a.click("[data-do=mix]"); b.wait_for_selector("#draw .tk"); b.click("#draw"); assert b.is_hidden("#draw"), "toucher l'écran doit passer le tirage"; [q.wait_for_selector("#draw", state="hidden") for q in P.values()]
        b.reload(); b.wait_for_selector("#lobby:not([hidden])"); b.wait_for_timeout(500); assert b.is_hidden("#draw"), "le tirage ne doit pas rejouer au rechargement"
        seat_all(P)
        for q in (a, b):
            wide = q.evaluate("[...document.querySelectorAll('#lobby *')].filter(e => !e.closest('.wm') && e.getBoundingClientRect().right > innerWidth + 1).map(e => e.tagName + '.' + e.className)")
            assert not wide and q.evaluate("document.documentElement.scrollWidth <= innerWidth"), ("le salon déborde", wide)
        shot(a, "2-salon")
        a.click("summary"); a.check("#o-piment"); a.wait_for_function("document.querySelector('#opts-sum').textContent.includes('piment')"); a.uncheck("#o-piment"); a.wait_for_function("document.querySelector('#opts-sum').textContent.includes('famille')")
        a.fill("#o-custom", "Tonton Michel, <b>Zoé</b>, Photocopieuse"); a.locator("#o-custom").blur()
        a.click('[data-timer="120"]'); a.wait_for_selector('[data-timer="120"][aria-pressed=true]'); a.wait_for_function("document.querySelector('#opts-sum').textContent.includes('3 mots à vous')")
        shot(a, "2-reglages"); a.click("[data-do=start]")
        for pg in P.values(): pg.wait_for_function("document.querySelectorAll('.card').length===25")
        a.wait_for_selector(".card.key-k"); assert b.locator("[class*=key-]").count() == 0, "la grille secrète fuit"
        calm(a); over = a.evaluate("[...document.querySelectorAll('.card .w')].filter(e=>e.offsetWidth>e.parentElement.clientWidth).map(e=>e.textContent)"); assert not over, over
        print("plus petite taille de mot à 375 px :", a.evaluate("Math.min(...[...document.querySelectorAll('.card .w')].map(e=>parseFloat(getComputedStyle(e).fontSize)))"))
        spy, op = {"r": "Alice", "b": "Chloé"}, {"r": "Bruno", "b": "David"}
        t = turn(a); sp = P[spy[t]]; calm(sp)
        for i in range(2): sp.locator(f".card.key-{t}").nth(i).click()
        sp.wait_for_selector(".card.tgt"); assert sp.inner_text("#clue-n") == "2", "les mots visés ne se comptent pas"; shot(sp, "3-cerveau")
        sp.set_viewport_size({"width": 375, "height": 390}); shot(sp, "3-cerveau-clavier"); sp.set_viewport_size({"width": 375, "height": 667})
        clue(sp, "deux mots", 2); assert "Un seul mot" in sp.inner_text("#clue-err")
        clue(sp, "photocopie", 2); assert "Trop proche" in sp.inner_text("#clue-err") or not sp.locator(".card .w", has_text="Photocopieuse").count()
        if sp.locator("#clue-form").count(): clue(sp, "anticonstitution", 2)
        o = P[op[t]]; o.wait_for_selector(".clueword"); o.wait_for_timeout(500); shot(o, "4-annonce")
        pg = pick(sp, o, t); shot(pg, "4-choix"); pg.click("[data-do=guess]"); a.wait_for_selector("#flash:not([hidden])"); a.wait_for_timeout(600); shot(a, "5-retournee"); calm(a)
        w = P[op["b" if t == "r" else "r"]]; calm(w); w.click("[data-react='0']"); a.wait_for_selector(".react-0"); a.wait_for_timeout(600); shot(a, "5-tomate"); assert sp.locator("[data-react]").count() == 0, "le Cerveau doit rester de marbre"
        pick(sp, o, "n").click("[data-do=guess]"); a.wait_for_function(f"document.body.dataset.turn!=='{t}'"); calm(a)

        # indice refusé par le Cerveau adverse : il recouvre un de ses mots, puis donne son indice
        t2 = turn(a); clue(P[spy[t2]], "zigouigoui", 1); other = P[spy[t]]; other.wait_for_selector("[data-do=contest]"); calm(other); shot(other, "5-contester"); n0 = other.locator(".card.rev").count()
        other.click("[data-do=contest]"); other.wait_for_selector("#ask[open]"); other.wait_for_timeout(400); shot(other, "5-question"); other.click("#ask [data-do=yes]"); other.wait_for_selector(".card.can"); calm(other); shot(other, "5-refuse"); cover(other); assert other.locator(".card.rev").count() == n0 + 1; calm(a); print("indice refusé et mot recouvert : ok")

    if PART == "reprise":
        c = ctx(); a = create("Alice", c); code = a.inner_text("#lobby-code"); P = {"Alice": a, **{n: join(n, code, c) for n in ("Bruno", "Chloé", "David")}}; b = P["Bruno"]
        for n, s in [("Alice", "r:spy"), ("Bruno", "r:op"), ("Chloé", "b:spy"), ("David", "b:op")]: seat(P[n], s)
        spy, op = {"r": "Alice", "b": "Chloé"}, {"r": "Bruno", "b": "David"}; a.click("[data-do=start]:not([disabled])"); b.wait_for_selector(".card")
        # l'hôte (Alice) disparaît en pleine partie : un autre téléphone reprend, puis elle revient et retrouve sa place
        host = lambda pg: pg.evaluate(f"JSON.parse(localStorage.getItem('ml-test:{code}/meta')).host")
        a.close(); b.wait_for_function(f"!JSON.parse(localStorage.getItem('ml-test:{code}/meta')).host.includes('Alice')", timeout=15000)
        t = turn(b); a = P["Alice"] = player("Alice", code, c); a.wait_for_selector(".card.key-k")
        clue(P[spy[t]], "lointain", 1); P[op[t]].wait_for_selector(".clueword"); print("relais de l'hôte et retour en jeu : ok")
        calm(P[op[t]]); shot(P[op[t]], "6-partie")
        pg = pick(P[spy[t]], P[op[t]], "k"); pg.click("[data-do=guess]"); pg.wait_for_selector("#flash.t-k"); pg.wait_for_timeout(900); shot(pg, "7-meme")
        for q in P.values(): q.wait_for_selector("#dlg[open]")
        pg.wait_for_timeout(900); shot(pg, "8-fin")
        next(q for q in P.values() if q.locator("#dlg [data-do=rotate]").count()).click("#dlg [data-do=rotate]")
        for q in P.values(): q.wait_for_function("!document.querySelector('#dlg').open && !document.querySelector('.card.rev')")
        b.wait_for_selector(".card.key-k"); assert "Cerveau" in b.inner_text("#g-mid"); print("partie à 4, puis revanche avec de nouveaux Cerveaux : ok")
        calm(b)
        for n, w, h in [("petit", 320, 568), ("paysage", 740, 360), ("ordi", 1280, 800)]: b.set_viewport_size({"width": w, "height": h}); shot(b, f"9-{n}")

    if PART == "duo":
        c = ctx(); x = create("Xavier", c, "&rapide"); y = join("Yasmine", x.inner_text("#lobby-code"), c, "&rapide")
        x.wait_for_function("document.querySelectorAll('.team.r .p').length === 2"); shot(x, "10-duo-salon"); x.click("#lobby [data-do=rules]"); shot(x, "10-duo-regles-1"); assert "contre un fantôme" in x.inner_text("#dlg"); [(x.click(f"[data-page='{k}']"), shot(x, f"10-duo-regles-{k + 1}")) for k in (1, 2, 3)]; x.click(".pied [data-do=close]"); x.click("[data-do=start]:not([disabled])")
        for q in (x, y): q.wait_for_selector(".card")
        x.wait_for_timeout(400); s, o = (x, y) if x.locator("#clue-form").count() else (y, x)
        for k in range(12):
            calm(s); assert "ton équipe" not in s.inner_text("#game"), s.inner_text("#game"); shot(s, "10-duo-cerveau") if not k else 0; clue(s, "lointain", 1); o.wait_for_selector(".clueword"); calm(o); assert "équipe" not in o.inner_text("#g-bar") and "Ton équipe" not in s.inner_text("#g-bar"), "à deux, on ne parle pas à une équipe"; (shot(o, "10-duo-indic"), shot(s, "10-duo-marbre")) if not k else 0
            if k == 0: # un touriste : le Cerveau choisit ensuite le mot que trouve le fantôme
                pick(s, o, "n").click("[data-do=guess]"); s.wait_for_selector(".card.can"); calm(s); shot(s, "10-fantome"); assert s.locator(".card.can").count() == 8; cover(s); assert s.locator(".card.rev").count() == 2; continue
            for _ in range(2):
                pick(s, o, "r").click("[data-do=guess]"); o.wait_for_timeout(500); calm(o)
                if o.locator("#dlg[open]").count(): break
            if o.locator("#dlg[open]").count(): break
            cover(s)
        o.wait_for_timeout(500); assert "Score :" in o.inner_text("#dlg").replace("\u00a0", " "), o.inner_text("#dlg"); shot(o, "10-score-duo"); assert "fantôme est battu" in o.inner_text("#dlg") and "Binocles" not in o.inner_text("#dlg") and "Meilleur flair" not in o.inner_text("#dlg"); shot(x, "10-score-duo-chef"); assert "on échange" in x.inner_text("#dlg"); print("partie à 2 contre le fantôme, gagnée avec un score : ok")

    if PART == "duel":
        c = ctx(); q = [create("Ana", c, "&rapide")]; code = q[0].inner_text("#lobby-code"); q += [join(n, code, c, "&rapide") for n in ("Ben", "Cléo")]
        q[0].click("[data-do=duel]"); q[0].wait_for_selector(".duel"); shot(q[0], "11-duel"); q[0].click("[data-do=start]:not([disabled])")
        for z in q: z.wait_for_selector(".card")
        q[0].wait_for_timeout(500); x = next(z for z in q if "deux équipes" in z.inner_text("#g-mid")); spies = [z for z in q if z is not x]
        for _ in range(2):
            t = turn(x); s = next(z for z in spies if ("Moustaches" if t == "r" else "Binocles") in z.inner_text("#g-mid")); calm(s); clue(s, "lointain", 1); x.wait_for_selector(".clueword"); pick(s, x, "n").click("[data-do=guess]"); x.wait_for_function(f"document.body.dataset.turn!=='{t}'"); calm(x)
        print("duel à 3, l'Indic devine pour les deux : ok")

    if PART == "tele":
        tc = ctx(1920, 1080, 1); tv = player("tele", None, tc, "&tele"); tv.wait_for_timeout(900)
        for w, h in ((1280, 720), (820, 1180), (1920, 1080)): # Mémé en vedette, télé couchée ou tablette debout
            tv.set_viewport_size({"width": w, "height": h}); tv.wait_for_timeout(400); m = tv.evaluate("(() => { const r = document.querySelector('.vise').getBoundingClientRect(); return [r.width, r.top, r.bottom, document.documentElement.scrollHeight - innerHeight]; })()"); assert m[0] > 300 and m[1] >= -2 and m[3] <= 1, f"accueil télé en {w}x{h} : {m}"
        shot(tv, "20-tv-accueil"); tv.click("#btn-create"); tv.wait_for_selector("#lobby:not([hidden])"); code = tv.inner_text("#lobby-code"); shot(tv, "20-tv-attente")
        # mêmes « ondes » que la télé : les téléphones sont des onglets du même navigateur
        ph = []
        for n in ("Kiki", "Berta", "Tom", "Mao", "Mat"):
            pg = join(n, code, tc); pg.set_viewport_size({"width": 375, "height": 667}); ph.append(pg)
        k = ph[0]; k.wait_for_function("document.querySelectorAll('.team .p').length === 5"); tv.bring_to_front(); tv.wait_for_timeout(300); shot(tv, "21-tv-salon"); shot(k, "21-tel-salon")
        assert "Kiki lancera" in ph[1].inner_text("#lobby-foot") and k.is_enabled("[data-do=start]"), "la télé ne doit pas être le chef"; k.click("[data-do=mix]"); tv.wait_for_selector("#draw .tk"); tv.wait_for_selector("#draw.done"); tv.wait_for_timeout(500); shot(tv, "21-tv-tirage"); assert tv.locator("#draw .tk").count() == 5 and tv.locator("#draw .tk.spy").count() == 2 and k.is_hidden("#draw"); tv.wait_for_selector("#draw", state="hidden")
        k.click("[data-do=start]"); tv.wait_for_selector(".card"); tv.wait_for_timeout(700); shot(tv, "22-tv-annonce"); calm(tv)
        assert tv.locator("[class*=key-]").count() == 0, "la télé montre la grille secrète"
        t = turn(tv); s = next(z for z in ph if z.locator("#clue-form").count()); clue(s, "vacances", 2); tv.wait_for_timeout(500); shot(tv, "23-tv-indice"); calm(tv)
        own = s.evaluate(f"[...document.querySelectorAll('.card.key-{t}')].map(e => e.dataset.i)"); ind = next(z for _ in range(40) for z in ph if "Touche un mot" in z.inner_text("#g-bar") or z.wait_for_timeout(100))
        ind.click(f'.card[data-i="{own[1]}"]'); tv.click(f'.card[data-i="{own[0]}"]'); tv.wait_for_selector("[data-do=guess]"); tv.wait_for_selector(".m b"); shot(tv, "24-tv-choix")
        tv.evaluate("() => { const f = document.querySelector('#flash'); new MutationObserver(() => { if (!f.hidden) window.vu = true; }).observe(f, { attributes: true }); }"); tv.click("[data-do=guess]"); tv.wait_for_selector(".susp"); tv.wait_for_timeout(350); shot(tv, "25-tv-suspense"); tv.wait_for_function("window.vu"); shot(tv, "25-tv-retournee"); assert ph[1].is_hidden("#flash"), "les téléphones doivent laisser la vedette à la télé"; calm(tv)
        for i in own[1:3]: tv.click(f'.card[data-i="{i}"]'); tv.click("[data-do=guess]"); tv.wait_for_timeout(1000); calm(tv)
        shot(tv, "26-tv-partie"); calm(tv)
        for n, w, h in [("hd", 1280, 720), ("vieille", 960, 540), ("tablette", 1180, 820), ("debout", 820, 1180)]: tv.set_viewport_size({"width": w, "height": h}); assert tv.evaluate("document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight + 1"), f"la télé déborde en {w}x{h}"; shot(tv, f"27-tv-{n}")
        tv.set_viewport_size({"width": 1920, "height": 1080})
        t = turn(tv); s = next(z for z in ph if z.locator("#clue-form").count()); clue(s, "danger", 1); tv.wait_for_function("document.querySelector('.clueword')?.textContent==='danger'"); calm(tv); i = s.locator(".card.key-k").get_attribute("data-i")
        tv.click(f'.card[data-i="{i}"]'); tv.click("[data-do=guess]"); tv.wait_for_selector("#flash.t-k"); tv.wait_for_timeout(700); shot(tv, "28-tv-meme"); tv.wait_for_selector("#dlg[open]"); tv.wait_for_timeout(1300); shot(tv, "29-tv-fin")
        # l'adresse courte, et la télé rallumée revient toute seule dans la partie
        z = tc.new_page(); z.goto(URL + "tv/?r=" + code); z.wait_for_url("**/?tele&r=" + code); z.close()
        tv.reload(); tv.wait_for_selector("#game:not([hidden])"); print("télé : salon, partie touchée à l'écran, fin, retour après extinction : ok")

    if PART == "tablette": # deux téléphones seulement : les Indics jouent sur la tablette
        c2 = ctx(1180, 820, 1); tb = player("tele", None, c2, "&tele"); tb.click("#btn-create"); tb.wait_for_selector("#lobby:not([hidden])"); cd = tb.inner_text("#lobby-code")
        u = [join(n, cd, c2) for n in ("Eva", "Luc")]; seat(u[0], "r:spy"); seat(u[1], "b:spy"); tb.click("[data-do=start]:not([disabled])"); tb.wait_for_selector(".card"); calm(tb)
        s = next(z for z in u if z.locator("#clue-form").count()); clue(s, "ailleurs", 1); tb.wait_for_selector(".clueword"); calm(tb); tb.locator(".card:not(.rev)").first.click(); tb.click("[data-do=guess]"); tb.wait_for_selector(".card.rev"); print("tablette et deux téléphones : ok")

    if PART == "bots":
        s = player("Solo", None, ctx(), "&rapide"); s.fill("#in-name", "Solo"); s.click("#btn-create"); s.wait_for_selector('[data-seat="r:op"][aria-pressed=true]'); s.click("[data-do=bots]")
        s.wait_for_function("document.querySelectorAll('.team .who i').length >= 3"); shot(s, "12-bots-salon")
        s.click("[data-do=start]:not([disabled])"); s.wait_for_selector(".card")
        t0 = time.time(); tours = 0
        while not s.locator("#dlg[open]").count() and time.time() - t0 < 90:
            if s.locator("[data-do=guess]").count() == 0 and "Touche" in s.inner_text("#g-bar") and not s.locator("#flash:not([hidden])").count():
                i = s.locator(".card:not(.rev)").first.get_attribute("data-i"); s.click(f'.card[data-i="{i}"]'); s.wait_for_selector("[data-do=guess]"); s.click("[data-do=guess]"); tours += 1
            s.wait_for_timeout(200)
        assert s.locator("#dlg[open]").count(), "la partie contre les bots ne finit pas"
        print(f"seul contre les bots : partie finie en {time.time() - t0:.0f} s, {tours} cartes retournées par le joueur")

    print(f"erreurs : {errors or 'aucune'} ({time.time() - T0:.0f} s)"); br.close(); sys.exit(1 if errors else 0)
