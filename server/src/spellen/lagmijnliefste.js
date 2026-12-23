// Lag, Mijn Liefste: everybody draws a secret route for a knight that is frozen by the lag. Then you push, turn and bend the
// statues of the others, and the route turns along with the body. After that everything plays at once.
// The film is worked out here in one go, and every screen gets the same one. So a slow connection changes nothing.
//
// To the screens:  {k: 'round', ...}  {k: 'meddle', left}  {k: 'hurry', left}  {k: 'man', ...}  {k: 'ready', id}  {k: 'film', ...}
//                  {k: 'push', n}  only to the player: how many pushes are left
// From a player:   {r: [x, y, x, y, ...]} the route, seen from the body   {a: 'push', id, x, y}   {a: 'turn', id, d}
//                  {a: 'bend', id}   {ok: 1} ready
export const WIDE = 1600;
export const HIGH = 1000;
export const LONGEST = 1300; // of a route
const REACH = 240; // how far one push goes
const PUSHES = 3;
const ROUNDS = 6;
const EDGE = 120;
const SPEED = 330;
const BODY = 80; // two knights this close bump into each other
const DRAW = 12;
const MEDDLE = 11;
const PAUSE = 4.2; // after the film
const FIRST = 1.1; // "connection restored", before anybody moves
const MOST = 7.5; // seconds of walking

const rand = (from, to) => from + Math.random() * (to - from);
const clamp = (value, from, to) => Math.max(from, Math.min(to, value));
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const isNumber = (value) => typeof value === 'number' && Number.isFinite(value);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const turned = (degrees) => ((((degrees + 180) % 360) + 360) % 360) - 180;
function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// ---------- the field ----------
function somewhere(others, room = 0) { // a free place, not too close to the others ({x, y, r})
  let spot;
  for (let i = 0; i < 80; i++) {
    spot = { x: Math.round(rand(170, WIDE - 170)), y: Math.round(rand(170, HIGH - 170)) };
    if (others.every((one) => far(one, spot) > one.r + room)) return spot;
  }
  return null;
}

function newRound(room) {
  const { state } = room;
  state.round += 1;
  state.phase = 'draw';
  state.left = DRAW + (state.round === 1 ? 5 : 0);
  const crown = { x: Math.round(800 + rand(-170, 170)), y: Math.round(500 + rand(-110, 110)) };
  const turn = rand(0, Math.PI * 2);
  shuffle([...room.players]).forEach((player, i, all) => {
    const angle = turn + (i / all.length) * Math.PI * 2;
    const man = state.men.get(player.id);
    man.x = Math.round(800 + Math.cos(angle) * 620);
    man.y = Math.round(500 + Math.sin(angle) * 350);
    man.a = Math.round((Math.atan2(crown.y - man.y, crown.x - man.x) * 180) / Math.PI); // the arrow on the pedestal
    man.from = man.a;
    Object.assign(man, { route: [], bend: 0, touched: 0, by: new Set(), pushes: PUSHES, isReady: false });
  });
  const taken = [...[...state.men.values()].map(({ x, y }) => ({ x, y, r: 150 })), { ...crown, r: 130 }];
  state.ponds = [];
  for (let i = 0; i < (state.round > 2 ? 3 : 2); i++) {
    const r = Math.round(rand(85, 120));
    const spot = somewhere(taken, r);
    if (!spot) continue;
    state.ponds.push({ ...spot, r });
    taken.push({ ...spot, r: r + 60 });
  }
  state.roses = [];
  for (let i = 0; i < 3; i++) {
    const spot = somewhere(taken, 50);
    if (!spot) continue;
    state.roses.push(spot);
    taken.push({ ...spot, r: 120 });
  }
  state.crown = crown;
  for (const player of room.players) if (player.isBot) planBot(state, state.men.get(player.id));
  for (const player of room.players) room.send(player, whole(state, player));
}

const show = (man) => ({ id: man.id, x: Math.round(man.x), y: Math.round(man.y), a: Math.round(man.a - man.from), arrow: Math.round(man.a), b: man.bend, n: man.touched });

