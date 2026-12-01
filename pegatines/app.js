// Pàgina d'una pegatina NFC.
// La personalització va en el fragment de l'URL (#...): el navegador no l'envia mai
// al servidor i no es guarda al repositori. Només la té l'etiqueta NFC de casa.
// Exemple en clar: cridar-fill.html#nom=Maria&tel=34600000000
// Exemple xifrat:  cridar-fill.html#k=<clau>  (dades a persones/<id>.json, vegeu crypto.js)
addEventListener("hashchange", () => location.reload());
(async function () {
  const id = document.body.dataset.id;
  const main = document.querySelector("main");
  const cfg = await (await fetch("config.json", { cache: "no-cache" })).json();
  const base = cfg.pegatines.find(p => p.id === id);
  if (!base) { main.textContent = "Pegatina desconeguda."; return; }

  const hp = new URLSearchParams(location.hash.slice(1));
  const p = Object.assign({}, base);
  const FIELDS = ["nom", "tel", "text", "url", "adreca", "xarxa", "clau", "boto"];
  let items = null, errorDades = null;

  // Dades xifrades de la persona: #k=<clau>
  if (hp.has("k")) {
    try {
      const key = hp.get("k");
      const r = await fetch("persones/" + (await PEG.fileId(key)) + ".json", { cache: "no-cache" });
      if (!r.ok) throw new Error("no trobat");
      const dades = ((await PEG.decrypt(key, await r.json())).pegatines || {})[base.id] || {};
      for (const k of FIELDS) if (dades[k]) p[k] = dades[k];
      if (Array.isArray(dades.items) && dades.items.length) items = dades.items;
    } catch (e) {
      errorDades = "No s'han pogut llegir les dades d'aquesta pegatina. Avisa qui te la va instal·lar.";
    }
  }
  // Personalització en clar (#nom=...&tel=...): té prioritat.
  for (const k of FIELDS) if (hp.has(k)) p[k] = hp.get(k);
  if (hp.has("p")) items = hp.get("p").split(";").map(s => s.trim()).filter(Boolean);
  const personal = [...hp.keys()].length > 0;

  document.documentElement.style.setProperty("--c", cfg.categories[p.cat] || "#0E5C58");
  document.title = p.ca + " · " + cfg.titol;

  const el = (tag, attrs = {}, text) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (text != null) e.textContent = text;
    return e;
  };
  const telOk = t => (t && /^\+?[0-9 ]{3,15}$/.test(t)) ? t.replace(/ /g, "") : null;
  const urlOk = u => { try { const x = new URL(u); return x.protocol === "https:" ? x.href : null; } catch { return null; } };
  const btn = (href, text, sec) => main.append(el("a", { class: "btn" + (sec ? " sec" : ""), href }, text));
  const demo = text => main.append(el("div", { class: "demo" }, text));
  const list = (arr, ordered) => {
    const c = el("div", { class: "card" }), l = el(ordered ? "ol" : "ul");
    arr.forEach(s => l.append(el("li", {}, s)));
    c.append(l);
    main.append(c);
  };

  const hero = el("div", { class: "hero" });
  hero.append(el("div", { class: "emo" }, p.emoji), el("h1", {}, p.ca), el("p", { class: "es" }, p.es));
  if (p.nom) hero.append(el("p", { class: "per" }, p.nom));
  main.append(hero);

  const tel = telOk(p.tel), url = urlOk(p.url);
  const falta = "Pegatina d'exemple: encara no està configurada per a cap persona.";
  if (errorDades) demo(errorDades);

  switch (p.tipus) {
    case "tel":
      if (tel) btn("tel:" + tel, "📞 " + (p.boto || "Trucar"));
      if (url) btn(url, p.boto_url || "Obrir", !!tel);
      if (!tel && !url) demo(falta);
      break;
    case "wa":
      if (tel) btn("https://wa.me/" + tel.replace("+", "") + "?text=" + encodeURIComponent(p.text || ""), "💬 " + (p.boto || "WhatsApp"));
      else demo(falta);
      break;
    case "video":
      if (url) btn(url, "🎥 " + p.boto);
      list(p.passos, true);
      break;
    case "maps":
      if (p.adreca) {
        btn("https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=" + encodeURIComponent(p.adreca), "🗺️ " + p.boto);
        main.append(el("div", { class: "card" }, p.adreca));
      } else demo(falta);
      if (tel) btn("tel:" + tel, "📞 Cridar a casa", true);
      break;
    case "info":
    case "llista":
      list(items || p.exemple, false);
      if (!items) demo("Exemple. Cada persona tindrà ací les seues dades.");
      if (tel) btn("tel:" + tel, "📞 Trucar" + (p.nom ? " a " + p.nom : ""), true);
      break;
    case "guia":
      list(items || p.passos, true);
      if (tel) btn("tel:" + tel, "📞 " + (p.boto || "Trucar"), true);
      break;
    case "wifi":
      if (p.xarxa) {
        const c = el("div", { class: "card" });
        c.append(el("div", { class: "lbl" }, "Nom de la xarxa"), el("div", { class: "big" }, p.xarxa));
        if (p.clau) c.append(el("div", { class: "lbl" }, "Contrasenya"), el("div", { class: "big" }, p.clau));
        main.append(c);
      } else demo(falta);
      list(p.passos, true);
      break;
    case "link":
      if (url) btn(url, p.boto || "Obrir"); else demo(falta);
      if (tel) btn("tel:" + tel, "📞 Trucar", true);
      break;
    case "joc":
      memory();
      break;
  }
  if (p.nota) main.append(el("p", { class: "nota" }, p.nota));
  if (!personal) {
    const f = el("footer");
    f.append(el("a", { href: "./" }, "Totes les pegatines"));
    main.append(f);
  }

  function memory() {
    const set = ["🍊", "🌻", "🐟", "🚲", "☀️", "🎺"];
    const cards = [...set, ...set].sort(() => Math.random() - 0.5);
    const g = el("div", { class: "joc" });
    const msg = el("p", { class: "nota" }, "Troba les parelles.");
    let first = null, lock = false, found = 0;
    cards.forEach(v => {
      const b = el("button", { "aria-label": "Carta" });
      b.onclick = () => {
        if (lock || b.classList.contains("open") || b.classList.contains("ok")) return;
        b.textContent = v;
        b.classList.add("open");
        if (!first) { first = b; return; }
        if (first.textContent === v) {
          first.classList.replace("open", "ok");
          b.classList.replace("open", "ok");
          first = null;
          if (++found === set.length) msg.textContent = "Molt bé! 🎉";
        } else {
          lock = true;
          setTimeout(() => {
            [first, b].forEach(x => { x.textContent = ""; x.classList.remove("open"); });
            first = null;
            lock = false;
          }, 900);
        }
      };
      g.append(b);
    });
    const again = el("button", { class: "btn sec" }, "Tornar a jugar");
    again.onclick = () => location.reload();
    main.append(g, msg, again);
  }
})();
