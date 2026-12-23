// Tante Aan Een Touwtje: heavy sleepers on wheels, and nephews with an elastic. The rules and all the moving are on the server
// (server/src/spellen/tantetouw.js, the messages are explained there). This file draws it, and sends where you want to go.
//
// The ground is seen a bit from above: a place (x, y) of the server is at (x, y * FLAT) on the ground, and things stand up on it.
// ?poster shows a title screen without the lobby, for the picture on the arcade machine.
(function () {
  const { say } = Kamer;
  const $ = (id) => document.getElementById(id);
  const canvas = $('scene');
  const ctx = canvas.getContext('2d');
  const isPoster = new URLSearchParams(location.search).has('poster');
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasKeys = matchMedia('(pointer: fine)').matches; // else it is a phone, also when that lies on its side
  const FLAT = 0.8;
  const LATE = 140; // ms behind the server, so there are always two states to go between
  const INK = '#40251f';
  const FONT = '"Pixelify Sans", monospace';
  const PLAIN = 'system-ui, sans-serif'; // a Z in the pixel font looks like a 2, and that is not how you snore
  const TAU = Math.PI * 2;
  const AUNT = 0;
  const COLOURS = ['#b38bd0', '#d8503f', '#3f86d8', '#4fa65a', '#ee9a35', '#e47fae', '#2fa6a0', '#e3c43c', '#8b6248'];
  const RUGS = [
    { colour: '#cf4436', light: '#f0897b', name: ['het rode kleedje', 'the red rug'] },
    { colour: '#2f6fbd', light: '#82b4ec', name: ['het blauwe kleedje', 'the blue rug'] },
    { colour: '#d99c1c', light: '#ffe07c', name: ['het gele kleedje', 'the yellow rug'] },
    { colour: '#3b8c49', light: '#93d28e', name: ['het groene kleedje', 'the green rug'] },
    { colour: '#7d4aa8', light: '#c79be8', name: ['het paarse kleedje', 'the purple rug'] },
  ];
  const AUNT_NAME = ['Tante Toos', 'Auntie Toos'];
  const AUNT_MOVES = { moves: { walk: 'stoer', death: 'drama', win: 'floss', idle: 'dutje' } };
  const ANGRY = [['WIE DEED DAT?!', 'WHO DID THAT?!'], ['Mijn rug!', 'My back!'], ['Ik sliep NIET!', 'I was NOT asleep!'], ['Lopen dan maar!', 'I shall walk!'], ['Mijn soep!', 'My soup!']];
  const MUMBLE = [['Mmf… vijf minuutjes', 'Mmf… not yet'], ['Snurk… mijn deken', 'Snore… my blanket'], ['Grmbl… nee, jij', 'Grmbl… no, you']];

  // The square behind the lobby. The real one comes from the server
  let square = {
    w: 1500, h: 1050, r: 42, rug: 82, reach: 125, sleep: 14, pot: { x: 750, y: 525, r: 98 }, soups: [{ x: 520, y: 640, r: 78 }, { x: 985, y: 400, r: 78 }],
    rugs: [[180, 190], [1320, 190], [180, 860], [1320, 860], [750, 130]], sleepers: [[0, 0], [-1, 1], [-2, 2], [-3, 3], [-4, 4]],
  };
  let shots = []; // states of the server, with the time they came in
  let world = { a: [], n: [], c: 0, w: 0 };
  let task = null;
  let points = {};
  let readyAt = 0;
  let isPlaying = false;
  let endedAt = 0;
  let endTimer;
  let deliveries = 0;
  let sparks = [];
  let shake = 0;
  const looks = new Map(); // how the arms and legs of a sleeper swing
  const cam = { x: 750, y: 420, s: 1 };
  const own = { lead: { x: 0, y: 0 }, x: 0, y: 0, mx: 0, my: 0 };

  const kamer = Kamer.open({
    game: 'tantetouw',
    title: ['Tante Aan Een Touwtje', 'Auntie on a String'],
    how: [
      ['Iedereen ligt te slapen in een loodzware stoel op wieltjes. Ook jij.', 'Everybody is asleep in a very heavy chair on wheels. You too.'],
      ['Met een elastiek sleep je de anderen naar het goede kleedje.', 'With an elastic you drag the others to the right rug.'],
      ['Bots niet te hard, want dan worden ze wakker.', 'Do not bump too hard, or they wake up.'],
      ['Aan jezelf trekken mag niet. Je omdraaien in je slaap wel.', 'You cannot pull yourself. You can turn over in your sleep.'],
    ],
    min: 2, max: 8, bots: 4,
    onStart() {
      clearTimeout(endTimer);
      Object.assign(own, { mx: 0, my: 0, lead: { x: 0, y: 0 } });
      shots = [];
      sparks = [];
      looks.clear();
      task = null;
      points = {};
      endedAt = readyAt = deliveries = 0;
      wish.clear();
      isPlaying = true;
      $('hud').hidden = false;
    },
    onMessage(data) { HEAR[data.t]?.(data); },
    onPlayers: () => showPoints(),
    onEnd(data) {
      endedAt = performance.now();
      wish.clear();
      $('hud').hidden = true;
      sound('wekker');
      endTimer = setTimeout(() => showResult(data), 2600);
    },
  });
  window.kamer = kamer; // for the tests

  const nameOf = (id) => (id === AUNT ? say(AUNT_NAME) : kamer.player(id)?.name || '');
  const colourOf = (id) => COLOURS[(square.sleepers.find((one) => one[0] === id)?.[1] ?? 0) % COLOURS.length];
  const mine = () => world.n.find((one) => one.id === kamer.me?.id);
  const sleeper = (id) => world.a.find((one) => one.id === id);
  const near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  function showResult({ order = [], way, woken }) {
    if (!order.length) return kamer.result({ title: ['De wekker ging', 'The alarm went off'] });
    const best = order.filter((one) => one.points === order[0].points);
    const names = best.map((one) => nameOf(one.id));
    const both = (id) => (id === AUNT ? AUNT_NAME : [nameOf(id), nameOf(id)]);
    const [far, awake] = [both(way.id), both(woken.id)];
    const lines = [[`${far[0]} is het verst versleept: ${Math.round(way.count / 50)} meter.`, `${far[1]} was dragged the furthest: ${Math.round(way.count / 50)} metres.`]];
    if (woken.count) lines.push([`${awake[0]} werd ${woken.count} keer boos wakker.`, `${awake[1]} woke up angry ${woken.count === 1 ? 'once' : `${woken.count} times`}.`]);
    return kamer.result({
      title: !order[0].points ? ['Niemand geparkeerd!', 'Nobody parked!'] : best.length > 1 ? [`Gelijk: ${names.join(' en ')}`, `A tie: ${names.join(' and ')}`] : [`${names[0]} sleept de winst binnen!`, `${names[0]} drags home the win!`],
      lines,
      order: order.map((one) => ({ id: one.id, text: one.points === 1 ? ['1 punt', '1 point'] : [`${one.points} punten`, `${one.points} points`] })),
    });
  }

  // ---------- what the server says ----------
  const HEAR = {
    b(data) {
      square = data;
      ground = null;
    },
    s(data) {
      shots.push({ at: performance.now(), ...data });
      if (shots.length > 12) shots.shift();
      if (data.d > 90) { // something bumped
        sound('bonk', data.d / 300);
        if (!isCalm) shake = Math.min(9, data.d / 28);
      }
    },
    o(data) {
      task = data;
      const box = $('task');
      box.classList.remove('is-new');
      requestAnimationFrame(() => box.classList.add('is-new'));
      paintRugIcon();
    },
    p(data) {
      points = data.points;
      showPoints();
    },
    z(data) { readyAt = performance.now() + data.wait * 1000; },
    e(data) { HAPPENS[data.k]?.(data); },
  };

  const HAPPENS = {
    punt({ a, rug, n, worth }) {
      const [x, y] = square.rugs[rug];
      const me = n.includes(kamer.me?.id);
      const who = n.map(nameOf).join(' & ');
      say2(x, y - 215, [`${who}: +${worth}`, `${who}: +${worth}`], me ? '#fff36b' : 'white', 2.4);
      for (let i = 0; i < 26; i++) sparks.push(wool(x, y, pick(COLOURS)));
      const look = lookOf(a);
      look.happy = performance.now() + 1900;
      if (!me) return;
      deliveries += 1;
      sound('punt');
      if (a === AUNT) window.Eggs?.unlock('tantetouw'); // you parked the heaviest of them all
    },
    wakker({ a }) {
      const s = sleeper(a);
      if (s) say2(s.x, s.y - 195, pick(ANGRY), '#ffb39e', 2);
      sound('wakker');
    },
    om({ a }) {
      const s = sleeper(a);
      if (s) say2(s.x, s.y - 195, pick(MUMBLE), '#d9c8ff', 1.8);
      sound('boing');
    },
    haak({ n }) { if (n === kamer.me?.id) sound('haak'); },
    bons({ n }) {
      const one = world.n.find((other) => other.id === n);
      if (one) say2(one.x, one.y - 60, ['STRIKE!', 'STRIKE!'], 'white', 1);
      sound('bonk', 0.5);
    },
    knap({ n }) {
      const one = world.n.find((other) => other.id === n);
      if (one) say2(one.x, one.y - 60, ['KNAP!', 'SNAP!'], '#ffe07c', 1.2);
      sound('boing');
    },
  };
  function say2(x, y, text, colour, life) { sparks.push({ x, y, text, colour, life, all: life, vx: 0, vy: -26 }); }
  const wool = (x, y, colour) => ({ x, y, z: 20, vx: (Math.random() - 0.5) * 320, vy: (Math.random() - 0.5) * 320, vz: 150 + Math.random() * 220, colour, size: 4 + Math.random() * 5, life: 1.4, all: 1.4 });

  // ---------- what you want: keys, a finger that you hold down, or a tap ----------
  const wish = {
    keys: new Set(), held: null, goal: null, chase: null,
    clear() { this.keys.clear(); this.held = this.goal = this.chase = null; },
  };
  const toWorld = (x, y) => ({ x: (x - innerWidth / 2) / cam.s + cam.x, y: ((y - innerHeight / 2) / cam.s + cam.y) / FLAT });
  function sleeperAt(x, y) { // the drawing of a sleeper goes up from its place on the ground
    const spot = toWorld(x, y);
    return world.a.filter((s) => Math.abs(spot.x - s.x) < 52 && spot.y < s.y + 40 && spot.y > s.y - 150).sort((a, b) => b.y - a.y)[0];
  }
  canvas.addEventListener('pointerdown', (event) => {
    if (!isPlaying || endedAt || wish.held) return;
    wake();
    canvas.setPointerCapture(event.pointerId);
    const hit = mine()?.hook >= 0 ? null : sleeperAt(event.clientX, event.clientY);
    wish.goal = wish.chase = null;
    if (hit?.id === kamer.me?.id) say2(hit.x, hit.y - 150, ['Dat ben je zelf! Mag niet.', 'That is you! Not allowed.'], '#ffe07c', 1.6);
    else if (hit) wish.chase = hit.id;
    wish.held = { id: event.pointerId, x: event.clientX, y: event.clientY, from: [event.clientX, event.clientY], at: performance.now() };
  });
  canvas.addEventListener('pointermove', (event) => {
    if (wish.held?.id !== event.pointerId) return;
    Object.assign(wish.held, { x: event.clientX, y: event.clientY });
    if (Math.hypot(event.clientX - wish.held.from[0], event.clientY - wish.held.from[1]) > 26) wish.chase = null;
  });
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, (event) => {
    if (wish.held?.id !== event.pointerId) return;
    if (type === 'pointerup' && performance.now() - wish.held.at < 220 && wish.chase === null) wish.goal = toWorld(event.clientX, event.clientY);
    wish.held = null;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  const KEYS = { ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0], ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1] };
  const keyOf = (event) => (event.key.length === 1 ? event.key.toLowerCase() : event.key);
  addEventListener('keydown', (event) => {
    if (!isPlaying || endedAt || event.ctrlKey || event.metaKey || event.altKey) return;
    const key = keyOf(event);
    if (KEYS[key]) {
      wish.keys.add(key);
      wish.goal = wish.chase = null;
    } else if (event.repeat) return;
    else if (key === ' ') hook();
    else if (key === 'Shift' || key === 'e') turn();
    else return;
    wake();
    event.preventDefault();
  });
  addEventListener('keyup', (event) => wish.keys.delete(keyOf(event)));
  addEventListener('blur', () => wish.clear());

  // The button is for your task. To annoy somebody else you tap that sleeper
  function reachable() {
    const [me, s] = [mine(), task && sleeper(task.who)];
    return me && s && near(s, me) < square.reach ? s : null;
  }
  function hook() {
    const me = mine();
    if (!me) return;
    if (me.hook >= 0) kamer.send({ h: -1 });
    else if (reachable()) kamer.send({ h: reachable().id });
    else if (task) wish.chase = task.who; // too far: run there first
  }
  const turn = () => { if (performance.now() >= readyAt) kamer.send({ o: 1 }); };
  for (const [id, action] of [['hook', hook], ['turn', turn]]) {
    $(id).addEventListener('click', () => { wake(); action(); $(id).blur(); }); // or the space bar presses it again
  }

  let sentAt = 0;
  let sent = '';
  function steer(now) {
    const me = mine();
    let [x, y] = [0, 0];
    if (!me || world.w > 0 || endedAt) return void (own.mx = own.my = 0);
    if (me.hook >= 0) wish.chase = null;
    for (const key of wish.keys) { x += KEYS[key][0]; y += KEYS[key][1]; }
    const target = wish.chase !== null ? sleeper(wish.chase) : wish.held ? toWorld(wish.held.x, wish.held.y) : wish.goal;
    if (!x && !y && target) {
      const d = near(target, own);
      if (wish.chase !== null && d < square.reach - 12 && now - sentAt > 120) {
        kamer.send({ h: wish.chase });
        sentAt = now;
      }
      if (d > 22) [x, y] = [(target.x - own.x) / Math.max(60, d), (target.y - own.y) / Math.max(60, d)];
      else wish.goal = null;
    }
    const long = Math.max(1, Math.hypot(x, y));
    own.mx = x / long;
    own.my = y / long;
    const m = [Math.round(own.mx * 100), Math.round(own.my * 100)];
    if (now - sentAt > (String(m) === sent ? 1000 : 100)) {
      kamer.send({ m });
      sentAt = now;
      sent = String(m);
    }
  }

  // ---------- between two states ----------
  function look(now) {
    const at = now - LATE;
    while (shots.length > 2 && shots[1].at <= at) shots.shift();
    const [a, b = a] = shots;
    if (!a) return;
    const t = b === a ? 0 : clamp((at - a.at) / (b.at - a.at), 0, 1.6);
    const mix = (p, q) => p + (q - p) * t;
    world = {
      c: b.c, w: b.w,
      a: b.a.map((one) => {
        const old = a.a.find((other) => other[0] === one[0]) || one;
        return { id: one[0], x: mix(old[1], one[1]), y: mix(old[2], one[2]), vx: one[3], vy: one[4], state: one[5], since: one[6] + (at - b.at) / 1000, snore: one[7] };
      }),
      n: b.n.map((one) => {
        const old = a.n.find((other) => other[0] === one[0]) || one;
        const gap = Math.max(0.05, (b.at - a.at) / 1000);
        return { id: one[0], x: mix(old[1], one[1]), y: mix(old[2], one[2]), hook: one[3], tumble: one[4], vx: (one[1] - old[1]) / gap, vy: (one[2] - old[2]) / gap };
      }),
    };
  }

  // ---------- the ground, drawn once ----------
  let ground;
  const EDGE = { side: 150, top: 215, bottom: 120, sharp: 1.5 };
  function ellipse(c, x, y, rx, ry, fill, line, width = 4) {
    c.beginPath();
    c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, TAU);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (line) { c.strokeStyle = line; c.lineWidth = width; c.stroke(); }
  }
  function block(c, x, y, w, h, r, fill, line = INK, width = 4) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (line) { c.strokeStyle = line; c.lineWidth = width; c.stroke(); }
  }
  function symbol(c, rug, size) { // so you do not need the colours
    c.beginPath();
    if (rug === 0) {
      c.moveTo(0, size * 0.85);
      c.bezierCurveTo(-size * 1.5, -size * 0.2, -size * 0.6, -size * 1.2, 0, -size * 0.35);
      c.bezierCurveTo(size * 0.6, -size * 1.2, size * 1.5, -size * 0.2, 0, size * 0.85);
    } else if (rug === 1) {
      for (let i = 0; i < 10; i++) c.lineTo(Math.sin((i * TAU) / 10) * size * (i % 2 ? 0.45 : 1), -Math.cos((i * TAU) / 10) * size * (i % 2 ? 0.45 : 1));
    } else if (rug === 2) {
      for (let i = 0; i < 24; i++) c.lineTo(Math.sin((i * TAU) / 24) * size * (i % 3 ? 0.62 : 1.05), -Math.cos((i * TAU) / 24) * size * (i % 3 ? 0.62 : 1.05));
    } else if (rug === 3) {
      for (const [x, y] of [[0, -0.45], [-0.48, 0.22], [0.48, 0.22]]) { c.moveTo((x + 0.46) * size, y * size); c.arc(x * size, y * size, size * 0.46, 0, TAU); }
      c.rect(-size * 0.1, 0, size * 0.2, size);
    } else {
      c.arc(0, 0, size * 0.95, 0.5, TAU - 0.9);
      c.quadraticCurveTo(-size * 0.35, -size * 0.1, Math.cos(0.5) * size * 0.95, Math.sin(0.5) * size * 0.95);
    }
    c.closePath();
  }
  function paintRug(c, rug, size) {
    const { colour, light } = RUGS[rug];
    c.save();
    for (let i = 0; i < 40; i++) { // fringe
      const angle = (i / 40) * TAU;
      c.strokeStyle = light;
      c.lineWidth = size * 0.05;
      c.beginPath();
      c.moveTo(Math.cos(angle) * size * 0.95, Math.sin(angle) * size * 0.95);
      c.lineTo(Math.cos(angle) * size * 1.1, Math.sin(angle) * size * 1.1);
      c.stroke();
    }
    ellipse(c, 0, 0, size, size, colour, INK, size * 0.045);
    for (let ring = 0.9; ring > 0.56; ring -= 0.11) { // rows of stitches: a small v each time
      const count = Math.round(ring * 44);
      c.strokeStyle = Math.round(ring * 100) % 2 ? '#ffffff66' : light;
      c.lineWidth = size * 0.035;
      c.beginPath();
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * TAU;
        const at = (turn, long) => [Math.cos(angle + turn) * size * long, Math.sin(angle + turn) * size * long];
        c.moveTo(...at(-0.05, ring + 0.03));
        c.lineTo(...at(0, ring - 0.03));
        c.lineTo(...at(0.05, ring + 0.03));
      }
      c.stroke();
    }
    ellipse(c, 0, 0, size * 0.52, size * 0.52, '#fff4dc', INK, size * 0.03);
    symbol(c, rug, size * 0.34);
    c.fillStyle = colour;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = size * 0.035;
    c.stroke();
    c.restore();
  }

  function makeGround() {
    const { w, h, rugs, soups } = square;
    const deep = h * FLAT;
    ground = document.createElement('canvas');
    ground.width = (w + EDGE.side * 2) * EDGE.sharp;
    ground.height = (deep + EDGE.top + EDGE.bottom) * EDGE.sharp;
    const c = ground.getContext('2d');
    c.scale(EDGE.sharp, EDGE.sharp);
    c.translate(EDGE.side, EDGE.top);
    let seed = 7; // the same square every time
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

    c.fillStyle = '#6d8b4a';
    c.fillRect(-EDGE.side, -EDGE.top, w + EDGE.side * 2, deep + EDGE.top + EDGE.bottom);
    for (let i = 0; i < 700; i++) {
      c.fillStyle = random() < 0.5 ? '#5f7d3f' : '#7f9d58';
      c.fillRect(-EDGE.side + random() * (w + 300), -20 + random() * (deep + 200), 4, 9);
    }
    // cobbles
    block(c, -16, -16, w + 32, deep + 32, 18, '#8a5a48', INK, 5);
    c.save();
    c.beginPath();
    c.roundRect(-10, -10, w + 20, deep + 20, 12);
    c.clip();
    const STONES = ['#d9a583', '#d29c79', '#dfae8d', '#cd9472', '#d6a07f'];
    for (let y = -14, row = 0; y < deep + 20; y += 23, row++) for (let x = -30 - (row % 2) * 20; x < w + 30; x += 40) {
      c.fillStyle = STONES[Math.floor(random() * 5)];
      c.beginPath();
      c.roundRect(x + 1.5, y + 1.5, 37, 20, 6);
      c.fill();
      c.fillStyle = '#ffffff1c';
      c.fillRect(x + 6, y + 4, 26, 3);
    }
    c.restore();
    // a crocheted doily around the pot, grandma was here
    c.save();
    c.translate(square.pot.x, square.pot.y * FLAT);
    c.scale(1, FLAT);
    c.fillStyle = '#fff4dc';
    for (let i = 0; i < 22; i++) { c.beginPath(); c.arc(Math.cos((i / 22) * TAU) * 158, Math.sin((i / 22) * TAU) * 158, 25, 0, TAU); c.fill(); }
    ellipse(c, 0, 0, 160, 160, '#fff4dc');
    for (let i = 0; i < 22; i++) { c.beginPath(); c.arc(Math.cos((i / 22) * TAU) * 158, Math.sin((i / 22) * TAU) * 158, 9, 0, TAU); c.fillStyle = '#cf987a'; c.fill(); }
    c.setLineDash([9, 7]);
    for (const r of [128, 142]) ellipse(c, 0, 0, r, r, null, '#cf987a', 4);
    c.restore();
    // spilled soup
    for (const soup of soups) {
      c.save();
      c.translate(soup.x, soup.y * FLAT);
      c.scale(1, FLAT);
      c.beginPath();
      for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU; const r = soup.r * (1 + Math.sin(a * 5 + soup.x) * 0.07 + Math.sin(a * 3) * 0.06); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      c.fillStyle = '#e8842b';
      c.fill();
      c.strokeStyle = '#a9551a';
      c.lineWidth = 4;
      c.stroke();
      ellipse(c, -20, -34, 30, 9, '#ffc36c');
      c.fillStyle = '#fff0b8';
      c.strokeStyle = '#a9551a';
      c.lineWidth = 4;
      c.font = `700 26px ${FONT}`;
      for (const [letter, x, y, angle] of [['S', -38, 10, 0.4], ['O', 2, 40, -0.3], ['E', 30, -4, 0.7], ['P', 4, -8, -0.5]]) { c.save(); c.translate(x, y); c.rotate(angle); c.strokeText(letter, 0, 0); c.fillText(letter, 0, 0); c.restore(); }
      c.restore();
    }
    rugs.forEach(([x, y], rug) => { c.save(); c.translate(x, y * FLAT); c.scale(1, FLAT); ellipse(c, 0, 9, square.rug * 1.08, square.rug * 1.08, '#40251f40'); paintRug(c, rug, square.rug); c.restore(); });

    // the houses at the top, with lace curtains, and a hedge around the rest
    for (let x = -EDGE.side, i = 0; x < w + EDGE.side; i++) {
      const wide = 120 + Math.floor(random() * 4) * 18;
      const high = 128 + random() * 45;
      const wall = ['#a8503c', '#d8b98c', '#7a5a86', '#5f8a86', '#c47a4a'][i % 5];
      c.beginPath(); // a stepped gable
      c.moveTo(x, -26);
      c.lineTo(x, -high);
      const stepWide = wide / 7;
      for (let k = 0; k < 3; k++) { c.lineTo(x + stepWide * (k + 1), -high - 18 * k); c.lineTo(x + stepWide * (k + 1), -high - 18 * (k + 1)); }
      for (let k = 3; k > 0; k--) { c.lineTo(x + wide - stepWide * k, -high - 18 * k); c.lineTo(x + wide - stepWide * k, -high - 18 * (k - 1)); }
      c.lineTo(x + wide, -high);
      c.lineTo(x + wide, -26);
      c.closePath();
      c.fillStyle = wall;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 5;
      c.stroke();
      for (const [wx, wy] of [[0.12, -high + 8], [0.58, -high + 8], [0.58, -78]]) {
        block(c, x + wide * wx, wy, wide * 0.3, 40, 3, '#ffdf8a', INK, 4);
        c.fillStyle = '#fffaf0';
        for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(x + wide * (wx + 0.04 + k * 0.073), wy + 6, wide * 0.04, 0, Math.PI); c.fill(); }
      }
      block(c, x + wide * 0.14, -88, wide * 0.27, 62, [14, 14, 0, 0], '#4f7a5a', INK, 4);
      ellipse(c, x + wide * 0.35, -56, 3, 3, '#ffdf8a');
      x += wide;
    }
    const bush = (x, y, r) => { ellipse(c, x, y + 5, r, r * 0.85, '#33532f'); ellipse(c, x, y, r, r * 0.8, '#4d7a3f', INK, 3); ellipse(c, x - r * 0.25, y - r * 0.25, r * 0.4, r * 0.25, '#74a358'); if (random() < 0.35) ellipse(c, x + r * 0.3, y, 5, 5, pick(['#ffd3e6', '#ffe07c', '#ffffff']), INK, 2); };
    for (let y = 0; y < deep + 20; y += 34) { bush(-44, y, 27); bush(w + 44, y, 27); }
    for (let x = -44; x < w + 60; x += 38) bush(x, deep + 46, 29);
  }

  // ---------- things that stand on the square. Every painter starts at its place on the ground ----------
  function paintPot(now) {
    const { r } = square.pot;
    const ry = r * FLAT;
    ellipse(ctx, 0, 10, r + 10, ry + 8, '#40251f55');
    ctx.beginPath();
    ctx.moveTo(-r, -62);
    ctx.quadraticCurveTo(-r - 4, ry * 0.75, 0, ry);
    ctx.quadraticCurveTo(r + 4, ry * 0.75, r, -62);
    ctx.closePath();
    ctx.fillStyle = '#c2382e';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    for (const [x, y] of [[-62, 5], [-30, 32], [4, 42], [38, 30], [66, 4], [-14, 60], [22, 60]]) { ctx.beginPath(); ctx.arc(x, y - 4, 6, 0, TAU); ctx.fill(); }
    for (const side of [-1, 1]) block(ctx, side * (r + 9) - 14, -50, 28, 18, 9, '#8e231d');
    ellipse(ctx, 0, -62, r + 5, ry + 3, '#e0554a', INK, 5);
    ellipse(ctx, 0, -60, r - 9, ry - 9, '#e8842b', INK, 4);
    ellipse(ctx, -26, -84, 32, 8, '#ffb860');
    const t = isCalm ? 0 : now / 1000;
    for (let i = 0; i < 9; i++) { // carrots, meatballs and letters go round and round
      const angle = (i / 9) * TAU + t * 0.25;
      const long = i % 2 ? 0.68 : 0.4;
      const x = Math.cos(angle) * (r - 12) * long;
      const y = -58 + Math.sin(angle) * (ry - 12) * long + Math.sin(t * 2 + i) * 1.5;
      if (i % 3 === 0) ellipse(ctx, x, y, 11, 8, '#ff9f2e', '#a9551a', 3);
      else if (i % 3 === 1) ellipse(ctx, x, y, 10, 9, '#8a4a2c', INK, 3);
      else {
        ctx.font = `700 22px ${FONT}`;
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#a9551a';
        ctx.fillStyle = '#fff0b8';
        ctx.strokeText('SOP'[(i - 2) / 3], x - 6, y + 7);
        ctx.fillText('SOP'[(i - 2) / 3], x - 6, y + 7);
      }
    }
    for (let i = 0; i < 5; i++) { // steam
      const up = (t * 0.28 + i / 5) % 1;
      ctx.globalAlpha = Math.sin(up * Math.PI) * 0.35;
      ellipse(ctx, -50 + i * 25 + Math.sin(up * 6 + i) * 12, -80 - up * 110, 16 + up * 16, 13 + up * 12, '#ffffff');
    }
    ctx.globalAlpha = 1;
  }

  function lookOf(id) {
    if (!looks.has(id)) looks.set(id, { x: 0, vx: 0, y: 0, wheels: 0, side: 1, happy: 0, z: Math.random() * 2 });
    return looks.get(id);
  }

  function shade(hex, by) {
    const parts = [1, 3, 5].map((i) => clamp(parseInt(hex.slice(i, i + 2), 16) + by, 0, 255));
    return `rgb(${parts.join()})`;
  }
  function paintChair(colour, spin, isFront) {
    if (!isFront) {
      for (const side of [-1, 1]) { ellipse(ctx, side * 31, -13, 8, 8, '#54443f', INK, 3); }
      block(ctx, -38, -122, 76, 96, [30, 30, 8, 8], colour);
      block(ctx, -29, -113, 58, 70, [22, 22, 6, 6], shade(colour, 26), null);
      ctx.fillStyle = shade(colour, -45);
      for (const [x, y] of [[-14, -98], [14, -98], [0, -80], [-14, -62], [14, -62]]) { ctx.beginPath(); ctx.arc(x, y, 2.6, 0, TAU); ctx.fill(); }
      block(ctx, -40, -50, 80, 36, 9, shade(colour, 14));
      return;
    }
    for (const side of [-1, 1]) {
      block(ctx, side * 43 - 11, -68, 22, 58, [11, 11, 6, 6], colour);
      ellipse(ctx, side * 43, -57, 6, 6, shade(colour, 30), INK, 2.5);
      ellipse(ctx, side * 41, -3, 9, 9, '#6a5750', INK, 3.5);
      ctx.beginPath();
      ctx.moveTo(side * 41 - Math.cos(spin) * 7, -3 - Math.sin(spin) * 7);
      ctx.lineTo(side * 41 + Math.cos(spin) * 7, -3 + Math.sin(spin) * 7);
      ctx.strokeStyle = '#d9c3ae';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }

  // The real aunt is no avatar, but she moves like one: the same box, the same joints and the same poses. See js/avatar.js
  function paintAunt(pose = {}) {
    const part = (x, y, angle, draw) => { ctx.save(); ctx.translate(x, y); ctx.rotate(((angle || 0) * Math.PI) / 180); draw(); ctx.restore(); };
    const { x = 0, y = 0, wide = 1, high = 1 } = pose;
    ctx.save();
    ctx.translate(65 + x, 248 + y);
    ctx.rotate(((pose.body || 0) * Math.PI) / 180);
    ctx.scale(wide, high);
    ctx.translate(-65, -248);
    const arm = () => { block(ctx, -9, -8, 19, 52, 9, '#8557a6'); block(ctx, -7, 40, 15, 25, 7, '#f0c8a4'); };
    const leg = () => { block(ctx, -9, 0, 18, 80, 6, '#d9b596'); block(ctx, -13, 72, 30, 22, 9, '#d85f86'); ellipse(ctx, 3, 75, 6, 5, '#ffffff', INK, 2); };
    part(94, 92, pose.leftArm, arm);
    part(80, 156, pose.leftLeg, leg);
    part(50, 156, pose.rightLeg, leg);
    ctx.beginPath(); // a good dress for a good belly
    ctx.moveTo(42, 78);
    ctx.quadraticCurveTo(4, 130, 16, 186);
    ctx.quadraticCurveTo(65, 200, 114, 186);
    ctx.quadraticCurveTo(126, 130, 88, 78);
    ctx.closePath();
    ctx.fillStyle = '#9a69bd';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.stroke();
    for (const [fx, fy] of [[38, 124], [66, 108], [92, 128], [58, 146], [32, 164], [84, 168]]) { for (const [px, py] of [[-5, 0], [5, 0], [0, -5], [0, 5]]) ellipse(ctx, fx + px, fy + py, 4, 4, '#ffd6ea'); ellipse(ctx, fx, fy, 3.5, 3.5, '#ffcc3e'); }
    part(65, 82, pose.head, () => {
      ellipse(ctx, 0, -72, 19, 17, '#d9d4dd', INK, 5);
      ellipse(ctx, 0, -34, 39, 37, '#d9d4dd', INK, 5);
      ellipse(ctx, 0, -25, 31, 30, '#f5cfae', INK, 4);
      ellipse(ctx, 0, -48, 28, 12, '#d9d4dd');
      for (const side of [-1, 1]) {
        ellipse(ctx, side * 14, -30, 12, 11, '#ffffffaa', '#b3313f', 3.5);
        ctx.beginPath();
        ctx.arc(side * 14, -32, 6, 0.3, Math.PI - 0.3);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.stroke();
        ellipse(ctx, side * 22, -14, 6, 4, '#f29a93');
      }
      ellipse(ctx, 0, -7, 6, pose.mouth ? 7 : 4, '#8c2b35', INK, 2.5);
    });
    part(36, 92, pose.rightArm, arm);
    ctx.restore();
  }

  const extras = new Map(); // the ones behind the lobby and on the poster
  function paintWho(id, pose) {
    if (id === AUNT) paintAunt(pose);
    else if (id < 0) { if (extras.get(id)?.parts) Avatar.paint(ctx, extras.get(id).parts, pose); } else kamer.paint(ctx, id, pose);
  }
  const moveOf = (id, kind, t) => (id === AUNT ? Avatar.move(AUNT_MOVES, kind, t) : id < 0 ? Avatar.move(extras.get(id).avatar, kind, t) : kamer.move(id, kind, t));

  function paintSleeper(s, now, dt) {
    const look = lookOf(s.id);
    const colour = colourOf(s.id);
    // Arms and legs lag behind, on a spring
    const aim = clamp(s.vx * 0.42, -95, 95);
    look.vx += ((aim - look.x) * 60 - look.vx * 5) * dt;
    look.x = clamp(look.x + look.vx * dt, -130, 130);
    look.y += (clamp(Math.abs(s.vy) * 0.16, 0, 42) - look.y) * Math.min(1, dt * 5);
    look.wheels += (Math.hypot(s.vx, s.vy) * dt * (s.vx < 0 ? -1 : 1)) / 9;
    const breath = isCalm ? 0 : Math.sin(now / 900 + s.id);
    const SIZE = 0.6;

    ellipse(ctx, 0, 5, 52, 24, '#40251f4d');
    const isUp = s.state > 0 || endedAt;
    const drag = s.state === 2 ? -look.side * 56 : 0;
    ctx.save();
    ctx.translate(drag, 0);
    if (s.state === 2) ctx.rotate(-look.side * 0.16);
    if (!isUp) ctx.rotate(clamp(look.vx * 0.00035, -0.12, 0.12));
    paintChair(colour, look.wheels, false);
    if (!isUp) {
      ctx.save();
      ctx.translate(-65 * SIZE, -56 - 156 * SIZE);
      ctx.scale(SIZE, SIZE);
      const { x, y } = look;
      let pose = { body: x * 0.1, head: 15 + breath * 5 + x * 0.35, rightArm: 14 + x + y, leftArm: -14 + x - y, rightLeg: 9 + x * 0.6 + y * 0.6, leftLeg: -9 + x * 0.6 - y * 0.6, high: 1 + breath * 0.012, mouth: breath > 0 };
      if (look.happy > now) { const win = Math.sin(now / 90) * 14; pose = { ...pose, rightArm: 150 + win, leftArm: -150 + win, rightLeg: 35 + win, leftLeg: -35 + win }; }
      paintWho(s.id, pose);
      ctx.restore();
    }
    paintChair(colour, look.wheels, true);
    ctx.restore();
    if (isUp) {
      if (Math.abs(s.vx) > 12) look.side = Math.sign(s.vx);
      const pose = endedAt ? moveOf(s.id, 'win', (now - endedAt) / 900) : s.state === 1 ? moveOf(s.id, 'death', clamp(s.since, 0, 1)) : moveOf(s.id, 'walk', s.since * 1.7);
      ctx.save();
      ctx.translate(0, endedAt ? -20 : 8);
      ctx.scale(SIZE * (s.state === 2 ? look.side : 1), SIZE);
      ctx.translate(-65, -256);
      paintWho(s.id, pose);
      ctx.restore();
      if (s.state === 2 && !endedAt) paintAnger(now);
    } else {
      look.z -= dt;
      if (look.z < 0 && isPlaying && look.happy < now) { // the snoring tells how light somebody sleeps
        look.z = 1.5 - s.snore * 0.3;
        sparks.push({ x: s.x + 22, y: s.y - 150, text: [['z', 'z'], ['zZ', 'zZ'], ['ZZZ', 'ZZZ']][s.snore], size: 15 + s.snore * 6, colour: 'white', life: 1.5, all: 1.5, vx: 16, vy: -34 });
      }
    }
  }
  function paintAnger(now) {
    ctx.save();
    ctx.translate(0, -152);
    if (!isCalm) ctx.rotate(Math.sin(now / 60) * 0.1);
    ctx.strokeStyle = '#c0281a';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 26; i++) ctx.lineTo(Math.cos(i * 1.9) * 17, Math.sin(i * 2.7) * 9);
    ctx.stroke();
    ctx.restore();
  }

  function paintNephew(n, now) {
    const colour = colourOf(n.id);
    const isMe = n.id === kamer.me?.id;
    const speed = Math.hypot(n.vx, n.vy);
    const s = n.hook >= 0 ? sleeper(n.hook) : null;
    const isDragged = s && speed > 110 && n.vx * (s.x - n.x) + n.vy * (s.y - n.y) > 0 && near(n, s) > 95;
    const side = isDragged ? Math.sign(s.x - n.x) || 1 : n.vx < -12 ? -1 : 1;
    ellipse(ctx, 0, 2, 17, 8, '#40251f55');
    if (isMe) { ctx.setLineDash([7, 5]); ellipse(ctx, 0, 2, 25, 17, null, '#fff36b', 4); ctx.setLineDash([]); }
    ctx.save();
    ctx.scale(side, 1);
    const run = speed > 25 ? Math.sin(now / 45 + n.id) : 0;
    if (n.tumble) { ctx.translate(0, -26); ctx.rotate(now / 70); ctx.translate(0, 24); }
    else if (isDragged) { ctx.translate(0, -26 + Math.sin(now / 60) * 4); ctx.rotate(1.35); ctx.translate(0, 26); } // like a flag
    else ctx.translate(0, -Math.abs(run) * 4);
    ctx.rotate(isDragged || n.tumble ? 0 : clamp(speed / 900, 0, 0.22));
    for (const foot of [-1, 1]) block(ctx, foot * 6 - 4 + run * foot * 6, -13, 8, 14, 4, '#3a4a6b', INK, 2.5);
    block(ctx, -13, -34, 26, 25, 9, '#fff4dc', INK, 3);
    ctx.fillStyle = colour;
    ctx.fillRect(-11, -29, 22, 5);
    ctx.fillRect(-11, -19, 22, 5);
    ellipse(ctx, 0, -46, 16, 14, '#f5cfae', INK, 3);
    ellipse(ctx, 5, -45, 2.4, 3.4, INK);
    ellipse(ctx, 12, -45, 2, 3.4, INK);
    ctx.beginPath(); // a hat with a bobble, knitted by you know who
    ctx.arc(0, -50, 16.5, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = colour;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();
    block(ctx, -18, -53, 36, 8, 4, '#fff4dc', INK, 2.5);
    ellipse(ctx, -2 - speed * 0.02, -69, 7, 7, '#fff4dc', INK, 3);
    ctx.restore();
  }

  function label(text, x, y, size, colour, font = FONT) {
    ctx.font = `800 ${size}px ${font}`;
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = size / 3.2;
    ctx.strokeStyle = INK;
    ctx.fillStyle = colour;
    ctx.strokeText(text, x, y);
    ctx.fillText(text, x, y);
  }

  function paintElastic(n, s, now) {
    const [x1, y1, x2, y2] = [n.x, n.y * FLAT - 24, s.x, s.y * FLAT - 40];
    const long = near(n, s);
    const tight = clamp((long - 75) / 130, 0, 1);
    const sag = (1 - tight) * 26 + (isCalm ? 0 : Math.sin(now / 35) * tight * 4);
    ctx.lineCap = 'round';
    for (const [colour, width] of [[INK, 9 - tight * 4], [`hsl(${45 - tight * 45} 90% ${62 - tight * 8}%)`, 5 - tight * 2.5]]) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + sag, x2, y2);
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }

  // Your target: a bouncing arrow above it, or a sign at the edge of the screen when you cannot see it
  function paintGoal(spot, up, now, colour, paintSign) {
    const x = (spot.x - cam.x) * cam.s + innerWidth / 2;
    const y = (spot.y * FLAT - up - cam.y) * cam.s + innerHeight / 2;
    const isPhone = innerWidth <= 760;
    const box = { left: 38, right: innerWidth - (isPhone ? 62 : 200), top: isPhone ? 150 : 140, bottom: innerHeight - (isPhone ? 200 : 135) };
    const isSeen = x > 0 && x < innerWidth && y > (isPhone ? 80 : 70) && y < innerHeight - 100;
    const hop = isCalm ? 0 : Math.abs(Math.sin(now / 220)) * 12;
    ctx.save();
    if (isSeen) {
      ctx.translate(x, y - hop);
      ctx.rotate(Math.PI / 2);
    } else {
      const [px, py] = [clamp(x, box.left, box.right), clamp(y, box.top, box.bottom)];
      ctx.translate(px, py);
      ellipse(ctx, 0, 0, 27, 27, '#fff4dc', INK, 4);
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, 25, 0, TAU);
      ctx.clip();
      paintSign();
      ctx.restore();
      ctx.rotate(Math.atan2(y - py, x - px));
      ctx.translate(46 + hop * 0.4, 0);
    }
    ctx.beginPath();
    ctx.moveTo(4, 0);
    for (const [ax, ay] of [[-16, -15], [-16, -6], [-32, -6], [-32, 6], [-16, 6], [-16, 15]]) ctx.lineTo(isSeen ? ax : Math.max(ax, -16), ay);
    ctx.closePath();
    ctx.fillStyle = colour;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }

  // ---------- one frame ----------
  let before = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - before) / 1000);
    before = now;
    const sharp = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(innerWidth * sharp) || canvas.height !== Math.round(innerHeight * sharp)) {
      canvas.width = Math.round(innerWidth * sharp);
      canvas.height = Math.round(innerHeight * sharp);
    }
    if (!ground) makeGround();
    if (kamer.phase === 'uit' || kamer.phase === 'lobby') isPlaying = false;
    if (!isPlaying) $('hud').hidden = true;
    if (isPlaying) look(now);
    else demo(now);
    const me = mine();
    if (isPlaying) steer(now);
    if (me) { // your own nephew moves a little ahead of the server, or he feels slow
      const ahead = me.hook >= 0 || me.tumble ? 12 : 38;
      own.lead.x += (own.mx * ahead - own.lead.x) * Math.min(1, dt * 14);
      own.lead.y += (own.my * ahead - own.lead.y) * Math.min(1, dt * 14);
      me.x = own.x = clamp(me.x + own.lead.x, 15, square.w - 15);
      me.y = own.y = clamp(me.y + own.lead.y, 15, square.h - 15);
    }
    moveCamera(me, dt);

    shake = Math.max(0, shake - dt * 30);
    const jolt = isCalm ? 0 : Math.sin(now / 18) * shake;
    ctx.setTransform(sharp, 0, 0, sharp, 0, 0);
    ctx.fillStyle = '#6d8b4a';
    ctx.fillRect(0, 0, innerWidth, innerHeight);
    ctx.translate(innerWidth / 2 + jolt, innerHeight / 2);
    ctx.scale(cam.s, cam.s);
    ctx.translate(-cam.x, -cam.y);
    ctx.drawImage(ground, -EDGE.side, -EDGE.top, square.w + EDGE.side * 2, square.h * FLAT + EDGE.top + EDGE.bottom);

    const target = isPlaying && !endedAt && task && me ? sleeper(task.who) : null;
    const hasTarget = target && me.hook === target.id;
    if (target) { // your rug glows, only for you
      const [x, y] = square.rugs[task.rug];
      const wide = square.rug * (1.14 + (isCalm ? 0 : Math.sin(now / 250) * 0.06));
      ctx.setLineDash([18, 12]);
      ctx.lineDashOffset = isCalm ? 0 : -now / 40;
      ellipse(ctx, x, y * FLAT, wide, wide * FLAT, null, '#fff36b', 7);
      if (hasTarget) { // and dots show the way
        ctx.setLineDash([3, 22]);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(target.x, target.y * FLAT);
        ctx.lineTo(x, y * FLAT);
        ctx.strokeStyle = '#fff36b';
        ctx.lineWidth = 8;
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    const things = [
      { y: square.pot.y, draw: () => { ctx.translate(square.pot.x, square.pot.y * FLAT); paintPot(now); } },
      ...world.a.map((s) => ({ y: s.y, draw: () => { ctx.translate(s.x, s.y * FLAT); paintSleeper(s, now, dt); } })),
      ...world.n.map((n) => ({ y: n.y, draw: () => { ctx.translate(n.x, n.y * FLAT); paintNephew(n, now); } })),
      ...world.n.filter((n) => n.hook >= 0 && sleeper(n.hook)).map((n) => ({ y: Math.max(n.y, sleeper(n.hook).y) - 0.1, draw: () => paintElastic(n, sleeper(n.hook), now) })),
    ].sort((a, b) => a.y - b.y);
    for (const thing of things) { ctx.save(); thing.draw(); ctx.restore(); }
    if (isPlaying) for (const s of world.a) { // names on top of everything
      const isMe = s.id === kamer.me?.id;
      label(isMe ? say(['jouw avatar', 'your avatar']) : nameOf(s.id), s.x, s.y * FLAT + 30, 17, isMe ? '#fff36b' : 'white');
    }
    if (me && isPlaying) label(say(['JIJ', 'YOU']), me.x, me.y * FLAT - 84, 17, '#fff36b'); // also when he is behind a chair
    paintSparks(dt);

    ctx.setTransform(sharp, 0, 0, sharp, 0, 0);
    if (target) {
      const [x, y] = square.rugs[task.rug];
      if (hasTarget) paintGoal({ x, y }, 92, now, RUGS[task.rug].light, () => paintRug(ctx, task.rug, 20));
      else paintGoal(target, 170, now, '#fff36b', () => paintFace(target.id, 0.42));
    }
    if (endedAt) label(say(['TRRRING! De wekker!', 'RRRING! The alarm!']), innerWidth / 2, innerHeight * 0.24, Math.min(58, innerWidth / 11), '#fff36b');
    if (isPoster) paintTitle();
    if (isPlaying && !endedAt) showHud(me, target, now);
  }

  function moveCamera(me, dt) {
    const [w, h] = [innerWidth, innerHeight];
    cam.s = Math.max(clamp(Math.sqrt(w * h) / (w > 760 ? 880 : 800), 0.6, 1.6), w / (square.w + EDGE.side * 2), h / (square.h * FLAT + EDGE.top + EDGE.bottom));
    if (isPoster) cam.s = w / 860;
    let aim = isPoster ? { x: 760, y: 672 } : { x: square.w / 2, y: square.h / 2 };
    if (me) {
      const s = me.hook >= 0 && sleeper(me.hook);
      aim = s ? { x: me.x * 0.55 + s.x * 0.45, y: me.y * 0.55 + s.y * 0.45 } : me;
    }
    const fit = (v, low, high, half) => (high - low < half * 2 ? (low + high) / 2 : clamp(v, low + half, high - half));
    const x = fit(aim.x, -EDGE.side, square.w + EDGE.side, w / 2 / cam.s);
    const y = fit(aim.y * FLAT - 20, -EDGE.top, square.h * FLAT + EDGE.bottom, h / 2 / cam.s);
    const speed = isPlaying && shots.length > 2 ? Math.min(1, dt * 5) : 1;
    cam.x += (x - cam.x) * speed;
    cam.y += (y - cam.y) * speed;
  }

  function paintSparks(dt) {
    sparks = sparks.filter((one) => { one.life -= dt; return one.life > 0; });
    for (const one of sparks) {
      one.x += one.vx * dt;
      one.y += one.vy * dt;
      ctx.globalAlpha = Math.min(1, (one.life / one.all) * 2);
      if (one.text) label(say(one.text), one.x, one.y * FLAT, one.size || 25, one.colour, one.size ? PLAIN : FONT);
      else {
        one.vz -= 620 * dt;
        one.z = Math.max(0, one.z + one.vz * dt);
        ellipse(ctx, one.x, one.y * FLAT - one.z, one.size, one.size, one.colour, INK, 2);
      }
    }
    ctx.globalAlpha = 1;
  }

  // ---------- the labels on top ----------
  const set = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };
  function paintFace(id, size) { // the head, in the middle
    ctx.save();
    ctx.scale(size, size);
    ctx.translate(-65, -60);
    paintWho(id, {});
    ctx.restore();
  }
  function paintIcon(id, who, draw) {
    const c = $(id).getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, 120, 120);
    c.translate(60, 60);
    if (draw) return draw(c);
    c.save();
    c.beginPath();
    c.arc(0, 0, 56, 0, TAU);
    c.fillStyle = colourOf(who);
    c.fill();
    c.clip();
    c.translate(-65, -52);
    if (who !== AUNT) kamer.paint(c, who, { head: 8 });
    else c.drawImage(auntFace(), 0, 0);
    c.restore();
    ellipse(c, 0, 0, 56, 56, null, INK, 6);
    return undefined;
  }
  let auntPicture;
  function auntFace() { // paintAunt draws on the big canvas, so this borrows that for a moment
    if (auntPicture) return auntPicture;
    auntPicture = document.createElement('canvas');
    auntPicture.width = 130;
    auntPicture.height = 260;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, 130, 260);
    paintAunt({});
    ctx.restore();
    auntPicture.getContext('2d').drawImage(canvas, 0, 0, 130, 260, 0, 0, 130, 260);
    return auntPicture;
  }
  const paintRugIcon = () => paintIcon('rug', 0, (c) => paintRug(c, task.rug, 50));

  function showPoints() {
    const list = Object.entries(points).map(([id, count]) => ({ id: Number(id), count })).sort((a, b) => b.count - a.count);
    $('points').replaceChildren(...list.map(({ id, count }) => {
      const li = document.createElement('li');
      li.style.setProperty('--colour', colourOf(id));
      li.classList.toggle('is-me', id === kamer.me?.id);
      li.classList.toggle('is-away', !!kamer.player(id)?.isAway);
      const [name, number] = [document.createElement('span'), document.createElement('b')];
      name.textContent = nameOf(id);
      number.textContent = count;
      li.append(name, number);
      return li;
    }));
  }

  let iconsAt = 0;
  function showHud(me, target, now) {
    const seconds = Math.max(0, Math.ceil(world.c));
    set('clock', `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`);
    $('clock').classList.toggle('is-late', seconds <= 20);
    $('task').classList.toggle('is-big', world.w > 0);
    set('wait', world.w > 0 ? say([`Alleen jij ziet dit. Nog ${Math.ceil(world.w)}…`, `Only you can see this. ${Math.ceil(world.w)}…`]) : '');
    if (task) {
      const rug = RUGS[task.rug].name;
      const [a, b] = [`Sleep ${nameOf(task.who)} naar ${rug[0]}`, `Drag ${nameOf(task.who)} to ${rug[1]}`];
      const more = task.who === AUNT ? [' (2 punten)', ' (2 points)'] : ['', ''];
      set('what', say([a + more[0], b + more[1]]));
    }
    if (now - iconsAt > 400) { // the pictures of an avatar can come in later
      iconsAt = now;
      if (task) paintIcon('who', task.who);
      if (kamer.me) paintIcon('own', kamer.me.id);
    }

    const isPulled = world.n.some((n) => n.hook === kamer.me?.id);
    const wait = Math.max(0, (readyAt - now) / 1000);
    $('turn').classList.toggle('is-alarm', isPulled && !wait);
    $('turn').style.setProperty('--ready', `${100 - (wait / square.sleep) * 100}%`);
    set('turn-text', isPulled && !wait ? say(['Jij wordt versleept!', 'They are taking you!']) : say(['Omdraaien', 'Turn over']));
    set('turn-wait', wait ? say([`nog ${Math.ceil(wait)} s`, `${Math.ceil(wait)} s`]) : hasKeys ? say(['in je slaap (E)', 'in your sleep (E)']) : say(['in je slaap', 'in your sleep']));

    if (!me) return;
    const other = me.hook >= 0 ? sleeper(me.hook) : reachable();
    $('hook').classList.toggle('is-on', me.hook >= 0);
    $('hook').classList.toggle('is-far', !other);
    const space = hasKeys ? say([' (spatie)', ' (space)']) : '';
    set('hook-text', me.hook >= 0 ? say(['Laat los', 'Let go']) : other ? say(['Haak vast', 'Hook on']) : say(['Ren erheen', 'Run there']));
    set('hook-who', (other || target ? nameOf((other || target).id) : '') + space);

    const [hint, isUrgent] = world.w > 0 || !target ? [''] : hintOf(me, target);
    set('hint', hint);
    $('hint').classList.toggle('is-urgent', !!isUrgent);
  }
  function hintOf(me, target) {
    const name = nameOf(target.id);
    if (me.tumble) return [say(['Hopla!', 'Whoops!'])];
    if (me.hook < 0) return near(me, target) < square.reach ? [say([`Haak je elastiek aan ${name}!`, `Hook your elastic to ${name}!`]), true] : [say([`Tik op ${name} om erheen te rennen.`, `Tap ${name} to run there.`])];
    if (me.hook !== target.id) return [say([`Dit is ${nameOf(me.hook)}. Jij moet ${name} hebben.`, `This is ${nameOf(me.hook)}. You need ${name}.`])];
    if (target.state) return [say(['Wakker en boos! Laat los, of ga mee naar huis.', 'Awake and angry! Let go, or come along.']), true];
    const [x, y] = square.rugs[task.rug];
    const d = near(target, { x, y });
    const speed = Math.hypot(target.vx, target.vy);
    if (d < square.rug) return [say(['Stil… laat uitrollen…', 'Still… let it stop…']), true];
    if (d < 260 && speed > 130) return [say(['Te hard! Ren de andere kant op om te remmen.', 'Too fast! Run the other way to brake.']), true];
    if (deliveries < 2) return [hasKeys ? say(['Trek! Houd de muis ingedrukt, of gebruik de pijltjes.', 'Pull! Hold the mouse button down, or use the arrow keys.']) : say(['Trek! Houd je vinger waar je heen wilt.', 'Pull! Hold your finger where you want to go.'])];
    return [say([`Op naar ${RUGS[task.rug].name[0]}.`, `Off to ${RUGS[task.rug].name[1]}.`])];
  }

  // ---------- behind the lobby, and the poster ----------
  const DRESS = [
    { skin: '#eecf98', parts: { head: { item: 'Kip' }, torso: { item: 'Template', color: '#2e86de' }, rightArm: { item: 'Kip' }, leftArm: { item: 'Kip' }, rightLeg: { item: 'Kip' }, leftLeg: { item: 'Kip' } } },
    { skin: '#d8a777', parts: { head: { item: 'Doos' }, torso: { item: 'Template', color: '#27ae60' }, rightArm: { item: 'Template', color: '#27ae60' }, leftArm: { item: 'Template', color: '#27ae60' } } },
    { skin: '#f6d7b0', parts: { head: { item: 'Boer Harm' }, torso: { item: 'Boer Harm' }, rightArm: { item: 'Boer Harm' }, leftArm: { item: 'Boer Harm' }, rightLeg: { item: 'Boer Harm' }, leftLeg: { item: 'Boer Harm' } } },
    { skin: '#eecf98', parts: { head: { item: 'Gehaktbal' }, torso: { item: 'Template', color: '#c0392b' }, rightArm: { item: 'Template', color: '#c0392b' }, leftArm: { item: 'Template', color: '#c0392b' } } },
  ];
  DRESS.forEach((one, i) => {
    const avatar = Avatar.clean(one);
    const extra = { avatar, parts: null };
    extras.set(-1 - i, extra);
    Avatar.layers(avatar).then((parts) => { extra.parts = parts; }).catch(() => {});
  });
  function demo(now) {
    if (square.sleepers[1]?.[0] !== -1) square = { ...square, sleepers: [[0, 0], [-1, 1], [-2, 2], [-3, 3], [-4, 4]] };
    const roll = isCalm ? 0 : Math.sin(now / 1400) * 14;
    const at = (id, x, y, vx, state = 0) => ({ id, x: x + roll, y, vx, vy: 60, state, since: state ? (now / 1000) % 30 : 0, snore: 2 });
    world = {
      c: 0, w: 0,
      a: [at(-1, 420, 860, 190), at(-4, 590, 765, -170), at(0, 762, 875, -120), at(-2, 940, 765, 170), at(-3, 1130, 870, 120, 2)],
      n: [[-1, 610, 925, 0], [-2, 500, 925, -1], [-3, 925, 925, 0], [-4, 1010, 860, -2]].map(([id, x, y, hook]) => ({ id, x: x - roll, y, hook, tumble: 0, vx: hook === 0 ? 60 : -60, vy: 0 })),
    };
    // Aunt Toos comes from id 0, and nobody is you here
  }
  function paintTitle() {
    const lines = say([['TANTE', 'AAN EEN TOUWTJE'], ['AUNTIE', 'ON A STRING']]);
    const big = innerHeight * 0.21;
    const y = innerHeight * 0.2;
    ctx.save();
    ctx.translate(innerWidth / 2, 0);
    ctx.rotate(-0.025);
    label(lines[0], 0, y, big, '#fff36b');
    label(lines[1], 0, y + big * 0.62, big * 0.52, 'white');
    ctx.restore();
  }
  document.body.classList.toggle('is-poster', isPoster);

  // ---------- sound: soft, and only after a click ----------
  let audio;
  let isMuted = false;
  try { isMuted = localStorage.getItem('tantetouw-stil') === '1'; } catch { /* no storage */ }
  function wake() {
    try {
      audio ||= new AudioContext();
      if (audio.state === 'suspended') audio.resume();
    } catch { /* no sound then */ }
  }
  function tone(from, to, long, { type = 'triangle', loud = 0.09, after = 0 } = {}) {
    if (!audio || isMuted) return;
    const at = audio.currentTime + after;
    const [wave, gain] = [audio.createOscillator(), audio.createGain()];
    wave.type = type;
    wave.frequency.setValueAtTime(from, at);
    wave.frequency.exponentialRampToValueAtTime(to, at + long);
    gain.gain.setValueAtTime(loud, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + long);
    wave.connect(gain).connect(audio.destination);
    wave.start(at);
    wave.stop(at + long);
  }
  function sound(kind, strong = 1) {
    if (kind === 'haak') tone(300, 620, 0.12);
    if (kind === 'boing') { tone(180, 520, 0.12); tone(520, 160, 0.3, { after: 0.12 }); }
    if (kind === 'bonk') tone(150, 50, 0.2, { loud: Math.min(0.16, 0.12 * strong), type: 'sine' });
    if (kind === 'wakker') { tone(240, 420, 0.15, { type: 'sawtooth', loud: 0.035 }); tone(420, 190, 0.3, { type: 'sawtooth', loud: 0.035, after: 0.15 }); }
    if (kind === 'punt') [523, 659, 784, 1047].forEach((pitch, i) => tone(pitch, pitch, 0.22, { after: i * 0.09 }));
    if (kind === 'wekker') for (let i = 0; i < 12; i++) tone(i % 2 ? 1250 : 1050, i % 2 ? 1250 : 1050, 0.09, { type: 'square', loud: 0.025, after: i * 0.09 });
  }
  function showSound() {
    $('sound').textContent = isMuted ? '🔇' : '🔊';
    $('sound').setAttribute('aria-label', say(isMuted ? ['Geluid aan', 'Sound on'] : ['Geluid uit', 'Sound off']));
  }
  $('sound').addEventListener('click', () => {
    isMuted = !isMuted;
    try { localStorage.setItem('tantetouw-stil', isMuted ? '1' : '0'); } catch { /* no storage */ }
    showSound();
    wake();
    $('sound').blur();
  });
  document.addEventListener('click', wake, { once: true });
  showSound();
  requestAnimationFrame(frame);
})();
