import { WebExtensionBlocker, fromWebRequestDetails, parseFilters } from "@ghostery/adblocker-webextension";
import { LISTE } from "./liste.js";

const GIORNO = 24 * 60 * 60 * 1000;
const MAX_BYTE = 20 * 1024 * 1024;
const MAX_VOCI = 300;
const FORMATO = 2;   // da aumentare quando cambiano le impostazioni del motore
const PROPRIA = browser.runtime.getURL("");
const db = browser.storage.local;

let imp = null;      // { attive: {id: bool}, personali: [{id, nome, url}], esclusi: [host], lan: bool }
let info = {};       // per lista: { scaricata, regole, errore }
let motore = null;
let avviato = false;
const schede = new Map();   // per scheda: { bloccate, voci }, solo in memoria

const host = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const tutte = () => [...LISTE, ...imp.personali];
const attive = () => tutte().filter(l => imp.attive[l.id]);

// Indirizzi privati (RFC 1918, link-local, loopback, IPv6 ULA) e nomi riservati alle reti locali.
const IP_LOCALE = /^(127|10)(\.\d+){3}$|^(192\.168|169\.254|172\.(1[6-9]|2\d|3[01]))(\.\d+){2}$|^\[(::1|f[cd][0-9a-f]{2}:.*|fe[89ab][0-9a-f]:.*)\]$/;
const NOME_LOCALE = /(^|\.)localhost$|\.(local|lan|home\.arpa|internal)$/;
const locale = h => IP_LOCALE.test(h) || NOME_LOCALE.test(h);
const escluso = h => imp.esclusi.some(e => h === e || h.endsWith("." + e));
const saltato = h => (imp.lan && locale(h)) || escluso(h);

// Le operazioni sulle liste vanno una alla volta.
let coda = Promise.resolve();
const inCoda = f => (coda = coda.catch(() => {}).then(f));