// Everything one player may know. The routes of the others are not in here
function whole(state, player) {
  const me = state.men.get(player.id);
  return {
    k: 'round', n: state.round, of: ROUNDS, ph: state.phase, left: state.left, crown: state.crown, roses: state.roses, ponds: state.ponds,
    men: [...state.men.values()].map((man) => ({ ...show(man), wet: man.isWet })), score: scores(state), push: me.pushes, route: me.route.flat().map(Math.round), ready: me.isReady,
  };
}
const scores = (state) => [...state.men.values()].map((man) => [man.id, man.score]);

// ---------- bots ----------
const inPond = (state, spot, room) => state.ponds.some((pond) => far(pond, spot) < pond.r + room);

function planBot(state, man) {
  const target = Math.random() < 0.65 ? state.crown : pick([...state.roses, state.crown]);
  const isClumsy = Math.random() < 0.15;
  const aim = { x: target.x + rand(-45, 45), y: target.y + rand(-45, 45) };
  const [dx, dy] = [aim.x - man.x, aim.y - man.y];
  for (let i = 0; i < 24; i++) {
    const bow = rand(-1, 1) * (0.15 + i * 0.06);
    const route = [];
    for (let j = 0; j <= 14; j++) {
      const t = (j / 14) * 1.15; // a bit too far, that looks brave
      const side = Math.sin(Math.min(1, t) * Math.PI) * bow;
      route.push([dx * t - dy * side, dy * t + dx * side]);
    }
    man.route = route;
    if (isClumsy || route.every(([x, y]) => !inPond(state, { x: man.x + x, y: man.y + y }, 45))) break;
  }
  if (isClumsy) { // first a proud little circle
    const loop = Array.from({ length: 10 }, (_, j) => [Math.sin((j / 9) * Math.PI * 2) * 70, 70 - Math.cos((j / 9) * Math.PI * 2) * 70]);
    man.route = [...loop, ...man.route];
  }
  man.route = trim(man.route);
  man.plans = Array.from({ length: pick([1, 2, 2, 3]) }, () => rand(0.12, 0.85)).sort();
}

function meddleBot(room, player) {
  const { state } = room;
  const others = [...state.men.values()].filter((man) => man.id !== player.id);
  const best = Math.max(...others.map((man) => man.score));
  const target = pick(Math.random() < 0.4 ? others.filter((man) => man.score === best) : others);
  const what = Math.random();
  if (what < 0.45) meddle(room, player, { a: 'push', id: target.id, x: rand(-220, 220), y: rand(-220, 220) });
  else if (what < 0.8) meddle(room, player, { a: 'turn', id: target.id, d: pick([-1, 1]) * rand(30, 130) });
  else meddle(room, player, { a: 'bend', id: target.id });
}

// ---------- what a player does ----------
// Cuts a route off where the ink is finished
function trim(route) {
  const out = [[0, 0]];
  let ink = LONGEST;
  for (const [x, y] of route) {
    const [px, py] = out.at(-1);
    const step = Math.hypot(x - px, y - py);
    if (step < 1) continue;
    if (step >= ink) {
      out.push([px + ((x - px) * ink) / step, py + ((y - py) * ink) / step]);
      break;
    }
    out.push([x, y]);
    ink -= step;
  }
  return out.length > 1 ? out : [];
}

function meddle(room, player, data) {
  const { state } = room;
  const me = state.men.get(player.id);
  const man = state.men.get(data.id);
  if (!man || man === me || me.pushes < 1) return;
  if (data.a === 'push') {
    if (!isNumber(data.x) || !isNumber(data.y)) return;
    const [x, y] = [clamp(data.x, -WIDE, WIDE), clamp(data.y, -WIDE, WIDE)];
    const length = Math.hypot(x, y);
    if (length < 10) return;
    const part = Math.min(1, REACH / length);
    man.x = clamp(man.x + x * part, EDGE, WIDE - EDGE);
    man.y = clamp(man.y + y * part, EDGE, HIGH - EDGE);
    for (const pond of state.ponds) { // putting somebody in the water is not chivalrous: he stands on the side
      const d = far(pond, man);
      if (d > pond.r + 40) continue;
      const angle = d < 1 ? 0 : Math.atan2(man.y - pond.y, man.x - pond.x);
      man.x = pond.x + Math.cos(angle) * (pond.r + 40);
      man.y = pond.y + Math.sin(angle) * (pond.r + 40);
    }
  } else if (data.a === 'turn') {
    if (!isNumber(data.d) || Math.abs(data.d) < 3) return;
    man.a += clamp(data.d, -180, 180);
  } else if (data.a === 'bend') man.bend = Math.min(6, man.bend + 1);
  else return;
  me.pushes -= 1;
  man.touched += 1;
  man.total += 1;
  man.by.add(me.id);
  room.all({ k: 'man', ...show(man) });
  room.send(player, { k: 'push', n: me.pushes });
  if (!me.pushes) me.isReady = true;
}

