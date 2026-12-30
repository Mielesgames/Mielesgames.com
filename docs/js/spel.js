// The game box on /spel: choose an example or open a .mggame, and play it. This is the screen, the keys and the sound. What
// the blocks do is in spel-motor.js, and what they look like in spel-beeld.js.
//
// A game can come from somebody else: its texts only go on the page as text, never as HTML.
(() => {
  const $ = (id) => document.getElementById(id);
  const both = (nl, en) => `<span lang="nl">${nl}</span><span lang="en">${en}</span>`;
  const isDutch = () => document.documentElement.lang !== 'en';
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = matchMedia('(pointer: coarse)').matches;
  // A text of a game, as an element
  function words(tag, value) {
    const el = document.createElement(tag);
    const [nl, en] = Array.isArray(value) ? value : [value, value];
    for (const [lang, text] of [['nl', nl || en], ['en', en || nl]]) {
      const span = document.createElement('span');
      span.lang = lang;
      span.textContent = text || (lang === 'nl' ? 'Naamloos' : 'Nameless');
      el.append(span);
    }
    return el;
  }
  const button = (html, className, action) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = className;
    el.innerHTML = html;
    el.addEventListener('click', action);
    return el;
  };

  let game = null;
  let how = {}; // how it was started, see play()
  let g = null;
  let together = null; // friends in the same game, see spel-samen.js
  let isPaused = true;
  let hasWires = false;
  let sparks = [];
  let chosen = null; // the spot where you are building
  let wanted = null;
  let view = { scale: 40, x: 0, y: 0 };
  const avatar = Avatar.load();
  let parts = null;
  Avatar.layers(avatar).then((layers) => { parts = layers; }).catch(() => {});

  // ---------- sound ----------
  const store = { get: (key) => { try { return localStorage.getItem(key); } catch { return null; } }, set: (key, value) => { try { localStorage.setItem(key, value); } catch { /* then not */ } } };
  let isMuted = store.get('spel-stil') === '1';
  let audio = null;
  Muziek.mute(isMuted);
  function beep(from, to, long, { shape = 'square', loud = 0.05, wait = 0 } = {}) {
    if (isMuted || !audio) return;
    const at = audio.currentTime + wait;
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    tone.type = shape;
    tone.frequency.setValueAtTime(from, at);
    tone.frequency.exponentialRampToValueAtTime(to, at + long);
    gain.gain.setValueAtTime(loud, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + long);
    tone.connect(gain).connect(audio.destination);
    tone.start(at);
    tone.stop(at + long);
  }
  const tune = (...notes) => notes.forEach((note, i) => beep(note, note, 0.13, { wait: i * 0.09 }));
  const SOUNDS = {
    jump: () => beep(300, 620, 0.12), spring: () => beep(200, 900, 0.22), slide: () => beep(420, 140, 0.24, { shape: 'sine', loud: 0.05 }), coin: () => tune(988, 1319), hurt: () => beep(400, 90, 0.3, { shape: 'sawtooth' }),
    key: () => tune(660, 880, 1100), unlock: () => tune(440, 660), door: () => beep(160, 110, 0.2), button: () => beep(700, 500, 0.06), portal: () => beep(900, 300, 0.15, { shape: 'sine', loud: 0.08 }),
    check: () => tune(523, 784), heart: () => tune(660, 990, 1320), gone: () => beep(500, 120, 0.14), hit: () => beep(240, 180, 0.04, { loud: 0.025 }), shoot: () => beep(900, 500, 0.05, { loud: 0.018 }),
    snack: () => tune(784, 988, 1175), buddy: () => tune(523, 659, 988),
    boom: () => beep(140, 40, 0.3, { shape: 'sawtooth', loud: 0.07 }), build: () => tune(330, 494), bite: () => beep(300, 100, 0.25, { shape: 'sawtooth', loud: 0.07 }), push: () => beep(120, 90, 0.09), undo: () => beep(400, 300, 0.06),
    grab: () => beep(260, 340, 0.08, { shape: 'sine', loud: 0.06 }), launch: () => beep(260, 820, 0.18), thud: () => beep(130, 60, 0.08, { loud: 0.035 }), break: () => { beep(420, 70, 0.16, { shape: 'sawtooth', loud: 0.05 }); beep(900, 200, 0.07, { loud: 0.02, wait: 0.03 }); },
    stop: () => tune(330, 247), cut: () => beep(520, 260, 0.09, { loud: 0.03 }), appear: () => beep(300, 620, 0.1, { loud: 0.03 }), poor: () => tune(220, 180), crash: () => beep(120, 60, 0.12, { shape: 'sawtooth', loud: 0.04 }), lap: () => tune(659, 880), count: () => beep(440, 440, 0.15), go: () => beep(880, 880, 0.4), passed: () => beep(300, 200, 0.3),
    won: () => tune(523, 659, 784, 1047, 1319), lost: () => tune(392, 330, 262),
  };
  const TUNES = { ping: SOUNDS.key, good: SOUNDS.check, bad: SOUNDS.hurt, boom: SOUNDS.boom };

  // What the maker of the game made: js/muziek.js
  let music = null; // in the background
  let isMusicNew = false; // it begins when you start to play
  const loops = new Map(); // the blocks that play as long as they have power
  function playSong(which, more) {
    const song = game.songs.find(({ id }) => id === which);
    return song ? Muziek.play(song, more) : null;
  }
  let musicNow = 0; // which one that is
  function setMusic(which) { music?.stop(); musicNow = which; music = playSong(which, { loop: true }); }
  function quiet() { Muziek.stopAll(); music = null; loops.clear(); }
  function runTune({ tune: which, song, how: way, from, isOn }) { // the block Sound
    if (way === 'quiet') return setMusic(0);
    if (way === 'music') return setMusic(song);
    if (way === 'loop') {
      loops.get(from)?.stop();
      loops.delete(from);
      const one = isOn && playSong(song, { loop: true });
      if (one) return void loops.set(from, one);
      if (!isOn) return;
    }
    if (!game.songs.some(({ id }) => id === song)) TUNES[which](); else if (way === 'once') playSong(song);
  }
  const NO_OWN = new Set(['hit', 'thud', 'grab', 'taken', 'cut', 'appear', 'poor']); // the sound of a thing is for what it is for
  // Its own sound, or the normal one
  function sound(kind, sfx = 0) {
    const mine = { jump: game.jumpSound, hurt: game.hurtSound }[kind] || (NO_OWN.has(kind) ? 0 : sfx);
    if (mine === -1) return;
    if (mine && game.songs.some(({ id }) => id === mine)) playSong(mine);
    else SOUNDS[kind]?.();
  }

  // ---------- what happened, as sound and sparks ----------
  let lastCrash = 0;
  let lastThud = 0;
  const FOOD = { koek: '🍪', limonade: '🥤' };
  function react(event) {
    const { kind, x, y, many, color, size, sfx } = event;
    if (kind === 'crash') { if (g.tick - lastCrash < 20) return; lastCrash = g.tick; }
    if (kind === 'thud') { if (g.tick - lastThud < 6) return; lastThud = g.tick; }
    if (kind === 'won' || kind === 'lost') quiet();
    if (kind === 'tune') runTune(event); else sound(kind, sfx);
    if (kind === 'coin') sparks.push({ x, y: y - 0.4, dx: 0, dy: -1.2, life: 1, text: `+${many}`, color: '#ffd84a', size: 20 });
    if (kind === 'snack') sparks.push({ x, y: y - 0.6, dx: 0, dy: -1.1, life: 1, text: `+${event.many} ${FOOD[event.what]}`, color: '#fff', size: 20 });
    if (kind === 'poor') sparks.push({ x, y: y - 0.7, dx: 0, dy: -0.8, life: 1, text: SpelBeeld.say(['Te weinig munten', 'Not enough coins']), color: '#ff9b9b', size: 18 });
    if (kind === 'boom') sparks.push({ x, y, dx: 0, dy: 0, life: 1, ring: size, color: '#ff9b3d', fast: 2.5 });
    const burst = { cut: [8, '#fff'], appear: [8, '#fff'], gone: [10, color], taken: [6, '#ffd84a'], hurt: [16, '#e8425a'], key: [12, '#fff3a0'], unlock: [12, '#fff3a0'], portal: [10, '#c9a6ff'], build: [10, '#fff'], bite: [14, '#ff9dbb'], spring: [5, '#fff'], slide: [7, '#e9dfc8'], heart: [12, '#e8425a'], check: [8, '#c4cd26'], buddy: [14, '#ffd84a'], crash: [4, '#ffe58a'], launch: [6, '#fff'], break: [Math.min(26, 8 + 5 * (size || 1)), color] }[kind];
    if (!burst || isCalm) return;
    for (let i = 0; i < burst[0]; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      sparks.push({ x, y, dx: Math.cos(angle) * (1 + Math.random() * 3), dy: Math.sin(angle) * (1 + Math.random() * 3) - 1, life: 0.4 + Math.random() * 0.4, size: 2 + Math.random() * 4, color: burst[1] });
    }
  }

  // ---------- keys, mouse and fingers ----------
  const held = new Set();
  const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'jump', KeyE: 'use', KeyZ: 'undo', Backspace: 'undo' };
  // The keys of the maker: the block 'press'. F is 'key:F', and 1 is 'key:d1', see KEYS in spel-blokken.js
  function ownKey(code) {
    const key = `key:${code.replace(/^Key/, '').replace(/^(Digit|Numpad)(?=\d$)/, 'd')}`;
    return ownButtons.has(key) ? key : null;
  }
  const ownButtons = new Map(); // key: its button
  const pressed = new Set(); // pressed since the last moment, so a quick tap counts too
  const stick = { x: 0, y: 0, id: null, fromX: 0, fromY: 0 };
  let click = null;
  addEventListener('keydown', (event) => {
    if ($('stage').hidden || event.ctrlKey || event.metaKey || event.altKey) return;
    if (pen.isOn && $('over').hidden) return pen.key(event);
    if (event.code === 'Escape' || event.code === 'KeyP') {
      event.preventDefault();
      if (!$('lines').hidden) return showLines(false);
      if (!$('read').hidden && $('over').hidden) return turnPage();
      if (chosen !== null) return choose(null);
      if (g.state === 'play') return isPaused ? go() : pause();
      return;
    }
    if (g.film && $('over').hidden) {
      if (event.target === $('film-skip') || !['Space', 'Enter'].includes(event.code)) return;
      event.preventDefault();
      if (!event.repeat) talkOn();
      return;
    }
    if (!$('over').hidden || $('towers').contains(event.target) || $('lines').contains(event.target)) return;
    if (!$('read').hidden) {
      if (!['Space', 'Enter'].includes(event.code)) return;
      event.preventDefault();
      if (!event.repeat) turnPage(); // not when you were still holding the jump
      return;
    }
    if (event.code === 'Enter' && marked !== null && game.control === 'aim') { event.preventDefault(); const one = g.things[g.fixed.at.get(marked)]; marked = null; if (!one.gone) use(one); return; }
    if (event.code === 'KeyR') return begin(game);
    if (event.code === 'KeyC' && together?.people.length && !ownKey('KeyC')) { event.preventDefault(); showLines(true); return; }
    if (event.code === 'KeyT') { hasWires = !hasWires; return; }
    const own = ownKey(event.code);
    if (own) {
      event.preventDefault();
      held.add(own);
      if (!event.repeat) pressed.add(own);
      return;
    }
    const key = KEYS[event.code];
    if (!key || (event.target.closest?.('button') && key === 'jump')) return;
    event.preventDefault();
    if (game.control === 'mouse') return point(key);
    if (game.control === 'aim') return aimWith(key, event.repeat);
    held.add(key);
    if (!event.repeat) pressed.add(key);
  });
  addEventListener('keyup', (event) => { steer.delete(KEYS[event.code]); held.delete(KEYS[event.code]); held.delete(ownKey(event.code)); });
  addEventListener('blur', () => { held.clear(); steer.clear(); if (g?.state === 'play' && !isPaused) pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && g?.state === 'play' && !isPaused) pause(); });

  // In a game where you point, the keys walk from place to place
  let marked = null;
  const places = () => g.things.filter((b) => (b.type === 'spot' && b.seen && !b.gone) || Motor.canClick(g, b));
  function point(key) {
    const all = places().filter(({ seen }) => seen);
    if (!all.length) return;
    const now = all.find(({ id }) => id === marked);
    if (!now) { marked = all[0].id; return; }
    if (key === 'jump') return use(now);
    const [dx, dy] = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[key] || [0, 0];
    const best = all.filter((one) => one !== now && (one.x - now.x) * dx + (one.y - now.y) * dy > 0.5)
      .sort((a, b) => cost(a) - cost(b))[0];
    function cost(one) { const along = (one.x - now.x) * dx + (one.y - now.y) * dy; const beside = Math.abs((one.x - now.x) * dy) + Math.abs((one.y - now.y) * dx); return along + beside * 2; }
    if (best) marked = best.id;
  }
  // ---------- a ball that you drag ----------
  let hold = null; // { id, x, y }: the ball, and where it is held. from: where the finger went down
  const steer = new Set(); // the arrows that are down, in a game where you only drag
  const drags = () => g.things.filter((b) => Motor.canDrag(g, b));
  function grab(event, x, y) {
    const isMouse = event.pointerType === 'mouse';
    const away = (b) => Math.hypot(b.x + b.w / 2 - x, b.y + b.h / 2 - y) - b.w / 2;
    const b = drags().filter((one) => away(one) * view.scale <= (isMouse ? 10 : 34)).sort((one, other) => away(one) - away(other))[0];
    if (!b) return false;
    const { x: homeX, y: homeY } = Motor.middle(b);
    // On a phone a cell is small. Then you can move your finger further than the ball goes, so you can still aim well
    const slow = b.way === 'pull' ? Math.min(1, (b.far * view.scale) / 120) : 1;
    hold = { id: b.id, x: homeX, y: homeY, homeX, homeY, slow, pointer: event.pointerId, fromX: event.clientX, fromY: event.clientY };
    canvas.setPointerCapture(event.pointerId);
    return true;
  }
  function dragTo(event) {
    hold.x = hold.homeX + ((event.clientX - hold.fromX) / view.scale) * hold.slow;
    hold.y = hold.homeY + ((event.clientY - hold.fromY) / view.scale) * hold.slow;
  }
  // With the keys: the arrows pull, space lets go. E goes to the next button, Enter presses it
  function aimWith(key, isRepeat) {
    if (key === 'jump') { if (hold && !hold.pointer) hold = null; return; }
    if (key === 'use') {
      const all = places().filter(({ seen }) => seen);
      if (all.length && !isRepeat) marked = all[(all.findIndex(({ id }) => id === marked) + 1) % all.length].id;
      return;
    }
    if (!['left', 'right', 'up', 'down'].includes(key)) return;
    steer.add(key);
    const b = hold ? null : drags()[0];
    if (b) hold = { id: b.id, ...Motor.middle(b), homeX: Motor.middle(b).x, homeY: Motor.middle(b).y };
  }
  function steerBall(passed) {
    if (!hold) return;
    const b = g.things[g.fixed.at.get(hold.id)];
    if (b.gone || (b.type === 'ball' && !b.isDragged && !Motor.canDrag(g, b))) { hold = null; return; }
    const by = passed * (b.way === 'pull' ? 2.5 : 8);
    const old = { x: hold.x, y: hold.y };
    hold.x += (steer.has('right') - steer.has('left')) * by;
    hold.y += (steer.has('down') - steer.has('up')) * by;
    if (b.way === 'pull' && !hold.pointer && Math.hypot(hold.x - hold.homeX, hold.y - hold.homeY) > b.far) Object.assign(hold, old);
  }
  function use(b) {
    if (b.type === 'spot') choose(b.id);
    else click = { ...Motor.middle(b), id: b.id };
  }
  const canvas = $('screen');
  canvas.addEventListener('pointerdown', (event) => {
    if (isPaused || g.state !== 'play' || g.reads !== null || g.fight || g.draws !== null) return;
    if (g.film) { event.preventDefault(); return talkOn(); }
    event.preventDefault();
    canvas.focus({ preventScroll: true });
    const x = event.clientX / view.scale + view.x;
    const y = event.clientY / view.scale + view.y;
    if (hold?.pointer) return; // one at a time
    if (grab(event, x, y)) { marked = null; choose(null); return; }
    // On a phone a tile is smaller than a finger: the nearest one within 24 pixels is good too
    const away = (one) => Math.hypot(Math.max(one.x - x, 0, x - one.x - one.w), Math.max(one.y - y, 0, y - one.y - one.h)) * view.scale;
    const b = places().filter((one) => (one.seen || event.pointerType === 'mouse') && away(one) <= (event.pointerType === 'mouse' ? 0 : 24)).sort((one, other) => away(one) - away(other))[0];
    const isTap = b?.type === 'draw' && event.pointerType !== 'mouse' && !Motor.isStill(g); // in a big area your finger can also be for walking
    if (b && !isTap) { marked = null; use(b); return; }
    tapped = isTap ? { b, x: event.clientX, y: event.clientY, time: performance.now() } : null;
    if (Motor.isStill(g)) { marked = null; choose(null); return; }
    if (event.pointerType === 'mouse' || stick.id !== null) return;
    Object.assign(stick, { id: event.pointerId, fromX: event.clientX, fromY: event.clientY });
    $('stick').style.cssText = `left:${event.clientX}px;top:${event.clientY}px`;
    $('stick').hidden = false;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (hold && event.pointerId === hold.pointer) return dragTo(event);
    if (event.pointerId !== stick.id) return;
    const dx = event.clientX - stick.fromX;
    const dy = event.clientY - stick.fromY;
    const size = Math.max(50, Math.hypot(dx, dy));
    stick.x = dx / size;
    stick.y = dy / size;
    $('stick').firstElementChild.style.transform = `translate(${stick.x * 44}px, ${stick.y * 44}px)`;
  });
  let tapped = null;
  function letGo(event) {
    if (event?.type === 'pointerup' && tapped && Math.hypot(event.clientX - tapped.x, event.clientY - tapped.y) < 12 && performance.now() - tapped.time < 400) use(tapped.b);
    tapped = null;
    if (!event || event.pointerId === hold?.pointer) hold = null;
    if (event && event.pointerId !== stick.id) return;
    Object.assign(stick, { x: 0, y: 0, id: null });
    $('stick').hidden = true;
    $('stick').firstElementChild.style.transform = '';
  }
  for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, letGo);
  const hasUse = () => !['mouse', 'aim'].includes(game.control) && game.blocks.some(({ use: isForUse, type }) => isForUse || type === 'draw');
  function touchButtons() {
    const list = [...(hasUse() ? [['use', 'Gebruik', 'Use']] : []), ...({ jump: [...(game.low === 'none' ? [] : [['down', ...(game.low === 'slide' ? ['Glij', 'Slide'] : ['Buk', 'Duck'])]]), ['jump', 'Spring', 'Jump']], step: [['undo', 'Terug', 'Undo']] }[game.control] || [])];
    const { key: { options: names }, icon: { options: icons } } = Blokken.BLOCKS.press.set;
    const own = new Map();
    for (const b of game.blocks) if (b.type === 'press' && !own.has(b.key)) own.set(b.key, b);
    ownButtons.clear();
    $('buttons').hidden = !own.size && (!isTouch || !list.length);
    $('buttons').classList.toggle('is-touch', isTouch);
    $('buttons').replaceChildren(...[...own].map(([key, b]) => [`key:${key}`, b]).concat(isTouch ? list : []).map(([key, nl, en]) => {
      const isOwn = typeof nl === 'object';
      const el = button(isOwn ? '' : both(nl, en), isOwn ? 'box-own' : '', () => {});
      if (isOwn) {
        const name = SpelBeeld.say(names[nl.key]);
        const text = SpelBeeld.say(nl.text).trim();
        el.append(Object.assign(document.createElement('i'), { textContent: SpelBeeld.say(icons[nl.icon]) }), ...(isTouch ? [] : [Object.assign(document.createElement('kbd'), { textContent: name })]));
        el.setAttribute('aria-label', text || name);
        el.title = text;
        el.tabIndex = -1; // the key itself does the same
        ownButtons.set(key, el);
      }
      el.addEventListener('pointerdown', (event) => { event.preventDefault(); el.setPointerCapture(event.pointerId); held.add(key); pressed.add(key); });
      for (const end of ['pointerup', 'pointercancel']) el.addEventListener(end, () => held.delete(key));
      return el;
    }));
  }

  // A button of the maker is only there when it does something, and it fills up again when you have to wait
  function showOwn() {
    for (const [key, el] of ownButtons) {
      const all = g.things.filter((b) => b.type === 'press' && `key:${b.key}` === key && Motor.isForKey(g, b));
      if (el.hidden !== !all.length) el.hidden = !all.length;
      if (!all.length) { held.delete(key); continue; }
      el.classList.toggle('is-down', held.has(key));
      el.style.setProperty('--wait', Math.min(...all.map((b) => Motor.cooling(g, b))).toFixed(2));
    }
  }

  // ---------- drawing ----------
  const pen = SpelTeken({ stage: $('stage'), canvas, both, button, sound: (kind) => sound(kind === 'bad' ? 'poor' : kind) });
  let sketched = null; // what he drew, for the engine
  function pencil() {
    held.clear();
    letGo();
    choose(null);
    pen.open(g.things[g.fixed.at.get(g.draws)], view.scale, (lines) => { sketched = lines; pressed.clear(); canvas.focus({ preventScroll: true }); });
  }

  // ---------- a fight in turns ----------
  let fighting = null; // the one of g.fight that is going on
  let fought = null; // { end, mine }: how it ended, for the engine
  const loadFight = () => new Promise((done, reject) => { if (window.Gevecht) done(); else document.head.append(Object.assign(document.createElement('script'), { src: 'js/gevecht.js', onload: done, onerror: reject })); });
  const FIGHTS = { slime: ['ren', 'golf', 'pik'], ghost: ['schaduw', 'golf', 'cape'], robot: ['gooi', 'ren', 'golf'] };
  const isText = (text) => [].concat(text).some((one) => one.trim());
  function helper(now) { // the buddy that is with you
    const b = now.buddy !== null && now.things[now.fixed.at.get(now.buddy)];
    if (!b || b.gone) return null;
    const own = SpelBeeld.figure(now, b, { idle: b.pic, hit: b.picHit, hurt: b.picHurt });
    const looks = SpelBeeld.buddyOf(b.look);
    return own || looks ? { ...looks, draw: own, name: SpelBeeld.say(isText(b.called) ? b.called : Blokken.BLOCKS.buddy.set.look.options[b.look]) } : null;
  }
  async function fight() {
    const now = g;
    fighting = now.fight;
    const { id, isFirst } = fighting;
    const one = now.enemies.find((other) => other.id === id);
    held.clear();
    letGo();
    choose(null);
    const b = now.things[now.fixed.at.get(one.from)]; // the block it came from: an enemy or a maker of them
    const start = now.things.find(({ type }) => type === 'start') || {};
    const { level, hp, energy, bag } = now.mine;
    const most = Motor.mostOf(level);
    const mine = { level, hp, energy, most: most.hp, energyMost: most.energy, bag: { ...bag }, isGrown: now.game.grow };
    const gain = Motor.gainOf(now, one);
    const after = [...(gain.xp ? [[`+${gain.xp} ervaring!`, `+${gain.xp} experience!`]] : []), ...(gain.level > level ? [[`LEVEL ${gain.level}! Meer ❤ en ⚡, en je slaat harder.`, `LEVEL ${gain.level}! More ❤ and ⚡, and you hit harder.`]] : [])];
    const before = musicNow;
    const song = [b.fightSong, now.game.fightSong].find((which) => now.game.songs.some((other) => other.id === which));
    let end = 'won'; // when it does not load the game goes on
    try {
      const small = document.createElement('canvas'); // so small that it is vague when it is big again
      small.width = 90;
      small.height = Math.max(20, Math.round((90 * canvas.height) / canvas.width));
      const c = small.getContext('2d');
      c.drawImage(canvas, 0, 0, small.width, small.height);
      const [red, green, blue] = c.getImageData(45, small.height - 3, 1, 1).data;
      await loadFight();
      if (song) setMusic(song);
      const place = [one.arena, now.game.arena].map((which) => now.game.pics.find(({ id: other, wide }) => other === which && wide)).find(Boolean);
      end = await Gevecht.start({
        kind: 'eigen', isFirst, mine, partner: helper(now), hero: { parts, avatar, name: SpelBeeld.say(['Jij', 'You']), draw: SpelBeeld.figure(now, start, { idle: start.me, hit: start.meHit, hurt: start.meHurt }) },
        foe: {
          flee: one.flee, group: Math.round(b.group), punch: b.punch, called: b.called, hello: b.hello, bye: isText(b.bye) ? b.bye : null, after, hasDown: b.picDown > 0, high: Math.min(290, 110 + (one.w / 0.76) * 55),
          hp: Math.min(400, 6 + Math.ceil(one.health) * 4), color: one.color, isMuted, hasMusic: Boolean(music), view: small, arena: place ? (time) => Plaatjes.canvas(place, time) : null, ground: `rgb(${red * 0.6 + 20} ${green * 0.6 + 14} ${blue * 0.6 + 26})`,
          attacks: [...new Set([...(b.trick !== 'auto' ? [b.trick] : one.act === 'fly' ? ['cape', 'gooi'] : FIGHTS[one.look]), ...(b.trick2 === 'none' ? [] : [b.trick2])])], draw: (ctx, high, time, state, since) => SpelBeeld.foe(ctx, one, now, high, time, state, since),
        },
      });
    } catch (problem) { console.warn(problem); }
    if (g !== now) return;
    if (song) setMusic(before);
    fought = { end, mine };
    held.clear(); // js/gevecht.js took the keyup, so a key that was down would stay down
    steer.clear();
    pressed.clear();
    canvas.focus({ preventScroll: true });
  }

  // ---------- reading a text button ----------
  let reading = null; // { id, pages, page }
  let isRead = false; // tells the game that it can go on
  function showRead() {
    if (g.reads === (reading?.id ?? null)) return;
    if (g.reads === null) { reading = null; $('read').hidden = true; return; }
    const text = SpelBeeld.say(g.things[g.fixed.at.get(g.reads)].text);
    reading = { id: g.reads, page: 0, pages: text.split(/\n\s*\n/).map((one) => one.trim()).filter(Boolean) };
    held.clear();
    letGo();
    choose(null);
    showPage();
  }
  function showPage() {
    const { page, pages } = reading;
    $('read-text').textContent = pages[page] || '';
    $('read-page').textContent = pages.length > 1 ? `${page + 1} / ${pages.length}` : '';
    $('read-next').innerHTML = page < pages.length - 1 ? both('Volgende', 'Next') : both('Oké', 'OK');
    $('read').hidden = false;
    $('read').focus({ preventScroll: true });
  }
  function turnPage() {
    if (!reading) return;
    reading.page += 1;
    if (reading.page < reading.pages.length) return showPage();
    isRead = true;
    canvas.focus({ preventScroll: true });
  }
  $('read-next').addEventListener('click', turnPage);

  // ---------- a short film: what somebody says ----------
  let talk = null; // { key, text, shown }
  let isSkipped = false;
  let isFilming = false;
  function showFilm(passed) {
    if (Boolean(g.film) !== isFilming) {
      isFilming = Boolean(g.film);
      $('stage').classList.toggle('is-film', isFilming);
      $('film-skip').hidden = !isFilming;
      held.clear();
      letGo();
      choose(null);
      if (!isPaused) canvas.focus({ preventScroll: true });
    }
    const step = g.film && g.things[g.fixed.at.get(g.film.id)].steps[g.film.at];
    const isSaid = step?.does === 'say' && isText(step.text);
    if (!isSaid) { if (talk) { talk = null; $('film').hidden = true; } return; }
    const key = `${g.film.id} ${g.film.at}`;
    if (talk?.key !== key) {
      const one = Motor.actorOf(g, step.who);
      const b = one && (one.from ? g.things[g.fixed.at.get(one.from)] : one);
      const name = one === g.player ? ['Jij', 'You'] : b?.called && isText(b.called) ? b.called : b?.type === 'buddy' ? Blokken.BLOCKS.buddy.set.look.options[b.look] : '';
      talk = { key, text: SpelBeeld.say(step.text), shown: isCalm ? Infinity : 0, pitch: 300 + ((step.who + 2) * 97) % 260, pic: game.pics.find(({ id }) => id === step.pic) };
      $('film-who').textContent = SpelBeeld.say(name); // text, never HTML
      $('film').setAttribute('aria-label', talk.text);
      $('film-pic').hidden = !talk.pic;
      $('film').hidden = false;
    }
    if (talk.pic) {
      const [c, picture] = [$('film-pic').getContext('2d'), Plaatjes.canvas(talk.pic, performance.now() / 1000)];
      c.imageSmoothingEnabled = false;
      c.clearRect(0, 0, 64, 64);
      c.drawImage(picture, 0, 0, 64, 64);
    }
    if (!isPaused && talk.shown < talk.text.length) {
      const old = Math.floor(talk.shown);
      talk.shown += passed * 45;
      if (Math.floor(old / 3) !== Math.floor(talk.shown / 3) && /\S/.test(talk.text[old] || '')) beep(talk.pitch, talk.pitch * 0.9, 0.035, { loud: 0.012 });
    }
    const [said, rest] = $('film-text').children;
    const now = talk.text.slice(0, talk.shown);
    if (said.textContent !== now) { said.textContent = now; rest.textContent = talk.text.slice(now.length); }
  }
  function talkOn() { // first all of it, and then the next one
    if (!talk || isPaused) return;
    if (talk.shown < talk.text.length) talk.shown = Infinity; else isRead = true;
  }
  $('film-next').addEventListener('click', () => { talkOn(); canvas.focus({ preventScroll: true }); });
  $('film-skip').addEventListener('click', () => { if (g.film && !isPaused) isSkipped = true; canvas.focus({ preventScroll: true }); });

  // ---------- building towers ----------
  function choose(id) {
    chosen = id;
    wanted = null;
    $('towers').hidden = id === null;
    if (id === null) { canvas.focus({ preventScroll: true }); return; }
    const b = g.things[g.fixed.at.get(id)];
    const list = b.tower ? [b.tower] : Object.keys(Motor.TOWERS);
    const isFull = b.level >= Motor.MAX_LEVEL;
    $('towers').replaceChildren(...list.map((tower) => {
      const { name, text } = Motor.TOWERS[tower];
      const price = Motor.priceOf(b, tower);
      const el = button(`<span>${both(...name)}${b.tower ? ` ${b.level}${isFull ? '' : ` → ${b.level + 1}`}` : ''}</span><b>${isFull ? '' : `● ${price}`}</b><small>${isFull ? both('Beter wordt hij niet', 'It does not get better') : both(...text)}</small>`, '', () => {
        if (Motor.build(g, id, tower)) choose(null);
      });
      el.dataset.price = isFull ? Infinity : price;
      for (const kind of ['pointerenter', 'focus']) el.addEventListener(kind, () => { wanted = tower; });
      return el;
    }), button(both('Sluiten', 'Close'), '', () => choose(null)));
    placeTowers();
    if (Motor.isStill(g)) $('towers').querySelector('button:not(:disabled)')?.focus(); // else the keys are for walking
  }
  function placeTowers() {
    if (chosen === null) return;
    const b = g.things[g.fixed.at.get(chosen)];
    const box = $('towers');
    for (const el of box.querySelectorAll('[data-price]')) el.disabled = g.money < Number(el.dataset.price);
    const x = (b.x + b.w / 2 - view.x) * view.scale;
    const y = (b.y - view.y) * view.scale;
    const [w, h] = [box.offsetWidth, box.offsetHeight];
    const isAbove = y - h - 8 > 0;
    box.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, x - w / 2))}px`;
    box.style.top = `${Math.max(8, Math.min(innerHeight - h - 8, isAbove ? y - h - 8 : y + b.h * view.scale + 8))}px`;
  }

  // ---------- what is on top of the game ----------
  let hudNow = '';
  const safe = (text) => text.replace(/[&<>"']/g, (one) => `&#${one.charCodeAt(0)};`); // somebody made this text
  const numbers = () => g.things.filter((b, i, all) => b.type === 'number' && b.show && all.findIndex((one) => one.type === 'number' && one.show && one.nr === b.nr) === i);
  function showHud() {
    const list = [];
    if (game.control === 'car') {
      const finish = g.things.find(({ type }) => type === 'finish');
      if (finish) list.push(`<span>${both('Ronde', 'Lap')} ${Math.min(finish.laps, g.lap + 1)}/${finish.laps}</span>`);
      if (g.things.some(({ type }) => type === 'racer')) list.push(`<span>${both('Plek', 'Place')} ${Motor.placeNow(g)}</span>`);
    }
    if (Number.isFinite(g.lives)) list.push(`<span class="box-lives" aria-label="${g.lives} levens / lives">${g.lives > 5 ? `❤ ${g.lives}` : '❤'.repeat(g.lives)}</span>`);
    if (g.money || game.money || g.things.some(({ type, price }) => type === 'coin' || price > 0)) list.push(`<span><i style="background:#f5c431"></i>${g.money}</span>`);
    if (game.grow) list.push(`<span>⚔️ Lv ${g.mine.level} <small>${g.mine.hp}/${Motor.mostOf(g.mine.level).hp}</small></span>`);
    if (g.things.some(({ type }) => type === 'snack')) for (const [what, icon] of Object.entries(FOOD)) if (g.mine.bag[what]) list.push(`<span>${icon} ${g.mine.bag[what]}</span>`);
    for (const [color, many] of Object.entries(g.keys)) if (many > 0) list.push(`<span>🔑 <i style="background:${color}"></i>${many > 1 ? many : ''}</span>`); // a clean colour, see spel-blokken.js
    for (const b of numbers()) list.push(`<span>${safe(SpelBeeld.say(b.text).trim()) || '🧮'} ${g.numbers[b.nr]}</span>`);
    if (game.control === 'step') list.push(`<span>${both('Stappen', 'Steps')} ${g.moves}</span>`);
    else if (!Motor.isStill(g)) list.push(`<span>${clock(Math.floor(g.tick / 60))}</span>`);
    const html = list.join('');
    const names = together?.people.map(({ name }) => name).join(', ') || '';
    if (html + names !== hudNow) {
      $('hud').innerHTML = html;
      hudNow = html + names;
      if (names) $('hud').append(Object.assign(document.createElement('span'), { className: 'box-friends', textContent: `🤝 ${names}` })); // a name is never HTML
      $('talk').hidden = !names;
      if (!names) showLines(false);
    }
    const says = g.says && g.says.until > g.tick ? SpelBeeld.say(g.says.text) : '';
    if ($('says').textContent !== says) $('says').textContent = says;
    const count = g.wait > 0 ? String(Math.ceil(g.wait)) : '';
    if ($('count').textContent !== count) $('count').textContent = count;
  }
  // ---------- a friend in the same game ----------
  function showLines(isOpen) {
    if ($('lines').hidden === !isOpen) return;
    $('lines').hidden = !isOpen;
    $('talk').setAttribute('aria-expanded', isOpen);
    if (isOpen) $('lines').querySelector('button').focus(); else if (!isPaused) canvas.focus({ preventScroll: true });
  }
  $('lines').append(...SpelSamen.LINES.map((line, n) => button(both(...line), '', () => { together?.speak(n); showLines(false); })));
  $('talk').addEventListener('click', () => { if (g.state === 'play' && !isPaused) showLines($('lines').hidden); });
  function meet() {
    together?.leave();
    together = how.back ? null : SpelSamen.join(game, avatar, { // not while you are trying what you make
      onEnter({ name }) {
        beep(520, 780, 0.12, { shape: 'sine', loud: 0.07 });
        Spellendoos.prize('samenspel', '🤝', 'Samen erin', 'In it together');
        g.says = { text: [`${name} speelt mee!`, `${name} joined!`], until: g.tick + 150 };
      },
    });
  }
  const friendsNow = () => (together?.people || []).map(({ name, parts: looks, avatar: theirs, p, says }) => ({ name, parts: looks, avatar: theirs, p, says: says?.until > performance.now() ? says.text : null }));

  const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

  const HOW = {
    jump: ['Lopen met de pijltjes of A en D, springen met spatie. In het water zwem je omhoog met spatie.', 'Walk with the arrows or A and D, jump with space. In water you swim up with space.', 'Sleep links om te lopen, tik op de knop om te springen.', 'Drag on the left to walk, tap the button to jump.'],
    walk: ['Lopen met de pijltjes of WASD.', 'Walk with the arrows or WASD.', 'Sleep over het scherm om te lopen.', 'Drag over the screen to walk.'],
    step: ['Lopen en duwen met de pijltjes of WASD, Z is een stap terug, R is opnieuw.', 'Walk and push with the arrows or WASD, Z takes a step back, R starts over.', 'Sleep over het scherm om te lopen en te duwen.', 'Drag over the screen to walk and push.'],
    car: ['Gas en remmen met de pijltjes omhoog en omlaag, sturen met links en rechts.', 'Drive and brake with the arrows up and down, steer with left and right.', 'Sleep over het scherm: de auto rijdt die kant op.', 'Drag over the screen: the car goes that way.'],
    mouse: ['Klik op een tegel om te bouwen.', 'Click a tile to build.', 'Tik op een tegel om te bouwen.', 'Tap a tile to build.'],
    aim: ['Sleep met de muis en laat los. Of trek met de pijltjes en laat los met spatie.', 'Drag with the mouse and let go. Or pull with the arrows and let go with space.', 'Sleep met je vinger en laat los.', 'Drag with your finger and let go.'],
  };
  function over(title, texts, buttons) {
    const box = $('over');
    title.id = 'over-title';
    box.replaceChildren(title, ...texts, ...buttons);
    box.hidden = false;
    box.querySelector('button').focus();
  }
  const paragraph = (html, className = '') => { const el = document.createElement('p'); el.className = className; el.innerHTML = html; return el; };
  const heading = (nl, en) => { const el = document.createElement('h2'); el.innerHTML = both(nl, en); return el; };
  const leave = () => button(how.back ? both('Terug naar de editor', 'Back to the editor') : both('Andere game', 'Another game'), how.back ? 'pixel-button gold' : 'box-link', stop);
  const again = (className) => button(both('Opnieuw', 'Again'), className, () => begin(game));
  function pause() {
    isPaused = true;
    Muziek.hold(true);
    showLines(false);
    choose(null);
    held.clear();
    letGo();
    over(heading('Pauze', 'Pause'), [howTo()], [
      button(both('Verder', 'Go on'), 'pixel-button', go), again('pixel-button gold'),
      button(hasWires ? both('Draadjes verbergen', 'Hide the wires') : both('Laat de draadjes zien (T)', 'Show the wires (T)'), 'box-link', () => { hasWires = !hasWires; go(); }),
      button(isMuted ? both('Geluid aan', 'Sound on') : both('Geluid uit', 'Sound off'), 'box-link', () => { isMuted = !isMuted; store.set('spel-stil', isMuted ? '1' : '0'); Muziek.mute(isMuted); pause(); }),
      ...(!how.back && SpelSamen.canJoin(game) ? [button(SpelSamen.isAlone() ? both('Vrienden zien die dit ook spelen', 'See friends who play this too') : both('Liever alleen spelen', 'Rather play alone'), 'box-link', () => { SpelSamen.setAlone(!SpelSamen.isAlone()); meet(); pause(); })] : []),
      leave(),
    ]);
  }
  const howTo = () => {
    const has = (kind) => game.blocks.some(({ type }) => type === kind);
    if (game.control === 'mouse' && has('ball') && !has('spot')) return paragraph(isTouch ? both(HOW.aim[2], HOW.aim[3]) : both('Sleep met de muis en laat los.', 'Drag with the mouse and let go.'), 'box-keys');
    const more = game.control !== 'mouse' && has('spot') ? HOW.mouse : ['', '', '', ''];
    const use = hasUse() ? ['Met E gebruik je iets waar je bij staat.', 'With E you use what you stand at.', 'De knop Gebruik is voor deuren en knoppen waar je bij staat.', 'The button Use is for doors and buttons you stand at.'] : ['', '', '', ''];
    const low = (game.control === 'jump' && {
      crouch: ['Bukken doe je met omlaag.', 'You duck with down.', 'Met de knop Buk maak je jezelf klein.', 'With the button Duck you make yourself small.'],
      slide: ['Ren en druk op omlaag om te glijden.', 'Run and press down to slide.', 'Loop en druk op Glij om te glijden.', 'Walk and press Slide to slide.'],
      both: ['Bukken doe je met omlaag. Doe je dat terwijl je rent, dan glijd je.', 'You duck with down. Do that while you run, and you slide.', 'Met de knop Buk maak je jezelf klein. Doe je dat terwijl je loopt, dan glijd je.', 'With the button Duck you make yourself small. Do that while you walk, and you slide.'],
    }[game.low]) || ['', '', '', ''];
    const [nl, en, nlTouch, enTouch] = HOW[game.control].map((text, i) => [text, low[i], more[i], use[i]].filter(Boolean).join(' '));
    const out = paragraph(isTouch ? both(nlTouch, enTouch) : both(nl, en), 'box-keys');
    const own = new Set();
    for (const b of game.blocks) {
      const text = b.type === 'press' && SpelBeeld.say(b.text).trim();
      if (!text || own.has(b.key)) continue;
      own.add(b.key);
      const { key, icon } = Blokken.BLOCKS.press.set;
      out.append(document.createElement('br'), `${SpelBeeld.say(isTouch ? icon.options[b.icon] : key.options[b.key])}: ${text}`); // somebody made this text: never as HTML
    }
    return out;
  };
  function go() {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    Muziek.wake();
    if (isMusicNew) { isMusicNew = false; setMusic(game.music); }
    $('over').hidden = true;
    isPaused = false;
    pressed.clear();
    (reading ? $('read') : canvas).focus({ preventScroll: true });
  }
  function finish() {
    choose(null);
    const isWon = g.state === 'won';
    const time = clock(Math.floor(g.tick / 60));
    const text = game.control === 'car' ? both(`Je werd nummer ${g.place || '?'}. Tijd: ${time}.`, `You came in at number ${g.place || '?'}. Time: ${time}.`)
      : game.control === 'step' ? both(`In ${g.moves} stappen.`, `In ${g.moves} steps.`)
        : both(`Tijd: ${time}.${g.money ? ` Munten: ${g.money}.` : ''}`, `Time: ${time}.${g.money ? ` Coins: ${g.money}.` : ''}`);
    const counted = numbers().map((b) => `${safe(SpelBeeld.say(b.text).trim()) || '🧮'}: ${g.numbers[b.nr]}`);
    over(isWon ? heading('Gewonnen!', 'You won!') : heading('Helaas', 'Too bad'), [paragraph(text), ...(counted.length ? [paragraph(counted.join('<br>'))] : [])], [again('pixel-button'), leave()]);
  }

  // ---------- starting and stopping ----------
  function begin(next, isFirst = false) {
    quiet();
    isMusicNew = true;
    game = next;
    g = Motor.start(game, { from: how.from });
    reading = fighting = fought = sketched = null;
    pen.stop();
    isRead = isSkipped = false;
    talk = null;
    $('film').hidden = true;
    SpelBeeld.load(game);
    $('read').hidden = true;
    sparks = [];
    marked = click = null;
    hudNow = '';
    held.clear();
    steer.clear();
    letGo();
    choose(null);
    $('menu').hidden = true;
    $('stage').hidden = false;
    touchButtons();
    fit();
    isPaused = isFirst;
    ended = 0;
    if (!isFirst) return go();
    const texts = [words('p', game.goal), howTo()];
    if (isTouch && game.camera === 'whole' && innerHeight > innerWidth && game.w > game.h) texts.push(paragraph(both('Draai je telefoon, dan is alles groter.', 'Turn your phone, then everything is bigger.')));
    if (game.maker && String(game.maker).trim()) { const by = paragraph(both('Gemaakt door ', 'Made by ')); for (const span of by.children) span.append(SpelBeeld.say(game.maker)); texts.push(by); }
    over(words('h2', game.name), String(game.goal).replace(',', '').trim() ? texts : texts.slice(1), [button(both('Spelen', 'Play'), 'pixel-button', go), button(both('Bewerk een kopie', 'Edit a copy'), 'box-link', () => { const one = game; stop(); window.Spelmaker.open(one); }), leave()]);
  }
  // back: comes from the editor and goes back there. from: the place to begin
  function play(next, { back = null, from = null } = {}) {
    how = { back, from };
    begin(next, !back);
    meet();
  }
  function stop() {
    quiet();
    together?.leave();
    together = null;
    $('talk').hidden = true;
    showLines(false);
    pen.stop();
    const { back } = how;
    how = {};
    g = null;
    isPaused = true;
    $('over').hidden = $('stage').hidden = true;
    if (back) return back();
    $('menu').hidden = false;
    $('menu').querySelector('button')?.focus({ preventScroll: true });
  }
  let ratio = 1;
  function fit() {
    ratio = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(innerWidth * ratio);
    canvas.height = Math.round(innerHeight * ratio);
  }
  addEventListener('resize', () => { if (g) fit(); });
  $('pause').addEventListener('click', () => { if (g.state === 'play') pause(); });

  let last = 0;
  let left = 0;
  let ended = 0; // a moment to see what happened, before the end screen
  function frame(now) {
    requestAnimationFrame(frame);
    const passed = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!g) return;
    together?.follow(g, passed);
    if (!isPaused) {
      const others = together?.people.length ? together.people.map(({ p }) => p).filter(({ w }) => w) : undefined;
      steerBall(passed);
      left += passed;
      while (left >= Motor.DT) {
        left -= Motor.DT;
        const input = { stick: { x: stick.x, y: stick.y }, click, close: isRead, skip: isSkipped, fight: fought?.end, mine: fought?.mine, drawn: sketched, drag: hold, others };
        isRead = isSkipped = false;
        if (fought) fought = fighting = null;
        sketched = null;
        for (const key of [...held, ...pressed]) input[key] = true;
        pressed.clear();
        click = null;
        Motor.step(g, input);
      }
      for (const event of g.events.splice(0)) react(event);
      for (const one of sparks) { one.x += one.dx * passed; one.y += one.dy * passed; one.life -= passed * (one.fast || 1); }
      sparks = sparks.filter(({ life }) => life > 0);
      if (g.state !== 'play') {
        ended += passed;
        if (ended > 1.1) { isPaused = true; finish(); }
      }
    }
    together?.move(g);
    if (g.draws !== null && !pen.isOn && !sketched) pencil();
    view = SpelBeeld.draw(canvas.getContext('2d'), g, { ...(pen.isOn ? { camera: asCamera(pen.camera(view, passed)), drawing: g.draws } : {}), friends: friendsNow(), mine: together?.mine?.until > performance.now() ? together.mine.text : null, width: innerWidth, height: innerHeight, ratio, time: now / 1000, parts, avatar, wires: hasWires, sparks, chosen: chosen ?? null, tower: wanted });
    if (pen.isOn) pen.paint(canvas.getContext('2d'), view, ratio);
    if (marked !== null && chosen === null) mark();
    placeTowers();
    showHud();
    showOwn();
    showRead();
    showFilm(passed);
    if (g.fight && !fighting) fight();
  }
  const asCamera = ({ scale, x, y }) => ({ scale: scale / SpelBeeld.U, x, y });
  function mark() { // where the keys are
    const b = g.things[g.fixed.at.get(marked)];
    if (b.gone) { marked = null; return; }
    const c = canvas.getContext('2d');
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.lineWidth = 4;
    c.strokeStyle = '#fff';
    c.strokeRect((b.x - view.x) * view.scale - 3, (b.y - view.y) * view.scale - 3, b.w * view.scale + 6, b.h * view.scale + 6);
  }
  requestAnimationFrame(frame);

  // ---------- the menu ----------
  const say = (html, isBad = false) => { $('status').innerHTML = html; $('status').classList.toggle('bad', isBad); };
  async function save(one, id, extension = SpelBestand.EXTENSION) {
    const file = await SpelBestand.pack(one, extension === SpelBestand.EXTENSION, extension);
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = `${id}${extension}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  }
  async function openFile(file) {
    if (!file) return;
    say('');
    try {
      play(await SpelBestand.open(file));
    } catch (problem) {
      if (problem.message === 'other') return window.Spelmaker.takeThing(file, say);
      const rest = await SpelHerstel.open(file).catch(() => null);
      if (rest) return rest.isWhole ? play(rest.game) : rescued(rest);
      say({
        newer: both('Deze game is gemaakt met een nieuwere versie. Ververs de pagina.', 'This game was made with a newer version. Refresh the page.'),
        broken: both('Dit bestand is kapot, en er was niks meer uit te redden.', 'This file is broken, and there was nothing left to save.'),
        'too big': both('Dit bestand is te groot.', 'This file is too big.'),
      }[problem.message] || both('Dit is geen .mggame.', 'This is not a .mggame.'), true);
    }
  }
  // It was damaged, and js/spel-herstel.js got this out of it. The visitor has to know that before playing
  function rescued({ game, blocks, wires, lost }) {
    const box = document.createElement('dialog');
    box.className = 'send-dialog rescue-dialog';
    box.setAttribute('aria-labelledby', 'rescue-title');
    const count = (many, one, more) => `${many} ${many === 1 ? one : more}`;
    box.innerHTML = `<h2 id="rescue-title">⚠ ${both('Hersteld bestand', 'Recovered file')}</h2>
      <p><b class="rescue-name"></b></p>
      <p>${both('Dit bestand was beschadigd. We hebben eruit gehaald wat nog te lezen was, maar er kan iets missen of verkeerd staan.', 'This file was damaged. We got out of it what could still be read, but something can be missing or wrong.')}</p>
      <p>${both(`Gered: ${count(blocks, 'blok', 'blokken')} en ${count(wires, 'draadje', 'draadjes')}.`, `Saved: ${count(blocks, 'block', 'blocks')} and ${count(wires, 'wire', 'wires')}.`)}${lost ? ` ${both(`Beschadigd: minstens ${count(lost, 'stukje', 'stukjes')}.`, `Damaged: at least ${count(lost, 'piece', 'pieces')}.`)}` : ''}</p>
      <p>${both('Heb je nog een ander exemplaar? Gebruik dan liever dat.', 'Do you have another copy? Then use that one.')}</p>`;
    box.querySelector('.rescue-name').replaceWith(words('b', game.name));
    const foot = document.createElement('footer');
    const choice = (nl, en, className, work) => foot.append(button(both(nl, en), className, () => { box.close(); work?.(); }));
    choice('Nakijken in de maker', 'Check it in the editor', 'send-go', () => window.Spelmaker.open(game));
    choice('Toch spelen', 'Play anyway', 'box-link', () => play(game));
    choice('Sluiten', 'Close', 'box-link');
    box.append(foot);
    box.addEventListener('close', () => box.remove());
    document.body.append(box);
    box.showModal();
  }
  $('open').addEventListener('click', () => $('file').click());
  $('file').addEventListener('change', () => { openFile($('file').files[0]); $('file').value = ''; });
  addEventListener('dragover', (event) => event.preventDefault());
  addEventListener('drop', (event) => { event.preventDefault(); if (!$('menu').hidden) openFile(event.dataTransfer.files[0]); });

  // A game in the menu: a picture of its first moment, its name and what you can do with it
  const ready = Promise.all([Avatar.layers(avatar).catch(() => null), document.fonts?.load('600 20px "Pixelify Sans"'), SpelBeeld.load({ blocks: [{ type: 'buddy', look: 'Toaf' }] })]);
  function paint(picture, one) {
    Promise.all([ready, SpelBeeld.load(one)]).then(([[layers]]) => {
      const first = Motor.preview(one);
      SpelBeeld.draw(picture.getContext('2d'), first, { width: picture.width, height: picture.height, time: 1, parts: layers, avatar });
    });
  }
  function card(one, kind, buttons) {
    const li = document.createElement('li');
    const picture = document.createElement('canvas');
    picture.width = 640;
    picture.height = 360;
    paint(picture, one);
    const text = document.createElement('div');
    text.append(words('small', kind), words('h2', one.name), words('p', one.goal));
    const foot = document.createElement('footer');
    foot.append(...buttons);
    li.append(picture, text, foot);
    return li;
  }
  $('games').append(...Voorbeelden.list.map(({ id, make, kind }) => {
    const one = make();
    return card(one, kind, [
      button(both('Spelen', 'Play'), 'pixel-button', () => play(one)),
      button(both('Bewerk een kopie', 'Edit a copy'), 'box-link', () => window.Spelmaker.open(one)),
      button(both('Bewaar als .mggame', 'Save as .mggame'), 'box-link', () => save(one, id)),
    ]);
  }));

  // For the editor (spel-maker.js), and now() is to look at in the console
  // An achievement of js/eggs.js, which is not on this page: the name and icon are the same as there
  function prize(id, icon, nl, en) {
    try {
      const got = JSON.parse(localStorage.getItem('prestaties')) || {};
      if (got[id]) return;
      localStorage.setItem('prestaties', JSON.stringify({ ...got, [id]: new Date().toISOString() }));
    } catch {
      return; // no storage: you would get it again and again
    }
    const box = document.createElement('div');
    box.className = 'eggs-toasts';
    box.setAttribute('role', 'status');
    box.innerHTML = `<div class="eggs-toast"><span class="eggs-toast-icon" aria-hidden="true">${icon}</span><span><b>${both('Prestatie gehaald!', 'Achievement unlocked!')}</b>${both(nl, en)}</span></div>`;
    (document.querySelector('dialog[open]') || document.body).append(box); // an open window is in front of everything else
    setTimeout(() => box.remove(), 6000);
  }

  window.Spellendoos = { now: () => g, play, save, card, paint, button, both, avatar, ready, store, prize };
})();
