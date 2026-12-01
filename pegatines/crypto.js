// Xifratge de les dades de cada persona.
// El repositori només guarda fitxers xifrats. La clau no s'hi guarda mai:
// viatja en el fragment de l'URL (#k=...) gravat a l'etiqueta NFC.
//
// - Nom del fitxer: PBKDF2(clau, sal fixa) -> 12 bytes en hex. No revela la clau ni la persona.
// - Xifratge: AES-GCM 256 amb clau PBKDF2(clau, sal aleatòria del fitxer).
// Les dues derivacions són lentes a propòsit perquè provar claus a la força siga car.
const PEG = (() => {
  const enc = new TextEncoder(), dec = new TextDecoder();
  const ITER = 150000;
  const ID_SALT = enc.encode("pegatines-nfc-id-v1");
  // Per trossos: amb fotos, String.fromCharCode(...u8) supera la pila del navegador.
  const b64 = u8 => {
    let s = "";
    for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

  async function bits(key, salt, n, iter) {
    const base = await crypto.subtle.importKey("raw", enc.encode(key), "PBKDF2", false, ["deriveBits"]);
    const b = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: iter, hash: "SHA-256" }, base, n);
    return new Uint8Array(b);
  }
  async function aesKey(key, salt, iter) {
    return crypto.subtle.importKey("raw", await bits(key, salt, 256, iter), "AES-GCM", false, ["encrypt", "decrypt"]);
  }
  async function fileId(key) {
    const b = await bits(key, ID_SALT, 96, ITER);
    return [...b].map(x => x.toString(16).padStart(2, "0")).join("");
  }
  async function encrypt(key, obj) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const k = await aesKey(key, salt, ITER);
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, enc.encode(JSON.stringify(obj))));
    return { v: 1, kdf: "PBKDF2-SHA256", iter: ITER, salt: b64(salt), iv: b64(iv), data: b64(ct) };
  }
  async function decrypt(key, file) {
    const k = await aesKey(key, unb64(file.salt), file.iter || ITER);
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(file.iv) }, k, unb64(file.data));
    return JSON.parse(dec.decode(pt));
  }
  function newKey() {
    return b64(crypto.getRandomValues(new Uint8Array(16))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  return { fileId, encrypt, decrypt, newKey };
})();
