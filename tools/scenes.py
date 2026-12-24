"""Fabrique toutes les images de Mémé (elle vise, elle dort, elle ouvre un œil, elle gronde), l'icône et l'aperçu des liens (og.jpg).
Usage : python tools/scenes.py          (après tools/portraits.py, qui fabrique une meme-1 plus petite)"""
import functools, http.server, io, threading
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent

class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript"}
    def log_message(self, *a): pass

OG = """<style>body{margin:0;width:1200px;height:630px;overflow:hidden;background:#FFC72C;color:#1B1730;font-family:'Bowlby One';position:relative}
.s{position:absolute;left:868px;top:340px;width:2200px;height:2200px;margin:-1100px;opacity:.2}h1{position:absolute;left:52px;top:112px;margin:0;font-weight:400;line-height:1.06}h1 b{display:block;font-weight:400;font-size:150px}h1 i{display:block;font-style:normal;font-size:104px}
h1 u{text-decoration:none;position:relative}h1 u::before,h1 u::after{content:"";position:absolute;left:50%;top:53%;border-radius:50%;width:.47em;height:.47em;margin:-.235em;background:#FFFDF6}h1 u::after{width:.2em;height:.2em;margin:-.02em .02em;background:#1B1730}
p{position:absolute;left:58px;top:420px;margin:0;font:700 42px/1.2 Barlow}.m{position:absolute;right:-34px;bottom:-8px;width:640px;height:640px}</style>
<img class=s src="css/rayons.webp"><h1><b>MÉMÉ</b><i>TR<u>O</u>MBLON</i></h1><p>Un mot, un chiffre.<br>Et surtout, ne la réveillez pas.</p><div class=m>MEME</div>"""

srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=str(ROOT)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome"); pg = b.new_page(viewport={"width": 1200, "height": 630})
    pg.goto(f"http://127.0.0.1:{srv.server_port}/index.html?local=atelier"); pg.wait_for_timeout(800)
    noms = ["vise", "dort", "oeil", "gronde"]
    svgs = dict(zip(noms, pg.evaluate("async () => { const m = await import('./tools/portraits.js'); return [m.CAST.meme[0], m.DODO, m.OEIL, m.GRONDE].map((r, i) => m.portrait(r, 'meme' + i)); }")))
    taille = lambda svg, w: svg.replace("<svg ", f"<svg width={w} height={w} ", 1)
    pg.evaluate("h => { document.body.className = ''; document.body.innerHTML = h; document.querySelectorAll('link[href*=style]').forEach((l) => l.remove()); }", OG.replace("MEME", taille(svgs["vise"], 640)))
    pg.evaluate("Promise.all(['40px \"Bowlby One\"', '700 40px Barlow'].map((f) => document.fonts.load(f)))"); pg.wait_for_timeout(500)
    Image.open(io.BytesIO(pg.screenshot())).convert("RGB").save(ROOT / "og.jpg", quality=86)
    def seule(svg, w, fond="transparent", marge=0):
        pg.set_viewport_size({"width": w, "height": w})
        pg.set_content(f"<body style='margin:0;overflow:hidden;background:{fond}'><div style='margin:{marge}px'>{taille(svg, w - 2 * marge)}</div></body>")
        return Image.open(io.BytesIO(pg.screenshot(omit_background=True)))
    for n, w, f in [("vise", 760, "meme-1"), ("dort", 480, "meme-dort"), ("oeil", 480, "meme-oeil"), ("gronde", 640, "meme-gronde")]:
        seule(svgs[n], w).save(ROOT / "images" / f"{f}.webp", quality=84)
    ic = seule(svgs["vise"], 512, "#FFC72C", 26).convert("RGB")
    for t in (512, 192): ic.resize((t, t), Image.LANCZOS).save(ROOT / "icons" / f"icon-{t}.png", optimize=True)
    b.close()
