const $ = id => document.getElementById(id);
const chiedi = (comando, dati) => browser.runtime.sendMessage({ comando, ...dati });

(async () => {
  const [scheda] = await browser.tabs.query({ active: true, currentWindow: true });
  const s = await chiedi("scheda", { tabId: scheda.id, url: scheda.url || "" });
  $("numero").textContent = s.bloccate;
  $("numero").hidden = !s.host || s.escluso;
  $("stato").textContent = !s.host ? "Questa pagina non viene filtrata."
    : s.escluso ? "Blocco spento su " + s.host
    : "richieste bloccate su " + s.host;
  $("sito").hidden = !s.host;
  $("sito").textContent = s.escluso ? "Riattiva su questo sito" : "Disattiva su questo sito";
  $("sito").onclick = async () => {
    await chiedi("cambiaSito", { host: s.host });
    await browser.tabs.reload(scheda.id);
    window.close();
  };
  $("opzioni").onclick = async () => { await browser.runtime.openOptionsPage(); window.close(); };
})();
