// Het Licht Komt Later: you are a lighthouse, and your light arrives four seconds late. The rules, and what the messages mean,
// are in server/src/spellen/lichtkomtlater.js. This file draws the night, and sends where you aim.
(function () {
  const LONG = 1600; // the sea: p goes from the start to the harbour, c is across
  const WIDE = 720;
  const DELAY = 4000;
  const LIGHT = 105; // how big a light looks, in the sea
  const [SAIL, SINK, SWIM, HOME] = [0, 1, 2, 3];
  const COLOURS = ['#ffd866', '#ff8f70', '#7fe3c4', '#8fc7ff', '#f7a8d8', '#c3e86b', '#c9a9ff', '#ffffff'];
  const SHOUTS = [['Joehoe!', 'Yoo-hoo!'], ['Kijk uit!', 'Look out!'], ['Help!', 'Help!']];
  const FONT = '"Pixelify Sans", system-ui, sans-serif';
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isPoster = new URLSearchParams(location.search).has('poster');
  const $ = (id) => document.getElementById(id);
  const game = $('game');
  const canvas = $('sea');
  const ctx = canvas.getContext('2d');
  const wave = (t) => Math.sin(t * Math.PI * 2);
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

  // For the pictures in the arcade: ?poster draws a poster, ?foto leaves out the words
  const isPhoto = new URLSearchParams(location.search).has('foto');
  let view; // how the sea lies on this screen: see measure()
  let night; // the painted background
  let state; // of this round: see reset()

  function reset() {
    state = {
      goal: 0, saved: 0, left: 180, length: 180, phase: 0, rocks: [], boats: new Map(), lamps: new Map(), queen: 0, gull: null, bits: [], bubbles: new Map(),
      aim: { p: 260, c: WIDE / 2 }, aims: [], changed: 0, sent: 0, isDirty: false, step: 0, news: null, brought: 0, over: 0, keys: new Set(),
    };
  }
  reset();

  // ---------- the screen ----------
  // On a wide screen the boats sail to the right, with the towers on the horizon. On a phone they sail up, between the towers.
  function measure() {
    const w = innerWidth;
    const h = innerHeight;
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const isTall = h > w;
    game.classList.toggle('is-tall', isTall);
    if (isTall) {
      const s = Math.min((h - 56 - 118) / LONG, (w - 84) / WIDE);
      view = { w, h, dpr, isTall, s, x: (w - WIDE * s) / 2, y: 56 + (h - 56 - 118 - LONG * s) / 2, tower: clamp((w - WIDE * s) / 2 * 1.9, 104, 170) };
    } else {
      const tower = clamp(h * 0.25, 74, 230);
      const s = Math.min((h - tower - 56) / WIDE, (w - 100) / LONG);
      view = { w, h, dpr, isTall, s, x: 88 + (w - 100 - LONG * s) / 2, y: tower + 12 + (h - tower - 56 - WIDE * s) / 2, tower };
    }
    paintNight();
  }
  const place = (p, c) => (view.isTall ? { x: view.x + c * view.s, y: view.y + (LONG - p) * view.s } : { x: view.x + p * view.s, y: view.y + c * view.s });
  const inSea = (x, y) => (view.isTall ? { p: LONG - (y - view.y) / view.s, c: (x - view.x) / view.s } : { p: (x - view.x) / view.s, c: (y - view.y) / view.s });

  // A number that is always the same for the same seed, so the houses do not move
  const chance = (seed) => { const x = Math.sin(seed * 127.1) * 43758.5; return x - Math.floor(x); };

  function paintNight() {
    const { w, h, dpr, isTall, tower } = view;
    night = document.createElement('canvas');
    night.width = canvas.width;
    night.height = canvas.height;
    const c = night.getContext('2d');
    c.scale(dpr, dpr);
    const shore = isTall ? 0 : view.y - 34; // the horizon
    const water = c.createLinearGradient(0, shore, 0, h);
    for (const [at, colour] of [[0, '#1f5a78'], [0.35, '#164463'], [1, '#0c2943']]) water.addColorStop(at, colour);
    c.fillStyle = water;
    c.fillRect(0, 0, w, h);
    if (!isTall) {
      const sky = c.createLinearGradient(0, 0, 0, shore);
      sky.addColorStop(0, '#0a1430');
      sky.addColorStop(1, '#34406f');
      c.fillStyle = sky;
      c.fillRect(0, 0, w, shore);
      for (let i = 0; i < 90; i++) {
        c.fillStyle = `rgb(255 245 214 / ${0.25 + chance(i + 7) * 0.6})`;
        const size = chance(i + 3) < 0.15 ? 3 : 2;
        c.fillRect(Math.round(chance(i) * w), Math.round(chance(i + 50) * shore * 0.9), size, size);
      }
      c.fillStyle = '#243058'; // far hills
      c.beginPath();
      c.moveTo(0, shore);
      for (let x = 0; x <= w; x += 24) c.lineTo(x, shore - 7 - chance(Math.round(x / 24)) * tower * 0.09 - wave(x / 420) * 5);
      c.lineTo(w, shore);
      c.fill();
    }
    // The harbour: planks, and houses with somebody waiting up
    const edge = place(1490, 0);
    c.save();
    if (isTall) {
      c.fillStyle = '#5a3f33';
      c.fillRect(0, 0, w, edge.y);
      c.fillStyle = '#3c2a27';
      for (let x = 0; x < w; x += 22) c.fillRect(x, 0, 2, edge.y);
      c.fillStyle = '#7b5844';
      c.fillRect(0, edge.y - 5, w, 5);
      c.fillStyle = '#241b22';
      for (let x = 10; x < w; x += 44) c.fillRect(x, edge.y, 8, 9);
      houses(c, 0, w, Math.max(30, edge.y - view.s * 104));
    } else {
      const top = view.y - 34;
      c.fillStyle = '#5a3f33';
      c.fillRect(edge.x, top, w - edge.x, h - top);
      c.fillStyle = '#3c2a27';
      for (let y = top; y < h; y += 22) c.fillRect(edge.x, y, w - edge.x, 2);
      c.fillStyle = '#7b5844';
      c.fillRect(edge.x, top, 5, h - top);
      c.fillStyle = '#241b22';
      for (let y = top + 10; y < h; y += 44) c.fillRect(edge.x - 7, y, 9, 8);
      houses(c, edge.x + 6, w, top + 14);
    }
    c.restore();
  }
  function houses(c, from, to, ground) {
    const walls = ['#8e4a42', '#40607a', '#a8763d', '#4f6b57', '#74506f'];
    let x = from;
    for (let i = 0; x < to; i++) {
      const wide = 30 + chance(i + 11) * 16;
      const high = 26 + chance(i + 21) * 16;
      c.fillStyle = walls[i % walls.length];
      c.fillRect(x, ground - high, wide - 2, high);
      c.fillStyle = '#271c2b';
      c.beginPath();
      c.moveTo(x - 2, ground - high);
      c.lineTo(x + wide / 2 - 1, ground - high - 14);
      c.lineTo(x + wide, ground - high);
      c.fill();
      c.fillStyle = chance(i + 31) < 0.75 ? '#ffd27a' : '#2b2536';
      c.fillRect(x + 6, ground - high + 7, 7, 8);
      c.fillStyle = chance(i + 41) < 0.75 ? '#ffd27a' : '#2b2536';
      c.fillRect(x + wide - 16, ground - high + 7, 7, 8);
      x += wide;
    }
  }

  // ---------- sound: soft, and only made here ----------
  let sound;
  let isMuted = false;
  function wake() {
    if (sound || !window.AudioContext) return sound?.resume();
    sound = new AudioContext();
    sound.out = sound.createGain();
    sound.out.gain.value = isMuted ? 0 : 0.5;
    sound.out.connect(sound.destination);
    return undefined;
  }
  function tone(from, to, long, loud, type = 'sine', after = 0) {
    if (!sound || document.hidden) return;
    const start = sound.currentTime + after;
    const wire = sound.createOscillator();
    const gain = sound.createGain();
    const soft = sound.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = type === 'sine' ? 4000 : 420;
    wire.type = type;
    wire.frequency.setValueAtTime(from, start);
    wire.frequency.exponentialRampToValueAtTime(to, start + long);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(loud, start + Math.min(0.08, long / 3));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + long);
    wire.connect(soft).connect(gain).connect(sound.out);
    wire.start(start);
    wire.stop(start + long);
  }
  const SOUND = {
    horn: (id) => tone(92 + (id % 5) * 14, 82 + (id % 5) * 14, 0.9, 0.35, 'sawtooth'), // everybody has an own foghorn
    crash: () => { tone(190, 45, 0.35, 0.4, 'triangle'); tone(520, 190, 0.5, 0.1, 'sine', 0.2); },
    bell: () => { for (const [i, note] of [880, 1320].entries()) tone(note, note, 0.9, 0.14, 'sine', i * 0.16); },
    gull: () => { for (let i = 0; i < 3; i++) tone(1250, 760, 0.16, 0.07, 'sine', i * 0.2); },
    click: () => tone(640, 640, 0.07, 0.08),
  };
  function mute(isOn) {
    isMuted = isOn;
    $('mute').setAttribute('aria-pressed', String(isOn));
    if (sound) sound.out.gain.value = isOn ? 0 : 0.5;
  }

  // ---------- the room ----------
  const kamer = Kamer.open({
    game: 'lichtkomtlater',
    title: ['Het Licht Komt Later', 'The Light Comes Later'],
    how: [
      ['Jij bent een vuurtoren. Sleep om je licht te richten.', 'You are a lighthouse. Drag to aim your light.'],
      ['Bootjes varen naar het licht, maar jouw licht komt pas na vier tellen aan.', 'Boats sail to the light, but yours arrives four seconds late.'],
      ['Je eigen bootje luistert alleen naar het licht van de anderen.', 'Your own boat only listens to the light of the others.'],
      ['Breng samen genoeg bootjes thuis voordat de zon opkomt.', 'Together, bring enough boats home before sunrise.'],
    ],
    min: 2,
    max: 8,
    bots: 3,
    onStart() {
      reset();
      game.hidden = false;
      game.classList.toggle('is-poster', isPoster || isPhoto);
      measure();
      wake();
      showHud();
    },
    onPlayers() {},
    onMessage(data) { HEAR[data.t]?.(data); },
    onEnd(data) { finish(data); },
  });
  window.kamer = kamer; // for a look inside with the console, and for the tests

  const colour = (id) => COLOURS[Math.max(0, kamer.players.findIndex((one) => one.id === id)) % COLOURS.length];
  const nameOf = (id) => kamer.player(id)?.name || '?';

  const HEAR = {
    begin({ goal, length, saved, left }) {
      Object.assign(state, { goal, length, saved, left });
      showHud();
    },
    r({ phase, rocks }) {
      const old = new Map(state.rocks.map((rock) => [rock.id, rock]));
      const now = performance.now();
      state.rocks = rocks.map(([id, p, c, size, isSecret]) => ({ id, p, c, size, isSecret: !!isSecret, born: old.get(id)?.born || now }));
      if (phase > state.phase) {
        state.news = { until: now + 6500, text: [['Eb! Nieuwe rotsen. De rode ziet alleen jij.', 'Low tide! New rocks. Only you can see the red ones.'], ['Het tij keert. Andere rode rotsen, en weer ziet alleen jij ze.', 'The tide turns. Other red rocks, and again only you can see them.']][phase - 1] };
        SOUND.gull();
      }
      state.phase = phase;
    },
    s({ k, n, b, l, h }) {
      const now = performance.now();
      for (const [id, p, c, mode] of b) {
        const boat = state.boats.get(id) || { id, x: p, y: c, p, c, side: 1, mode, since: now, tilt: 0 };
        const isJump = Math.hypot(p - boat.p, c - boat.c) > 90; // a new trip
        Object.assign(boat, { fromP: isJump ? p : boat.nowP ?? p, fromC: isJump ? c : boat.nowC ?? c, p, c, at: now });
        if (boat.mode !== mode) Object.assign(boat, { mode, since: now });
        state.boats.set(id, boat);
      }
      const mine = l.find(([id]) => id === kamer.me?.id)?.[3] || 0;
      const lost = state.boats.get(state.led);
      if (lost && !mine && lost.mode === SAIL && state.step > 2) say([`Te snel! ${nameOf(lost.id)} is je licht kwijt.`, `Too fast! ${nameOf(lost.id)} lost your light.`], 2400);
      state.led = mine;
      for (const boat of state.boats.values()) boat.leader = 0;
      for (const [id, p, c, led] of l) {
        if (led && (!state.boats.get(led).leader || id === kamer.me?.id)) state.boats.get(led).leader = id;
        const lamp = state.lamps.get(id);
        if (!lamp) state.lamps.set(id, { p, c, nowP: p, nowC: c, fromP: p, fromC: c, at: now, lit: now });
        else Object.assign(lamp, { fromP: lamp.nowP, fromC: lamp.nowC, p, c, at: now });
      }
      if (h && h !== state.queen) { state.queen = h; SOUND.gull(); }
      Object.assign(state, { left: k, saved: n });
      showHud();
    },
    g({ id, k }) {
      state.bubbles.set(id, { k, until: performance.now() + 2600, from: performance.now() });
      SOUND.horn(id);
      if (id === kamer.me?.id) for (const button of document.querySelectorAll('.is-sent')) button.classList.remove('is-sent');
    },
    e({ k, id, by }) {
      const boat = state.boats.get(id);
      if (!boat) return;
      const mine = kamer.me?.id;
      if (k === 'thuis') {
        SOUND.bell();
        burst(boat.p, boat.c, 16, [colour(id), '#ffd866', '#ffffff'], 1);
        if (by === mine) {
          state.brought += 1;
          say([`${nameOf(id)} is thuis, dankzij jouw licht!`, `${nameOf(id)} is home, thanks to your light!`]);
          if (state.brought === 5) window.Eggs?.unlock('lichtkomtlater'); // five boats in one night
        } else if (id === mine) say([`Je bent thuis! Zwaai even naar ${by ? nameOf(by) : 'de meeuw'}.`, `You are home! Wave to ${by ? nameOf(by) : 'the seagull'}.`]);
      } else {
        SOUND.crash();
        burst(boat.p, boat.c, 14, ['#d9f1ff', '#8fc7e6', '#9b6a45'], 0.8);
        if (by === mine && id !== mine) say([`Oei. ${nameOf(id)} volgde jouw licht, recht op de rots.`, `Oops. ${nameOf(id)} followed your light, right onto the rock.`]);
        else if (id === mine) say(by ? [`Bedankt voor het licht, ${nameOf(by)}. Even zwemmen.`, `Thanks for the light, ${nameOf(by)}. Time for a swim.`] : ['Je bootje zag geen licht, wel een rots.', 'Your boat saw no light, but it did see a rock.']);
      }
    },
  };
  const say = (text, long = 3200) => { state.news = { text, until: performance.now() + long }; };

  function burst(p, c, count, colours, power) {
    if (isPoster) return;
    for (let i = 0; i < (isCalm ? 5 : count); i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (0.4 + Math.random()) * 70 * power;
      state.bits.push({ ...place(p, c), vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 70 * power, life: 0.6 + Math.random() * 0.5, size: 3 + Math.random() * 3, colour: colours[i % colours.length] });
    }
  }

  // ---------- your hands ----------
  function aimAt(p, c) {
    const now = performance.now();
    state.aim = { p: clamp(p, 0, LONG), c: clamp(c, 0, WIDE) };
    state.aims.push({ ...state.aim, at: now });
    if (state.aims.length > 400) state.aims.shift();
    state.changed = now;
    state.isDirty = true;
    if (!state.step) Object.assign(state, { step: 1, first: now });
  }
  const isOn = () => kamer.phase === 'spel' && !game.hidden;
  function point(event) {
    if (!isOn() || (event.pointerType !== 'mouse' && !event.buttons)) return;
    const { p, c } = inSea(event.clientX, event.clientY);
    aimAt(p, c);
  }
  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture?.(event.pointerId);
    wake();
    point(event);
  });
  canvas.addEventListener('pointermove', point); // a mouse does not have to press
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  function shout(k) {
    const button = document.querySelector(`[data-shout="${k}"]`);
    if (!isOn() || document.querySelector('.is-sent')) return;
    wake();
    SOUND.click();
    kamer.send({ t: 'g', k });
    button.classList.add('is-sent');
    setTimeout(() => button.classList.remove('is-sent'), DELAY + 800); // also when the message got lost
    if (state.step > 1) say([`"${SHOUTS[k][0]}" Dat horen ze over vier tellen.`, `"${SHOUTS[k][1]}" They will hear that in four seconds.`], 2200);
  }
  $('shouts').addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (button?.dataset.shout) shout(Number(button.dataset.shout));
    else if (button) { wake(); mute(!isMuted); }
  });
  addEventListener('keydown', (event) => {
    if (!isOn() || event.ctrlKey || event.metaKey || event.altKey) return;
    if (/^Arrow/.test(event.key)) event.preventDefault();
    state.keys.add(event.key.toLowerCase());
    if (event.repeat) return;
    if (['1', '2', '3'].includes(event.key)) shout(Number(event.key) - 1);
    if (event.key.toLowerCase() === 'm') mute(!isMuted);
  });
  addEventListener('keyup', (event) => state.keys.delete(event.key.toLowerCase()));
  addEventListener('blur', () => state.keys.clear());
  function steer(dt) {
    const down = (...names) => names.some((name) => state.keys.has(name));
    const x = down('arrowright', 'd') - down('arrowleft', 'a');
    const y = down('arrowdown', 's') - down('arrowup', 'w');
    if (!x && !y) return;
    const step = (300 * dt) / Math.hypot(x, y);
    if (view.isTall) aimAt(state.aim.p - y * step, state.aim.c + x * step);
    else aimAt(state.aim.p + x * step, state.aim.c + y * step);
  }

  // ---------- the words ----------
  const words = {};
  function put(id, text) { // only when it changed: a screen reader would read it again
    if (words[id] === text) return;
    words[id] = text;
    $(id).innerHTML = text;
  }
  function showHud() {
    put('clock', `${Math.floor(state.left / 60)}:${String(state.left % 60).padStart(2, '0')}`);
    put('saved', `${state.saved} / ${state.goal}`);
    document.querySelector('.clock').classList.toggle('is-late', state.left <= 20);
  }
  function showHint(now) {
    let text = null;
    if (state.over) text = null;
    else if (!state.step) text = ['Sleep je licht naar een bootje van een ander. Mik er een stukje voor.', 'Drag your light to somebody else\'s boat. Aim a bit ahead of it.'];
    else if (state.step === 1) {
      const wait = Math.ceil((DELAY - (now - state.first)) / 1000);
      if (wait > 0) text = [`Je licht is onderweg… ${wait}`, `Your light is on its way… ${wait}`];
      else Object.assign(state, { step: 2, first: now });
    } else if (state.step === 2) {
      text = now - state.first < 5000 ? ['In elk licht past één bootje. Leid het om de rotsen naar de haven.', 'Each light has room for one boat. Lead it past the rocks to the harbour.']
        : ['Je eigen bootje ziet jouw licht niet. Roep om hulp!', 'Your own boat cannot see your light. Shout for help!'];
      if (now - state.first > 10000) state.step = 3;
    }
    if (!text && state.news && state.news.until > now) text = state.news.text;
    $('hint').classList.toggle('is-off', !text);
    if (text) put('hint', Kamer.both(text));
  }

  // ---------- drawing ----------
  function paintAvatar(id, x, y, high, pose, side = 1) { // the feet are at x, y
    const s = high / 256;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s * side, s);
    ctx.translate(-65, -256);
    kamer.paint(ctx, id, pose);
    ctx.restore();
  }
  function label(text, x, y, fill, size = 14) {
    ctx.font = `600 ${size}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#07131f';
    const half = ctx.measureText(text).width / 2;
    x = clamp(x, half + 4, view.w - half - 4);
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
  }
  function bubble(text, x, y, fill) {
    ctx.font = `600 16px ${FONT}`;
    const wide = ctx.measureText(text).width + 18;
    const left = clamp(x - wide / 2, 4, view.w - wide - 4);
    y = Math.max(34, y);
    ctx.fillStyle = '#07131f';
    ctx.beginPath();
    ctx.roundRect(left - 2, y - 28, wide + 4, 30, 9);
    ctx.fill();
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(left, y - 26, wide, 26, 7);
    ctx.moveTo(clamp(x, left + 12, left + wide - 12) - 6, y - 1);
    ctx.lineTo(clamp(x, left + 12, left + wide - 12), y + 8);
    ctx.lineTo(clamp(x, left + 12, left + wide - 12) + 6, y - 1);
    ctx.fill();
    ctx.fillStyle = '#14263a';
    ctx.textAlign = 'center';
    ctx.fillText(text, left + wide / 2, y - 8);
  }

  function drawWaves(time) {
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    const from = view.isTall ? place(1480, 0).y : view.y - 20;
    const to = view.isTall ? view.w : place(1480, 0).x;
    for (let i = 0; i < 70; i++) {
      const y = from + chance(i + 5) * (view.h - from);
      const x = (chance(i) * to + (isCalm ? 0 : time * (4 + chance(i + 9) * 7))) % to;
      const high = isCalm ? 0.5 : 0.5 + wave(time * 0.2 + chance(i + 2)) * 0.5;
      const long = 8 + chance(i + 8) * 12;
      ctx.strokeStyle = `rgb(160 214 236 / ${0.08 + high * 0.17})`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + long / 2, y - 3 - high * 2, x + long, y);
      ctx.stroke();
    }
  }

  function drawRock(rock, now, time) {
    const { x, y } = place(rock.p, rock.c);
    const r = rock.size * view.s * clamp((now - rock.born) / 600, 0.1, 1); // the time of a frame can be just before its birth
    ctx.strokeStyle = `rgb(217 241 255 / ${0.45 + wave(time * 0.4 + rock.id) * 0.15})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.35, r * 1.18, r * 0.72, 0, 0, Math.PI * 2);
    ctx.stroke();
    const corners = 8;
    const shape = (size, lift) => {
      ctx.beginPath();
      for (let i = 0; i < corners; i++) {
        const angle = (i / corners) * Math.PI * 2;
        const out = size * (0.8 + chance(rock.id * 9 + i) * 0.35);
        ctx.lineTo(x + Math.cos(angle) * out, y - lift + Math.sin(angle) * out * 0.85);
      }
      ctx.closePath();
    };
    ctx.fillStyle = rock.isSecret ? '#5c1f2c' : '#2a3142';
    shape(r, 0);
    ctx.fill();
    ctx.fillStyle = rock.isSecret ? '#a83a45' : '#5d677c';
    shape(r * 0.8, r * 0.28);
    ctx.fill();
    ctx.fillStyle = rock.isSecret ? '#e8737a' : '#8f9bb0';
    shape(r * 0.42, r * 0.5);
    ctx.fill();
    if (!rock.isSecret) return;
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = '#ff9a9f';
    ctx.beginPath();
    ctx.arc(x, y, r + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    label('!', x, y + 6, '#ffffff', 20);
  }

  function drawBoat(boat, now, time) {
    const { x, y } = place(boat.nowP, boat.nowC);
    const isMine = boat.id === kamer.me?.id;
    const tint = colour(boat.id);
    const age = (now - boat.since) / 1000;
    const size = clamp(view.s * 1.05, 0.38, 1.1); // of the drawing below
    const high = 128 * size;
    const said = state.bubbles.get(boat.id);
    if (boat.mode === HOME) { // dancing on the quay
      paintAvatar(boat.id, x, y + high * 0.4, high, kamer.move(boat.id, 'win', time * 0.8 + boat.id * 0.2), -1);
      label(isMine ? Kamer.say(['jij', 'you']) : nameOf(boat.id), x, y + high * 0.4 + 15, tint);
      return;
    }
    if (boat.mode === SWIM) {
      ctx.save();
      ctx.globalAlpha = 0.95;
      paintAvatar(boat.id, x, y + high * 0.5, high * 0.86, kamer.move(boat.id, 'swim', time * 1.1), boat.side);
      ctx.restore();
      ctx.strokeStyle = '#d9f1ffaa';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y + 6, high * (0.4 + (time % 1) * 0.2), high * 0.16, 0, 0, Math.PI * 2);
      ctx.stroke();
      label(isMine ? Kamer.say(['jij', 'you']) : nameOf(boat.id), x, y + high * 0.55 + 6, tint);
      return;
    }
    if (boat.leader && boat.mode === SAIL) { // in whose light it sails
      ctx.strokeStyle = colour(boat.leader);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x, y + 12 * size, 78 * size, 27 * size, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    const bob = isCalm ? 0 : wave(time * 0.45 + boat.id * 0.3);
    const down = boat.mode === SINK ? clamp(age / 1.3, 0, 1) : 0;
    ctx.save();
    ctx.translate(x, y + bob * 1.8);
    // The wake
    if (boat.speed > 20 && !down) {
      ctx.strokeStyle = '#d9f1ff66';
      ctx.lineWidth = 2;
      for (const i of [1, 2]) {
        ctx.beginPath();
        ctx.ellipse(-boat.side * i * 13 * size, 13 * size + i, 40 * size, 8 * size, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // Who is in it: behind the edge of the boat, so you see the upper half
    ctx.save();
    if (down) {
      paintAvatar(boat.id, 0, 22 * size, high, kamer.move(boat.id, 'death', down), boat.side);
    } else {
      ctx.beginPath();
      ctx.rect(-high, -high * 1.5, high * 2, high * 1.5 + 8 * size);
      ctx.clip();
      const pose = said ? (said.k === 1 ? { ...kamer.move(boat.id, 'idle', time), rightArm: -95 } : { ...kamer.move(boat.id, 'idle', time), rightArm: 150 + wave(time * 2) * 20, leftArm: -150 + wave(time * 2) * 20 }) : kamer.move(boat.id, 'idle', time * 0.5 + boat.id * 0.3);
      paintAvatar(boat.id, 0, 38 * size, high, pose, boat.side);
    }
    ctx.restore();
    ctx.scale(boat.side, 1);
    ctx.rotate(down * 0.9 + (isCalm ? 0 : bob * 0.05));
    ctx.translate(0, down * 26 * size);
    ctx.globalAlpha = 1 - down * 0.8;
    ctx.scale(size, size);
    // The flag
    ctx.fillStyle = '#d8c39a';
    ctx.fillRect(-45, -64, 4, 74);
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.moveTo(-45, -64);
    ctx.lineTo(-74 - wave(time * 0.8) * 3, -54);
    ctx.lineTo(-45, -42);
    ctx.fill();
    // The boat
    ctx.fillStyle = '#4a2c22';
    ctx.beginPath();
    ctx.moveTo(-58, -4);
    ctx.lineTo(66, -8);
    ctx.quadraticCurveTo(54, 24, 34, 25);
    ctx.lineTo(-40, 25);
    ctx.quadraticCurveTo(-54, 18, -58, -4);
    ctx.fill();
    ctx.fillStyle = '#b06f42';
    ctx.beginPath();
    ctx.moveTo(-54, 0);
    ctx.lineTo(60, -4);
    ctx.quadraticCurveTo(54, 10, 46, 14);
    ctx.lineTo(-47, 14);
    ctx.fill();
    ctx.fillStyle = tint;
    ctx.fillRect(-52, 0, 108, 5);
    ctx.restore();

    if (isMine && !isPoster) { // this one is you
      const top = y - high * 0.88 - (isCalm ? 0 : Math.abs(wave(time * 0.5)) * 5);
      ctx.fillStyle = tint;
      ctx.strokeStyle = '#07131f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 9, top - 10);
      ctx.lineTo(x + 9, top - 10);
      ctx.lineTo(x, top + 1);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
    }
    if (!isPoster) label(isMine ? Kamer.say(['jij', 'you']) : nameOf(boat.id), x, y + 25 * size + 15, tint);
  }

  // The avatars are the lighthouses. Where they stand is only for the eye: the rules do not know it
  function towerAt(i, count) {
    if (view.isTall) {
      const isLeft = i % 2 === 0;
      const rows = Math.ceil(count / 2);
      const from = place(1300, 0).y;
      const to = place(230, 0).y;
      const edge = Math.max(26, view.x * 0.5);
      return { x: isLeft ? edge : view.w - edge, y: rows === 1 ? (from + to) / 2 + (isLeft ? 40 : -40) : from + ((to - from) * Math.floor(i / 2)) / (rows - 1), high: view.tower };
    }
    const from = 96;
    const to = Math.min(view.w - 270, place(1480, 0).x);
    return { x: from + ((to - from) * (i + 0.5)) / count, y: view.y - 14, high: Math.min(view.tower * 0.86, ((to - from) / count) * 1.5) };
  }
  function drawTower(player, i, now, time) {
    const { x, y, high } = towerAt(i, kamer.players.length);
    const lamp = state.lamps.get(player.id);
    const tint = colour(player.id);
    const base = high * 0.2;
    // Rock and a bit of striped lighthouse under the feet
    ctx.fillStyle = '#1a2233';
    ctx.beginPath();
    ctx.ellipse(x, y + 2, high * 0.3, high * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let row = 0; row < 3; row++) {
      ctx.fillStyle = row % 2 ? '#f3e6c4' : '#c8433c';
      const wide = high * (0.36 - row * 0.02);
      ctx.fillRect(x - wide / 2, y - (base / 3) * (row + 1), wide, base / 3 + 0.5);
    }
    ctx.fillStyle = '#1a2233';
    ctx.fillRect(x - high * 0.2, y - base - 3, high * 0.4, 4);
    const feet = y - base - 2;
    const body = high * 0.84;
    const s = body / 256;
    const target = lamp ? place(lamp.nowP, lamp.nowC) : { x: view.w / 2, y: view.h / 2 };
    const side = target.x < x ? -1 : 1;
    const hasPockets = Avatar.find('rightArm', player.avatar.parts.rightArm.item)?.pockets;
    // With its hands in its pockets it carries the lamp on its head
    const joint = hasPockets ? { x, y: feet - 246 * s } : { x: x + side * (44 - 65) * s, y: feet - (256 - 88) * s };
    const angle = Math.atan2(target.y - joint.y, Math.abs(target.x - joint.x));
    const arm = clamp((angle * 180) / Math.PI - 90, -150, 0);
    const reach = hasPockets ? 0 : 92 * s;
    const turn = ((arm + 90) * Math.PI) / 180;
    const hand = { x: joint.x + side * Math.cos(turn) * reach, y: joint.y + Math.sin(turn) * reach };
    const pose = player.isAway ? { head: 26, body: 7 + wave(time * 0.2) * 2, rightArm: arm } : { ...kamer.move(player.id, 'idle', time * 0.35 + i * 0.21), rightArm: arm };
    if (state.over) Object.assign(pose, kamer.move(player.id, 'win', time * 0.7 + i * 0.2));
    paintAvatar(player.id, x, feet, body, pose, side);
    if (!state.over) {
      ctx.fillStyle = '#07131f';
      ctx.beginPath();
      ctx.arc(hand.x, hand.y, high * 0.085, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lamp ? '#fff6cf' : tint;
      ctx.beginPath();
      ctx.arc(hand.x, hand.y, high * 0.058, 0, Math.PI * 2);
      ctx.fill();
    }
    return { x, y, high, hand, top: feet - body, tint };
  }

  function drawBeam(from, target, tint, isMine) {
    const r = LIGHT * view.s;
    const angle = Math.atan2(target.y - from.y, target.x - from.x) + Math.PI / 2;
    const [dx, dy] = [Math.cos(angle) * r, Math.sin(angle) * r];
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const cone = ctx.createLinearGradient(from.x, from.y, target.x, target.y);
    cone.addColorStop(0, `${tint}5c`);
    cone.addColorStop(1, `${tint}16`);
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(target.x + dx, target.y + dy);
    ctx.lineTo(target.x - dx, target.y - dy);
    ctx.fill();
    const pool = ctx.createRadialGradient(target.x, target.y, 0, target.x, target.y, r);
    pool.addColorStop(0, `${tint}66`);
    pool.addColorStop(0.7, `${tint}30`);
    pool.addColorStop(1, `${tint}00`);
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.arc(target.x, target.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (!isMine) return;
    ctx.strokeStyle = `${tint}cc`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(target.x, target.y, r * 0.86, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Where you aim now, and the light that is still on its way there
  function drawAim(now) {
    const mine = colour(kamer.me.id);
    const { x, y } = place(state.aim.p, state.aim.c);
    const r = LIGHT * view.s * 0.86;
    while (state.aims.length && now - state.aims[0].at > DELAY) state.aims.shift();
    ctx.fillStyle = mine;
    let last = null;
    for (const one of state.aims) {
      const dot = place(one.p, one.c);
      if (last && Math.hypot(dot.x - last.x, dot.y - last.y) < 9) continue;
      last = dot;
      ctx.globalAlpha = 0.35 + 0.55 * ((now - one.at) / DELAY);
      ctx.fillRect(dot.x - 2, dot.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = mine;
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    const wait = Math.ceil((DELAY - (now - state.changed)) / 1000);
    if (state.step && wait > 0) label(String(wait), x, y - r - 6, mine, 22);
  }

  function drawGull(towers, time, dt) { // judges from the head of whoever helped most
    const tower = towers.get(state.queen);
    const goal = tower ? { x: tower.x, y: Math.max(28, tower.top + tower.high * 0.03) } : { x: view.w * 0.5 + wave(time * 0.05) * view.w * 0.3, y: view.y + 20 + wave(time * 0.13) * 14 };
    state.gull ||= { x: view.w + 40, y: 40 };
    const gull = state.gull;
    const [dx, dy] = [goal.x - gull.x, goal.y - gull.y];
    const away = Math.hypot(dx, dy);
    const step = Math.min(1, dt * 1.8);
    gull.x += dx * step;
    gull.y += dy * step;
    const isFlying = !tower || away > 8;
    const s = clamp(view.tower / 100, 0.8, 1.5);
    ctx.save();
    ctx.translate(gull.x, gull.y);
    ctx.scale((dx < -4 ? -1 : 1) * s, s);
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#14263a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -8, 11, 6.5, -0.12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(9, -15, 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fill();
    ctx.fillStyle = '#ff9f45';
    ctx.beginPath();
    ctx.moveTo(13, -17);
    ctx.lineTo(21, -13);
    ctx.lineTo(13, -12);
    ctx.fill();
    ctx.fillStyle = '#14263a';
    ctx.fillRect(9.5, -17, 2.5, 2.5);
    ctx.fillRect(7, -20, 7, 1.8); // the eyebrow
    ctx.fillStyle = '#9fb0c4';
    ctx.beginPath();
    const flap = isFlying ? wave(time * 2.4) * 13 : 0;
    ctx.moveTo(4, -10);
    ctx.lineTo(-14, -9 - flap);
    ctx.lineTo(-4, -5);
    ctx.fill();
    ctx.restore();
  }

  let before = 0;
  function draw(now) {
    requestAnimationFrame(draw);
    const dt = Math.min(0.05, (now - before) / 1000);
    before = now;
    if (game.hidden || !kamer.me) return;
    const time = now / 1000;
    if (kamer.phase === 'spel') {
      steer(dt);
      if (state.isDirty && now - state.sent > 105) {
        state.sent = now;
        state.isDirty = false;
        kamer.send({ t: 'a', p: Math.round(state.aim.p), c: Math.round(state.aim.c) });
      }
    }
    for (const one of [...state.boats.values(), ...state.lamps.values()]) { // smooth between two messages
      const part = clamp((now - one.at) / 110, 0, 1);
      const [p, c] = [mix(one.fromP, one.p, part), mix(one.fromC, one.c, part)];
      if (one.nowP !== undefined && dt && one.id) {
        const speed = Math.hypot(p - one.nowP, c - one.nowC) / dt;
        one.speed = mix(one.speed || 0, Math.min(speed, 200), 0.08);
        const move = view.isTall ? c - one.nowC : p - one.nowP;
        one.drift = mix(one.drift || 0, move / dt, 0.05);
        if (Math.abs(one.drift) > 12) one.side = Math.sign(one.drift);
      }
      one.nowP = p;
      one.nowC = c;
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(night, 0, 0);
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    if (isPoster) return drawPoster(time);
    drawWaves(time);
    const things = [...state.rocks.map((rock) => ({ at: place(rock.p, rock.c).y, draw: () => drawRock(rock, now, time) })), ...[...state.boats.values()].map((boat) => ({ at: place(boat.nowP, boat.nowC).y, draw: () => drawBoat(boat, now, time) }))];
    const towers = new Map();
    kamer.players.forEach((player, i) => towers.set(player.id, drawTower(player, i, now, time)));
    if (!state.over) {
      for (const [id, lamp] of state.lamps) {
        const tower = towers.get(id);
        if (tower) drawBeam(tower.hand, place(lamp.nowP, lamp.nowC), tower.tint, id === kamer.me.id);
      }
    }
    for (const thing of things.sort((a, b) => a.at - b.at)) thing.draw();
    if (!state.over) drawAim(now);
    drawGull(towers, time, dt);
    for (const player of kamer.players) {
      const tower = towers.get(player.id);
      const isMe = player.id === kamer.me.id;
      label(isMe ? Kamer.say(['jij', 'you']) : player.name, tower.x, tower.y + 14, tower.tint);
      const said = state.bubbles.get(player.id);
      if (player.isAway) label('Zzz', tower.x + 16, tower.top + 4, '#f3e6c4', 18);
      if (said && now > said.until) state.bubbles.delete(player.id);
      else if (said) bubble(Kamer.say(SHOUTS[said.k]), tower.x + (view.isTall ? Math.sign(view.w / 2 - tower.x) * 66 : tower.high * 0.52), tower.top + (view.isTall ? 40 : 22), tower.tint);
    }
    state.bits = state.bits.filter((bit) => (bit.life -= dt) > 0);
    for (const bit of state.bits) {
      bit.x += bit.vx * dt;
      bit.y += bit.vy * dt;
      bit.vy += 190 * dt;
      ctx.globalAlpha = Math.min(1, bit.life * 2);
      ctx.fillStyle = bit.colour;
      ctx.fillRect(bit.x, bit.y, bit.size, bit.size);
    }
    ctx.globalAlpha = 1;
    drawDawn(now);
    showHint(now);
    return undefined;
  }

  function drawDawn(now) { // the last twenty seconds the sky gets lighter
    const light = state.over ? clamp(0.3 + (now - state.over) / 3000, 0, 1) : clamp((20 - state.left) / 20, 0, 1) * 0.3;
    if (!light) return;
    const sky = ctx.createLinearGradient(0, 0, 0, view.h);
    sky.addColorStop(0, `rgb(255 170 110 / ${light * 0.5})`);
    sky.addColorStop(1, `rgb(255 214 150 / ${light * 0.18})`);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, view.w, view.h);
  }

  // ---------- the end ----------
  function finish({ saved = 0, goal = 0, list = [] }) {
    state.over = performance.now();
    state.news = null;
    SOUND.bell();
    const isWon = saved >= goal;
    const round = state;
    setTimeout(() => {
      if (kamer.phase !== 'einde' || state !== round) return;
      const boats = (n) => [n === 1 ? '1 bootje' : `${n} bootjes`, n === 1 ? '1 boat' : `${n} boats`];
      const crashes = list.reduce((sum, one) => sum + one.crashes, 0);
      kamer.result({
        title: isWon ? ['De zon is op, iedereen is thuis', 'The sun is up, everybody is home'] : ['De zon was eerder dan jullie', 'The sun beat you to it'],
        lines: [
          [`${boats(saved)[0]} thuis, en er waren er ${goal} nodig. ${crashes} keer op de rotsen.`, `${boats(saved)[1]} home, and you needed ${goal}. On the rocks ${crashes} times.`],
          isWon ? ['De meeuw knikte. Dat deed hij voor het laatst in 2009.', 'The seagull nodded. It last did that in 2009.'] : ['Jullie licht is onderweg. Het komt vast nog aan.', 'Your light is on its way. It will surely get there.'],
        ],
        order: list.map((one) => ({ id: one.id, text: [`bracht er ${one.brought} thuis`, `brought ${one.brought} home`] })),
      });
    }, 3400);
  }

  // ---------- the poster: this page with ?poster, after "practise" ----------
  function drawPoster(time) {
    const { w, h } = view;
    const ids = kamer.players.map((one) => one.id);
    drawWaves(time);
    const lamp = { x: w * 0.235, y: h * 0.3 };
    const spot = { x: w * 0.68, y: h * 0.76 };
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createLinearGradient(lamp.x, lamp.y, spot.x, spot.y);
    glow.addColorStop(0, '#ffe08acc');
    glow.addColorStop(1, '#ffd86638');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.moveTo(lamp.x, lamp.y);
    ctx.lineTo(spot.x + 120, spot.y - 56);
    ctx.lineTo(spot.x - 172, spot.y + 30);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(spot.x, spot.y, 190, 72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawRock({ id: 4, p: 760, c: 590, size: 80, born: -9999 }, 0, time);
    // The giant with the lamp
    for (let row = 0; row < 3; row++) {
      ctx.fillStyle = row % 2 ? '#f3e6c4' : '#c8433c';
      ctx.fillRect(w * 0.14 - 74 + row * 4, h - 30 * (row + 1), 148 - row * 8, 31);
    }
    paintAvatar(ids[0], w * 0.14, h - 88, 395, { rightArm: -112, leftArm: 14, head: 4 });
    ctx.fillStyle = '#07131f';
    ctx.beginPath();
    ctx.arc(lamp.x, lamp.y, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff6cf';
    ctx.beginPath();
    ctx.arc(lamp.x, lamp.y, 19, 0, Math.PI * 2);
    ctx.fill();
    // And the little ones that wait for it
    const small = view.s;
    view.s = 1.02;
    ids.slice(1, 4).forEach((id, i) => {
      const at = [[0.55, 0.83], [0.68, 0.68], [0.81, 0.86]][i];
      const { p, c } = { p: (w * at[0] - view.x) / view.s, c: (h * at[1] - view.y) / view.s };
      drawBoat({ id, nowP: p, nowC: c, side: i === 1 ? -1 : 1, mode: SAIL, since: 0, speed: 60 }, 0, time);
    });
    view.s = small;
    const title = Kamer.say([['Het Licht', 'Komt Later'], ['The Light', 'Comes Later']]);
    title.forEach((line, i) => {
      ctx.font = `700 92px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 18;
      ctx.strokeStyle = '#07131f';
      ctx.strokeText(line, w * 0.63, 96 + i * 88);
      ctx.fillStyle = i ? '#ffd866' : '#fff6cf';
      ctx.fillText(line, w * 0.63, 96 + i * 88);
    });
  }

  addEventListener('resize', () => { if (!game.hidden) measure(); });
  requestAnimationFrame(draw);
})();
