// De Stekker Ben Jij / You Are the Plug: everybody is a kitchen appliance, and its cord hangs in the hands of somebody else.
// You see who you hold. Nobody ever hears who holds them: that is only in the message of the end. docs/js/destekker.js is the page.
//
// To a player:   {a: 'alles', fuses, phase, falls, crumbs}  everything, at the start and after coming back
//                {a: 'houd', id, seed, at, wide, fast, grip}  you hold this one now
//                {a: 's', t, g, p}         the time, the grip on the one you hold, and your own power (not from whom)
//                {a: 'val', id, at, seed}  somebody was let go    {a: 'vang', id, by}  {a: 'plof', id, fuses}
//                {a: 'kruimel', k, at}     {a: 'weg', k, hit}     {a: 'fase', n}       {a: 'zeg', id, n}
// From a player: {x, y}  the finger, in the square of 100 x 100 around the socket    {los: 1}  no finger
//                {kruimel: k}  {vang: id, u, v}  {zeg: n}
const LENGTH = 150; // seconds
const FALL = 5;
const FUSES = 5;
const CRUMB = 7; // seconds until a crumb is in your appliance
const SNEEZE = 22;
const FRESH = 75; // the grip after a new start
const GAIN = 20;
const LINES = 6; // things you can say, see LINES in docs/js/destekker.js
// Every part of the round is something else. drain: grip per second, wide and fast: how he swings, crumbs: seconds between two
const PHASES = [
  { drain: 9, wide: 14, fast: 1.1, crumbs: 6 },
  { drain: 12, wide: 17, fast: 1.2, crumbs: 2.6 }, // breakfast
  { drain: 20, wide: 19, fast: 1.3, crumbs: 5 }, // butter on your hands
  { drain: 14, wide: 33, fast: 1.5, crumbs: 5 }, // the fan is on
  { drain: 18, wide: 28, fast: 1.6, crumbs: 3.2 }, // everything at once
];
const PART = LENGTH / PHASES.length;

const between = (low, high) => low + Math.random() * (high - low);
const isNumber = (value) => typeof value === 'number' && Number.isFinite(value);
const round = (value) => Math.round(value * 10) / 10;

// These two are in docs/js/destekker.js as well
function hangs({ seed, at, wide, fast }, grip, time) {
  const t = Math.max(0, time - at);
  const swing = 0.7 * Math.sin(t * fast + seed) + 0.3 * Math.sin(t * fast * 2.3 + seed * 2);
  return { x: 50 + wide * Math.min(1, t / 1.5) * swing, y: 40 + (100 - grip) * 0.36 };
}
function falls({ seed, at }, time) {
  const t = Math.max(0, time - at);
  return { u: 0.5 + 0.36 * Math.sin(seed + t * 1.7), v: Math.min(0.9, 0.34 + t * 0.1 + 0.09 * Math.sin(seed * 3 + t * 2.6)) };
}

const isActing = (player) => player.isBot || player.isAway; // the server moves its hands
const byId = (room, id) => room.players.find((player) => player.id === id);
const isDark = (state, id) => state.falls.some((fall) => fall.id === id);

function take(room, holder, held, grip = FRESH) {
  const { state } = room;
  const { wide, fast } = PHASES[state.phase];
  const rope = { id: held.id, seed: round(between(0, 6)), at: round(room.time), wide, fast };
  state.ropes.set(holder.id, rope);
  state.grips.set(held.id, grip);
  const log = state.log.get(held.id);
  if (log.at(-1) !== holder.id) log.push(holder.id);
  room.send(holder, { a: 'houd', ...rope, grip: Math.round(grip) });
}

// One circle, so nobody holds himself and everybody is held
function shuffle(room) {
  const { state } = room;
  let ring = room.players.filter((player) => state.ropes.has(player.id));
  let best = null;
  for (let i = 0; i < 8; i++) { // somebody else than before, if that is possible
    ring = ring.map((player) => [Math.random(), player]).sort((a, b) => a[0] - b[0]).map((pair) => pair[1]);
    const same = ring.filter((player, j) => state.ropes.get(player.id)?.id === ring[(j + 1) % ring.length].id).length;
    if (!best || same < best.same) best = { same, ring };
  }
  best.ring.forEach((player, i) => take(room, player, best.ring[(i + 1) % best.ring.length]));
}

