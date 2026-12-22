// Liste proposte. "attiva" vale solo alla prima installazione.
export const LISTE = [
  { id: "easylist", nome: "EasyList", nota: "Pubblicità, siti internazionali", attiva: true,
    url: "https://easylist.to/easylist/easylist.txt" },
  { id: "italia", nome: "EasyList Italy", nota: "Pubblicità, siti italiani", attiva: true,
    url: "https://easylist-downloads.adblockplus.org/easylistitaly.txt" },
  { id: "easyprivacy", nome: "EasyPrivacy", nota: "Tracciamento", attiva: true,
    url: "https://easylist.to/easylist/easyprivacy.txt" },
  { id: "ublock", nome: "uBlock filters", nota: "Regole aggiuntive di uBlock Origin", attiva: false,
    url: "https://ublockorigin.github.io/uAssets/filters/filters.txt" },
  { id: "unbreak", nome: "uBlock filters: Unbreak", nota: "Ripara i siti rovinati dalle altre liste", attiva: true,
    url: "https://ublockorigin.github.io/uAssets/filters/unbreak.txt" },
  { id: "cookie", nome: "EasyList Cookie", nota: "Avvisi sui cookie", attiva: false,
    url: "https://secure.fanboy.co.nz/fanboy-cookiemonster.txt" }
];
