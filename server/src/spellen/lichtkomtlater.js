// Het Licht Komt Later: every player is a lighthouse and a little captain. A boat follows the light of the others, never its
// own, and all light arrives four seconds late. So does shouting.
//
// The sea is 1600 long (p, from the start to the harbour) and 720 wide (c). The page decides how that looks on a screen.
//
// From a player: {t: 'a', p, c}  aim the lamp     {t: 'g', k}  shout: 0 yoo-hoo, 1 look out, 2 help
// To a player:   {t: 'begin', goal, length, saved, left}
//                {t: 'r', phase, rocks: [[id, p, c, size, isSecret]]}   only the rocks that this player may see
//                {t: 's', k, n, b: [[id, p, c, mode]], l: [[id, p, c, boat]], h}   time left, boats home, boats, lights and
//                which boat follows them, who helped most
//                {t: 'g', id, k}  a shout     {t: 'e', k: 'thuis' | 'rots', id, by}  a boat came home, or hit a rock
export const LONG = 1600;
export const WIDE = 720;
export const DELAY = 4; // seconds, the whole joke of the game
const LENGTH = 180;
const PHASE = 60; // seconds until the tide brings other rocks
const HARBOUR = 1480;
const REACH = 170; // how far from the middle of the light a boat still sees it
const SPEED = 105;
const DRIFT = 14; // without light a boat still floats a bit towards the harbour
const SAIL = 0;
const SINK = 1;
const SWIM = 2;
const HOME = 3;
const LASTS = { [SINK]: 1.4, [SWIM]: 2.6, [HOME]: 2.6 };

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const far = (a, b) => Math.hypot(a.p - b.p, a.c - b.c);
const random = (low, high) => low + Math.random() * (high - low);

function placeRock(state, owner) {
  for (let i = 0; i < 60; i++) {
    const rock = { id: state.number + 1, p: random(270, 1340), c: random(70, WIDE - 70), size: Math.round(random(36, 50)), owner, isKnown: !owner };
    if (state.rocks.some((one) => far(one, rock) < 175)) continue; // a boat has to fit in between
    if (state.boats.some((boat) => boat.mode !== HOME && far(boat, rock) < 170)) continue;
    state.number += 1;
    state.rocks.push(rock);
    return;
  }
}

function tellRocks(room, player) {
  const { rocks, phase } = room.state;
  room.send(player, {
    t: 'r',
    phase,
    rocks: rocks.filter((rock) => rock.isKnown || rock.owner === player.id)
      .map((rock) => [rock.id, Math.round(rock.p), Math.round(rock.c), rock.size, rock.isKnown ? 0 : 1]),
  });
}
const tellAllRocks = (room) => { for (const player of room.players) tellRocks(room, player); };

function newTide(room, phase) {
  const { state } = room;
  state.phase = phase;
  if (!phase) for (let i = 0; i < 5; i++) placeRock(state, 0);
  else {
    state.rocks = state.rocks.filter((rock) => !rock.owner);
    placeRock(state, 0);
    const each = room.players.length < 4 ? 2 : 1;
    for (const player of room.players) for (let i = 0; i < each; i++) placeRock(state, player.id);
    for (const rock of state.rocks) if (room.players.find((one) => one.id === rock.owner)?.isAway) rock.isKnown = true;
  }
  tellAllRocks(room);
}

const setMode = (boat, mode) => Object.assign(boat, { mode, since: 0 });
function launch(boat) {
  Object.assign(boat, { p: 50, c: random(110, WIDE - 110), by: {} });
  setMode(boat, SAIL);
}

function aim(room, id, p, c) {
  const lamp = room.state.lamps.get(id);
  if (room.time - lamp.heard < 0.045) return;
  lamp.heard = room.time;
  lamp.queue.push({ at: room.time + DELAY, p: clamp(p, 0, LONG), c: clamp(c, 0, WIDE) });
}

function shout(room, id, k) {
  const lamp = room.state.lamps.get(id);
  if (room.time - lamp.shouted < 2) return;
  lamp.shouted = room.time;
  room.state.shouts.push({ at: room.time + DELAY, id, k });
}

