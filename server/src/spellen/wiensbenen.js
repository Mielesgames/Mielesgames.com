// Wiens Benen Heb Ik Aan? Everybody is a seagull, disguised as one of the people on the beach. Everybody sees as whom, except
// you. You can only steal from the one you look like. The others may point: the truth, or a lie.
//
// THE SECRET: state.gulls[..].as never goes to the player who wears it. See tell() below, that is the only place it is sent.
//
// From a player: {a: 'loop', x, y}  {a: 'steel', id}  {a: 'wijs', wie, gast}  {a: 'roep', n}
// To a player:   {k: 'begin', guests, fillers, left, wait, scores, tips, items}   everything, also after coming back
//                {k: 's', t, w, g: [[id, x, y, as, progress, stunned], ...]}      ten times a second. as is 0 for yourself
//                {k: 'tip', van, wie, gast}  {k: 'raak' | 'mis', wie, gast, van}  {k: 'pak', wie, id}  {k: 'items', items}
//                {k: 'scores', scores: [[id, loot, honest, lies], ...]}  {k: 'roep', wie, n}  {k: 'weg', wie}
export const WIDTH = 1000;
export const HEIGHT = 500;
export const ROUND = 150; // seconds
const WAIT = 7; // seconds to read what you have to do
const SPEED = 230;
const REACH = 62; // this close you can steal
const STEAL = 1; // seconds
const STUN = 1.8;
const LOOT = 3; // for a robbery
const HONEST = 2; // for whom pointed at the right one
const LIE = 1; // for whom pointed at the wrong one
const SHOUTS = 3;

// With two or three players the beach would be too easy, so these come every year
const FILLERS = [
  { id: 901, name: 'Tante Zout', avatar: { skin: '#eecf98', parts: { head: { item: 'Kip', color: '#e84393' }, torso: { item: 'Boer Harm' }, rightArm: { item: 'Kip' }, leftArm: { item: 'Kip' }, rightLeg: { item: 'Sans' }, leftLeg: { item: 'Sans' } }, moves: { walk: 'huppel', attack: 'kopstoot' } } },
  { id: 902, name: 'Ome Schelp', avatar: { skin: '#e0b16e', parts: { head: { item: 'Gehaktbal' }, torso: { item: 'Toaf' }, rightArm: { item: 'Boer Harm' }, leftArm: { item: 'Boer Harm' }, rightLeg: { item: 'Kip', color: '#f1c40f' }, leftLeg: { item: 'Kip', color: '#f1c40f' } }, moves: { walk: 'zombie', attack: 'tol' } } },
];

const any = (list) => list[Math.floor(Math.random() * list.length)];
const from = (low, high) => low + Math.random() * (high - low);
const clamp = (value, high) => Math.min(high, Math.max(0, value));
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

const gullOf = (room, id) => room.state.gulls.find((gull) => gull.id === id);
const guestOf = (room, id) => room.state.guests.find((guest) => guest.id === id);
const isHere = (gull) => !gull.player.isAway;

const scores = (room) => room.state.gulls.map((gull) => [gull.id, gull.loot, gull.honest, gull.lies]);
const items = (room) => room.state.items.map((item) => [item.id, Math.round(item.x), Math.round(item.y), item.kind]);
const tellScores = (room) => room.all({ k: 'scores', scores: scores(room) });
const tellItems = (room) => room.all({ k: 'items', items: items(room) });

function disguise(room, gull) {
  gull.as = any(room.state.guests.filter((guest) => guest.id !== gull.as)).id;
  gull.tried = [];
  room.state.tips = room.state.tips.filter((tip) => tip.wie !== gull.id);
}

function drop(room, x, y) {
  room.state.number += 1;
  room.state.items.push({ id: room.state.number, x: clamp(x, WIDTH), y: clamp(y, HEIGHT), kind: Math.floor(Math.random() * 4) });
}

function tell(room, player) {
  const { gulls, left, wait } = room.state;
  const g = gulls.filter(isHere).map((gull) => [
    gull.id, Math.round(gull.x), Math.round(gull.y),
    gull.id === player.id ? 0 : gull.as,
    Math.round((gull.busy / STEAL) * 10), gull.stun > 0 ? 1 : 0,
  ]);
  room.send(player, { k: 's', t: Math.ceil(left), w: Math.ceil(wait), g });
}

function tellAll(room, player) {
  const { guests, fillers, left, wait, tips } = room.state;
  room.send(player, {
    k: 'begin', guests: guests.map(({ id, x, y }) => ({ id, x, y })), fillers, left: Math.ceil(left), wait: Math.ceil(wait),
    scores: scores(room), items: items(room), tips, tried: gullOf(room, player.id).tried,
  });
}

