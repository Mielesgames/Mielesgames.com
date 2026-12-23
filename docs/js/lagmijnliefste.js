// Lag, Mijn Liefste. The rules and the secrets are in server/src/spellen/lagmijnliefste.js, this draws and listens.
// The world is 1600 x 1000. On a phone that is held upright the whole field is turned a quarter, see place().
(function () {
  const WIDE = 1600;
  const HIGH = 1000;
  const LONGEST = 1300; // the ink of one route, the same as in the rules
  const REACH = 240; // of one push
  const TALL = 215; // an avatar, in the world
  const ROOF = 80; // free above the field, or the heads at the top disappear under the bar
  const COLORS = ['#ff6b5e', '#4fb3ff', '#ffc93c', '#7ddb6b', '#c58bff', '#ff9ad5', '#ff9a3c', '#5fe0cf'];
  // A leg behind the ear, and other things a statue cannot help
  const BENDS = [{}, { rightLeg: -95, head: -12 }, { leftLeg: -150, rightArm: 150 }, { rightLeg: 80, head: 165, leftArm: -90 }, { leftLeg: -85, rightArm: -170, leftArm: 170, head: 30 }];
  const $ = (id) => document.getElementById(id);
  const { say, both } = Kamer;
  const game = $('game');
  const canvas = $('scene');
  const ctx = canvas.getContext('2d');
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const now = () => performance.now() / 1000;
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = (value, from, to) => Math.max(from, Math.min(to, value));

  let view = { s: 1, x: 0, y: 0, isTurned: false, width: 0, height: 0 };
  let phase = 'none'; // draw, meddle or film
  let round = null; // what the server told at the start of the round
  let men = new Map(); // id: {id, x, y, a, arrow, b, n, wet, sx, sy, sa: what you see, it glides}
  let route = []; // mine, [[x, y], ...] seen from my body
  let pushes = 3;
  let tool = 'push';
  let hold = null; // what the pointer is doing
  let ends = 0; // when this phase is over
  let film = null;
  let score = new Map();
  let bits = []; // particles
  let words = []; // texts that float up
  let banner = null;
  let lawn = null; // the background, drawn once
  let isReady = false;

  const kamer = Kamer.open({
    game: 'lagmijnliefste',
    title: ['Lag, Mijn Liefste', 'Lag, My Love'],
    how: [
      ['Teken in het geheim je route naar de kroon.', 'Secretly draw your route to the crown.'],
      ['De lag bevriest iedereen: schuif, draai en knik de anderen.', 'The lag freezes everybody: push, turn and bend the others.'],
      ['Je route zit vast aan je lijf. Draait men jou, dan draait je plan mee.', 'Your route is stuck to your body. When they turn you, your plan turns too.'],
    ],
    min: 2,
    max: 8,
    bots: 4,
    onStart() {
      setPhase('draw');
      resize();
    },
    onMessage: hear,
    onPlayers: () => showScores(),
    onEnd: finish,
  });
  window.kamer = kamer;

  // ---------- sound ----------
  let audio;
  let isMuted = false;
  try { isMuted = localStorage.getItem('lag-stil') === '1'; } catch { /* no storage */ }
  function beep(from, to, long = 0.12, type = 'square', loud = 0.04, later = 0) {
    if (isMuted || !audio) return;
    const t = audio.currentTime + later;
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    tone.type = type;
    tone.frequency.setValueAtTime(from, t);
    tone.frequency.exponentialRampToValueAtTime(to, t + long);
    gain.gain.setValueAtTime(loud, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + long);
    tone.connect(gain).connect(audio.destination);
    tone.start(t);
    tone.stop(t + long);
  }
  const SOUNDS = {
    draw: () => [392, 523, 659].forEach((f, i) => beep(f, f, 0.14, 'triangle', 0.06, i * 0.11)),
    meddle: () => [330, 311, 294].forEach((f, i) => beep(f, f, 0.16, 'triangle', 0.06, i * 0.12)),
    film: () => beep(120, 900, 0.7, 'sawtooth', 0.025),
    push: () => beep(150, 90, 0.18, 'triangle', 0.09),
    crown: () => [523, 659, 784, 1047].forEach((f, i) => beep(f, f, 0.18, 'square', 0.03, i * 0.09)),
    rose: () => beep(700, 1100, 0.12, 'triangle', 0.06),
    splash: () => beep(500, 60, 0.45, 'triangle', 0.09),
    bonk: () => beep(260, 120, 0.12, 'square', 0.05),
    wall: () => beep(1400, 200, 0.16, 'sawtooth', 0.02),
  };
  addEventListener('pointerdown', () => {
    try { audio ||= new AudioContext(); audio.resume(); } catch { /* then without */ }
  }, true);
  $('mute').classList.toggle('is-off', isMuted);
  $('mute').addEventListener('click', () => {
    isMuted = !isMuted;
    $('mute').classList.toggle('is-off', isMuted);
    try { localStorage.setItem('lag-stil', isMuted ? '1' : '0'); } catch { /* no storage */ }
  });

  // ---------- the avatars, in flesh and in stone ----------
  const layers = new Map(); // id: parts
  const stones = new Map(); // id-bend: canvas of 390 x 390, the feet at (195, 330)
  function dress() {
    for (const { id, avatar } of kamer.players) {
      if (layers.has(id)) continue;
      layers.set(id, null);
      Avatar.layers(avatar).then((parts) => layers.set(id, parts)).catch(() => {});
    }
  }
  function stone(id, bend) {
    const key = `${id}-${bend}`;
    if (stones.has(key)) return stones.get(key);
    const parts = layers.get(id);
    if (!parts) return null;
    const one = document.createElement('canvas');
    one.width = one.height = 390;
    const c = one.getContext('2d');
    c.translate(130, 74);
    Avatar.paint(c, parts, { ...Avatar.move(kamer.player(id).avatar, 'idle', 0.1), ...bendOf(bend) });
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = 'rgb(176 178 202 / 58%)';
    c.fillRect(0, 0, 390, 390);
    stones.set(key, one);
    return one;
  }
  const bendOf = (b) => (b ? BENDS[1 + ((b - 1) % (BENDS.length - 1))] : {});
  const colorOf = (id) => COLORS[Math.max(0, kamer.players.findIndex((one) => one.id === id)) % COLORS.length];
  const nameOf = (id) => kamer.player(id)?.name || '?';

  // ---------- where things are ----------
  function resize() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    const [width, height] = [innerWidth, innerHeight];
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const box = $('spot').getBoundingClientRect();
    const isTurned = height > width;
    const [w, h] = isTurned ? [HIGH, WIDE] : [WIDE, HIGH];
    const s = Math.max(0.05, Math.min(box.width / w, box.height / (h + ROOF)));
    view = { s, x: box.x + (box.width - w * s) / 2, y: box.y + (box.height - (h + ROOF) * s) / 2 + ROOF * s, isTurned, width, height, dpr };
    lawn = null;
  }
  addEventListener('resize', resize);
  const place = (x, y) => (view.isTurned ? [view.x + (HIGH - y) * view.s, view.y + x * view.s] : [view.x + x * view.s, view.y + y * view.s]);
  const world = (px, py) => (view.isTurned ? [(py - view.y) / view.s, HIGH - (px - view.x) / view.s] : [(px - view.x) / view.s, (py - view.y) / view.s]);
  const angleOn = (degrees) => ((degrees + (view.isTurned ? 90 : 0)) * Math.PI) / 180; // an angle of the world on the screen

  // ---------- what the server tells ----------
  function hear(data) {
    dress();
    if (data.k === 'round') {
      round = data;
      film = null;
      hold = null;
      men = new Map(data.men.map((man) => [man.id, { ...man, sx: man.x, sy: man.y, sa: man.a }]));
      route = [];
      for (let i = 0; i < data.route.length; i += 2) route.push([data.route[i], data.route[i + 1]]);
      pushes = data.push;
      score = new Map(data.score);
      lawn = null;
      bits = [];
      words = [];
      if (data.ph !== 'film') setPhase(data.ph, data.left);
      isReady = data.ready;
    } else if (data.k === 'meddle') setPhase('meddle', data.left);
    else if (data.k === 'hurry') ends = now() + data.left;
    else if (data.k === 'push') pushes = data.n;
    else if (data.k === 'man') {
      const man = men.get(data.id);
      if (!man) return;
      Object.assign(man, data);
      const [x, y] = place(man.x, man.y);
      dust(x, y, 8, '#d9d6e8');
      SOUNDS.push();
      if (man.id === kamer.id) float(x, y - TALL * view.s, ['Hé! Afblijven!', 'Hey! Hands off!'], '#ffb4a8');
    } else if (data.k === 'film') {
      score = new Map(data.score);
      const past = data.past || 0;
      film = { ...data, start: now() - past, next: data.events.findIndex((one) => one[0] + data.first > past), gone: new Set(), roses: new Set(), shown: new Map(data.score.map(([id, points]) => [id, points])), has: null };
      if (film.next < 0) film.next = data.events.length;
      for (const [id, points] of data.gains) film.shown.set(id, film.shown.get(id) - points);
      for (const event of data.events.slice(0, film.next)) happen(event, true);
      setPhase('film', data.long);
    }
    showBar();
    showScores();
  }

  function setPhase(name, left = 0) {
    phase = name;
    game.dataset.phase = name;
    ends = now() + left;
    hold = null;
    isReady = false;
    if (!left) return;
    const TEXT = {
      draw: [`Ronde ${round.n}: teken!`, `Round ${round.n}: draw!`],
      meddle: ['LAG! Iedereen bevriest', 'LAG! Everybody freezes'],
      film: ['Verbinding hersteld!', 'Connection restored!'],
    };
    banner = { text: TEXT[name], from: now(), long: name === 'film' ? 1.1 : 1.3 };
    SOUNDS[name]();
    if (name === 'film') for (const man of men.values()) dust(...place(man.x, man.y), 10, '#b9bbd0');
  }

  function showBar() {
    if (!round) return;
    let [what, hint] = [['', ''], ['', '']];
    if (phase === 'draw') {
      what = ['Teken je geheime route', 'Draw your secret route'];
      hint = route.length ? ['Niet goed? Teken gewoon opnieuw.', 'Not right? Just draw it again.'] : ['Sleep vanaf jezelf. Kroon 3, roos 1 punt.', 'Drag from yourself. Crown 3, rose 1 point.'];
    } else if (phase === 'meddle') {
      what = pushes ? [`Plaag de anderen: nog ${pushes}×`, `Tease the others: ${pushes} left`] : ['Uw werk is gedaan, heer', 'Your work is done, sire'];
      hint = !pushes ? ['Wat hebben ze met jou gedaan?', 'What did they do to you?'] : {
        push: ['Sleep een ander standbeeld opzij.', 'Drag another statue aside.'],
        turn: ['Sleep: zijn pijl wijst naar je vinger.', 'Drag: his arrow points to your finger.'],
        bend: ['Tik op een ander: dan hinkt hij.', 'Tap somebody: then he limps.'],
      }[tool];
    } else if (film) {
      what = now() - film.start < film.long ? ['Daar gaan de plannen!', 'There go the plans!'] : film.has ? [`${nameOf(film.has)} heeft de kroon!`, `${nameOf(film.has)} has the crown!`] : ['Niemand heeft de kroon', 'Nobody has the crown'];
      hint = film.news || ['Rechtdoor de muur in? Je komt er aan de overkant uit.', 'Into the wall? You come out on the other side.'];
    }
    $('what').innerHTML = both(what);
    $('hint').innerHTML = both(hint);
    $('round').innerHTML = both([`Ronde ${round.n} van ${round.of}`, `Round ${round.n} of ${round.of}`]);
    for (const button of game.querySelectorAll('[data-tool]')) {
      button.classList.toggle('is-on', button.dataset.tool === tool);
      button.disabled = !pushes;
    }
    $('ready').disabled = isReady || (phase === 'draw' && !route.length);
  }

  function showScores() {
    const list = kamer.players;
    const box = $('scores');
    if (box.children.length !== list.length || [...box.children].some((li, i) => li.dataset.id !== String(list[i].id))) {
      box.innerHTML = list.map(({ id }) => `<li data-id="${id}" style="--mine:${colorOf(id)}"><canvas width="54" height="54"></canvas><span></span><b></b></li>`).join('');
    }
    list.forEach((one, i) => {
      const li = box.children[i];
      li.classList.toggle('is-me', one.id === kamer.id);
      li.classList.toggle('is-away', one.isAway);
      li.children[1].textContent = one.name;
      li.children[2].textContent = (film ? film.shown : score).get(one.id) || 0;
      if (li.dataset.isDrawn || !layers.get(one.id)) return;
      li.dataset.isDrawn = '1';
      const c = li.firstChild.getContext('2d');
      const lower = layers.get(one.id).find((layer) => layer.part === 'head').pivot[1] - 81; // somebody with short legs
      c.setTransform(0.62, 0, 0, 0.62, 27 - 64 * 0.62, -7 - lower * 0.62);
      Avatar.paint(c, layers.get(one.id), {});
    });
  }

  function finish(data) {
    setPhase('none');
    const [[first, best], second] = data.order;
    const isTie = second && second[1] === best;
    const lines = [];
    if (data.pushed[1]) lines.push([`Meest aan gezeten: ${nameOf(data.pushed[0])}, ${data.pushed[1]} keer.`, `Most tampered with: ${nameOf(data.pushed[0])}, ${data.pushed[1]} times.`]);
    if (data.swims[1]) lines.push([`Natste harnas: ${nameOf(data.swims[0])}, ${data.swims[1]}× in het water.`, `Wettest armour: ${nameOf(data.swims[0])}, ${data.swims[1]}× in the water.`]);
    kamer.result({
      title: isTie ? ['Gelijkspel, edele heren!', 'A tie, noble knights!'] : first === kamer.id ? ['Jij wint het toernooi!', 'You win the tournament!'] : [`${nameOf(first)} wint het toernooi!`, `${nameOf(first)} wins the tournament!`],
      lines,
      order: data.order.map(([id, points]) => ({ id, text: [`${points} ${points === 1 ? 'punt' : 'punten'}`, `${points} ${points === 1 ? 'point' : 'points'}`] })),
    });
  }

  // ---------- the pointer ----------
  const me = () => men.get(kamer.id);
  function under(px, py) { // the statue of somebody else under the finger, with some room around it
    let best = null;
    let least = Infinity;
    for (const man of men.values()) {
      const [x, y] = place(man.x, man.y);
      const [dx, dy] = [Math.abs(px - x), Math.abs(py - (y - TALL * view.s * 0.42))];
      const d = Math.hypot(dx, dy * 0.6);
      if (dx > Math.max(26, 75 * view.s) || dy > TALL * view.s * 0.7 || d > least) continue;
      least = d;
      best = man;
    }
    return best;
  }
  const inkOf = (list) => list.reduce((sum, p, i) => (i ? sum + Math.hypot(p[0] - list[i - 1][0], p[1] - list[i - 1][1]) : 0), 0);

  canvas.addEventListener('pointerdown', (event) => {
    if (hold || !me() || !event.isPrimary) return;
    const [px, py] = [event.clientX, event.clientY];
    if (phase === 'draw' && !isReady) {
      hold = { kind: 'draw', id: event.pointerId, old: route, last: [px, py] };
      route = [[0, 0]];
      draw(px, py, true);
    } else if (phase === 'meddle' && pushes > 0 && !isReady) {
      const man = under(px, py);
      if (!man) return;
      if (man.id === kamer.id) {
        float(px, py - 40, ['Van uzelf afblijven, heer!', 'Not yourself, sire!'], '#ffd964');
        return;
      }
      if (tool === 'bend') {
        act({ a: 'bend', id: man.id });
        return;
      }
      hold = { kind: tool, id: event.pointerId, man, from: [px, py], to: [px, py] };
    } else return;
    canvas.setPointerCapture?.(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (hold?.id !== event.pointerId) return;
    if (hold.kind === 'draw') draw(event.clientX, event.clientY);
    else hold.to = [event.clientX, event.clientY];
  });
  function letGo(event) {
    if (hold?.id !== event.pointerId) return;
    const { kind, man, old } = hold;
    if (kind === 'draw') {
      if (inkOf(route) < 40) route = old; // only a tap
      else kamer.send({ r: route.flat().map(Math.round) });
    } else if (kind === 'push') {
      const [x, y] = pushed();
      if (Math.hypot(x, y) > 12) act({ a: 'push', id: man.id, x, y });
    } else if (kind === 'turn') {
      const d = twisted();
      if (Math.abs(d) >= 3) act({ a: 'turn', id: man.id, d });
    }
    hold = null;
    showBar();
  }
  canvas.addEventListener('pointerup', letGo);
  canvas.addEventListener('pointercancel', () => { if (hold?.kind === 'draw') route = hold.old; hold = null; });

  function draw(px, py, isFirst) {
    const [x, y] = world(px, py);
    const { x: mx, y: my } = me();
    const to = [clamp(x, 0, WIDE) - mx, clamp(y, 0, HIGH) - my];
    const last = route.at(-1);
    const step = Math.hypot(to[0] - last[0], to[1] - last[1]);
    if (isFirst && step < 130) return; // the finger is on the avatar, the route starts at the feet
    const ink = LONGEST - inkOf(route);
    if (step < 18 || ink < 2 || route.length > 95) return;
    const part = Math.min(1, ink / step);
    route.push([last[0] + (to[0] - last[0]) * part, last[1] + (to[1] - last[1]) * part]);
  }
  function pushed() { // how far the held statue goes, in the world
    const [a, b] = [world(...hold.from), world(...hold.to)];
    const [x, y] = [b[0] - a[0], b[1] - a[1]];
    const part = Math.min(1, REACH / (Math.hypot(x, y) || 1));
    return [x * part, y * part];
  }
  function twisted() { // how many degrees
    const [x, y] = world(...hold.to);
    const { man } = hold;
    if (Math.hypot(hold.to[0] - hold.from[0], hold.to[1] - hold.from[1]) < 14) return 0;
    const to = (Math.atan2(y - man.y, x - man.x) * 180) / Math.PI;
    return ((((to - man.arrow + 180) % 360) + 360) % 360) - 180;
  }
  function act(data) {
    kamer.send(data);
    pushes -= 1; // the server tells the real number in a moment
    showBar();
  }
  function setTool(name) {
    tool = name;
    hold = null;
    showBar();
  }
  game.addEventListener('click', (event) => {
    const name = event.target.closest('[data-tool]')?.dataset.tool;
    if (name) setTool(name);
  });
  function setReady() {
    if (isReady || (phase === 'draw' ? !route.length : phase !== 'meddle')) return;
    kamer.send({ ok: 1 });
    isReady = true;
    showBar();
  }
  $('ready').addEventListener('click', setReady);
  addEventListener('keydown', (event) => {
    if (event.repeat || kamer.phase !== 'spel') return;
    if (phase === 'meddle' && ['1', '2', '3'].includes(event.key)) setTool(['push', 'turn', 'bend'][event.key - 1]);
    if (event.key === 'Enter' && event.target.tagName !== 'BUTTON') setReady();
  });

  // ---------- small things that fly around ----------
  function dust(x, y, count, color, speed = 90, up = 40) {
    if (isCalm) count = Math.ceil(count / 3);
    for (let i = 0; i < count && bits.length < 260; i++) {
      const angle = Math.random() * Math.PI * 2;
      const v = Math.random() * speed;
      bits.push({ x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - up, color, size: 2 + Math.random() * 5, life: 0.5 + Math.random() * 0.5 });
    }
  }
  function float(x, y, text, color = 'white') {
    if (words.some((one) => one.text[0] === text[0] && now() - one.from < 0.6 && Math.hypot(one.x - x, one.y - y) < 60)) return;
    words.push({ x, y, text, color, from: now() });
  }

  // Something in the film. isOld: it was before you came back, so without the noise
  function happen([, what, id, more], isOld) {
    const [x, y] = place(...whereIs(id));
    const top = y - TALL * view.s;
    const gain = (who, points) => film.shown.set(who, film.shown.get(who) + points);
    if (what === 'crown') {
      film.has = id;
      gain(id, 3);
      film.news = men.get(id).n ? ['Ondanks alles precies zoals gepland.', 'In spite of everything, just as planned.'] : ['Niemand hield hem tegen. Slordig!', 'Nobody stopped him. Sloppy!'];
      if (id === kamer.id && men.get(id).n) window.Eggs?.unlock('lagmijnliefste');
    } else if (what === 'rose') {
      film.roses.add(more);
      gain(id, 1);
    } else if (what === 'splash') {
      film.gone.add(id);
      for (const one of more) gain(one, 1);
      film.news = more.length ? [`${more.map(nameOf).slice(0, 2).join(' en ')}: 'Mijn excuses, ${nameOf(id)}!' (+1)`, `${more.map(nameOf).slice(0, 2).join(' and ')}: 'My apologies, ${nameOf(id)}!' (+1)`] : [`${nameOf(id)} deed dat helemaal zelf.`, `${nameOf(id)} did that all alone.`];
    }
    if (isOld) return;
    if (SOUNDS[what]) SOUNDS[what]();
    if (what === 'crown') {
      dust(x, top, 40, '#ffd964', 220, 120);
      float(x, top, ['KROON! +3', 'CROWN! +3'], '#ffd964');
    } else if (what === 'rose') {
      dust(x, y - 20, 12, '#ff7fa8', 120, 60);
      float(x, top, ['Roos +1', 'Rose +1'], '#ffb0c8');
    } else if (what === 'splash') {
      dust(x, y, 46, '#bdeaff', 190, 170);
      float(x, y - 50, ['PLONS!', 'SPLASH!'], '#bdeaff');
    } else if (what === 'bonk') {
      dust(x, y - 40, 14, '#fff3b0', 170, 50);
      float(x, top, ['BONK!', 'BONK!'], '#fff3b0');
    } else if (what === 'wall') {
      for (const color of ['#ff4fd8', '#4ffff0', '#ffffff']) dust(x, y - 40, 9, color, 200, 0);
      float(clamp(x, 60, view.width - 60), Math.max(120, top), ['GLITCH!', 'GLITCH!'], '#8ffff4');
    }
  }

  // ---------- the film ----------
  function whereIs(id) { // in the world, right now
    const track = film.tracks.find((one) => one[0] === id)?.[1];
    if (!track) return [0, 0];
    const last = track.length / 2 - 1;
    const t = clamp((now() - film.start - film.first) * 10, 0, last);
    const i = Math.min(last, Math.floor(t));
    const j = Math.min(last, i + 1);
    const [ax, ay, bx, by] = [track[i * 2], track[i * 2 + 1], track[j * 2], track[j * 2 + 1]];
    if (Math.abs(ax - bx) > 700 || Math.abs(ay - by) > 500) return [ax, ay, 0, 0]; // through the wall
    return [mix(ax, bx, t - i), mix(ay, by, t - i), bx - ax, by - ay];
  }

  // ---------- drawing ----------
  function makeLawn() {
    lawn = document.createElement('canvas');
    lawn.width = canvas.width;
    lawn.height = canvas.height;
    const c = lawn.getContext('2d');
    const { s, x, y, isTurned, dpr } = view;
    c.scale(dpr, dpr);
    c.fillStyle = '#2a2145';
    c.fillRect(0, 0, view.width, view.height);
    c.fillStyle = '#332953'; // the stones of the castle
    for (let row = 0; row * 26 < view.height; row++) for (let i = -1; i * 64 < view.width; i++) if ((i * 7 + row * 5) % 3) c.fillRect(i * 64 + (row % 2) * 32 + 2, row * 26 + 2, 60, 22);
    const [w, h] = isTurned ? [HIGH * s, WIDE * s] : [WIDE * s, HIGH * s];
    c.fillStyle = '#150e29';
    c.fillRect(x - 6, y - 6, w + 12, h + 12);
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.translate(x, y);
    const tile = 100 * s;
    for (let i = 0; i * tile < w; i++) for (let j = 0; j * tile < h; j++) {
      c.fillStyle = (i + j) % 2 ? '#4f9d6b' : '#479362';
      c.fillRect(i * tile, j * tile, tile + 1, tile + 1);
    }
    let seed = round.n * 97; // the same flowers for every frame
    const next = () => (seed = (seed * 16807 + 11) % 2147483647) / 2147483647;
    for (let i = 0; i < 90; i++) {
      const [fx, fy] = [next() * w, next() * h];
      c.fillStyle = i % 3 ? '#66b57f' : i % 2 ? '#fdf3c4' : '#e3c7ff';
      if (i % 3) c.fillRect(fx, fy, 2, 6);
      else c.fillRect(fx, fy, 4, 4);
    }
    // Battlements along the edge, with a shadow on the grass
    c.fillStyle = 'rgb(10 30 30 / 25%)';
    c.fillRect(0, 0, w, 30 * s);
    c.fillRect(0, 0, 14 * s, h);
    c.restore();
    c.fillStyle = '#a79ccc';
    const block = 50 * s;
    const thick = 16 * s;
    for (let i = 0; i < w / block; i += 2) for (const top of [y - thick * 0.6, y + h - thick * 0.4]) c.fillRect(x + i * block, top, block, thick);
    for (let i = 0; i < h / block; i += 2) for (const left of [x - thick * 0.6, x + w - thick * 0.4]) c.fillRect(left, y + i * block, thick, block);
    for (const pond of round.ponds) {
      const [px, py] = place(pond.x, pond.y);
      const ring = (r, color, dy = 0) => { c.fillStyle = color; c.beginPath(); c.arc(px, py + dy, Math.max(0, r * s), 0, 7); c.fill(); };
      ring(pond.r + 14, '#2f6d4c', 4 * s);
      ring(pond.r + 8, '#b8aed8');
      ring(pond.r - 4, '#6d6296');
      ring(pond.r - 8, '#2f86b8', 5 * s);
      ring(pond.r - 34, '#3b9ccf', 8 * s);
    }
  }

  function label(text, x, y, size, color = 'white', edge = '#1d1336', width = size / 4) {
    ctx.font = `600 ${size}px "Pixelify Sans", sans-serif`;
    const half = Math.min(view.width / 2, ctx.measureText(text).width / 2 + 5);
    x = clamp(x, half, view.width - half);
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = width;
    ctx.strokeStyle = edge;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  function drawCrown(x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 0.14;
    ctx.strokeStyle = '#6b4300';
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(-1, 0.6);
    for (const [px, py] of [[-1.1, -0.5], [-0.5, 0], [0, -0.85], [0.5, 0], [1.1, -0.5], [1, 0.6]]) ctx.lineTo(px, py);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.fillStyle = '#e0a100';
    ctx.fillRect(-1, 0.32, 2, 0.28);
    for (const [px, color] of [[-0.55, '#ff5d73'], [0, '#5fd0ff'], [0.55, '#ff5d73']]) {
      ctx.fillStyle = color;
      ctx.fillRect(px - 0.12, 0.34, 0.24, 0.22);
    }
    ctx.restore();
  }

  function drawRose(x, y, size) {
    ctx.strokeStyle = '#1f5b34';
    ctx.lineWidth = size * 0.22;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + size * 1.5);
    ctx.stroke();
    for (const [dx, dy, r, color] of [[0, 0, 0.85, '#8d1439'], [0, -0.05, 0.7, '#ff4f7b'], [0.12, -0.12, 0.42, '#ff8fac'], [0.1, -0.1, 0.18, '#c71f4f']]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x + dx * size, y + dy * size, r * size, 0, 7);
      ctx.fill();
    }
  }

  // My route, from where my body is now. Through the wall it goes on at the other side
  function drawRoute(man) {
    if (route.length < 2) return;
    const turn = (man.sa * Math.PI) / 180;
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const points = route.map(([x, y]) => [man.sx + x * cos - y * sin, man.sy + x * sin + y * cos]);
    const { s } = view;
    ctx.save();
    ctx.beginPath();
    const [w, h] = view.isTurned ? [HIGH, WIDE] : [WIDE, HIGH];
    ctx.rect(view.x, view.y, w * s, h * s);
    ctx.clip();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const boxes = new Set(points.map(([x, y]) => `${Math.floor(x / WIDE)},${Math.floor(y / HIGH)}`));
    for (const [width, color, isDash] of [[20, 'rgb(29 19 54 / 65%)', false], [10, '#ffe27a', true]]) {
      ctx.lineWidth = width * s + 1;
      ctx.strokeStyle = color;
      ctx.setLineDash(isDash ? [26 * s, 22 * s] : []);
      ctx.lineDashOffset = isCalm ? 0 : -now() * 60 * s;
      for (const box of boxes) {
        const [bx, by] = box.split(',').map(Number);
        ctx.beginPath();
        for (const [x, y] of points) ctx.lineTo(...place(x - bx * WIDE, y - by * HIGH));
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    const [end, before] = [points.at(-1), points.at(-2)];
    const inside = [((end[0] % WIDE) + WIDE) % WIDE, ((end[1] % HIGH) + HIGH) % HIGH];
    arrow(...place(...inside), angleOn((Math.atan2(end[1] - before[1], end[0] - before[0]) * 180) / Math.PI), 34 * s, '#ffe27a');
    ctx.restore();
  }

  function arrow(x, y, angle, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(size, 0);
    ctx.lineTo(-size * 0.5, -size * 0.75);
    ctx.lineTo(-size * 0.2, 0);
    ctx.lineTo(-size * 0.5, size * 0.75);
    ctx.closePath();
    ctx.lineWidth = Math.max(2, size * 0.25);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1d1336';
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function drawStatue(man, t) {
    let [wx, wy, degrees] = [man.sx, man.sy, man.arrow - man.a + man.sa];
    const isHeld = hold?.man === man;
    if (isHeld && hold.kind === 'push') {
      const [dx, dy] = pushed();
      const [cx, cy] = place(man.x, man.y);
      ctx.strokeStyle = 'rgb(255 255 255 / 55%)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy, REACH * view.s, 0, 7);
      ctx.stroke();
      ctx.setLineDash([]);
      [wx, wy] = [man.x + dx, man.y + dy];
    } else if (isHeld) degrees += twisted();
    const [x, y] = place(wx, wy);
    const { s } = view;
    const color = colorOf(man.id);
    const isMine = man.id === kamer.id;
    ctx.fillStyle = 'rgb(10 30 30 / 35%)';
    ctx.beginPath();
    ctx.ellipse(x + 8 * s, y + 12 * s, 62 * s, 32 * s, 0, 0, 7);
    ctx.fill();
    for (const [dy, fill] of [[8, '#6d6296'], [0, isMine ? '#ffe27a' : '#cfc8e6']]) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.ellipse(x, y + dy * s, 54 * s, 27 * s, 0, 0, 7);
      ctx.fill();
    }
    const angle = angleOn(degrees);
    const picture = stone(man.id, man.b);
    const size = (TALL / 260) * s;
    if (picture) {
      const isLeft = Math.cos(angle) < -0.05;
      ctx.save();
      ctx.translate(x, y);
      if (isHeld && !isCalm) ctx.rotate(Math.sin(t * 22) * 0.04);
      ctx.scale(isLeft ? -size : size, size);
      ctx.drawImage(picture, -195, -326);
      ctx.restore();
    }
    arrow(x + Math.cos(angle) * 78 * s, y + Math.sin(angle) * 64 * s, angle, 26 * s, color); // on top, or it hides behind him
    if (man.wet) { // still leaking from the round before
      ctx.fillStyle = '#9fdcff';
      for (let i = 0; i < 5; i++) {
        const part = (t * 0.9 + i / 5) % 1;
        ctx.fillRect(x + (i - 2) * 20 * s, y - (1 - part) * 150 * s, 3, 7);
      }
    }
    if (man.n) label('!'.repeat(Math.min(3, man.n)), x + 50 * s, y - TALL * s * 0.8, 22, '#ffb35c');
    if (kamer.player(man.id)?.isAway) label('Zzz', x, y - TALL * s, 18, '#d5cbee');
    label(isMine ? say(['JIJ', 'YOU']) : nameOf(man.id), x, y + 50 * s + 6, 15, isMine ? '#ffe27a' : 'white');
  }

  function drawRunner(man, t) {
    const passed = t - film.start - film.first;
    if (passed < 0 && t - film.start < 0.7) return drawStatue(man, t);
    const [wx, wy, vx, vy] = whereIs(man.id);
    const [x, y] = place(wx, wy);
    const { s } = view;
    const isGone = film.gone.has(man.id);
    const speed = Math.hypot(vx || 0, vy || 0);
    const side = view.isTurned ? -vy : vx;
    if (Math.abs(side) > 2) man.isLeft = side < 0;
    man.steps = (man.steps || 0) + speed * man.dt * 0.055;
    const isOver = t - film.start > film.long;
    const { avatar } = kamer.player(man.id) || {};
    if (!avatar || !layers.get(man.id)) return undefined;
    let pose;
    let dive = 0;
    if (isGone) {
      man.sunk ??= t;
      dive = Math.min(1, (t - man.sunk) * 2);
      pose = Avatar.move(avatar, 'swim', t * 0.8);
    } else if (speed > 2) pose = Avatar.move(avatar, 'walk', man.steps);
    else pose = Avatar.move(avatar, isOver && film.has === man.id ? 'win' : 'idle', t * 0.7);
    if (man.b && !isGone) { // the bent leg stays bent, so he limps
      const isOdd = Math.sin(man.steps * Math.PI * 2);
      pose = { ...pose, ...bendOf(man.b), body: (pose.body || 0) + (speed > 2 ? isOdd * 16 : 5), y: (pose.y || 0) - (speed > 2 ? Math.abs(isOdd) * 22 : 0) };
    }
    if (!isGone) {
      ctx.fillStyle = 'rgb(10 30 30 / 35%)';
      ctx.beginPath();
      ctx.ellipse(x, y + 4 * s, 52 * s, 22 * s, 0, 0, 7);
      ctx.fill();
      ctx.strokeStyle = colorOf(man.id);
      ctx.lineWidth = 6 * s;
      ctx.stroke();
      if (speed > 2 && Math.random() < man.dt * 12) dust(x, y, 1, '#cfe8b8', 30, 14);
    }
    const size = (TALL / 260) * s;
    ctx.save();
    if (isGone) { // only what is above the water
      ctx.beginPath();
      ctx.rect(x - 200 * s, y - 300 * s, 400 * s, 300 * s + 24 * s);
      ctx.clip();
    }
    ctx.translate(x, y + dive * 60 * s);
    ctx.scale(man.isLeft ? -size : size, size);
    ctx.translate(-65, -252);
    Avatar.paint(ctx, layers.get(man.id), pose);
    ctx.restore();
    if (isGone) {
      ctx.strokeStyle = 'rgb(210 240 255 / 80%)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y + 22 * s, (58 + Math.sin(t * 4) * 8) * s, 14 * s, 0, 0, 7);
      ctx.stroke();
    }
    if (film.has === man.id) drawCrown(x, y + dive * 40 * s - (TALL + 26) * s, 26 * s);
    label(man.id === kamer.id ? say(['JIJ', 'YOU']) : nameOf(man.id), x, y + 44 * s + 6, 15, man.id === kamer.id ? '#ffe27a' : 'white');
    return undefined;
  }

  let before = now();
  function frame() {
    requestAnimationFrame(frame);
    if (phase === 'none' || !round) return;
    const t = now();
    const dt = Math.min(0.1, t - before);
    before = t;
    if (!lawn) makeLawn();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(lawn, 0, 0);
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    const { s } = view;

    for (const pond of round.ponds) { // light on the water
      const [x, y] = place(pond.x, pond.y);
      ctx.strokeStyle = 'rgb(255 255 255 / 45%)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const w = pond.r * (0.25 + 0.1 * Math.sin(t * 1.4 + i * 2)) * s;
        const [dx, dy] = [Math.sin(i * 2.4 + 1) * pond.r * 0.4 * s, (i - 1) * pond.r * 0.42 * s];
        ctx.beginPath();
        ctx.moveTo(x + dx - w, y + dy);
        ctx.lineTo(x + dx + w, y + dy);
        ctx.stroke();
      }
    }
    if (film) while (film.next < film.events.length && t - film.start - film.first >= film.events[film.next][0]) {
      happen(film.events[film.next]);
      film.next += 1;
      showBar();
      showScores();
    }
    if (film && !film.isOver && t - film.start > film.long) {
      film.isOver = true;
      showBar();
    }
    round.roses.forEach((rose, i) => { if (!film?.roses.has(i)) drawRose(...place(rose.x, rose.y), 24 * s); });
    if (!film?.has) {
      const [x, y] = place(round.crown.x, round.crown.y);
      const up = isCalm ? 0 : Math.sin(t * 3) * 8 * s;
      ctx.fillStyle = 'rgb(255 226 122 / 28%)';
      ctx.beginPath();
      ctx.arc(x, y, (62 + Math.sin(t * 3) * 5) * s, 0, 7);
      ctx.fill();
      drawCrown(x, y - 8 * s + up, 42 * s);
    }

    const all = [...men.values()];
    for (const man of all) {
      const part = 1 - Math.exp(-dt * 9);
      man.sx = mix(man.sx, man.x, part);
      man.sy = mix(man.sy, man.y, part);
      man.sa = mix(man.sa, man.a, part);
      man.dt = dt;
      const [wx, wy] = film ? whereIs(man.id) : [man.sx, man.sy];
      man.screenY = place(wx, wy)[1];
    }
    all.sort((a, b) => a.screenY - b.screenY);
    if (!film && me()) drawRoute(me());
    for (const man of all) (film ? drawRunner : drawStatue)(man, t);
    if (phase === 'draw' && me() && !route.length) { // where to start
      const [x, y] = place(me().x, me().y);
      const angle = angleOn(me().arrow);
      const part = isCalm ? 0.5 : (t * 0.8) % 1;
      ctx.globalAlpha = 1 - part * 0.7;
      arrow(x + Math.cos(angle) * (90 + part * 170) * s, y + Math.sin(angle) * (90 + part * 170) * s, angle, 40 * s, '#ffffff');
      ctx.globalAlpha = 1;
    }
    if (hold?.kind === 'draw' && inkOf(route) > LONGEST - 5) label(say(['Inkt op!', 'Out of ink!']), ...hold.last, 18, '#ffb4a8');

    for (const bit of bits) {
      bit.life -= dt;
      bit.vy += 320 * dt;
      bit.x += bit.vx * dt;
      bit.y += bit.vy * dt;
      ctx.globalAlpha = clamp(bit.life * 2, 0, 1);
      ctx.fillStyle = bit.color;
      ctx.fillRect(bit.x, bit.y, bit.size, bit.size);
    }
    ctx.globalAlpha = 1;
    bits = bits.filter((bit) => bit.life > 0);
    words = words.filter((word) => t - word.from < 1.5);
    for (const word of words) {
      const part = (t - word.from) / 1.5;
      ctx.globalAlpha = Math.min(1, (1 - part) * 3);
      label(say(word.text), word.x, Math.max(100, word.y) - part * 34, 22, word.color);
      ctx.globalAlpha = 1;
    }
    if (banner) drawBanner(t);

    const left = Math.max(0, Math.ceil(ends - t));
    const text = phase === 'film' ? '' : String(left);
    if ($('clock').textContent !== text) {
      $('clock').textContent = text;
      $('clock').classList.toggle('is-late', left <= 3);
      showScores(); // the pictures may be there by now
    }
  }

  // The name of the phase, with a broken signal
  function drawBanner(t) {
    const part = (t - banner.from) / banner.long;
    if (part >= 1) {
      banner = null;
      return;
    }
    const size = Math.min(54, view.width / 14);
    const y = view.height / 2;
    ctx.globalAlpha = Math.min(1, (1 - part) * 4);
    ctx.fillStyle = 'rgb(29 19 54 / 82%)';
    ctx.fillRect(0, y - size * 1.15, view.width, size * 1.9);
    glitch(say(banner.text), view.width / 2, y + size * 0.15, size, isCalm ? 0 : (1 - part) * size * 0.12);
    ctx.globalAlpha = 1;
  }
  function glitch(text, x, y, size, off) {
    label(text, x - off, y, size, '#4ffff0', '#1d1336');
    label(text, x + off, y + off / 2, size, '#ff4fd8', 'transparent');
    label(text, x, y, size, '#ffffff', 'transparent');
  }

  // ---------- the picture on the arcade machine: ?poster ----------
  async function poster() {
    document.querySelector('.lobby').hidden = true;
    document.querySelector('.lobby').style.display = 'none';
    const wear = (skin, moves, ...items) => Avatar.clean({ skin, moves, parts: Object.fromEntries(['head', 'torso', 'rightArm', 'leftArm', 'rightLeg', 'leftLeg'].map((part, i) => [part, { item: items[i][0], color: items[i][1] }])) });
    const same = (item, color) => Array(6).fill([item, color]);
    const cast = [
      [wear('#eecf98', { walk: 'huppel' }, ['Doos'], ['Template', '#c0392b'], ['Template', '#c0392b'], ['Template', '#c0392b'], ['Kip'], ['Kip']), 110, 480, 1.05, { rightLeg: -95, head: -12 }, true],
      [wear('#d8a777', {}, ...same('Boer Harm')), 310, 505, 1.1, { leftLeg: -150, rightArm: 150 }, true],
      [wear('#eecf98', { win: 'juichen' }, ...same('Kip')), 500, 512, 1.15, { rightArm: 148, leftArm: -148, rightLeg: 14, leftLeg: -14 }, false],
      [wear('#8a5530', {}, ...same('Template', '#2e86de')), 675, 505, 1.1, { rightLeg: 80, head: 165, leftArm: -90 }, true],
      [wear('#f4daaa', {}, ...same('Toaf')), 835, 480, 1.05, { leftLeg: -85, rightArm: -170, leftArm: 170, head: 30 }, true],
    ];
    await document.fonts.load('600 40px "Pixelify Sans"');
    round = { n: 3, ponds: [], roses: [], crown: { x: 0, y: 0 } };
    game.style.display = 'none';
    document.querySelector('.quit').style.display = 'none';
    document.body.append(canvas);
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%';
    Object.assign(canvas, { width: 960, height: 540 });
    view = { s: 0.6, x: 0, y: 235, isTurned: false, width: 960, height: 540, dpr: 1 };
    makeLawn();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(lawn, 0, 0);
    for (const [avatar, x, y, size, pose, isStone] of cast) {
      const one = document.createElement('canvas');
      one.width = one.height = 600;
      const c = one.getContext('2d');
      c.translate(235, 240);
      Avatar.paint(c, await Avatar.layers(avatar), pose);
      if (isStone) {
        c.globalCompositeOperation = 'source-atop';
        c.fillStyle = 'rgb(176 178 202 / 58%)';
        c.fillRect(-300, -300, 900, 900);
      }
      for (const [dy, color] of [[10, '#574c80'], [0, isStone ? '#cfc8e6' : '#ffe27a']]) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(x, y + dy, 76, 22, 0, 0, 7);
        ctx.fill();
      }
      ctx.drawImage(one, x - 300 * size, y - 492 * size, 600 * size, 600 * size);
      if (!isStone) drawCrown(x, y - 292, 30);
    }
    const [top, bottom] = say(['Lag,|Mijn Liefste', 'Lag,|My Love']).split('|');
    glitch(`${top} ${bottom}`, 480, 118, 104, 6);
    label(say(['een steekspel met slechte verbinding', 'a joust with a bad connection']), 480, 166, 30, '#ffe27a');
  }

  if (new URLSearchParams(location.search).has('poster')) poster();
  else frame();
}());
