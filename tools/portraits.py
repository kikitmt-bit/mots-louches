"""Fabrique tous les personnages, façon bande dessinée (tools/pate/) : images/*.webp.
Usage : python tools/portraits.py                  (tout, environ 1 min)
        python tools/portraits.py meme-1 rouge-4   (seulement ceux-là)
        ajouter --planche : tools/planche.png, tout le monde sur sa couleur
Les recettes des personnages (coiffure, moustache, habits…) sont à la fin de tools/pate/perso.js.
"""
import base64, functools, http.server, io, subprocess, sys, threading, time
from pathlib import Path
from PIL import Image

sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parent.parent
EQUIPES = {"rouge": 9, "bleu": 9, "touriste": 7}
MEME = {"meme-1": ("vise", 900), "meme-dort": ("dort", 480), "meme-oeil": ("oeil", 480), "meme-gronde": ("gronde", 760)}
DECOR = {"fumee": 320, "boum": 640}
FOND = {"rouge": "#E5342B", "bleu": "#1F55D6", "touriste": "#EFE4CB", "meme": "#4A4852", "fumee": "#4A4852", "boum": "#4A4852"}
TOUS = [*MEME, *DECOR, *(f"{k}-{i}" for k, n in EQUIPES.items() for i in range(1, n + 1))]

class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript; charset=utf-8"}
    def log_message(self, *a): pass

JS = """async ([nom, etat, taille, trait]) => { const M = await import('./moteur.js'); let s, m, c;
  if (etat === 'decor') { const D = await import('./decor.js'); [s, m, c] = D.DECOR[nom](); }
  else if (etat) { const D = await import('./meme.js'); [s, m] = D.meme(etat); c = etat === 'vise' ? D.CAM_ARME : D.CAM; }
  else { const P = await import('./perso.js'), [k, i] = nom.split('-'); [s, m, c] = P.perso(P.CAST[k][i - 1], i - 1 + { rouge: 0, bleu: 9, touriste: 18 }[k]); }
  return M.photo(s, m, taille, c, trait); }"""

def atelier(noms):
    from playwright.sync_api import sync_playwright
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = p.chromium.launch(channel="chrome", args=["--enable-gpu", "--ignore-gpu-blocklist"])
        for n in noms:
            etat, taille = MEME.get(n) or (("decor", DECOR[n]) if n in DECOR else (None, 480))
            pg = b.new_page(); pg.goto(f"http://127.0.0.1:{srv.server_port}/tools/pate/vide.html"); u = pg.evaluate(JS, [n, etat, taille, 1 if taille > 600 else 1.4]); pg.close()
            im = Image.open(io.BytesIO(base64.b64decode(u.split(",")[1]))).convert("RGBA")
            assert im.getextrema()[3][1] > 200, f"{n} : image vide"
            im.save(ROOT / "images" / f"{n}.webp", quality=88); print(n, flush=True)
        b.close()

def main():
    a = [x for x in sys.argv[1:] if x != "--planche"]
    if a and a[0] == "--atelier": return atelier(a[1:])
    noms, t0 = a or TOUS, time.time() # deux ateliers à la fois, pas plus : c'est la carte graphique qui travaille
    ps = [subprocess.Popen([sys.executable, __file__, "--atelier", *noms[k::2]], stdout=subprocess.PIPE, stderr=subprocess.STDOUT) for k in range(2) if noms[k::2]]
    ok = [(p.communicate()[0].decode("utf-8", "replace"), p.returncode) for p in ps]
    for s, c in ok:
        if c: print(s[-1500:])
    if "--planche" in sys.argv:
        t = 220; P = Image.new("RGB", (8 * t, (len(TOUS) + 7) // 8 * t), "#1B1730")
        for i, n in enumerate(TOUS): im = Image.open(ROOT / "images" / f"{n}.webp").convert("RGBA").resize((t - 8, t - 8), Image.LANCZOS); f = Image.new("RGB", im.size, FOND[n.split("-")[0]]); f.paste(im, (0, 0), im); P.paste(f, (i % 8 * t + 4, i // 8 * t + 4))
        P.save(ROOT / "tools" / "planche.png")
    print(f"{len(noms)} images en {time.time() - t0:.0f} s"); sys.exit(any(c for _, c in ok))

if __name__ == "__main__": main()