// ---------- what somebody can do, for people and for bots ----------
function walk(gull, x, y) {
  gull.goal = { x: clamp(x, WIDTH), y: clamp(y, HEIGHT) };
  gull.victim = null;
  gull.busy = 0;
}

function rob(gull, guest) {
  if (gull.victim === guest) return;
  gull.goal = null;
  gull.victim = guest;
  gull.busy = 0;
}

function point(room, gull, wie, gast) {
  const other = gullOf(room, wie);
  if (!other || other === gull || !isHere(other) || !guestOf(room, gast) || room.time < gull.pointAt) return;
  gull.pointAt = room.time + 1.5;
  room.state.tips = room.state.tips.filter((tip) => tip.van !== gull.id || tip.wie !== wie);
  room.state.tips.push({ van: gull.id, wie, gast });
  room.all({ k: 'tip', van: gull.id, wie, gast });
}

function shout(room, gull, n) {
  if (room.time < gull.shoutAt) return;
  gull.shoutAt = room.time + 1.5;
  room.all({ k: 'roep', wie: gull.id, n });
}

function grab(room, gull, guest) {
  const isRight = gull.as === guest.id;
  // Everybody who pointed at this one gets something, for the truth and for the lie
  const van = room.state.tips.filter((tip) => tip.wie === gull.id && tip.gast === guest.id).map((tip) => tip.van);
  for (const id of van) {
    const friend = gullOf(room, id);
    friend.loot += isRight ? HONEST : LIE;
    friend[isRight ? 'honest' : 'lies'] += 1;
  }
  if (isRight) {
    gull.loot += LOOT;
    gull.robbed += 1;
    disguise(room, gull);
  } else {
    gull.loot = Math.max(0, gull.loot - 1);
    gull.stun = STUN;
    guest.awake = STUN;
    if (!gull.tried.includes(guest.id)) gull.tried.push(guest.id);
    room.state.tips = room.state.tips.filter((tip) => tip.wie !== gull.id || tip.gast !== guest.id);
  }
  gull.victim = null;
  gull.busy = 0;
  room.all({ k: isRight ? 'raak' : 'mis', wie: gull.id, gast: guest.id, van });
  tellScores(room);
  // The bots enjoy it, or are angry with the liar
  const laughing = room.state.gulls.filter((one) => one.player.isBot && one !== gull && van.includes(one.id));
  if (!isRight && laughing.length) shout(room, any(laughing), 0);
  else if (!isRight && van.length && gull.player.isBot) shout(room, gull, 2);
}

// ---------- the computer. It does not look at its own secret either ----------
function think(room, gull, dt) {
  const { bot } = gull;
  bot.point -= dt;
  if (bot.point <= 0) {
    bot.point = from(4, 9);
    const others = room.state.gulls.filter((one) => one !== gull && isHere(one) && !room.state.tips.some((tip) => tip.van === gull.id && tip.wie === one.id));
    const people = others.filter((one) => !one.player.isBot);
    const other = any(people.length && Math.random() < 0.5 ? people : others);
    if (other) {
      const wrong = room.state.guests.filter((guest) => guest.id !== other.as && !other.tried.includes(guest.id));
      point(room, gull, other.id, Math.random() < bot.honest || !wrong.length ? other.as : any(wrong).id);
      if (Math.random() < 0.3) shout(room, gull, 1);
    }
  }
  if (gull.victim || gull.goal) return;
  bot.pause -= dt;
  if (bot.pause > 0) return;
  bot.pause = from(2, 6);
  const near = room.state.items.filter((item) => far(item, gull) < 330).sort((a, b) => far(a, gull) - far(b, gull))[0];
  if (near && Math.random() < 0.7) return void walk(gull, near.x, near.y);
  if (Math.random() < 0.25) return void walk(gull, from(60, WIDTH - 60), from(60, HEIGHT - 60)); // looks busy
  const tips = room.state.tips.filter((tip) => tip.wie === gull.id);
  const open = room.state.guests.filter((guest) => !gull.tried.includes(guest.id) || Math.random() < 0.08); // forgetful
  if (tips.length && Math.random() < 0.75) rob(gull, guestOf(room, any(tips).gast));
  else if (open.length) rob(gull, any(open));
}

function move(room, gull, dt) {
  const goal = gull.victim || gull.goal;
  if (!goal) return;
  const distance = far(goal, gull);
  const stop = gull.victim ? REACH * 0.8 : 0;
  if (distance > stop + 1) {
    const step = Math.min(distance - stop, SPEED * dt) / distance;
    gull.x += (goal.x - gull.x) * step;
    gull.y += (goal.y - gull.y) * step;
  } else if (!gull.victim) gull.goal = null;
  if (gull.victim && distance < REACH && !(gull.victim.awake > 0)) {
    gull.busy += dt;
    if (gull.busy >= STEAL) grab(room, gull, gull.victim);
  }
}

