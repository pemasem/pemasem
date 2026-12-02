"""Crea versions de la proposta i del full de pegatines per a altres ajuntaments sense tocar les de Muro."""
import asyncio, json, sys
from pathlib import Path

repo = Path(sys.argv[1])
src = (repo / "proposta" / "index.html").read_text(encoding="utf-8")

COMU = [('src="../triptic/', 'src="../../triptic/')]
POBLES = {
    "agres": [
        ("a Muro i la Mancomunitat de Serveis Socials Mariola.", "a Agres i la Mancomunitat de Serveis Socials Mariola."),
        ("Proposta · Ajuntament de Muro i Mancomunitat de Serveis Socials Mariola", "Proposta · Ajuntament d'Agres i Mancomunitat de Serveis Socials Mariola"),
        ("Propuesta · Ayuntamiento de Muro y Mancomunitat de Serveis Socials Mariola", "Propuesta · Ayuntamiento de Agres y Mancomunitat de Serveis Socials Mariola"),
        ("setmanal</strong> a Muro,", "setmanal</strong> a Agres,"),
        ("semanal</strong> en Muro,", "semanal</strong> en Agres,"),
        ("Pilot de 4 mesos a Muro", "Pilot de 4 mesos a Agres"),
        ("Piloto de 4 meses en Muro", "Piloto de 4 meses en Agres"),
        ("Ampliar als municipis de la Mancomunitat Mariola (Agres, Alfafara, l'Alqueria d'Asnar i Gaianes)",
         "Ampliar a la resta de municipis de la Mancomunitat Mariola (Muro, Alfafara, l'Alqueria d'Asnar i Gaianes)"),
        ("Ampliar a los municipios de la Mancomunitat Mariola (Agres, Alfafara, l'Alqueria d'Asnar y Gaianes)",
         "Ampliar al resto de municipios de la Mancomunitat Mariola (Muro, Alfafara, l'Alqueria d'Asnar y Gaianes)"),
        ("Treballe a Muro i explique", "Treballe a Muro, ben a prop d'Agres, i explique"),
        ("Trabajo en Muro y explico", "Trabajo en Muro, muy cerca de Agres, y explico"),
    ],
    "cocentaina": [
        ("a Muro i la Mancomunitat de Serveis Socials Mariola.", "a Cocentaina."),
        ("Proposta · Ajuntament de Muro i Mancomunitat de Serveis Socials Mariola", "Proposta · Ajuntament de Cocentaina"),
        ("Propuesta · Ayuntamiento de Muro y Mancomunitat de Serveis Socials Mariola", "Propuesta · Ayuntamiento de Cocentaina"),
        ("setmanal</strong> a Muro,", "setmanal</strong> a Cocentaina,"),
        ("semanal</strong> en Muro,", "semanal</strong> en Cocentaina,"),
        ("Pilot de 4 mesos a Muro", "Pilot de 4 mesos a Cocentaina"),
        ("Piloto de 4 meses en Muro", "Piloto de 4 meses en Cocentaina"),
        ("Ampliar als municipis de la Mancomunitat Mariola (Agres, Alfafara, l'Alqueria d'Asnar i Gaianes) amb el mateix format, compartint costos.",
         "Ampliar a altres municipis del Comtat amb el mateix format, compartint costos."),
        ("Ampliar a los municipios de la Mancomunitat Mariola (Agres, Alfafara, l'Alqueria d'Asnar y Gaianes) con el mismo formato, compartiendo costes.",
         "Ampliar a otros municipios del Comtat con el mismo formato, compartiendo costes."),
        ("Treballe a Muro i explique", "Treballe a Muro, a pocs quilòmetres de Cocentaina, i explique"),
        ("Trabajo en Muro y explico", "Trabajo en Muro, a pocos kilómetros de Cocentaina, y explico"),
    ],
    "alcoi": [
        ("a Muro i la Mancomunitat de Serveis Socials Mariola.", "a Alcoi."),
        ("Proposta · Ajuntament de Muro i Mancomunitat de Serveis Socials Mariola", "Proposta · Ajuntament d'Alcoi"),
        ("Propuesta · Ayuntamiento de Muro y Mancomunitat de Serveis Socials Mariola", "Propuesta · Ayuntamiento de Alcoy"),
        ("setmanal</strong> a Muro,", "setmanal</strong> a Alcoi,"),
        ("semanal</strong> en Muro,", "semanal</strong> en Alcoy,"),
        ("Pilot de 4 mesos a Muro", "Pilot de 4 mesos a Alcoi"),
        ("Piloto de 4 meses en Muro", "Piloto de 4 meses en Alcoy"),
        ("Ampliar als municipis de la Mancomunitat Mariola (Agres, Alfafara, l'Alqueria d'Asnar i Gaianes) amb el mateix format, compartint costos.",
         "Ampliar a més barris d'Alcoi i a altres municipis de l'Alcoià i el Comtat amb el mateix format, compartint costos."),
        ("Ampliar a los municipios de la Mancomunitat Mariola (Agres, Alfafara, l'Alqueria d'Asnar y Gaianes) con el mismo formato, compartiendo costes.",
         "Ampliar a más barrios de Alcoy y a otros municipios de l'Alcoià y el Comtat con el mismo formato, compartiendo costes."),
        ("Treballe a Muro i explique", "Treballe a Muro, a pocs quilòmetres d'Alcoi, i explique"),
        ("Trabajo en Muro y explico", "Trabajo en Muro, a pocos kilómetros de Alcoy, y explico"),
    ],
}
# Opcional: només aquests pobles (separats per comes). Sense argument, tots.
if len(sys.argv) > 3:
    POBLES = {k: v for k, v in POBLES.items() if k in sys.argv[3].split(",")}


async def main():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={"width": 794, "height": 1123})
        for poble, reps in POBLES.items():
            html = src
            for a, z in COMU + reps:
                assert a in html, (poble, a)
                html = html.replace(a, z)
            assert "Muro" not in html.replace("Muro d'Alcoi", "").replace("Muro de Alcoy", "").replace("Treballe a Muro", "").replace("Trabajo en Muro", "").replace("(Muro,", ""), poble
            d = repo / "proposta" / poble
            d.mkdir(exist_ok=True)
            (d / "index.html").write_text(html, encoding="utf-8")
            for lang in ["ca", "es"]:
                await pg.goto((d / "index.html").as_uri() + f"?lang={lang}", wait_until="networkidle")
                await pg.evaluate("document.fonts.ready")
                await pg.pdf(path=str(d / f"proposta-{lang}.pdf"), format="A4", print_background=True,
                             margin={"top": "0", "right": "0", "bottom": "0", "left": "0"})
                h = await pg.evaluate("document.documentElement.scrollHeight")
                print(poble, lang, "alçada", h, "OK" if h <= 1123 else "ES PASSA D'UNA PÀGINA")
            await pg.screenshot(path=str(Path(sys.argv[2]) / f"prop_{poble}.png"), full_page=True)
        await b.close()

asyncio.run(main())
