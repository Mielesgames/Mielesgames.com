// The window of the editor where you make music and sounds. How they sound is in muziek.js.
//
//   const window_ = SpelMuziek({ songs, change, remove, undo, uses, isMusic, setMusic, el })   once, by spel-maker.js
//   window_.open(id)          // looks at that one
//   await window_.open('new') // asks what kind first. Gives back the id of what was open last, or null
//
// Music is a grid: a row is a note, a column a moment. Every instrument is a layer, and you see the others pale behind it.
window.SpelMuziek = ({ songs, change, remove, undo, uses, isMusic, setMusic, el }) => {
  const { both, button, store } = Spellendoos;
  const { say } = SpelBeeld;
  const { LAYERS, DRUMS, SCALES, SHAPES, EFFECTS, MOODS, BAR, BARS, LOW, HIGH, MAX } = Muziek;
  const dialog = el('dialog', 'maker-dialog maker-music');
  dialog.id = 'maker-music';
  const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const LEFT = 58; // where the names of the notes are

  let id = null; // what you are working on
  let isNew = false; // choosing what to make
  let layer = 'beep';
  let page = 0;
  let player = null;
  let drag = null;
  let only = null; // the instrument that you hear alone
  let hasMixer = false;
  let cursor = null; // { step, row }: for the keys
  let canvas = null;
  let rows = [];
  let size = { cell: 20, row: 20 };
  const now = () => songs().find((one) => one.id === id) || null;
  const iconOf = (song) => (song.kind === 'effect' ? '🔊' : '🎵');
  const nameOf = (song) => song.name.trim() || say(song.kind === 'effect' ? ['Geluid zonder naam', 'Nameless sound'] : ['Muziek zonder naam', 'Nameless music']);

  // ---------- changing ----------
  function set(more, key = '') {
    const song = Muziek.cleanSong({ ...now(), ...more });
    change(songs().map((one) => (one.id === id ? song : one)), key && `song ${id} ${key}`);
    if (song.kind === 'music') player?.update(song);
  }
  function make(more, name) {
    if (songs().length >= MAX.songs) return;
    id = songs().reduce((most, one) => Math.max(most, one.id), 0) + 1;
    isNew = false;
    page = 0;
    stop();
    change([...songs(), Muziek.cleanSong({ id, name, ...more })]);
    layer = more.kind === 'music' ? Object.keys(LAYERS).find((one) => more.layers?.[one]?.length) || 'beep' : layer;
    show();
    if (more.kind === 'effect') start();
  }

  // ---------- hearing it ----------
  function start() {
    Muziek.wake();
    player?.stop();
    const song = now();
    player = Muziek.play(song, { loop: song.kind === 'music' });
    player?.solo?.(only);
    mark();
    if (song.kind === 'music') requestAnimationFrame(follow);
  }
  function stop() { player?.stop(); player = null; mark(); light(); }
  function mark() {
    const one = dialog.querySelector('.music-play');
    if (one) one.innerHTML = player && now()?.kind === 'music' ? `⏹ ${both('Stop', 'Stop')}` : `▶ ${both('Afspelen', 'Play')}`;
  }
  function follow() {
    if (!player?.isPlaying() || !dialog.open) return;
    const at = Math.floor(player.step() / (perPage() * BAR));
    if (at !== page && !drag) { page = at; markPage(); }
    draw();
    light();
    requestAnimationFrame(follow);
  }

  // ---------- the window ----------
  function show() {
    const song = now();
    if (!song) isNew = true;
    const close = button('✕', 'maker-close', () => dialog.close());
    close.setAttribute('aria-label', 'Sluiten / Close');
    const list = el('div', 'music-list');
    for (const one of songs()) {
      const row = button('', '', () => { id = one.id; isNew = false; page = 0; stop(); show(); if (one.kind === 'effect') start(); });
      row.textContent = `${iconOf(one)} ${nameOf(one)}`;
      row.setAttribute('aria-pressed', !isNew && one.id === id);
      list.append(row);
    }
    const add = button(both('+ Nieuw', '+ New'), 'music-new', () => { isNew = true; stop(); show(); });
    add.setAttribute('aria-pressed', isNew);
    add.disabled = songs().length >= MAX.songs;
    list.append(add);
    const body = el('div', 'music-body');
    canvas = null;
    body.append(...(isNew ? choices() : song.kind === 'effect' ? effectParts(song) : musicParts(song)));
    dialog.replaceChildren(close, el('h2', '', both('Muziek en geluid', 'Music and sound')), list, body);
    mark();
    if (canvas) { fit(); draw(); }
  }
  function choices() {
    const music = el('div', 'music-row');
    const begin = (mood) => { const song = Muziek.compose(mood); make(song, say(MOODS[song.mood].name)); start(); };
    music.append(button(both('Leeg beginnen', 'Start empty'), '', () => make({ kind: 'music' }, '')), button(`🎲 ${both('Verras me', 'Surprise me')}`, '', () => begin()), ...Object.entries(MOODS).map(([mood, { name }]) => button(both(...name), '', () => begin(mood))));
    const effects = el('div', 'music-row');
    effects.append(...Object.values(EFFECTS).map(({ name, ...rest }) => button(both(...name), '', () => make({ kind: 'effect', ...rest }, say(name)))));
    return [
      el('h3', '', `🎵 ${both('Muziek', 'Music')}`), el('p', '', both('Klik noten in een raster. Of begin met een liedje dat er al is, en verander het. Het is elke keer anders.', 'Click notes in a grid. Or begin with a song that is there already, and change it. It is different every time.')), music,
      el('h3', '', `🔊 ${both('Geluidseffect', 'Sound effect')}`), el('p', '', both('Kies er een die erop lijkt, en schuif tot hij goed klinkt.', 'Choose one that is close, and slide until it sounds right.')), effects,
    ];
  }
  // Name, play, surprise and delete
  function head(song, surprise) {
    const row = el('div', 'music-row');
    const name = el('input');
    Object.assign(name, { value: song.name, maxLength: 40, placeholder: say(['Naam', 'Name']) });
    name.setAttribute('aria-label', say(['Naam', 'Name']));
    name.addEventListener('input', () => {
      set({ name: name.value }, 'name');
      const mine = dialog.querySelector('.music-list [aria-pressed="true"]');
      if (mine) mine.textContent = `${iconOf(song)} ${nameOf(now())}`;
    });
    const gone = button(both('Weg', 'Delete'), 'maker-bad', () => {
      const many = uses(song.id);
      if (!gone.dataset.sure && (many || song.kind === 'music')) { gone.dataset.sure = '1'; gone.innerHTML = many ? both(`Wordt ${many}× gebruikt. Toch weg?`, `Used ${many}×. Delete it?`) : both('Zeker weten?', 'Sure?'); return; }
      stop();
      remove(song.id);
      id = songs().at(-1)?.id ?? null;
      show();
    });
    row.append(name, button('', 'music-play', () => (player && song.kind === 'music' ? stop() : start())), button(`🎲 ${both('Verras me', 'Surprise me')}`, '', surprise), gone);
    return row;
  }
  function slider(name, value, [min, max], step, key, after = () => {}) {
    const label = el('label', 'music-slider', `<span>${both(...name)}</span>`);
    const input = el('input');
    Object.assign(input, { type: 'range', min, max, step, value });
    input.addEventListener('input', () => set({ [key]: Number(input.value) }, key));
    input.addEventListener('change', after);
    label.append(input);
    return label;
  }
  function choose(name, options, value, give) {
    const label = el('label', 'music-slider', `<span>${both(...name)}</span>`);
    const input = el('select');
    for (const [key, words] of options) input.add(new Option(say(words), key, false, String(key) === String(value)));
    input.addEventListener('change', () => give(input.value));
    label.append(input);
    return label;
  }

  function effectParts(song) {
    const parts = el('div', 'music-settings');
    parts.append(
      choose(['Klank', 'Sound'], Object.entries(SHAPES), song.shape, (shape) => { set({ shape }); start(); }),
      slider(['Begint laag of hoog', 'Starts low or high'], song.from, Muziek.EFFECT.from, 1, 'from', start),
      slider(['Eindigt laag of hoog', 'Ends low or high'], song.to, Muziek.EFFECT.to, 1, 'to', start),
      slider(['Kort of lang', 'Short or long'], song.long, Muziek.EFFECT.long, 0.01, 'long', start),
      slider(['Trilling', 'Wobble'], song.wobble, Muziek.EFFECT.wobble, 1, 'wobble', start),
      slider(['Sprong omhoog', 'Hop up'], song.hop, Muziek.EFFECT.hop, 1, 'hop', start),
      slider(['Volume', 'Volume'], song.loud, [0, 100], 1, 'loud', start),
    );
    return [head(song, () => { set(Muziek.invent()); show(); start(); }), parts,
      el('p', 'maker-hint', both('Gebruiken: klik op een blok, zoals een munt of een deur, en kies dit bij <b>Geluid</b>. Of zet het blok Geluid neer, met een draadje ernaartoe.', 'To use it: click a block, like a coin or a door, and choose this at <b>Sound</b>. Or place the block Sound, with a wire to it.'))];
  }

  // Something else, and is it still called after a mood, then after the new one
  function surprise() {
    const { name } = now();
    const next = Muziek.compose();
    const isMine = name.trim() && !Object.values(MOODS).some((one) => one.name.includes(name));
    set({ ...next, name: isMine ? name : say(MOODS[next.mood].name) });
  }
  // The mixer: how loud every instrument is. Mute keeps where the slider was
  const before = {};
  function mixer(song) {
    const box = el('details', 'music-mixer');
    box.open = hasMixer;
    box.addEventListener('toggle', () => { hasMixer = box.open; });
    box.append(el('summary', '', `🎚 ${both('Mengpaneel', 'Mixer')}`));
    for (const [key, { name, color }] of Object.entries(LAYERS)) {
      const row = el('div', 'music-channel');
      row.dataset.layer = key;
      row.style.setProperty('--color', color);
      const loud = () => now().mix?.[key] ?? 100;
      const input = el('input');
      Object.assign(input, { type: 'range', min: 0, max: Muziek.LOUDEST, step: 5, value: loud() });
      const number = el('output');
      const mute = button('', 'music-mute', () => {
        const next = loud() ? 0 : before[key] || 100;
        if (loud()) before[key] = loud();
        give(next);
      });
      mute.setAttribute('aria-label', say(['Stil', 'Mute']));
      const solo = button('🎧', 'music-solo', () => {
        only = only === key ? null : key;
        player?.solo?.(only);
        for (const one of box.querySelectorAll('.music-solo')) one.setAttribute('aria-pressed', one.closest('[data-layer]').dataset.layer === only);
      });
      solo.title = say(['Alleen deze horen', 'Hear only this one']);
      solo.setAttribute('aria-label', solo.title);
      solo.setAttribute('aria-pressed', only === key);
      const mark = () => { input.value = loud(); number.textContent = `${loud()}%`; mute.textContent = loud() ? '🔊' : '🔇'; mute.setAttribute('aria-pressed', !loud()); };
      const give = (value) => { set({ mix: { ...now().mix, [key]: value } }, `mix ${key}`); mark(); };
      input.addEventListener('input', () => give(Number(input.value)));
      input.addEventListener('dblclick', () => give(100));
      const label = el('label', '', `<i></i><span>${both(...name)}</span>`);
      label.append(input);
      row.append(label, number, mute, solo);
      box.append(row);
      mark();
    }
    return box;
  }
  // The lamp of an instrument is on while it plays
  function light() {
    const song = now();
    const at = player && song?.kind === 'music' ? player.step() : -1;
    for (const row of dialog.querySelectorAll('.music-channel')) {
      const key = row.dataset.layer;
      row.classList.toggle('is-on', at >= 0 && (!only || only === key) && song.mix?.[key] !== 0 && song.layers[key].some(([step, , long]) => at >= step && at < step + long));
    }
  }
  function musicParts(song) {
    const layers = el('div', 'music-row music-layers');
    for (const [key, { name, color }] of Object.entries(LAYERS)) {
      const one = button(`<i style="background:${color}"></i>${both(...name)}`, '', () => { layer = key; cursor = null; show(); });
      one.setAttribute('aria-pressed', key === layer);
      layers.append(one);
    }
    canvas = el('canvas', 'music-grid');
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'application');
    canvas.setAttribute('aria-label', say(['Raster met noten. Pijltjes om te bewegen, spatie voor een noot.', 'Grid of notes. Arrows to move, space for a note.']));
    listen();
    const pages = el('div', 'music-row music-pages');
    const settings = el('div', 'music-settings');
    settings.append(
      slider(['Langzaam of snel', 'Slow or fast'], song.tempo, [50, 220], 1, 'tempo'),
      slider(['Volume', 'Volume'], song.loud, [0, 100], 1, 'loud'),
      choose(['Hoelang', 'How long'], BARS.map((one) => [one, one === 1 ? ['1 maat', '1 bar'] : [`${one} maten`, `${one} bars`]]), song.bars, (bars) => { set({ bars: Number(bars) }); page = 0; show(); }),
      choose(['Welke noten', 'Which notes'], Object.entries(SCALES).map(([key, { name }]) => [key, name]), song.scale, (scale) => { set({ scale }); show(); }),
    );
    const label = el('label', 'maker-field-one is-yes', `<span>${both('Dit is de achtergrondmuziek van mijn game', 'This is the background music of my game')}</span>`);
    const tick = el('input');
    Object.assign(tick, { type: 'checkbox', checked: isMusic(song.id) });
    tick.addEventListener('change', () => setMusic(tick.checked ? song.id : 0));
    label.prepend(tick);
    return [head(song, () => { surprise(); page = 0; show(); if (!player) start(); }), layers, canvas, pages, settings, mixer(song), label];
  }

  // ---------- the grid ----------
  const perPage = () => (dialog.clientWidth < 640 ? 1 : 2);
  // From high to low. Also notes that are not in the scale, when there is one already
  function rowsOf(song) {
    if (layer === 'drums') return DRUMS.map((one, i) => i).reverse();
    const used = new Set(song.layers[layer].map(([, pitch]) => pitch));
    const list = [];
    for (let pitch = HIGH; pitch >= LOW; pitch -= 1) if (used.has(pitch) || SCALES[song.scale].notes.includes((((pitch - song.root) % 12) + 12) % 12)) list.push(pitch);
    return list;
  }
  function fit() {
    const song = now();
    if (!canvas || !song) return;
    rows = rowsOf(song);
    const wide = canvas.parentElement.clientWidth;
    const columns = Math.min(perPage(), song.bars) * BAR;
    size = { cell: (wide - LEFT) / columns, row: Math.max(15, Math.min(26, 380 / rows.length)), columns, wide };
    const ratio = Math.min(2, devicePixelRatio || 1);
    canvas.style.height = `${size.row * rows.length}px`;
    canvas.width = Math.round(wide * ratio);
    canvas.height = Math.round(size.row * rows.length * ratio);
    page = Math.min(page, Math.ceil(song.bars / perPage()) - 1);
    const pages = dialog.querySelector('.music-pages');
    const many = Math.ceil(song.bars / perPage());
    pages.replaceChildren(...(many < 2 ? [] : Array.from({ length: many }, (_, i) => {
      const from = i * perPage() + 1;
      const to = Math.min(song.bars, from + perPage() - 1);
      return button(both(...['Maat', 'Bar'].map((word) => `${word} ${from}${to > from ? `-${to}` : ''}`)), '', () => { page = i; if (player) stop(); markPage(); draw(); });
    })));
    markPage();
  }
  function markPage() { [...dialog.querySelectorAll('.music-pages button')].forEach((one, i) => one.setAttribute('aria-pressed', i === page)); }
  function draw() {
    const song = now();
    if (!canvas || !song || song.kind !== 'music') return;
    if (canvas.parentElement.clientWidth !== size.wide) fit(); // a scroll bar came
    const c = canvas.getContext('2d');
    const ratio = canvas.width / size.wide;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    const { cell, row, columns } = size;
    const from = page * perPage() * BAR;
    const last = Math.min(columns, song.bars * BAR - from);
    c.fillStyle = '#1c1230';
    c.fillRect(0, 0, LEFT + columns * cell, rows.length * row);
    c.textBaseline = 'middle';
    c.textAlign = 'right';
    rows.forEach((pitch, i) => {
      const isRoot = layer !== 'drums' && (pitch - song.root) % 12 === 0;
      for (let at = 0; at < last; at += 1) {
        c.fillStyle = isRoot ? '#4d3b7d' : Math.floor(at / 4) % 2 ? '#352655' : '#3f2e66';
        c.fillRect(LEFT + at * cell + 0.5, i * row + 0.5, cell - 1, row - 1);
      }
      c.font = layer === 'drums' ? '12px Helvetica, Arial, sans-serif' : `${isRoot ? '600 ' : ''}${Math.min(13, row - 2)}px Helvetica, Arial, sans-serif`;
      c.fillStyle = isRoot ? '#fff' : '#cfc3ee';
      c.fillText(layer === 'drums' ? say(DRUMS[pitch]) : `${NAMES[pitch % 12]}${Math.floor(pitch / 12) - 1}`, LEFT - 6, i * row + row / 2 + 1);
    });
    for (let at = BAR; at < last; at += BAR) { c.fillStyle = '#8d7bc0'; c.fillRect(LEFT + at * cell - 1, 0, 2, rows.length * row); }
    const paint = (key, alpha) => {
      c.globalAlpha = alpha;
      for (const [step, pitch, long] of song.layers[key]) {
        const i = rows.indexOf(pitch);
        const at = step - from;
        if (i < 0 || at + long <= 0 || at >= last) continue;
        const [left, right] = [Math.max(0, at), Math.min(last, at + long)];
        c.fillStyle = LAYERS[key].color;
        c.beginPath();
        c.roundRect(LEFT + left * cell + 1.5, i * row + 1.5, (right - left) * cell - 3, row - 3, 4);
        c.fill();
      }
      c.globalAlpha = 1;
    };
    if (layer !== 'drums') for (const key of Object.keys(LAYERS)) if (key !== layer && key !== 'drums') paint(key, 0.22);
    paint(layer, 1);
    if (player) {
      const at = player.step() - from;
      if (at >= 0 && at < last) { c.fillStyle = '#ffffff40'; c.fillRect(LEFT + at * cell, 0, cell, rows.length * row); }
    }
    if (cursor && document.activeElement === canvas) { c.lineWidth = 2.5; c.strokeStyle = '#fff'; c.strokeRect(LEFT + (cursor.step - from) * cell + 1, cursor.row * row + 1, cell - 2, row - 2); }
  }
  const setNotes = (notes, key) => set({ layers: { ...now().layers, [layer]: notes } }, key);
  const noteAt = (step, pitch) => now().layers[layer].find(([at, one, long]) => one === pitch && step >= at && step < at + long);
  function toggle(step, pitch) { // true: there is a new one
    const old = noteAt(step, pitch);
    const notes = now().layers[layer];
    setNotes(old ? notes.filter((one) => one !== old) : [...notes, [step, pitch, 1]]);
    if (!old) Muziek.taste(layer, pitch, now());
    draw();
    return !old;
  }
  function listen() {
    const place = (event) => {
      const box = canvas.getBoundingClientRect();
      const at = Math.floor((event.clientX - box.left - LEFT) / size.cell);
      const row = Math.max(0, Math.min(rows.length - 1, Math.floor((event.clientY - box.top) / size.row)));
      return { at, row, step: page * perPage() * BAR + Math.max(0, at), isIn: at >= 0 && at < size.columns };
    };
    canvas.addEventListener('pointerdown', (event) => {
      if (event.button) return;
      const { at, step, row, isIn } = place(event);
      cursor = null;
      if (at < 0) return void Muziek.taste(layer, rows[row], now()); // the name of a note: only hear it
      if (!isIn) return;
      canvas.setPointerCapture(event.pointerId);
      if (toggle(step, rows[row])) drag = { step, pitch: rows[row], long: 1 };
    });
    canvas.addEventListener('pointermove', (event) => {
      if (!drag || layer === 'drums') return;
      const { step } = place(event);
      const notes = now().layers[layer];
      const next = Math.min(...notes.filter(([from, pitch]) => pitch === drag.pitch && from > drag.step).map(([from]) => from), now().bars * BAR);
      const long = Math.max(1, Math.min(next - drag.step, step - drag.step + 1));
      if (long === drag.long) return;
      drag.long = long;
      setNotes(notes.map((one) => (one[0] === drag.step && one[1] === drag.pitch ? [drag.step, drag.pitch, long] : one)), 'long');
      draw();
    });
    for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, () => { drag = null; });
    canvas.addEventListener('blur', draw);
    canvas.addEventListener('keydown', (event) => {
      const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
      if (!by && event.key !== ' ' && event.key !== 'Enter') return;
      event.preventDefault();
      cursor ||= { step: page * perPage() * BAR, row: Math.floor(rows.length / 2) };
      if (by) {
        cursor = { step: Math.max(0, Math.min(now().bars * BAR - 1, cursor.step + by[0])), row: Math.max(0, Math.min(rows.length - 1, cursor.row + by[1])) };
        page = Math.floor(cursor.step / (perPage() * BAR));
        markPage();
      } else toggle(cursor.step, rows[cursor.row]);
      draw();
    });
  }

  dialog.addEventListener('keydown', (event) => {
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'z' || event.target.matches('input:not([type="range"]):not([type="checkbox"])')) return;
    event.preventDefault();
    if (!undo()) return;
    if (!now()) { id = songs().at(-1)?.id ?? null; stop(); } else if (now().kind === 'music') player?.update(now());
    show();
  });
  addEventListener('resize', () => { if (dialog.open && canvas) { fit(); draw(); } });
  let done = null;
  dialog.addEventListener('close', () => { stop(); Muziek.mute(store.get('spel-stil') === '1'); done?.(isNew ? null : id); done = null; });

  function open(which = null) {
    only = null;
    isNew = which === 'new' || !songs().length;
    id = songs().some((one) => one.id === which) ? which : songs()[0]?.id ?? null;
    page = 0;
    Muziek.wake();
    Muziek.mute(false); // also when the games are silent: here you came to listen
    dialog.showModal(); // first: the grid needs to know how wide it is
    show();
    return new Promise((resolve) => { done = resolve; });
  }
  return { dialog, open, nameOf, iconOf };
};
