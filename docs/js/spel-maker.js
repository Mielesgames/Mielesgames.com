// The editor of /spel: put blocks in a world, connect them with wires, and try the game right away.
//
//   Spelmaker.open(game, id)   id: the one in SpelBewaar. Without it this is a copy, and it is only kept after the first change
//
// A game is never changed in place: every change makes a new one, so undo is only a list of old games. change() is the one way
// to do it. What you see is drawn by spel-beeld.js with isPlan, and the lines and handles on top of it by paint() here.
// The texts of the blocks and settings are in spel-blokken.js.
window.Spelmaker = (() => {
  const { BLOCKS, GROUPS, GAME, HELP, MAX, STEPS, ACTORS } = Blokken;
  const { both, button, store, avatar } = Spellendoos;
  const { say, U } = SpelBeeld;
  const $ = (id) => document.getElementById(id);
  const root = $('maker');
  const isPhone = () => matchMedia('(max-width: 900px)').matches;

  // Blocks that become bigger when you drag. The others are put down once for every cell you pass
  const WIDE = new Set(['wall', 'ice', 'lava', 'water', 'ladder', 'mud', 'road', 'sign', 'lift', 'belt', 'door', 'wind', 'button', 'zone', 'note', 'spikes', 'finish', 'check', 'base', 'portal', 'lock', 'spring', 'hero', 'loose', 'decor', 'draw', 'film']);
  const isSide = () => ['jump', 'aim'].includes(game.control);
  const isStill = () => ['mouse', 'aim'].includes(game.control); // the player does not walk
  const isCell = (b) => Boolean(BLOCKS[b.type].cell);
  // The size after one click, when that is not one cell
  function sizeOf(type) {
    const { control } = game;
    if (type === 'lift') return [3, 1];
    if (type === 'draw') return [6, 4];
    if (type === 'base' || (type === 'decor' && isSide())) return [2, 2];
    if (type === 'sign' && isSide()) return [2, 1];
    if (type === 'button' && isStill()) return [3, 2];
    if (type === 'finish') return isSide() ? [1, 2] : control === 'car' ? [1, 4] : [1, 1];
    if (['door', 'check', 'portal'].includes(type) && isSide()) return [1, 2];
    return [1, 1];
  }
  // Fights in turns: by touching it, or by a wire
  const isFighting = (b) => !isStill() && (b.hits === 'fight' || (b.type === 'enemy' && game.wires.some(([, to, input]) => to === b.id && input === 'vecht')));
  const hasFights = () => game.blocks.some(isFighting);
  // Settings that mean nothing in this game
  const HIDDEN = {
    faces: (b) => (b.type === 'start' ? !b.me || HIDDEN.me() : !b.pic),
    me: () => ['car', 'mouse'].includes(game.control),
    ...Object.fromEntries(['meWalk', 'meHit', 'meHurt'].map((key) => [key, (b) => !b.me || HIDDEN.me()])),
    ...Object.fromEntries(['picWalk', 'picHit', 'picHurt', 'picDown'].map((key) => [key, (b) => !b.pic])),
    xp: () => !game.grow,
    grow: () => !hasFights(),
    fightSong: (b) => !(b.type ? isFighting(b) : hasFights()),
    gravity: () => !isSide(),
    low: () => game.control !== 'jump',
    jumpSound: () => game.control !== 'jump',
    hurtSound: () => isStill(),
    song: (b) => b.how === 'quiet',
    tune: (b) => b.song > 0 || (b.how !== 'once' && b.how !== 'loop'),
    laps: () => game.control !== 'car',
    place: () => game.control !== 'car',
    angle: () => game.control !== 'car',
    pic: (b) => b.type === 'start' && game.control !== 'car',
    turns: (b) => !b.pic || (b.type === 'start' && game.control !== 'car'),
    nose: (b) => !b.pic || (b.type === 'start' && game.control !== 'car'),
    use: () => isStill(),
    touch: (b) => isStill() || b.does === 'move',
    many: (b) => b.type === 'hero' && !['hurt', 'heal'].includes(b.does),
    back: (b) => b.type === 'hero' && !['hurt'].includes(b.does),
    seconds: (b) => b.type === 'hero' && !['stop', 'pace', 'safe', 'high', 'fly', 'size'].includes(b.does),
    pace: (b) => b.type === 'hero' && !['pace', 'high', 'size'].includes(b.does),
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
    hits: () => isStill(),
    sceneFit: () => !game.scene,
    arena: (b) => !(b.type ? isFighting(b) : hasFights()),
    flee: (b) => !isFighting(b),
    lose: (b) => !isFighting(b),
    weight: (b) => b.type === 'draw' && b.makes !== 'loose',
    bounce: (b) => b.type === 'draw' && b.makes !== 'loose',
    high: (b) => b.type === 'draw' && b.makes !== 'bounce',
    look: (b) => b.pic > 0, // you do not see it
    icon: (b) => b.type === 'decor' && b.pic > 0,
  };
  // The settings you see first. The others are under "More settings". Not in here: then you see everything
  const FIRST = {
    game: ['name', 'goal', 'control', 'low', 'sky', 'scene', 'sceneFit', 'arena', 'grow', 'lives', 'music'],
    film: ['steps', 'touch', 'once'], buddy: ['look', 'called', 'touch'], snack: ['what', 'many'], start: ['angle', 'me', 'meWalk'],
    wall: ['color', 'look'], lift: ['dx', 'dy', 'seconds'], portal: ['pair', 'look'], ball: ['way', 'look', 'power', 'tries'], loose: ['shape', 'look', 'strength'], draw: ['makes', 'ink', 'times', 'color', 'high'],
    door: ['touch', 'power', 'look', 'color'], button: ['mode', 'text', 'color'], press: ['key', 'icon', 'text', 'mode'], note: ['text', 'label'], number: ['text', 'begin', 'step', 'when', 'target'],
    enemy: ['look', 'act', 'hits', 'flee', 'lose', 'arena', 'size', 'speed', 'color', 'route'], spawner: ['count', 'every', 'look', 'act', 'hits', 'flee', 'lose', 'arena', 'size', 'route'], hero: ['does', 'many', 'pace', 'seconds', 'dx', 'dy', 'ammo'],
    crate: ['look', 'color'], decor: ['icon', 'moves'], coin: ['look', 'worth'], finish: ['laps', 'place'], spring: ['high'], key: ['color'], lock: ['color'], turret: ['at', 'range', 'every'],
  };
  // The blocks to begin with. The others come with "All blocks", or when you look for them
  const EASY = {
    jump: ['wall', 'lava', 'ladder', 'decor', 'lift', 'spring', 'draw', 'crate', 'door', 'button', 'key', 'lock', 'note', 'enemy', 'buddy', 'film', 'spikes', 'start', 'finish', 'coin', 'heart'],
    walk: ['wall', 'lava', 'water', 'decor', 'portal', 'crate', 'door', 'button', 'key', 'lock', 'note', 'enemy', 'buddy', 'snack', 'film', 'spikes', 'start', 'finish', 'coin', 'heart'],
    step: ['wall', 'lava', 'decor', 'portal', 'crate', 'door', 'button', 'key', 'lock', 'note', 'start', 'finish', 'coin'],
    car: ['wall', 'road', 'mud', 'ice', 'decor', 'wind', 'racer', 'start', 'finish', 'check', 'coin'],
    mouse: ['wall', 'road', 'decor', 'button', 'note', 'spawner', 'spot', 'base', 'win'],
    aim: ['wall', 'decor', 'ball', 'loose', 'draw', 'button', 'empty', 'enemy', 'win', 'lose'],
  };
  const EASY_KITS = ['door', 'coins', 'lock', 'friend', 'points', 'meeting'];
  // Other words for a block, for who looks for it
  const ALSO = {
    wall: 'blok steen plank platform grond block brick ground', decor: 'boom huis plaatje emoji tree house picture', lava: 'vuur dood fire', lift: 'platform bewegend moving elevator', spring: 'springen jump bounce', portal: 'teleporteren deur teleport', crate: 'doos kist duwen box push',
    ball: 'katapult schieten slingshot', loose: 'physics vallen fall', draw: 'tekenen potlood brug inkt physics pencil bridge ink', wind: 'turbo boost', button: 'schakelaar hendel switch lever', zone: 'vak gebied onzichtbaar sensor area', press: 'keyboard toetsenbord schieten key', note: 'tekst praten uitleg text talk', counter: 'tellen count', number: 'punten score energie variabele points health variable count',
    fight: 'vechten winnen verliezen vluchten wegrennen battle win lose flee run away',
    film: 'cutscene filmpje verhaal intro praten gesprek camera scene story movie dialogue talk', buddy: 'partner vriend helper gevecht vechten rpg friend companion', snack: 'eten drinken koek limonade gevecht rpg food drink item potion',
    timer: 'tijd klok wachten time clock wait', random: 'geluk dobbelsteen kans dice luck', memory: 'onthouden remember', enemy: 'monster gevecht vechten beurt baas battle fight turn boss spook robot vriend kat ghost friend npc', spawner: 'golf monsters wave', path: 'pad lopen route', turret: 'kanon schieten cannon', spot: 'toren tower', base: 'taart kasteel cake castle',
    spikes: 'punten dood spijkers', finish: 'vlag einde doel flag end goal', check: 'opslaan save', coin: 'geld ster diamant money star gem', heart: 'leven health', show: 'tekst praten text talk', sound: 'muziek music', pay: 'geld winkel money shop', hero: 'speler vliegen groot klein sneller schieten springen teleport player fly big small faster shoot jump', win: 'winnen einde', lose: 'dood game over',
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
  let goal = null; // { from, input, set }: what you click or put down now gets a wire from this block, see then()
  let drag = null;
  let over = null; // the cell under the mouse
  let past = [];
  let future = [];
  let lastKey = '';
  let lastTime = 0;
  let clip = null;
  let parts = null;
  let session = 0; // goes up with every game you open, so a copy knows which game it is from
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
      <button type="button" id="maker-game" aria-label="Game-instellingen / Game settings">⚙ <span>${both('Game-instellingen', 'Game settings')}</span></button>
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
      <button type="button" class="maker-then-go maker-then-quick" id="maker-then" hidden>⚡ ${both('Als dit gebeurt, dan…', 'When this happens, then…')}</button>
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
  // What to do now. Not in a lesson: there the coach says it, and two at once is too much
  const guide = (...words) => { if (!coach.now().lesson) tell(...words); };
  // A small window. Gives back what was chosen, or null
  function ask(title, body, options) {
    const dialog = $('maker-dialog');
    return new Promise((resolve) => {
      let answer = null;
      dialog.replaceChildren(el('h2', '', title), ...body, ...options.map(([value, html, className = '']) => { const one = button(html, className, () => { answer = value; dialog.close(); }); one.dataset.value = value ?? ''; return one; }));
      const small = [...dialog.querySelectorAll('.maker-choice')];
      if (small.length) { const grid = el('div', 'maker-choices'); small[0].before(grid); grid.append(...small); }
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
    uses: (one) => { let count = SOUND_KEYS.filter((key) => game[key] === one).length; for (const b of game.blocks) Blokken.mapKind(b, 'song', (value) => { if (value === one) count += 1; return value; }); return count; },
    isMusic: (one) => game.music === one,
    setMusic: (one) => change({ ...game, music: one }),
    remove(one) {
      const without = (b) => Blokken.mapKind(b, 'song', (value) => (value === one ? 0 : value));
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

  // ---------- drawing: spel-plaatjes.js ----------
  const drawings = SpelTekenen({
    el, button, both, say,
    pics: () => game.pics,
    change(pics, gone = 0) {
      const without = (one, settings) => { const keys = gone ? Object.keys(settings).filter((key) => settings[key].kind === 'pic' && one[key] === gone) : []; return keys.length ? { ...one, ...Object.fromEntries(keys.map((key) => [key, 0])) } : one; };
      change({ ...without(game, GAME), pics, blocks: gone ? game.blocks.map((b) => Blokken.mapKind(b, 'pic', (value) => (value === gone ? 0 : value))) : game.blocks });
    },
  });
  root.append(drawings.dialog);
  const imports = SpelImporteren({ el, button, both, say, pics: () => game.pics, change: (pics) => change({ ...game, pics }) });
  root.append(imports.dialog, imports.field);
  addEventListener('spel-maatje', () => { iconsFor = null; if (game && !root.hidden) { showBlocks(); soon(); } }); // the picture of a buddy is there now
  function picField(setting, value, give) {
    const box = el('div', 'maker-field-one', `<span>${both(...setting.name)}</span>`);
    const row = el('div', 'maker-pics');
    const draw = async (which, isFile = false) => {
      const made = await (isFile ? imports.open(Boolean(setting.wide)) : drawings.open(which, setting.wide, setting.wide && !['scene'].includes(Object.keys(GAME).find((key) => GAME[key] === setting)) && setting !== STEPS.scene.set.scene));
      canvas.focus({ preventScroll: true });
      if (made) give(made);
      $('maker-panel').dataset.for = '';
      showPanel();
    };
    const pics = game.pics.filter((one) => Boolean(one.wide) === Boolean(setting.wide));
    const isThere = pics.some((one) => one.id === value);
    if (pics.length) {
      const none = button(both('Gewoon', 'Normal'), '', () => { give(0); showPanel(); });
      none.setAttribute('aria-pressed', !isThere);
      row.append(none);
    }
    for (const one of pics) {
      const choose = button('', `maker-pic${one.wide ? ' is-wide' : ''}`, () => { give(one.id); showPanel(); });
      const picture = el('canvas');
      picture.width = one.size;
      picture.height = Plaatjes.high(one);
      picture.getContext('2d').drawImage(Plaatjes.canvas(one), 0, 0);
      choose.append(picture);
      choose.title = one.name;
      choose.setAttribute('aria-label', one.name || `${say(['Plaatje', 'Picture'])} ${one.id}`);
      choose.setAttribute('aria-pressed', one.id === value);
      row.append(choose);
    }
    if (game.pics.length >= Plaatjes.MAX.pics) row.append(el('small', '', both('Meer plaatjes kan niet in één game.', 'No more pictures in one game.')));
    else if (!setting.wide || pics.length < Plaatjes.MAX.wide) row.append(button(`📂 ${both('Openen', 'Open one')}`, '', () => draw(0, true)), button(`🎨 ${both('Teken er een', 'Draw one')}`, '', () => draw(0)));
    if (isThere) row.append(button(`✎ ${both('Veranderen', 'Change')}`, '', () => draw(value)));
    box.append(row);
    return box;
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
    if (to === future) coach.look('undo');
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
    coach.look();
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
      if (['and', 'or', 'memory', 'counter', 'number', 'random', 'win', 'lose', 'pay', 'sound', 'hero'].includes(b.type) && !into.has(b.id) && !(b.touch && b.does !== 'move')) add(`${name[0]}: er komt nog geen draadje in, dus er gebeurt niks.`, `${name[1]}: no wire goes in yet, so nothing happens.`, b);
      if (['button', 'zone', 'timer', 'press'].includes(b.type) && !from.has(b.id)) add(`${name[0]}: er gaat nog geen draadje uit, dus hij doet niks.`, `${name[1]}: no wire comes out yet, so it does nothing.`, b);
      if (['door', 'button', 'note'].includes(b.type) && !((b.touch || b.use) && !isStill()) && !b.tap && !b.shot && !(b.type === 'button' && (isStill() || (b.touch && has('loose')))) && !(b.power && into.has(b.id))) add(`${name[0]}: zo gaat hij nooit ${b.type === 'button' ? 'aan' : 'open'}. Vink iets aan, of trek er een draadje naartoe.`, `${name[1]}: this way it never ${b.type === 'button' ? 'turns on' : 'opens'}. Tick something, or run a wire to it.`, b);
      if (b.type === 'film' && !b.steps.length) add('Filmpje: er gebeurt nog niks in.', 'Short film: nothing happens in it yet.', b);
      if (b.type === 'film' && b.steps.some((one) => 'who' in one && one.who === 0 && one.does !== 'say')) add('Filmpje: bij een stap is nog niet gekozen wie het doet.', 'Short film: one of the steps has nobody who does it yet.', b);
      if (b.type === 'film' && b.steps.some((one) => one.does === 'say' && isEmpty(one.text))) add('Filmpje: iemand zegt nog niks.', 'Short film: somebody has nothing to say yet.', b);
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
    const tile = (name, words, help, draw, isEasy) => {
      const one = button('', 'maker-block', () => setTool('put', name));
      const picture = el('canvas');
      picture.width = picture.height = 80;
      Spellendoos.ready.then(() => { try { draw(picture); } catch (problem) { console.error(name, problem); } });
      one.append(picture, el('span', '', both(...words)));
      one.dataset.type = name;
      one.dataset.easy = isEasy ? '1' : '';
      one.dataset.words = [...words, ...help, ALSO[name] || ''].join(' ').toLowerCase();
      one.dataset.name = words.join(' ').toLowerCase();
      one.title = say(help);
      return one;
    };
    const kitTile = (key, kit, isEasy) => tile(key, kit.name, kit.help, (picture) => {
      const size = Math.max(kit.w, kit.h) + 0.6;
      const one = Blokken.clean({ ...shifted(kit.make(), 6, 6), control: game.control, sky: 'cave', w: Math.max(20, kit.w + 12), h: Math.max(20, kit.h + 12) });
      SpelBeeld.draw(picture.getContext('2d'), Motor.preview(one), { width: 80, height: 80, time: 1, camera: { scale: 80 / size / U, x: 6 + kit.w / 2 - size / 2, y: 6 + kit.h / 2 - size / 2 }, isPlan: true, hasPlayer: false });
    }, isEasy);
    const group = (title, tiles) => {
      const part = el('details');
      part.open = true;
      part.append(el('summary', '', both(...title)), el('div'));
      part.lastChild.append(...tiles);
      return part;
    };
    const openIt = button('<i aria-hidden="true">📂</i>', 'maker-block maker-open', () => thingFile.click());
    openIt.append(el('span', '', both('Open een .mgasset', 'Open a .mgasset')));
    Object.assign(openIt.dataset, { easy: '1', words: 'open een .mgasset bestand mijn spullen file my things', name: '.mgasset' });
    const mine = group(['Mijn spullen', 'My things'], [...[...things.keys()].map((key) => kitTile(`mine:${key}`, kitOf(`mine:${key}`), true)), openIt]);
    box.replaceChildren(
      finder,
      ...(things.size ? [mine] : []),
      ...Object.entries(GROUPS).map(([key, words]) => group(words, Object.entries(BLOCKS).filter(([, one]) => one.group === key).map(([name, one]) => tile(name, one.name, HELP[name], (picture) => SpelBeeld.icon(picture, name, game.control, parts, avatar), EASY[game.control].includes(name))))),
      group(['Kant-en-klaar', 'Ready-made'], Object.entries(Lessen.kits).map(([name, kit]) => kitTile(`kit:${name}`, kit, ['jump', 'walk', 'step'].includes(game.control) && EASY_KITS.includes(name)))),
      ...(things.size ? [] : [mine]),
    );
    sift();
    box.scrollTop = at;
    markTool();
  }
  // ---------- your own things, for every game: spel-spullen.js ----------
  const things = new Map();
  const thingFile = el('input');
  Object.assign(thingFile, { type: 'file', accept: SpelBestand.ASSET, hidden: true });
  root.append(thingFile);
  thingFile.addEventListener('change', () => { takeThing(thingFile.files[0]); thingFile.value = ''; });
  addEventListener('drop', (event) => { if (!root.hidden && !document.querySelector('dialog[open]')) takeThing(event.dataTransfer.files[0]); });
  // Blocks that you put down together: a ready-made piece, or one of your things
  function kitOf(name) {
    if (name.startsWith('kit:')) return Lessen.kits[name.slice(4)];
    const thing = name.startsWith('mine:') && things.get(name.slice(5));
    if (!thing) return null;
    const words = safe(nameOf(thing));
    return { name: [words, words], help: ['Een van je eigen spullen. Je hebt hem in al je games.', 'One of your own things. You have it in all your games.'], ...SpelSpullen.size(thing), make: () => thing, isMine: true };
  }
  async function loadThings() {
    const all = await SpelBewaar.things.all().catch(() => []);
    things.clear();
    for (const one of all) if (one.game.blocks.length) things.set(one.id, one.game);
    iconsFor = null;
    if (game) showBlocks();
  }
  async function keepIt(thing) {
    const key = SpelSpullen.id(thing);
    await SpelBewaar.things.put(key, thing);
    await loadThings();
    return key;
  }
  // A .mgasset. From the menu there is no game yet: then says() tells where it went
  async function takeThing(one, says = null) {
    if (!one) return;
    const inform = (nl, en, isBad = false) => (says ? says(both(nl, en), isBad) : tell(nl, en));
    try {
      const thing = await SpelBestand.open(one, SpelBestand.ASSET);
      if (!thing.blocks.length) throw new Error('broken');
      const key = await keepIt(thing);
      if (says) return inform('Hij staat nu bij Mijn spullen. Open of maak een game, dan zie je hem bij de blokken.', 'It is in My things now. Open or make a game, and you will see it with the blocks.');
      setTool('put', `mine:${key}`);
      inform('Klik waar het moet komen. Hij staat ook bij Mijn spullen.', 'Click where it should go. It is in My things too.');
    } catch (problem) {
      const words = {
        other: ['Dat is een hele game. Die open je in het menu.', 'That is a whole game. You open it in the menu.'],
        newer: ['Dit is gemaakt met een nieuwere versie. Ververs de pagina.', 'This was made with a newer version. Refresh the page.'],
        broken: ['Dit bestand is kapot.', 'This file is broken.'],
        'too big': ['Dit bestand is te groot.', 'This file is too big.'],
        'no game': ['Dit is geen .mgasset.', 'This is not a .mgasset.'],
      }[problem.message] || ['Openen lukt niet.', 'It cannot be opened.'];
      inform(...words, true);
    }
  }
  // Keeps the blocks you chose
  async function keepThing() {
    const ids = new Set(picked);
    const all = SpelSpullen.around(game, ids);
    const first = game.blocks.find((b) => ids.has(b.id) && b.type !== 'start');
    if (!first) return void tell('De start kun je niet bewaren.', 'You cannot keep the start.');
    const label = el('label', 'maker-field-one', `<span>${both('Naam', 'Name')}</span>`);
    const input = el('input');
    Object.assign(input, { maxLength: 40, value: game.pics.find((one) => one.id === first.pic)?.name || say(BLOCKS[first.type].name) });
    label.append(input);
    const more = all.size - ids.size;
    const tied = el('label', 'maker-field-one is-yes', `<span>${both(`Neem ook mee wat er met draadjes aan vastzit (${more})`, `Also take what is tied to it with wires (${more})`)}</span>`);
    const isTied = el('input');
    isTied.type = 'checkbox';
    tied.prepend(isTied);
    const chosen = await ask(both('Bewaren voor een andere game', 'Keep it for another game'), [el('p', '', both('Met je eigen plaatjes, geluiden en alle instellingen erbij.', 'With your own pictures, sounds and all its settings.')), label, ...(more ? [tied] : [])], [
      ['mine', `🧰 ${both('Bij Mijn spullen', 'In My things')}`, 'pixel-button'], ['file', `⬇️ ${both('Als bestand (.mgasset)', 'As a file (.mgasset)')}`, 'maker-row'], [null, both('Toch niet', 'Never mind'), 'maker-row']]);
    if (!chosen) return;
    const thing = SpelSpullen.make(game, isTied.checked ? all : ids, input.value.trim() || say(BLOCKS[first.type].name));
    if (chosen === 'file') return void Spellendoos.save(thing, fileName(thing), SpelBestand.ASSET);
    try {
      await keepIt(thing);
      tell('Bewaard. In al je games staat hij nu bovenaan de blokken, bij Mijn spullen.', 'Kept. In all your games it is now at the top of the blocks, in My things.');
    } catch {
      tell('Bewaren lukt niet in deze browser. Kies: Als bestand.', 'This browser cannot keep it. Choose: As a file.');
    }
  }
  function aboutThing(key) {
    const thing = things.get(key);
    const row = el('div', 'maker-actions');
    const gone = button(both('Weggooien', 'Throw away'), 'maker-bad', async () => {
      if (!gone.dataset.sure) { gone.dataset.sure = '1'; gone.innerHTML = both('Zeker weten?', 'Sure?'); setTimeout(() => { delete gone.dataset.sure; gone.innerHTML = both('Weggooien', 'Throw away'); }, 4000); return; }
      await SpelBewaar.things.remove(key).catch(() => {});
      setTool('pick');
      await loadThings();
      tell('Weg uit Mijn spullen. In je games blijft hij gewoon staan.', 'Gone from My things. In your games it simply stays.');
    });
    row.append(button(`⬇️ ${both('Als bestand', 'As a file')}`, '', () => Spellendoos.save(thing, fileName(thing), SpelBestand.ASSET)), gone);
    return row;
  }

  // Which blocks you see: the easy ones, all of them, or what you are looking for
  const finder = el('div', 'maker-find');
  const search = el('input');
  const more = button('', '', () => { store.set('spelmaker-alles', isAll() ? '0' : '1'); search.value = ''; sift(); });
  search.type = 'search';
  finder.append(search, more);
  search.addEventListener('input', () => sift());
  const isAll = () => (store.get('spelmaker-alles') ?? (store.get('spelmaker-uitleg') ? '1' : '0')) === '1';
  function sift() {
    const asked = search.value.trim().toLowerCase();
    search.placeholder = say(['Zoek een blok', 'Find a block']);
    search.setAttribute('aria-label', search.placeholder);
    more.innerHTML = isAll() ? both('Alleen de makkelijke', 'Only the easy ones') : both('Alle blokken', 'All blocks');
    more.id = 'maker-more';
    for (const part of $('maker-blocks').querySelectorAll('details')) {
      const tiles = [...part.querySelectorAll('.maker-block')];
      for (const one of tiles) one.hidden = asked ? !one.dataset[asked.length < 3 ? 'name' : 'words'].includes(asked) : !isAll() && !one.dataset.easy;
      part.hidden = tiles.every((one) => one.hidden);
      if (asked) part.open = true;
    }
  }
  function setTool(next, what = null) {
    tool = next;
    type = what;
    wireFrom = routeFor = goal = spotFor = null;
    drag = null;
    $('maker-says').textContent = '';
    if (next === 'put') picked = new Set();
    showPanel();
    if (next === 'wire') guide('Sleep van een blok naar een ander blok. Alles met een rand kan stroom geven.', 'Drag from one block to another. Everything with an outline can give power.');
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
    $('maker-then').hidden = picked.size !== 1 || !['pick', 'put', 'wire'].includes(tool) || wireFrom !== null || goal !== null || routeFor !== null || spotFor !== null || !BLOCKS[byId([...picked][0]).type].sends;
    queueMicrotask(() => coach.look()); // when the panel is there
    const chosen = [...picked].map(byId);
    const close = button('✕', 'maker-close', () => root.classList.remove('has-panel'));
    close.setAttribute('aria-label', 'Sluiten / Close');
    if (tool === 'put') return panel.replaceChildren(close, ...aboutPut());
    if (!chosen.length) return panel.replaceChildren(close, ...aboutGame());
    panel.replaceChildren(close, ...(chosen.length === 1 ? aboutBlock(chosen[0]) : aboutMany(chosen)));
  }
  // The first settings, and the others behind a button. entries: [key, element]
  let isMoreOpen = false;
  let isFightOpen = false;
  function sorted(kind, entries) {
    for (const [key, one] of entries) one.dataset.key = key;
    const fight = kind === 'game' ? [] : entries.filter(([key]) => BLOCKS[kind].set[key].isFight);
    if (fight.length) {
      const box = el('details', 'maker-rest maker-fight', `<summary>⚔️ ${both('Het gevecht', 'The fight')}</summary>`);
      box.open = isFightOpen;
      box.addEventListener('toggle', () => { isFightOpen = box.open; });
      box.append(...fight.map(([, one]) => one));
      return [...sorted(kind, entries.filter((one) => !fight.includes(one))), box];
    }
    const isFirst = ([key]) => !FIRST[kind] || key === 'pic' || FIRST[kind].includes(key);
    const rest = entries.filter((one) => !isFirst(one));
    if (rest.length < 2) return entries.map(([, one]) => one);
    const box = el('details', 'maker-rest', `<summary>${both('Meer instellingen', 'More settings')}</summary>`);
    box.open = isMoreOpen;
    box.addEventListener('toggle', () => { isMoreOpen = box.open; });
    box.append(...rest.map(([, one]) => one));
    return [...entries.filter(isFirst).map(([, one]) => one), box];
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
    } else if (setting.kind === 'pic') return picField(setting, value, give);
    else if (setting.kind === 'steps') return stepsField(value, give);
    else if (setting.kind === 'who') {
      const input = el('select');
      if (setting.hasNone) input.add(new Option(say(['Niemand: een verteller', 'Nobody: a narrator']), 0, false, value === 0));
      else if (!value) input.add(new Option(say(['Kies wie', 'Choose who']), 0, false, true));
      for (const [one, name] of actors()) input.add(new Option(name, one, false, one === value));
      input.addEventListener('change', () => give(Number(input.value)));
      label.append(input);
    }
    else if (setting.isIcons) {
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
  // ---------- the steps of a short film ----------
  const called = (b) => (b.called && say(b.called)?.trim()) || game.pics.find(({ id: one }) => one === b.pic)?.name.trim() || (b.type === 'decor' && !b.pic && `${say(BLOCKS.decor.set.icon.options[b.icon])} ${say(BLOCKS.decor.name)}`) || (b.type === 'buddy' && say(BLOCKS.buddy.set.look.options[b.look])) || say(BLOCKS[b.type].set.look?.options[b.look] || BLOCKS[b.type].name);
  function actors() { // [id, name]: the player, and everybody else in the world. Two with the same name get a number
    const all = game.blocks.filter((b) => ACTORS.has(b.type)).map((b) => [b.id, called(b)]);
    return [[-1, say(['De speler', 'The player'])], ...all.map(([one, name], i) => { const same = all.filter((other) => other[1] === name); return [one, same.length > 1 ? `${name} ${all.slice(0, i + 1).filter((other) => other[1] === name).length}` : name]; })];
  }
  let openStep = -1;
  let spotFor = null; // { id, i }: you click where this step happens
  function stepsField(value, give) {
    let list = value;
    const [film] = picked;
    const box = el('div', 'maker-steps', `<h3>${both('Wat er gebeurt', 'What happens')}</h3>`);
    const keep = (next, open = openStep) => { list = next; openStep = open; give(next); lastKey = ''; $('maker-panel').dataset.for = ''; showPanel(); };
    const names = new Map(actors());
    const about = (one) => { // in a few words, so you can read the story from the list
      const { icon, name, set } = STEPS[one.does];
      const who = names.get(one.who);
      const text = one.text && say(one.text)?.trim();
      return `${icon} ${text ? `${who ? `${safe(who)}: ` : ''}${safe(text.slice(0, 34))}${text.length > 34 ? '…' : ''}` : `${both(...name)}${set.who && who ? ` (${safe(who)})` : ''}`}`;
    };
    list.forEach((one, i) => {
      const part = el('details', 'maker-step');
      part.open = i === openStep;
      const title = el('summary', '', `<b>${i + 1}</b> <span>${about(one)}</span>`);
      title.addEventListener('click', () => { openStep = part.open ? -1 : i; for (const other of box.querySelectorAll('.maker-step')) if (other !== part) other.open = false; });
      part.append(title);
      const set = (key, next) => { list = list.map((other, n) => (n === i ? { ...other, [key]: next } : other)); give(list); title.lastElementChild.innerHTML = about(list[i]); };
      if ('x' in one) part.append(button(`📍 ${both('Klik in de wereld waar', 'Click in the world where')}`, 'maker-wide', () => {
        openStep = i;
        spotFor = { id: film, i };
        tool = 'spot';
        root.classList.remove('has-panel');
        markTool();
        tell(...(one.does === 'walk' ? ['Klik waar hij heen moet lopen.', 'Click where it should walk to.'] : ['Klik waar de camera heen moet.', 'Click where the camera should go.']));
        soon();
      }));
      for (const [key, setting] of Object.entries(STEPS[one.does].set)) {
        if (key === 'x' || key === 'y' || (key === 'tune' && one.song > 0)) continue;
        const input = field(setting, one[key], (next) => set(key, next));
        input.dataset.step = key;
        part.append(input);
      }
      const row = el('div', 'maker-actions');
      const move = (to) => { const next = [...list]; next.splice(to, 0, ...next.splice(i, 1)); keep(next, to); };
      const up = button(`↑ ${both('Eerder', 'Earlier')}`, '', () => move(i - 1));
      const down = button(`↓ ${both('Later', 'Later')}`, '', () => move(i + 1));
      up.disabled = !i;
      down.disabled = i === list.length - 1;
      row.append(up, down, button(both('Weg', 'Remove'), 'maker-bad', () => keep(list.filter((_, n) => n !== i), -1)));
      part.append(row);
      box.append(part);
    });
    if (list.length >= MAX.steps) return box;
    const more = el('details', 'maker-step-new', `<summary>＋ ${both('Er gebeurt nog iets', 'Something else happens')}</summary>`);
    more.open = !list.length;
    const all = el('div', 'maker-choices');
    for (const [does, { icon, name }] of Object.entries(STEPS)) {
      const one = button(`<i>${icon}</i>${both(...name)}`, 'maker-choice', () => {
        const b = byId(film);
        const last = list.findLast((other) => other.who !== undefined && other.does === does);
        const place_ = b ? { x: Math.min(game.w - 1, b.x + 2), y: Math.min(game.h - 1, b.y + b.h - 1) } : {};
        const fade = does === 'fade' && list.findLast((other) => other.does === 'fade')?.to === 'black' ? { to: 'clear' } : {};
        keep([...list, Blokken.cleanStep({ does, ...place_, ...fade, ...(last ? { who: last.who } : does === 'say' ? { who: -1 } : {}) })], list.length);
        $('maker-panel').querySelector('.maker-step[open]')?.scrollIntoView({ block: 'nearest' });
        coach.look();
      });
      one.dataset.step = does;
      all.append(one);
    }
    more.append(all);
    box.append(more);
    return box;
  }
  function pickSpot({ x, y }) {
    const { id: film, i } = spotFor;
    const b = byId(film);
    setTool('pick');
    if (!b?.steps[i]) return;
    picked = new Set([film]);
    openStep = i;
    change({ ...game, blocks: game.blocks.map((one) => (one === b ? { ...b, steps: b.steps.map((step, n) => (n === i ? { ...step, x, y } : step)) } : one)) });
    if (isPhone()) addEventListener('pointerup', () => setTimeout(() => root.classList.add('has-panel'), 60), { once: true }); // not under your finger: that click would land on it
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

  // The name of the game, how you control it, the background and so on
  function openGame(isName = false) {
    setTool('pick');
    picked = new Set();
    showPanel();
    root.classList.add('has-panel');
    $('maker-panel').scrollTop = 0;
    if (isName) $('maker-panel').querySelector('[data-key="name"] input, input[data-key="name"]')?.focus();
    coach.look();
    soon();
  }
  function aboutGame() {
    const size = el('div', 'maker-size', `<b>${both('Ruimte erbij', 'More room')}</b>`);
    for (const [words, w, h, dx, dy] of [[['Links', 'Left'], 5, 0, 5, 0], [['Rechts', 'Right'], 5, 0, 0, 0], [['Boven', 'Top'], 0, 3, 0, 3], [['Onder', 'Bottom'], 0, 3, 0, 0]]) size.append(button(both(...words), '', () => resize(game.w + w, game.h + h, dx, dy)));
    return [
      el('h2', '', both('Game-instellingen', 'Game settings')),
      ...sorted('game', Object.entries(GAME).filter(([key]) => !HIDDEN[key]?.(game)).map(([key, setting]) => [key, (key === 'w' || key === 'h'
        ? field(setting, game[key], (value) => resize(key === 'w' ? value : game.w, key === 'h' ? value : game.h), { late: true })
        : field(setting, game[key], (value) => { change({ ...game, [key]: value }, `game ${key}`); if (key === 'control') { showBlocks(); showPanel(); } }))])),
      size,
    ];
  }
  function resize(w, h, dx = 0, dy = 0) {
    w = Math.round(Math.max(GAME.w.min, Math.min(GAME.w.max, w)));
    h = Math.round(Math.max(GAME.h.min, Math.min(GAME.h.max, h, Math.floor(MAX.cells / w))));
    if (w === game.w && h === game.h) return void tell('Groter kan niet.', 'It cannot get bigger.');
    const blocks = game.blocks.map((b) => inside(Blokken.shift(b, dx, dy), w, h)).filter(Boolean);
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
    const cast = (b) => (b.type === 'film' && b.steps.some(({ who }) => who > 0 && !ids.has(who)) ? Blokken.mapKind(b, 'who', (one) => (one > 0 && !ids.has(one) ? 0 : one)) : b);
    return { ...game, ...more, blocks: blocks.map(cast), wires: game.wires.filter(([from, to]) => ids.has(from) && ids.has(to)) };
  }

  function fields(blocks) {
    const [first] = blocks;
    const ids = new Set(blocks.map((b) => b.id));
    return sorted(first.type, Object.entries(BLOCKS[first.type].set).filter(([key, setting]) => !HIDDEN[key]?.(first) && (!setting.isFight || isFighting(first)) && (setting.kind !== 'steps' || blocks.length === 1)).map(([key, setting]) => [key, field(setting, first[key], (value) => {
      const more = key === 'look' && first.type === 'portal' ? { use: value === 'door' } : {}; // through a door you do not go by accident
      if (!['text', 'steps'].includes(setting.kind) && !setting.isFight && key !== 'order') (recent[first.type] ||= {})[key] = value;
      change({ ...game, blocks: game.blocks.map((b) => (ids.has(b.id) ? { ...b, [key]: value, ...more } : b)) }, `set ${[...ids]} ${key}`);
      if (setting.kind === 'choice' || setting.kind === 'pic') showPanel();
    })]));
  }
  const ONCE = new Set(['button', 'note', 'zone', 'door']);
  const hasSelf = (one) => game.wires.some(([from, to]) => from === one && to === one);
  const nameWith = (b) => { const text = b.text && say(b.text) ? `: ${say(b.text).slice(0, 18)}` : ''; return `${say(BLOCKS[b.type].name)}${text}`; };
  function aboutBlock(b) {
    const { name, sends, ins } = BLOCKS[b.type];
    const list = [el('h2', '', both(...name)), el('p', '', both(...HELP[b.type])), ...(sends ? [thenButton(b)] : []), ...(hasRoute(b) ? [aboutRoute(b)] : []), ...fields([b])];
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
        const keys = Object.entries(inputs).filter(([key]) => key !== 'vast' || key === wire[2] || Motor.canHold(byId(wire[0]).type, to.type));
        if (keys.length > 1) { // what the power does there
          const choose = el('select');
          for (const [key, words] of keys) choose.add(new Option(say(words), key, false, key === wire[2]));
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
    wires(both('Als dit aan is, dan…', 'When this is on, then…'), game.wires.filter(([from, to]) => from === b.id && to !== b.id), 1);
    wires(both('Dit gebeurt door…', 'This happens because of…'), game.wires.filter(([from, to]) => to === b.id && from !== b.id), 0);
    if (b.type === 'door') { // probably a passage was meant
      const wire = game.wires.find(([from, to]) => from !== to && [from, to].includes(b.id) && byId(from).type === 'door' && byId(to).type === 'door');
      if (wire) list.push(button(both('Maak er een doorgang van', 'Turn them into a passage'), 'maker-wide', () => makeWay(byId(wire[0]), byId(wire[1]))));
    }
    if (!sends && ins) list.push(el('p', 'maker-hint', both('Dit blok kan stroom krijgen. Trek er een draadje naartoe vanaf bijvoorbeeld een knop.', 'This block can get power. Run a wire to it, from a button for example.')));
    return [...list, actions()];
  }
  // ---------- when this happens, then... ----------
  const thenButton = (b) => button(`⚡ ${both('Als dit gebeurt, dan…', 'When this happens, then…')}`, 'maker-wide maker-then-go', () => then(b.id));
  // The easy way to make a wire: you choose what has to happen, and what is needed for that comes by itself
  const WHEN = {
    button: ['Als iemand op de knop drukt, dan…', 'When somebody presses the button, then…'], coin: ['Als je hem pakt, dan…', 'When you take it, then…'], key: ['Als je de sleutel pakt, dan…', 'When you take the key, then…'], heart: ['Als je het hart pakt, dan…', 'When you take the heart, then…'],
    lock: ['Als het slot opengaat, dan…', 'When the lock opens, then…'], door: ['Als de deur opengaat, dan…', 'When the door opens, then…'], note: ['Als de tekst gelezen is, dan…', 'When the text has been read, then…'], zone: ['Als er iemand in dit vak komt, dan…', 'When somebody enters this area, then…'],
    press: ['Als je op de toets drukt, dan…', 'When you press the key, then…'], enemy: ['Als hij verslagen is, dan…', 'When it is beaten, then…'], empty: ['Als alle vijanden weg zijn, dan…', 'When all enemies are gone, then…'], purse: ['Als je genoeg munten hebt, dan…', 'When you have enough coins, then…'],
    counter: ['Als er genoeg geteld is, dan…', 'When enough was counted, then…'], number: ['Als het getal goed is, dan…', 'When the number is right, then…'], timer: ['Als de tijd om is, dan…', 'When the time is up, then…'], check: ['Als je hier langskomt, dan…', 'When you pass this, then…'],
    draw: ['Als er iets getekend is, dan…', 'When something was drawn, then…'],
    ball: ['Als de ballen op zijn, dan…', 'When there are no tries left, then…'], loose: ['Als het breekt, dan…', 'When it breaks, then…'], lift: ['Als de lift aan het eind is, dan…', 'When the lift is at the end, then…'], spring: ['Als iemand erop springt, dan…', 'When somebody jumps on it, then…'],
    portal: ['Als iemand erdoorheen gaat, dan…', 'When somebody goes through it, then…'], crate: ['Als iemand hem duwt, dan…', 'When somebody pushes it, then…'], spikes: ['Als iemand de stekels raakt, dan…', 'When somebody touches the spikes, then…'], start: ['Als het spel begint, dan…', 'When the game begins, then…'], spot: ['Als er een toren staat, dan…', 'When there is a tower, then…'],
  };
  Object.assign(WHEN, { film: ['Als het filmpje om is, dan…', 'When the film is over, then…'], buddy: ['Als je maatje meegaat, dan…', 'When your buddy comes along, then…'], snack: ['Als je het pakt, dan…', 'When you take it, then…'] });
  const PUFF = new Set(['timer', 'random', 'spring', 'portal', 'hero', 'fight']); // only on for a moment: a door needs a memory in between
  // For an enemy that fights in turns, see the block 'fight'
  const ENDS = { won: ['Als je het gevecht wint, dan…', 'When you win the fight, then…'], lost: ['Als je het gevecht verliest, dan…', 'When you lose the fight, then…'], fled: ['Als je wegrent, dan…', 'When you run away, then…'] };
  const hero = (does, set = {}) => ({ type: 'hero', set: { does, ...set } });
  // pick: click something that is there. put: you place it yourself. add: it is invisible, and comes next to this block
  const THEN = {
    open: { icon: '🚪', name: ['Er gaat een deur open', 'A door opens'], pick: (b) => b.type === 'door', input: 'open', orPut: 'door' },
    show: { icon: '💬', name: ['Er komt tekst in beeld', 'A text appears'], add: { type: 'show' } },
    komt: { icon: '✨', name: ['Er verschijnt iets', 'Something appears'], pick: (b) => BLOCKS[b.type].ins?.komt, input: 'komt' },
    weg: { icon: '💨', name: ['Er verdwijnt iets', 'Something disappears'], pick: (b) => BLOCKS[b.type].ins?.weg, input: 'weg' },
    enemy: { icon: '👾', name: ['Er komt een vijand', 'An enemy comes'], put: 'enemy', input: 'komt' },
    film: { icon: '🎬', name: ['Er begint een filmpje', 'A short film begins'], add: { type: 'film' } },
    vecht: { icon: '⚔️', name: ['Er begint een gevecht', 'A fight begins'], pick: (b) => b.type === 'enemy', input: 'vecht', orPut: 'enemy', isFor: () => !isStill() },
    sound: { icon: '🔊', name: ['Je hoort een geluid', 'You hear a sound'], add: { type: 'sound' } },
    pay: { icon: '🪙', name: ['Je krijgt munten', 'You get coins'], add: { type: 'pay' } },
    number: { icon: '🧮', name: ['Een getal verandert, zoals punten', 'A number changes, like points'], isNumber: true },
    heal: { icon: '❤️', name: ['Je krijgt een leven', 'You get a life'], add: hero('heal') },
    hurt: { icon: '💥', name: ['Je raakt een leven kwijt', 'You lose a life'], add: hero('hurt') },
    pace: { icon: '👟', name: ['Je loopt sneller', 'You walk faster'], add: hero('pace', { seconds: 5 }) },
    high: { icon: '🦘', name: ['Je springt hoger', 'You jump higher'], add: hero('high', { seconds: 5 }), isFor: () => game.control === 'jump' },
    fly: { icon: '🪽', name: ['Je kunt even vliegen', 'You can fly for a while'], add: hero('fly', { seconds: 5 }), isFor: () => game.control === 'jump' },
    size: { icon: '🔍', name: ['Je wordt groter of kleiner', 'You get bigger or smaller'], add: hero('size', { seconds: 5, pace: 0.5 }), isFor: () => ['jump', 'walk'].includes(game.control) },
    shoot: { icon: '🔥', name: ['Je schiet', 'You shoot'], add: hero('shoot') },
    push: { icon: '🚀', name: ['Je krijgt een duw', 'You get a push'], add: hero('push') },
    move: { icon: '📍', name: ['Je staat ineens ergens anders', 'You are suddenly somewhere else'], put: 'hero', set: { does: 'move' }, input: 'aan' },
    vast: { icon: '🧲', name: ['Er beweegt iets met hem mee', 'Something moves along with it'], pick: (b, from) => Motor.canHold(from.type, b.type), input: 'vast', isFor: (b) => Motor.CARRIERS.has(b.type) },
    timer: { icon: '⏰', name: ['Eerst even wachten, en dan…', 'First wait a moment, and then…'], add: { type: 'timer', input: 'start' }, isChain: true },
    win: { icon: '🏆', name: ['Je hebt gewonnen', 'You win'], add: { type: 'win' }, isQuiet: true },
    lose: { icon: '💔', name: ['Je hebt verloren', 'You lose'], add: { type: 'lose' }, isQuiet: true },
    other: { icon: '🔌', name: ['Iets anders: trek zelf een draadje', 'Something else: run a wire yourself'] },
  };
  const NO_WALK = new Set(['heal', 'hurt', 'pace', 'high', 'fly', 'size', 'push', 'move', 'shoot']);
  const safe = (text) => text.replace(/[&<>"']/g, (one) => `&#${one.charCodeAt(0)};`); // this text can be made by somebody else
  async function then(from) {
    const b = byId(from);
    if (!b) return;
    const list = Object.entries(THEN).filter(([key, { isFor }]) => !(isFor && !isFor(b)) && !(isStill() && NO_WALK.has(key)));
    const ends = isFighting(b) ? Object.entries(ENDS).filter(([how]) => !(how === 'won' && b.type === 'enemy') && !(how === 'fled' && b.flee === 'no')) : []; // of one enemy, won is what is above it
    const which = await ask(both(...(ENDS[b.type === 'fight' && b.how] || WHEN[b.type] || ['Als dit aan is, dan…', 'When this is on, then…'])), [], [...list.map(([key, { icon, name }]) => [key, `<i>${icon}</i>${both(...name)}`, 'maker-choice']), ...ends.map(([how, words]) => [`fight ${how}`, both(...words), 'maker-row']), [null, both('Sluiten', 'Close'), 'maker-link']]);
    if (!which) return 'closed';
    if (which.startsWith('fight ')) { // a block in between, and then the same question about that
      const how = which.slice(6);
      const there = game.wires.find(([one, to]) => one === from && byId(to).type === 'fight' && byId(to).how === how)?.[1];
      const made = there ?? addNear(b, { type: 'fight', input: 'van', set: { how } });
      if (made && (await then(made)) === 'closed' && !there) undo();
      return;
    }
    const what = THEN[which];
    root.classList.remove('has-panel');
    if (which === 'other') {
      setTool('wire');
      wireFrom = from;
      tell('Klik op het blok waar iets mee moet gebeuren.', 'Click the block that something should happen to.');
      return soon();
    }
    if (what.isNumber) return thenNumber(from);
    if (what.add) {
      const made = addNear(b, what.add);
      if (!made) return;
      if (what.isQuiet) { picked = new Set([from]); showPanel(); return void guide('Klaar!', 'Done!'); }
      if (what.isChain) { guide('Er staat nu een wekker bij. Wat moet er daarna gebeuren?', 'There is a timer now. What should happen after that?'); return then(made); }
      return finishThen(made);
    }
    const targets = what.pick ? game.blocks.filter((one) => one.id !== from && what.pick(one, b)) : [];
    if (what.pick && (targets.length || !what.orPut)) {
      if (!targets.length) return void tell('Daar is nog niks voor. Zet eerst iets neer.', 'There is nothing for that yet. Place something first.');
      setTool('wire');
      wireFrom = from;
      goal = { from, input: what.input, isGood: (one) => what.pick(one, b) };
      guide(...{ vecht: ['Klik op de vijand waar je tegen vecht.', 'Click the enemy you fight.'], open: ['Klik op de deur die open moet.', 'Click the door that has to open.'], komt: ['Klik op wat er moet verschijnen. Tot die tijd is het er niet.', 'Click what should appear. Until then it is not there.'], weg: ['Klik op wat er moet verdwijnen.', 'Click what should disappear.'], vast: ['Klik op wat er mee moet bewegen.', 'Click what should move along.'] }[what.input]);
    } else {
      setTool('put', what.put || what.orPut);
      goal = { from, input: what.input, set: what.set };
      guide(...{ door: ['Klik waar de deur moet komen.', 'Click where the door should go.'], enemy: ['Klik waar de vijand moet verschijnen.', 'Click where the enemy should appear.'], hero: ['Klik waar de speler terecht moet komen.', 'Click where the player should end up.'] }[what.put || what.orPut]);
    }
    soon();
    coach.look();
  }
  async function thenNumber(from) {
    const all = game.blocks.filter((b) => b.type === 'number');
    const which = all.length ? await ask(both('Welk getal?', 'Which number?'), [], [...all.map((b) => [b.id, safe(nameWith(b)), 'maker-row']), [0, both('+ Een nieuw getal', '+ A new number'), 'maker-row']]) : 0;
    if (which === null) return;
    const way = await ask(both('Wat gebeurt ermee?', 'What happens to it?'), [], [['plus', both('Er komt iets bij', 'It goes up'), 'maker-row'], ['min', both('Er gaat iets af', 'It goes down'), 'maker-row'], ['reset', both('Het gaat terug naar het begin', 'It goes back to the beginning'), 'maker-row']]);
    if (!way) return;
    if (which) { link(from, which, way); return finishThen(which); }
    const used = new Set(all.map(({ nr }) => nr));
    const nr = Array.from({ length: 20 }, (_, i) => i + 1).find((one) => !used.has(one));
    if (!nr) return void tell('Meer dan twintig getallen kan niet.', 'No more than twenty numbers.');
    const made = addNear(byId(from), { type: 'number', input: way, set: { nr, text: ['Punten', 'Points'] } });
    if (made) finishThen(made);
  }
  // Now you can fill in the rest of it
  function finishThen(made) {
    setTool('pick');
    picked = new Set([made]);
    showPanel();
    root.classList.add('has-panel');
    const input = $('maker-panel').querySelector('.maker-text input, .maker-text textarea, input[type="number"]');
    if (input && !isPhone()) { input.focus(); input.select(); }
    guide('Klaar! Hier stel je de rest in.', 'Done! Here you set the rest.');
    soon();
  }
  // An invisible block with a wire from b, on a free cell close to it
  function addNear(b, { type: kind, set = {}, input = 'aan' }) {
    if (game.blocks.length >= MAX.blocks || game.wires.length >= MAX.wires) { tell('Er past niks meer bij.', 'There is no room for more.'); return null; }
    const made = nextId();
    change({ ...game, blocks: [...game.blocks, { id: made, type: kind, ...freeNear(b), w: 1, h: 1, ...Blokken.fresh(kind), ...set }], wires: [...game.wires, [b.id, made, input]] });
    return made;
  }
  function freeNear(b, blocks = game.blocks) {
    const cells = [];
    for (let y = Math.max(0, b.y - 9); y < Math.min(game.h, b.y + b.h + 9); y += 1) for (let x = Math.max(0, b.x - 9); x < Math.min(game.w, b.x + b.w + 9); x += 1) cells.push({ x, y, far: Math.abs(x - b.x - b.w / 2 + 0.5) + Math.abs(y - b.y + 2) });
    cells.sort((one, other) => one.far - other.far);
    const isFree = (list) => ({ x, y }) => !list.some((one) => x >= one.x && y >= one.y && x < one.x + one.w && y < one.y + one.h);
    const { x, y } = cells.find(isFree(blocks)) || cells.find(isFree(blocks.filter((one) => !isCell(one)))) || cells[0];
    return { x, y };
  }
  // A wire, with what it takes to do what you expect of it
  function link(from, to, input) {
    const [a, b] = [byId(from), byId(to)];
    if (!a || !b) return;
    let { blocks, wires } = game;
    const isThere = (one, other, name) => wires.some((wire) => wire[0] === one && wire[1] === other && wire[2] === name);
    const words = [];
    if (input === 'open' && b.type === 'door') {
      if (b.touch) blocks = blocks.map((one) => (one === b ? { ...b, touch: false } : one));
      if (a.type === 'button' && a.mode === 'hold' && !isStill() && !wires.some((wire) => wire[0] === from)) {
        blocks = blocks.map((one) => (one === a ? { ...a, mode: 'once' } : one));
        words.push(['De knop blijft ingedrukt, dus de deur blijft open. Bij de knop kun je dat veranderen.', 'The button stays pressed, so the door stays open. You can change that at the button.']);
      }
      if (PUFF.has(a.type)) {
        let memory = wires.find((wire) => wire[0] === from && byId(wire[1])?.type === 'memory')?.[1];
        if (!memory) {
          memory = nextId();
          blocks = [...blocks, { id: memory, type: 'memory', ...freeNear(a, blocks), w: 1, h: 1, ...Blokken.fresh('memory') }];
          wires = [...wires, [from, memory, 'aan']];
        }
        from = memory;
        words.push(['Er zit een geheugen tussen: dat onthoudt dat de deur open moet blijven.', 'There is a memory in between: it remembers that the door has to stay open.']);
      }
    }
    if (isThere(from, to, input)) return void tell('Dat zit al vast.', 'That is connected already.');
    if (wires.length >= MAX.wires) return void tell('Meer draadjes kan niet.', 'No more wires.');
    const old = isThere(from, to, 'weg') && input === 'komt';
    change({ ...game, blocks, wires: [...(old ? wires.filter((wire) => !(wire[0] === from && wire[1] === to && wire[2] === 'weg')) : wires), [from, to, input]] });
    guide(...(words.at(-1) || ['Klaar! Druk op Proberen om het te zien.', 'Done! Press Try it to see it.']));
  }
  // You clicked or placed what the wire should go to
  function reach(to) {
    const { from, input } = goal;
    setTool('pick');
    link(from, to, input);
    picked = new Set([from]);
    showPanel();
    soon();
    coach.look();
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
    guide('Klik de punten achter elkaar aan. Klaar? Druk op Esc.', 'Click the points one after another. Done? Press Esc.');
  }
  function endRoute() {
    const mine = routeFor;
    setTool('pick');
    picked = new Set(byId(mine) ? [mine] : []);
    showPanel();
    soon();
  }
  const hasRoute = (b) => b.act === 'path' || b.type === 'racer';
  function aboutRoute(b) {
    const many = pointsOf(b.route).length;
    const others = game.blocks.filter((one) => one !== b && hasRoute(one) && one.route === b.route).length;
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
    const kit = kitOf(type);
    const { name } = kit || BLOCKS[type];
    const last = [...picked].map(byId);
    const how = kit ? ['Klik waar het moet komen.', 'Click where it should go.'] : WIDE.has(type) ? ['Klik, of sleep om hem groter te maken.', 'Click, or drag to make it bigger.'] : ['Klik, of sleep voor een hele rij.', 'Click, or drag for a whole row.'];
    return [el('h2', '', both(...name)), el('p', '', both(...(kit ? kit.help : HELP[type]))), el('p', 'maker-hint', both(...how)), ...(kit?.isMine ? [aboutThing(type.slice(5))] : []),
      ...(last.length && !kit ? [el('h3', '', both('Wat je net neerzette', 'What you just placed')), ...(last.length === 1 && BLOCKS[last[0].type].sends ? [thenButton(last[0])] : []), ...(last.length === 1 && hasRoute(last[0]) ? [aboutRoute(last[0])] : []), ...fields(last), actions()] : [])];
  }
  function actions() {
    const row = el('div', 'maker-actions');
    row.append(button(both('Dubbel', 'Duplicate'), '', duplicate), button(both('Naar voren', 'To front'), '', () => order(true)), button(both('Naar achteren', 'To back'), '', () => order(false)), button(both('Weghalen', 'Remove'), 'maker-bad', remove), button(`🧰 ${both('Bewaren voor andere games', 'Keep for other games')}`, 'maker-keep', keepThing));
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
  const copied = () => { const blocks = game.blocks.filter((b) => picked.has(b.id)); return { blocks, wires: game.wires.filter(([from, to]) => picked.has(from) && picked.has(to)), pics: game.pics, songs: game.songs, session }; };
  const shifted = ({ blocks, wires, ...more }, dx, dy) => ({ ...more, blocks: blocks.map((b) => Blokken.shift(b, dx, dy)), wires });
  // Adds blocks with their wires, with new numbers. There is only one start
  // From another game (pasted, or one of your things) it brings its pictures and sounds
  function insert({ blocks, wires, ...from }) {
    let more = {};
    if (from.pics && from.session !== session) {
      try { ({ blocks, wires, ...more } = SpelSpullen.fit(game, { ...from, blocks, wires })); } catch (problem) {
        return void (problem.message === 'pic' ? tell('Er passen geen plaatjes meer bij in deze game.', 'There is no room for more pictures in this game.') : tell('Er past geen muziek of geluid meer bij in deze game.', 'There is no room for more music or sounds in this game.'));
      }
    }
    if (game.blocks.length + blocks.length > MAX.blocks) return void tell(`Meer dan ${MAX.blocks} blokken kan niet.`, `No more than ${MAX.blocks} blocks.`);
    let number = nextId();
    const names = new Map();
    const isStarted = game.blocks.some((b) => b.type === 'start');
    const fresh = blocks.filter((b) => b.type !== 'start' || !isStarted).map((b) => inside(b)).filter(Boolean).map((b) => { names.set(b.id, number); return { ...b, id: number++ }; })
      .map((b) => (b.type === 'film' ? Blokken.mapKind(b, 'who', (one) => (one > 0 ? names.get(one) ?? (from.session === session ? one : 0) : one)) : b));
    if (!fresh.length) return;
    picked = new Set(fresh.map((b) => b.id));
    change({ ...game, ...more, blocks: [...game.blocks, ...fresh], wires: [...game.wires, ...wires.filter(([from, to]) => names.has(from) && names.has(to)).map(([from, to, input]) => [names.get(from), names.get(to), input])].slice(0, MAX.wires) });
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
    change({ ...game, blocks: game.blocks.map((b) => (picked.has(b.id) ? Blokken.shift(b, dx, dy) : b)) }, `nudge ${[...picked]}`);
  }

  const settings = () => ({ ...Blokken.fresh(type), ...recent[type], ...goal?.set });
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
    if (!fresh.length) return;
    const before = game;
    insert({ blocks: fresh, wires: [] });
    if (goal && game !== before) reach([...picked][0]);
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
    const canHold = Motor.canHold(a.type, b.type);
    const main = ins.filter(([key]) => !['weg', 'komt', 'vast'].includes(key));
    const input = main.length < 2 && !canHold ? (main[0] || ['weg'])[0] : await ask(both(`Wat moet er gebeuren met: ${BLOCKS[b.type].name[0]}?`, `What should happen to: ${BLOCKS[b.type].name[1]}?`), [], ins.filter(([key]) => key !== 'vast' || canHold).map(([key, words]) => [key, both(...words), 'maker-row']));
    if (!input) return;
    if (game.wires.some((wire) => wire[0] === from && wire[1] === to && wire[2] === input)) return void tell('Dat draadje is er al.', 'That wire is there already.');
    if (game.wires.length >= MAX.wires) return void tell('Meer draadjes kan niet.', 'No more wires.');
    const isDoor = b.type === 'door' && b.touch; // a door with a wire is for a puzzle: it should not open by itself as well
    change({ ...game, blocks: isDoor ? game.blocks.map((one) => (one === b ? { ...b, touch: false } : one)) : game.blocks, wires: [...game.wires, [from, to, input]] });
    if (input === 'weg') guide('Komt er stroom, dan verdwijnt dit blok. Bij het draadje kun je ook Tevoorschijn kiezen.', 'When power comes, this block disappears. At the wire you can also choose Appear.');
    else if (!isDoor && main.length < ins.length) guide('Vast. Moet het blok juist verdwijnen? Of pas verschijnen? Klik het aan en kies dat bij het draadje.', 'Connected. Should the block disappear instead? Or only appear then? Click it and choose that at the wire.');
    if (isDoor) guide('De deur gaat nu open met stroom, en niet meer vanzelf. Dat kun je bij de deur weer aanvinken.', 'The door now opens with power, and no longer by itself. You can tick that again at the door.');
  }

  // ---------- what is under the mouse ----------
  // A small block before a big one, a thing before the ground, and otherwise the one on top
  // For a wire: a block that can have one goes before what lies on top of it, like a point of a route
  const hitWire = (at, end) => hit(at, (one) => BLOCKS[one.type][end]) || hit(at, (one) => !isCell(one));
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
    if (tool === 'spot') return pickSpot(cell);
    if (tool === 'put') drag = { kind: 'put', from: cell, to: cell, cells: [cell] };
    else if (tool === 'gum') drag = { kind: 'gum', from: cell, to: cell, at };
    else if (tool === 'from') { tryIt({ x: cell.x + 0.5, y: cell.y + 0.5 }); setTool('pick'); }
    else if (tool === 'wire') {
      const b = goal ? hit(at, (one) => one.id !== goal.from && goal.isGood(one)) : hitWire(at, wireFrom === null ? 'sends' : 'ins');
      if (goal) { if (b) reach(b.id); else tell('Dat kan hier niet. Klik op iets met een groene rand, of druk op Kiezen om te stoppen.', 'That does not work here. Click something with a green outline, or press Select to stop.'); }
      else if (wireFrom !== null) { if (b) { const from = wireFrom; wireFrom = null; connect(from, b.id); } else wireFrom = null; }
      else if (b && !BLOCKS[b.type].sends) tell(`${BLOCKS[b.type].name[0]} kan geen stroom geven, alleen krijgen. Begin bij het blok dat stroom geeft.`, `${BLOCKS[b.type].name[1]} cannot give power, only get it. Begin at the block that gives power.`);
      else if (b) { wireFrom = b.id; drag = { kind: 'wire', from: b.id, at }; }
    } else {
      const handle = handleAt(at, isTouch ? 22 : 9);
      const b = hit(at);
      if (handle) drag = { kind: 'size', b: handle.b, side: handle.side, rect: handle.b, at };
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
      const kit = kitOf(type);
      if (kit && (kit.w > game.w || kit.h > game.h)) tell('Dit is groter dan je wereld. Maak eerst meer ruimte, bij Game-instellingen.', 'This is bigger than your world. Make more room first, in Game settings.');
      else if (kit) {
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
      if (done.dx || done.dy) change({ ...game, blocks: game.blocks.map((b) => (picked.has(b.id) ? Blokken.shift(b, done.dx, done.dy) : b)) });
      else if (picked.size > 1) { picked = new Set([done.one]); showPanel(); }
    } else if (done.kind === 'size' && Math.hypot(at.px - done.at.px, at.py - done.at.py) < 6) { // a tap: you meant the block that is there
      const b = hit(at);
      if (b && !isCell(b) && !picked.has(b.id)) { picked = new Set([b.id]); showPanel(); }
    } else if (done.kind === 'size') change({ ...game, blocks: game.blocks.map((b) => (b.id === done.b.id ? { ...b, x: done.rect.x, y: done.rect.y, w: done.rect.w, h: done.rect.h } : b)) });
    else if (done.kind === 'wire') {
      const b = hitWire(at, 'ins');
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
    const isTaught = Boolean(coach.now().lesson);
    const [left, right] = high < 300 && wide > 700 && isTaught ? [318, 144] : [15, 15]; // a phone on its side: next to the buttons
    const [top, bottom] = high < 300 ? [2, 2] : [isTaught ? 205 : 60, 60]; // a phone on its side has no room to spare, and the coach needs some
    view.zoom = limit(Math.min((wide - left - right) / game.w, (high - top - bottom) / game.h));
    view.x = (game.w - (wide + left - right) / view.zoom) / 2;
    view.y = (game.h - (high + top - bottom) / view.zoom) / 2;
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
    if (drag?.kind === 'move' && (drag.dx || drag.dy)) shown = Motor.preview({ ...game, blocks: game.blocks.map((b) => (picked.has(b.id) ? Blokken.shift(b, drag.dx, drag.dy) : b)) });
    if (drag?.kind === 'size') shown = Motor.preview({ ...game, blocks: game.blocks.map((b) => (b.id === drag.b.id ? { ...b, x: drag.rect.x, y: drag.rect.y, w: drag.rect.w, h: drag.rect.h } : b)) });
    SpelBeeld.draw(c, shown, { width, height, ratio, time: 1, parts, avatar, camera: { scale: view.zoom / U, x: view.x, y: view.y }, isPlan: true, hasPlayer: game.blocks.some((b) => b.type === 'start'), picked });
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    const X = (x) => (x - view.x) * view.zoom;
    const Y = (y) => (y - view.y) * view.zoom;
    const frame = ({ x, y, w, h }, color, wide = 2, dash = []) => { c.setLineDash(dash); c.lineWidth = wide + 2; c.strokeStyle = '#1c1230'; c.strokeRect(X(x), Y(y), w * view.zoom, h * view.zoom); c.lineWidth = wide; c.strokeStyle = color; c.strokeRect(X(x), Y(y), w * view.zoom, h * view.zoom); c.setLineDash([]); };
    for (const [x, y, w, h] of coach.targets()) { c.fillStyle = '#ffe14d66'; c.fillRect(X(x), Y(y), w * view.zoom, h * view.zoom); frame({ x, y, w, h }, '#ffe14d', 3, [7, 5]); }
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
    if (tool === 'wire') for (const b of game.blocks) if (b.id !== wireFrom && (goal ? goal.isGood(b) : wireFrom === null ? BLOCKS[b.type].sends : BLOCKS[b.type].ins)) frame(b, wireFrom === null ? '#ffe14d' : '#7dff9b');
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
      const kit = kitOf(type);
      const isBig = drag && !kit && WIDE.has(type) && drag.cells.length > 1;
      const rects = isBig ? [rectOf(drag.from, drag.to)] : drag && !kit && !WIDE.has(type) && type !== 'path' ? drag.cells.map((cell) => oneRect(cell, sizeOf(type))) : [oneRect(drag?.to || over, kit ? [kit.w, kit.h] : sizeOf(type))];
      for (const rect of rects) { c.fillStyle = '#ffffff4d'; c.fillRect(X(rect.x), Y(rect.y), rect.w * view.zoom, rect.h * view.zoom); frame(rect, '#ffffff', 2, [6, 5]); }
      if (isBig) label(c, `${rects[0].w} × ${rects[0].h}`, X(rects[0].x + rects[0].w / 2), Y(rects[0].y) - 14);
    }
    if (tool === 'spot' && over) { c.fillStyle = '#ffe14d66'; c.fillRect(X(over.x), Y(over.y), view.zoom, view.zoom); frame({ ...over, w: 1, h: 1 }, '#ffe14d', 2); }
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

  // The lessons of spel-cursus.js. Which ones you finished is kept in this browser
  const learned = () => { try { return new Set(JSON.parse(store.get('spelcursus')) || []); } catch { return new Set(); } };
  const coach = Coach({
    root, field: $('maker-field'), el, button, both, choices: THEN,
    world: {
      isSide,
      screen(x, y) { const box = canvas.getBoundingClientRect(); return [(x - view.x) * view.zoom + box.left, (y - view.y) * view.zoom + box.top]; },
      // Where you can click this block, when something else lies on top of it
      of(b) {
        const spots = [[b.x + b.w / 2, b.y + b.h / 2]];
        for (let y = b.y; y < b.y + b.h; y += 1) for (let x = b.x; x < b.x + b.w; x += 1) spots.push([x + 0.5, y + 0.5]);
        return spots.find(([x, y]) => hit({ x, y }) === b) || spots[0];
      },
      isFree(x, y) { return !hit({ x: x + 0.5, y: y + 0.5 }) && document.elementFromPoint(...this.screen(x + 0.5, y + 0.5)) === canvas; },
      icon(picture, name) { Spellendoos.ready.then(() => SpelBeeld.icon(picture, name, game.control, parts, avatar)).catch(() => {}); },
    }, redraw: () => soon(),
    now: () => ({ game, tool, type, picked: [...picked], goal, routeFor, isPhone: isPhone(), hasPanel: root.classList.contains('has-panel') }),
    onEnd({ id: one }) { store.set('spelcursus', JSON.stringify([...learned().add(one)])); showCourse(); },
    async onNext(lesson) { await keep(); guided(lesson); },
  });

  // ---------- opening, trying and leaving ----------
  function open(one, saved = null, lesson = null) {
    game = Blokken.clean(one);
    session += 1;
    for (const set of Object.values(recent)) for (const key of Object.keys(set)) if (/^(pic|sfx|song|me|arena)/.test(key)) delete set[key]; // those were of the other game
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
    search.value = '';
    showBlocks();
    sift();
    coach.stop();
    begin(); // after the blocks: they take room too on a phone
    refresh();
    canvas.focus({ preventScroll: true });
    if (lesson) { store.set('spelmaker-alles', store.get('spelmaker-alles') ?? (store.get('spelmaker-uitleg') ? '1' : '0')); store.set('spelmaker-uitleg', '1'); sift(); coach.start(lesson); fit(); } else if (!store.get('spelmaker-uitleg')) help();
  }
  const nextLesson = () => Cursus.lessons.find((one) => !learned().has(one.id)) || Cursus.lessons[0];
  const guided = (lesson = nextLesson()) => open(lesson.make(), null, lesson);
  function tryIt(from = null) {
    const isMine = id || keepTimer; // you changed something, or kept it before
    keep();
    root.hidden = true;
    Spellendoos.play(game, { from, back: () => { root.hidden = false; soon(); canvas.focus({ preventScroll: true }); coach.look('tried'); } });
    if (isMine && !problems.length) Spellendoos.prize('spelmaker', '🏗️', 'Spelmaker', 'Game maker');
  }
  async function leave() {
    coach.stop();
    await keep();
    root.hidden = true;
    history.replaceState(null, '', location.pathname + location.search);
    $('menu').hidden = false;
    await showMine();
    ($('mine').querySelector('button') || $('new').querySelector('button'))?.focus({ preventScroll: true });
  }
  const fileName = (one) => nameOf(one).replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 60) || 'game';
  async function help() {
    store.set('spelmaker-alles', store.get('spelmaker-alles') ?? (store.get('spelmaker-uitleg') ? '1' : '0')); // new here: only the easy blocks first
    store.set('spelmaker-uitleg', '1');
    sift();
    const lines = [
      ['<b>Blokken.</b> Kies er een en klik in de wereld, of sleep om hem groter te maken.', '<b>Blocks.</b> Choose one and click in the world, or drag to make it bigger.'],
      ['<b>Veranderen.</b> Klik met Kiezen op een blok. Je kunt hem slepen, en bij de instellingen zie je alles wat hij kan.', '<b>Changing.</b> Click a block with Select. You can drag it, and the settings show everything it can do.'],
      ['<b>Als dit gebeurt, dan…</b> Klik op een knop, munt of vijand, en kies wat er dan moet gebeuren. Er komt vanzelf een draadje.', '<b>When this happens, then…</b> Click a button, coin or enemy, and choose what should happen. The wire comes by itself.'],
      ['<b>Zelf tekenen.</b> Bij bijna elk blok kun je een eigen plaatje maken.', '<b>Draw it yourself.</b> Almost every block can have your own picture.'],
      ['<b>Proberen.</b> Dat kan altijd, met de knop rechtsboven. Met Speel vanaf hier begin je op een andere plek.', '<b>Trying.</b> You always can, with the button at the top right. Play from here begins on another spot.'],
      ['<b>Kant-en-klaar.</b> Onderaan de blokken staan stukken waarvan de draadjes al vastzitten. Handig om te zien hoe iets werkt.', '<b>Ready-made.</b> At the end of the blocks are pieces with their wires in place. Handy to see how something works.'],
      ['<b>Opnieuw gebruiken.</b> Iets moois gemaakt? Klik het aan en kies Bewaren voor andere games.', '<b>Use it again.</b> Made something nice? Click it and choose Keep for other games.'],
      ['<b>Bewaren</b> gaat vanzelf, in deze browser. Iets fout gedaan? Ctrl+Z, of het pijltje bovenin.', '<b>Saving</b> goes by itself, in this browser. A mistake? Ctrl+Z, or the arrow at the top.'],
    ];
    const which = await ask(both('Zo maak je een game', 'How to make a game'), lines.map((words) => el('p', '', both(...words))), [['guided', both('Leer het stap voor stap', 'Learn it step by step'), 'pixel-button'], [null, both('Ik ga zelf aan de slag', 'I will start by myself'), 'maker-row']]);
    if (which === 'guided') { await keep(); guided(); }
  }
  for (const [name, action] of Object.entries({ back: leave, game: () => openGame(), name: () => openGame(true), undo, redo, tips: showProblems, sound: () => openSounds(), help, then: () => then([...picked][0]), try: () => tryIt(), share: () => SpelPost.share(game, fileName(game)), set: () => { root.classList.toggle('has-panel'); coach.look(); } })) $(`maker-${name}`).addEventListener('click', action);
  for (const one of root.querySelectorAll('[data-tool]')) one.addEventListener('click', () => { setTool(one.dataset.tool); if (isPhone()) root.classList.remove('has-panel'); });
  for (const one of root.querySelectorAll('[data-zoom]')) one.addEventListener('click', () => { if (one.dataset.zoom === 'fit') fit(); else zoomBy(Number(one.dataset.zoom)); });

  // ---------- the menu ----------
  function showCourse() {
    const done = learned();
    const following = nextLesson();
    $('course').replaceChildren(...Cursus.levels.map(({ name, about, lessons }, i) => {
      const li = el('li', '', `<h3>${'⭐'.repeat(i + 1)} ${both(...name)}</h3><p>${both(...about)}</p>`);
      li.append(...lessons.map((one) => {
        const isDone = done.has(one.id);
        const go = button(`<b>${isDone ? '✓ ' : ''}${both(...one.name)}</b><small>${both(...one.about)}</small>`, one === following ? 'is-next' : '', () => guided(one));
        if (isDone) go.setAttribute('aria-label', `${say(one.name)} (${say(['gedaan', 'done'])})`);
        return go;
      }));
      return li;
    }));
  }
  showCourse();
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
  loadThings();
  const [, asked] = location.hash.match(/^#maken-([\w-]+)$/) || []; // a refresh goes on where you were
  if (asked) SpelBewaar.get(asked).then((one) => { if (one) open(one.game, asked); }).catch(() => {});

  return { open, showMine, takeThing, now: () => ({ game, picked: [...picked], view, tool, id, coach: coach.now() }) }; // now() is to look at in the console
})();
