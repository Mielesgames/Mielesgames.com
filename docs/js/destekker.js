// De Stekker Ben Jij / You Are the Plug. You are a kitchen appliance. Your cord is your avatar, and it hangs on the screen of a
// friend. On your screen hangs the avatar of somebody else: keep your finger on him. The rules and the messages are in
// server/src/spellen/destekker.js. The server never tells who holds you, so this file can not know it either.
(function () {
  const { say, both } = Kamer;
  const canvas = document.getElementById('keuken');
  const ctx = canvas.getContext('2d');
  const shouts = document.getElementById('roepen');
  const isPoster = new URLSearchParams(location.search).has('poster');
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FALL = 5;
  const CRUMB = 7;
  const INK = '#3a1d10';
  const CREAM = '#fff1d0';

  const MACHINES = [
    ['broodrooster', 'toaster'], ['waterkoker', 'kettle'], ['blender', 'blender'], ['lamp', 'lamp'],
    ['radio', 'radio'], ['ventilator', 'fan'], ['mixer', 'mixer'], ['koffiezetter', 'coffee maker'],
  ];
  const COLOURS = ['#e4572e', '#4fb3bf', '#9bc53d', '#f2b705', '#c8553d', '#7fb7be', '#ef8fa4', '#8d6a9f'];
  const LINES = [['Wie houdt mij?!', 'Who holds me?!'], ['Ding!', 'Ding!'], ['Oeps, mis!', 'Oops, missed!'], ['Ik niet!', 'Not me!'], ['Misschien ik…', 'Maybe me…'], ['HELP!', 'HELP!']];
  const PHASES = [
    null,
    ['WISSEL! Ontbijt: heel veel kruimels', 'SWAP! Breakfast: a lot of crumbs'],
    ['WISSEL! Boter aan je handen', 'SWAP! Butter on your hands'],
    ['WISSEL! De ventilator staat aan', 'SWAP! The fan is on'],
    ['WISSEL! Alles tegelijk. Sorry.', 'SWAP! Everything at once. Sorry.'],
  ];

  let W = 0;
  let H = 0;
  let field; // where everything is, see measure()
  let kitchen; // the picture of the background
  let game = null;
  let offset = null; // the clock of the server minus ours
  let finger = null; // the pointer that holds: {id, x, y}
  let sent = 0;
  let bits = []; // confetti, crumbs, sparks
  let shown = null; // the end: who held you

  const clock = () => performance.now() / 1000;
  const time = () => clock() + (offset || 0);
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const mix = (a, b, part) => a + (b - a) * part;
  const name = (id) => kamer.player(id)?.name || '?';
  const number = (id) => Math.max(0, kamer.players.findIndex((player) => player.id === id)) % MACHINES.length;
  const isMe = (id) => id === kamer.me?.id;
  const fallOf = (id) => game.falls.find((fall) => fall.id === id);

  // These two are in the rules as well
  function hangs({ seed, at, wide, fast }, grip, now) {
    const t = Math.max(0, now - at);
    const swing = 0.7 * Math.sin(t * fast + seed) + 0.3 * Math.sin(t * fast * 2.3 + seed * 2);
    return { x: 50 + wide * Math.min(1, t / 1.5) * swing, y: 40 + (100 - grip) * 0.36 };
  }
  function falls({ seed, at }, now) {
    const t = Math.max(0, now - at);
    return { u: 0.5 + 0.36 * Math.sin(seed + t * 1.7), v: Math.min(0.9, 0.34 + t * 0.1 + 0.09 * Math.sin(seed * 3 + t * 2.6)) };
  }

  // ---------- sound ----------
  let sound = null;
  let isMuted = false;
  function beep(from, to, length, kind = 'triangle', loud = 0.12) {
    if (!sound || isMuted) return;
    const wave = sound.createOscillator();
    const volume = sound.createGain();
    const now = sound.currentTime;
    wave.type = kind;
    wave.frequency.setValueAtTime(from, now);
    wave.frequency.exponentialRampToValueAtTime(to, now + length);
    volume.gain.setValueAtTime(loud, now);
    volume.gain.exponentialRampToValueAtTime(0.001, now + length);
    wave.connect(volume).connect(sound.destination);
    wave.start(now);
    wave.stop(now + length);
  }
  const DING = () => { beep(1320, 1310, 0.7, 'sine', 0.16); beep(1980, 1970, 0.4, 'sine', 0.05); };
  addEventListener('pointerdown', () => { sound ||= new (window.AudioContext || window.webkitAudioContext)(); sound.resume(); }, true);

  // ---------- the room ----------
  const kamer = Kamer.open({
    game: 'destekker',
    title: ['De Stekker Ben Jij', 'You Are the Plug'],
    how: [
      ['Jij bent een keukenapparaat. Je avatar is je snoer.', 'You are a kitchen appliance. Your avatar is your cord.'],
      ['Een vriend hangt bij jou aan het stopcontact. Hou hem vast.', 'A friend hangs from the socket on your screen. Hold on to him.'],
      ['Iemand houdt ook jou vast. Wie? Dat hoor je pas aan het eind.', 'Somebody holds you too. Who? You only hear that at the end.'],
      ['Valt er iemand? Vang hem, op elk scherm. Jezelf redden kan niet.', 'Is somebody falling? Catch him, on any screen. You can not save yourself.'],
    ],
    min: 2, max: 8, bots: 3,
    onStart() {
      game = { fuses: 5, phase: 0, length: 150, falls: [], ghosts: [], crumbs: [], rope: null, grip: 75, real: 75, power: 75, seen: 75, says: new Map(), banner: null, caught: 0, hasHeld: 0, hasTapped: false, wasHeld: false };
      offset = null;
      finger = null;
      shown = null;
      bits = [];
      shouts.hidden = isPoster;
    },
    onMessage: (data) => HEAR[data.a]?.(data),
    onEnd(data) {
      if (!game) return;
      shouts.hidden = true;
      finger = null;
      shown = { ...data, from: clock(), isDone: false };
      beep(data.isWon ? 520 : 300, data.isWon ? 1040 : 90, 0.8);
    },
  });
  window.kamer = kamer;

  function banner(words, colour = '#ffd75e', length = 2.6) {
    game.banner = { words, colour, from: clock(), until: clock() + length };
  }
  const HEAR = {
    alles({ t, fuses, phase, length, falls: list, crumbs }) {
      offset = t - clock();
      Object.assign(game, { fuses, phase, length, falls: list, crumbs });
      if (t < 3) banner(['Hou je vriend vast!', 'Hold on to your friend!'], '#ffd75e', 4);
    },
    houd({ grip, ...rope }) {
      Object.assign(game, { rope, grip, real: grip, wasHeld: false });
      finger = null; // a new friend: take hold of him again
    },
    s({ t, g, p }) {
      const now = t - clock();
      offset = offset === null || Math.abs(now - offset) > 0.6 ? now : mix(offset, now, 0.08);
      game.real = g;
      game.power = p;
    },
    val({ id, at, seed }) {
      game.falls.push({ id, at, seed });
      beep(900, 130, 0.7, 'sawtooth', 0.05);
      if (isMe(id)) {
        game.crumbs = [];
        finger = null;
        return;
      }
      if (game.rope?.id === id) banner([`Oeps. Jij liet ${name(id)} los. Vang hem!`, `Oops. You dropped ${name(id)}. Catch him!`], '#ff8d6b');
      else banner([`Iemand liet ${name(id)} los. Vang hem!`, `Somebody dropped ${name(id)}. Catch him!`], '#ff8d6b');
    },
    vang({ id, by }) {
      const spot = remove(id);
      DING();
      if (spot) burst(spot.x, spot.y, 26);
      if (spot) game.ghosts.push({ id, ...spot, kind: 'win', from: clock() });
      banner(isMe(id) ? [`${name(by)} ving jou. Ding!`, `${name(by)} caught you. Ding!`] : isMe(by) ? [`Jij ving ${name(id)}. Ding!`, `You caught ${name(id)}. Ding!`] : [`${name(by)} ving ${name(id)}!`, `${name(by)} caught ${name(id)}!`], '#b9f27c');
      if (isMe(by)) game.caught += 1;
      if (isMe(by) && game.caught === 3) window.Eggs?.unlock('destekker');
    },
    plof({ id, fuses }) {
      const spot = remove(id);
      game.fuses = fuses;
      beep(160, 45, 0.5, 'square', 0.07);
      if (spot) game.ghosts.push({ id, x: spot.x, y: spot.y, kind: 'death', from: clock() });
      game.broke = clock();
      banner(['PLOF. Een stop minder.', 'THUD. One fuse less.'], '#ff8d6b');
    },
    slaap: ({ id }) => { remove(id); banner([`${name(id)} slaapt. Net een koelkast.`, `${name(id)} is asleep. Just like a fridge.`]); },
    kruimel: ({ k, at }) => game.crumbs.push({ k, at }),
    weg({ k, hit }) {
      const crumb = game.crumbs.find((one) => one.k === k);
      game.crumbs = game.crumbs.filter((one) => one.k !== k);
      if (!crumb || !hit) return;
      game.sneeze = clock();
      beep(700, 200, 0.25, 'square', 0.05);
      banner(['HATSJOE! Een kruimel. Je vriend glijdt.', 'ACHOO! A crumb. Your friend slips.'], '#ff8d6b', 1.8);
    },
    fase({ n }) {
      game.phase = n;
      banner(PHASES[n], '#ffd75e', 3.2);
      beep(440, 880, 0.35);
    },
    zeg: ({ id, n }) => { game.says.set(id, { n, until: clock() + 2.4 }); },
  };
  function remove(id) { // the one who fell, and where
    const fall = fallOf(id);
    game.falls = game.falls.filter((one) => one !== fall);
    return fall && fallSpot(fall);
  }

  // ---------- where everything is ----------
  function measure() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = innerWidth;
    H = innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const isTall = H > W * 1.1;
    const top = isTall ? 138 : clamp(H * 0.22, 92, 130);
    if (isTall) {
      const size = Math.min(W, (H - top) * 0.62);
      field = { isTall, top, size, x: W / 2 - size / 2, y: top, box: { x: 0, y: top + size, w: W, h: H - top - size - 56 } };
    } else {
      const size = Math.min(H - top, W * 0.52);
      field = { isTall, top, size, x: W * 0.27 - size / 2, y: H - size, box: { x: W * 0.54, y: top, w: W * 0.46, h: H - top - 58 } };
    }
    field.unit = field.size / 100;
    field.table = field.box.y + field.box.h * 0.8; // the edge of the worktop under your appliance
    kitchen = document.createElement('canvas');
    kitchen.width = canvas.width;
    kitchen.height = canvas.height;
    paintKitchen(kitchen.getContext('2d'), dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const toScreen = (x, y) => ({ x: field.x + x * field.unit, y: field.y + y * field.unit });
  const crumbSize = () => clamp(Math.min(W, H) * 0.075, 30, 46);
  function crumbSpot({ k, at }) {
    const part = clamp((time() - at) / CRUMB, 0, 1);
    const angle = k * 2.4;
    const { box } = field;
    const away = 1 - part * 0.85;
    return {
      x: box.x + box.w / 2 + Math.cos(angle) * box.w * 0.43 * away + Math.sin(part * 40) * 3,
      y: box.y + box.h * 0.55 + Math.sin(angle) * box.h * 0.38 * away,
    };
  }
  const faller = () => clamp(Math.min(W, H) * 0.0014, 0.55, 1.1); // the scale of somebody who falls
  function fallSpot(fall) {
    const { u, v } = falls(fall, time());
    return { x: u * W, y: v * H, u, v };
  }

  // ---------- your hand ----------
  function place(event) {
    const box = canvas.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  }
  const isPlaying = () => game && !shown && kamer.phase === 'spel';
  function grab({ x, y }) { // somebody who falls
    let best = null;
    for (const fall of game.falls) {
      if (isMe(fall.id)) continue;
      const spot = fallSpot(fall);
      const far = Math.hypot(spot.x - x, spot.y - y);
      if (far < Math.max(62, 110 * faller()) && (!best || far < best.far)) best = { far, fall, spot };
    }
    if (!best || best.fall.tried > clock() - 0.25) return Boolean(best);
    best.fall.tried = clock();
    kamer.send({ vang: best.fall.id, u: best.spot.u, v: best.spot.v });
    return true;
  }
  canvas.addEventListener('pointerdown', (event) => {
    if (shown) {
      if (clock() - shown.from > 2) finishShow();
      return;
    }
    if (!isPlaying()) return;
    event.preventDefault();
    const at = place(event);
    if (fallOf(kamer.me.id)) { // in the dark there is only one thing you can do
      kamer.send({ zeg: 5 });
      return;
    }
    if (grab(at)) return;
    const crumb = game.crumbs.map((one) => ({ one, spot: crumbSpot(one) })).filter(({ spot }) => Math.hypot(spot.x - at.x, spot.y - at.y) < crumbSize() + 6)[0];
    if (crumb) {
      kamer.send({ kruimel: crumb.one.k });
      game.crumbs = game.crumbs.filter((one) => one !== crumb.one);
      game.hasTapped = true;
      burst(crumb.spot.x, crumb.spot.y, 9, ['#d99a4e', '#a9672c', '#f0c078']);
      beep(500, 900, 0.08, 'square', 0.04);
      return;
    }
    finger = { id: event.pointerId, ...at };
    sent = 0;
    try { canvas.setPointerCapture(event.pointerId); } catch { /* a pointer that is gone already */ }
  });
  canvas.addEventListener('pointermove', (event) => {
    if (finger?.id !== event.pointerId) return;
    Object.assign(finger, place(event));
    if (isPlaying() && !fallOf(kamer.me.id) && !isHolding() && grab(finger)) finger = { ...finger };
  });
  for (const type of ['pointerup', 'pointercancel']) {
    canvas.addEventListener(type, (event) => {
      if (finger?.id !== event.pointerId) return;
      finger = null;
      if (isPlaying()) kamer.send({ los: 1 });
    });
  }
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  function isHolding() {
    if (!finger || !game.rope || fallOf(game.rope.id) || fallOf(kamer.me.id)) return false;
    const spot = hangs(game.rope, game.grip, time());
    const at = toScreen(spot.x, spot.y);
    return Math.hypot(finger.x - at.x, finger.y - at.y) < 21 * field.unit;
  }

  shouts.innerHTML = `${[0, 3, 1].map((n) => `<button type="button" data-n="${n}">${both(LINES[n])}</button>`).join('')}<button type="button" data-n="stil" aria-label="Geluid / Sound">♪</button>`;
  shouts.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.n === 'stil') {
      isMuted = !isMuted;
      button.style.opacity = isMuted ? 0.45 : 1;
      button.setAttribute('aria-pressed', isMuted);
    } else if (isPlaying()) kamer.send({ zeg: Number(button.dataset.n) });
    button.blur();
  });
  addEventListener('keydown', (event) => { // 1, 2 and 3 shout, space is a scream in the dark
    if (!isPlaying() || event.repeat) return;
    const n = { 1: 0, 2: 3, 3: 1 }[event.key];
    if (n !== undefined) kamer.send({ zeg: n });
    if (event.key === ' ' && fallOf(kamer.me.id)) kamer.send({ zeg: 5 });
  });

  // ---------- drawing: small things ----------
  function burst(x, y, count, colours = ['#ffd75e', '#ff8d6b', '#b9f27c', '#8fe3ea', CREAM]) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * 7;
      const speed = 60 + Math.random() * 190;
      bits.push({ x, y, dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed - 90, size: 4 + Math.random() * 6, colour: colours[i % colours.length], left: 0.7 + Math.random() * 0.5 });
    }
  }
  function text(words, x, y, size, { colour = CREAM, max = W - 20, edge = INK, align = 'center' } = {}) {
    ctx.font = `400 ${size}px "Pixelify Sans", monospace`;
    const wide = ctx.measureText(words).width;
    if (wide > max) ctx.font = `400 ${Math.max(14, (size * max) / wide)}px "Pixelify Sans", monospace`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = Math.max(3, size * 0.15);
      ctx.strokeText(words, x, y);
    }
    ctx.fillStyle = colour;
    ctx.fillText(words, x, y);
  }
  function round(c, x, y, w, h, r, fill, line = INK, thick = 4) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = fill;
    c.fill();
    if (line) {
      c.strokeStyle = line;
      c.lineWidth = thick;
      c.stroke();
    }
  }
  function disc(c, x, y, r, fill, line, thick = 4) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
    if (line) {
      c.strokeStyle = line;
      c.lineWidth = thick;
      c.stroke();
    }
  }
  function cable(from, to, sag, thick = 5, colour = '#2b2430') {
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.bezierCurveTo(from.x, from.y + sag, to.x, to.y + sag, to.x, to.y);
    ctx.lineCap = 'round';
    ctx.strokeStyle = colour;
    ctx.lineWidth = thick;
    ctx.stroke();
  }
  function bubble(words, x, y, size = 16) {
    ctx.font = `400 ${size}px "Pixelify Sans", monospace`;
    const w = ctx.measureText(words).width + 20;
    const left = clamp(x - w / 2, 4, W - w - 4);
    round(ctx, left, y, w, size + 14, 9, 'white', INK, 3);
    ctx.beginPath();
    ctx.moveTo(x - 6, y + 1);
    ctx.lineTo(x, y - 9);
    ctx.lineTo(x + 6, y + 1);
    ctx.fillStyle = 'white';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = INK;
    ctx.fillText(words, left + w / 2, y + size / 2 + 8);
  }

  // ---------- drawing: the kitchen ----------
  function paintKitchen(c, dpr) {
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = '#2f7f79';
    c.fillRect(0, 0, W, H);
    const tile = clamp(Math.min(W, H) / 9, 40, 64);
    for (let y = field.top - tile * 4, row = 0; y < H; y += tile, row++) {
      for (let x = -tile / 2, col = 0; x < W; x += tile, col++) {
        const shade = (row * 7 + col * 13) % 5;
        c.fillStyle = ['#3b9088', '#378a83', '#409790', '#358680', '#3d938b'][shade];
        c.beginPath();
        c.roundRect(x + 2, y + 2, tile - 4, tile - 4, 5);
        c.fill();
        c.fillStyle = 'rgb(255 255 255 / 9%)';
        c.fillRect(x + 6, y + 5, tile - 12, 3);
        if ((row * 5 + col * 3) % 17 === 0) { // some tiles have a flower
          for (let i = 0; i < 5; i++) disc(c, x + tile / 2 + Math.cos(i * 1.257) * tile * 0.15, y + tile / 2 + Math.sin(i * 1.257) * tile * 0.15, tile * 0.1, '#f3a65a');
          disc(c, x + tile / 2, y + tile / 2, tile * 0.09, CREAM);
        }
      }
    }
    // The light of a lamp behind the socket
    const middle = { x: field.x + field.size / 2, y: field.y };
    const glow = c.createRadialGradient(middle.x, middle.y + field.size * 0.4, 10, middle.x, middle.y + field.size * 0.4, field.size * 0.85);
    glow.addColorStop(0, 'rgb(255 226 150 / 50%)');
    glow.addColorStop(1, 'rgb(10 30 40 / 38%)');
    c.fillStyle = glow;
    c.fillRect(0, 0, W, H);
    // The worktop with your appliance
    const { box, table } = field;
    const left = field.isTall ? 0 : box.x + 8;
    c.fillStyle = 'rgb(0 0 0 / 22%)';
    c.fillRect(left, table - 8, W, 12);
    c.fillStyle = '#c97b3f';
    c.fillRect(left, table, W, H);
    c.fillStyle = '#e09a58';
    c.fillRect(left, table, W, 12);
    c.fillStyle = 'rgb(90 40 15 / 22%)';
    for (let y = table + 24, i = 0; y < H; y += 17, i++) c.fillRect(left + ((i * 97) % 130) - 40, y, W * 0.35, 3);
    if (!field.isTall) {
      c.fillStyle = 'rgb(0 0 0 / 28%)';
      c.fillRect(left - 5, table - 2, 5, H);
    }
  }
  function drawSocket() {
    const { x, y } = toScreen(50, 5);
    const s = field.unit;
    round(ctx, x - 9 * s, y - 6 * s, 18 * s, 14 * s, 3 * s, CREAM, INK, 4);
    disc(ctx, x, y + 1 * s, 5 * s, '#e6d3a8', INK, 3);
    disc(ctx, x - 2 * s, y + s, 0.9 * s, INK);
    disc(ctx, x + 2 * s, y + s, 0.9 * s, INK);
  }

  // An appliance of about 100 wide that stands on (0, 0). power from 0 to 1 is in its face
  function drawMachine(kind, power, now, isAsleep) {
    const colour = isAsleep ? '#8d97a0' : COLOURS[kind];
    const line = INK;
    ctx.save();
    ctx.lineJoin = 'round';
    disc(ctx, 0, 0, 0.1, colour);
    ctx.fillStyle = 'rgb(0 0 0 / 25%)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 56, 7, 0, 0, 7);
    ctx.fill();
    let face = -42;
    if (kind === 0) {
      const up = 14 + power * 16;
      for (const x of [-26, 6]) round(ctx, x, -86 - up, 22, 50, 7, '#e8b266', '#8a4f1f', 4);
      round(ctx, -50, -84, 100, 80, 20, colour, line, 5);
      round(ctx, 50, -62 + (1 - power) * 20, 12, 12, 4, CREAM, line, 4);
    } else if (kind === 1) {
      ctx.beginPath();
      ctx.arc(34, -52, 30, -1.4, 1.4);
      ctx.strokeStyle = line;
      ctx.lineWidth = 12;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-44, -4);
      ctx.lineTo(-34, -92);
      ctx.lineTo(-52, -98);
      ctx.lineTo(30, -98);
      ctx.lineTo(44, -4);
      ctx.closePath();
      ctx.fillStyle = colour;
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.stroke();
      disc(ctx, 0, -104, 7, CREAM, line, 4);
      if (!isAsleep) for (let i = 0; i < 3; i++) disc(ctx, -52 - i * 9, -108 - ((now * 30 + i * 14) % 36), (3 + i * 2) * power + 0.1, 'rgb(255 255 255 / 45%)');
    } else if (kind === 2) {
      ctx.beginPath();
      ctx.moveTo(-30, -52);
      ctx.lineTo(-40, -124);
      ctx.lineTo(40, -124);
      ctx.lineTo(30, -52);
      ctx.closePath();
      ctx.fillStyle = 'rgb(225 250 240 / 65%)';
      ctx.fill();
      ctx.strokeStyle = line;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-32, -56);
      ctx.lineTo(-36, -92 + Math.sin(now * 9) * 5 * power);
      ctx.lineTo(36, -92 - Math.sin(now * 9) * 5 * power);
      ctx.lineTo(32, -56);
      ctx.fillStyle = '#ff7aa2';
      ctx.fill();
      round(ctx, -42, -134, 84, 13, 5, colour, line, 5);
      round(ctx, -44, -54, 88, 50, 12, colour, line, 5);
      face = -32;
    } else if (kind === 3) {
      round(ctx, -34, -14, 68, 12, 6, '#8a4f1f', line, 5);
      round(ctx, -6, -46, 12, 34, 3, '#8a4f1f', line, 5);
      if (power > 0.05) disc(ctx, 0, -62, 60, `rgb(255 236 150 / ${Math.round(power * 34)}%)`);
      ctx.beginPath();
      ctx.moveTo(-54, -42);
      ctx.lineTo(-28, -118);
      ctx.lineTo(28, -118);
      ctx.lineTo(54, -42);
      ctx.closePath();
      ctx.fillStyle = colour;
      ctx.fill();
      ctx.strokeStyle = line;
      ctx.lineWidth = 5;
      ctx.stroke();
      face = -72;
    } else if (kind === 4) {
      ctx.beginPath();
      ctx.moveTo(26, -72);
      ctx.lineTo(48, -118);
      ctx.strokeStyle = line;
      ctx.lineWidth = 5;
      ctx.stroke();
      disc(ctx, 48, -118, 5, CREAM, line, 4);
      round(ctx, -56, -76, 112, 72, 14, colour, line, 5);
      for (const x of [-38, 38]) {
        disc(ctx, x, -24, 11 + Math.sin(now * 12) * 1.5 * power, INK);
        disc(ctx, x, -24, 5, '#8a4f1f');
      }
      face = -46;
    } else if (kind === 5) {
      round(ctx, -30, -12, 60, 12, 6, colour, line, 5);
      round(ctx, -6, -44, 12, 34, 3, colour, line, 5);
      disc(ctx, 0, -74, 46, 'rgb(255 255 255 / 25%)', line, 5);
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.translate(0, -74);
        ctx.rotate(i * 1.571 + (isCalm ? 0.4 : now * 7 * power));
        round(ctx, 18, -10, 24, 20, 9, colour, line, 3);
        ctx.restore();
      }
      disc(ctx, 0, -74, 25, CREAM, line, 4);
      face = -76;
    } else if (kind === 6) {
      round(ctx, -8, -36, 60, 32, 9, '#d9e6e4', line, 5);
      round(ctx, -52, -70, 26, 66, 8, colour, line, 5);
      round(ctx, -52, -14, 60, 12, 6, colour, line, 5);
      round(ctx, 20, -76, 10, 48, 4, '#b8c4c2', line, 4);
      round(ctx, -54, -112, 104, 48, 22, colour, line, 5);
      face = -88;
    } else {
      round(ctx, -48, -116, 34, 112, 9, colour, line, 5);
      round(ctx, -48, -118, 96, 52, 10, colour, line, 5);
      round(ctx, -48, -16, 96, 12, 5, colour, line, 5);
      round(ctx, -8, -56, 44, 40, 8, 'rgb(230 250 250 / 70%)', line, 4);
      ctx.fillStyle = '#5b2f16';
      ctx.fillRect(-4, -36, 36, 16);
      face = -92;
    }
    // The face: wide awake, sleepy, or out
    const open = isAsleep ? 0 : clamp(power * 1.7, 0.12, 1);
    const isBlink = !isCalm && Math.sin(now * 1.3 + kind) > 0.985;
    for (const x of [-14, 14]) {
      if (open < 0.15 || isBlink) {
        ctx.fillStyle = INK;
        ctx.fillRect(x - 7, face, 14, 4);
        continue;
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(x - 12, face + 9 - 18 * open, 24, 20 * open);
      ctx.clip();
      disc(ctx, x, face, 9, 'white', INK, 3);
      disc(ctx, x + Math.sin(now * 0.8) * 3, face + 1, 4, INK);
      ctx.restore();
    }
    ctx.beginPath();
    if (power > 0.45) ctx.arc(0, face + 9, 7, 0.2, Math.PI - 0.2);
    else ctx.arc(0, face + 19, 7, Math.PI + 0.2, -0.2);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.restore();
  }

  // ---------- drawing: people ----------
  function paintAt(id, x, y, scale, pose, turn = 0) { // (x, y) is the middle of the avatar
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.scale(scale, scale);
    ctx.translate(-65, -130);
    kamer.paint(ctx, id, pose);
    ctx.restore();
  }
  // Both hands on one point, however far away it is. target: on the screen
  function reach(x, y, scale, turn, target) {
    const dx = (target.x - x) / scale;
    const dy = (target.y - y) / scale;
    const local = { x: 65 + dx * Math.cos(turn) + dy * Math.sin(turn), y: 130 - dx * Math.sin(turn) + dy * Math.cos(turn) };
    const pose = { stretch: {} };
    for (const [part, px, side] of [['rightArm', 44, -5], ['leftArm', 85, 5]]) {
      const ax = local.x + side - px;
      const ay = local.y - 88;
      pose[part] = (Math.atan2(-ax, ay) * 180) / Math.PI;
      pose.stretch[part] = Math.max(0.6, Math.hypot(ax, ay) / 78);
    }
    return pose;
  }
  function drawFriend(now) {
    const { rope } = game;
    if (!rope) return;
    const s = field.unit;
    const kind = number(rope.id);
    const home = toScreen(field.isTall ? 86 : 88, 96);
    const isGone = Boolean(fallOf(rope.id));
    const drawHome = () => {
      ctx.save();
      ctx.translate(home.x, home.y);
      ctx.scale(s * 0.19, s * 0.19);
      drawMachine(kind, isGone ? 0 : game.grip / 100, now);
      ctx.restore();
    };
    if (isGone) {
      drawHome();
      const socket = toScreen(50, 20);
      text(say(['Leeg.', 'Empty.']), socket.x, socket.y, 24);
      return;
    }
    const spot = hangs(rope, game.grip, time());
    const at = toScreen(spot.x, spot.y);
    const scale = (43 * s) / 260;
    const socket = toScreen(50, 6);
    const lean = clamp(Math.atan2(at.x - socket.x, at.y - socket.y) * -0.7, -0.7, 0.7);
    const feet = { x: at.x + Math.sin(-lean) * 110 * scale, y: at.y + Math.cos(lean) * 112 * scale };
    cable(feet, { x: home.x - 6 * s, y: home.y - 3 * s }, 9 * s, 1.5 * s);
    drawHome();
    cable({ x: at.x, y: at.y }, socket, 0, 1.1 * s); // some avatars have no hands to see
    const isBad = game.grip < 38;
    const own = kamer.move(rope.id, isBad ? 'swim' : 'idle', now * (isBad ? 1.6 : 0.5));
    const pose = reach(at.x, at.y, scale, lean, socket);
    const kick = Math.sin(now * (isBad ? 13 : 3)) * (isBad ? 34 : 9);
    Object.assign(pose, { head: clamp(own.head || 0, -25, 25), rightLeg: kick, leftLeg: -kick });
    paintAt(rope.id, at.x, at.y, scale, pose, lean);

    // The ring is the grip. Green when your hand is on him
    const isHeld = isHolding();
    const r = 20 * s;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.arc(at.x, at.y, r, 0, 7);
    ctx.strokeStyle = 'rgb(20 20 30 / 45%)';
    ctx.lineWidth = 2.6 * s;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(at.x, at.y, r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * game.grip) / 100);
    ctx.strokeStyle = isHeld ? '#b9f27c' : isBad ? '#ff6b4a' : '#ffd75e';
    ctx.lineWidth = 2 * s;
    ctx.stroke();
    if (isHeld) {
      disc(ctx, finger.x, finger.y, 5 * s, 'rgb(185 242 124 / 35%)', '#b9f27c', 3);
      return;
    }
    const pulse = isCalm ? 0 : Math.sin(now * 7) * 1.5 * s;
    const under = Math.min(at.y + r + 4 * s, H - 34);
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.arc(at.x, at.y, r - 4.5 * s + pulse, 0, 7);
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.setLineDash([]);
    bubble(say(game.hasHeld > 2 ? ['Hou mij vast!', 'Hold me!'] : ['Druk hier, en beweeg mee!', 'Press here, and move along!']), at.x, under, clamp(4.4 * s, 16, 22));
  }

  function drawOwn(now) {
    const { box, table } = field;
    const x = box.x + box.w / 2;
    const scale = Math.min(box.h * 0.0052, box.w * 0.0042, 2.1);
    const kind = number(kamer.me.id);
    const power = game.seen / 100;
    const sneeze = clock() - (game.sneeze ?? -9);
    // Your cord goes away, to somebody
    const end = { x: W - 12, y: box.y + (field.isTall ? 26 : 40) };
    cable({ x: x + 40 * scale, y: table - 6 }, end, 24, 6);
    disc(ctx, end.x - 14, end.y, 17, CREAM, INK, 3);
    text('?', end.x - 14, end.y + 1, 24, { colour: '#e4572e', edge: null });
    ctx.save();
    ctx.translate(x, table + 6);
    ctx.scale(scale * (1 + (sneeze < 0.3 ? 0.15 : 0)), scale * (sneeze < 0.3 ? 0.85 : 1 + (isCalm ? 0 : Math.sin(now * 5) * 0.012 * power)));
    drawMachine(kind, power, now);
    ctx.restore();
    // The power
    const w = Math.min(190, box.w * 0.52);
    const y = table + (field.box.y + field.box.h - table) * 0.62;
    round(ctx, x - w / 2, y - 11, w, 22, 8, '#2b2430', INK, 4);
    if (game.seen > 3) round(ctx, x - w / 2 + 3, y - 8, (w - 6) * power, 16, 5, power < 0.38 ? '#ff6b4a' : '#ffd75e', null);
    text(say([`jij: ${MACHINES[kind][0]}`, `you: ${MACHINES[kind][1]}`]), x, y, 15, { max: w - 8 });
    if (power < 0.38 && !fallOf(kamer.me.id)) {
      const top = Math.max(box.y + 16, table - 150 * scale);
      text(say(['Iemand laat jou los!', 'Somebody is dropping you!']), x, top, 22, { colour: '#ff8d6b', max: box.w - 60 });
    }
    for (const crumb of game.crumbs) drawCrumb(crumb, now);
  }
  function drawCrumb(crumb, now) {
    const { x, y } = crumbSpot(crumb);
    const r = crumbSize() * 0.5;
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) { // legs
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * r * 0.7, i * r * 0.5);
        ctx.lineTo(side * r * 1.45, i * r * 0.7 + Math.sin(now * 18 + i * 2 + side) * 4);
        ctx.stroke();
      }
    }
    ctx.beginPath();
    for (let i = 0; i < 9; i++) ctx.lineTo(Math.cos(i * 0.698) * r * (i % 2 ? 1.1 : 0.88), Math.sin(i * 0.698) * r * (i % 3 ? 1 : 0.82));
    ctx.closePath();
    ctx.fillStyle = '#e0a256';
    ctx.fill();
    ctx.stroke();
    for (const side of [-1, 1]) {
      disc(ctx, side * r * 0.33, -r * 0.15, r * 0.27, 'white', INK, 2);
      disc(ctx, side * r * 0.33, -r * 0.1, r * 0.12, INK);
    }
    ctx.restore();
    if (!game.hasTapped && crumb === game.crumbs[0]) bubble(say(['Tik mij weg!', 'Tap me away!']), x, y + r + 12, 16);
  }

  // Everybody hangs on the line. Whoever has no power is a shadow
  function drawLine(now) {
    const list = kamer.players;
    const { isTall, top } = field;
    const from = isTall ? 8 : 66;
    const to = isTall ? W - 8 : W - 200;
    const y = isTall ? 52 : 12;
    const slot = Math.min(120, (to - from) / list.length);
    const start = (from + to) / 2 - (slot * list.length) / 2;
    const hasNames = slot > 60;
    const scale = Math.min((top - y - (hasNames ? 24 : 8)) / 260, slot / 125);
    ctx.fillStyle = 'rgb(15 30 34 / 35%)';
    ctx.fillRect(0, 0, W, top);
    cable({ x: 0, y }, { x: W, y }, 8, 4, CREAM);
    const bubbles = [];
    list.forEach((player, i) => {
      const x = start + slot * (i + 0.5);
      const isOut = Boolean(fallOf(player.id));
      const swing = isCalm ? 0 : Math.sin(now * 1.4 + i * 1.7) * 0.05;
      ctx.save();
      ctx.globalAlpha = isOut ? 0.25 : player.isAway ? 0.5 : 1;
      const middle = y + 4 + 122 * scale;
      paintAt(player.id, x, middle, scale, kamer.move(player.id, 'idle', now / 2.6 + i * 0.3), swing);
      ctx.restore();
      for (const side of [-1, 1]) round(ctx, x + side * 20 * scale - 3, y - 4, 6, 14, 2, '#f0b35e', INK, 2);
      if (hasNames) text(isMe(player.id) ? say(['jij', 'you']) : player.name, x, top - 11, 15, { max: slot - 6, colour: isMe(player.id) ? '#ffd75e' : CREAM });
      if (player.isAway) text('Zzz', x, middle, 18);
      if (isOut) text('!', x, middle, 34, { colour: '#ff8d6b' });
      const said = game.says.get(player.id);
      if (said?.until > clock() && !isOut) bubbles.push([say(LINES[said.n]), x, top - 4, 16]);
    });
    return bubbles;
  }
  function drawHud() {
    const { isTall } = field;
    const left = clamp(Math.ceil(game.length - time()), 0, game.length);
    const x = W - 14;
    const isLate = left < 15;
    text(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, x, isTall ? 24 : 26, 28, { align: 'right', colour: isLate ? '#ff8d6b' : CREAM, edge: null });
    // The fuses: old ones, of porcelain
    const isFresh = clock() - (game.broke ?? -9) < 1.2;
    for (let i = 0; i < 5; i++) {
      const fx = isTall ? 76 + i * 30 : W - 156 + i * 31;
      const fy = isTall ? 24 : 66;
      const isWhole = i < game.fuses;
      const grow = isFresh && i === game.fuses ? 1.35 : 1;
      round(ctx, fx - 9 * grow, fy - 14 * grow, 18 * grow, 28 * grow, 6, isWhole ? CREAM : '#4a4048', INK, 3);
      round(ctx, fx - 5, fy - 6, 10, 12, 3, isWhole ? '#ffb52e' : '#241d24', null);
    }
    if (!isTall) text(say(['stoppen', 'fuses']), W - 94, 96, 15);
  }

  function drawFalls(now) {
    const isOut = Boolean(fallOf(kamer.me.id));
    for (const fall of game.falls) {
      const spot = fallSpot(fall);
      const scale = faller();
      const turn = isCalm ? 0.3 : (time() - fall.at) * 2.4 * (fall.seed > 3 ? 1 : -1);
      const mine = isMe(fall.id);
      if (!mine && !isOut) { // in the dark you can not catch
        disc(ctx, spot.x, spot.y, 118 * scale, 'rgb(255 141 107 / 25%)', '#ff8d6b', 4);
        ctx.beginPath(); // how long you still have
        ctx.arc(spot.x, spot.y, 118 * scale, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(1 - (time() - fall.at) / FALL, 0, 1));
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 8;
        ctx.stroke();
      }
      ctx.globalAlpha = isOut && !mine ? 0.4 : 1;
      paintAt(fall.id, spot.x, spot.y, scale, { ...kamer.move(fall.id, 'fly', now), spin: 0, x: 0, y: 0 }, turn);
      ctx.globalAlpha = 1;
      const said = game.says.get(fall.id);
      const isLoud = said?.until > clock();
      if (isOut && !isLoud) continue;
      const words = isLoud ? say(LINES[said.n]) : say(['Vang mij!', 'Catch me!']);
      const size = isLoud ? 34 : 24;
      ctx.font = `400 ${size}px "Pixelify Sans", monospace`;
      const half = ctx.measureText(words).width / 2 + 8;
      text(words, clamp(spot.x, half, W - half), clamp(spot.y - 134 * scale, 24, H), size, { colour: isLoud ? '#ff8d6b' : 'white' });
    }
    game.ghosts = game.ghosts.filter((one) => clock() - one.from < 1.5);
    for (const { id, x, y, kind, from } of game.ghosts) {
      const part = (clock() - from) / 1.5;
      ctx.save();
      ctx.globalAlpha = clamp((1 - part) * 3, 0, 1);
      paintAt(id, x, y, faller(), kamer.move(id, kind, kind === 'win' ? part * 2 : Math.min(1, part * 1.3)));
      ctx.restore();
    }
  }
  function drawBits(dt) {
    bits = bits.filter((bit) => (bit.left -= dt) > 0);
    for (const bit of bits) {
      bit.dy += 420 * dt;
      bit.x += bit.dx * dt;
      bit.y += bit.dy * dt;
      ctx.fillStyle = bit.colour;
      ctx.fillRect(bit.x, bit.y, bit.size, bit.size);
    }
  }

  // ---------- the end: who held you ----------
  function finishShow() {
    if (!shown || shown.isDone) return;
    shown.isDone = true;
    const { isWon, fuses, scores } = shown;
    const mine = scores.find((one) => isMe(one.id));
    const holders = [...new Set(mine?.by)].map(name).join(', ');
    kamer.result({
      title: isWon ? ['Het licht is nog aan!', 'The light is still on!'] : ['Alle stoppen zijn eruit.', 'All the fuses have blown.'],
      lines: [
        [`Jou hield vast: ${holders}. Zeg eens dankjewel.`, `You were held by: ${holders}. Say thank you.`],
        isWon ? [`Nog ${fuses} van de 5 stoppen heel. Dit is vriendschap. Ik weet het bijna zeker.`, `${fuses} of the 5 fuses left. This is friendship. I am almost sure.`]
          : [`Na ${shown.time} seconden was het donker. Het rook wel lekker.`, `It went dark after ${shown.time} seconds. It did smell nice.`],
      ],
      order: [...scores].sort((a, b) => b.held + b.caught * 8 - a.held - a.caught * 8).map(({ id, held, caught }) => ({ id, text: [`hield ${held} s vast, ving er ${caught}`, `held on for ${held} s, caught ${caught}`] })),
    });
  }
  function drawShow(now) {
    const t = clock() - shown.from;
    const me = kamer.me.id;
    const by = [...new Set(shown.scores.find((one) => one.id === me)?.by)];
    ctx.fillStyle = 'rgb(16 12 26 / 88%)';
    ctx.fillRect(0, 0, W, H);
    const light = ctx.createRadialGradient(W / 2, H * 0.6, 10, W / 2, H * 0.6, Math.max(W, H) * 0.55);
    light.addColorStop(0, 'rgb(255 215 94 / 45%)');
    light.addColorStop(1, 'rgb(255 215 94 / 0%)');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, W, H);
    text(say(['Wie hield jou vast?', 'Who held you?']), W / 2, H * 0.13, clamp(W * 0.075, 30, 60), { colour: '#ffd75e', max: W - 120 });
    const scale = clamp(Math.min(H * 0.0011, W * 0.0011 + 0.15), 0.4, 1.1);
    paintAt(me, W / 2, H * 0.36, scale, kamer.move(me, t > 2.2 ? 'win' : 'idle', now / 1.6));
    const slot = Math.min(150, (W - 16) / Math.max(1, by.length));
    by.forEach((id, i) => {
      const part = clamp((t - 1 - i * 0.55) / 0.9, 0, 1);
      if (!part) return;
      const x = W / 2 + (i - (by.length - 1) / 2) * slot;
      const side = i % 2 ? 1 : -1;
      const size = Math.min(scale, slot / 120);
      paintAt(id, mix(W / 2 + side * (W / 2 + 80), x, 1 - (1 - part) ** 2), H * 0.72, size, kamer.move(id, part < 1 ? 'walk' : 'win', part < 1 ? t * 2 : now / 1.5));
      if (part === 1) text(name(id), x, H * 0.72 + 150 * size, 18, { max: slot - 6 });
    });
    if (t > 2.4) text(say(['Tik om verder te gaan', 'Tap to go on']), W / 2, H - 22, 16, { edge: null });
    if (t > 8) finishShow();
  }

  // The picture on the arcade machine: ?poster, and then practise
  function drawPoster(now) {
    const people = kamer.players.map((player) => player.id).slice(0, 4);
    const s = H / 540;
    text(say(['DE STEKKER', 'YOU ARE']), W * 0.3, H * 0.34, 82 * s, { colour: '#ffd75e', max: W * 0.54 });
    text(say(['BEN JIJ', 'THE PLUG']), W * 0.3, H * 0.52, 104 * s, { colour: CREAM, max: W * 0.54 });
    text(say(['Niet loslaten.', 'Do not let go.']), W * 0.3, H * 0.68, 32 * s, { colour: '#ff8d6b' });
    let from = { x: W * 0.76, y: 40 * s };
    round(ctx, from.x - 46 * s, 8 * s, 92 * s, 60 * s, 14 * s, CREAM, INK, 5);
    disc(ctx, from.x, from.y, 22 * s, '#e6d3a8', INK, 4);
    people.slice(0, 3).forEach((id, i) => { // a chain of friends
      const scale = 0.52 * s;
      const at = { x: from.x + [-34, 58, -52][i] * s, y: from.y + 112 * s };
      const turn = [0.22, -0.34, 0.3][i];
      cable(at, from, 0, 7);
      const kick = Math.sin(now * 5 + i) * 26;
      const pose = { ...reach(at.x, at.y, scale, turn, from), rightLeg: kick, leftLeg: -kick / 2 };
      paintAt(id, at.x, at.y, scale, pose, turn);
      from = { x: at.x - Math.sin(turn) * 112 * scale, y: at.y + Math.cos(turn) * 102 * scale };
    });
    for (const [kind, x, size] of [[0, 0.12, 1], [2, 0.3, 0.8], [5, 0.47, 0.85]]) {
      ctx.save();
      ctx.translate(W * x, H - 14);
      ctx.scale(size * s, size * s);
      drawMachine(kind, 0.9, 0.4);
      ctx.restore();
    }
    if (people[3]) paintAt(people[3], W * 0.93, H * 0.8, 0.62 * s, kamer.move(people[3], 'win', now / 1.6));
  }

  // ---------- every frame ----------
  let before = clock();
  function frame() {
    requestAnimationFrame(frame);
    const now = clock();
    const dt = Math.min(0.1, now - before);
    before = now;
    ctx.drawImage(kitchen, 0, 0, W, H);
    if (!game || !kamer.me || kamer.phase === 'lobby' || kamer.phase === 'uit') {
      shouts.hidden = true;
      return;
    }
    if (isPoster) {
      drawPoster(now);
      return;
    }
    if (shown) {
      drawShow(now);
      return;
    }
    game.grip = mix(game.grip, game.real, 1 - Math.exp(-dt * 9));
    const isOut = Boolean(fallOf(kamer.me.id));
    game.seen = mix(game.seen, isOut ? 0 : game.power, 1 - Math.exp(-dt * 7));
    const isHeld = isHolding();
    if (isHeld) game.hasHeld += dt;
    if (finger && now - sent > 0.12) {
      sent = now;
      kamer.send({ x: Math.round(((finger.x - field.x) / field.unit) * 10) / 10, y: Math.round(((finger.y - field.y) / field.unit) * 10) / 10 });
    }

    drawSocket();
    drawFriend(now);
    drawOwn(now);
    const bubbles = drawLine(now);
    // Your light is your grip: it gets dark when somebody lets you go
    let dim = clamp(0.62 - game.seen / 100, 0, 0.6);
    if (dim > 0.25 && !isCalm && !isOut) dim += Math.sin(now * 23) * 0.05;
    if (isOut) dim = 0.9;
    if (dim > 0) {
      ctx.fillStyle = `rgb(10 8 24 / ${Math.round(dim * 100)}%)`;
      ctx.fillRect(0, 0, W, H);
    }
    if (isOut) {
      text(say(['Iemand liet jou los.', 'Somebody let you go.']), W / 2, H * 0.62, clamp(W * 0.06, 28, 50), { colour: '#ff8d6b' });
      text(say(['Jezelf redden kan niet.', 'You can not save yourself.']), W / 2, H * 0.62 + 44, 22);
      text(say(['Tik om te gillen!', 'Tap to scream!']), W / 2, H * 0.62 + 80, 26, { colour: '#ffd75e' });
    }
    drawHud();
    for (const one of bubbles) bubble(...one);
    if (game.banner?.until > now && !isOut) {
      const pop = isCalm ? 1 : 1 + 0.25 * Math.max(0, 1 - (now - game.banner.from) * 6);
      const y = field.isTall ? field.top + 34 : H * 0.29;
      ctx.fillStyle = 'rgb(30 16 20 / 78%)';
      ctx.fillRect(0, y - 23, W, 46);
      text(say(game.banner.words), W / 2, y, clamp(W * 0.036, 21, 34) * pop, { colour: game.banner.colour, edge: null });
    }
    drawFalls(now);
    drawBits(dt);
  }
  addEventListener('resize', measure);
  measure();
  document.fonts?.load('700 20px "Pixelify Sans"');
  frame();
})();
