const $ = id => document.getElementById(id);

(async () => {
  const tabId = Number(new URLSearchParams(location.search).get("scheda"));
  const { bloccate, voci } = await browser.runtime.sendMessage({ comando: "registro", tabId });
  $("stato").textContent = !voci.length ? "Nessuna richiesta bloccata in questa scheda."
    : bloccate > voci.length ? `Ultime ${voci.length} su ${bloccate}. Il registro resta solo in memoria e si azzera quando cambi pagina.`
    : "Il registro resta solo in memoria e si azzera quando cambi pagina.";
  $("tabella").hidden = !voci.length;
  $("voci").replaceChildren(...voci.map(v => {
    const riga = document.createElement("tr");
    const celle = [new Date(v.ora).toLocaleTimeString("it-IT"), v.tipo, v.url, v.testo || "non trovata", v.lista || ""];
    riga.append(...celle.map((testo, i) => {
      const c = document.createElement("td");
      c.textContent = testo;
      if (i === 2 || i === 3) c.className = "lungo";
      return c;
    }));
    return riga;
  }));
})();
