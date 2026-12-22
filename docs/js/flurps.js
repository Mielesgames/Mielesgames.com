// Flurps, a language that does not exist. It is stuck on the language menu with tape by three friends on the homepage, see
// js/stunts.js. js/eggs.js loads this file on every page once somebody has found it.
//
// The choice of the language itself stays 'nl' or 'en' (js/site.js), so the games do not notice anything. This file only
// changes the texts that are marked with lang="nl" or lang="en", and puts them back.
window.Flurps = (function () {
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

  function word(text) {
    const small = text.toLowerCase();
    if (KEEP.test(small)) return text;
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
    if (text.length > 1 && text === text.toUpperCase()) return other.toUpperCase();
    return text[0] === text[0].toUpperCase() ? other[0].toUpperCase() + other.slice(1) : other;
  }
  const translate = (text) => text.replace(/\p{L}[\p{L}\d]*(?:['’]\p{L}+)*/gu, word);

  // ---------- the page ----------
  const changed = new Map(); // text node: what it was, and what it is now
  const SKIP = 'script, style, code, pre, .eggs-toasts, input, textarea, .language-choice, .language-button, .machine h2, .walker b';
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
      const now = translate(was);
      changed.set(root, { was, now });
      root.nodeValue = now;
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

  const isOn = () => read(ON, false) === true;
  let button = null;

  function show() {
    const on = isOn();
    document.documentElement.classList.toggle('flurps', on);
    observer.disconnect();
    if (on) {
      change(document.body);
      observer.observe(document.body, { childList: true, subtree: true, characterData: true });
      for (const other of document.querySelectorAll('[data-language]')) other.setAttribute('aria-pressed', 'false');
    } else {
      for (const [node, { was, now }] of changed) if (node.nodeValue === now) node.nodeValue = was;
      changed.clear();
      window.showLanguage?.();
    }
    button?.setAttribute('aria-pressed', on);
  }

  function set(on) {
    write(ON, on);
    show();
  }

  // The sticker in the menu
  function addButton() {
    const list = document.querySelector('.language-choice');
    if (!list || button) return button;
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = '/css/flurps.css';
    document.head.append(style);
    button = document.createElement('button');
    button.type = 'button';
    button.className = 'flurps-sticker';
    button.textContent = 'Flurps';
    button.setAttribute('popovertarget', 'language');
    button.setAttribute('popovertargetaction', 'hide');
    button.addEventListener('click', () => {
      set(true);
      if (unlock('flurps')) return;
      toast('🗯️', 'Flurps', both(['Blub! Kies Nederlands of English om er weer uit te komen.', 'Blub! Choose Nederlands or English to get out of it.']));
    });
    list.append(button);
    return button;
  }

  // Another language chosen: then the tape lets go
  document.addEventListener('click', (event) => {
    if (event.target.closest('[data-language]') && isOn()) set(false);
  });
  window.addEventListener('storage', (event) => { if (event.key === ON) show(); });

  if (read(FOUND, false)) {
    addButton();
    if (isOn()) show();
  }

  return {
    translate,
    // The friends have put it on the menu
    find() {
      write(FOUND, true);
      return addButton();
    },
  };
})();
