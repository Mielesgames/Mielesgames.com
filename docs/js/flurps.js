// Flurps, a language that does not exist. It is stuck on the language menu with tape by three friends on the homepage, see
// js/stunts.js. js/eggs.js loads this file on every page once somebody has found it. Every time they come back they tape
// another language on it: see LANGUAGES. To add one: a line there, and what they say about it in NEWS in js/stunts.js.
//
// The choice of the language itself stays 'nl' or 'en' (js/site.js), so the games do not notice anything. This file only
// changes the texts that are marked with lang="nl" or lang="en", and puts them back.
//
// Only one of these on a page: two of them would translate each other's words forever, and then the browser is stuck.
window.Flurps ||= (function () {
  const { read, write, unlock, toast, both } = window.Eggs;
  const ON = 'flurps';
  const FOUND = 'flurps-gevonden';

  // Words that everybody should learn first. The rest is made of the letters of the word, always in the same way
  const WORDS = {
    ja: 'jop', yes: 'jop', nee: 'njurp', no: 'njurp', games: 'gurmels', game: 'gurmel', spel: 'gurmel', home: 'hömp', tools: 'knutsels',
    over: 'blaat', about: 'blaat', prestaties: 'glimdingen', achievements: 'glimdingen', kip: 'tok', chicken: 'tok', koekje: 'njomnjom', biscuit: 'njomnjom',
    koekjes: 'njomnjoms', biscuits: 'njomnjoms', taal: 'flurps', language: 'flurps', sluiten: 'plop', close: 'plop', hoi: 'blub', hi: 'blub', hey: 'blub',
    ik: 'mup', i: 'mup', jij: 'dup', je: 'du', you: 'dup', de: 'fla', het: 'flo', the: 'fla', een: 'n', a: 'n', en: 'eb', and: 'eb', is: 'bip', niet: 'njup', not: 'njup',
    avatar: 'poppel', avatars: 'poppels', bug: 'oepsie', bugs: 'oepsies', muur: 'bonk', wall: 'bonk', deur: 'krrk', door: 'krrk', super: 'soeperdepoep',
  };
  // Names and memes are the same in every language
  const KEEP = /^(mielesgames|bart|bartjebro|mcgibble|max|melvin|minemax176|pejoe|tomsom|tomsom999|gerit|harm|sans|luffy|uwu|owo|ur|amogus|plop|flurps|youtube|twitch|twitter|roblox|minecraft)$/i;
  const SYLLABLES = ['flur', 'blop', 'snor', 'wub', 'gla', 'pling', 'moe', 'zwab', 'kru', 'fnop', 'bli', 'do', 'schnop', 'ka', 'wob', 'joe', 'plof', 'mi', 'gnor', 'ple'];
  const ENDS = ['s', 'el', 'sch', 'p', '', 'ig', 'oe', 'ens'];

  function flurps(small) {
    let other = Object.hasOwn(WORDS, small) ? WORDS[small] : '';
    if (!other) {
      let number = 7;
      for (const letter of small) number = (number * 31 + letter.codePointAt(0)) % 100003;
      for (let i = 0; i < Math.max(1, Math.round(small.length / 4)); i++) {
        other += SYLLABLES[number % SYLLABLES.length];
        number = (number * 17 + 13) % 100003;
      }
      if (small.length > 3) other += ENDS[number % ENDS.length];
    }
    return other;
  }
  // short: in the header, instead of EN or NL. word: from a word without capitals to another one
  const LANGUAGES = {
    flurps: { name: 'Flurps', short: 'FL', word: flurps },
    flurps2: { name: 'Flurps 2', short: 'F2', word: (small) => { const one = flurps(small); return one + one.slice(-3); } }, // now with more flurps
    ur: { name: 'Ur', short: 'UR', word: (small) => `u${'r'.repeat(Math.min(7, Math.ceil(small.length / 2)))}` },
    uwu: { name: 'UwU', short: 'UW', word: (small) => small.replace(/[rl]/g, 'w').replace(/n(?=[aeou])/g, 'ny'), end: ' UwU' }, // end: after a long text
    tok: { name: 'Tok', short: 'TK', word: (small) => (small.length < 5 ? 'tok' : small.length < 9 ? 'toktok' : 'tok-tok-tòk') },
  };
  const now = () => { // which one is on, or null. true is from the time when there was only one
    const value = read(ON, false);
    return value === true ? 'flurps' : Object.hasOwn(LANGUAGES, value) ? value : null;
  };
  const found = () => {
    const value = read(FOUND, false);
    return value === true ? ['flurps'] : Array.isArray(value) ? value.filter((id) => Object.hasOwn(LANGUAGES, id)) : [];
  };

  function word(text, id) {
    const small = text.toLowerCase();
    if (KEEP.test(small)) return text;
    const other = LANGUAGES[id].word(small);
    if (text.length > 1 && text === text.toUpperCase()) return other.toUpperCase();
    return text[0] === text[0].toUpperCase() ? other[0].toUpperCase() + other.slice(1) : other;
  }
  const translate = (text, id = now() || 'flurps') => {
    const other = text.replace(/\p{L}[\p{L}\d]*(?:['’]\p{L}+)*/gu, (one) => word(one, id));
    return LANGUAGES[id].end && text.trim().length > 34 ? other.trimEnd() + LANGUAGES[id].end : other;
  };

  // ---------- the page ----------
  const changed = new Map(); // text node: what it was, and what it is now
  const SKIP = 'script, noscript, style, code, pre, .eggs-toasts, input, textarea, .language-choice, .language-button, .machine h2, .walker b';
  const isText = (node) => {
    const parent = node.parentElement;
    if (!node.nodeValue.trim() || !parent || parent.closest(SKIP)) return false;
    return parent.closest('[lang]') !== document.documentElement || parent.matches('.menu > a, .door h2');
  };

  function change(root) {
    if (root.nodeType === Node.TEXT_NODE) {
      const known = changed.get(root);
      if (known?.now === root.nodeValue || !isText(root)) return;
      const was = root.nodeValue;
      changed.set(root, { was, now: translate(was) });
      root.nodeValue = changed.get(root).now;
      return;
    }
    if (root.nodeType !== Node.ELEMENT_NODE) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(change);
  }

  // Balloons and other texts that come later
  const observer = new MutationObserver((records) => {
    for (const { type, target, addedNodes } of records) {
      if (type === 'characterData') change(target);
      else addedNodes.forEach(change);
    }
    if (changed.size > 600) for (const node of changed.keys()) if (!node.isConnected) changed.delete(node);
  });

  let list = null; // the stickers in the menu

  function show() {
    const id = now();
    document.documentElement.classList.toggle('flurps', Boolean(id));
    observer.disconnect();
    for (const [node, one] of changed) if (node.nodeValue === one.now) node.nodeValue = one.was;
    changed.clear();
    if (id) {
      document.querySelector('.language-button')?.setAttribute('data-short', LANGUAGES[id].short);
      change(document.body);
      observer.observe(document.body, { childList: true, subtree: true, characterData: true });
      for (const other of document.querySelectorAll('[data-language]')) other.setAttribute('aria-pressed', 'false');
    } else window.showLanguage?.();
    for (const button of list?.children || []) button.setAttribute('aria-pressed', button.dataset.flurps === id);
  }

  function set(id) {
    write(ON, id);
    show();
  }

  // The stickers in the menu
  function addButton(id) {
    const menu = document.querySelector('.language-choice');
    if (!menu) return;
    if (!list) {
      const style = document.createElement('link');
      style.rel = 'stylesheet';
      style.href = '/css/flurps.css';
      document.head.append(style);
      list = document.createElement('div');
      list.className = 'flurps-stickers';
      menu.append(list);
    }
    if (list.querySelector(`[data-flurps="${id}"]`)) return;
    const { name } = LANGUAGES[id];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'flurps-sticker';
    button.dataset.flurps = id;
    button.textContent = name;
    button.setAttribute('popovertarget', 'language');
    button.setAttribute('popovertargetaction', 'hide');
    button.setAttribute('aria-pressed', now() === id);
    button.addEventListener('click', () => {
      set(id);
      if (unlock('flurps')) return;
      const [hi] = translate('hoi', id);
      toast('🗯️', name, both([`${hi.toUpperCase()}${translate('hoi', id).slice(1)}! Kies Nederlands of English om er weer uit te komen.`, `${hi.toUpperCase()}${translate('hoi', id).slice(1)}! Choose Nederlands or English to get out of it.`]));
    });
    list.append(button);
  }

  // Another language chosen: then the tape lets go
  document.addEventListener('click', (event) => {
    if (event.target.closest('[data-language]') && now()) set(false);
  });
  window.addEventListener('storage', (event) => { if (event.key === ON) show(); });

  found().forEach(addButton);
  if (now()) show();

  return {
    translate,
    // The one that is not on the menu yet, or null
    next: () => Object.keys(LANGUAGES).find((id) => !found().includes(id)) || null,
    // The friends have put it on the menu
    find(id) {
      if (!found().includes(id)) write(FOUND, [...found(), id]);
      addButton(id);
    },
    // And off again, to tape it on once more
    peel(id) {
      list?.querySelector(`[data-flurps="${id}"]`)?.remove();
    },
  };
})();