// One light has room for one boat, or all of them sail in one heap. It keeps the boat that it has
function gather({ lamps, boats }) {
  for (const [id, lamp] of lamps) {
    const sees = (boat) => boat.id !== id && boat.mode === SAIL && far(lamp, boat) < REACH;
    const old = boats.find((boat) => boat.id === lamp.boat);
    if (lamp.isLit && old && sees(old)) continue;
    lamp.boat = lamp.isLit ? boats.filter(sees).sort((a, b) => far(lamp, a) - far(lamp, b))[0]?.id || 0 : 0;
  }
}
function pushApart(boats, dt) {
  const sailing = boats.filter((boat) => boat.mode === SAIL);
  sailing.forEach((a, i) => {
    for (const b of sailing.slice(i + 1)) {
      const distance = far(a, b);
      if (distance > 100) continue;
      const push = (55 * dt * (1.3 - distance / 100)) / Math.max(1, distance);
      const [p, c] = distance < 1 ? [0, 1] : [a.p - b.p, a.c - b.c];
      a.p += p * push;
      a.c += c * push * 1.5; // more to the side, so they come past each other
      b.p -= p * push;
      b.c -= c * push * 1.5;
    }
  });
}

function sail(room, boat, dt) {
  const { state } = room;
  let light = null;
  for (const [id, lamp] of state.lamps) {
    if (lamp.boat !== boat.id) continue;
    const distance = far(lamp, boat);
    if (!light || distance < light.distance) light = { id, lamp, distance };
  }
  const before = boat.p;
  if (light) {
    const step = Math.min(light.distance, SPEED * dt, light.distance * 2.5 * dt);
    if (light.distance > 1) {
      boat.p += ((light.lamp.p - boat.p) / light.distance) * step;
      boat.c += ((light.lamp.c - boat.c) / light.distance) * step;
    }
    const metres = Math.max(0, boat.p - before);
    light.lamp.metres += metres;
    boat.by[light.id] = (boat.by[light.id] || 0) + metres;
    boat.last = light.id;
    boat.lastAt = room.time;
  } else {
    boat.p += DRIFT * dt;
    boat.c += Math.sin(room.time * 0.5 + boat.id * 2) * 9 * dt;
  }
  boat.p = clamp(boat.p, 30, LONG);
  boat.c = clamp(boat.c, 50, WIDE - 50);

  if (boat.p >= HARBOUR) {
    const by = Number(Object.entries(boat.by).sort((a, b) => b[1] - a[1])[0]?.[0]) || 0;
    if (by) state.lamps.get(by).brought += 1;
    state.saved += 1;
    boat.trips += 1;
    boat.p = 1540;
    setMode(boat, HOME);
    room.all({ t: 'e', k: 'thuis', id: boat.id, by });
    return;
  }
  const rock = state.rocks.find((one) => far(one, boat) < one.size + 16);
  if (!rock) return;
  setMode(boat, SINK);
  boat.crashes += 1;
  room.all({ t: 'e', k: 'rots', id: boat.id, by: room.time - (boat.lastAt ?? -9) < 2 ? boat.last : 0 });
  if (!rock.isKnown) { // now everybody knows it
    rock.isKnown = true;
    tellAllRocks(room);
  }
}

// Where somebody climbs back into the boat: a bit back, and not on a rock that he can hit right away
function safePlace(state, boat) {
  for (let i = 0; i < 40; i++) {
    const place = { p: clamp(boat.p - random(110, 230), 50, LONG), c: clamp(boat.c + random(-130, 130), 60, WIDE - 60) };
    if (state.rocks.every((rock) => far(rock, place) > rock.size + 60)) return place;
  }
  return { p: 50, c: boat.c };
}

function moveBoat(room, boat, dt) {
  boat.since += dt;
  if (boat.mode === SAIL) return sail(room, boat, dt);
  if (boat.mode === SWIM) {
    const left = Math.max(dt, LASTS[SWIM] - boat.since);
    boat.p += (boat.to.p - boat.p) * Math.min(1, dt / left);
    boat.c += (boat.to.c - boat.c) * Math.min(1, dt / left);
  }
  if (boat.since < LASTS[boat.mode]) return undefined;
  if (boat.mode === SINK) {
    boat.to = safePlace(room.state, boat);
    setMode(boat, SWIM);
  } else if (boat.mode === SWIM) setMode(boat, SAIL);
  else launch(boat);
  return undefined;
}

