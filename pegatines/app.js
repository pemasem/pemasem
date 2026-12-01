// Pàgina d'una pegatina NFC.
// - Comportament general: config.json.
// - Dades de la persona: persones/<id>.json xifrat. La clau va en el fragment (#k=...)
//   gravat a l'etiqueta; el navegador no l'envia mai al servidor. Vegeu crypto.js.
addEventListener("hashchange", () => location.reload());
(async function () {
  const id = document.body.dataset.id;
  const main = document.querySelector("main");
  const cfg = await (await fetch("config.json", { cache: "no-cache" })).json();
  const base = cfg.pegatines.find(p => p.id === id);
  if (!base) { main.textContent = "Pegatina desconeguda."; return; }

  const hp = new URLSearchParams(location.hash.slice(1));
  let d = {}, disp = {}, errorDades = null;
  if (hp.has("k")) {
    try {
      const key = hp.get("k");
      const r = await fetch("persones/" + (await PEG.fileId(key)) + ".json", { cache: "no-cache" });
      if (!r.ok) throw new Error("no trobat");
      const tot = await PEG.decrypt(key, await r.json());
      d = (tot.pegatines || {})[base.id] || {};
      disp = tot.dispositiu || {};
    } catch (e) {
      errorDades = "No s'han pogut llegir les dades d'aquesta pegatina. Avisa qui te la va instal·lar.";
    }
  }
  // Mòbil: el que llig la pegatina mana; si no es reconeix, el de la configuració.
  const UA = navigator.userAgent;
  const so = /iPhone|iPad|iPod/.test(UA) ? "iphone" : /Android/.test(UA) ? "android" : (disp.so || "");
  const te = app => Array.isArray(disp.apps) ? disp.apps.includes(app) : (app === "whatsapp" || (app === "gmaps" && so === "android"));
  const personal = hp.has("k");
  const tieDades = Object.keys(d).length > 0;

  document.documentElement.style.setProperty("--c", cfg.categories[base.cat] || "#0E5C58");
  document.title = base.ca + " · " + cfg.titol;

  // ---------- utilitats ----------
  const el = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "on") for (const [ev, fn] of Object.entries(v)) e.addEventListener(ev, fn);
      else if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v);
    }
    for (const k of kids) if (k != null) e.append(k);
    return e;
  };
  const add = (...n) => main.append(...n);
  const telOk = t => (t && /^\+?[0-9 ]{3,15}$/.test(String(t))) ? String(t).replace(/ /g, "") : null;
  const urlOk = u => { try { const x = new URL(u); return x.protocol === "https:" ? x.href : null; } catch { return null; } };
  const imgOk = s => typeof s === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(s) ? s : null;
  const btn = (href, text, cls = "") => el("a", { class: "btn " + cls, href }, text);
  const card = (...kids) => el("div", { class: "card" }, ...kids);
  const demo = text => add(el("div", { class: "demo" }, text));
  const h2 = text => add(el("h2", { class: "sec" }, text));
  const list = (arr, ordered) => card(el(ordered ? "ol" : "ul", {}, ...arr.map(s => el("li", {}, s))));
  const arr = x => Array.isArray(x) ? x : [];
  const merge = k => [...arr(d[k]), ...arr(base[k])];
  const falta = "Pegatina d'exemple: encara no està configurada per a cap persona.";
  const DIES = ["diumenge", "dilluns", "dimarts", "dimecres", "dijous", "divendres", "dissabte"];
  const MESOS = ["gener", "febrer", "març", "abril", "maig", "juny", "juliol", "agost", "setembre", "octubre", "novembre", "desembre"];
  const ymd = dt => dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0") + "-" + String(dt.getDate()).padStart(2, "0");
  const parseDate = s => {
    if (!s) return null;
    let m = String(s).trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    m = String(s).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
    return null;
  };
  const dayDiff = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
  const isoDow = dt => dt.getDay() === 0 ? 7 : dt.getDay();
  const nomDia = dt => DIES[dt.getDay()] + " " + dt.getDate() + " de " + MESOS[dt.getMonth()];
  // Números de més de 9 xifres porten el prefix del país: tel:, sms: i facetime: necessiten el "+".
  const intl = t => (t.startsWith("+") || t.length <= 9) ? t : "+" + t;
  const telHref = t => "tel:" + intl(telOk(t));
  const callBtns = (contactes, cls = "") => contactes.filter(c => telOk(c.tel)).map(c =>
    btn(telHref(c.tel), "📞 " + (c.nom || c.tel), cls));

  // Enllaços segons el mòbil i les apps que té la persona.
  const ruta = (dest, peu = true) => {
    const q = encodeURIComponent(dest);
    if (so === "iphone" && te("gmaps")) return `comgooglemaps://?daddr=${q}&directionsmode=${peu ? "walking" : "driving"}`;
    if (so === "iphone") return `https://maps.apple.com/?daddr=${q}&dirflg=${peu ? "w" : "d"}`;
    // Android: l'enllaç https obri l'app de Google Maps si està instal·lada.
    return `https://www.google.com/maps/dir/?api=1&travelmode=${peu ? "walking" : "driving"}&dir_action=navigate&destination=${q}`;
  };
  const missatge = (tel, text, canal) => {
    const t = telOk(tel);
    if (canal === "sms" || !te("whatsapp")) return "sms:" + intl(t) + (so === "iphone" ? "&" : "?") + "body=" + encodeURIComponent(text || "");
    return "https://wa.me/" + t.replace("+", "") + "?text=" + encodeURIComponent(text || "");
  };
  const obrirMusica = u => {
    const m = te("spotify") && u.match(/^https:\/\/open\.spotify\.com\/(playlist|album|artist|track|show|search)\/([^?#]+)/);
    return m ? `spotify:${m[1]}:${decodeURIComponent(m[2])}` : u;
  };

  // ---------- capçalera ----------
  add(el("div", { class: "hero" }, el("div", { class: "emo" }, base.emoji, el("span", { class: "num" }, "#" + (cfg.pegatines.indexOf(base) + 1))),
    el("h1", {}, base.ca), el("p", { class: "es" }, base.es)));

  // Botons: la primera icona (emoji) va en una pastilla a l'esquerra.
  const ICONA = /^(\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic})*)\s+(.+)$/u;
  const deco = b => {
    if (b.querySelector(".ic")) return;
    const m = b.textContent.match(ICONA);
    if (!m) return;
    b.textContent = "";
    b.append(el("span", { class: "ic", "aria-hidden": "true" }, m[1]), el("span", { class: "tx" }, m[2]));
  };
  new MutationObserver(() => main.querySelectorAll(".btn").forEach(deco)).observe(main, { childList: true, subtree: true, characterData: true });
  if (errorDades) demo(errorDades);

  // ---------- per tipus ----------
  const R = {};

  R.tel = () => add(btn("tel:" + base.tel, "📞 " + base.boto));

  R.contactes = () => {
    const c = merge("contactes");
    if (c.length) add(...callBtns(c));
    if (urlOk(base.url)) add(btn(base.url, base.boto_url || "Obrir", c.length ? "sec" : ""));
    if (!c.length && !base.url) demo(falta);
  };

  R.wa = () => {
    const c = merge("contactes").filter(x => telOk(x.tel));
    const text = d.text || base.text || "";
    if (!c.length) return demo(falta);
    if (text) add(el("p", { class: "nota" }, "Missatge: «" + text + "»"));
    const sms = d.canal === "sms" || !te("whatsapp");
    c.forEach(x => add(btn(missatge(x.tel, text, d.canal), (sms ? "✉️ " : "💬 ") + (x.nom || x.tel))));
    if (c.length > 1) add(el("p", { class: "nota" }, "Toca cada nom per a enviar-li el missatge."));
  };

  R.video = () => {
    const c = merge("contactes");
    if (!c.length) demo(falta);
    let wa = false;
    c.forEach(x => {
      const u = urlOk(x.url), t = telOk(x.tel), nom = "🎥 " + (x.nom || x.tel || "Videotrucada");
      if (u) add(btn(u, nom));
      else if (t && x.via === "facetime" && so === "iphone") add(btn("facetime:" + intl(t), nom));
      else if (t) { wa = true; add(btn("https://wa.me/" + t.replace("+", ""), nom)); }
    });
    if (wa) add(list(base.passos, true));
  };

  R.cita = () => {
    const url = urlOk(d.url) || base.url;
    if (d.sip || d.naixement) {
      const c = card();
      if (d.sip) c.append(el("div", { class: "lbl" }, "Número SIP"), el("div", { class: "big" }, d.sip));
      if (d.naixement) c.append(el("div", { class: "lbl" }, "Data de naixement"), el("div", { class: "big" }, d.naixement));
      add(c);
    }
    add(el("a", { class: "btn", href: url, on: { click: () => { if (d.sip) navigator.clipboard?.writeText(d.sip).catch(() => {}); } } }, "🩺 Demanar cita"));
    if (d.sip) add(el("p", { class: "nota" }, "En tocar el botó es copia el número SIP: mantín el dit al quadre i tria «Enganxar»."));
    if (telOk(d.centre_tel)) add(btn(telHref(d.centre_tel), "📞 Trucar al centre de salut", "sec"));
    if (!tieDades) demo("Exemple general. Amb les dades de la persona ací apareixerà el seu número SIP.");
  };

  R.farmacies = () => {
    const fs = arr(d.farmacies);
    if (!fs.length) { add(btn(base.url, "Farmàcia de guàrdia")); return demo(falta); }
    const now = new Date();
    const mins = now.getHours() * 60 + now.getMinutes();
    const horari = f => { const w = now.getDay(); return (w === 0 ? f.horari_dg : w === 6 ? f.horari_ds : f.horari_lv) || ""; };
    const obertaAra = f => {
      const h = horari(f).trim().toLowerCase();
      if (h === "24h") return true;
      return h.split(",").some(r => {
        const m = r.trim().match(/^(\d{1,2})[:.](\d{2})\s*-\s*(\d{1,2})[:.](\d{2})$/);
        return m && mins >= +m[1] * 60 + +m[2] && mins < +m[3] * 60 + +m[4];
      });
    };
    // La guàrdia del dia D va de D a les 9:00 fins a D+1 a les 9:00.
    const diaGuardia = new Date(now); if (now.getHours() < 9) diaGuardia.setDate(diaGuardia.getDate() - 1);
    const deGuardia = f => String(f.guardies || "").split(/[\s,;]+/).map(parseDate).some(x => x && dayDiff(x, diaGuardia) === 0);
    const obertes = fs.filter(obertaAra), guardia = fs.find(deGuardia);
    const fitxa = (f, estat, cls) => {
      if (cls !== "gu" && deGuardia(f)) estat += " · 🌙 De guàrdia hui";
      const c = card(el("div", { class: "estat " + cls }, estat), el("div", { class: "big" }, f.nom || "Farmàcia"));
      if (f.adreca) c.append(el("div", {}, f.adreca));
      c.append(el("div", { class: "lbl" }, "Hui: " + (horari(f) || "tancada")));
      if (telOk(f.tel)) c.append(btn(telHref(f.tel), "📞 Trucar"));
      if (f.adreca) c.append(btn(ruta(f.adreca), "🗺️ Com arribar", "sec"));
      return c;
    };
    if (obertes.length) { h2("Obertes ara"); obertes.forEach(f => add(fitxa(f, "✅ Oberta", "ok"))); }
    else add(el("div", { class: "demo" }, "Ara totes les farmàcies estan tancades."));
    if (guardia && !obertes.includes(guardia)) { h2("De guàrdia"); add(fitxa(guardia, "🌙 De guàrdia", "gu")); }
    const resta = fs.filter(f => !obertes.includes(f) && f !== guardia);
    if (resta.length) { h2("Tancades"); resta.forEach(f => add(fitxa(f, "Tancada", "off"))); }
  };

  R.maps = () => {
    if (!d.adreca) return demo(falta);
    const nav = ruta(d.adreca);
    add(btn(nav, "🗺️ Portar-me a casa"), card(d.adreca));
    if (telOk(d.tel)) add(btn(telHref(d.tel), "📞 Cridar a casa", "sec"));
    let ja = false; try { ja = sessionStorage.getItem("peg_nav") === "1"; sessionStorage.setItem("peg_nav", "1"); } catch {}
    if (!ja) { add(el("p", { class: "nota" }, "Obrint el mapa…")); setTimeout(() => { location.href = nav; }, 1200); }
  };

  R.info = () => {
    const items = arr(d.items);
    add(list(items.length ? items : base.exemple, false));
    if (!items.length) demo("Exemple. Cada persona tindrà ací les seues dades.");
    add(...callBtns(merge("contactes"), "sec"));
  };

  R.pastilles = () => {
    const ps = arr(d.pastilles);
    if (!ps.length) return demo(falta);
    const MOM = [["deju", "🌅 En dejú"], ["mati", "☀️ Esmorzar"], ["migdia", "🍽️ Dinar"], ["vesprada", "🌇 Berenar"], ["nit", "🌙 Sopar"]];
    const toca = (p, dt) => {
      const ini = parseDate(p.inici), fi = parseDate(p.fi);
      if (ini && dayDiff(ini, dt) < 0) return false;
      if (fi && dayDiff(dt, fi) < 0) return false;
      switch (p.freq) {
        case "dies": return arr(p.dies).map(Number).includes(isoDow(dt));
        case "cada": return ini ? dayDiff(ini, dt) % Math.max(1, +p.cada || 1) === 0 : true;
        case "mensual": {
          const last = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
          return dt.getDate() === Math.min(+p.dia_mes || 1, last);
        }
        default: return true;
      }
    };
    const zona = el("div");
    const pinta = offset => {
      const dt = new Date(); dt.setDate(dt.getDate() + offset);
      zona.textContent = "";
      zona.append(el("h2", { class: "sec" }, (offset ? "Demà, " : "Hui, ") + nomDia(dt)));
      let res = 0;
      MOM.forEach(([k, label]) => {
        const del = ps.filter(p => toca(p, dt) && (arr(p.moments).length ? arr(p.moments) : ["mati"]).includes(k));
        if (!del.length) return;
        res += del.length;
        const c = card(el("div", { class: "mom" }, label));
        del.forEach(p => {
          const key = "peg_p_" + ymd(dt) + "_" + k + "_" + p.nom;
          let fet = false; try { fet = localStorage.getItem(key) === "1"; } catch {}
          const chk = el("input", { type: "checkbox", class: "chk" });
          chk.checked = fet;
          chk.onchange = () => { try { localStorage.setItem(key, chk.checked ? "1" : "0"); } catch {} };
          c.append(el("label", { class: "pill" }, chk, el("span", {}, el("b", {}, p.nom), p.dosi ? " · " + p.dosi : "")));
        });
        zona.append(c);
      });
      if (!res) zona.append(card("Cap pastilla este dia. 🙂"));
    };
    const tabs = el("div", { class: "tabs" });
    const t0 = el("button", { class: "tab on" }, "Hui"), t1 = el("button", { class: "tab" }, "Demà");
    t0.onclick = () => { t0.classList.add("on"); t1.classList.remove("on"); pinta(0); };
    t1.onclick = () => { t1.classList.add("on"); t0.classList.remove("on"); pinta(1); };
    tabs.append(t0, t1);
    add(tabs, zona);
    pinta(0);
    add(el("p", { class: "nota" }, "Marca cada pastilla quan te la prengues."));
  };

  R.setmana = () => {
    const dies = d.dies || {}, punt = arr(d.puntuals);
    if (!Object.values(dies).some(v => arr(v).length) && !punt.length) return demo(falta);
    const pinta = (offset, gran) => {
      const dt = new Date(); dt.setDate(dt.getDate() + offset);
      const coses = [...punt.filter(p => { const x = parseDate(p.data); return x && dayDiff(x, dt) === 0; }).map(p => p.text),
        ...arr(dies[isoDow(dt)])];
      add(el("h2", { class: "sec" + (gran ? "" : " pet") }, (offset ? "Demà, " : "Hui, ") + nomDia(dt)));
      add(coses.length ? list(coses, false) : card("Res especial. Dia tranquil. 🙂"));
    };
    pinta(0, true);
    pinta(1, false);
    if (te("gcal")) add(btn(so === "iphone" ? "googlecalendar://" : "https://calendar.google.com/calendar/r", "📆 Obrir el meu calendari", "sec"));
    else if (te("applecal") && so === "iphone") add(btn("calshow://", "📆 Obrir el calendari", "sec"));
  };

  R["foto-guia"] = () => {
    const foto = imgOk(d.foto);
    if (foto) {
      const marques = arr(d.marques);
      const wrap = el("div", { class: "foto" }, el("img", { src: foto, alt: base.ca }));
      marques.forEach((m, i) => wrap.append(el("span", { class: "marca", style: `left:${+m.x}%;top:${+m.y}%` }, String(i + 1))));
      add(wrap);
      if (marques.length) add(card(el("ol", { class: "llegenda" }, ...marques.map(m => el("li", {}, m.text || "")))));
    }
    const passos = arr(d.passos).length ? arr(d.passos) : base.passos;
    add(list(passos, true));
    if (!foto) demo("Exemple general. Amb les dades de la persona ací eixirà la foto del seu aparell amb cada botó explicat.");
  };

  R.wifi = () => {
    if (d.xarxa) {
      const c = card(el("div", { class: "lbl" }, "Nom de la xarxa"), el("div", { class: "big" }, d.xarxa));
      if (d.clau) {
        const copia = el("button", { class: "btn" }, "📋 Copiar contrasenya");
        copia.onclick = async () => { try { await navigator.clipboard.writeText(d.clau); copia.textContent = "Copiada ✓"; } catch {} };
        c.append(el("div", { class: "lbl" }, "Contrasenya"), el("div", { class: "big" }, d.clau), copia);
      }
      add(c);
    } else demo(falta);
    if (so === "android") add(btn("intent:#Intent;action=android.settings.WIFI_SETTINGS;end", "⚙️ Obrir els ajustos de wifi", "sec"));
    add(list(base.passos, true));
    add(el("p", { class: "nota" }, "Una pàgina web no pot connectar el mòbil al wifi tota sola. En Android, si la xarxa es grava directament a l'etiqueta, connecta amb un toc."));
  };

  R.ubicacio = () => {
    const c = merge("contactes").filter(x => telOk(x.tel));
    if (!c.length) return demo(falta);
    const zona = el("div");
    const b = el("button", { class: "btn" }, "📍 Buscar on estic");
    b.onclick = () => {
      b.textContent = "Buscant…";
      if (!navigator.geolocation) { b.textContent = "Aquest mòbil no dona la ubicació"; return; }
      navigator.geolocation.getCurrentPosition(pos => {
        const { latitude: la, longitude: lo } = pos.coords;
        const mapa = `https://maps.google.com/?q=${la.toFixed(5)},${lo.toFixed(5)}`;
        const text = (d.text || "Estic ací:") + " " + mapa;
        b.remove();
        zona.append(card("He trobat on estàs. Toca a qui li ho vols enviar."));
        c.forEach(x => zona.append(btn(missatge(x.tel, text, d.canal), "📤 Enviar a " + (x.nom || x.tel))));
        zona.append(btn(mapa, "🗺️ Veure-ho al mapa", "sec"));
      }, () => { b.textContent = "📍 Torna-ho a provar"; zona.prepend(el("div", { class: "demo" }, "Cal donar permís d'ubicació quan el mòbil ho pregunte.")); },
      { enableHighAccuracy: true, timeout: 15000 });
    };
    add(b, zona);
    add(...callBtns(c, "sec"));
  };

  R.bluetooth = () => {
    const ap = arr(d.aparells);
    if (ap.length) add(card(el("div", { class: "lbl" }, "Els teus aparells"), el("ul", {}, ...ap.map(a => el("li", {}, a.nom)))));
    if (so === "android") add(btn("intent:#Intent;action=android.settings.BLUETOOTH_SETTINGS;end", "⚙️ Obrir el Bluetooth"));
    add(list(base.passos, true));
    if (!ap.length) demo("Exemple general. Amb les dades de la persona ací eixiran els seus aparells.");
  };

  R.estafes = () => {
    const ICO = { sms: "📩 SMS", whatsapp: "💬 WhatsApp", telefon: "📞 Telèfon", persona: "🚪 A la porta", correu: "📧 Correu", internet: "🌐 Internet" };
    const es = merge("estafes");
    Object.keys(ICO).forEach(canal => {
      const del = es.filter(e => (e.canal || "sms") === canal);
      if (!del.length) return;
      h2(ICO[canal]);
      del.forEach(e => add(card(el("div", { class: "tit" }, e.titol || ""), el("div", {}, e.text || ""))));
    });
    add(card(el("b", {}, "Si dubtes: "), "penja, no toques res i parla amb algú de confiança."));
    add(...callBtns(merge("contactes")));
  };

  R.temps = async () => {
    const zona = card("Mirant el temps…");
    add(zona);
    let lat = +d.lat, lon = +d.lon, lloc = d.lloc;
    if (!(lat && lon)) {
      const pos = await new Promise(res => {
        if (!navigator.geolocation) return res(null);
        navigator.geolocation.getCurrentPosition(p => res(p.coords), () => res(null), { timeout: 6000, maximumAge: 36e5 });
      });
      if (pos) { lat = pos.latitude; lon = pos.longitude; lloc = "On estàs ara"; }
      else ({ lat, lon, nom: lloc } = cfg.lloc_defecte);
    }
    const WC = c => c === 0 ? ["☀️", "Sol"] : c <= 2 ? ["🌤️", "Sol i núvols"] : c === 3 ? ["☁️", "Ennuvolat"] : c <= 48 ? ["🌫️", "Boira"]
      : c <= 57 ? ["🌦️", "Plugim"] : c <= 67 ? ["🌧️", "Pluja"] : c <= 77 ? ["❄️", "Neu"] : c <= 82 ? ["🌦️", "Ruixats"] : ["⛈️", "Tempesta"];
    try {
      const u = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=4`;
      const w = await (await fetch(u)).json();
      const [ico, txt] = WC(w.current.weather_code);
      zona.textContent = "";
      zona.classList.add("temps");
      zona.append(el("div", { class: "lbl" }, lloc || ""), el("div", { class: "tico" }, ico),
        el("div", { class: "tgran" }, Math.round(w.current.temperature_2m) + "°"), el("div", { class: "big" }, txt),
        el("div", {}, "Màxima " + Math.round(w.daily.temperature_2m_max[0]) + "° · mínima " + Math.round(w.daily.temperature_2m_min[0]) + "°"),
        el("div", {}, "Probabilitat de pluja: " + (w.daily.precipitation_probability_max[0] ?? 0) + "%"));
      const dies = el("div", { class: "dies" });
      for (let i = 1; i < 4; i++) {
        const dt = parseDate(w.daily.time[i]);
        const [ic] = WC(w.daily.weather_code[i]);
        dies.append(el("div", { class: "dia" }, el("div", { class: "lbl" }, DIES[dt.getDay()]), el("div", { class: "dico" }, ic),
          el("div", {}, Math.round(w.daily.temperature_2m_max[i]) + "° / " + Math.round(w.daily.temperature_2m_min[i]) + "°")));
      }
      add(dies);
    } catch { zona.textContent = "Ara no es pot consultar el temps. Torna-ho a provar més tard."; }
  };

  R.radio = () => {
    const em = merge("emissores").filter(e => urlOk(e.url));
    const audio = el("audio", { preload: "none" });
    let actiu = null;
    const estat = el("p", { class: "nota" }, "Tria una emissora.");
    em.forEach(e => {
      const b = el("button", { class: "btn" }, "📻 " + e.nom);
      b.onclick = () => {
        if (actiu === b) { audio.pause(); b.textContent = "📻 " + e.nom; actiu = null; estat.textContent = "Parada."; return; }
        if (actiu) actiu.textContent = actiu.dataset.n;
        audio.src = e.url; audio.play().catch(() => { estat.textContent = "No s'ha pogut posar aquesta emissora."; });
        b.dataset.n = "📻 " + e.nom; b.textContent = "⏹ Parar " + e.nom; actiu = b;
        estat.textContent = "Sonant: " + e.nom + ". Puja el volum amb els botons del mòbil.";
      };
      add(b);
    });
    add(estat, audio);
  };

  R.enllacos = () => {
    const ls = merge("enllacos").filter(l => urlOk(l.url));
    if (!ls.length) return demo(falta);
    ls.forEach(l => add(btn(obrirMusica(urlOk(l.url)), "▶️ " + l.nom)));
  };

  const fotos = fs => fs.filter(f => imgOk(f.img)).forEach(f =>
    add(el("figure", { class: "fig" }, el("img", { src: f.img, alt: f.text || "" }), f.text ? el("figcaption", {}, f.text) : null)));

  R.fotos = () => {
    const fs = arr(d.fotos), ls = merge("enllacos").filter(l => urlOk(l.url));
    if (!fs.length && !ls.length) return demo(falta);
    ls.forEach(l => add(btn(urlOk(l.url), "🖼️ " + l.nom)));
    fotos(fs);
  };

  R.jocs = () => {
    const zona = el("div");
    add(el("button", { class: "btn", on: { click: () => { zona.textContent = ""; memory(zona); zona.scrollIntoView({ behavior: "smooth" }); } } }, "🧠 Parelles"));
    add(el("button", { class: "btn", on: { click: () => { zona.textContent = ""; sudoku(zona, 4); zona.scrollIntoView({ behavior: "smooth" }); } } }, "🔢 Sudoku fàcil (4×4)"));
    add(el("button", { class: "btn", on: { click: () => { zona.textContent = ""; sudoku(zona, 9); zona.scrollIntoView({ behavior: "smooth" }); } } }, "🔢 Sudoku (9×9)"));
    add(zona);
    const ls = merge("enllacos").filter(l => urlOk(l.url));
    if (ls.length) { h2("Altres jocs a Internet"); ls.forEach(l => add(btn(urlOk(l.url), l.nom, "sec"))); }
  };

  R.personal = () => {
    if (!tieDades) return demo(falta);
    if (d.titol) add(el("h2", { class: "sec" }, d.titol));
    if (arr(d.items).length) add(list(d.items, false));
    fotos(arr(d.fotos));
    merge("enllacos").filter(l => urlOk(l.url)).forEach(l => add(btn(urlOk(l.url), l.nom, "sec")));
    add(...callBtns(merge("contactes"), "sec"));
  };

  await (R[base.tipus] || (() => {}))();
  if (base.nota) add(el("p", { class: "nota" }, base.nota));
  if (!personal) add(el("footer", {}, el("a", { href: "./" }, "Totes les pegatines")));

  // ---------- jocs propis ----------
  function memory(root) {
    const set = ["🍊", "🌻", "🐟", "🚲", "☀️", "🎺"];
    const cards = [...set, ...set].sort(() => Math.random() - 0.5);
    const g = el("div", { class: "joc" });
    const msg = el("p", { class: "nota" }, "Troba les parelles.");
    let first = null, lock = false, found = 0;
    cards.forEach(v => {
      const b = el("button", { "aria-label": "Carta" });
      b.onclick = () => {
        if (lock || b.classList.contains("open") || b.classList.contains("ok")) return;
        b.textContent = v; b.classList.add("open");
        if (!first) { first = b; return; }
        if (first.textContent === v) {
          first.classList.replace("open", "ok"); b.classList.replace("open", "ok"); first = null;
          if (++found === set.length) msg.textContent = "Molt bé! 🎉";
        } else {
          lock = true;
          setTimeout(() => { [first, b].forEach(x => { x.textContent = ""; x.classList.remove("open"); }); first = null; lock = false; }, 900);
        }
      };
      g.append(b);
    });
    root.append(el("h2", { class: "sec" }, "🧠 Parelles"), g, msg,
      el("button", { class: "btn sec", on: { click: () => { root.textContent = ""; memory(root); } } }, "Tornar a jugar"));
  }

  function sudoku(root, n) {
    const b = n === 9 ? 3 : 2;
    const shuf = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
    const rng = k => [...Array(k).keys()];
    const rows = shuf(rng(b)).flatMap(g => shuf(rng(b)).map(r => g * b + r));
    const cols = shuf(rng(b)).flatMap(g => shuf(rng(b)).map(c => g * b + c));
    const nums = shuf(rng(n).map(x => x + 1));
    const sol = rows.map(r => cols.map(c => nums[(b * (r % b) + Math.floor(r / b) + c) % n]));
    const buits = n === 9 ? 38 : 7;
    const amaga = new Set(shuf(rng(n * n)).slice(0, buits));
    const val = sol.map((row, r) => row.map((v, c) => amaga.has(r * n + c) ? 0 : v));
    let sel = null;
    const g = el("div", { class: "sdk n" + n });
    const cells = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const fixa = val[r][c] !== 0;
      const cell = el("button", { class: "cel" + (fixa ? " fixa" : "") + (c % b === b - 1 && c < n - 1 ? " bd" : "") + (r % b === b - 1 && r < n - 1 ? " bb" : "") }, fixa ? String(val[r][c]) : "");
      cell.onclick = () => { if (fixa) return; cells.forEach(x => x.classList.remove("sel")); cell.classList.add("sel"); sel = { r, c, cell }; };
      cells.push(cell); g.append(cell);
    }
    const msg = el("p", { class: "nota" }, "Toca una casella buida i després un número.");
    const pad = el("div", { class: "pad" });
    [...rng(n).map(x => x + 1), 0].forEach(v => {
      const k = el("button", {}, v ? String(v) : "⌫");
      k.onclick = () => {
        if (!sel) return;
        val[sel.r][sel.c] = v;
        sel.cell.textContent = v ? String(v) : "";
        sel.cell.classList.toggle("mal", v !== 0 && v !== sol[sel.r][sel.c]);
        if (val.every((row, r) => row.every((x, c) => x === sol[r][c]))) msg.textContent = "Molt bé! Sudoku resolt 🎉";
      };
      pad.append(k);
    });
    root.append(el("h2", { class: "sec" }, "🔢 Sudoku " + n + "×" + n), g, pad, msg,
      el("button", { class: "btn sec", on: { click: () => { root.textContent = ""; sudoku(root, n); } } }, "Un altre"));
  }
})();
