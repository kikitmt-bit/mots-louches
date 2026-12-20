"""Redessine les icônes à partir du visage de Mémé. Usage : python tools/icones.py"""
import re
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent.parent
js = re.sub(r"^import .*$", "const IMAGES={};", (ROOT / "js/faces.js").read_text(encoding="utf-8"), flags=re.M).replace("export ", "")
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome"); pg = b.new_page()
    for s in (192, 512):
        pg.set_viewport_size({"width": s, "height": s})
        pg.set_content("<body style='margin:0;background:#FFC72C;display:grid;place-items:center;height:100vh'><div id=f style='width:78%'></div>")
        pg.add_script_tag(content="{" + js + ";document.querySelector('#f').innerHTML=face('k')}")
        pg.screenshot(path=str(ROOT / f"icons/icon-{s}.png"))
    b.close()
