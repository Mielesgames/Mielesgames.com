// The coach in the editor of /spel (spel-maker.js): it takes you through a lesson of spel-cursus.js, one step at a time. It looks at the
// game you are making, and goes on by itself as soon as you did what it asks. You learn it by doing it, so every text is short.
//
//   const coach = Coach({ root, field, el, button, both, now, choices, redraw, onEnd, onNext })
//       now() gives { game, tool, type, picked, goal, routeFor, isPhone, hasPanel }, choices: what is in "When this happens, then"
//   coach.start(lesson)   coach.stop()   coach.look()     look() after every change, look('tried') when you come back from playing
//   coach.targets()       the places in the world that light up now, as [x, y, w, h]
window.Coach = ({ root, field, el, button, both, now, choices, redraw, onEnd, onNext }) => {
  const { BLOCKS } = Blokken;
  const TOOL = (name) => `[data-tool="${name}"]`;
  const nameOf = (type) => BLOCKS[type].name;
  const join = (...all) => [0, 1].map((i) => all.map((one) => one[i]).join(' '));
  const count = (game, type) => game.blocks.filter((b) => b.type === type).length;
  const typeOf = (game, id) => game.blocks.find((b) => b.id === id)?.type;
  // The wires from one kind of block to another. There can be a memory in between, see link() in spel-maker.js
  const wires = (game, from, to, input) => game.wires.filter(([a, b, how]) => typeOf(game, a) === from && typeOf(game, b) === to && (!input || how === input)).length
    + (input === 'open' ? game.wires.filter(([a, b]) => typeOf(game, a) === from && typeOf(game, b) === 'memory' && game.wires.some(([c, d, how]) => c === b && how === input && typeOf(game, d) === to)).length : 0);
  const select = (type) => ({ text: [`Druk op Kiezen, en klik op: ${nameOf(type)[0]}.`, `Press Select, and click: ${nameOf(type)[1]}.`], mark: TOOL('pick') });
  const isChosen = ({ game, picked }, type) => picked.length === 1 && typeOf(game, picked[0]) === type;
  const SETTINGS = { text: ['Druk op Instellingen.', 'Press Settings.'], mark: '#maker-set' };
  // Where a setting is: it can be behind "More settings"
  function setting(key) {
    const one = root.querySelector(`.maker-panel [data-key="${key}"]`);
    const rest = one?.closest('details');
    return rest && !rest.open ? { text: ['Open "Meer instellingen".', 'Open "More settings".'], mark: '.maker-rest summary' } : { text: ['', ''], mark: `.maker-panel [data-key="${key}"]` };
  }

  // What to say and what blinks (a CSS selector), for every kind of step. The state is the one of now()
  const SHOW = {
    test: ({ text }) => ({ text, mark: '#maker-try' }),
    info: ({ text }) => ({ text }),
    undo: ({ text }) => ({ text, mark: '#maker-undo' }),
    put: ({ type, text, place }, { tool, type: chosen }) => (tool === 'put' && chosen === type ? { text: place } : { text: join(text, [`Kies: ${nameOf(type)[0]}.`, `Choose: ${nameOf(type)[1]}.`]), mark: `.maker-block[data-type="${type}"]` }),
    gum: ({ text }, { tool }) => (tool === 'gum' ? { text: join(text, ['Klik erop.', 'Click them.']) } : { text: join(text, ['Kies bovenin de Gum.', 'Choose the Eraser at the top.']), mark: TOOL('gum') }),
    set({ type, key, text }, state) {
      if (!isChosen(state, type)) return { text: join(text, select(type).text), mark: TOOL('pick') };
      if (state.isPhone && !state.hasPanel) return { text: join(text, SETTINGS.text), mark: SETTINGS.mark };
      const { text: more, mark } = setting(key);
      return { text: join(text, more), mark };
    },
    game({ key, text }, state) {
      if (state.tool !== 'pick') return { text: join(text, ['Druk eerst op Kiezen.', 'Press Select first.']), mark: TOOL('pick') };
      if (state.picked.length) return { text: join(text, ['Klik eerst op een leeg stuk, dan is er niks meer uitgekozen.', 'First click an empty spot, so that nothing is selected.']) };
      if (state.isPhone && !state.hasPanel) return { text: join(text, SETTINGS.text), mark: SETTINGS.mark };
      const { text: more, mark } = setting(key);
      return { text: join(text, more), mark };
    },
    then({ type, choice, text, click }, state) {
      if (state.goal) return { text: click || text };
      if (!isChosen(state, type)) return { text: join(text, select(type).text), mark: TOOL('pick') };
      const { name } = choices[choice];
      return { text: join(text, [`Druk op "Als dit gebeurt, dan…" en kies "${name[0]}".`, `Press "When this happens, then…" and choose "${name[1]}".`]), mark: '.maker-then-go' };
    },
    wire: ({ type, to, text }, { tool }) => (tool === 'wire' ? { text: join(text, [`Sleep van ${nameOf(type)[0]} naar ${nameOf(to)[0]}.`, `Drag from ${nameOf(type)[1]} to ${nameOf(to)[1]}.`]) } : { text: join(text, ['Kies bovenin Draadje.', 'Choose Wire at the top.']), mark: TOOL('wire') }),
    route({ type, text }, state) {
      if (state.routeFor !== null) return { text: ['Klik de lichtgevende plekken aan, in de volgorde van de nummers.', 'Click the places that light up, in the order of the numbers.'] };
      if (!isChosen(state, type)) return { text: join(text, select(type).text), mark: TOOL('pick') };
      if (state.isPhone && !state.hasPanel) return { text: join(text, SETTINGS.text), mark: SETTINGS.mark };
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

  const box = el('div', 'maker-coach');
  box.setAttribute('role', 'status');
  box.hidden = true;
  field.append(box);
  let lesson = null;
  let step = 0;
  let before = null;
  let shown = '';
  const unmark = () => { for (const one of root.querySelectorAll('.is-asked')) one.classList.remove('is-asked'); };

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
    const { text, mark = null } = one ? SHOW[one.kind](one, now()) : { text: ['Gelukt! Deze game is van jou, en hij wordt vanzelf bewaard. Bouw gerust verder.', 'Done! This game is yours, and it saves by itself. Feel free to keep building.'] };
    const key = `${step} ${text[0]}`;
    const tile = mark?.startsWith('.maker-block') && root.querySelector(mark);
    if (tile?.hidden) { tile.hidden = false; Object.assign(tile.closest('details'), { hidden: false, open: true }); shown = ''; } // also a block that is not in the easy list
    if (key !== shown) {
      shown = key;
      const foot = el('div');
      foot.append(el('small', '', one ? `${step + 1} / ${lesson.steps.length}` : '🎉'));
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
    }
    for (const el_ of mark ? root.querySelectorAll(mark) : []) { el_.classList.add('is-asked'); if (mark === '.maker-route button') break; }
    box.hidden = false;
  }
  function start(which) { lesson = which; step = 0; shown = ''; before = now().game; show(); }
  function stop() { lesson = null; box.hidden = true; unmark(); redraw(); }
  function targets() {
    const one = lesson?.steps[step];
    if (!one?.at) return [];
    const { goal, tool, game } = now();
    if (one.kind === 'then' && !goal) return [];
    if (one.kind === 'route') return one.at.slice(count(game, 'path')).slice(0, 1);
    return one.kind === 'gum' || one.kind === 'then' || tool === 'put' || one.kind === 'put' ? one.at : [];
  }
  return { start, stop, look, targets, now: () => ({ lesson: lesson?.id, step, spec: lesson?.steps[step] }) };
};