// Nobody has to wait for the clock when all the people are ready
function hurry(room) {
  const { state } = room;
  const people = room.players.filter((player) => !player.isBot && !player.isAway);
  const least = state.phase === 'meddle' ? 2.5 : 0.6;
  if (!people.length || state.left <= least || !people.every((player) => state.men.get(player.id).isReady)) return;
  state.left = least;
  room.all({ k: 'hurry', left: least });
}

// ---------- the film ----------
export function film(state) {
  const men = shuffle([...state.men.values()].map((man) => ({
    man, x: man.x, y: man.y, turn: ((man.a - man.from) * Math.PI) / 180, leg: 0, done: 0, dir: null, isOut: false, frames: [Math.round(man.x), Math.round(man.y)],
    speed: SPEED * (1 - 0.28 * Math.min(2, man.bend)),
  })));
  const events = []; // [seconds, what, id, more]
  const gains = new Map(men.map((one) => [one.man.id, 0]));
  const gain = (id, points) => gains.set(id, gains.get(id) + points);
  const roses = state.roses.map((rose) => ({ ...rose }));
  const bumps = new Map();
  let crown = state.crown;
  let t = 0;
  let still = 0;
  for (let step = 1; t < MOST && still < 0.8; step++) {
    t = step * 0.05;
    const at = Math.round(t * 100) / 100;
    let isMoving = false;
    for (const one of men) {
      const { route } = one.man;
      one.dir = null;
      let todo = one.speed * 0.05;
      while (!one.isOut && todo > 0 && one.leg < route.length - 1) {
        const [ax, ay] = route[one.leg];
        const [bx, by] = route[one.leg + 1];
        const length = Math.hypot(bx - ax, by - ay);
        const go = Math.min(todo, length - one.done);
        one.dir = Math.atan2(by - ay, bx - ax) + one.turn;
        one.x += Math.cos(one.dir) * go;
        one.y += Math.sin(one.dir) * go;
        one.done += go;
        todo -= go;
        if (one.done >= length - 0.001) {
          one.leg += 1;
          one.done = 0;
        }
      }
      if (one.dir === null) continue;
      isMoving = true;
      // Straight through the castle wall, and out of the one on the other side
      const [x, y] = [(one.x + WIDE) % WIDE, (one.y + HIGH) % HIGH];
      if (Math.abs(x - one.x) > 1 || Math.abs(y - one.y) > 1) events.push([at, 'wall', one.man.id]);
      [one.x, one.y] = [x, y];
      if (crown && far(one, crown) < 62) {
        crown = null;
        gain(one.man.id, 3);
        events.push([at, 'crown', one.man.id]);
      }
      roses.forEach((rose, i) => {
        if (rose.isGone || far(one, rose) > 58) return;
        rose.isGone = true;
        gain(one.man.id, 1);
        events.push([at, 'rose', one.man.id, i]);
      });
      if (state.ponds.some((pond) => far(one, pond) < pond.r * 0.85)) {
        one.isOut = true;
        const by = [...one.man.by].filter((id) => gains.has(id));
        for (const id of by) gain(id, 1);
        events.push([at, 'splash', one.man.id, by]);
      }
    }
    // Two knights bump: they bounce off, and what is left of the route turns along
    men.forEach((a, i) => men.slice(i + 1).forEach((b) => {
      if (a.isOut || b.isOut || (a.dir === null && b.dir === null) || far(a, b) > BODY) return;
      const pair = `${a.man.id}-${b.man.id}`;
      if (t - (bumps.get(pair) ?? -1) < 0.6) return;
      const normal = Math.atan2(b.y - a.y, b.x - a.x);
      let isHit = false;
      for (const [one, away] of [[a, normal + Math.PI], [b, normal]]) {
        if (one.dir === null || Math.cos(one.dir - away) > 0) continue; // walks away already
        const back = 2 * away - one.dir + Math.PI;
        one.turn += back - one.dir;
        isHit = true;
      }
      if (!isHit) return;
      bumps.set(pair, t);
      events.push([at, 'bonk', a.man.id, b.man.id]);
    }));
    still = isMoving ? 0 : still + 0.05;
    if (step % 2 === 0) for (const one of men) one.frames.push(Math.round(one.x), Math.round(one.y));
  }
  return { long: Math.round((t + FIRST) * 100) / 100, first: FIRST, events, tracks: men.map((one) => [one.man.id, one.frames]), gains: [...gains], out: men.filter((one) => one.isOut).map((one) => one.man.id) };
}

