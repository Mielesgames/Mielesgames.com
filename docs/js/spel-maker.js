// The editor of /spel: put blocks in a world, connect them with wires, and try the game right away.
//
//   Spelmaker.open(game, id)   id: the one in SpelBewaar. Without it this is a copy, and it is only kept after the first change
//
// A game is never changed in place: every change makes a new one, so undo is only a list of old games. change() is the one way
// to do it. What you see is drawn by spel-beeld.js with isPlan, and the lines and handles on top of it by paint() here.
// The texts of the blocks and settings are in spel-blokken.js.
window.Spelmaker = (() => {
  const { BLOCKS, GROUPS, GAME, HELP, MAX } = Blokken;
  const { both, button, store, avatar } = Spellendoos;
  const { say, U } = SpelBeeld;
  const $ = (id) => document.getElementById(id);
  const root = $('maker');
  const isPhone = () => matchMedia('(max-width: 900px)').matches;

  // Blocks that become bigger when you drag. The others are put down once for every cell you pass
  const WIDE = new Set(['wall', 'ice', 'lava', 'water', 'ladder', 'mud', 'road', 'sign', 'lift', 'belt', 'door', 'wind', 'button', 'zone', 'note', 'spikes', 'finish', 'check', 'base', 'portal', 'lock', 'spring', 'hero', 'loose']);
  const isSide = () => ['jump', 'aim'].includes(game.control);
  const isStill = () => ['mouse', 'aim'].includes(game.control); // the player does not walk
  const isCell = (b) => Boolean(BLOCKS[b.type].cell);
  // The size after one click, when that is not one cell
  function sizeOf(type) {
    const { control } = game;
    if (type === 'lift') return [3, 1];
    if (type === 'base') return [2, 2];
    if (type === 'sign' && isSide()) return [2, 1];
    if (type === 'button' && isStill()) return [3, 2];
    if (type === 'finish') return isSide() ? [1, 2] : control === 'car' ? [1, 4] : [1, 1];
    if (['door', 'check', 'portal'].includes(type) && isSide()) return [1, 2];
    return [1, 1];
  }
  // Settings that mean nothing in this game
  const HIDDEN = {
    gravity: () => !isSide(),
    jumpSound: () => game.control !== 'jump',
    hurtSound: () => isStill(),
    song: (b) => b.how === 'quiet',
    tune: (b) => b.song > 0 || (b.how !== 'once' && b.how !== 'loop'),
    laps: () => game.control !== 'car',
    place: () => game.control !== 'car',
    angle: () => game.control !== 'car',
    use: () => isStill(),
    touch: (b) => isStill() || b.does === 'move',
    many: (b) => b.type === 'hero' && !['hurt', 'heal'].includes(b.does),
    back: (b) => b.type === 'hero' && !['hurt'].includes(b.does),
    seconds: (b) => b.type === 'hero' && !['stop', 'pace', 'safe'].includes(b.does),
    pace: (b) => b.type === 'hero' && !['pace'].includes(b.does),
    dx: (b) => b.type === 'hero' && !['push'].includes(b.does),
    dy: (b) => b.type === 'hero' && !['push'].includes(b.does),
    ammo: (b) => b.does !== 'shoot',
    range: (b) => b.type === 'hero' && b.does !== 'shoot',
    color: (b) => b.type === 'hero' && (b.does !== 'shoot' || !['laser', 'ball'].includes(b.ammo)),
    tap: (b) => b.type === 'button' && isStill(),
    route: (b) => b.act && b.act !== 'path',
    damage: (b) => (b.type === 'turret' && b.at === 'player') || (b.type === 'hero' && b.does !== 'shoot'),
    shot: () => game.control === 'mouse' && !game.blocks.some((b) => b.type === 'ball'),
    far: (b) => b.way === 'move',
    aim: (b) => b.way === 'move',
  };

  let game = null;
  let id = null;
  let g = null; // the game as spel-motor.js sees it, to draw
  let view = { zoom: 30, x: 0, y: 0 }; // zoom: pixels for a cell
  let tool = 'pick';
  let type = null; // what you are putting down, with the tool 'put'. A kit is 'kit:' and its name
  let picked = new Set();
  let wireFrom = null;
  let routeFor = null; // whose route you are drawing
  let drag = null;
  let over = null; // the cell under the mouse
  let past = [];
  let future = [];
  let lastKey = '';
  let lastTime = 0;
  let clip = null;
  let parts = null;
  const recent = {}; // what you chose for a kind of block, for the next one
  const byId = (one) => game.blocks.find((b) => b.id === one);
  const nextId = () => game.blocks.reduce((most, b) => Math.max(most, b.id), 0) + 1;

  // ---------- the page ----------
  const TOOLS = {
    pick: [['Kiezen', 'Select'], 'V'], hand: [['Schuiven', 'Move view'], 'H'], wire: [['Draadje', 'Wire'], 'W'], gum: [['Gum', 'Eraser'], 'E'], from: [['Speel vanaf hier', 'Play from here'], ''],
  };
  root.innerHTML = `
    <header class="maker-top">
      <button type="button" id="maker-back">‹ ${both('Terug', 'Back')}</button>
      <b id="maker-name"></b>
      <span id="maker-saved" role="status"></span>
      <button type="button" id="maker-undo" aria-label="Ongedaan maken / Undo" title="Ctrl+Z">↶</button>
      <button type="button" id="maker-redo" aria-label="Opnieuw doen / Redo" title="Ctrl+Y">↷</button>
      <button type="button" id="maker-tips"></button>
      <button type="button" id="maker-sound">♪ ${both('Muziek', 'Music')}</button>
      <button type="button" id="maker-help">${both('Uitleg', 'Help')}</button>
      <button type="button" id="maker-share">${both('Delen', 'Share')}</button>
      <button type="button" id="maker-try" class="maker-go">▶ ${both('Proberen', 'Try it')}</button>
    </header>
    <nav class="maker-blocks" id="maker-blocks"></nav>
    <div class="maker-field" id="maker-field">
      <canvas id="maker-screen" tabindex="0"></canvas>
      <div class="maker-tools" id="maker-tools" role="toolbar">${Object.entries(TOOLS).map(([name, [words, key]]) => `<button type="button" data-tool="${name}"${key ? ` title="${key}"` : ''}>${both(...words)}</button>`).join('')}</div>
      <div class="maker-zoom"><button type="button" data-zoom="0.8" aria-label="Kleiner / Smaller">−</button><button type="button" data-zoom="fit">${both('Alles', 'All')}</button><button type="button" data-zoom="1.25" aria-label="Groter / Bigger">+</button></div>
      <p class="maker-says" id="maker-says" role="status"></p>
      <button type="button" class="maker-set" id="maker-set">${both('Instellingen', 'Settings')}</button>
    </div>
    <aside class="maker-panel" id="maker-panel"></aside>
    <dialog class="maker-dialog" id="maker-dialog"></dialog>`;
  const canvas = $('maker-screen');
  const el = (tag, className, html) => { const one = document.createElement(tag); if (className) one.className = className; if (html !== undefined) one.innerHTML = html; return one; };

  let sayTimer = 0;
  function tell(nl, en) {
    $('maker-says').innerHTML = both(nl, en);
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => { $('maker-says').textContent = ''; }, 4500);
  }
  // A small window. Gives back what was chosen, or null
  function ask(title, body, options) {
    const dialog = $('maker-dialog');
    return new Promise((resolve) => {
      let answer = null;
      dialog.replaceChildren(el('h2', '', title), ...body, ...options.map(([value, html, className = '']) => button(html, className, () => { answer = value; dialog.close(); })));
      dialog.onclose = () => { canvas.focus({ preventScroll: true }); resolve(answer); };
      dialog.showModal();
    });
  }

  // ---------- music and sounds: spel-muziek.js ----------
  const SOUND_KEYS = Object.entries(GAME).filter(([, { kind }]) => kind === 'song').map(([key]) => key);
  let depth = 0; // where undo stops in that window
  const sounds = SpelMuziek({
    el,
    songs: () => game.songs,
    change: (songs, key) => change({ ...game, songs }, key),
    undo: () => { if (past.length <= depth) return false; undo(); return true; },
    uses: (one) => SOUND_KEYS.filter((key) => game[key] === one).length + game.blocks.filter((b) => b.sfx === one || b.song === one).length,
    isMusic: (one) => game.music === one,
    setMusic: (one) => change({ ...game, music: one }),
    remove(one) {
      const without = (b) => (b.sfx === one || b.song === one ? { ...b, ...(b.sfx === one ? { sfx: 0 } : {}), ...(b.song === one ? { song: 0 } : {}) } : b);
      change({ ...game, ...Object.fromEntries(SOUND_KEYS.filter((key) => game[key] === one).map((key) => [key, 0])), songs: game.songs.filter((song) => song.id !== one), blocks: game.blocks.map(without) });
    },
  });
  root.append(sounds.dialog);
  async function openSounds(which) {
    depth = past.length;
    const chosen = await sounds.open(which);
    $('maker-panel').dataset.for = '';
    showPanel();
    return chosen;
  }

  // ---------- changing the game ----------
  // key: changes with the same key right after each other are one step to undo, like typing
  function change(next, key = '') {
    const now = performance.now();
    if (!key || key !== lastKey || now - lastTime > 1500) { past.push(game); if (past.length > 200) past.shift(); }
    lastKey = key;
    lastTime = now;
    future = [];
    game = next;
    refresh();
    keepSoon();
  }
  function travel(from, to) {
    if (!from.length) return;
    to.push(game);
    game = from.pop();
    lastKey = '';
    $('maker-panel').dataset.for = ''; // also when you just ticked something there
    refresh();
    keepSoon();
  }
  const undo = () => travel(past, future);
  const redo = () => travel(future, past);
  function refresh() {
    g = Motor.preview(game);
    const ids = new Set(game.blocks.map((b) => b.id));
    picked = new Set([...picked].filter((one) => ids.has(one)));
    if (wireFrom !== null && !ids.has(wireFrom)) wireFrom = null;
    $('maker-name').textContent = nameOf(game);
    $('maker-undo').disabled = !past.length;
    $('maker-redo').disabled = !future.length;
    problems = check();
    $('maker-tips').innerHTML = problems.length ? `⚠ ${problems.length}` : '✓';
    $('maker-tips').setAttribute('aria-label', problems.length ? `${problems.length} ${say(['dingen om na te kijken', 'things to check'])}` : say(['Alles klopt', 'All good']));
    showPanel();
    soon();
  }
  const nameOf = (one) => say(one.name)?.trim() || say(['Naamloos', 'Nameless']);

  // ---------- keeping it ----------
  let keepTimer = 0;
  function keepSoon() {
    clearTimeout(keepTimer);
    $('maker-saved').textContent = '…';
    keepTimer = setTimeout(keep, 700);
  }
  async function keep() {
    if (!keepTimer) return;
    clearTimeout(keepTimer);
    keepTimer = 0;
    if (!id) {
      id = crypto.randomUUID();
      navigator.storage?.persist?.().catch(() => {});
    }
    history.replaceState(null, '', `#maken-${id}`);
    try {
      await SpelBewaar.put(id, game);
      if (!keepTimer) $('maker-saved').innerHTML = both('Bewaard', 'Saved');
    } catch {
      $('maker-saved').innerHTML = both('Bewaren lukt niet. Gebruik "Als bestand".', 'Cannot save. Use "As a file".');
    }
  }
  addEventListener('pagehide', keep);
  document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); });

  // ---------- is it a game already? ----------
  let problems = [];
  function check() {
    const list = [];
    const add = (nl, en, block = null) => list.push({ text: [nl, en], id: block?.id ?? null });
    const has = (kind) => game.blocks.some((b) => b.type === kind);
    const into = new Set(game.wires.map(([, to]) => to));
    const from = new Set(game.wires.map(([one]) => one));
    const routes = new Set(game.blocks.filter((b) => b.type === 'path').map((b) => b.route));
    const isEmpty = (text) => ![].concat(text).some((one) => one.trim());
    if (!has('start')) add('Er is nog geen start.', 'There is no start yet.');
    if (game.control === 'aim' && !has('ball')) add('Er valt nog niks te slepen: zet een sleepbal neer.', 'There is nothing to drag yet: place a drag ball.');
    const isPointing = game.control === 'mouse' && !has('ball');
    if (isPointing ? !has('win') : !has('win') && !has('finish')) {
      if (isPointing) add('Je kunt nog niet winnen: gebruik het blok Gewonnen.', 'You cannot win yet: use the block Won.');
      else add('Je kunt nog niet winnen: zet een finish neer.', 'You cannot win yet: place a finish.');
    }
    for (const b of game.blocks) {
      const name = BLOCKS[b.type].name;
      if ((b.act === 'path' || b.type === 'racer') && !routes.has(b.route)) add(`${name[0]}: route ${b.route} heeft nog geen punten. Klik op het blok en dan op Teken de route.`, `${name[1]}: route ${b.route} has no points yet. Click the block and then Draw the route.`, b);
      if (['note', 'sign', 'show'].includes(b.type) && isEmpty(b.text)) add(`${name[0]}: er staat nog geen tekst in.`, `${name[1]}: there is no text in it yet.`, b);
      if (['and', 'or', 'memory', 'counter', 'random', 'win', 'lose', 'pay', 'sound', 'hero'].includes(b.type) && !into.has(b.id) && !(b.touch && b.does !== 'move')) add(`${name[0]}: er komt nog geen draadje in, dus er gebeurt niks.`, `${name[1]}: no wire goes in yet, so nothing happens.`, b);
      if (['button', 'zone', 'timer', 'press'].includes(b.type) && !from.has(b.id)) add(`${name[0]}: er gaat nog geen draadje uit, dus hij doet niks.`, `${name[1]}: no wire comes out yet, so it does nothing.`, b);
      if (['door', 'button', 'note'].includes(b.type) && !((b.touch || b.use) && !isStill()) && !b.tap && !b.shot && !(b.type === 'button' && (isStill() || (b.touch && has('loose')))) && !(b.power && into.has(b.id))) add(`${name[0]}: zo gaat hij nooit ${b.type === 'button' ? 'aan' : 'open'}. Vink iets aan, of trek er een draadje naartoe.`, `${name[1]}: this way it never ${b.type === 'button' ? 'turns on' : 'opens'}. Tick something, or run a wire to it.`, b);
      if (b.type === 'lock' && !game.blocks.some((one) => one.type === 'key' && one.color === b.color)) add('Slot: er is geen sleutel met deze kleur.', 'Lock: there is no key of this colour.', b);
      if (b.type === 'portal' && !game.blocks.some((one) => one !== b && one.type === 'portal' && one.pair === b.pair)) add('Portaal: het tweede portaal van dit paar is er nog niet.', 'Portal: the second portal of this pair is not there yet.', b);
    }
    return list;
  }
  async function showProblems() {
    if (!problems.length) return void tell('Alles klopt. Of het leuk is, moet je zelf proberen.', 'All good. Whether it is fun, you have to try yourself.');
    const chosen = await ask(both('Nog even nakijken', 'Things to check'), [], [...problems.slice(0, 30).map((one, i) => [i, both(...one.text), 'maker-row']), [null, both('Sluiten', 'Close'), 'pixel-button']]);
    if (chosen !== null && problems[chosen]?.id != null) show(problems[chosen].id);
  }
  function show(one) {
    const b = byId(one);
    if (!b) return;
    setTool('pick');
    picked = new Set([one]);
    const [wide, high] = [canvas.clientWidth / view.zoom, canvas.clientHeight / view.zoom];
    if (b.x < view.x || b.y < view.y || b.x + b.w > view.x + wide || b.y + b.h > view.y + high) Object.assign(view, { x: b.x + b.w / 2 - wide / 2, y: b.y + b.h / 2 - high / 2 });
    showPanel();
    soon();
  }

  // ---------- the blocks to choose from ----------
  let iconsFor = null;
  function showBlocks() {
    if (iconsFor === game.control) return;
    iconsFor = game.control;
    const box = $('maker-blocks');
    const at = box.scrollTop;
    const tile = (name, words, help, draw) => {
      const one = button('', 'maker-block', () => setTool('put', name));
      const picture = el('canvas');
      picture.width = picture.height = 80;
      Spellendoos.ready.then(() => { try { draw(picture); } catch (problem) { console.error(name, problem); } });
      one.append(picture, el('span', '', both(...words)));
      one.dataset.type = name;
      one.title = say(help);
      return one;
    };
    const group = (title, tiles) => {
      const part = el('details');
      part.open = true;
      part.append(el('summary', '', both(...title)), el('div'));
      part.lastChild.append(...tiles);
      return part;
    };
    box.replaceChildren(
      ...Object.entries(GROUPS).map(([key, words]) => group(words, Object.entries(BLOCKS).filter(([, one]) => one.group === key).map(([name, one]) => tile(name, one.name, HELP[name], (picture) => SpelBeeld.icon(picture, name, game.control, parts, avatar))))),
      group(['Kant-en-klaar', 'Ready-made'], Object.entries(Lessen.kits).map(([name, kit]) => tile(`kit:${name}`, kit.name, kit.help, (picture) => {
        const size = Math.max(kit.w, kit.h) + 0.6;
        const one = Blokken.clean({ control: game.control, sky: 'cave', w: 20, h: 20, ...shifted(kit.make(), 6, 6) });
        SpelBeeld.draw(picture.getContext('2d'), Motor.preview(one), { width: 80, height: 80, time: 1, camera: { scale: 80 / size / U, x: 6 + kit.w / 2 - size / 2, y: 6 + kit.h / 2 - size / 2 }, isPlan: true, hasPlayer: false });
      }))),
    );
    box.scrollTop = at;
    markTool();
  }
  function setTool(next, what = null) {
    tool = next;
    type = what;
    wireFrom = routeFor = null;
    drag = null;
    $('maker-says').textContent = '';
    if (next === 'put') picked = new Set();
    showPanel();
    if (next === 'wire') tell('Sleep van een blok naar een ander blok. Alles met een rand kan stroom geven.', 'Drag from one block to another. Everything with an outline can give power.');
    if (next === 'from') tell('Klik op de plek waar je wilt beginnen.', 'Click the spot where you want to begin.');
    markTool();
    soon();
  }
  function markTool() {
    for (const one of root.querySelectorAll('[data-tool]')) one.setAttribute('aria-pressed', one.dataset.tool === tool);
    for (const one of root.querySelectorAll('[data-type]')) one.setAttribute('aria-pressed', tool === 'put' && one.dataset.type === type);
    canvas.style.cursor = { hand: 'grab', pick: 'default', from: 'cell' }[tool] || 'crosshair';
  }

  // ---------- the settings on the right ----------
  function showPanel() {
    const panel = $('maker-panel');
    if (panel.contains(document.activeElement) && document.activeElement.matches('input, textarea') && panel.dataset.for === panelKey()) return; // somebody is typing here
    panel.dataset.for = panelKey();
    const chosen = [...picked].map(byId);
    const close = button('✕', 'maker-close', () => root.classList.remove('has-panel'));
    close.setAttribute('aria-label', 'Sluiten / Close');
    if (tool === 'put') return panel.replaceChildren(close, ...aboutPut());
    if (!chosen.length) return panel.replaceChildren(close, ...aboutGame());
    panel.replaceChildren(close, ...(chosen.length === 1 ? aboutBlock(chosen[0]) : aboutMany(chosen)));
  }
  const panelKey = () => (tool === 'put' ? `put ${type} ${[...picked]}` : picked.size ? `blocks ${[...picked]}` : 'game');

  // One setting. set(value) is called with something that Blokken.clean() is happy with
  function field(setting, value, set, { late = false } = {}) {
    const label = el('label', 'maker-field-one', `<span>${both(...setting.name)}</span>`);
    const give = (raw) => set(Blokken.cleanValue(setting, raw));
    if (setting.kind === 'number') {
      const input = el('input');
      Object.assign(input, { type: 'number', min: setting.min, max: setting.max, step: 'any', value });
      input.addEventListener(late ? 'change' : 'input', () => { if (input.value !== '') give(Number(input.value)); });
      input.addEventListener('change', () => { input.value = input.value === '' ? value : Blokken.cleanValue(setting, Number(input.value)); });
      label.append(input);
    } else if (setting.isIcons) {
      const box = el('div', 'maker-field-one', `<span>${both(...setting.name)}</span>`);
      const all = el('div', 'maker-icons');
      for (const [key, words] of Object.entries(setting.options)) {
        const one = button(say(words), '', () => {
          give(key);
          for (const other of all.children) other.setAttribute('aria-pressed', other === one);
        });
        one.setAttribute('aria-pressed', key === value);
        all.append(one);
      }
      box.append(all);
      return box;
    } else if (setting.kind === 'choice') {
      const input = el('select');
      for (const [key, words] of Object.entries(setting.options)) input.add(new Option(say(words), key, false, key === value));
      input.addEventListener('change', () => give(input.value));
      label.append(input);
    } else if (setting.kind === 'yes') {
      const input = el('input');
      Object.assign(input, { type: 'checkbox', checked: value });
      input.addEventListener('change', () => give(input.checked));
      label.classList.add('is-yes');
      label.prepend(input);
    } else if (setting.kind === 'song') {
      const input = el('select');
      const isThere = game.songs.some((one) => one.id === value);
      input.add(new Option(say(setting.zero), 0, false, !isThere && value !== -1));
      if (setting.hasNone) input.add(new Option(say(['Geen geluid', 'No sound']), -1, false, value === -1));
      for (const one of game.songs) input.add(new Option(`${sounds.iconOf(one)} ${sounds.nameOf(one)}`, one.id, false, one.id === value));
      input.add(new Option(say(['+ Zelf maken…', '+ Make your own…']), 'new'));
      input.addEventListener('change', async () => {
        if (input.value !== 'new') { give(Number(input.value)); return showPanel(); }
        const before = new Set(game.songs.map((one) => one.id));
        const made = await openSounds('new');
        if (made && !before.has(made)) { give(made); showPanel(); }
      });
      const row = el('div', 'maker-song');
      row.append(input);
      if (isThere) { const open = button('✎', '', () => openSounds(value)); open.setAttribute('aria-label', say(['Veranderen', 'Change'])); row.append(open); }
      label.append(row);
    } else if (setting.kind === 'colour') {
      const input = el('input');
      Object.assign(input, { type: 'color', value });
      input.addEventListener('input', () => give(input.value));
      label.append(input);
    } else return textField(setting, value, give);
    return label;
  }
  // A text is one string, or one for each language: [Dutch, English]
  function textField(setting, value, give) {
    const box = el('div', 'maker-text');
    const isTwo = Array.isArray(value);
    const now = isTwo ? [...value] : [value];
    now.forEach((text, i) => {
      const label = el('label', 'maker-field-one', `<span>${both(...setting.name)}${isTwo ? ` (${['Nederlands', 'English'][i]})` : ''}</span>`);
      const input = el(setting.long ? 'textarea' : 'input');
      input.maxLength = setting.long ? MAX.long : MAX.text;
      if (setting.long) input.rows = 7;
      input.value = text;
      input.addEventListener('input', () => { now[i] = input.value; give(isTwo ? [...now] : now[0]); });
      label.append(input);
      box.append(label);
    });
    if (!isTwo) {
      const mine = document.documentElement.lang === 'en' ? 1 : 0;
      box.append(button(mine ? both('', '+ Also in Dutch') : both('+ Ook in het Engels', ''), 'maker-link', () => {
        const two = ['', ''];
        two[mine] = now[0];
        give(two);
        showPanel();
        const inputs = [...$('maker-panel').querySelectorAll('.maker-text')].flatMap((one) => [...one.querySelectorAll('input, textarea')]);
        inputs.find((one) => !one.value)?.focus();
      }));
    }
    return box;
  }

  function aboutGame() {
    const size = el('div', 'maker-size', `<b>${both('Ruimte erbij', 'More room')}</b>`);
    for (const [words, w, h, dx, dy] of [[['Links', 'Left'], 5, 0, 5, 0], [['Rechts', 'Right'], 5, 0, 0, 0], [['Boven', 'Top'], 0, 3, 0, 3], [['Onder', 'Bottom'], 0, 3, 0, 0]]) size.append(button(both(...words), '', () => resize(game.w + w, game.h + h, dx, dy)));
    return [
      el('h2', '', both('De hele game', 'The whole game')),
      ...Object.entries(GAME).filter(([key]) => !HIDDEN[key]?.(game)).map(([key, setting]) => (key === 'w' || key === 'h'
        ? field(setting, game[key], (value) => resize(key === 'w' ? value : game.w, key === 'h' ? value : game.h), { late: true })
        : field(setting, game[key], (value) => { change({ ...game, [key]: value }, `game ${key}`); if (key === 'control') { showBlocks(); showPanel(); } }))),
      size,
    ];
  }
  function resize(w, h, dx = 0, dy = 0) {
    w = Math.round(Math.max(GAME.w.min, Math.min(GAME.w.max, w)));
    h = Math.round(Math.max(GAME.h.min, Math.min(GAME.h.max, h, Math.floor(MAX.cells / w))));
    if (w === game.w && h === game.h) return void tell('Groter kan niet.', 'It cannot get bigger.');
    const blocks = game.blocks.map((b) => inside({ ...b, x: b.x + dx, y: b.y + dy }, w, h)).filter(Boolean);
    const gone = game.blocks.length - blocks.length;
    change(withBlocks(blocks, { w, h }));
    view.x += dx;
    view.y += dy;
    if (gone) tell(`${gone} blokken vielen erbuiten en zijn weg. Ctrl+Z brengt ze terug.`, `${gone} blocks were outside and are gone. Ctrl+Z brings them back.`);
  }
  // The part of a block that is in the world, or null
  function inside(b, w = game.w, h = game.h) {
    const x = Math.max(0, b.x);
    const y = Math.max(0, b.y);
    const right = Math.min(w, b.x + b.w);
    const bottom = Math.min(h, b.y + b.h);
    return right > x && bottom > y ? { ...b, x, y, w: right - x, h: bottom - y } : null;
  }
  // Other blocks: wires to a block that is gone go too
  function withBlocks(blocks, more = {}) {
    const ids = new Set(blocks.map((b) => b.id));
    return { ...game, ...more, blocks, wires: game.wires.filter(([from, to]) => ids.has(from) && ids.has(to)) };
  }

  function fields(blocks) {
    const [first] = blocks;
    const ids = new Set(blocks.map((b) => b.id));
    return Object.entries(BLOCKS[first.type].set).filter(([key]) => !HIDDEN[key]?.(first)).map(([key, setting]) => field(setting, first[key], (value) => {
      const more = key === 'look' && first.type === 'portal' ? { use: value === 'door' } : {}; // through a door you do not go by accident
      if (setting.kind !== 'text' && key !== 'order') (recent[first.type] ||= {})[key] = value;
      change({ ...game, blocks: game.blocks.map((b) => (ids.has(b.id) ? { ...b, [key]: value, ...more } : b)) }, `set ${[...ids]} ${key}`);
      if (setting.kind === 'choice') showPanel();
    }));
  }
  const ONCE = new Set(['button', 'note', 'zone', 'door']);
  const hasSelf = (one) => game.wires.some(([from, to]) => from === one && to === one);
  const nameWith = (b) => { const text = b.text && say(b.text) ? `: ${say(b.text).slice(0, 18)}` : ''; return `${say(BLOCKS[b.type].name)}${text}`; };
  function aboutBlock(b) {
    const { name, sends, ins } = BLOCKS[b.type];
    const list = [el('h2', '', both(...name)), el('p', '', both(...HELP[b.type])), ...(b.act === 'path' || b.type === 'racer' ? [aboutRoute(b)] : []), ...fields([b])];
    // The same as a wire to itself
    if (ONCE.has(b.type)) list.push(field({ kind: 'yes', standard: false, name: ['Verdwijnt na gebruik', 'Disappears after use'] }, hasSelf(b.id), (value) => change({ ...game, wires: value ? [...game.wires, [b.id, b.id, 'weg']] : game.wires.filter(([from, to]) => from !== b.id || to !== b.id) })));
    const wires = (title, all, other) => {
      if (!all.length) return;
      list.push(el('h3', '', title));
      for (const wire of all) {
        const row = el('div', 'maker-wire');
        const to = byId(wire[1]);
        const goal = button('', 'maker-link', () => show(wire[other]));
        const inputs = BLOCKS[to.type].ins;
        goal.textContent = nameWith(byId(wire[other]));
        const cut = button('✕', '', () => change({ ...game, wires: game.wires.filter((one) => one !== wire) }));
        cut.setAttribute('aria-label', say(['Draadje weghalen', 'Remove the wire']));
        row.append(goal);
        if (Object.keys(inputs).length > 1) { // what the power does there
          const choose = el('select');
          for (const [key, words] of Object.entries(inputs)) choose.add(new Option(say(words), key, false, key === wire[2]));
          choose.setAttribute('aria-label', say(['Wat de stroom doet', 'What the power does']));
          choose.addEventListener('change', () => {
            const isThere = game.wires.some((one) => one !== wire && one[0] === wire[0] && one[1] === wire[1] && one[2] === choose.value);
            change({ ...game, wires: game.wires.flatMap((one) => (one !== wire ? [one] : isThere ? [] : [[wire[0], wire[1], choose.value]])) });
            showPanel();
          });
          row.append(choose);
        } else row.append(el('span', '', both(...Object.values(inputs)[0])));
        row.append(cut);
        list.push(row);
      }
    };
    wires(both('Geeft stroom aan', 'Gives power to'), game.wires.filter(([from, to]) => from === b.id && to !== b.id), 1);
    wires(both('Krijgt stroom van', 'Gets power from'), game.wires.filter(([from, to]) => to === b.id && from !== b.id), 0);
    if (b.type === 'door') { // probably a passage was meant
      const wire = game.wires.find(([from, to]) => from !== to && [from, to].includes(b.id) && byId(from).type === 'door' && byId(to).type === 'door');
      if (wire) list.push(button(both('Maak er een doorgang van', 'Turn them into a passage'), 'maker-wide', () => makeWay(byId(wire[0]), byId(wire[1]))));
    }
    if (sends) list.push(button(both('Verbind met…', 'Connect to…'), 'maker-wide', () => {
      setTool('wire');
      wireFrom = b.id;
      root.classList.remove('has-panel');
      tell('Klik op het blok dat stroom moet krijgen.', 'Click the block that should get power.');
      soon();
    }));
    else if (ins) list.push(el('p', 'maker-hint', both('Dit blok kan stroom krijgen. Trek er een draadje naartoe vanaf bijvoorbeeld een knop.', 'This block can get power. Run a wire to it, from a button for example.')));
    return [...list, actions()];
  }
  function aboutMany(blocks) {
    const isSame = blocks.every((b) => b.type === blocks[0].type);
    return [el('h2', '', both(`${blocks.length} blokken`, `${blocks.length} blocks`)), ...(isSame ? [el('p', '', both(...BLOCKS[blocks[0].type].name)), ...fields(blocks)] : []), actions()];
  }
  // ---------- routes ----------
  const pointsOf = (route) => game.blocks.filter((b) => b.type === 'path' && b.route === route);
  function drawRoute(b, isNew) {
    const old = new Set(isNew ? pointsOf(b.route) : []);
    if (old.size) change(withBlocks(game.blocks.filter((one) => !old.has(one))));
    recent.path = { route: b.route };
    setTool('put', 'path');
    routeFor = b.id;
    showPanel();
    root.classList.remove('has-panel');
    tell('Klik de punten achter elkaar aan. Klaar? Druk op Esc.', 'Click the points one after another. Done? Press Esc.');
  }
  function endRoute() {
    const mine = routeFor;
    setTool('pick');
    picked = new Set(byId(mine) ? [mine] : []);
    showPanel();
    soon();
  }
  function aboutRoute(b) {
    const many = pointsOf(b.route).length;
    const others = game.blocks.filter((one) => one !== b && (one.act === 'path' || one.type === 'racer') && one.route === b.route).length;
    const box = el('div', 'maker-route', `<h3>${both('Route', 'Route')}</h3><p>${many ? both(`Loopt langs ${many} ${many === 1 ? 'punt' : 'punten'}.`, `Goes past ${many} ${many === 1 ? 'point' : 'points'}.`) : both('Er is nog geen route.', 'There is no route yet.')}${others ? ` ${both(`${others} ${others === 1 ? 'ander blok volgt' : 'andere blokken volgen'} dezelfde. Kies een ander nummer voor een eigen route.`, `${others} other ${others === 1 ? 'block follows' : 'blocks follow'} the same one. Choose another number for a route of its own.`)}` : ''}</p>`);
    box.append(button(many ? both('Punten erbij', 'Add points') : both('Teken de route', 'Draw the route'), 'maker-wide', () => drawRoute(b, false)));
    if (many) box.append(button(both('Opnieuw tekenen', 'Draw it again'), 'maker-wide', () => drawRoute(b, true)));
    return box;
  }

  function aboutPut() {
    if (routeFor !== null && byId(routeFor)) {
      return [el('h2', '', both('Teken de route', 'Draw the route')), el('p', '', both('Klik in de wereld waar hij langs moet. Eerst punt 1, dan 2, en zo verder.', 'Click in the world where it should go. First point 1, then 2, and so on.')),
        el('p', 'maker-hint', both('Ctrl+Z haalt het laatste punt weg.', 'Ctrl+Z takes the last point away.')), button(both('Klaar', 'Done'), 'maker-wide', endRoute)];
    }
    const kit = type.startsWith('kit:') && Lessen.kits[type.slice(4)];
    const { name } = kit || BLOCKS[type];
    const last = [...picked].map(byId);
    const how = kit ? ['Klik waar het moet komen.', 'Click where it should go.'] : WIDE.has(type) ? ['Klik, of sleep om hem groter te maken.', 'Click, or drag to make it bigger.'] : ['Klik, of sleep voor een hele rij.', 'Click, or drag for a whole row.'];
    return [el('h2', '', both(...name)), el('p', '', both(...(kit ? kit.help : HELP[type]))), el('p', 'maker-hint', both(...how)),
      ...(last.length && !kit ? [el('h3', '', both('Wat je net neerzette', 'What you just placed')), ...fields(last), actions()] : [])];
  }
  function actions() {
    const row = el('div', 'maker-actions');
    row.append(button(both('Dubbel', 'Duplicate'), '', duplicate), button(both('Naar voren', 'To front'), '', () => order(true)), button(both('Naar achteren', 'To back'), '', () => order(false)), button(both('Weghalen', 'Remove'), 'maker-bad', remove));
    return row;
  }

  // ---------- what you can do with blocks ----------
  function remove() {
    if (picked.size) change(withBlocks(game.blocks.filter((b) => !picked.has(b.id))));
  }
  function order(isFront) {
    const mine = game.blocks.filter((b) => picked.has(b.id));
    const rest = game.blocks.filter((b) => !picked.has(b.id));
    change({ ...game, blocks: isFront ? [...rest, ...mine] : [...mine, ...rest] });
  }
  const copied = () => { const blocks = game.blocks.filter((b) => picked.has(b.id)); return { blocks, wires: game.wires.filter(([from, to]) => picked.has(from) && picked.has(to)) }; };
  const shifted = ({ blocks, wires }, dx, dy) => ({ blocks: blocks.map((b) => ({ ...b, x: b.x + dx, y: b.y + dy })), wires });
  // Adds blocks with their wires, with new numbers. There is only one start
  function insert({ blocks, wires }) {
    if (game.blocks.length + blocks.length > MAX.blocks) return void tell(`Meer dan ${MAX.blocks} blokken kan niet.`, `No more than ${MAX.blocks} blocks.`);
    let number = nextId();
    const names = new Map();
    const isStarted = game.blocks.some((b) => b.type === 'start');
    const fresh = blocks.filter((b) => b.type !== 'start' || !isStarted).map((b) => inside(b)).filter(Boolean).map((b) => { names.set(b.id, number); return { ...b, id: number++ }; });
    if (!fresh.length) return;
    picked = new Set(fresh.map((b) => b.id));
    change({ ...game, blocks: [...game.blocks, ...fresh], wires: [...game.wires, ...wires.filter(([from, to]) => names.has(from) && names.has(to)).map(([from, to, input]) => [names.get(from), names.get(to), input])].slice(0, MAX.wires) });
  }
  function duplicate() { if (picked.size) insert(shifted(copied(), 1, 1)); if (tool === 'put') setToolKeep(); }
  function setToolKeep() { const mine = picked; setTool('pick'); picked = mine; showPanel(); }
  function paste() {
    if (!clip) return;
    const left = Math.min(...clip.blocks.map((b) => b.x));
    const top = Math.min(...clip.blocks.map((b) => b.y));
    insert(shifted(clip, over ? over.x - left : 1, over ? over.y - top : 1));
    setToolKeep();
  }
  function nudge(dx, dy) {
    const mine = game.blocks.filter((b) => picked.has(b.id));
    if (mine.some((b) => b.x + dx < 0 || b.y + dy < 0 || b.x + b.w + dx > game.w || b.y + b.h + dy > game.h)) return;
    change({ ...game, blocks: game.blocks.map((b) => (picked.has(b.id) ? { ...b, x: b.x + dx, y: b.y + dy } : b)) }, `nudge ${[...picked]}`);
  }

  const settings = () => ({ ...Blokken.fresh(type), ...recent[type] });
  function put(rects) {
    if (type === 'start') { // it moves
      const old = game.blocks.find((b) => b.type === 'start');
      const { x, y } = rects.at(-1);
      if (old) { picked = new Set([old.id]); return change({ ...game, blocks: game.blocks.map((b) => (b === old ? { ...b, x, y } : b)) }); }
      rects = [rects.at(-1)];
    }
    const isThere = (rect) => !WIDE.has(type) && game.blocks.some((b) => b.type === type && (type !== 'path' || b.route === settings().route) && b.x === rect.x && b.y === rect.y);
    const fresh = rects.filter((rect) => !isThere(rect)).map((rect, i) => ({ id: i, type, ...rect, ...settings() }));
    if (type === 'path') {
      const { route } = fresh[0] || {};
      let last = Math.max(0, ...game.blocks.filter((b) => b.type === 'path' && b.route === route).map((b) => b.order));
      for (const b of fresh) b.order = Math.min(99, last += 1);
    }
    if (fresh.length) insert({ blocks: fresh, wires: [] });
  }
  // Rubs out everything in a part of the world. Of a wall only the piece that is in it
  function erase(rect) {
    const isIn = (b) => b.x < rect.x + rect.w && b.x + b.w > rect.x && b.y < rect.y + rect.h && b.y + b.h > rect.y;
    if (!game.blocks.some(isIn)) return;
    let number = nextId();
    const blocks = game.blocks.flatMap((b) => (!isIn(b) ? [b] : isCell(b) ? around(b, rect).map((piece, i) => ({ ...b, ...piece, id: i ? number++ : b.id })) : []));
    if (blocks.length > MAX.blocks) return void tell('Zoveel stukjes kan niet.', 'That would be too many pieces.');
    change(withBlocks(blocks));
  }
  function around(b, hole) { // what is left of b: above, below, left and right of the hole
    const top = Math.max(b.y, hole.y);
    const bottom = Math.min(b.y + b.h, hole.y + hole.h);
    const right = hole.x + hole.w;
    return [
      { x: b.x, y: b.y, w: b.w, h: top - b.y }, { x: b.x, y: bottom, w: b.w, h: b.y + b.h - bottom },
      { x: b.x, y: top, w: hole.x - b.x, h: bottom - top }, { x: right, y: top, w: b.x + b.w - right, h: bottom - top },
    ].filter(({ w, h }) => w > 0 && h > 0);
  }
  // Two doors become two portals that look like a door
  function makeWay(a, b) {
    const used = new Set(game.blocks.filter(({ type: one }) => one === 'portal').map(({ pair }) => pair));
    const pair = [1, 2, 3, 4, 5, 6, 7, 8, 9].find((one) => !used.has(one));
    if (!pair) return void tell('Er zijn al negen paren. Meer kan niet.', 'There are nine pairs already. No more than that.');
    const both_ = new Set([a.id, b.id]);
    const turn = ({ id: one, x, y, w, h }) => ({ id: one, type: 'portal', x, y, w, h, ...Blokken.fresh('portal'), look: 'door', use: true, pair });
    change({ ...game, blocks: game.blocks.map((one) => (both_.has(one.id) ? turn(one) : one)), wires: game.wires.filter(([from, to, input]) => !both_.has(from) && !(both_.has(to) && input === 'open')) });
    picked = both_;
    showPanel();
    tell('Klaar: in de ene deur, uit de andere. Je drukt op E of omhoog om naar binnen te gaan.', 'Done: in one door, out of the other. You press E or up to go in.');
  }
  async function connect(from, to) {
    const [a, b] = [byId(from), byId(to)];
    if (!a || !b) return;
    if (from === to) {
      if (!BLOCKS[a.type].ins?.weg || hasSelf(from)) return;
      change({ ...game, wires: [...game.wires, [from, from, 'weg']] });
      return void tell('Een draadje naar zichzelf: hij verdwijnt na gebruik.', 'A wire to itself: it disappears after use.');
    }
    if (!BLOCKS[a.type].sends) return void tell(`${BLOCKS[a.type].name[0]} kan geen stroom geven.`, `${BLOCKS[a.type].name[1]} cannot give power.`);
    const ins = Object.entries(BLOCKS[b.type].ins || {});
    if (!ins.length) return void tell(`${BLOCKS[b.type].name[0]} doet niks met stroom.`, `${BLOCKS[b.type].name[1]} does nothing with power.`);
    if (a.type === 'door' && b.type === 'door') {
      const kind = await ask(both('Wat moeten deze deuren doen?', 'What should these doors do?'), [], [['way', both('Een doorgang: in de ene, uit de andere', 'A passage: in one, out of the other'), 'maker-row'], ['power', both('Gaat de ene open, dan de andere ook', 'When one opens, the other does too'), 'maker-row']]);
      if (kind === 'way') makeWay(a, b);
      if (kind !== 'power') return;
    }
    const main = ins.filter(([key]) => key !== 'weg' && key !== 'komt');
    const input = main.length < 2 ? (main[0] || ['weg'])[0] : await ask(both('Waar moet de stroom in?', 'Where does the power go in?'), [], ins.map(([key, words]) => [key, both(...words), 'maker-row']));
    if (!input) return;
    if (game.wires.some((wire) => wire[0] === from && wire[1] === to && wire[2] === input)) return void tell('Dat draadje is er al.', 'That wire is there already.');
    if (game.wires.length >= MAX.wires) return void tell('Meer draadjes kan niet.', 'No more wires.');
    const isDoor = b.type === 'door' && b.touch; // a door with a wire is for a puzzle: it should not open by itself as well
    change({ ...game, blocks: isDoor ? game.blocks.map((one) => (one === b ? { ...b, touch: false } : one)) : game.blocks, wires: [...game.wires, [from, to, input]] });
    if (input === 'weg') tell('Komt er stroom, dan verdwijnt dit blok. Bij het draadje kun je ook Tevoorschijn kiezen.', 'When power comes, this block disappears. At the wire you can also choose Appear.');
    else if (!isDoor && main.length < ins.length) tell('Vast. Moet het blok juist verdwijnen? Of pas verschijnen? Klik het aan en kies dat bij het draadje.', 'Connected. Should the block disappear instead? Or only appear then? Click it and choose that at the wire.');
    if (isDoor) tell('De deur gaat nu open met stroom, en niet meer vanzelf. Dat kun je bij de deur weer aanvinken.', 'The door now opens with power, and no longer by itself. You can tick that again at the door.');
  }

  // ---------- what is under the mouse ----------
  // A small block before a big one, a thing before the ground, and otherwise the one on top
  function hit(at, isGood = () => true) {
    let best = null;
    for (const b of game.blocks) {
      if (at.x < b.x || at.y < b.y || at.x >= b.x + b.w || at.y >= b.y + b.h || !isGood(b)) continue;
      if (!best || (isCell(b) ? isCell(best) : isCell(best) || b.w * b.h <= best.w * best.h)) best = b;
    }
    return best;
  }
  function wireAt(at) {
    const heart = (one) => { const b = byId(one); return [b.x + b.w / 2, b.y + b.h / 2]; };
    return game.wires.find(([from, to]) => {
      if (from === to) return false;
      const [a, c] = [heart(from), heart(to)];
      const b = SpelBeeld.bend(a.map((n) => n * U), c.map((n) => n * U)).map((n) => n / U);
      for (let t = 0; t <= 1; t += 0.04) {
        const point = [0, 1].map((i) => (1 - t) ** 2 * a[i] + 2 * t * (1 - t) * b[i] + t ** 2 * c[i]);
        if (Math.hypot(point[0] - at.x, point[1] - at.y) * view.zoom < 9) return true;
      }
      return false;
    });
  }
  const HANDLES = [[0, 0], [1, 0], [0, 1], [1, 1]];
  function handleAt(at, reach) {
    const [one] = picked;
    const b = picked.size === 1 && byId(one);
    if (!b || !WIDE.has(b.type)) return null;
    const side = HANDLES.find(([x, y]) => Math.hypot(b.x + b.w * x - at.x, b.y + b.h * y - at.y) * view.zoom <= reach);
    return side ? { b, side } : null;
  }

  // ---------- mouse and fingers ----------
  const pointers = new Map();
  let pinch = null;
  let isSpace = false;
  const place = (event) => { const box = canvas.getBoundingClientRect(); return { px: event.clientX - box.left, py: event.clientY - box.top, x: (event.clientX - box.left) / view.zoom + view.x, y: (event.clientY - box.top) / view.zoom + view.y }; };
  const cellOf = ({ x, y }) => ({ x: Math.max(0, Math.min(game.w - 1, Math.floor(x))), y: Math.max(0, Math.min(game.h - 1, Math.floor(y))) });
  const rectOf = (a, b) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x) + 1, h: Math.abs(a.y - b.y) + 1 });
  // After one click: the cell you clicked is the lower left of the block, so it stands on the floor
  function oneRect(cell, [w, h]) {
    return { x: Math.min(cell.x, Math.max(0, game.w - w)), y: Math.max(0, Math.min(game.h - h, isSide() ? cell.y - h + 1 : cell.y)), w: Math.min(w, game.w), h: Math.min(h, game.h) };
  }

  canvas.addEventListener('pointerdown', (event) => {
    canvas.focus({ preventScroll: true });
    try { canvas.setPointerCapture(event.pointerId); } catch { /* it is gone already */ }
    const at = place(event);
    pointers.set(event.pointerId, at);
    if (pointers.size === 2) { // two fingers: move and zoom
      drag = null;
      const [a, b] = [...pointers.values()];
      pinch = { size: Math.hypot(a.px - b.px, a.py - b.py), zoom: view.zoom, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      return soon();
    }
    if (pointers.size > 2) return;
    const isTouch = event.pointerType === 'touch';
    const cell = cellOf(at);
    const pan = { kind: 'pan', px: at.px, py: at.py, x: view.x, y: view.y };
    if (event.button === 1 || tool === 'hand' || isSpace) { event.preventDefault(); drag = pan; return; }
    if (event.button) return;
    if (tool === 'put') drag = { kind: 'put', from: cell, to: cell, cells: [cell] };
    else if (tool === 'gum') drag = { kind: 'gum', from: cell, to: cell, at };
    else if (tool === 'from') { tryIt({ x: cell.x + 0.5, y: cell.y + 0.5 }); setTool('pick'); }
    else if (tool === 'wire') {
      const b = hit(at, (one) => !isCell(one));
      if (wireFrom !== null) { if (b) { const from = wireFrom; wireFrom = null; connect(from, b.id); } else wireFrom = null; }
      else if (b && !BLOCKS[b.type].sends) tell(`${BLOCKS[b.type].name[0]} kan geen stroom geven, alleen krijgen. Begin bij het blok dat stroom geeft.`, `${BLOCKS[b.type].name[1]} cannot give power, only get it. Begin at the block that gives power.`);
      else if (b) { wireFrom = b.id; drag = { kind: 'wire', from: b.id, at }; }
    } else {
      const handle = handleAt(at, isTouch ? 22 : 9);
      const b = hit(at);
      if (handle) drag = { kind: 'size', b: handle.b, side: handle.side, rect: handle.b };
      else if (b && picked.has(b.id) && !event.shiftKey) drag = { kind: 'move', from: at, dx: 0, dy: 0, one: b.id };
      else if (b && !isCell(b) && !event.shiftKey) { picked = new Set([b.id]); drag = { kind: 'move', from: at, dx: 0, dy: 0, one: b.id }; showPanel(); }
      else drag = isTouch ? { ...pan, one: b?.id ?? null, isTap: true } : { kind: 'box', from: at, to: at, one: b?.id ?? null, isMore: event.shiftKey };
    }
    soon();
  });
  canvas.addEventListener('pointermove', (event) => {
    const at = place(event);
    if (pointers.has(event.pointerId)) pointers.set(event.pointerId, at);
    over = cellOf(at);
    if (pinch && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      view.zoom = limit((pinch.zoom * Math.hypot(a.px - b.px, a.py - b.py)) / Math.max(20, pinch.size));
      view.x = pinch.x - (a.px + b.px) / 2 / view.zoom;
      view.y = pinch.y - (a.py + b.py) / 2 / view.zoom;
      return soon();
    }
    if (drag) {
      if (drag.kind === 'pan') { if (drag.isTap && Math.hypot(at.px - drag.px, at.py - drag.py) > 8) drag.isTap = false; if (!drag.isTap) Object.assign(view, { x: drag.x - (at.px - drag.px) / view.zoom, y: drag.y - (at.py - drag.py) / view.zoom }); }
      else if (drag.kind === 'move') {
        const mine = game.blocks.filter((b) => picked.has(b.id));
        const keep = (by, key, size, most) => Math.max(-Math.min(...mine.map((b) => b[key])), Math.min(most - Math.max(...mine.map((b) => b[key] + b[size])), Math.round(by)));
        drag.dx = keep(at.x - drag.from.x, 'x', 'w', game.w);
        drag.dy = keep(at.y - drag.from.y, 'y', 'h', game.h);
      } else if (drag.kind === 'size') {
        const { b, side: [right, low] } = drag;
        const fit = (value, most) => Math.max(0, Math.min(most, Math.round(value)));
        const x = right ? b.x : Math.min(b.x + b.w - 1, fit(at.x, game.w));
        const y = low ? b.y : Math.min(b.y + b.h - 1, fit(at.y, game.h));
        drag.rect = { x, y, w: right ? Math.max(1, fit(at.x, game.w) - b.x) : b.x + b.w - x, h: low ? Math.max(1, fit(at.y, game.h) - b.y) : b.y + b.h - y };
      } else if (drag.kind === 'put') {
        const last = drag.cells.at(-1);
        const steps = Math.max(Math.abs(over.x - last.x), Math.abs(over.y - last.y)); // a fast mouse skips cells
        for (let i = 1; i <= steps; i += 1) {
          const cell = { x: Math.round(last.x + ((over.x - last.x) * i) / steps), y: Math.round(last.y + ((over.y - last.y) * i) / steps) };
          if (!drag.cells.some((one) => one.x === cell.x && one.y === cell.y)) drag.cells.push(cell);
        }
        drag.to = over;
      } else if (drag.kind === 'gum') drag.to = over;
      else if (drag.kind === 'wire') drag.at = at;
      else if (drag.kind === 'box') drag.to = at;
    } else if (event.pointerType === 'mouse' && tool === 'pick') {
      const handle = handleAt(at, 9);
      canvas.style.cursor = handle ? (handle.side[0] === handle.side[1] ? 'nwse-resize' : 'nesw-resize') : hit(at, (b) => !isCell(b) || picked.has(b.id)) ? 'move' : 'default';
    }
    soon();
  });
  canvas.addEventListener('pointerleave', () => { if (!drag) { over = null; soon(); } });
  canvas.addEventListener('pointercancel', (event) => { pointers.delete(event.pointerId); if (pointers.size < 2) pinch = null; drag = null; soon(); });
  canvas.addEventListener('pointerup', (event) => {
    const at = place(event);
    pointers.delete(event.pointerId);
    if (pinch) { if (!pointers.size) pinch = null; return; } // the other finger does nothing any more
    const done = drag;
    drag = null;
    if (!done) return;
    if (done.kind === 'put') {
      const isClick = done.from.x === done.to.x && done.from.y === done.to.y && done.cells.length === 1;
      if (type.startsWith('kit:')) {
        const kit = Lessen.kits[type.slice(4)];
        const rect = oneRect(done.to, [kit.w, kit.h]);
        insert(shifted(kit.make(), rect.x, rect.y));
      } else put(WIDE.has(type) ? [isClick ? oneRect(done.from, sizeOf(type)) : rectOf(done.from, done.to)] : (type === 'path' ? [done.to] : done.cells).map((cell) => ({ ...oneRect(cell, sizeOf(type)) })));
    } else if (done.kind === 'gum') {
      if (done.from.x !== done.to.x || done.from.y !== done.to.y) erase(rectOf(done.from, done.to));
      else {
        const b = hit(done.at);
        const wire = (!b || isCell(b)) && wireAt(done.at);
        if (wire) change({ ...game, wires: game.wires.filter((one) => one !== wire) });
        else if (b && !isCell(b)) change(withBlocks(game.blocks.filter((one) => one !== b)));
        else erase({ ...done.from, w: 1, h: 1 });
      }
    } else if (done.kind === 'move') {
      if (done.dx || done.dy) change({ ...game, blocks: game.blocks.map((b) => (picked.has(b.id) ? { ...b, x: b.x + done.dx, y: b.y + done.dy } : b)) });
      else if (picked.size > 1) { picked = new Set([done.one]); showPanel(); }
    } else if (done.kind === 'size') change({ ...game, blocks: game.blocks.map((b) => (b.id === done.b.id ? { ...b, x: done.rect.x, y: done.rect.y, w: done.rect.w, h: done.rect.h } : b)) });
    else if (done.kind === 'wire') {
      const b = hit(at, (one) => !isCell(one));
      if (b && b.id !== done.from) { wireFrom = null; connect(done.from, b.id); } // otherwise it was a click, and the next click is the other end
    } else if (done.kind === 'box' || done.isTap) {
      const { from = at } = done;
      const isClick = done.isTap || Math.hypot(at.px - from.px, at.py - from.py) < 5;
      const [left, right] = [from.x, at.x].sort((a, b) => a - b);
      const [top, bottom] = [from.y, at.y].sort((a, b) => a - b);
      const found = isClick ? (done.one === null ? [] : [done.one]) : game.blocks.filter((b) => b.x >= left - 0.5 && b.y >= top - 0.5 && b.x + b.w <= right + 0.5 && b.y + b.h <= bottom + 0.5).map((b) => b.id);
      const old = done.isMore ? [...picked] : [];
      picked = new Set(isClick && old.includes(done.one) ? old.filter((one) => one !== done.one) : [...old, ...found]);
      showPanel();
    }
    soon();
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    const { px, py } = place(event);
    if (event.shiftKey) { view.x += (event.deltaX || event.deltaY) / view.zoom; return soon(); }
    zoomBy(Math.exp(-Math.max(-120, Math.min(120, event.deltaY * (event.deltaMode ? 30 : 1))) / 400), px, py);
  }, { passive: false });
  const limit = (zoom) => Math.max(4, Math.min(90, zoom));
  function zoomBy(by, px = canvas.clientWidth / 2, py = canvas.clientHeight / 2) {
    const [x, y] = [px / view.zoom + view.x, py / view.zoom + view.y];
    view.zoom = limit(view.zoom * by);
    view.x = x - px / view.zoom;
    view.y = y - py / view.zoom;
    soon();
  }
  function fit() {
    const [wide, high] = [canvas.clientWidth, canvas.clientHeight];
    view.zoom = limit(Math.min((wide - 30) / game.w, (high - 120) / game.h));
    view.x = (game.w - wide / view.zoom) / 2;
    view.y = (game.h - high / view.zoom) / 2;
    soon();
  }
  // A long world: not so small that you see nothing, but the start of it
  function begin() {
    fit();
    if (view.zoom >= 18) return;
    const start = game.blocks.find((b) => b.type === 'start') || { x: 0, y: game.h - 1 };
    view.zoom = 24;
    view.x = start.x - 4;
    const high = canvas.clientHeight / view.zoom;
    view.y = high >= game.h ? (game.h - high) / 2 : Math.max(-3, Math.min(game.h + 3 - high, start.y - high / 2));
  }

  // ---------- keys ----------
  addEventListener('keydown', (event) => {
    if (root.hidden || document.querySelector('dialog[open]') || event.target.matches('input:not([type="checkbox"]), textarea, select')) return;
    const isCtrl = event.ctrlKey || event.metaKey;
    const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    const key = event.key.toLowerCase();
    let action = null;
    if (isCtrl) {
      action = { z: event.shiftKey ? redo : undo, y: redo, d: duplicate, c: () => { if (picked.size) clip = copied(); }, x: () => { if (picked.size) { clip = copied(); remove(); } }, v: paste, a: () => { setTool('pick'); picked = new Set(game.blocks.map((b) => b.id)); showPanel(); soon(); }, s: () => { keepTimer ||= 1; keep(); } }[key];
    } else if (event.altKey) return;
    else if (arrow) action = () => { if (picked.size) nudge(...arrow); else { view.x += arrow[0] * 2; view.y += arrow[1] * 2; soon(); } };
    else if (key === ' ' && event.target === canvas) action = () => { isSpace = true; canvas.style.cursor = 'grab'; };
    else action = { delete: remove, backspace: remove, v: () => setTool('pick'), h: () => setTool('hand'), w: () => setTool('wire'), e: () => setTool('gum'), p: () => tryIt(), '+': () => zoomBy(1.25), '=': () => zoomBy(1.25), '-': () => zoomBy(0.8), 0: fit, escape: () => { if (routeFor !== null) return endRoute(); if (tool !== 'pick') setTool('pick'); picked = new Set(); drag = null; showPanel(); soon(); } }[key];
    if (!action) return;
    event.preventDefault();
    action();
  });
  addEventListener('keyup', (event) => { if (event.key === ' ' && isSpace) { isSpace = false; markTool(); } });
  addEventListener('blur', () => { isSpace = false; });

  // ---------- drawing ----------
  let isAsked = false;
  function soon() {
    if (isAsked || root.hidden) return;
    isAsked = true;
    requestAnimationFrame(() => { isAsked = false; if (!root.hidden && game) paint(); });
  }
  function paint() {
    const [width, height] = [canvas.clientWidth, canvas.clientHeight];
    const ratio = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) { canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio); }
    const c = canvas.getContext('2d');
    let shown = g;
    if (drag?.kind === 'move' && (drag.dx || drag.dy)) shown = Motor.preview({ ...game, blocks: game.blocks.map((b) => (picked.has(b.id) ? { ...b, x: b.x + drag.dx, y: b.y + drag.dy } : b)) });
    if (drag?.kind === 'size') shown = Motor.preview({ ...game, blocks: game.blocks.map((b) => (b.id === drag.b.id ? { ...b, x: drag.rect.x, y: drag.rect.y, w: drag.rect.w, h: drag.rect.h } : b)) });
    SpelBeeld.draw(c, shown, { width, height, ratio, time: 1, parts, avatar, camera: { scale: view.zoom / U, x: view.x, y: view.y }, isPlan: true, hasPlayer: game.blocks.some((b) => b.type === 'start'), picked });
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    const X = (x) => (x - view.x) * view.zoom;
    const Y = (y) => (y - view.y) * view.zoom;
    const frame = ({ x, y, w, h }, color, wide = 2, dash = []) => { c.setLineDash(dash); c.lineWidth = wide + 2; c.strokeStyle = '#1c1230'; c.strokeRect(X(x), Y(y), w * view.zoom, h * view.zoom); c.lineWidth = wide; c.strokeStyle = color; c.strokeRect(X(x), Y(y), w * view.zoom, h * view.zoom); c.setLineDash([]); };
    if (view.zoom >= 12) { // the cells
      c.strokeStyle = '#00000026';
      c.lineWidth = 1;
      c.beginPath();
      for (let x = Math.max(0, Math.ceil(view.x)); x <= Math.min(game.w, view.x + width / view.zoom); x += 1) { c.moveTo(X(x), Math.max(0, Y(0))); c.lineTo(X(x), Math.min(height, Y(game.h))); }
      for (let y = Math.max(0, Math.ceil(view.y)); y <= Math.min(game.h, view.y + height / view.zoom); y += 1) { c.moveTo(Math.max(0, X(0)), Y(y)); c.lineTo(Math.min(width, X(game.w)), Y(y)); }
      c.stroke();
    }
    c.lineWidth = 2;
    c.strokeStyle = '#ffffff88';
    c.strokeRect(X(0), Y(0), game.w * view.zoom, game.h * view.zoom);
    if (tool === 'wire') for (const b of game.blocks) if (b.id !== wireFrom && (wireFrom === null ? BLOCKS[b.type].sends : BLOCKS[b.type].ins)) frame(b, wireFrom === null ? '#ffe14d' : '#7dff9b');
    if (wireFrom !== null) {
      const b = byId(wireFrom);
      frame(b, '#ffffff', 3);
      const to = drag?.kind === 'wire' ? drag.at : null;
      if (to) SpelBeeld.wire(c, [X(b.x + b.w / 2), Y(b.y + b.h / 2)], [X(to.x), Y(to.y)], '#ffe14d');
    }
    for (const b of shown.game.blocks) if (picked.has(b.id)) frame(b, '#ffffff', 2.5);
    const [one] = picked;
    const single = picked.size === 1 && tool === 'pick' && shown.game.blocks.find((b) => b.id === one);
    if (single && WIDE.has(single.type)) for (const [x, y] of HANDLES) { c.beginPath(); c.arc(X(single.x + single.w * x), Y(single.y + single.h * y), 6, 0, Math.PI * 2); c.fillStyle = '#ffe14d'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#1c1230'; c.stroke(); }
    if (tool === 'put' && (drag?.kind === 'put' || over)) {
      const kit = type.startsWith('kit:') && Lessen.kits[type.slice(4)];
      const isBig = drag && !kit && WIDE.has(type) && drag.cells.length > 1;
      const rects = isBig ? [rectOf(drag.from, drag.to)] : drag && !kit && !WIDE.has(type) && type !== 'path' ? drag.cells.map((cell) => oneRect(cell, sizeOf(type))) : [oneRect(drag?.to || over, kit ? [kit.w, kit.h] : sizeOf(type))];
      for (const rect of rects) { c.fillStyle = '#ffffff4d'; c.fillRect(X(rect.x), Y(rect.y), rect.w * view.zoom, rect.h * view.zoom); frame(rect, '#ffffff', 2, [6, 5]); }
      if (isBig) label(c, `${rects[0].w} × ${rects[0].h}`, X(rects[0].x + rects[0].w / 2), Y(rects[0].y) - 14);
    }
    if (drag?.kind === 'gum') { const rect = rectOf(drag.from, drag.to); c.fillStyle = '#ff4d5e55'; c.fillRect(X(rect.x), Y(rect.y), rect.w * view.zoom, rect.h * view.zoom); frame(rect, '#ff8a95'); }
    if (drag?.kind === 'size') label(c, `${drag.rect.w} × ${drag.rect.h}`, X(drag.rect.x + drag.rect.w / 2), Y(drag.rect.y) - 14);
    if (drag?.kind === 'box') { const [w, h] = [drag.to.px - drag.from.px, drag.to.py - drag.from.py]; c.fillStyle = '#ffffff33'; c.fillRect(drag.from.px, drag.from.py, w, h); c.lineWidth = 1.5; c.strokeStyle = '#fff'; c.strokeRect(drag.from.px, drag.from.py, w, h); }
  }
  function label(c, text, x, y) {
    c.font = '600 16px "Pixelify Sans", monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const wide = c.measureText(text).width + 14;
    c.fillStyle = '#120b24e6';
    c.fillRect(x - wide / 2, y - 12, wide, 24);
    c.fillStyle = '#fff';
    c.fillText(text, x, y);
  }
  new ResizeObserver(soon).observe($('maker-field'));

  // ---------- opening, trying and leaving ----------
  function open(one, saved = null) {
    game = Blokken.clean(one);
    id = saved;
    past = [];
    future = [];
    picked = new Set();
    keepTimer = 0;
    $('maker-saved').textContent = '';
    $('menu').hidden = true;
    root.hidden = false;
    root.classList.remove('has-panel');
    if (saved) history.replaceState(null, '', `#maken-${saved}`);
    setTool('pick');
    showBlocks();
    begin(); // after the blocks: they take room too on a phone
    refresh();
    canvas.focus({ preventScroll: true });
    if (!store.get('spelmaker-uitleg')) help();
  }
  function tryIt(from = null) {
    const isMine = id || keepTimer; // you changed something, or kept it before
    keep();
    root.hidden = true;
    Spellendoos.play(game, { from, back: () => { root.hidden = false; soon(); canvas.focus({ preventScroll: true }); } });
    if (isMine && !problems.length) Spellendoos.prize('spelmaker', '🏗️', 'Spelmaker', 'Game maker');
  }
  async function leave() {
    await keep();
    root.hidden = true;
    history.replaceState(null, '', location.pathname + location.search);
    $('menu').hidden = false;
    await showMine();
    ($('mine').querySelector('button') || $('new').querySelector('button'))?.focus({ preventScroll: true });
  }
  const fileName = (one) => nameOf(one).replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 60) || 'game';
  function help() {
    store.set('spelmaker-uitleg', '1');
    const lines = [
      ['<b>Blokken.</b> Kies er een en klik in de wereld, of sleep om hem groter te maken.', '<b>Blocks.</b> Choose one and click in the world, or drag to make it bigger.'],
      ['<b>Veranderen.</b> Klik met Kiezen op een blok. Je kunt hem slepen, en bij de instellingen zie je alles wat hij kan.', '<b>Changing.</b> Click a block with Select. You can drag it, and the settings show everything it can do.'],
      ['<b>Draadjes.</b> Een blok dat aan is, geeft stroom door. Trek een draadje van een knop naar een deur, en de knop maakt de deur open.', '<b>Wires.</b> A block that is on passes on power. Run a wire from a button to a door, and the button opens the door.'],
      ['<b>Proberen.</b> Dat kan altijd, met de knop rechtsboven. Met Speel vanaf hier begin je op een andere plek.', '<b>Trying.</b> You always can, with the button at the top right. Play from here begins on another spot.'],
      ['<b>Kant-en-klaar.</b> Onderaan de blokken staan stukken waarvan de draadjes al vastzitten. Handig om te zien hoe iets werkt.', '<b>Ready-made.</b> At the end of the blocks are pieces with their wires in place. Handy to see how something works.'],
      ['<b>Bewaren</b> gaat vanzelf, in deze browser. Iets fout gedaan? Ctrl+Z, of het pijltje bovenin.', '<b>Saving</b> goes by itself, in this browser. A mistake? Ctrl+Z, or the arrow at the top.'],
    ];
    return ask(both('Zo maak je een game', 'How to make a game'), lines.map((words) => el('p', '', both(...words))), [[null, both('Aan de slag', "Let's go"), 'pixel-button']]);
  }
  for (const [name, action] of Object.entries({ back: leave, undo, redo, tips: showProblems, sound: () => openSounds(), help, try: () => tryIt(), share: () => SpelPost.share(game, fileName(game)), set: () => root.classList.toggle('has-panel') })) $(`maker-${name}`).addEventListener('click', action);
  for (const one of root.querySelectorAll('[data-tool]')) one.addEventListener('click', () => setTool(one.dataset.tool));
  for (const one of root.querySelectorAll('[data-zoom]')) one.addEventListener('click', () => { if (one.dataset.zoom === 'fit') fit(); else zoomBy(Number(one.dataset.zoom)); });

  // ---------- the menu ----------
  $('new').append(...Lessen.fresh.map(({ kind, make }) => {
    const li = el('li');
    const picture = el('canvas');
    picture.width = 480;
    picture.height = 270;
    Spellendoos.paint(picture, make());
    const one = button('', '', () => open(make()));
    one.append(picture, el('span', '', both(...kind)));
    li.append(one);
    return li;
  }));
  $('lessons').append(...Lessen.lessons.map(({ make, kind }) => {
    const one = make();
    return Spellendoos.card(one, kind, [button(both('Spelen', 'Play'), 'pixel-button', () => Spellendoos.play(one)), button(both('Kijk hoe het werkt', 'See how it works'), 'box-link', () => open(one))]);
  }));
  async function showMine() {
    const all = await SpelBewaar.all().catch(() => []);
    $('mine-part').hidden = !all.length;
    $('mine').replaceChildren(...all.map(({ id: one, game: mine }) => {
      const gone = button(both('Weg', 'Delete'), 'box-link', async () => {
        if (!gone.dataset.sure) { gone.dataset.sure = '1'; gone.innerHTML = both('Zeker weten? Weg is weg', 'Sure? Gone is gone'); setTimeout(() => { delete gone.dataset.sure; gone.innerHTML = both('Weg', 'Delete'); }, 4000); return; }
        await SpelBewaar.remove(one);
        showMine();
      });
      return Spellendoos.card(mine, Lessen.fresh[['jump', 'walk', 'step', 'car', 'mouse', 'aim'].indexOf(mine.control)].kind, [
        button(both('Bewerken', 'Edit'), 'pixel-button', () => open(mine, one)),
        button(both('Spelen', 'Play'), 'box-link', () => Spellendoos.play(mine)),
        button(both('Delen', 'Share'), 'box-link', () => SpelPost.share(mine, fileName(mine))),
        gone,
      ]);
    }));
  }
  Spellendoos.ready.then(([layers]) => { parts = layers; soon(); });
  showMine();
  const [, asked] = location.hash.match(/^#maken-([\w-]+)$/) || []; // a refresh goes on where you were
  if (asked) SpelBewaar.get(asked).then((one) => { if (one) open(one.game, asked); }).catch(() => {});

  return { open, showMine, now: () => ({ game, picked: [...picked], view, tool, id }) }; // now() is to look at in the console
})();