async function scarica(lista) {
  try {
    const r = await fetch(lista.url, { cache: "no-cache", credentials: "omit" });
    if (!r.ok) throw new Error("risposta HTTP " + r.status);
    const testo = await r.text();
    if (testo.length > MAX_BYTE) throw new Error("file troppo grande");
    if (/^\s*</.test(testo)) throw new Error("non è una lista di filtri");
    const regole = testo.split("\n").filter(x => x.trim() && !/^\s*(!|\[)/.test(x)).length;
    if (!regole) throw new Error("lista vuota");
    await db.set({ ["lista:" + lista.id]: testo });
    info[lista.id] = { scaricata: Date.now(), regole };
  } catch (e) {
    // In caso di errore resta in uso la copia precedente.
    info[lista.id] = { ...info[lista.id], errore: e.message };
  }
  await db.set({ info });
}

// Il motore non accetta "denyallow" senza "domain": lo riscrivo come regola più eccezioni.
const adatta = testo => testo.replace(/^\$denyallow=([^,\s]+),removeparam=([^,\s]+)$/gm, (_, siti, p) =>
  ["$removeparam=" + p, ...siti.split("|").map(s => `@@||${s}^$removeparam=${p}`)].join("\n"));

async function costruisci() {
  const chiavi = attive().map(l => "lista:" + l.id);
  const testi = chiavi.length ? Object.values(await db.get(chiavi)) : [];
  // enableHtmlFiltering serve alle regole $replace, usate per YouTube.
  motore = WebExtensionBlocker.parse(adatta(testi.join("\n")), { enableHtmlFiltering: true });
  await db.set({ motore: motore.serialize(), formato: FORMATO });
}

async function aggiorna(forza) {
  const vecchie = attive().filter(l => forza || Date.now() - (info[l.id]?.scaricata || 0) > GIORNO);
  if (!vecchie.length) return;
  await Promise.all(vecchie.map(scarica));
  await costruisci();
}

async function avvia() {
  const s = await db.get(["imp", "info", "motore", "formato"]);
  imp = { attive: {}, personali: [], esclusi: [], lan: true, ...s.imp };
  for (const l of LISTE) imp.attive[l.id] ??= l.attiva;
  info = s.info || {};
  try {
    if (s.motore && s.formato === FORMATO) motore = WebExtensionBlocker.deserialize(s.motore);
  } catch { /* formato di una versione precedente: si ricostruisce */ }
  if (!motore) await costruisci();
  avviato = true;
  inCoda(() => aggiorna(false));
}
const pronto = avvia();

// --- Richieste di rete ---
function sitoDi(d) {
  if (d.type === "main_frame") return host(d.url);
  const sopra = d.frameAncestors;
  return host(sopra?.length ? sopra[sopra.length - 1].url : d.documentUrl || d.originUrl);
}

function annota(d, filtro) {
  if (d.tabId < 0) return;
  const s = schede.get(d.tabId) || { bloccate: 0, voci: [] };
  schede.set(d.tabId, s);
  s.bloccate++;
  s.voci.push({ ora: Date.now(), tipo: d.type, url: d.url.slice(0, 500), regola: filtro.getId() });
  if (s.voci.length > MAX_VOCI) s.voci.shift();
  browser.browserAction.setBadgeText({ tabId: d.tabId, text: s.bloccate > 999 ? "999+" : String(s.bloccate) });
}

function valuta(d) {
  if (saltato(sitoDi(d))) return {};
  const { match, redirect, rewrite, filter } = motore.match(fromWebRequestDetails(d));
  const pagina = d.type === "main_frame" || d.type === "sub_frame";
  // I parametri di tracciamento si tolgono solo dagli indirizzi delle pagine.
  if (rewrite && pagina && d.method === "GET" && rewrite.url !== d.url) return { redirectUrl: rewrite.url };
  // La pagina che l'utente ha chiesto di aprire non viene mai bloccata.
  if (!match || d.type === "main_frame") return {};
  annota(d, filter);
  return redirect ? { redirectUrl: redirect.dataUrl } : { cancel: true };
}

browser.webRequest.onBeforeRequest.addListener(d => {
  if (d.type === "main_frame") schede.delete(d.tabId);
  if (d.originUrl?.startsWith(PROPRIA)) return {};
  return avviato ? valuta(d) : pronto.then(() => valuta(d));
}, { urls: ["http://*/*", "https://*/*", "ws://*/*", "wss://*/*"] }, ["blocking"]);

browser.webRequest.onHeadersReceived.addListener(d => {
  if (!avviato || d.originUrl?.startsWith(PROPRIA) || saltato(sitoDi(d))) return {};
  return motore.onHeadersReceived(browser, d);
}, { urls: ["http://*/*", "https://*/*"], types: ["main_frame", "sub_frame", "xmlhttprequest", "script"] }, ["blocking", "responseHeaders"]);

browser.tabs.onRemoved.addListener(id => schede.delete(id));
browser.browserAction.setBadgeBackgroundColor({ color: "#12305e" });
browser.browserAction.setBadgeTextColor({ color: "#ffffff" });

// --- Aggiornamento periodico ---
browser.alarms.create("liste", { periodInMinutes: 360 });
browser.alarms.onAlarm.addListener(() => pronto.then(() => inCoda(() => aggiorna(false))));

// --- Comandi da popup, opzioni e registro ---
const salva = () => db.set({ imp });
const comandi = {
  async scheda({ tabId, url }) {
    const h = host(url);
    return {
      host: /^https?:/.test(url) ? h : "", escluso: escluso(h), locale: imp.lan && locale(h),
      bloccate: schede.get(tabId)?.bloccate || 0
    };
  },
  // Le regole vengono ricercate nelle liste solo quando si apre il registro.
  async registro({ tabId }) {
    const s = schede.get(tabId) || { bloccate: 0, voci: [] };
    const cercate = new Set(s.voci.map(v => v.regola)), trovate = new Map();
    for (const l of attive()) {
      if (trovate.size === cercate.size) break;
      const testo = (await db.get("lista:" + l.id))["lista:" + l.id] || "";
      for (const f of parseFilters(testo, { loadCosmeticFilters: false, debug: true }).networkFilters) {
        const id = f.getId();
        if (cercate.has(id) && !trovate.has(id)) trovate.set(id, { testo: f.rawLine || f.toString(), lista: l.nome });
      }
    }
    return { bloccate: s.bloccate, voci: s.voci.map(v => ({ ...v, ...trovate.get(v.regola) })).reverse() };
  },
  async cambiaSito({ host: h }) {
    imp.esclusi = escluso(h) ? imp.esclusi.filter(e => !(h === e || h.endsWith("." + e))) : [...imp.esclusi, h];
    await salva();
  },
  async cambiaLan({ valore }) {
    imp.lan = !!valore;
    await salva();
  },
  async liste() {
    return {
      liste: tutte().map(l => ({ ...l, ...info[l.id], attiva: !!imp.attive[l.id], personale: imp.personali.includes(l) })),
      esclusi: imp.esclusi, lan: imp.lan
    };
  },
  attiva: ({ id, valore }) => inCoda(async () => {
    imp.attive[id] = valore;
    await salva();
    const lista = tutte().find(l => l.id === id);
    if (valore && !info[id]?.scaricata) await scarica(lista);
    await costruisci();
  }),
  aggiungi: ({ url }) => inCoda(async () => {
    let u;
    try { u = new URL(url); } catch { throw new Error("Indirizzo non valido."); }
    if (u.protocol !== "https:") throw new Error("Usa un indirizzo https, così la lista non può essere alterata in rete.");
    if (tutte().some(l => l.url === u.href)) throw new Error("Questa lista è già presente.");
    const lista = { id: "p" + Date.now(), nome: u.hostname + u.pathname, url: u.href };
    await scarica(lista);
    const errore = info[lista.id].errore;
    if (errore) { delete info[lista.id]; await db.set({ info }); throw new Error("Lista non aggiunta: " + errore + "."); }
    imp.personali.push(lista);
    imp.attive[lista.id] = true;
    await salva();
    await costruisci();
  }),
  rimuovi: ({ id }) => inCoda(async () => {
    imp.personali = imp.personali.filter(l => l.id !== id);
    delete imp.attive[id];
    delete info[id];
    await db.remove("lista:" + id);
    await db.set({ imp, info });
    await costruisci();
  }),
  aggiornaTutte: () => inCoda(() => aggiorna(true))
};

browser.runtime.onMessage.addListener((msg, mittente) => {
  if (msg.action === "getCosmeticsFilters") {
    return pronto.then(() => saltato(host(mittente.tab?.url)) ? { active: false } : motore.onRuntimeMessage(browser, msg, mittente));
  }
  // I comandi sono accettati solo dalle pagine dell'estensione.
  if (!mittente.url?.startsWith(PROPRIA) || !Object.hasOwn(comandi, msg.comando)) return;
  return pronto.then(() => comandi[msg.comando](msg));
});