function playFilm(room) {
  const { state } = room;
  const made = film(state);
  state.phase = 'film';
  state.left = made.long + PAUSE;
  for (const [id, points] of made.gains) state.men.get(id).score += points;
  for (const man of state.men.values()) {
    man.isWet = made.out.includes(man.id);
    if (man.isWet) man.swims += 1;
  }
  const { out, ...rest } = made;
  state.film = { k: 'film', ...rest, score: scores(state) };
  room.all(state.film);
}

function finish(room) {
  const men = [...room.state.men.values()].sort((a, b) => b.score - a.score);
  const most = (what) => men.reduce((best, man) => (man[what] > best[what] ? man : best));
  const [pushed, swimmer] = [most('total'), most('swims')];
  room.end({ order: men.map((man) => [man.id, man.score]), pushed: [pushed.id, pushed.total], swims: [swimmer.id, swimmer.swims] });
}

export default {
  min: 2,
  max: 8,
  every: 100,

  start(room) {
    room.state = { round: 0, men: new Map(room.players.map((player) => [player.id, { id: player.id, score: 0, total: 0, swims: 0, isWet: false }])) };
    newRound(room);
  },

  message(room, player, data) {
    const { state } = room;
    const man = state.men.get(player.id);
    if (!man || state.phase === 'film') return;
    if (data.ok) {
      if (man.isReady) return;
      man.isReady = true;
      room.all({ k: 'ready', id: player.id });
      hurry(room);
    } else if (Array.isArray(data.r)) {
      const { r } = data;
      if (state.phase !== 'draw' || r.length > 200 || r.length % 2 || !r.every(isNumber)) return;
      const points = [];
      for (let i = 0; i < r.length; i += 2) points.push([clamp(r[i], -WIDE, WIDE), clamp(r[i + 1], -WIDE, WIDE)]);
      man.route = trim(points);
    } else if (state.phase === 'meddle' && typeof data.a === 'string') {
      meddle(room, player, data);
      hurry(room);
    }
  },

  tick(room, dt) {
    const { state } = room;
    state.left -= dt;
    if (state.phase === 'meddle') {
      const part = 1 - state.left / MEDDLE;
      for (const player of room.players) {
        const man = state.men.get(player.id);
        if (!player.isBot || !man.plans?.length || man.plans[0] > part) continue;
        man.plans.shift();
        meddleBot(room, player);
      }
    }
    if (state.left > 0) return;
    if (state.phase === 'draw') {
      state.phase = 'meddle';
      state.left = MEDDLE;
      for (const man of state.men.values()) man.isReady = false;
      room.all({ k: 'meddle', left: MEDDLE });
    } else if (state.phase === 'meddle') playFilm(room);
    else if (state.round < ROUNDS) newRound(room);
    else finish(room);
  },

  left(room) { // stays behind as a real statue, with the route that was there already
    if (room.state.phase !== 'film') hurry(room);
  },

  back(room, player) {
    const { state } = room;
    if (!state.men.has(player.id)) return;
    room.send(player, whole(state, player));
    if (state.phase === 'film') room.send(player, { ...state.film, past: Math.max(0, state.film.long + PAUSE - state.left) });
  },
};
