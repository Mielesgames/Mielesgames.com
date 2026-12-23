// Voordringen met Vergunning (Jumping the Queue, with a Permit). One queue, three counters, and only who stands second gets
// the stamp. Everybody asks to swap with a neighbour, and once a second all requests are handled at the same moment. So a slow
// connection does not matter: that is called processing time here. How the rooms work is in ../spelkamer.js.
//
// A turn: the clock runs down, somewhere on the way the counter moves, and at zero the front one is helped ("balie"). As a
// consolation he chooses a new rule. The last three rules are all in force.
//
// From a player: {a: 'ruil', d: -1 or 1}  {a: 'schrap', on}  {a: 'kies', i}  {a: 'wijs', g: 0 to 3}
// To a player: the whole public state, see show(), with his own secrets in `mine`, and {wijs: id, g}
const TURNS = 9;
const INTRO = 7; // stamps
const HELPED = 5; // stamps to choose a rule
const MAX_POWER = 2; // stamps you can brace yourself
const SHRUG = 3; // 0, 1 and 2 point at a counter
const RULES = ['achter', 'schrap', 'karton', 'derde', 'dubbel', 'troost', 'schuif'];
const SHIFT = 3; // with the rule 'schuif' everybody moves on one place every so many stamps

const any = (list) => list[Math.floor(Math.random() * list.length)];
const shuffle = (list) => {
  const all = [...list];
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all;
};

const isCardboard = (room, id) => typeof id === 'string' || !!room.players.find((one) => one.id === id)?.isAway;

// The places from front to back, seen from the open counter
export function orderOf(room) {
  const { row, loket, rules, people } = room.state;
  const last = row.length - 1;
  const from = [0, Math.floor(last / 2), last][loket];
  const all = row.map((_, i) => i).sort((a, b) => Math.abs(a - from) - Math.abs(b - from) || b - a);
  if (rules.includes('achter')) all.reverse();
  const counts = all.filter((i) => !(rules.includes('karton') && isCardboard(room, row[i])) && !(rules.includes('schrap') && people[row[i]]?.isBraced));
  return counts.length > 2 ? counts : all; // somebody has to be helped
}

function places(room) {
  const order = orderOf(room);
  return { front: order[0], gold: order[room.state.rules.includes('derde') ? 2 : 1], last: order.at(-1) };
}

const worth = ({ rules, turn }) => (rules.includes('dubbel') ? 2 : 1) * (turn === TURNS ? 2 : 1);

function show(room, events = [], only) {
  const { state } = room;
  const { front, gold } = places(room);
  const ids = Object.keys(state.people).map(Number);
  const open = {
    row: state.row, loket: state.loket, rules: state.rules, phase: state.phase, left: state.left, turn: state.turn, turns: TURNS,
    front, gold, worth: worth(state), points: state.points, falls: state.falls, clerk: state.clerk, helped: state.helped,
    shift: state.rules.includes('schuif') && state.phase === 'rij' ? state.shift : 0,
    braced: ids.filter((id) => state.people[id].isBraced), down: ids.filter((id) => state.people[id].isDown), events,
  };
  for (const player of only ? [only] : room.players) {
    const me = state.people[player.id];
    room.send(player, { ...open, mine: { memo: state.phase === 'rij' && !state.isMoved ? me.memo : null, power: me.power, isTired: me.isTired, options: state.helped === player.id && state.phase === 'balie' ? state.options : null } });
  }
}

function startTurn(room) {
  const { state } = room;
  state.turn += 1;
  state.phase = 'rij';
  state.helped = null;
  state.shift = SHIFT;
  // The first turn is to get used to it: there the counter stays where it is
  state.left = state.turn === 1 ? 9 : 11 + Math.floor(Math.random() * 3);
  state.moveAt = state.turn === 1 ? 0 : 5 + Math.floor(Math.random() * 2);
  state.isMoved = state.turn === 1;
  const others = [0, 1, 2].filter((one) => one !== state.loket);
  state.next = Math.random() < 0.15 ? state.loket : any(others);
  const wrong = shuffle([0, 1, 2].filter((one) => one !== state.next));
  shuffle(room.players).forEach((player, i) => {
    const me = state.people[player.id];
    me.memo = state.turn === 1 ? null : wrong[i % 2]; // everybody knows one counter that it will not be
    me.guess = any([0, 1, 2].filter((one) => one !== me.memo)); // for a bot
    me.isDown = false;
    me.isBraced = false;
  });
}

