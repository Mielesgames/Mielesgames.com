// Tante Aan Een Touwtje. The avatars sleep in heavy armchairs on wheels, and every player is a small nephew with an elastic.
// Each player has a secret task: this sleeper has to stand still on that rug. A hard bump wakes a sleeper up, and then he walks
// back to his own place with everybody who is still hooked on. You can never pull your own avatar, only turn over in your sleep.
//
// The server moves everything. To the players:
//   {t: 'b', w, h, r, rug, pot, soups, rugs, homes, sleepers: [[id, colour]], round, sleep}   the square, once
//   {t: 's', c, a, n}      10 times a second. c: seconds left, a: [id, x, y, vx, vy, state, how far, snore], n: [id, x, y, hook, state]
//   {t: 'o', who, rug}     your secret task, only to you      {t: 'z', wait}   seconds until you can turn over, only to you
//   {t: 'p', points}       {id: points}                       {t: 'e', k, ...}  something happened: punt, wakker, om, haak, bons, knap
// From a player: {m: [x, y]} where to run, -100 to 100   {h: id} hook on (or -1: let go)   {o: 1} turn over
const WIDTH = 1500;
const HEIGHT = 1050;
const ROUND = 165; // seconds
const WAIT = 3.5; // everybody reads the task first
const R = 42; // of a chair
const SMALL = 15; // of a nephew
const RUG = 82;
const POT = { x: 750, y: 525, r: 98 };
const SOUPS = [{ x: 520, y: 640, r: 78 }, { x: 985, y: 400, r: 78 }];
const RUGS = [[180, 190], [1320, 190], [180, 860], [1320, 860], [750, 130]];
const HOMES = [[470, 300], [1030, 780], [1030, 210], [470, 860], [390, 510], [1120, 520], [750, 900], [750, 325], [1290, 520]];
const AUNT = 0; // the real aunt. The numbers of players start at 1

const RUN = 265; // how fast a nephew runs
const PULL = 1000; // how strong he is
const REST = 75; // the elastic, when it does nothing
const REACH = 125; // from how far you can hook on
const WAKES = [115, 165, 225]; // how hard the bump has to be, for a light, normal and deep sleeper
const SLEEP = 14; // seconds between two times turning over
const [SLEEPS, FALLS, WALKS] = [0, 1, 2];

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v, low, high) => Math.min(high, Math.max(low, v));

// Where to go to get from a to b without walking into the pot of soup
function around(a, b, space) {
  const length = far(a, b) || 1;
  const [dx, dy] = [(b.x - a.x) / length, (b.y - a.y) / length];
  const along = (POT.x - a.x) * dx + (POT.y - a.y) * dy;
  const side = (POT.x - a.x) * -dy + (POT.y - a.y) * dx;
  if (along < 0 || along > length || Math.abs(side) > space) return b;
  const turn = side > 0 ? -1 : 1;
  return { x: POT.x - dy * turn * (space + 30), y: POT.y + dx * turn * (space + 30) };
}

const sleeperOf = (room, id) => room.state.sleepers.find((one) => one.id === id);
const nephewOf = (room, id) => room.state.nephews.find((one) => one.id === id);

function giveTask(room, nephew) {
  const options = [];
  for (const sleeper of room.state.sleepers) {
    if (sleeper.id === nephew.id) continue;
    RUGS.forEach(([x, y], rug) => { if (far(sleeper, { x, y }) > 330) options.push({ who: sleeper.id, rug }); });
  }
  // Somebody else than the last time. Now and then two nephews want the same sleeper on another rug, but not all the time
  const isTaken = (who) => room.state.nephews.some((one) => one !== nephew && one.task?.who === who);
  const other = options.filter((one) => one.who !== nephew.task?.who);
  const free = (other.length ? other : options).filter((one) => !isTaken(one.who));
  nephew.task = pick(free.length && Math.random() < 0.75 ? free : other.length ? other : options);
  tellTask(room, nephew);
}
function tellTask(room, nephew) {
  const player = room.players.find((one) => one.id === nephew.id);
  if (player && nephew.task) room.send(player, { t: 'o', ...nephew.task });
}
const tellPoints = (room, player) => {
  const data = { t: 'p', points: Object.fromEntries(room.state.nephews.map((one) => [one.id, one.points])) };
  if (player) room.send(player, data);
  else room.all(data);
};
const square = (room) => ({
  t: 'b', w: WIDTH, h: HEIGHT, r: R, rug: RUG, pot: POT, soups: SOUPS, rugs: RUGS, round: ROUND, sleep: SLEEP, reach: REACH,
  homes: room.state.sleepers.map((one) => one.home), sleepers: room.state.sleepers.map((one) => [one.id, one.colour]),
});

