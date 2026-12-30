// The coach in the editor of /spel (spel-maker.js): it takes you through a lesson of spel-cursus.js, one step at a time. It looks at the
// game you are making, and goes on by itself as soon as you did what it asks. You learn it by doing it, so every text is short.
// You can follow it without reading too: a hand shows where to click or drag (spel-handje.js), there are pictures, and it can read aloud.
//
//   const coach = Coach({ root, field, el, button, both, now, choices, world, redraw, onEnd, onNext })
//       world: { screen(x, y), of(block), icon(canvas, type), isFree(x, y), isSide() }: where things are, see spel-maker.js
//       now() gives { game, tool, type, picked, goal, routeFor, isPhone, hasPanel }, choices: what is in "When this happens, then"
//   coach.start(lesson)   coach.stop()   coach.look()     look() after every change, look('tried') when you come back from playing
//   coach.targets()       the places in the world that light up now, as [x, y, w, h]
window.Coach = ({ root, field, el, button, both, now, choices, world, redraw, onEnd, onNext }) => {
  const { BLOCKS } = Blokken;
  const isFlat = matchMedia('(max-height: 500px) and (max-width: 900px)'); // a phone on its side: the coach lies over the buttons at the top
  const TOOL = (name) => `[data-tool="${name}"]`;
  const nameOf = (type) => BLOCKS[type].name;
  const join = (...all) => [0, 1].map((i) => all.map((one) => one[i]).join(' '));
  const count = (game, type) => game.blocks.filter((b) => b.type === type).length;
  const typeOf = (game, id) => game.blocks.find((b) => b.id === id)?.type;
  // The wires from one kind of block to another. There can be a memory in between, see link() in spel-maker.js
  const wires = (game, from, to, input) => game.wires.filter(([a, b, how]) => typeOf(game, a) === from && typeOf(game, b) === to && (!input || how === input)).length
    + (input === 'open' ? game.wires.filter(([a, b]) => typeOf(game, a) === from && typeOf(game, b) === 'memory' && game.wires.some(([c, d, how]) => c === b && how === input && typeOf(game, d) === to)).length : 0);
  const lastOf = (game, type) => game.blocks.findLast((b) => b.type === type);
  const area = (b) => b && [b.x, b.y, b.w, b.h];
  const middle = ([x, y, w, h]) => [x + w / 2, y + h / 2];
  // spot: where the hand points in the world. { rect, from, to }, in cells. to: when you have to drag
  const tap = (rect) => rect && { rect, from: middle(rect) };
  function select(type, { game, tool }) {
    if (tool !== 'pick') return { text: ['Druk op Kiezen.', 'Press Select.'], mark: TOOL('pick') };
    const b = lastOf(game, type);
    return { text: [`Klik op: ${nameOf(type)[0]}.`, `Click: ${nameOf(type)[1]}.`], spot: b && { rect: area(b), from: world.of(b) } };
  }
  // Placing something: a drag when the text says so. After a click the cell is the lower left of the block, or the upper left from above
  function placing({ at: [rect], place }) {
    if (!rect) return null;
    const [x, y, w, h] = rect;
    if (!place[0].startsWith('Sleep')) return { rect, from: [x + 0.5, world.isSide() ? y + h - 0.5 : y + 0.5] };
    const ends = [[x + 0.5, y + 0.5], [x + w - 0.5, y + h - 0.5]];
    if (h > w && place[0].includes('omhoog')) ends.reverse();
    return { rect, from: ends[0], to: ends[1] };
  }
  // A cell with nothing in it, where you can click
  function empty({ game }) {
    for (let y = game.h - 1; y >= 0; y -= 1) for (let x = 0; x < game.w; x += 1) if (world.isFree(x, y)) return [x, y, 1, 1];
    return null;
  }
  const isChosen = ({ game, picked }, type) => picked.length === 1 && typeOf(game, picked[0]) === type;
  const SETTINGS = { text: ['Druk op Instellingen.', 'Press Settings.'], mark: '#maker-set' };
  // Where a setting is: it can be behind "More settings"
  function setting(key) {
    const one = root.querySelector(`.maker-panel [data-key="${key}"]`);
    const rest = one?.closest('details');
    if (rest?.matches('.maker-fight') && !rest.open) return { text: ['Open "Het gevecht".', 'Open "The fight".'], mark: '.maker-fight > summary' };
    return rest && !rest.open ? { text: ['Open "Meer instellingen".', 'Open "More settings".'], mark: '.maker-rest:not(.maker-fight) > summary' } : { text: null, mark: `.maker-panel [data-key="${key}"]` };
  }

  // One thing at a time: what you have to do later is not in the text yet. why: a reason can stand in front of it, an instruction cannot
  function choose(type, state, why = null) {
    const found = select(type, state);
    return { ...found, text: why ? join(why, found.text) : found.text, pictures: ['👆', { type }] };
  }
  // In a window that is open
  function told(one, open) {
    if (open.matches('.import-dialog')) return ['Druk op Toch niet.', 'Press Never mind.']; // opened by accident
    if (open.matches('.pic-dialog')) return hasDrawn ? ['Druk op Klaar.', 'Press Done.'] : ['Kies een emoji, of teken zelf iets.', 'Choose an emoji, or draw something.'];
    if (open.id !== 'maker-dialog' || one.kind !== 'then') return null;
    const found = inWindow(open, one);
    const key = found?.dataset.value;
    const name = choices[key]?.name || (key === 'plus' ? ['Er komt iets bij', 'It goes up'] : null);
    return name && [`Kies "${name[0]}".`, `Choose "${name[1]}".`];
  }
  function drag(game, type, to) {
    const goal = lastOf(game, to);
    const from = game.blocks.find((b) => b.type === type && !game.wires.some(([a, b2]) => a === b.id && b2 === goal?.id));
    return from && goal ? { rect: area(from), from: middle(area(from)), to: middle(area(goal)) } : null;
  }

  // What to say and what blinks (a CSS selector) or where the hand points in the world (spot), for every kind of step. The state is the one of now()
  const SHOW = {
    test: ({ text }) => ({ text: join(text, ['Druk op Proberen.', 'Press Try it.']), mark: '#maker-try' }),
    info: ({ text }) => ({ text }),
    undo: ({ text }) => ({ text, mark: '#maker-undo' }),
    put: ({ type, text, place, at }, { tool, type: chosen }) => (tool === 'put' && chosen === type ? { text: place, spot: placing({ at, place }) } : { text: join(text, nameOf(type).map((name, i) => `${['Kies', 'Choose'][i]}: ${name}${name.endsWith('?') ? '' : '.'}`)), mark: `.maker-block[data-type="${type}"]` }),
    gum: ({ text, at }, { tool }) => (tool === 'gum' ? { text: join(text, ['Klik erop.', 'Click them.']), spot: tap(at[0]) } : { text: join(text, ['Kies bovenin de Gum.', 'Choose the Eraser at the top.']), mark: TOOL('gum') }),
    set({ type, key, text }, state) {
      if (!isChosen(state, type)) return choose(type, state);
      if (state.isPhone && !state.hasPanel) return { ...SETTINGS, pictures: ['⚙️'] };
      const { text: more, mark } = setting(key);
      return { text: more || text, mark };
    },
    game({ key, text }, state) {
      const isOpen = state.tool === 'pick' && !state.picked.length && (!state.isPhone || state.hasPanel);
      if (!isOpen && !isFlat.matches) return { text: ['Druk bovenin op ⚙ Game-instellingen.', 'Press ⚙ Game settings at the top.'], mark: '#maker-game', pictures: ['👆', '⚙️'] };
      if (state.tool !== 'pick') return { text: ['Druk op Kiezen.', 'Press Select.'], mark: TOOL('pick') };
      if (state.picked.length) return { text: ['Klik op een leeg stuk, dan is er niks meer uitgekozen.', 'Click an empty spot, so that nothing is selected.'], spot: tap(empty(state)) };
      if (state.isPhone && !state.hasPanel) return { ...SETTINGS, pictures: ['⚙️'] };
      const { text: more, mark } = setting(key);
      return { text: more || text, mark };
    },
    then({ type, text, click, at, to }, state) {
      if (state.goal) return { text: click || text, pictures: ['👆', { type: to }], spot: tap(at[0] || area(lastOf(state.game, to))) };
      if (!isChosen(state, type)) return choose(type, state);
      return { text: join(text, ['Druk op "Als dit gebeurt, dan…".', 'Press "When this happens, then…".']), mark: '.maker-then-go' };
    },
    wire: ({ type, to, text }, { tool, game }) => (tool === 'wire' ? { text: join(text, [`Sleep van ${nameOf(type)[0]} naar ${nameOf(to)[0]}.`, `Drag from ${nameOf(type)[1]} to ${nameOf(to)[1]}.`]), spot: drag(game, type, to) } : { text: join(text, ['Kies bovenin Draadje.', 'Choose Wire at the top.']), mark: TOOL('wire') }),
    route({ type, text, at }, state) {
      if (state.routeFor !== null) return { spot: tap(at[count(state.game, 'path')]), text: ['Klik op de plek die oplicht.', 'Click the place that lights up.'] };
      if (!isChosen(state, type)) return choose(type, state);
      if (state.isPhone && !state.hasPanel) return { ...SETTINGS, pictures: ['⚙️'] };
      return { text: join(text, ['Druk op "Teken de route".', 'Press "Draw the route".']), mark: '.maker-route button' };
    },
  };
  // before: the game when this step began
  const DONE = {
    test: (_, __, event) => event === 'tried',
    undo: (_, __, event) => event === 'undo',
    info: () => false, // there is a button
    put: ({ type, many }, { game }) => count(game, type) >= count(before, type) + many,
    gum: ({ type }, { game }) => count(game, type) < count(before, type),
    set: ({ type, key, ok }, { game }) => game.blocks.some((b) => b.type === type && ok(b[key])),
    game: ({ key, ok }, { game }) => ok(game[key]),
    then: ({ type, choice, to, next, many = 1 }, { game }) => (next ? wires(game, to, next) > 0 : wires(game, type, to, choices[choice].input) >= many),
    wire: ({ type, to, many }, { game }) => wires(game, type, to) >= many,
    route: ({ at }, { game }) => count(game, 'path') >= at.length,
  };

  // ---------- without reading: pictures and the hand ----------
  const KEYS = { jump: ['⬅️', '➡️', '⬆️'], car: ['⬅️', '➡️', '⬆️'], walk: ['⬅️', '➡️', '⬆️', '⬇️'], step: ['⬅️', '➡️', '⬆️', '⬇️'], mouse: ['👆'], aim: ['👆'] };
  const settingOf = ({ kind, type, key }) => (kind === 'set' ? BLOCKS[type].set[key] : Blokken.GAME[key]);
  // A number that is right: the one in the text, or the first that will do
  function tipOf(one) {
    const setting = settingOf(one);
    if (setting.kind === 'steps') return [Blokken.STEPS[one.does].icon];
    if (setting.kind === 'number') return ['✏️', String(one.tip ?? [...(one.text[0].match(/\d+/g) || []).map(Number), 3, 5, 2, 1, 10, 50, 0.5].find((n) => Blokken.cleanValue(setting, n) === n && one.ok(n)) ?? '')];
    return setting.kind === 'pic' ? ['🎨'] : setting.kind === 'choice' ? ['👉'] : setting.kind === 'yes' ? ['✅'] : ['⌨️'];
  }
  // Text, or { type }: the picture of a block
  const PICTURES = {
    test: (_, { game }) => ['▶️', ...KEYS[game.control]],
    info: ({ blocks }) => blocks.map((type) => ({ type })),
    undo: () => ['↶'],
    put: ({ type }) => ['➕', { type }],
    gum: ({ type }) => ['🧽', { type }],
    set: (one) => [{ type: one.type }, '➜', ...tipOf(one)],
    game: (one) => ['⚙️', '➜', ...tipOf(one)],
    then: ({ type, choice, to, at, next }) => [{ type }, '➜', choices[choice].icon, ...(at.length ? [{ type: to }] : []), ...(next ? ['➜', choices[next].icon] : [])],
    wire: ({ type, to }) => [{ type }, '➜', { type: to }],
    route: ({ type }) => [{ type }, '➜', '①②③④'],
  };
  function pictures(one, list) {
    const row = el('span', 'coach-pictures');
    row.setAttribute('aria-hidden', 'true');
    for (const part of list || (one ? PICTURES[one.kind](one, now()) : [])) {
      if (typeof part === 'string') { row.append(el('i', '', part)); continue; }
      const picture = el('canvas');
      picture.width = picture.height = 80;
      world.icon(picture, part.type);
      row.append(picture);
    }
    return row;
  }
  // In a list: which ones are good
  const POINT = '👉 ';
  function pointOut(one, field) {
    const list = one.does ? null : field?.querySelector('select'); // not in the steps of a film
    if (list) for (const option of list.options) if (!option.text.startsWith(POINT) && (one.ok(option.value) || one.ok(Number(option.value)))) option.text = POINT + option.text;
  }
  // The thing in a setting that you click
  function inside(one, field) {
    const { options, kind } = settingOf(one);
    if (kind === 'steps') { // the step that is open, or the button for a new one
      const open = field.querySelector('.maker-step[open] :is(textarea, input)');
      const steps = lastOf(now().game, one.type)?.steps || [];
      if (steps.some(({ does }) => does === one.does)) return open || field.querySelector('.maker-step:last-of-type > summary') || field;
      const more = field.querySelector('.maker-step-new');
      return more.open ? more.querySelector(`[data-step="${one.does}"]`) : more.querySelector('summary');
    }
    const icons = [...field.querySelectorAll('.maker-icons button')];
    if (icons.length) return icons[Object.keys(options).findIndex((value) => one.ok(value))];
    return field.querySelector('.maker-pics button:last-child') || (field.matches('input') ? field : field.querySelector('select, input, textarea')) || field;
  }
  let hasDrawn = false; // did you do something in the window where you draw?
  root.addEventListener('click', ({ target }) => { if (target.closest('.pic-emoji .maker-icons button, .pic-board')) hasDrawn = true; queueMicrotask(() => look()); }, true);
  function inWindow(open, one) {
    if (open.matches('.import-dialog')) return [...open.querySelectorAll('button')].at(-1);
    if (open.matches('.pic-dialog')) {
      if (hasDrawn) return open.querySelector('.pic-foot .pixel-button');
      const emoji = open.querySelector('.pic-emoji');
      return emoji?.open ? emoji.querySelector('.maker-icons button') : emoji?.querySelector('summary');
    }
    if (open.id !== 'maker-dialog' || !['then', 'wire'].includes(one?.kind)) return null;
    const answer = (value) => open.querySelector(`[data-value="${value}"]`);
    const isNext = one.next && count(now().game, 'timer') > count(before, 'timer');
    return answer(isNext ? one.next : one.choice) || answer('plus') || open.querySelector('.maker-row');
  }
  const visible = (mark) => [...root.querySelectorAll(mark)].find((one) => one.offsetParent);
  function hint() {
    if (!lesson) return null;
    const one = lesson.steps[step];
    const open = root.querySelector('dialog[open]');
    const at = (found) => (found ? { el: found } : null);
    if (open) return at(inWindow(open, one));
    hasDrawn = false;
    if (!one || one.kind === 'info') return at(box.querySelector('.maker-next'));
    const { mark, spot } = SHOW[one.kind](one, now());
    if (mark) {
      const found = visible(mark);
      return at(found && mark.includes('data-key') ? inside(one, found) : found);
    }
    if (!spot) return null;
    const [x, y, w, h] = spot.rect;
    const [[left, top], [right, bottom]] = [world.screen(x, y), world.screen(x + w, y + h)];
    const from = world.screen(...spot.from);
    const over = document.elementFromPoint(...from);
    if (over?.closest('.maker-panel')) return at(visible('.maker-close')); // a phone: the settings lie over it
    return { rect: [left, top, right - left, bottom - top], from, to: spot.to && world.screen(...spot.to) };
  }
  const hand = Handje({ root, hint, onWindow: () => look() });

  // ---------- reading aloud, with the voice of the browser ----------
  const VOICE = 'spelvoorlezen';
  const isDutch = () => document.documentElement.lang !== 'en';
  let isAloud = false;
  try { isAloud = localStorage.getItem(VOICE) === '1'; } catch { /* no storage */ }
  const hush = () => window.speechSynthesis?.cancel();
  const voiceFor = () => window.speechSynthesis?.getVoices().find(({ lang }) => lang.toLowerCase().startsWith(isDutch() ? 'nl' : 'en'));
  voiceFor(); // the list comes later in some browsers, and only when you asked for it
  function readAloud() {
    const voice = voiceFor();
    if (!voice || !lesson) return;
    hush();
    const speech = new SpeechSynthesisUtterance(box.querySelector(`p [lang="${isDutch() ? 'nl' : 'en'}"]`)?.textContent || box.querySelector('p').textContent);
    Object.assign(speech, { voice, lang: voice.lang, rate: 0.95 });
    speechSynthesis.speak(speech);
  }
  function speaker() {
    const one = button(isAloud ? '🔊' : '🔈', 'coach-aloud', () => {
      isAloud = !isAloud;
      try { localStorage.setItem(VOICE, isAloud ? '1' : '0'); } catch { /* no storage */ }
      one.textContent = isAloud ? '🔊' : '🔈';
      one.setAttribute('aria-pressed', isAloud);
      if (isAloud) readAloud(); else hush();
    });
    one.setAttribute('aria-pressed', isAloud);
    one.setAttribute('aria-label', isDutch() ? 'Voorlezen' : 'Read aloud');
    one.title = one.getAttribute('aria-label');
    return one;
  }

  const box = el('div', 'maker-coach');
  box.setAttribute('role', 'status');
  box.hidden = true;
  field.append(box);
  let lesson = null;
  let step = 0;
  let before = null;
  let shown = '';
  const unmark = () => { for (const one of root.querySelectorAll('.is-asked')) one.classList.remove('is-asked'); for (const one of root.querySelectorAll('.maker-panel option')) if (one.text.startsWith(POINT)) one.text = one.text.slice(POINT.length); };

  function look(event = '') {
    if (!lesson) return;
    const one = lesson.steps[step];
    if (one && DONE[one.kind](one, now(), event)) return next();
    show();
  }
  // On a phone the settings lie over the world: they go away, unless the next step needs them too
  function next() {
    const [old, one] = [lesson.steps[step], lesson.steps[step + 1]];
    if (!(one && ((old.kind === 'game' && one.kind === 'game') || (old.kind === 'set' && ['set', 'route'].includes(one.kind) && old.type === one.type)))) root.classList.remove('has-panel');
    step += 1;
    before = now().game;
    if (step === lesson.steps.length) onEnd(lesson);
    show();
  }
  function show() {
    unmark();
    const one = lesson.steps[step];
    const open = root.querySelector('dialog[open]');
    const inside_ = one && open && told(one, open);
    const { text, mark = null, pictures: now_ } = inside_ ? { text: inside_ } : one ? SHOW[one.kind](one, now()) : { text: ['Gelukt! Deze game is van jou, en hij wordt vanzelf bewaard. Bouw gerust verder.', 'Done! This game is yours, and it saves by itself. Feel free to keep building.'] };
    const key = `${step} ${text[0]}`;
    const tile = mark?.startsWith('.maker-block') && root.querySelector(mark);
    if (tile?.hidden) { tile.hidden = false; Object.assign(tile.closest('details'), { hidden: false, open: true }); shown = ''; } // also a block that is not in the easy list
    if (key !== shown) {
      shown = key;
      const foot = el('div');
      foot.append(el('small', '', one ? `${step + 1} / ${lesson.steps.length}` : '🎉'), pictures(one, now_));
      if (voiceFor()) foot.append(speaker());
      if (!one) {
        const following = Cursus.lessons[Cursus.lessons.indexOf(lesson) + 1];
        foot.append(button(both('Hier verder bouwen', 'Keep building here'), 'maker-link', stop));
        if (following) foot.append(button(both('Volgende les', 'Next lesson'), 'maker-next', () => onNext(following)));
      } else {
        foot.append(button(both('Stoppen', 'Stop'), 'maker-link', stop));
        foot.append(one.kind === 'info' ? button(both('Verder', 'Go on'), 'maker-next', next) : button(both('Sla over', 'Skip'), 'maker-link', next));
      }
      box.replaceChildren(el('p', '', both(...text)), foot);
      if (tile) tile.scrollIntoView({ block: 'nearest', inline: 'center' });
      else if (mark?.includes('data-key')) root.querySelector(mark)?.scrollIntoView({ block: 'nearest' });
      redraw();
      if (isAloud) readAloud();
    }
    if (mark?.includes('data-key')) pointOut(one, root.querySelector(mark));
    box.classList.toggle('is-low', mark === '#maker-undo'); // then the buttons at the top have to be free
    for (const el_ of mark ? root.querySelectorAll(mark) : []) { el_.classList.add('is-asked'); if (mark === '.maker-route button') break; }
    box.hidden = false;
  }
  function start(which) { lesson = which; step = 0; shown = ''; before = now().game; show(); hand.start(); }
  function stop() { lesson = null; hand.stop(); hush(); box.hidden = true; unmark(); redraw(); }
  function targets() {
    const one = lesson?.steps[step];
    if (!one?.at) return [];
    const { goal, tool, type, game } = now();
    if (one.kind === 'then' && !goal) return [];
    if (one.kind === 'route') return one.at.slice(count(game, 'path')).slice(0, 1);
    return one.kind === 'then' || (one.kind === 'gum' ? tool === 'gum' : tool === 'put' && type === one.type) ? one.at : []; // not before you chose the block
  }
  return { start, stop, look, targets, now: () => ({ lesson: lesson?.id, step, spec: lesson?.steps[step], hand: hand.now() }) };
};
