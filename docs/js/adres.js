// Every page with a Dutch name has an English address too: /winkel is /shop when the site is in English. The page itself is the
// file with the Dutch name. The one with the English name (docs/shop.html) only sends you there, with everything behind the ? and
// the #, and has the English text for a preview in Discord. Then this file puts the address of your language in the bar.
// In the <head> of every page in PAGES, before js/site.js. A new page: a line here, and a copy of docs/shop.html.
//
//   Adres.path()    the real path, whatever the address bar says: '/winkel'
//   Adres.show(language)
window.Adres = (() => {
  const PAGES = {
    winkel: 'shop',
    vrienden: 'friends',
    prestaties: 'achievements',
    gereedschap: 'tools',
    schat: 'treasure',
    spel: 'gamebox',
    kippenschuur: 'chickenbarn',
    komeetlus: 'cometloop',
    bungelbrigade: 'danglebrigade',
    gerepareerd: 'fixedit',
    tantekijktniet: 'auntiesnotlooking',
    wormpjesjournaal: 'wormnews',
    puntkomma: 'semicolon',
    lagmijnliefste: 'lagmylove',
    wiensbenen: 'whoselegs',
    voordringen: 'jumpingthequeue',
    tantetouw: 'auntieonastring',
    destekker: 'youaretheplug',
    lichtkomtlater: 'lightcomeslater',
    nogeenwormpje: 'onemoreworm',
    liftliedje: 'holdthattune',
    vouwdezee: 'foldupthesea',
    vijfuur: 'isitfiveyet',
    wrokduif: 'grudgepigeon',
  };
  function path() {
    const name = location.pathname.slice(1).replace(/\.html$/, '');
    const dutch = Object.keys(PAGES).find((page) => PAGES[page] === name);
    return dutch ? `/${dutch}` : location.pathname;
  }
  function show(language) {
    const page = path().slice(1).replace(/\.html$/, '');
    if (!Object.hasOwn(PAGES, page)) return;
    const wanted = `/${language === 'en' ? PAGES[page] : page}`;
    if (location.pathname === wanted) return;
    try {
      history.replaceState(history.state, '', wanted + location.search + location.hash);
    } catch {
      // Opened as a file: the address stays
    }
  }
  // A game without js/site.js
  let language = null;
  try { language = localStorage.getItem('language'); } catch { /* no storage */ }
  show(language || (navigator.language.startsWith('nl') ? 'nl' : 'en'));
  return { path, show };
})();