function letGo(room, sleeper, kick = 0) {
  for (const nephew of room.state.nephews) {
    if (nephew.hook !== sleeper.id) continue;
    nephew.hook = -1;
    if (!kick) continue;
    const d = far(nephew, sleeper) || 1;
    nephew.vx = ((nephew.x - sleeper.x) / d) * kick;
    nephew.vy = ((nephew.y - sleeper.y) / d) * kick;
    nephew.tumble = 1.1;
  }
}

function wake(room, sleeper) {
  Object.assign(sleeper, { state: FALLS, since: 0, still: 0, vx: sleeper.vx * 0.2, vy: sleeper.vy * 0.2, woken: sleeper.woken + 1 });
  room.all({ t: 'e', k: 'wakker', a: sleeper.id });
}

function turnOver(room, nephew) {
  const sleeper = sleeperOf(room, nephew.id);
  if (nephew.cool > 0 || room.state.wait > 0 || sleeper.state !== SLEEPS) return false;
  nephew.cool = SLEEP;
  // Away from the ones who pull. Nobody pulls: any way will do
  let [x, y] = [0, 0];
  for (const one of room.state.nephews) if (one.hook === sleeper.id) { x += sleeper.x - one.x; y += sleeper.y - one.y; }
  const angle = (x || y ? Math.atan2(y, x) : Math.random() * 7) + (Math.random() - 0.5);
  sleeper.vx = Math.cos(angle) * 300;
  sleeper.vy = Math.sin(angle) * 300;
  sleeper.still = 0;
  letGo(room, sleeper, 330);
  room.all({ t: 'e', k: 'om', a: sleeper.id });
  const player = room.players.find((one) => one.id === nephew.id);
  if (player) room.send(player, { t: 'z', wait: SLEEP });
  return true;
}

// Two nephews who pull in opposite directions get nowhere, until the elastic breaks
function snap(room, nephew, dt) {
  const sleeper = nephew.hook >= 0 && sleeperOf(room, nephew.hook);
  const isStuck = sleeper && far(sleeper, nephew) > REST + 45 && Math.hypot(sleeper.vx, sleeper.vy) < 40;
  nephew.stuck = isStuck ? nephew.stuck + dt : 0;
  if (nephew.stuck < 3) return;
  const d = far(sleeper, nephew);
  Object.assign(nephew, { stuck: 0, hook: -1, tumble: 1.4, vx: ((nephew.x - sleeper.x) / d) * 420, vy: ((nephew.y - sleeper.y) / d) * 420 });
  room.all({ t: 'e', k: 'knap', n: nephew.id });
}

function hookOn(room, nephew, id) {
  const sleeper = sleeperOf(room, id);
  if (!sleeper || id === nephew.id || nephew.tumble > 0 || room.state.wait > 0 || far(sleeper, nephew) > REACH) return;
  if (nephew.hook === id) return;
  nephew.hook = id;
  room.all({ t: 'e', k: 'haak', a: id, n: nephew.id });
}

