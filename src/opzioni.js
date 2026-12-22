const $ = id => document.getElementById(id);
const chiedi = (comando, dati) => browser.runtime.sendMessage({ comando, ...dati });
const crea = (tag, testo, classe) => Object.assign(document.createElement(tag), { textContent: testo || "", className: classe || "" });

function descrivi(l) {
  if (!l.scaricata) return l.nota || "Non ancora scaricata";
  const quando = new Date(l.scaricata).toLocaleString("it-IT", { dateStyle: "short", timeStyle: "short" });
  return [l.nota, l.regole.toLocaleString("it-IT") + " regole", "aggiornata il " + quando].filter(Boolean).join(" · ");
}

async function mostra() {
  const { liste, esclusi, lan } = await chiedi("liste");
  $("liste").replaceChildren(...liste.map(l => {
    const riga = crea("li"), etichetta = crea("label"), testo = crea("span");
    const casella = Object.assign(crea("input"), { type: "checkbox", checked: l.attiva });
    casella.onchange = () => esegui("attiva", { id: l.id, valore: casella.checked });
    testo.append(crea("b", l.nome), crea("small", descrivi(l)));
    if (l.errore) testo.append(crea("small", "Ultimo aggiornamento non riuscito: " + l.errore, "errore"));
    etichetta.append(casella, testo);
    riga.append(etichetta);
    if (l.personale) {
      const via = crea("button", "Rimuovi");
      via.onclick = () => esegui("rimuovi", { id: l.id });
      riga.append(via);
    }
    return riga;
  }));
  $("lan").checked = lan;
  $("nessuno").hidden = esclusi.length > 0;
  $("esclusi").replaceChildren(...esclusi.map(h => {
    const riga = crea("li"), nome = crea("label", h), via = crea("button", "Riattiva il blocco");
    via.onclick = () => esegui("cambiaSito", { host: h });
    riga.append(nome, via);
    return riga;
  }));
}

async function esegui(comando, dati) {
  const comandi = document.querySelectorAll("button, input");
  comandi.forEach(c => (c.disabled = true));
  $("esito").className = "";
  $("esito").textContent = "Un momento...";
  let ok = false;
  try {
    await chiedi(comando, dati);
    $("esito").textContent = "Fatto.";
    ok = true;
  } catch (e) {
    $("esito").className = "errore";
    $("esito").textContent = e.message;
  }
  comandi.forEach(c => (c.disabled = false));
  await mostra();
  return ok;
}

$("lan").onchange = () => esegui("cambiaLan", { valore: $("lan").checked });
$("aggiorna").onclick = () => esegui("aggiornaTutte");
$("nuova").onsubmit = async e => {
  e.preventDefault();
  if (await esegui("aggiungi", { url: $("url").value.trim() })) $("url").value = "";
};
mostra();
