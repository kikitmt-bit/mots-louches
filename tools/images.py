"""Met tes images dans le jeu. Usage : python tools/images.py

1. Dépose tes images (PNG, JPG ou WebP) dans images-sources/, avec ces noms :
     rouge-1.png à rouge-9.png          les Moustaches
     bleu-1.png à bleu-9.png            les Binocles
     touriste-1.png à touriste-7.png    les Touristes
     meme-1.png                         Mémé Tromblon
2. Lance ce script : il recadre en carré (en gardant le haut, où est le visage), allège, et met à jour js/images.js.
Les personnages que tu ne remplaces pas restent ceux de tools/portraits.py.
"""
import json, re
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
NAMES = {"rouge": "r", "bleu": "b", "touriste": "n", "meme": "k"}

def main(src=ROOT / "images-sources", root=ROOT):
    out = root / "images"; out.mkdir(exist_ok=True)
    found = {t: [] for t in "rbnk"}
    for f in sorted(src.iterdir(), key=lambda p: (len(p.stem), p.stem.lower())):
        if f.suffix.lower() not in (".png", ".jpg", ".jpeg", ".webp"): continue
        m = re.fullmatch(r"(rouge|bleu|touriste|meme)-?\d*", f.stem.lower())
        if not m: print("ignoré (nom inconnu) :", f.name); continue
        im = ImageOps.exif_transpose(Image.open(f)).convert("RGBA")
        name = f.stem.lower() + ".webp"
        ImageOps.fit(im, (480, 480), Image.LANCZOS, centering=(0.5, 0.15)).save(out / name, quality=82)
    for f in sorted(out.glob("*.webp"), key=lambda p: (len(p.stem), p.stem)): # la liste complète, avec les personnages d'origine
        if (m := re.fullmatch(r"(rouge|bleu|touriste|meme)-\d+", f.stem)): found[NAMES[m[1]]].append(f.name)
    (root / "js" / "images.js").write_text("// Fichier fabriqué par tools/images.py : la liste des images présentes dans images/.\n// Une catégorie vide garde les visages dessinés (js/faces.js).\nexport const IMAGES = " + json.dumps(found, separators=(",", ":")) + ";\n", encoding="utf-8", newline="\n")
    print("Moustaches {r}, Binocles {b}, Touristes {n}, Mémé {k}".format(**{k: len(v) for k, v in found.items()}))

if __name__ == "__main__": main()