// ---------- the computer players: they pull well enough, brake too late and doze off ----------
function think(room, nephew, dt) {
  const { state } = room;
  const own = sleeperOf(room, nephew.id);
  nephew.nap -= dt;
  nephew.slip -= dt;
  if (nephew.slip < 0) { // a mistake now and then
    nephew.slip = 7 + Math.random() * 9;
    if (Math.random() < 0.45) nephew.nap = 1 + Math.random();
    else if (Math.random() < 0.5) nephew.wild = !nephew.wild;
  }
  // Turning over, when they almost have him on a rug
  const isPulled = state.nephews.some((one) => one.hook === own.id);
  if (isPulled && nephew.cool <= 0 && RUGS.some(([x, y]) => far(own, { x, y }) < 230) && Math.random() < dt * 0.35) turnOver(room, nephew);
  if (nephew.nap > 0 || !nephew.task) return void (nephew.mx = nephew.my = 0);

  const sleeper = sleeperOf(room, nephew.task.who);
  const run = (spot, speed = 1) => {
    const [dx, dy] = [spot.x - nephew.x, spot.y - nephew.y];
    const d = Math.hypot(dx, dy) || 1;
    const power = Math.min(1, d / 40) * speed;
    nephew.mx = (dx / d) * power;
    nephew.my = (dy / d) * power;
  };
  if (nephew.hook !== sleeper.id) {
    nephew.hook = -1;
    if (far(sleeper, nephew) < REACH - 25) hookOn(room, nephew, sleeper.id);
    else run(around(nephew, sleeper, POT.r + 25), nephew.skill);
    return;
  }
  const [x, y] = RUGS[nephew.task.rug];
  const goal = around(sleeper, { x, y }, POT.r + R + 25);
  const d = far(sleeper, goal) || 1;
  const isLast = goal.x === x && goal.y === y;
  const speed = isLast ? Math.min(nephew.wild ? 330 : 185, d * (nephew.wild ? 1.8 : 0.85)) : 170;
  // Pull towards the speed the chair should have: that is also how they brake
  const px = ((goal.x - sleeper.x) / d) * speed - sleeper.vx;
  const py = ((goal.y - sleeper.y) / d) * speed - sleeper.vy;
  const p = Math.hypot(px, py);
  if (d < 40 && p < 30) return void (nephew.mx = nephew.my = 0);
  run({ x: sleeper.x + (px / p) * 200, y: sleeper.y + (py / p) * 200 }, clamp(p / 60, 0.3, 1) * nephew.skill);
}

