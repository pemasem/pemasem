"""Genera la persona d'exemple (clau "pemasem") xifrada a pegatines/persones/ i prova les pàgines."""
import asyncio, base64, json, subprocess, sys, time
from datetime import date, timedelta
from pathlib import Path
from playwright.async_api import async_playwright
sys.stdout.reconfigure(encoding="utf-8")
d, out = Path(sys.argv[1]), Path(sys.argv[2])
(d / "persones").mkdir(exist_ok=True)
for f in (d / "persones").glob("*.json"):
    f.unlink()
TEL = "34647945468"

REMOT = """<svg xmlns="http://www.w3.org/2000/svg" width="300" height="700" viewBox="0 0 300 700" style="background:#e9e4da">
<rect x="40" y="20" width="220" height="660" rx="60" fill="#2b2b2b"/>
<circle cx="200" cy="75" r="22" fill="#d32f2f"/><text x="200" y="82" font-size="20" text-anchor="middle" fill="#fff">⏻</text>
<rect x="72" y="60" width="64" height="30" rx="10" fill="#555"/><text x="104" y="80" font-size="13" text-anchor="middle" fill="#fff" font-family="Arial">SOURCE</text>
<g font-family="Arial" font-size="20" fill="#fff" text-anchor="middle">
""" + "".join(f'<circle cx="{90+60*(i%3)}" cy="{150+50*(i//3)}" r="20" fill="#444"/><text x="{90+60*(i%3)}" y="{157+50*(i//3)}">{i+1}</text>' for i in range(9)) + """
<rect x="62" y="310" width="56" height="130" rx="28" fill="#444"/><text x="90" y="345">+</text><text x="90" y="372" font-size="12">VOL</text><text x="90" y="420">−</text>
<rect x="182" y="310" width="56" height="130" rx="28" fill="#444"/><text x="210" y="345">P+</text><text x="210" y="420">P−</text>
<circle cx="150" cy="375" r="20" fill="#444"/><text x="150" y="382" font-size="16">🔇</text>
<circle cx="150" cy="525" r="62" fill="#3a3a3a"/><circle cx="150" cy="525" r="28" fill="#5a5a5a"/><text x="150" y="532">OK</text>
<circle cx="90" cy="625" r="20" fill="#444"/><text x="90" y="631" font-size="16">↩</text>
<circle cx="210" cy="625" r="20" fill="#444"/><text x="210" y="631" font-size="16">⌂</text>
</g></svg>"""
REMOT_M = [(200, 75, "Encendre i apagar la tele"), (104, 75, "Source: si diu «sense senyal», prem i tria TV"),
           (150, 200, "Números: per a anar directe a un canal"), (90, 330, "Pujar el volum"), (90, 425, "Baixar el volum"),
           (210, 330, "Canal següent"), (210, 425, "Canal anterior"), (150, 375, "Llevar el so (torna a prémer per a tornar-lo)"),
           (150, 525, "OK: acceptar"), (90, 625, "Tornar enrere")]

MICRO = """<svg xmlns="http://www.w3.org/2000/svg" width="700" height="420" viewBox="0 0 700 420" style="background:#e9e4da">
<rect x="20" y="20" width="660" height="380" rx="24" fill="#cfcfcf" stroke="#999" stroke-width="3"/>
<rect x="45" y="45" width="430" height="330" rx="14" fill="#3b3b3b"/><rect x="75" y="75" width="370" height="270" rx="10" fill="#1e2a2a"/>
<rect x="450" y="160" width="14" height="100" rx="7" fill="#888"/>
<g font-family="Arial" text-anchor="middle">
<rect x="520" y="50" width="140" height="50" rx="8" fill="#123"/><text x="590" y="85" font-size="28" fill="#5f5">0:30</text>
<rect x="520" y="125" width="140" height="44" rx="10" fill="#eee" stroke="#888"/><text x="590" y="153" font-size="17">POTÈNCIA</text>
<rect x="520" y="185" width="140" height="44" rx="10" fill="#eee" stroke="#888"/><text x="590" y="213" font-size="17">+30 s</text>
<circle cx="590" cy="280" r="34" fill="#ddd" stroke="#777" stroke-width="3"/><text x="590" y="287" font-size="15">TEMPS</text>
<rect x="515" y="335" width="70" height="44" rx="10" fill="#2e7d32"/><text x="550" y="363" font-size="17" fill="#fff">START</text>
<rect x="595" y="335" width="70" height="44" rx="10" fill="#c62828"/><text x="630" y="363" font-size="17" fill="#fff">STOP</text>
</g></svg>"""
MICRO_M = [(590, 75, "Pantalla: el temps que queda"), (590, 147, "Potència: deixa-la com està"),
           (590, 207, "+30 s: cada toc suma mig minut i comença"), (590, 280, "Roda del temps: gira-la per a triar els minuts"),
           (550, 357, "Start: començar"), (630, 357, "Stop: parar (dos tocs per a esborrar)"), (457, 210, "Mànec: estira per a obrir la porta")]

