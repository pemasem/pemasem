"""Full A4 de pegatines NFC per a imprimir, generat a partir de pegatines/config.json."""
import asyncio, json, sys
from html import escape
from pathlib import Path

d = Path(sys.argv[1]) / "repo" / "pegatines"
cfg = json.loads((d / "config.json").read_text(encoding="utf-8"))
# Opcional: nom del poble per a la capçalera, i sufix dels fitxers (p. ex. "Agres" agres).
POBLE = sys.argv[2] if len(sys.argv) > 2 else None
SUF = ("-" + sys.argv[3]) if len(sys.argv) > 3 else ""
if POBLE:
    cfg["titol"] = "Acompanyament digital · " + POBLE
C = cfg["categories"]
NFC = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 8.5a5 5 0 0 1 0 7"/><path d="M9.5 6a9 9 0 0 1 0 12"/><path d="M13 3.5a13 13 0 0 1 0 17"/></svg>'


def sticker(n, p):
    col = C[p["cat"]]
    big = f'<div class="big" style="color:{col}">{p["tel"]}</div>' if p["tipus"] == "tel" else ""
    return f'''<div class="cell"><div class="st" style="border-color:{col}">
<div class="emo">{p["emoji"]}</div><div class="ca">{escape(p["ca"])}</div>{big}<div class="es">{escape(p["es"])}</div>
<div class="nfc" style="color:{col}">{NFC}<span>Acosta el mòbil</span><b>#{n}</b></div></div></div>'''


ps = list(enumerate(cfg["pegatines"], 1))
pages = [ps[i:i + 12] for i in range(0, len(ps), 12)]
body = "".join(
    f'<section class="page"><header>Pegatines NFC · {escape(cfg["titol"])} · full {k + 1}/{len(pages)}'
    f'<span>Retalla per la línia · Cada pegatina tapa un xip NFC de fins a 35 mm</span></header>'
    f'<div class="grid">{"".join(sticker(n, p) for n, p in page)}</div></section>'
    for k, page in enumerate(pages))

html = f'''<!doctype html><html lang="ca"><head><meta charset="utf-8"><title>Pegatines NFC per a imprimir</title>
<meta name="robots" content="noindex">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&display=swap" rel="stylesheet">
<style>
@page {{ size: A4; margin: 0; }}
* {{ box-sizing: border-box; }}
body {{ margin: 0; font-family: Inter, Arial, sans-serif; color: #1d1d1b; }}
.page {{ width: 210mm; height: 297mm; padding: 10mm 9mm 0; break-after: page; }}
.page:last-child {{ break-after: auto; }}
header {{ font-size: 9pt; font-weight: 600; color: #555; display: flex; justify-content: space-between; height: 9mm; }}
header span {{ font-weight: 400; color: #888; }}
.grid {{ display: grid; grid-template-columns: repeat(3, 64mm); grid-auto-rows: 66mm; justify-content: center; }}
.cell {{ display: flex; align-items: center; justify-content: center; }}
.st {{ width: 60mm; height: 60mm; border-radius: 50%; border: 3.2mm solid; outline: 0.25mm dashed #aaa; outline-offset: 1.2mm;
      display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 0 6mm; }}
.emo {{ font-size: 15mm; line-height: 1; font-family: "Segoe UI Emoji", "Noto Color Emoji", sans-serif; margin-bottom: 1.5mm; }}
.ca {{ font-size: 13pt; font-weight: 800; line-height: 1.1; }}
.big {{ font-size: 17pt; font-weight: 800; line-height: 1; margin-top: .5mm; }}
.es {{ font-size: 8pt; color: #666; margin-top: 1mm; }}
.nfc {{ display: flex; align-items: center; gap: 1mm; font-size: 6.5pt; font-weight: 600; margin-top: 1.5mm; }}
</style></head><body>{body}</body></html>'''
(d / f"pegatines-nfc{SUF}.html").write_text(html, encoding="utf-8")


async def main():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={"width": 794, "height": 1123})
        await pg.goto((d / f"pegatines-nfc{SUF}.html").as_uri(), wait_until="networkidle")
        await pg.evaluate("document.fonts.ready")
        await pg.pdf(path=str(d / f"pegatines-nfc{SUF}.pdf"), format="A4", print_background=True)
        await pg.screenshot(path=str(Path(sys.argv[1]) / "peg.png"), full_page=True)
        await b.close()

asyncio.run(main())
print("ok", len(ps), "pegatines,", len(pages), "fulls")