// ---------- moving, in small steps ----------
function step(room, dt) {
  const { sleepers, nephews } = room.state;
  for (const n of nephews) {
    n.tumble = Math.max(0, n.tumble - dt);
    n.safe -= dt;
    const canRun = n.tumble <= 0;
    let ax = canRun ? (n.mx * RUN - n.vx) * 9 : -n.vx * 1.6;
    let ay = canRun ? (n.my * RUN - n.vy) * 9 : -n.vy * 1.6;
    const power = Math.hypot(ax, ay);
    if (power > PULL) { ax *= PULL / power; ay *= PULL / power; }
    const s = n.hook >= 0 && sleeperOf(room, n.hook);
    if (s) {
      const d = far(n, s) || 1;
      const [dx, dy] = [(s.x - n.x) / d, (s.y - n.y) / d];
      const long = Math.max(0, d - REST);
      const apart = (s.vx - n.vx) * dx + (s.vy - n.vy) * dy;
      const force = long ? Math.max(0, long * 9 + Math.max(0, long - 170) * 30 + apart * 1.5) : 0;
      ax += dx * force;
      ay += dy * force;
      if (s.state === SLEEPS) { s.vx -= (dx * force * dt) / s.mass; s.vy -= (dy * force * dt) / s.mass; }
    }
    n.vx += ax * dt;
    n.vy += ay * dt;
    n.x += n.vx * dt;
    n.y += n.vy * dt;
  }

  for (const s of sleepers) {
    s.since += dt;
    s.calm -= dt;
    if (s.state === FALLS) {
      s.vx *= 1 - 3 * dt;
      s.vy *= 1 - 3 * dt;
      if (s.since > 1.3) Object.assign(s, { state: WALKS, since: 0 });
    } else if (s.state === WALKS) {
      const home = { x: s.home[0], y: s.home[1] };
      const d = far(s, home);
      if (d < 14 || s.since > 9) {
        Object.assign(s, { state: SLEEPS, since: 0, vx: 0, vy: 0, calm: 2, snore: Math.floor(Math.random() * 3) });
        letGo(room, s);
      } else {
        const to = around(s, home, POT.r + R + 6);
        const long = far(s, to) || 1;
        s.vx = ((to.x - s.x) / long) * 185;
        s.vy = ((to.y - s.y) / long) * 185;
      }
    } else {
      const isOnRug = RUGS.some(([x, y]) => far(s, { x, y }) < RUG);
      const slow = isOnRug ? 2.6 : SOUPS.some((soup) => far(s, soup) < soup.r) ? 0.05 : 0.55; // wool brakes, soup does not
      s.vx *= 1 - slow * dt;
      s.vy *= 1 - slow * dt;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.way += Math.hypot(s.vx, s.vy) * dt;
  }

  // Bumps. A bump that is hard enough wakes a sleeper
  const bump = (s, speed) => {
    if (speed > 90) room.state.thud = Math.max(room.state.thud, speed);
    if (s.state === SLEEPS && s.calm <= 0 && speed > WAKES[s.snore]) wake(room, s);
  };
  for (const s of sleepers) {
    const wall = (axis, limit, isLow) => {
      if (isLow ? s[axis] >= limit : s[axis] <= limit) return;
      s[axis] = limit;
      const v = `v${axis}`;
      const speed = Math.abs(s[v]);
      if (isLow === s[v] < 0) s[v] *= -0.6;
      bump(s, speed);
    };
    wall('x', R, true);
    wall('x', WIDTH - R, false);
    wall('y', R, true);
    wall('y', HEIGHT - R, false);
    const d = far(s, POT) || 1;
    if (d < POT.r + R) {
      const [nx, ny] = [(s.x - POT.x) / d, (s.y - POT.y) / d];
      const into = -(s.vx * nx + s.vy * ny);
      s.x = POT.x + nx * (POT.r + R);
      s.y = POT.y + ny * (POT.r + R);
      if (into > 0) {
        s.vx += nx * into * 1.7;
        s.vy += ny * into * 1.7;
        bump(s, into);
      }
    }
  }
  for (let i = 0; i < sleepers.length; i++) for (let j = i + 1; j < sleepers.length; j++) {
    const [a, b] = [sleepers[i], sleepers[j]];
    const d = far(a, b) || 1;
    if (d >= R * 2) continue;
    const [nx, ny] = [(b.x - a.x) / d, (b.y - a.y) / d];
    // Somebody who walks home angry goes straight through everybody
    const [ma, mb] = [a.state === WALKS ? 1e6 : a.mass, b.state === WALKS ? 1e6 : b.mass];
    const over = R * 2 - d;
    a.x -= (nx * over * mb) / (ma + mb);
    a.y -= (ny * over * mb) / (ma + mb);
    b.x += (nx * over * ma) / (ma + mb);
    b.y += (ny * over * ma) / (ma + mb);
    const into = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (into <= 0) continue;
    const push = (1.7 * into) / (1 / ma + 1 / mb);
    a.vx -= (push / ma) * nx;
    a.vy -= (push / ma) * ny;
    b.vx += (push / mb) * nx;
    b.vy += (push / mb) * ny;
    if (a.state === WALKS || b.state === WALKS) continue;
    bump(a, into);
    bump(b, into);
  }
  for (const n of nephews) {
    for (const s of sleepers) {
      const d = far(n, s) || 1;
      if (d >= R + SMALL) continue;
      const [nx, ny] = [(n.x - s.x) / d, (n.y - s.y) / d];
      n.x = s.x + nx * (R + SMALL);
      n.y = s.y + ny * (R + SMALL);
      const hit = s.vx * nx + s.vy * ny;
      if (hit > 150 && n.safe <= 0) { // bowled over
        Object.assign(n, { tumble: 0.9, safe: 3, vx: s.vx + nx * 190, vy: s.vy + ny * 190 });
        room.all({ t: 'e', k: 'bons', n: n.id });
      }
    }
    const d = far(n, POT) || 1;
    if (d < POT.r + SMALL) {
      n.x = POT.x + ((n.x - POT.x) / d) * (POT.r + SMALL);
      n.y = POT.y + ((n.y - POT.y) / d) * (POT.r + SMALL);
    }
    n.x = clamp(n.x, SMALL, WIDTH - SMALL);
    n.y = clamp(n.y, SMALL, HEIGHT - SMALL);
  }
}

// A sleeper who stands still on a rug: everybody with that task gets the point, whoever did the pulling
function park(room, dt) {
  for (const s of room.state.sleepers) {
    const rug = RUGS.findIndex(([x, y]) => far(s, { x, y }) < RUG);
    s.still = s.state === SLEEPS && rug >= 0 && Math.hypot(s.vx, s.vy) < 32 ? s.still + dt : 0;
    if (s.still < 0.6) continue;
    const happy = room.state.nephews.filter((one) => one.task?.who === s.id && one.task.rug === rug);
    if (!happy.length) continue;
    const worth = s.id === AUNT ? 2 : 1;
    s.vx = s.vy = 0;
    letGo(room, s);
    room.all({ t: 'e', k: 'punt', a: s.id, rug, n: happy.map((one) => one.id), worth });
    for (const nephew of happy) {
      nephew.points += worth;
      giveTask(room, nephew);
    }
    tellPoints(room);
  }
}

function finish(room) {
  const { nephews, sleepers } = room.state;
  const order = [...nephews].sort((a, b) => b.points - a.points).map((one) => ({ id: one.id, points: one.points }));
  const most = (key) => { const one = [...sleepers].sort((a, b) => b[key] - a[key])[0]; return { id: one.id, count: Math.round(one[key]) }; };
  room.end({ order, way: most('way'), woken: most('woken') });
}

const newNephew = (id, home) => ({
  id, x: home[0] + 70, y: home[1] + 40, vx: 0, vy: 0, mx: 0, my: 0, hook: -1, tumble: 0, safe: 0, points: 0, cool: 0, task: null, hooked: 0, stuck: 0,
  skill: 0.72 + Math.random() * 0.26, nap: Math.random() * 1.5, slip: 5 + Math.random() * 8, wild: Math.random() < 0.3,
});

export default {
  min: 2,
  max: 8,
  every: 50,

  start(room) {
    const homes = [...HOMES].slice(0, Math.max(5, room.players.length + 1)).sort(() => Math.random() - 0.5);
    const sleepers = [{ id: AUNT }, ...room.players].map(({ id }, i) => ({
      id, colour: i, home: homes[i], x: homes[i][0], y: homes[i][1], vx: 0, vy: 0, mass: id === AUNT ? 7.5 : 5.5,
      state: SLEEPS, since: 0, still: 0, calm: 0, snore: Math.floor(Math.random() * 3), way: 0, woken: 0,
    }));
    room.state = { sleepers, nephews: room.players.map((player, i) => newNephew(player.id, homes[i + 1])), left: ROUND, wait: WAIT, turn: 0, thud: 0 };
    room.all(square(room));
    tellPoints(room);
    for (const nephew of room.state.nephews) giveTask(room, nephew);
  },

  message(room, player, data) {
    const nephew = nephewOf(room, player.id);
    if (!nephew) return;
    if (Array.isArray(data.m) && data.m.length === 2 && data.m.every(Number.isFinite)) {
      const [x, y] = data.m.map((v) => clamp(v / 100, -1, 1));
      const long = Math.max(1, Math.hypot(x, y));
      nephew.mx = x / long;
      nephew.my = y / long;
    }
    if (Number.isInteger(data.h) && room.time - nephew.hooked > 0.15) {
      nephew.hooked = room.time;
      if (data.h < 0) nephew.hook = -1;
      else hookOn(room, nephew, data.h);
    }
    if (data.o === 1) turnOver(room, nephew);
  },

  tick(room, dt) {
    const { state } = room;
    if (state.wait > 0) state.wait -= dt;
    else {
      state.left -= dt;
      for (const nephew of state.nephews) {
        nephew.cool = Math.max(0, nephew.cool - dt);
        if (room.players.find((one) => one.id === nephew.id)?.isBot) think(room, nephew, dt);
      }
      const steps = Math.max(1, Math.ceil(dt / 0.017));
      for (let i = 0; i < steps; i++) step(room, dt / steps);
      for (const nephew of state.nephews) snap(room, nephew, dt);
      park(room, dt);
      if (state.left <= 0) return finish(room);
    }
    state.turn += 1;
    if (state.turn % 2) return undefined;
    const r = Math.round;
    room.all({
      t: 's', c: r(state.left * 10) / 10, w: state.wait > 0 ? r(state.wait * 10) / 10 : 0, d: r(state.thud),
      a: state.sleepers.map((s) => [s.id, r(s.x), r(s.y), r(s.vx), r(s.vy), s.state, r(s.since * 100) / 100, s.snore]),
      n: state.nephews.map((n) => [n.id, r(n.x), r(n.y), n.hook, n.tumble > 0 ? 1 : 0]),
    });
    state.thud = 0;
    return undefined;
  },

  left(room, player) { // the nephew goes home, his avatar sleeps on
    const { state } = room;
    const nephew = nephewOf(room, player.id);
    if (!nephew) return;
    state.gone = { ...state.gone, [player.id]: { points: nephew.points, cool: nephew.cool } };
    state.nephews = state.nephews.filter((one) => one !== nephew);
  },

  back(room, player) {
    const { state } = room;
    if (!nephewOf(room, player.id)) {
      const sleeper = sleeperOf(room, player.id);
      state.nephews.push({ ...newNephew(player.id, sleeper.home), ...state.gone?.[player.id] });
    }
    const nephew = nephewOf(room, player.id);
    room.send(player, square(room));
    if (nephew.task) tellTask(room, nephew);
    else giveTask(room, nephew);
    room.send(player, { t: 'z', wait: Math.ceil(nephew.cool) });
    tellPoints(room);
  },
};
