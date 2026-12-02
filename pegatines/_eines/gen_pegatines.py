import json, sys
from pathlib import Path
from html import escape

d = Path(sys.argv[1])
cfg = json.loads((d / "config.json").read_text(encoding="utf-8"))
HEAD = '''<!doctype html>
<html lang="ca">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#0E5C58">
<title>{title}</title>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="style.css">
</head>
'''
for p in cfg["pegatines"]:
    html = HEAD.format(title=escape(p["ca"])) + f'<body data-id="{p["id"]}">\n<main></main>\n<script src="crypto.js"></script>\n<script src="app.js"></script>\n</body>\n</html>\n'
    (d / f'{p["id"]}.html').write_text(html, encoding="utf-8")

tiles = "\n".join(
    f'<a class="tile" style="--cc:{cfg["categories"][p["cat"]]}" href="{p["id"]}.html#k=pemasem"><span class="st">{p["emoji"]}<span class="n">#{n}</span></span>{escape(p["ca"])}</a>'
    for n, p in enumerate(cfg["pegatines"], 1))
POBLES = [("Muro", "pegatines-nfc.pdf"), ("Agres", "pegatines-nfc-agres.pdf"),
          ("Cocentaina", "pegatines-nfc-cocentaina.pdf"), ("Alcoi", "pegatines-nfc-alcoi.pdf")]
PROPOSTES = [("Muro i Mancomunitat Mariola", "../proposta/"), ("Agres", "../proposta/agres/"),
             ("Cocentaina", "../proposta/cocentaina/"), ("Alcoi", "../proposta/alcoi/")]
index = HEAD.format(title="Pegatines NFC") + f'''<body>
<main>
<div class="hero"><div class="emo">📲</div><h1>Pegatines NFC</h1><p class="es">{escape(cfg["titol"])}</p></div>
<p class="intro">Acosta el mòbil a una pegatina i s'obri la pàgina corresponent. Ací pots provar-les totes amb les dades d'una persona d'exemple (clau <b>pemasem</b>).</p>
<div class="grid">
{tiles}
</div>
<h2 class="sec">Per a imprimir (A4)</h2>
{"".join(f'<a class="btn sec" href="{pdf}"><span class="ic" aria-hidden="true">🖨️</span><span class="tx">{nom}</span></a>' for nom, pdf in POBLES)}
<h2 class="sec">Propostes</h2>
{"".join(f'<a class="btn sec" href="{prop}"><span class="ic" aria-hidden="true">📄</span><span class="tx">{nom}</span></a>' for nom, prop in PROPOSTES)}
<footer>Pere Mataix Sempere · <a href="editor.html">Editor</a></footer>
</main>
</body>
</html>
'''
(d / "index.html").write_text(index, encoding="utf-8")
print(len(cfg["pegatines"]), "pàgines")