// ---------- the computer: a keeper who means well ----------
// Just in front of where the boat will be, but next to a rock and not on it
function put(room, bot, mind, boat) {
  mind.p = boat.p + DRIFT * DELAY + 25;
  mind.c = boat.c;
  const rock = room.state.rocks.find((one) => (one.isKnown || one.owner === bot.id) && far(one, mind) < one.size + 45);
  if (rock) mind.c = clamp(rock.c + (mind.c >= rock.c ? 1 : -1) * (rock.size + 55), 60, WIDE - 60);
}

function choose(room, bot, mind) {
  const { boats, lamps } = room.state;
  const others = [...lamps.values()].filter((lamp) => lamp.mind && lamp.mind !== mind);
  const options = boats.filter((boat) => boat.id !== bot.id && boat.mode === SAIL);
  const score = (boat) => boat.p / 900 + Math.random() - others.filter((lamp) => lamp.mind.boat === boat.id).length * 1.4
    + (room.time - (boat.cried ?? -99) < 12 ? 2 : 0) + (room.players.find((one) => one.id === boat.id).isBot ? 0 : 0.5);
  const best = options.map((boat) => [score(boat), boat]).sort((a, b) => b[0] - a[0])[0]?.[1];
  mind.boat = best?.id || 0;
  mind.since = room.time;
  if (best) put(room, bot, mind, best);
}

function think(room, bot, lamp, dt) {
  const { state } = room;
  const mind = lamp.mind;
  const boat = state.boats.find((one) => one.id === mind.boat);
  const waited = room.time - mind.since;
  if (!boat || boat.mode !== SAIL) {
    if (waited > 0.7) choose(room, bot, mind);
    return;
  }
  // Lost it: the light arrived, and the boat is somewhere else
  if (waited > DELAY + 1 && lamp.boat !== boat.id) {
    if (lamp.boat) mind.boat = lamp.boat; // another boat was first. Fine, that one then
    else if (Math.random() < 0.5) choose(room, bot, mind);
    else {
      mind.since = room.time;
      put(room, bot, mind, boat);
    }
  }
  if (room.time > mind.distracted) { // was that a seagull?
    mind.distracted = room.time + random(16, 34);
    mind.gull = room.time + 1.3;
  }
  if (room.time < mind.gull) {
    aim(room, bot.id, mind.p + Math.sin(room.time * 5) * 210, mind.c + Math.cos(room.time * 4) * 170);
    return;
  }
  if (waited > 1.3 && mind.p < 1540) {
    let side = (WIDE / 2 - mind.c) / 700;
    for (const rock of state.rocks) {
      if (!rock.isKnown && rock.owner !== bot.id) continue; // what it cannot know, it does not know
      const distance = far(rock, mind);
      if (distance > 185 || rock.p < mind.p - 70) continue;
      side += (mind.c >= rock.c ? 1 : -1) * (1 - distance / 185) * 3.4;
    }
    if (mind.c < 80) side = Math.max(side, 0.3);
    if (mind.c > WIDE - 80) side = Math.min(side, -0.3);
    const length = Math.hypot(1, side);
    mind.p += (70 / length) * dt;
    mind.c = clamp(mind.c + ((70 * side) / length) * dt, 60, WIDE - 60);
  }
  aim(room, bot.id, mind.p, mind.c);
}

