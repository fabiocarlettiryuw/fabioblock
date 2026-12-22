# Fabio C. aka ryuw adBlock

                            ____________________________
       pubblicità  ----> X |                            |
                           |       F A B I O   C.       |
       tracker     ----> X |           a k a            |
                           |          r y u w           |
       riquadri    ----> X |                            |
                           |        = adBlock =         |
       banner      ----> X  \                          /
                             \      .----------.      /
                              \     | STOP ADS |     /
                               '.   '----------'   .'
       la tua pagina <------     '-.            .-'
                                    '-.      .-'
                                       '-..-'

Estensione per Firefox che blocca pubblicità e tracciamento con liste a scelta.
Leggera, trasparente e open source. Progetto di Fabio Carletti.

Navigare oggi significa spesso chiudere banner, aspettare riquadri che coprono il testo e cercare
l'articolo in mezzo agli annunci. Il fastidio è la parte che si vede. Quella che non si vede è il
tracciamento: molti banner caricano codice di altre aziende, che può riconoscere chi legge e seguirlo
da un sito all'altro, fino a ricostruirne interessi e abitudini.

Questa estensione nasce per due motivi:

- **Privacy:** le richieste riconosciute dalle liste vengono fermate prima di partire. Se il codice
  di chi traccia non viene caricato, non può raccogliere nulla.
- **Pulizia:** meno annunci e riquadri significa pagine più leggibili, meno dati scaricati e meno
  occasioni di finire su una pubblicità ingannevole.

Nessuna lista riconosce tutto, e le finestre popup separate restano affidate al blocco integrato di
Firefox. Per questo ogni richiesta fermata si può controllare nel registro, e chi vuole sostenere un
sito può escluderlo con un clic.

> **Stato: in sviluppo (0.2.2).** Funziona, ma va ancora provata su molti siti.
> Per ora si installa solo come componente temporaneo, perché non è firmata da Mozilla.

## Cosa fa

- Blocca le richieste verso server pubblicitari e di tracciamento e nasconde i riquadri rimasti vuoti
- Usa 13 liste già pronte, da attivare o spegnere, e accetta altre liste tramite indirizzo https
- Toglie dai link i parametri di tracciamento, come `utm_source` e `fbclid`
- Mostra ogni richiesta bloccata, con la regola e la lista che l'hanno fermata
- Non filtra i dispositivi della rete locale (router, NAS, stampanti)
- Si disattiva su un singolo sito con un clic
- Su YouTube applica le regole di uBlock Origin supportate dal motore: qualche annuncio può ancora comparire

## Provarla

Servono Firefox 142 o successivo e Node.js 20 o successivo.

    git clone https://github.com/fabiocarlettiryuw/fabioblock.git
    cd fabioblock
    npm install
    npm run check

In Firefox aprire `about:debugging#/runtime/this-firefox`, premere **Carica componente
aggiuntivo temporaneo** e scegliere `dist/manifest.json`. Resta attiva fino alla chiusura di Firefox.
Conviene disattivare gli altri ad blocker durante la prova.

## Build instructions

For reviewers and for anyone who wants to reproduce the package. Built on Ubuntu 26.04 (x86_64) with
Node.js 22.22.1 and npm 9.2.0. All tools are open source and run locally; exact versions of the
dependencies are pinned in `package-lock.json`.

    npm ci
    npm run build

The result is in `dist/` and matches the content of the submitted package. `background.js` and
`contenuto.js` are bundled with esbuild and not minified; every other file is copied from `src/`.

## Privacy

L'estensione non raccoglie e non invia dati. Si collega solo ai siti delle liste attive, per
aggiornarle. Il registro delle richieste bloccate resta in memoria e si azzera quando si cambia pagina.
Per filtrare le pagine deve poterle leggere: il codice è pubblico proprio perché chiunque possa controllarlo.

## Fonti e licenze

Questo progetto esiste grazie al lavoro di altri:

- Motore di blocco: [Ghostery Adblocker](https://github.com/ghostery/adblocker), MPL 2.0
- [EasyList, EasyPrivacy, EasyList Italy, EasyList Cookie, Fanboy's Social](https://easylist.to/): [licenza](https://easylist.to/pages/licence.html)
- [uBlock filters](https://github.com/uBlockOrigin/uAssets): [licenza](https://github.com/uBlockOrigin/uAssets/blob/master/LICENSE)
- [AdGuard URL Tracking](https://github.com/AdguardTeam/AdguardFilters): [licenza](https://github.com/AdguardTeam/AdguardFilters/blob/master/LICENSE)
- [Peter Lowe's list](https://pgl.yoyo.org/adservers/)

Le liste non sono incluse nel codice: vengono scaricate dai siti di chi le cura.
Il progetto non è affiliato a Ghostery, uBlock Origin, AdGuard, EasyList o Mozilla.

Il codice di questo repository è distribuito con licenza [GPL 3.0 o successiva](LICENSE).

## In English

Banners and overlays are the visible part of the problem. The hidden part is tracking: third-party
code that can recognise readers and follow them from site to site. This project aims for more privacy
and cleaner pages, and lets you check every blocked request.

A lightweight, open source Firefox extension that blocks ads and trackers with selectable filter
lists. It also strips tracking parameters from links, shows which rule blocked each request and
leaves your local network alone. It collects no data. Built on the Ghostery adblocker engine.
Work in progress: it can only be loaded as a temporary add-on for now. Interface in Italian.
