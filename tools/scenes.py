"""Fabrique l'aperçu des liens partagés (og.jpg) et l'icône à partir de images/meme-1.webp.
Usage : python tools/scenes.py          (à relancer après tools/portraits.py si Mémé a changé)"""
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
p{position:absolute;left:58px;top:420px;margin:0;font:700 42px/1.2 Barlow}.m{position:absolute;right:-58px;bottom:-22px;width:640px;height:640px}</style>
<img class=s src="css/rayons.webp"><h1><b>MÉMÉ</b><i>TR<u>O</u>MBLON</i></h1><p>Un mot, un chiffre.<br>Et surtout, ne la réveillez pas.</p><img class=m src="images/meme-1.webp">"""

srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=str(ROOT)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome"); pg = b.new_page(viewport={"width": 1200, "height": 630})
    pg.goto(f"http://127.0.0.1:{srv.server_port}/index.html?local=atelier"); pg.wait_for_timeout(800)
    pg.evaluate("h => { document.body.className = ''; document.body.innerHTML = h; document.querySelectorAll('link[href*=style]').forEach((l) => l.remove()); }", OG)
    pg.evaluate("Promise.all([...['40px \"Bowlby One\"', '700 40px Barlow'].map((f) => document.fonts.load(f)), ...[...document.images].map((i) => i.decode())])"); pg.wait_for_timeout(300)
    Image.open(io.BytesIO(pg.screenshot())).convert("RGB").save(ROOT / "og.jpg", quality=88)
    b.close()
m = Image.open(ROOT / "images" / "meme-1.webp").convert("RGBA").resize((560, 560), Image.LANCZOS); ic = Image.new("RGB", (512, 512), "#FFC72C"); ic.paste(m, (-38, -10), m)
for t in (512, 192): ic.resize((t, t), Image.LANCZOS).save(ROOT / "icons" / f"icon-{t}.png", optimize=True)
