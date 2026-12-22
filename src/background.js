import { WebExtensionBlocker } from "@ghostery/adblocker-webextension";
import { LISTE } from "./liste.js";

const GIORNO = 24 * 60 * 60 * 1000;
const MAX_BYTE = 20 * 1024 * 1024;
const PROPRIA = browser.runtime.getURL("");
const db = browser.storage.local;

let imp = null;      // { attive: {id: bool}, personali: [{id, nome, url}], esclusi: [host] }
let info = {};       // per lista: { scaricata, regole, errore }
let motore = null;
let avviato = false;
const contatori = new Map();

const host = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const escluso = h => imp.esclusi.some(e => h === e || h.endsWith("." + e));
const tutte = () => [...LISTE, ...imp.personali];
const attive = () => tutte().filter(l => imp.attive[l.id]);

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

async function costruisci() {
  const chiavi = attive().map(l => "lista:" + l.id);
  const testi = chiavi.length ? Object.values(await db.get(chiavi)) : [];
  motore = WebExtensionBlocker.parse(testi.join("\n"), { enableHtmlFiltering: false });
  await db.set({ motore: motore.serialize() });
}

async function aggiorna(forza) {
  const vecchie = attive().filter(l => forza || Date.now() - (info[l.id]?.scaricata || 0) > GIORNO);
  if (!vecchie.length) return;
  await Promise.all(vecchie.map(scarica));
  await costruisci();
}

async function avvia() {
  const s = await db.get(["imp", "info", "motore"]);
  imp = s.imp || { attive: Object.fromEntries(LISTE.map(l => [l.id, l.attiva])), personali: [], esclusi: [] };
  info = s.info || {};
  try {
    if (s.motore) motore = WebExtensionBlocker.deserialize(s.motore);
  } catch { /* formato di una versione precedente: si ricostruisce */ }
  if (!motore) await costruisci();
  avviato = true;
  inCoda(() => aggiorna(false));
}
const pronto = avvia();

// --- Richieste di rete ---
function sitoDi(d) {
  const sopra = d.frameAncestors;
  return host(sopra?.length ? sopra[sopra.length - 1].url : d.documentUrl || d.originUrl);
}

function valuta(d) {
  if (escluso(sitoDi(d))) return {};
  const esito = motore.onBeforeRequest(browser, d);
  if ((esito.cancel || esito.redirectUrl) && d.tabId >= 0) {
    const n = (contatori.get(d.tabId) || 0) + 1;
    contatori.set(d.tabId, n);
    browser.browserAction.setBadgeText({ tabId: d.tabId, text: n > 999 ? "999+" : String(n) });
  }
  return esito;
}

const FILTRO = { urls: ["http://*/*", "https://*/*", "ws://*/*", "wss://*/*"] };
browser.webRequest.onBeforeRequest.addListener(d => {
  if (d.type === "main_frame") { contatori.delete(d.tabId); return {}; }
  if (d.originUrl?.startsWith(PROPRIA)) return {};
  return avviato ? valuta(d) : pronto.then(() => valuta(d));
}, FILTRO, ["blocking"]);

browser.webRequest.onHeadersReceived.addListener(d => {
  if (!avviato || escluso(d.type === "main_frame" ? host(d.url) : sitoDi(d))) return {};
  return motore.onHeadersReceived(browser, d);
}, { urls: ["http://*/*", "https://*/*"], types: ["main_frame", "sub_frame"] }, ["blocking", "responseHeaders"]);

browser.tabs.onRemoved.addListener(id => contatori.delete(id));
browser.browserAction.setBadgeBackgroundColor({ color: "#0f5c4d" });

// --- Aggiornamento periodico ---
browser.alarms.create("liste", { periodInMinutes: 360 });
browser.alarms.onAlarm.addListener(() => pronto.then(() => inCoda(() => aggiorna(false))));

// --- Comandi da popup e opzioni ---
const salva = () => db.set({ imp });
const comandi = {
  async scheda({ tabId, url }) {
    const h = host(url);
    return { host: /^https?:/.test(url) ? h : "", escluso: escluso(h), bloccate: contatori.get(tabId) || 0 };
  },
  async cambiaSito({ host: h }) {
    imp.esclusi = escluso(h) ? imp.esclusi.filter(e => !(h === e || h.endsWith("." + e))) : [...imp.esclusi, h];
    await salva();
  },
  async liste() {
    return {
      liste: tutte().map(l => ({ ...l, ...info[l.id], attiva: !!imp.attive[l.id], personale: imp.personali.includes(l) })),
      esclusi: imp.esclusi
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
    return pronto.then(() => escluso(host(mittente.tab?.url)) ? { active: false } : motore.onRuntimeMessage(browser, msg, mittente));
  }
  // I comandi sono accettati solo dalle pagine dell'estensione.
  if (!mittente.url?.startsWith(PROPRIA) || !Object.hasOwn(comandi, msg.comando)) return;
  return pronto.then(() => comandi[msg.comando](msg));
});
