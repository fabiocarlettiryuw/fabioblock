// Liste proposte. "attiva" vale alla prima installazione o quando la lista viene aggiunta al progetto.
const UBLOCK = "https://ublockorigin.github.io/uAssets/filters/";
export const LISTE = [
  { id: "easylist", nome: "EasyList", nota: "Pubblicità, siti internazionali", attiva: true,
    url: "https://easylist.to/easylist/easylist.txt" },
  { id: "italia", nome: "EasyList Italy", nota: "Pubblicità, siti italiani", attiva: true,
    url: "https://easylist-downloads.adblockplus.org/easylistitaly.txt" },
  { id: "ublock", nome: "uBlock filters", nota: "Pubblicità, YouTube compreso", attiva: true, url: UBLOCK + "filters.txt" },
  { id: "rapide", nome: "uBlock filters: Quick fixes", nota: "Correzioni urgenti, utili per YouTube", attiva: true, url: UBLOCK + "quick-fixes.txt" },
  { id: "unbreak", nome: "uBlock filters: Unbreak", nota: "Ripara i siti rovinati dalle altre liste", attiva: true, url: UBLOCK + "unbreak.txt" },
  { id: "easyprivacy", nome: "EasyPrivacy", nota: "Privacy: tracciamento", attiva: true,
    url: "https://easylist.to/easylist/easyprivacy.txt" },
  { id: "privacy", nome: "uBlock filters: Privacy", nota: "Privacy: completa EasyPrivacy", attiva: true, url: UBLOCK + "privacy.txt" },
  { id: "parametri", nome: "AdGuard URL Tracking", nota: "Privacy: toglie dai link i codici come utm_source e fbclid", attiva: true,
    url: "https://filters.adtidy.org/extension/ublock/filters/17.txt" },
  { id: "badware", nome: "uBlock filters: Badware risks", nota: "Sicurezza: siti pericolosi o ingannevoli", attiva: true, url: UBLOCK + "badware.txt" },
  { id: "intrusi", nome: "Block Outsider Intrusion into LAN", nota: "Sicurezza: impedisce ai siti esterni di contattare la tua rete. Può bloccare i programmi di firma digitale", attiva: false,
    url: UBLOCK + "lan-block.txt" },
  { id: "social", nome: "Fanboy's Social", nota: "Privacy: pulsanti e riquadri dei social", attiva: false,
    url: "https://easylist.to/easylist/fanboy-social.txt" },
  { id: "lowe", nome: "Peter Lowe's list", nota: "Pubblicità e tracciamento, lista breve", attiva: false,
    url: "https://pgl.yoyo.org/adservers/serverlist.php?hostformat=adblockplus&showintro=1&mimetype=plaintext" },
  { id: "cookie", nome: "EasyList Cookie", nota: "Nasconde gli avvisi sui cookie", attiva: false,
    url: "https://secure.fanboy.co.nz/fanboy-cookiemonster.txt" }
];