export default {
  min: 2,
  max: 8,
  every: 100,

  start(room) {
    const { players } = room;
    const n = players.length;
    Object.assign(room.state, {
      number: 0, phase: 0, saved: 0, goal: Math.round(players.reduce((sum, one) => sum + (one.isBot ? 3.6 : 2.8), 0)), length: LENGTH, rocks: [], shouts: [], lamps: new Map(),
      boats: players.map((player, i) => ({ id: player.id, p: 60 + (i % 2) * 90, c: 90 + ((WIDE - 180) * (i + 0.5)) / n, mode: SAIL, since: 0, by: {}, trips: 0, crashes: 0 })),
    });
    players.forEach((player, i) => {
      const mind = player.isBot ? { boat: 0, since: -i * 0.3, distracted: random(14, 30), gull: 0, p: 200, c: WIDE / 2 } : null;
      room.state.lamps.set(player.id, { p: 200, c: WIDE / 2, isLit: false, queue: [], heard: -1, shouted: -9, metres: 0, brought: 0, mind });
    });
    for (const player of players) this.hello(room, player);
    newTide(room, 0);
  },

  hello(room, player) {
    const { goal, length, saved } = room.state;
    room.send(player, { t: 'begin', goal, length, saved, left: Math.round(length - room.time) });
  },

  message(room, player, data) {
    if (data.t === 'a' && Number.isFinite(data.p) && Number.isFinite(data.c)) aim(room, player.id, data.p, data.c);
    else if (data.t === 'g' && [0, 1, 2].includes(data.k)) shout(room, player.id, data.k);
  },

  tick(room, dt) {
    const { state } = room;
    for (const player of room.players) {
      const lamp = state.lamps.get(player.id);
      if (player.isAway) { // dozed off: the lamp turns by itself
        lamp.queue = [];
        lamp.p = LONG / 2 + Math.cos(room.time * 0.13 + player.id) * 560;
        lamp.c = WIDE / 2 + Math.sin(room.time * 0.13 + player.id) * 230;
        lamp.isLit = true;
        continue;
      }
      if (lamp.mind) think(room, player, lamp, dt);
      while (lamp.queue.length && lamp.queue[0].at <= room.time) {
        const { p, c } = lamp.queue.shift();
        Object.assign(lamp, { p, c, isLit: true });
      }
    }
    gather(state);
    pushApart(state.boats, dt);
    for (const boat of state.boats) {
      const was = boat.mode;
      moveBoat(room, boat, dt);
      const lamp = state.lamps.get(boat.id);
      if (!lamp.mind || was === boat.mode) continue;
      if (boat.mode === SINK) shout(room, boat.id, 2);
      if (boat.mode === HOME) shout(room, boat.id, 0);
    }
    // A computer sees a boat close to its own rock and warns. That arrives when it is too late, of course
    for (const rock of state.rocks) {
      if (rock.isKnown || !state.lamps.get(rock.owner)?.mind) continue;
      if (state.boats.some((boat) => boat.mode === SAIL && boat.id !== rock.owner && far(boat, rock) < 120)) shout(room, rock.owner, 1);
    }
    while (state.shouts.length && state.shouts[0].at <= room.time) {
      const { id, k } = state.shouts.shift();
      if (k === 2) state.boats.find((boat) => boat.id === id).cried = room.time;
      room.all({ t: 'g', id, k });
    }
    const phase = Math.min(2, Math.floor((room.time / state.length) * (LENGTH / PHASE)));
    if (phase > state.phase) newTide(room, phase);

    const list = [...state.lamps].sort((a, b) => b[1].metres - a[1].metres);
    room.all({
      t: 's',
      k: Math.max(0, Math.ceil(state.length - room.time)),
      n: state.saved,
      b: state.boats.map((boat) => [boat.id, Math.round(boat.p), Math.round(boat.c), boat.mode]),
      l: [...state.lamps].filter(([, lamp]) => lamp.isLit).map(([id, lamp]) => [id, Math.round(lamp.p), Math.round(lamp.c), lamp.boat || 0]),
      h: list[0][1].metres > 200 ? list[0][0] : 0,
    });
    if (room.time < state.length) return;
    room.end({
      saved: state.saved,
      goal: state.goal,
      list: list.map(([id, lamp]) => { const boat = state.boats.find((one) => one.id === id); return { id, metres: Math.round(lamp.metres), brought: lamp.brought, trips: boat.trips, crashes: boat.crashes }; }),
    });
  },

  left(room, player) {
    for (const rock of room.state.rocks) if (rock.owner === player.id) rock.isKnown = true; // nobody is left to warn for them
    tellAllRocks(room);
  },

  back(room, player) {
    this.hello(room, player);
    tellRocks(room, player);
  },
};
