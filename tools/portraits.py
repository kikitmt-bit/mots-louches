"""Fabrique les 26 portraits en papier découpé à partir de tools/portraits.js.
Usage : python tools/portraits.py          (images-sources/*.png, puis images/ et js/images.js via tools/images.py)
        python tools/portraits.py --planche (en plus : tools/planche.png, tous les portraits sur leurs couleurs)
"""
import functools, http.server, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "images-sources"
BG = {"rouge": "#E5342B", "bleu": "#1F55D6", "touriste": "#CDBB8F", "meme": "#8E5BD0"}

class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript"}
    def log_message(self, *a): pass

def main():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = p.chromium.launch(channel="chrome")
        pg = b.new_page(viewport={"width": 1000, "height": 1000})
        pg.goto(f"http://127.0.0.1:{srv.server_port}/index.html?local=atelier")
        cast = pg.evaluate("""async () => { const m = await import('./tools/portraits.js');
          return Object.fromEntries(Object.entries(m.CAST).map(([k, l]) => [k, l.map((r, i) => ({ name: r.name, svg: m.portrait(r, k + i) }))])); }""")
        pg.set_content("<html><body style='margin:0;background:transparent'><div id=f style='width:1000px;height:1000px'></div></body></html>")
        for team, people in cast.items():
            for i, r in enumerate(people, 1):
                pg.evaluate("s => { document.querySelector('#f').innerHTML = s; document.querySelector('svg').setAttribute('width', 1000); document.querySelector('svg').setAttribute('height', 1000); }", r["svg"])
                pg.locator("#f").screenshot(path=str(SRC / f"{team}-{i}.png"), omit_background=True)
        if "--planche" in sys.argv:
            cells = "".join(f"<figure style='margin:0;width:220px'><div style='background:{BG[t]};border:3px solid #1B1730;border-radius:16px;overflow:hidden;width:214px;height:214px'>{r['svg'].replace('<svg ', '<svg width=214 height=214 ')}</div><figcaption style='font:700 16px sans-serif;margin-top:4px'>{r['name']}</figcaption></figure>"
                            for t, l in cast.items() for r in l)
            pg.set_viewport_size({"width": 1240, "height": 800})
            pg.set_content(f"<body style='margin:0;padding:16px;background:#FFC72C;display:flex;flex-wrap:wrap;gap:14px'>{cells}</body>")
            pg.screenshot(path=str(ROOT / "tools" / "planche.png"), full_page=True)
        b.close()
    sys.path.insert(0, str(ROOT / "tools"))
    import images
    images.main()

if __name__ == "__main__":
    main()