// Handles all requests at the same time. Everybody is in at most one swap
function swaps(room, events) {
  const { state } = room;
  const { row, people } = state;
  const at = (id) => row.indexOf(id);
  const asks = shuffle(room.players).filter((player) => people[player.id].ask && !people[player.id].isBraced && !people[player.id].isDown && !player.isAway)
    .map((player) => ({ id: player.id, to: row[at(player.id) + people[player.id].ask] })).filter((one) => one.to !== undefined);
  const busy = new Set();
  const fallen = [];
  for (const target of new Set(asks.map((one) => one.to))) {
    if (!people[target]?.isBraced) continue;
    const pushers = asks.filter((one) => one.to === target).map((one) => one.id);
    if (pushers.length > 1) { // two against one: no permit helps against that
      people[target].isBraced = false;
      fallen.push(target);
      events.push({ e: 'om', id: target });
    } else {
      fallen.push(pushers[0]);
      events.push({ e: 'bots', id: pushers[0], to: target });
    }
  }
  // Two people who want each other's place agree, so they go first
  const isMutual = ({ id, to }) => asks.some((one) => one.id === to && one.to === id);
  asks.sort((a, b) => isMutual(b) - isMutual(a));
  for (const { id, to } of asks) {
    if (fallen.includes(id)) continue;
    if (busy.has(id) || busy.has(to)) { // somebody else was first. Not when he was swapped himself, then he sees that
      if (!busy.has(id)) events.push({ e: 'bezet', id });
      continue;
    }
    busy.add(id).add(to);
    const [a, b] = [at(id), at(to)];
    [row[a], row[b]] = [to, id];
    events.push({ e: 'ruil', id, to });
  }
  return fallen;
}

function help(room, events) {
  const { state } = room;
  const { front, gold } = places(room);
  const [helped, second] = [state.row[front], state.row[gold]];
  const points = worth(state);
  state.points[second] += points;
  events.push({ e: 'geholpen', id: helped, gold: second, points });
  if (state.rules.includes('troost')) state.points[helped] += 1;
  state.phase = 'balie';
  state.left = state.turn === TURNS ? 3 : HELPED;
  state.helped = helped;
  state.options = state.turn === TURNS ? null : shuffle(RULES.filter((rule) => !state.rules.includes(rule) && (rule !== 'karton' || state.row.some((id) => isCardboard(room, id))))).slice(0, 3);
}

function choose(room, i) {
  const { state } = room;
  if (state.phase !== 'balie' || !state.options) return;
  const rule = state.options[i];
  // Helped, so to the back of the queue, and from now on he works here
  const { last } = places(room);
  const id = state.helped;
  state.row.splice(state.row.indexOf(id), 1);
  state.row.splice(last, 0, id);
  if (typeof id === 'number') state.clerk = id;
  state.rules = [...state.rules, rule].slice(-3);
  state.options = null;
  startTurn(room);
  show(room, [{ e: 'regel', id, rule }]);
}

function finish(room) {
  const { points, falls } = room.state;
  const order = room.players.map(({ id }) => ({ id, points: points[id], falls: falls[id] })).sort((a, b) => b.points - a.points || b.falls - a.falls);
  room.end({ order, cardboard: Object.entries(points).reduce((sum, [id, n]) => sum + (id[0] === 'k' ? n : 0), 0) });
}

// A bot knows what a person knows: the golden tile, and his own memo. He is not always awake
function think(room, player) {
  const { state } = room;
  const me = state.people[player.id];
  me.ask = 0;
  me.wantsBrace = false;
  if (Math.random() < 0.2) return;
  const here = state.row.indexOf(player.id);
  let { gold } = places(room);
  if (!state.isMoved && state.left < state.moveAt + 4 && me.isClever) { // walks ahead to where he thinks the counter goes
    const real = state.loket;
    state.loket = me.guess;
    ({ gold } = places(room));
    state.loket = real;
  }
  if (here === gold) {
    me.wantsBrace = !me.isTired && !state.rules.includes('schrap') && Math.random() < (state.left < 4 ? 0.6 : 0.2);
    return;
  }
  if (Math.random() < 0.04) me.wantsBrace = true; // proudly in the wrong place
  me.ask = Math.sign(gold - here) * (Math.random() < 0.1 ? -1 : 1);
  if (Math.random() < 0.05) point(room, player, Math.random() < 0.6 && !state.isMoved ? me.guess : Math.floor(Math.random() * 4));
}