export default {
  min: 2,
  max: 8,
  every: 100,

  start(room) {
    const fillers = FILLERS.slice(0, Math.max(0, 4 - room.players.length));
    const people = [...room.players, ...fillers].map(({ id }) => id).sort(() => Math.random() - 0.5);
    const columns = Math.ceil(people.length / 2);
    const guests = people.map((id, i) => {
      const row = i % 2;
      const inRow = row ? Math.floor(people.length / 2) : columns;
      return { id, x: Math.round(((Math.floor(i / 2) + 0.5) / inRow) * WIDTH), y: row ? 415 : 125, awake: 0 };
    });
    room.state = { left: ROUND, wait: WAIT, guests, fillers, tips: [], items: [], number: 0, itemIn: 5, gulls: [] };
    room.state.gulls = room.players.map((player, i) => ({
      id: player.id, player, x: ((i + 0.5) / room.players.length) * WIDTH, y: 270, as: 0, tried: [], loot: 0, honest: 0, lies: 0, robbed: 0,
      goal: null, victim: null, busy: 0, stun: 0, pointAt: 0, shoutAt: 0,
      bot: { honest: from(0.4, 0.85), point: from(1, 6), pause: from(1, 5) },
    }));
    for (const gull of room.state.gulls) disguise(room, gull);
    for (const player of room.players) tellAll(room, player);
  },

  message(room, player, data) {
    const gull = gullOf(room, player.id);
    if (!gull || room.state.wait > 0) return;
    if (data.a === 'loop' && Number.isFinite(data.x) && Number.isFinite(data.y)) walk(gull, data.x, data.y);
    else if (data.a === 'steel') {
      const guest = guestOf(room, data.id);
      if (guest) rob(gull, guest);
    } else if (data.a === 'wijs') point(room, gull, data.wie, data.gast);
    else if (data.a === 'roep' && Number.isInteger(data.n) && data.n >= 0 && data.n < SHOUTS) shout(room, gull, data.n);
  },

  tick(room, dt) {
    const { state } = room;
    if (state.wait > 0) state.wait -= dt;
    else {
      state.left -= dt;
      for (const guest of state.guests) guest.awake -= dt;
      for (const gull of state.gulls.filter(isHere)) {
        if (gull.stun > 0) {
          gull.stun -= dt;
          continue;
        }
        if (gull.player.isBot) think(room, gull, dt);
        move(room, gull, dt);
        // Not on top of each other, or nobody can see who is who
        for (const other of state.gulls) {
          if (other === gull || !isHere(other) || far(gull, other) > 46) continue;
          const side = gull.id < other.id ? -1 : 1;
          gull.x = clamp(gull.x + side * 60 * dt, WIDTH);
          gull.y = clamp(gull.y + side * 25 * dt, HEIGHT);
        }
        const found = state.items.find((item) => far(item, gull) < 42);
        if (found) {
          state.items = state.items.filter((item) => item !== found);
          gull.loot += 1;
          room.all({ k: 'pak', wie: gull.id, id: found.id });
          tellScores(room);
        }
      }
      state.itemIn -= dt;
      if (state.itemIn <= 0) {
        state.itemIn = from(5, 9);
        if (state.items.length < 4) {
          drop(room, from(60, WIDTH - 60), from(230, 310)); // the path between the towels
          tellItems(room);
        }
      }
    }
    for (const player of room.players) tell(room, player);
    if (state.left <= 0) {
      room.end({ gulls: state.gulls.map(({ id, as, loot, honest, lies, robbed }) => ({ id, as, loot, honest, lies, robbed })) });
    }
  },

  left(room, player) { // a party for the others
    const gull = gullOf(room, player.id);
    const lost = Math.min(6, Math.ceil(gull.loot / 2)); // half: maybe it was only a bad connection
    gull.loot -= lost;
    for (let i = 0; i < lost; i++) drop(room, gull.x + from(-110, 110), gull.y + from(-80, 80));
    Object.assign(gull, { goal: null, victim: null, busy: 0 });
    room.state.tips = room.state.tips.filter((tip) => tip.wie !== gull.id && tip.van !== gull.id);
    room.all({ k: 'weg', wie: gull.id });
    tellItems(room);
    tellScores(room);
  },

  back(room, player) {
    disguise(room, gullOf(room, player.id));
    tellAll(room, player);
  },
};