POSTAL = """<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600" viewBox="0 0 900 600">
<defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ec5e8"/><stop offset="1" stop-color="#f6e7c8"/></linearGradient></defs>
<rect width="900" height="600" fill="url(#c)"/><circle cx="720" cy="120" r="60" fill="#ffd54f"/>
<path d="M0 380 L180 230 L330 330 L470 200 L650 340 L900 240 L900 600 L0 600Z" fill="#7d9b6a"/>
<path d="M0 460 L900 420 L900 600 L0 600Z" fill="#a8b77a"/>
<g fill="#f3ede1" stroke="#b9a98a" stroke-width="3"><rect x="300" y="400" width="80" height="70"/><rect x="390" y="380" width="120" height="90"/><rect x="520" y="405" width="70" height="65"/><rect x="430" y="300" width="40" height="80"/></g>
<path d="M425 300 L450 260 L475 300Z" fill="#c0704d"/>
<text x="450" y="560" font-family="Georgia" font-size="46" text-anchor="middle" fill="#3d3d3d">Muro d'Alcoi</text></svg>"""


def guardies(start, idx, n=3, dies=120):
    return ", ".join((start + timedelta(days=i)).strftime("%d/%m/%Y") for i in range(dies) if i % n == idx)


async def main():
    srv = subprocess.Popen([sys.executable, "-m", "http.server", "8765", "--bind", "127.0.0.1"], cwd=d,
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.5)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch()
            pg = await b.new_page()

            async def shot(svg, w, h):
                await pg.set_viewport_size({"width": w, "height": h})
                await pg.set_content(f'<html><body style="margin:0">{svg}</body></html>')
                raw = await pg.screenshot(type="jpeg", quality=80, clip={"x": 0, "y": 0, "width": w, "height": h})
                return "data:image/jpeg;base64," + base64.b64encode(raw).decode()

            remot = await shot(REMOT, 300, 700)
            micro = await shot(MICRO, 700, 420)
            postal = await shot(POSTAL, 900, 600)
            foto = "data:image/jpeg;base64," + base64.b64encode((d.parent / "triptic" / "assets" / "pere-mataix.jpg").read_bytes()).decode()
            today = date.today()
            g0 = today - timedelta(days=today.day - 1)

            DEMO = {
              "etiqueta": "Rosa Exemple (demo pública)",
              "dispositiu": {"apps": ["whatsapp", "ytmusic"]},
              "pegatines": {
                "ajuntament": {"contactes": [{"nom": "Ajuntament de Muro", "tel": "965530557"}, {"nom": "Serveis Socials de Muro", "tel": "966516104"}]},
                "policia": {"contactes": [{"nom": "Policia Local de Muro", "tel": "965530168"}]},
                "on-estic": {"contactes": [{"nom": "Pere (fill)", "tel": TEL}, {"nom": "Anna (filla)", "tel": TEL}], "text": "M'he perdut, estic ací:"},
                "bluetooth": {"aparells": [{"nom": "Audiòfons de Rosa"}, {"nom": "Altaveu de la cuina"}]},
                "cridar-fill": {"contactes": [{"nom": "Pere (fill)", "tel": TEL}, {"nom": "Anna (filla)", "tel": TEL}]},
                "cridar-net": {"contactes": [{"nom": "Laia (néta)", "tel": TEL}, {"nom": "Marc (nét)", "tel": TEL}]},
                "whatsapp": {"contactes": [{"nom": "Pere (fill)", "tel": TEL}, {"nom": "Anna (filla)", "tel": TEL}, {"nom": "Laia (néta)", "tel": TEL}], "text": "Hola! "},
                "videotrucada": {"contactes": [{"nom": "Pere (fill)", "tel": TEL}, {"nom": "Laia (néta)", "tel": TEL, "via": "facetime"}]},
                "estic-be": {"contactes": [{"nom": "Pere (fill)", "tel": TEL}, {"nom": "Anna (filla)", "tel": TEL}], "text": "Estic bé 👍 (missatge de prova de les pegatines)"},
                "cita-metge": {"sip": "12345678 (fictici)", "naixement": "01/01/1945"},
                "farmacia": {"farmacies": [
                  {"nom": "Farmàcia Exemple A", "tel": TEL, "adreca": "Plaça de l'Ajuntament, Muro d'Alcoi", "horari_lv": "9:00-13:30, 17:00-20:30", "horari_ds": "9:30-13:30", "horari_dg": "", "guardies": guardies(g0, 0)},
                  {"nom": "Farmàcia Exemple B", "tel": TEL, "adreca": "Carrer Major, Muro d'Alcoi", "horari_lv": "9:00-14:00, 16:30-20:00", "horari_ds": "", "horari_dg": "", "guardies": guardies(g0, 1)},
                  {"nom": "Farmàcia Exemple C", "tel": TEL, "adreca": "Avinguda d'Alcoi, Muro d'Alcoi", "horari_lv": "8:30-21:00", "horari_ds": "9:00-14:00", "horari_dg": "", "guardies": guardies(g0, 2)}]},
                "taxi": {"contactes": [{"nom": "Taxi Exemple 1", "tel": TEL}, {"nom": "Taxi Exemple 2", "tel": TEL}]},
                "tornar-casa": {"adreca": "Plaça de l'Ajuntament, Muro d'Alcoi", "tel": TEL},
                "info-medica": {"items": ["Nom: Rosa Exemple (dades fictícies)", "Grup sanguini: A+", "Al·lèrgies: penicil·lina", "Malalties: diabetis tipus 2, hipertensió", "Medicació: Sintrom, Omeprazol, Metformina"],
                                "contactes": [{"nom": "Pere (fill)", "tel": TEL}]},
                "pastilles": {"pastilles": [
                  {"nom": "Omeprazol", "dosi": "1 pastilla", "moments": ["deju"], "freq": "diari"},
                  {"nom": "Metformina", "dosi": "1 pastilla", "moments": ["mati", "nit"], "freq": "diari"},
                  {"nom": "Sintrom", "dosi": "1/4", "moments": ["nit"], "freq": "dies", "dies": ["1", "2", "3", "4", "5"]},
                  {"nom": "Sintrom", "dosi": "1/2", "moments": ["nit"], "freq": "dies", "dies": ["6", "7"]},
                  {"nom": "Vitamina D", "dosi": "1 ampolla", "moments": ["migdia"], "freq": "cada", "cada": 15, "inici": today.isoformat()},
                  {"nom": "Calci", "dosi": "1 sobre", "moments": ["migdia"], "freq": "mensual", "dia_mes": 1}]},
                "setmana": {"dies": {"1": ["9:00 Mercat", "Cridar a Anna"], "2": ["10:00 Gimnàstica al Centre de Majors"], "3": ["Ve la infermera a casa"],
                                     "4": ["17:00 Partida de cartes"], "5": ["Laia ve a dinar"], "6": ["10:00 Perruqueria"], "7": ["Dinar en família"]},
                            "puntuals": [{"data": (today + timedelta(days=1)).isoformat(), "text": "11:30 Metge de capçalera"}]},
                "tele": {"foto": remot, "marques": [{"x": round(x / 300 * 100, 1), "y": round(y / 700 * 100, 1), "text": t} for x, y, t in REMOT_M]},
                "microones": {"foto": micro, "marques": [{"x": round(x / 700 * 100, 1), "y": round(y / 420 * 100, 1), "text": t} for x, y, t in MICRO_M],
                              "passos": ["Posa el plat al mig. Mai metall ni paper de plata.", "Tanca la porta.", "Gira la roda TEMPS o toca +30 s.", "Toca START.", "Quan pite, obri amb el mànec. Compte, que crema."]},
                "wifi": {"xarxa": "Casa_Rosa", "clau": "exemple-1234"},
                "estafa": {"estafes": [{"canal": "persona", "titol": "Venedor de la llum a la porta", "text": "Diuen que et faran un descompte si els ensenyes la factura. No l'ensenyes i no signes res."}],
                           "contactes": [{"nom": "Pere (fill)", "tel": TEL}]},
                "temps": {"lloc": "Muro d'Alcoi", "lat": 38.78, "lon": -0.44},
                "radio": {"emissores": [{"nom": "Ràdio d'exemple: RNE Ràdio 1", "url": "https://dispatcher.rndfnk.com/crtve/rne1/main/mp3/high"}]},
                "musica": {"enllacos": [{"nom": "Pasdobles (YouTube Music)", "url": "https://music.youtube.com/search?q=pasdobles"},
                                        {"nom": "Música valenciana (YouTube Music)", "url": "https://music.youtube.com/search?q=m%C3%BAsica+valenciana"},
                                        {"nom": "Boleros (Spotify)", "url": "https://open.spotify.com/search/boleros"}]},
                "fotos": {"fotos": [{"img": postal, "text": "Muro (postal d'exemple)"}, {"img": foto, "text": "Pere (foto d'exemple)"}]},
                "jocs": {"enllacos": [{"nom": "Mots encreuats (exemple)", "url": "https://www.google.com/search?q=mots+encreuats+online"}]},
                "personalitzada": {"titol": "Llista de la compra", "items": ["Llet", "Pa", "Tomaques", "Pastilles de la farmàcia"],
                                   "fotos": [{"img": postal, "text": "Foto d'exemple"}], "contactes": [{"nom": "Pere (fill)", "tel": TEL}]},
              }
            }
            await pg.set_viewport_size({"width": 390, "height": 844})
            await pg.goto("http://127.0.0.1:8765/index.html")
            await pg.add_script_tag(url="crypto.js")
            fid = await pg.evaluate("PEG.fileId('pemasem')")
            enc = await pg.evaluate("x => PEG.encrypt('pemasem', x)", DEMO)
            (d / "persones" / f"{fid}.json").write_text(json.dumps(enc), encoding="utf-8")
            print("file", fid, round((d / "persones" / f"{fid}.json").stat().st_size / 1024), "KB")

            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.on("dialog", lambda dlg: asyncio.ensure_future(dlg.accept()))
            cfg = json.loads((d / "config.json").read_text(encoding="utf-8"))
            await pg.context.grant_permissions([], origin="http://127.0.0.1:8765")
            for s in cfg["pegatines"]:
                if s["id"] == "tornar-casa":
                    await pg.goto("http://127.0.0.1:8765/index.html")
                    await pg.evaluate("sessionStorage.setItem('peg_nav','1')")
                await pg.goto(f"http://127.0.0.1:8765/{s['id']}.html#k=pemasem")
                await pg.wait_for_timeout(1800 if s["id"] == "temps" else 900)
                await pg.screenshot(path=str(out / f"d_{s['id']}.png"), full_page=True)
                print(s["id"], "|", (await pg.inner_text("main"))[:150].replace("\n", " | "))
            # sudoku
            await pg.goto("http://127.0.0.1:8765/jocs.html#k=pemasem")
            await pg.wait_for_timeout(600)
            await pg.click("text=Sudoku (9×9)")
            await pg.wait_for_timeout(300)
            print("sudoku cells", await pg.locator(".sdk .cel").count(), "empty", await pg.locator(".sdk .cel:not(.fixa)").count())
            await pg.screenshot(path=str(out / "d_sudoku.png"), full_page=True)
            # editor
            await pg.goto("http://127.0.0.1:8765/editor.html#k=pemasem")
            await pg.wait_for_timeout(2500)
            print("editor |", await pg.inner_text("#estat"), "|", await pg.input_value("#etiqueta"))
            await pg.click("details.peg:nth-of-type(13) summary")
            await pg.click("details.peg:nth-of-type(15) summary")
            await pg.screenshot(path=str(out / "d_editor.png"), full_page=True)
            xips = await pg.eval_on_selector_all("details.peg", "ds => ds.map(d => { d.open = true; d.dispatchEvent(new Event('toggle')); return d.querySelector('summary').innerText.split('\\n')[0] + ' => ' + (d.querySelector('.xip li') || {}).innerText; })")
            for x in xips: print("XIP", x[:150])
            # iPhone: rutes amb Apple Maps (sense Google Maps marcat no) i FaceTime
            ctx = await b.new_context(user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1",
                                      geolocation={"latitude": 38.7799, "longitude": -0.4363}, permissions=["geolocation"])
            ip = await ctx.new_page()
            await ip.goto("http://127.0.0.1:8765/index.html"); await ip.evaluate("sessionStorage.setItem('peg_nav','1')")
            await ip.goto("http://127.0.0.1:8765/tornar-casa.html#k=pemasem"); await ip.wait_for_timeout(900)
            print("iphone ruta:", await ip.get_attribute("a.btn", "href"))
            await ip.goto("http://127.0.0.1:8765/videotrucada.html#k=pemasem"); await ip.wait_for_timeout(900)
            print("iphone video:", await ip.eval_on_selector_all("a.btn", "as => as.map(a => a.href)"))
            await ip.goto("http://127.0.0.1:8765/on-estic.html#k=pemasem"); await ip.wait_for_timeout(900)
            await ip.click("text=Buscar on estic"); await ip.wait_for_timeout(800)
            print("on-estic:", await ip.eval_on_selector_all("a.btn", "as => as.map(a => a.href.slice(0, 90))"))
            await ip.screenshot(path=str(out / "d_onestic.png"), full_page=True)
            await ctx.close()
            print("errors:", errs)
            await b.close()
    finally:
        srv.terminate()

asyncio.run(main())