function point(room, player, g) {
  const me = room.state.people[player.id];
  if (room.time - me.pointed < 1) return;
  me.pointed = room.time;
  room.all({ wijs: player.id, g });
}

function stamp(room) {
  const { state } = room;
  const events = [];
  state.left -= 1;
  if (state.phase === 'uitleg') {
    if (state.left <= 0) startTurn(room);
  } else if (state.phase === 'balie') {
    if (state.left <= 0 && state.turn === TURNS) return finish(room);
    const helper = room.players.find((player) => player.id === state.helped);
    const isSlow = helper && !helper.isBot && !helper.isAway;
    if (state.left <= (isSlow ? 0 : 2) && state.options) return choose(room, Math.floor(Math.random() * state.options.length));
  } else {
    for (const me of Object.values(state.people)) {
      me.isBraced = !me.isDown && me.wantsBrace && !me.isTired;
      me.power += me.isBraced ? -1 : me.power < MAX_POWER ? 1 : 0;
      if (me.power <= 0) me.isTired = true;
      else if (me.power === MAX_POWER) me.isTired = false;
    }
    let fallen = [];
    if (state.rules.includes('schuif')) state.shift -= 1;
    if (state.shift <= 0) {
      state.shift = SHIFT;
      state.row.unshift(state.row.pop());
      events.push({ e: 'schuif' });
    } else fallen = swaps(room, events);
    for (const player of room.players) {
      const me = state.people[player.id];
      me.ask = 0;
      me.isDown = fallen.includes(player.id); // one stamp on the floor
      if (me.isDown) state.falls[player.id] += 1;
    }
    if (!state.isMoved && state.left <= state.moveAt) {
      state.isMoved = true;
      events.push({ e: 'loket', from: state.loket });
      state.loket = state.next;
    }
    if (state.left <= 0) help(room, events);
  }
  if (state.phase === 'rij') for (const player of room.players) if (player.isBot) think(room, player);
  return show(room, events);
}

export default {
  min: 2,
  max: 8,
  every: 100,

  start(room) {
    const count = room.players.length;
    const cardboard = Array.from({ length: Math.min(8, Math.max(6, count + 2)) - count }, (_, i) => `k${i}`);
    const people = {};
    const points = {};
    const falls = {};
    for (const { id } of room.players) {
      people[id] = { ask: 0, wantsBrace: false, isBraced: false, isDown: false, isTired: false, power: MAX_POWER, memo: null, guess: 0, pointed: -9, isClever: Math.random() < 0.6 };
      falls[id] = 0;
    }
    const row = shuffle([...room.players.map((player) => player.id), ...cardboard]);
    for (const id of row) points[id] = 0;
    room.state = { row, people, points, falls, loket: any([0, 2]), next: 0, rules: [], phase: 'uitleg', left: INTRO, turn: 0, isMoved: true, moveAt: 0, shift: SHIFT, clerk: any(room.players).id, helped: null, options: null, clock: 0 };
    show(room);
  },

  message(room, player, data) {
    const { state } = room;
    const me = state.people[player.id];
    if (!me) return;
    if (data.a === 'ruil' && (data.d === 1 || data.d === -1)) me.ask = data.d;
    else if (data.a === 'schrap') {
      me.wantsBrace = data.on === true;
      if (me.wantsBrace) me.ask = 0;
    } else if (data.a === 'kies' && state.helped === player.id && Number.isInteger(data.i) && data.i >= 0 && data.i < (state.options?.length || 0)) choose(room, data.i);
    else if (data.a === 'wijs' && Number.isInteger(data.g) && data.g >= 0 && data.g <= SHRUG) point(room, player, data.g);
  },

  tick(room, dt) {
    const { state } = room;
    state.clock += dt;
    if (state.clock < 1) return;
    state.clock -= 1;
    stamp(room);
  },

  // Who drops out stays in the queue as a piece of cardboard, and can still get stamps
  left(room, player) {
    Object.assign(room.state.people[player.id], { ask: 0, wantsBrace: false, isBraced: false });
    show(room);
  },

  back(room, player) {
    show(room, [], player);
  },
};