function drop(room, id) {
  const { state } = room;
  const fall = { id, at: round(room.time), seed: round(between(0, 6)), tries: [] };
  state.falls.push(fall);
  state.grips.set(id, 0);
  for (const crumb of state.crumbs.get(id) || []) room.send(byId(room, id), { a: 'weg', k: crumb.k });
  state.crumbs.set(id, []);
  for (const bot of room.players) { // some look up in time, some reach past him
    if (bot.isBot && bot.id !== id && Math.random() < 0.55) fall.tries.push({ bot, at: room.time + between(2.4, 4.8), isMiss: Math.random() < 0.3 });
  }
  room.all({ a: 'val', id, at: fall.at, seed: fall.seed });
  if (byId(room, id).isBot) say(room, byId(room, id), 5);
}

function rescue(room, fall, by) {
  const { state } = room;
  state.falls = state.falls.filter((one) => one !== fall);
  state.grips.set(fall.id, FRESH);
  if (by) {
    state.score.get(by.id).caught += 1;
    room.all({ a: 'vang', id: fall.id, by: by.id });
    return;
  }
  state.fuses -= 1;
  room.all({ a: 'plof', id: fall.id, fuses: state.fuses });
  if (state.fuses <= 0) finish(room, false);
}

function finish(room, isWon) {
  const { state } = room;
  room.end({
    isWon, fuses: state.fuses, time: Math.round(room.time),
    scores: room.players.map(({ id }) => ({ id, held: Math.round(state.score.get(id).held), caught: state.score.get(id).caught, by: state.log.get(id) })),
  });
}

function say(room, player, n) {
  const { state } = room;
  if (room.time - (state.said.get(player.id) ?? -9) < 1) return;
  state.said.set(player.id, room.time);
  room.all({ a: 'zeg', id: player.id, n });
}

function tellAll(room, player) {
  const { state } = room;
  room.send(player, {
    a: 'alles', t: round(room.time), fuses: state.fuses, phase: state.phase, length: LENGTH,
    falls: state.falls.map(({ id, at, seed }) => ({ id, at, seed })), crumbs: state.crumbs.get(player.id),
  });
}

// A bot holds on nicely, until it is thinking about something else
function botHolds(state, bot, time) {
  let mind = state.minds.get(bot.id);
  if (!mind) state.minds.set(bot.id, (mind = { from: time + between(4, 12), to: 0 }));
  if (time > mind.from && !mind.to) mind.to = time + between(3, 8);
  if (mind.to && time > mind.to) state.minds.set(bot.id, { from: time + between(5, 13), to: 0 });
  return !(mind.to && time < mind.to);
}

