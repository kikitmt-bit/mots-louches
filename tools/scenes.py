"""Fabrique les images hors cartes : Mémé qui dort (images/meme-dort.webp) et l'aperçu des liens partagés (og.jpg).
Usage : python tools/scenes.py"""
import functools, http.server, io, threading
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent

class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript"}
    def log_message(self, *a): pass

CARDS = [("raclette", ""), ("moustache", "r"), ("mémé", "k"), ("lunettes", "b"), ("pétanque", "")]
OG = """<style>body{margin:0;width:1200px;height:630px;overflow:hidden;background:#FFC72C;color:#1B1730;font-family:'Bowlby One';text-align:center}
h1{font-weight:400;font-size:128px;line-height:1;margin:6px 0 26px;white-space:nowrap}.l{display:flex;justify-content:center;height:262px;padding-top:32px}.l img{height:100%;width:262px;object-fit:contain;margin:0 -16px}
.c{display:flex;gap:16px;justify-content:center}.c b{width:196px;height:120px;box-sizing:border-box;border:5px solid #1B1730;border-radius:18px;background:#FFFDF6;display:grid;place-items:center;font:700 42px 'Barlow Condensed';text-transform:uppercase;box-shadow:0 7px 0 #1B1730}
.r{background:#E5342B!important;color:#fff}.b{background:#1F55D6!important;color:#fff}.k{background:#1B1730!important;color:#fff}</style>
<div class=l>FACES</div><h1>MOTS LOUCHES</h1><div class=c>CARDS</div>"""

srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=str(ROOT)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome"); pg = b.new_page(viewport={"width": 1200, "height": 630})
    pg.goto(f"http://127.0.0.1:{srv.server_port}/index.html?local=atelier"); pg.wait_for_timeout(800)
    svg = pg.evaluate("async () => { const m = await import('./tools/portraits.js'); return m.portrait(m.DODO, 'dodo'); }")
    faces = "".join(f"<img src='images/{f}.webp'>" for f in ["rouge-1", "bleu-1", "meme-1", "rouge-6", "touriste-1"])
    pg.evaluate("h => { document.body.className = ''; document.body.innerHTML = h; document.querySelectorAll('link[href*=style]').forEach((l) => l.remove()); }", OG.replace("FACES", faces).replace("CARDS", "".join(f"<b class='{t}'>{w}</b>" for w, t in CARDS)))
    pg.evaluate("Promise.all(['40px \"Bowlby One\"', '700 40px \"Barlow Condensed\"'].map((f) => document.fonts.load(f)))"); pg.wait_for_timeout(500)
    Image.open(io.BytesIO(pg.screenshot())).convert("RGB").save(ROOT / "og.jpg", quality=86)
    pg.set_viewport_size({"width": 480, "height": 480})
    pg.set_content(f"<body style='margin:0;background:transparent'>{svg.replace('<svg ', '<svg width=480 height=480 ', 1)}</body>")
    Image.open(io.BytesIO(pg.screenshot(omit_background=True))).save(ROOT / "images" / "meme-dort.webp", quality=84)
    b.close()
