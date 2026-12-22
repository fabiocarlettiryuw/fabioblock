# Fabio C. aka ryuw adBlock

Estensione per Firefox che blocca pubblicità e tracciamento con liste a scelta.
Progetto di Fabio Carletti.

## Comandi

    npm install       # la prima volta
    npm run check     # compila in dist/ e controlla
    npm run zip       # crea il pacchetto in web-ext-artifacts/

Per provarla: `about:debugging#/runtime/this-firefox`, poi caricare `dist/manifest.json`.

## Fonti e licenze

- Motore di blocco: [Ghostery Adblocker](https://github.com/ghostery/adblocker), MPL 2.0
- [EasyList, EasyPrivacy, EasyList Italy, EasyList Cookie](https://easylist.to/): [licenza](https://easylist.to/pages/licence.html)
- [uBlock filters](https://github.com/uBlockOrigin/uAssets): [licenza](https://github.com/uBlockOrigin/uAssets/blob/master/LICENSE)
- [AdGuard URL Tracking](https://github.com/AdguardTeam/AdguardFilters): [licenza](https://github.com/AdguardTeam/AdguardFilters/blob/master/LICENSE)
- [Peter Lowe's list](https://pgl.yoyo.org/adservers/)

Le liste non sono incluse nel codice: vengono scaricate dai siti di chi le cura.
L'estensione non raccoglie e non invia dati.