export default {
  min: 2,
  max: 8,
  every: 100,

  start(room) {
    const each = (make) => new Map(room.players.map((player) => [player.id, make()]));
    room.state = {
      phase: 0, fuses: FUSES, falls: [], number: 0,
      ropes: each(() => null), // holder: the one in his hands, and how he swings
      grips: each(() => FRESH), // of the one who hangs
      crumbs: each(() => []),
      nextCrumb: each(() => 7),
      fingers: new Map(),
      score: each(() => ({ held: 0, caught: 0 })),
      log: each(() => []), // who held you, for the end
      said: new Map(), minds: new Map(), answers: [],
    };
    for (const player of room.players) tellAll(room, player);
    shuffle(room);
  },

  message(room, player, data) {
    const { state } = room;
    if (isNumber(data.x) && isNumber(data.y)) state.fingers.set(player.id, { x: data.x, y: data.y, at: room.time });
    if (data.los) state.fingers.delete(player.id);
    if (Number.isInteger(data.zeg) && data.zeg >= 0 && data.zeg < LINES) {
      const isNew = room.time - (state.said.get(player.id) ?? -9) >= 1;
      say(room, player, data.zeg);
      if (isNew && data.zeg === 0) { // "who holds me?" Nobody ever did it
        const bots = room.players.filter((one) => one.isBot && !isDark(state, one.id));
        if (bots.length) state.answers.push({ bot: bots[Math.floor(Math.random() * bots.length)], n: 3 + Math.floor(Math.random() * 2), at: room.time + between(0.7, 1.5) });
      }
    }
    if (isDark(state, player.id)) return; // the rule: you can not save yourself, and in the dark you save nobody
    if (Number.isInteger(data.kruimel)) {
      const mine = state.crumbs.get(player.id);
      if (!mine.some((crumb) => crumb.k === data.kruimel)) return;
      state.crumbs.set(player.id, mine.filter((crumb) => crumb.k !== data.kruimel));
      room.send(player, { a: 'weg', k: data.kruimel });
    }
    if (Number.isInteger(data.vang) && isNumber(data.u) && isNumber(data.v)) {
      const fall = state.falls.find((one) => one.id === data.vang);
      if (!fall) return;
      // He was there a moment ago on the screen of the player
      const isNear = [0, 0.15, 0.3, 0.45].some((ago) => { const spot = falls(fall, room.time - ago); return Math.abs(spot.u - data.u) < 0.26 && Math.abs(spot.v - data.v) < 0.22; });
      if (isNear) rescue(room, fall, player);
    }
  },

  tick(room, dt) {
    const { state, time } = room;
    if (time >= LENGTH) return finish(room, true);
    // Not while somebody is falling: then nobody can follow it any more
    if (state.phase < Math.min(PHASES.length - 1, Math.floor(time / PART)) && !state.falls.length) {
      state.phase += 1;
      room.all({ a: 'fase', n: state.phase });
      shuffle(room);
    }
    const phase = PHASES[state.phase];

    for (const [id, rope] of state.ropes) {
      const player = byId(room, id);
      const isOut = isDark(state, id);
      if (!rope || isDark(state, rope.id)) continue;
      let grip = state.grips.get(rope.id);
      let isHeld = false;
      if (!isOut && isActing(player)) isHeld = botHolds(state, player, time);
      else if (!isOut) {
        const finger = state.fingers.get(id);
        const spot = hangs(rope, grip, time - 0.1);
        isHeld = Boolean(finger) && time - finger.at < 0.6 && Math.hypot(finger.x - spot.x, finger.y - spot.y) < 25;
      }
      if (isHeld) state.score.get(id).held += dt;
      grip = Math.min(100, grip + (isHeld ? GAIN : -phase.drain) * dt);
      state.grips.set(rope.id, grip);
      if (grip <= 0) drop(room, rope.id);
    }

    for (const player of room.players) {
      if (isActing(player) || isDark(state, player.id) || !state.ropes.get(player.id)) continue;
      const mine = state.crumbs.get(player.id);
      for (const crumb of mine.filter((one) => time - one.at > CRUMB)) { // you sneeze, and he slips
        const held = state.ropes.get(player.id).id;
        mine.splice(mine.indexOf(crumb), 1);
        room.send(player, { a: 'weg', k: crumb.k, hit: 1 });
        if (!isDark(state, held)) state.grips.set(held, Math.max(1, state.grips.get(held) - SNEEZE));
      }
      if (time > state.nextCrumb.get(player.id) && mine.length < 5) {
        state.nextCrumb.set(player.id, time + phase.crumbs * between(0.7, 1.3));
        state.number += 1;
        const crumb = { k: state.number, at: round(time) };
        mine.push(crumb);
        room.send(player, { a: 'kruimel', ...crumb });
      }
    }

    for (const fall of [...state.falls]) {
      const attempt = fall.tries.find((one) => time > one.at);
      if (attempt) fall.tries.splice(fall.tries.indexOf(attempt), 1);
      if (attempt && !isDark(state, attempt.bot.id)) {
        if (attempt.isMiss) say(room, attempt.bot, 2);
        else rescue(room, fall, attempt.bot);
      } else if (time - fall.at > FALL) rescue(room, fall, null);
      if (room.phase !== 'spel') return undefined;
    }
    for (const answer of state.answers.filter((one) => time > one.at)) if (!isDark(state, answer.bot.id)) say(room, answer.bot, answer.n);
    state.answers = state.answers.filter((one) => time <= one.at);

    for (const player of room.players) {
      if (isActing(player)) continue;
      const rope = state.ropes.get(player.id);
      room.send(player, { a: 's', t: Math.round(time * 100) / 100, g: rope ? round(state.grips.get(rope.id)) : 0, p: Math.round(state.grips.get(player.id)) });
    }
    return undefined;
  },

  // The appliance falls asleep. Its two neighbours in the circle find each other, unless there would be nobody left to hold
  left(room, player) {
    const { state } = room;
    state.fingers.delete(player.id);
    const rope = state.ropes.get(player.id);
    if (!rope || state.ropes.size <= 2) return;
    const holder = room.players.find((one) => state.ropes.get(one.id)?.id === player.id);
    state.falls = state.falls.filter((fall) => fall.id !== player.id);
    state.crumbs.set(player.id, []);
    state.ropes.delete(player.id);
    take(room, holder, byId(room, rope.id), Math.max(1, state.grips.get(rope.id)));
    room.all({ a: 'slaap', id: player.id });
  },

  back(room, player) {
    const { state } = room;
    tellAll(room, player);
    const rope = state.ropes.get(player.id);
    if (rope) {
      room.send(player, { a: 'houd', ...rope, grip: Math.round(state.grips.get(rope.id)) });
      return;
    }
    const others = room.players.filter((one) => state.ropes.has(one.id));
    const holder = others[Math.floor(Math.random() * others.length)];
    const held = byId(room, state.ropes.get(holder.id).id);
    state.ropes.set(player.id, null);
    take(room, player, held, state.grips.get(held.id));
    take(room, holder, player);
  },
};
