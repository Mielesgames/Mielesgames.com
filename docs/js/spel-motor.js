// The engine of a .mggame: what every block does. It knows nothing about the screen, so a test can play without a browser.
//
//   const g = Motor.start(game);             // a clean game from spel-blokken.js
//   Motor.step(g, { left, right, up, down, jump, undo, stick: {x, y}, click: {x, y}, drag: {id, x, y} });   // 1/60 of a second
//   drag: the ball that is held, and where the finger is. Not there any more: it is let go
//   g.state                                  // 'play', 'won' or 'lost'
//   g.reads                                  // the id of the text button that is open, or null. The game waits for input.close
//   g.draws                                  // the id of the block where he draws now, or null. The game waits for input.drawn: a list of lines
//                                            // [[[x, y], …], …], or 'keep' when nothing changed
//   g.fight                                  // { id, isFirst }: the enemy he fights with, or null. The game waits for input.fight: 'won', 'lost' or 'fled'.
//                                            // input.mine: how the player came out of it, see mine below
//   g.film                                   // { id, at }: the short film (block 'film') that goes on, and which step, or null. A text in it waits
//                                            // for input.close, and input.skip goes to the end. Motor.actorOf(g, who) is who plays
//   g.mine                                   // { level, xp, hp, energy, bag }: of the player, for fights. Without game.grow every fight begins fresh
//   g.events                                 // what happened, for sounds and sparks. The one who shows it empties the list
//
// Everything is measured in cells. All of g is plain data, except g.fixed: that never changes while you play.
window.Motor = (() => {
  const DT = 1 / 60;
  const SOLID = 1, ICE = 2, WATER = 4, LAVA = 8, LADDER = 16, MUD = 32;
  const CELLS = { wall: SOLID, ice: SOLID | ICE, water: WATER, lava: LAVA, ladder: LADDER, mud: MUD, road: 0 };
  const GRAVITY = 32;
  const JUMP = 14.3; // 3 cells high
  const LOW = 0.9 / 1.4; // somebody who ducks fits through a gap of one cell
  const SLIDE = { speed: 10.5, slower: 9, ice: 2.5, end: 3 }; // cells per second
  const STEP_TIME = 0.13;
  const EDGE = 1e-6;
  // What something else can be attached to, with a wire on 'vast'. Only a lift can take along what you can stand on or bump into
  const CARRIERS = new Set(['lift', 'enemy', 'racer', 'crate', 'ball', 'loose', 'start']);
  const canHold = (carrier, type) => CARRIERS.has(carrier) && Boolean(Blokken.BLOCKS[type].ins?.vast) && (!Blokken.BLOCKS[type].solid || carrier === 'lift');
  // What you can build on a spot. cost: times the price of the spot. A higher level: more damage and a bit further
  const TOWERS = {
    arrow: { name: ['Prikker', 'Prodder'], text: ['Snel, één tegelijk', 'Fast, one at a time'], cost: 1, damage: 1, every: 0.55, range: 3.2 },
    ice: { name: ['Vriezer', 'Freezer'], text: ['Maakt ze langzaam', 'Slows them down'], cost: 1.5, damage: 0.5, every: 0.9, range: 2.8, slow: 2 },
    bomb: { name: ['Knaller', 'Banger'], text: ['Raakt een hele groep', 'Hits a whole group'], cost: 2, damage: 2, every: 1.7, range: 3, area: 1.5 },
  };
  const MAX_LEVEL = 3;

  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const toward = (n, goal, by) => (n < goal ? Math.min(goal, n + by) : Math.max(goal, n - by));
  const meets = (a, b, less = EDGE) => a.x + a.w - less > b.x && a.x + less < b.x + b.w && a.y + a.h - less > b.y && a.y + less < b.y + b.h;
  const middle = (b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
  const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const isSide = (g) => ['jump', 'aim'].includes(g.game.control);
  const isStill = (g) => ['mouse', 'aim'].includes(g.game.control); // the player does not walk

  // ---------- the start ----------
  // from: {x, y} to begin somewhere else than at the start, for the editor
  function start(game, { random = Math.random, from = null, isPlan = false } = {}) {
    const { w, h } = game;
    const cells = new Uint8Array(w * h);
    const things = [];
    const at = new Map();
    for (const block of game.blocks) {
      if (block.type in CELLS) {
        for (let y = block.y; y < block.y + block.h; y += 1) cells.fill(CELLS[block.type], y * w + block.x, y * w + block.x + block.w);
        continue;
      }
      at.set(block.id, things.length);
      things.push({ ...block, on: false, ins: {}, was: {} });
    }
    const wires = game.wires.map(([from, to, input]) => [at.get(from), at.get(to), input]);
    const count = {}; // how many wires go into an input
    for (const [, to, input] of wires) count[`${to}:${input}`] = (count[`${to}:${input}`] || 0) + 1;
    const routes = {};
    for (const { type, route, order, ...block } of things) if (type === 'path') (routes[route] ||= []).push({ order, ...middle(block) });
    for (const route of Object.values(routes)) route.sort((a, b) => a.order - b.order);

    const first = things.find(({ type }) => type === 'start') || { x: 1, y: 1, w: 1, h: 1, angle: 0 };
    const size = { jump: [0.7, 1.4], walk: [0.62, 0.62], step: [0.8, 0.8], car: [0.8, 0.8], mouse: [0.7, 0.7], aim: [0.7, 1.4] }[game.control];
    const g = {
      game, tick: 0, state: 'play', money: game.money, lives: game.lives || Infinity, keys: {}, events: [], says: null, reads: null, fight: null, draws: null, film: null, look: null, fade: 0, shake: 0, scene: 0,
      buddy: null, trail: null, mine: { level: 1, xp: 0, hp: mostOf(1).hp, energy: mostOf(1).energy, bag: game.blocks.some(({ type }) => type === 'snack') ? { koek: 0, limonade: 0 } : { koek: 2, limonade: 1 } },
      things, enemies: [], shots: [], numbers: {}, holds: [], flow: null, past: [], moves: 0,
      wait: game.control === 'car' ? 3 : 0, lap: 0, seen: {}, place: 0, isLit: false,
      player: { w: size[0], h: size[1], x: 0, y: 0, vx: 0, vy: 0, dir: 1, angle: (first.angle * Math.PI) / 180, speed: 0, ground: -1, isDown: false, air: 9, asked: 9, safe: 0, walked: 0, isMoving: false, point: 0, round: 0, port: false, isClimbing: false, to: null, push: null, clock: 0, stuck: 0, pace: 1, paceLeft: 0, fling: 0, isFlung: false, base: size, size: 1, sizeGoal: 1, sizeLeft: 0, high: 1, highLeft: 0, flyLeft: 0, isLow: false, isSliding: false, hasSlid: false, lowness: 0, slid: 0 },
      fixed: { cells, w, h, at, wires, count, routes, random, solids: [], crates: [], loose: [], drawn: [], memory: new Map(), hasHunters: false, coins: things.filter(({ type }) => type === 'coin').length, checks: things.filter(({ type }) => type === 'check').length, laps: things.find(({ type }) => type === 'finish')?.laps || 1 },
    };
    g.back = from || middle(first);
    placePlayer(g);
    things.forEach((b, i) => {
      if (Blokken.BLOCKS[b.type].solid && (b.type !== 'belt' || isSide(g))) g.fixed.solids.push(i);
      if (b.type === 'crate') g.fixed.crates.push(i);
      if (b.type === 'ball' || b.type === 'loose') { g.fixed.loose.push(i); makeBody(b); }
      if (b.type === 'lift') Object.assign(b, { fromX: b.x, fromY: b.y, phase: 0 });
      if (b.type === 'door') b.gap = 0;
      if (b.type === 'timer') b.left = wired(g, i, 'start') ? -1 : b.seconds;
      if (b.type === 'counter') b.count = 0;
      if (b.type === 'spawner') Object.assign(b, { made: 0, left: 0, isBusy: !wired(g, i, 'start') });
      if (b.type === 'turret') b.left = b.every;
      if (b.type === 'spot') Object.assign(b, { level: 0, tower: null, left: 0, aim: 0 });
      if (b.type === 'base') b.most = b.health;
      if (b.type === 'buddy') b.dir = g.player.x < b.x ? -1 : 1;
      if (b.type === 'racer') Object.assign(b, { w: 0.8, h: 0.8, angle: g.player.angle, point: 0, round: 0, isDone: false });
      if (wired(g, i, 'komt')) b.isCut = b.gone = b.isWaiting = true; // it comes later
      if (b.type === 'enemy' && (!b.isWaiting || isPlan)) makeEnemy(g, b);
      if ((b.type === 'enemy' || b.type === 'spawner') && b.act === 'chase') g.fixed.hasHunters = true;
      if (b.type === 'crate') b.home = [b.x, b.y];
      if (b.type === 'crate' && b.w === 1 && b.h === 1 && game.control !== 'step') Object.assign(b, { w: 0.94, h: 0.94, x: b.x + 0.03, y: b.y + 0.06, vy: 0 });
      if (b.type === 'crate' && b.isWaiting && !isPlan) Object.assign(b, { x: -99, y: -99 });
    });
    if (!isPlan) for (const b of things.filter(({ type }) => type === 'draw')) makeSlots(g, b);
    if (g.fixed.loose.length) g.fixed.ground = groundOf(g);
    for (const b of things) if (b.type === 'number') g.numbers[b.nr] ??= b.begin;
    // Where everything is that moves along, seen from what it is attached to
    if (!isPlan) for (const [from, to, input] of wires) {
      const [a, b] = [things[from], things[to]];
      if (input !== 'vast' || from === to || !canHold(a.type, b.type)) continue;
      const base = middle(a);
      if (a.type === 'start' && isSide(g)) base.y += 0.5 - size[1] / 2;
      if (a.type === 'enemy' && isSide(g) && a.act !== 'path') base.y = a.y + a.h - 0.38 * a.size;
      g.holds.push({ from, to, dx: middle(b).x - base.x, dy: middle(b).y - base.y });
    }
    return g;
  }
  // The game as it looks before anything moves, for the editor
  function preview(game) {
    const g = start(game, { isPlan: true });
    g.isLit = true;
    g.player.isDown = true; // standing, and not halfway a jump
    g.things.forEach((b, i) => { b.isOn = !wired(g, i, 'aan'); b.gone = b.isCut = false; });
    return g;
  }
  // A copy to try something out with
  const copy = (g) => { const { fixed, game, ...rest } = g; return { ...structuredClone(rest), fixed, game }; };

  const wired = (g, i, input) => (g.fixed.count[`${i}:${input}`] || 0) > 0;
  const powered = (g, i, input, standard) => (wired(g, i, input) ? g.things[i].ins[input] > 0 : standard);
  const happen = (g, kind, thing, more) => g.events.push({ kind, ...(thing ? middle(thing) : {}), ...(thing?.sfx ? { sfx: thing.sfx } : {}), ...more });
  function placePlayer(g) {
    const p = g.player;
    Object.assign(p, { h: p.base[1] * p.size, isLow: false, isSliding: false, lowness: 0 });
    p.x = g.back.x - p.w / 2;
    p.y = isSide(g) ? g.back.y + 0.5 - p.h : g.back.y - p.h / 2;
    Object.assign(p, { vx: 0, vy: 0, speed: 0, to: null, isClimbing: false, ground: -1, isDown: false });
  }
  function end(g, state) {
    if (g.state !== 'play') return;
    g.state = state;
    happen(g, state);
  }
  function hurt(g, { many = 1, back = true } = {}) {
    if (g.player.safe > 0 || g.state !== 'play') return;
    happen(g, 'hurt', g.player);
    g.lives = Math.max(0, g.lives - many);
    if (g.lives <= 0) return end(g, 'lost');
    if (back) { landPush(g); placePlayer(g); g.player.stuck = 0; }
    g.player.safe = 1.5;
  }
  // Halfway a step with a crate: the crate goes where it was going
  function landPush(g) {
    const { push } = g.player;
    if (push) [g.things[push.thing].x, g.things[push.thing].y] = push.to;
    g.player.push = null;
  }
  // The block "Do something to the player"
  const HERO = {
    move(g, b) {
      const p = g.player;
      landPush(g);
      Object.assign(p, { x: b.x + b.w / 2 - p.w / 2, y: isSide(g) ? b.y + b.h - p.h : b.y + b.h / 2 - p.h / 2, vx: 0, vy: 0, speed: 0, to: null, isClimbing: false, isDown: false, port: true });
      happen(g, 'portal', p);
    },
    hurt: (g, b) => hurt(g, b),
    heal(g, b) { g.lives += b.many; happen(g, 'heart', g.player); },
    stop(g, b) { Object.assign(g.player, { stuck: b.seconds, vx: 0, speed: 0 }); happen(g, 'stop', g.player); },
    pace(g, b) { Object.assign(g.player, { pace: b.pace, paceLeft: b.seconds }); happen(g, 'check', g.player); },
    push(g, b) {
      Object.assign(g.player, { vx: b.dx, vy: b.dy, fling: 0.3, isJump: false, isClimbing: false });
      happen(g, 'spring', g.player);
    },
    // Straight ahead. It goes faster than a car that drives behind it
    shoot(g, b) {
      const p = g.player;
      if (isStill(g) || g.shots.length > 200) return;
      const angle = g.game.control === 'car' ? p.angle : p.look ?? (p.dir < 0 ? Math.PI : 0);
      const speed = (b.ammo === 'laser' ? 18 : 11) + (g.game.control === 'car' ? Math.max(0, p.speed) : 0);
      const at = middle(p);
      g.shots.push({ x: at.x + Math.cos(angle) * 0.4, y: at.y + Math.sin(angle) * 0.4, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, left: b.range / speed, isMine: true, ammo: b.ammo, damage: b.damage, color: b.color });
      happen(g, 'shoot', p);
    },
    high(g, b) { Object.assign(g.player, { high: b.pace, highLeft: b.seconds }); happen(g, 'check', g.player); },
    fly(g, b) { g.player.flyLeft = b.seconds; g.player.isClimbing = false; happen(g, 'spring', g.player); },
    rest(g) { Object.assign(g.mine, mostOf(g.mine.level)); happen(g, 'heart', g.player); },
    size(g, b) { if (['step', 'car'].includes(g.game.control)) return; Object.assign(g.player, { sizeGoal: b.pace, sizeLeft: b.seconds }); happen(g, 'check', g.player); },
    safe(g, b) { g.player.safe = Math.max(g.player.safe, b.seconds); happen(g, 'check', g.player); },
  };
  // Bigger or smaller, with the feet on the same spot. Where there is no room it waits
  function grow(g) {
    const p = g.player;
    const goal = p.sizeLeft > 0 ? p.sizeGoal : 1;
    if (p.size !== goal) reshape(g, goal, p.isLow);
  }
  // Gives back if that worked. Taller needs room
  function reshape(g, size, isLow) {
    const p = g.player;
    const [w, h] = [p.base[0] * size, p.base[1] * size * (isLow ? LOW : 1)];
    const next = { x: p.x + p.w / 2 - w / 2, y: isSide(g) ? p.y + p.h - h : p.y + p.h / 2 - h / 2, w, h };
    if ((h > p.h || w > p.w) && wallFor(g, next, -1)) return false;
    Object.assign(p, next, { size, isLow });
    return true;
  }
  // Everything that is attached goes along
  function holdOn(g) {
    for (const hold of g.holds) {
      const [a, b] = [g.things[hold.from], g.things[hold.to]];
      if (hold.isOver) continue;
      const one = a.type === 'start' ? g.player : a.type === 'enemy' ? g.enemies.find(({ from, gone }) => from === a.id && !gone) : a;
      if (!one || one.gone) { // it is gone. What you can pick up stays there, the rest goes too
        if (a.type === 'enemy' ? !hold.isHeld : a.isWaiting) continue; // it still has to come
        hold.isOver = true;
        b.isHeld = false;
        if (!TAKES.has(b.type)) cut(g, b);
        continue;
      }
      hold.isHeld = true;
      b.isHeld = a.type === 'enemy';
      const at = middle(one);
      const side = a.type === 'start' ? one.dir : a.type === 'enemy' ? -one.dir : 1; // what is in front of you stays in front of you
      const now = b.type === 'lift' ? { x: b.fromX, y: b.fromY } : b;
      const dx = at.x + hold.dx * side - b.w / 2 - now.x;
      const dy = at.y + hold.dy - b.h / 2 - now.y;
      if (Math.abs(dx) < EDGE && Math.abs(dy) < EDGE) continue;
      if (b.type === 'lift') { b.fromX += dx; b.fromY += dy; } else if (Blokken.BLOCKS[b.type].solid) shift(g, b, hold.to, dx, dy);
      else { b.x += dx; b.y += dy; }
    }
  }
  const TAKES = new Set(['coin', 'key', 'heart', 'snack']);
  const isFoe = (one) => one.hits !== 'none';
  const paceOf = (p) => (p.paceLeft > 0 ? p.pace : 1);
  function earn(g, many, thing) {
    g.money = Math.max(0, g.money + many);
    if (thing) happen(g, 'coin', thing, { many, sfx: thing.type === 'coin' ? thing.sfx : 0 });
  }

  // ---------- walls ----------
  const cellAt = (g, x, y) => {
    const { cells, w, h } = g.fixed;
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || x >= w) return SOLID;
    if (y < 0) return isSide(g) ? 0 : SOLID;
    if (y >= h) return isSide(g) ? 0 : SOLID;
    return cells[y * w + x];
  };
  const isShut = (b) => !b.gone && !(b.type === 'door' && b.gap > 0.5);
  // The loose thing that this box is in, or -1
  function looseAt(g, box, skip = -1) {
    for (const i of g.fixed.loose) if (i !== skip && isOut(g.things[i]) && Botsen.isIn(box, g.things[i].body)) return i;
    return -1;
  }
  // The deepest of all the loose things that this box is in, see Botsen.wayOut()
  function deepest(g, box) {
    let best = null;
    for (const i of g.fixed.loose) {
      const way = isOut(g.things[i]) && Botsen.wayOut(box, g.things[i].body);
      if (way && (!best || way.deep > best.deep)) best = way;
    }
    return best;
  }
  // Something loose moved into somebody: he goes out again, the shortest way that has no wall. In a tight spot he stays, and the
  // thing itself is pushed away in Botsen.step()
  function squeeze(g, one) {
    for (let tries = 0; tries < 4; tries += 1) {
      const way = deepest(g, one);
      if (!way) return;
      const old = { x: one.x, y: one.y };
      const isFree = [[way.x, way.y], [0, way.y], [way.x, 0]].some(([dx, dy]) => {
        if (Math.abs(dx) + Math.abs(dy) < 1e-4) return false;
        Object.assign(one, { x: old.x + dx, y: old.y + dy });
        if (!solidFor(g, one, -1) && (deepest(g, one)?.deep || 0) < way.deep - 1e-4) return true;
        Object.assign(one, old);
        return false;
      });
      if (!isFree) return;
      if (isSide(g) && one.y < old.y && one.vy > 0) one.vy = 0; // he stands on it
    }
  }
  const wallFor = (g, box, skip) => {
    const wall = solidFor(g, box, skip);
    const i = wall ? -1 : looseAt(g, box, skip);
    if (i < 0) return wall;
    const { x, y, w, h, makes } = g.things[i];
    return { x, y, w, h, thing: i, isIce: makes === 'ice' };
  };
  // What this body is in: a thing, or 'cell', or null
  function solidFor(g, body, skip) {
    for (let y = Math.floor(body.y + EDGE); y <= Math.floor(body.y + body.h - EDGE); y += 1) {
      for (let x = Math.floor(body.x + EDGE); x <= Math.floor(body.x + body.w - EDGE); x += 1) {
        if (cellAt(g, x, y) & SOLID) return { x, y, w: 1, h: 1, isIce: Boolean(cellAt(g, x, y) & ICE), thing: -1 };
      }
    }
    for (const i of g.fixed.solids) {
      const b = g.things[i];
      if (b !== body && i !== skip && isShut(b) && meets(body, b)) return { x: b.x, y: b.y, w: b.w, h: b.h, thing: i };
    }
    return null;
  }
  // Moves over one axis and stops at a wall. Gives back what it bumped into
  function slide(g, body, axis, by, { skip = -1, canPush = false } = {}) {
    if (!by) return null;
    const size = axis === 'x' ? 'w' : 'h';
    const from = body[axis];
    body[axis] += by;
    let bump = null;
    for (let tries = 0; tries < 4; tries += 1) {
      let wall = solidFor(g, body, skip);
      if (!wall) break;
      const thing = g.things[wall.thing];
      if (canPush && thing?.type === 'crate' && !(isSide(g) && axis === 'y')) {
        slide(g, thing, axis, by * 0.7);
        thing.pushed = g.tick;
        wall = { ...wall, x: thing.x, y: thing.y };
      }
      bump = wall;
      body[axis] = by > 0 ? wall[axis] - body[size] : wall[axis] + wall[size];
    }
    return g.fixed.loose.length ? againstLoose(g, body, axis, from, canPush) || bump : bump;
  }

  // Somebody walks against or falls on something loose, and that can lie at any angle
  function againstLoose(g, box, axis, from, canPush) {
    const i = looseAt(g, box);
    if (i < 0) return null;
    const goal = box[axis];
    box[axis] = from;
    const was = deepest(g, box);
    if (was) { // it was in it already: he can get out, but not further in
      box[axis] = goal;
      if ((deepest(g, box)?.deep || 0) <= was.deep + 1e-4) return null;
      box[axis] = from;
      const { x, y, w, h, makes } = g.things[i];
      return { x, y, w, h, thing: i, isIce: makes === 'ice' };
    }
    let [low, high] = [0, 1];
    for (let n = 0; n < 6; n += 1) {
      const half = (low + high) / 2;
      box[axis] = from + (goal - from) * half;
      if (looseAt(g, box) >= 0) high = half; else low = half;
    }
    box[axis] = from + (goal - from) * low;
    const b = g.things[i];
    if (axis === 'x' && isSide(g) && box.isDown) { // up a slope, or over something small
      const old = { x: box.x, y: box.y };
      box.x = goal;
      for (const up of b.type === 'drawn' ? [0.08, 0.16, 0.26, 0.36] : [0.08, 0.16, 0.26]) { box.y = old.y - up; if (!wallFor(g, box, -1)) return null; }
      Object.assign(box, old);
    }
    const { body } = b;
    const speed = (goal - from) / DT;
    if (canPush) { body[axis === 'x' ? 'vx' : 'vy'] = toward(body[axis === 'x' ? 'vx' : 'vy'], speed * 0.6, Math.min(4, 1.5 * body.im)); g.quiet = 0; }
    else if (axis === 'y' && speed > 0) push(body, middle(box).x, b.y, 0, 0.9 * GRAVITY * DT); // his weight, where he stands
    return { x: b.x, y: b.y, w: b.w, h: b.h, thing: i, isIce: b.makes === 'ice' };
  }

  // ---------- drawing ----------
  // Every drawing area has a few things of the type 'drawn' from the start, that are not there until somebody draws. They are
  // among the loose things. Lines that touch each other are one thing. What does not move is in one piece
  const SLOTS = 8;
  const THICK = 0.28;
  function makeSlots(g, b) {
    Object.assign(b, { strokes: [], drawn: 0, slots: [] });
    for (let n = 0; n < (b.makes === 'loose' ? SLOTS : 1); n += 1) {
      const i = g.things.length;
      const { makes, color, high, weight, bounce } = b;
      g.things.push({ id: `${b.id}/${n}`, of: b.id, type: 'drawn', x: b.x, y: b.y, w: 1, h: 1, makes, color, high, weight, bounce, gone: true, on: false, ins: {}, was: {}, isStuck: makes !== 'loose', isSoft: makes === 'ladder' || makes === 'lava' });
      g.fixed.at.set(`${b.id}/${n}`, i);
      g.fixed.drawn.push(i);
      if (!g.things[i].isSoft) g.fixed.loose.push(i);
      b.slots.push(i);
    }
  }
  const canDraw = (g, b) => b.type === 'draw' && !b.gone && b.isOn !== false && (!b.times || b.drawn < b.times);
  const inDrawn = (g, box, makes = null, less = 0.03) => g.fixed.drawn.some((i) => { const b = g.things[i]; return !b.gone && (makes ? b.makes === makes : !b.isSoft) && meets(box, b) && Botsen.isIn(box, b.body, less); });
  const longOf = (line) => line.reduce((sum, [x, y], i) => sum + (i ? Math.hypot(x - line[i - 1][0], y - line[i - 1][1]) : 0), 0);
  // Only the points that matter
  function simple(line, by = 0.05) {
    if (line.length < 3) return line;
    const [[ax, ay], [bx, by_]] = [line[0], line.at(-1)];
    const long = Math.hypot(bx - ax, by_ - ay);
    let [most, at] = [0, 0];
    for (let i = 1; i < line.length - 1; i += 1) {
      const [x, y] = line[i];
      const away = long < 1e-6 ? Math.hypot(x - ax, y - ay) : Math.abs((bx - ax) * (ay - y) - (ax - x) * (by_ - ay)) / long;
      if (away > most) [most, at] = [away, i];
    }
    return most <= by ? [line[0], line.at(-1)] : [...simple(line.slice(0, at + 1), by).slice(0, -1), ...simple(line.slice(at), by)];
  }
  // One straight piece of a line, as a shape. A dot is a short piece
  function pieceOf([ax, ay], [bx, by]) {
    const long = Math.hypot(bx - ax, by - ay);
    const [dx, dy] = long > 1e-6 ? [(bx - ax) / long, (by - ay) / long] : [1, 0];
    const t = THICK / 2;
    const [ex, ey] = [dx * t * 0.6, dy * t * 0.6];
    return [[ax - ex + dy * t, ay - ey - dx * t], [bx + ex + dy * t, by + ey - dx * t], [bx + ex - dy * t, by + ey + dx * t], [ax - ex - dy * t, ay - ey + dx * t]];
  }
  const piecesOf = (line) => (line.length === 1 ? [pieceOf(line[0], line[0])] : line.slice(1).map((point, i) => pieceOf(line[i], point)));
  function wipe(g, b) {
    b.strokes = [];
    for (const i of b.slots || []) g.things[i].gone = true;
    g.quiet = 0;
  }
  // What came from the screen, so it can not be trusted: only inside the area, and not more than there is ink
  function cleanLines(b, lines) {
    const t = THICK / 2;
    let ink = b.ink || Infinity;
    const list = [];
    for (const line of lines.slice(0, 60)) {
      const all = [];
      for (const point of (Array.isArray(line) ? line : []).slice(0, 3000)) {
        if (!Array.isArray(point) || !point.every(Number.isFinite)) continue;
        const next = [clamp(point[0], b.x + t, b.x + b.w - t), clamp(point[1], b.y + t, b.y + b.h - t)];
        const last = all.at(-1);
        const way = last ? Math.hypot(next[0] - last[0], next[1] - last[1]) : 0;
        if (last && way < 1e-6) continue;
        if (way > ink) { if (ink > 0.05) all.push([last[0] + ((next[0] - last[0]) * ink) / way, last[1] + ((next[1] - last[1]) * ink) / way]); ink = 0; break; }
        ink -= way;
        all.push(next);
      }
      if (all.length) list.push(simple(all));
      if (ink <= 0) break;
    }
    return list;
  }
  function drawn(g, b, lines) {
    wipe(g, b);
    b.strokes = cleanLines(b, lines);
    b.drawn += 1;
    const first = g.things[b.slots[0]];
    // Nothing solid inside somebody, and nothing loose inside a wall: there the line has a gap
    const people = first.isSoft ? [] : [...(isStill(g) ? [] : [g.player]), ...g.enemies];
    const isFull = (pts) => { const body = { cx: 0, cy: 0, a: 0, pts }; return people.some((one) => Botsen.isIn(one, body, -0.03)) || (!first.isStuck && pts.some(([x, y]) => cellAt(g, x, y) & SOLID)); };
    const cut_ = (line) => line.flatMap((point, i) => { // short pieces, so the gap is not bigger than it has to be
      if (!i) return [point];
      const [x, y] = line[i - 1];
      const many = people.length || !first.isStuck ? Math.ceil(Math.hypot(point[0] - x, point[1] - y) / 0.4) : 1;
      return Array.from({ length: many }, (_, n) => [x + ((point[0] - x) * (n + 1)) / many, y + ((point[1] - y) * (n + 1)) / many]);
    });
    const runs = []; // lines without gaps
    for (const line of b.strokes) {
      const points = cut_(line);
      let now = null;
      const ends = points.length === 1 ? [[points[0], points[0]]] : points.slice(1).map((point, i) => [points[i], point]);
      for (const [from, to] of ends) {
        if (isFull(pieceOf(from, to))) { now = null; continue; }
        if (now) now.push(to); else runs.push(now = from === to ? [from] : [from, to]);
      }
    }
    const groups = [];
    for (const run of runs.map((line) => simple(line, 0.02))) {
      const pieces = piecesOf(run);
      const isAt = (group) => first.isStuck || group.pieces.some((one) => pieces.some((other) => touches(one, other)));
      const same = groups.filter(isAt);
      const all = { lines: [run, ...same.flatMap((one) => one.lines)], pieces: [...pieces, ...same.flatMap((one) => one.pieces)] };
      for (const one of same) groups.splice(groups.indexOf(one), 1);
      groups.push(all);
    }
    while (groups.length > b.slots.length) { const last = groups.pop(); groups.at(-1).lines.push(...last.lines); groups.at(-1).pieces.push(...last.pieces); }
    groups.forEach(({ lines: own, pieces }, n) => {
      const one = g.things[b.slots[n]];
      const body = Botsen.body({ x: 0, y: 0, parts: pieces, isFixed: one.isStuck, weight: one.weight, bounce: one.makes === 'bounce' ? 0.9 : one.makes === 'loose' ? one.bounce : 0, grip: one.makes === 'ice' ? 0.02 : 0.7, more: { key: one.id, isHeld: false } });
      Object.assign(one, { body, gone: false, port: false, lines: own.map((line) => line.map(([x, y]) => [x - body.cx, y - body.cy])) });
      sync(one);
    });
    happen(g, groups.length ? 'appear' : 'cut', b);
  }
  const touches = (one, other) => { // two pieces: are the corners or middles of one near the other?
    const at = (pts) => Botsen.place({ cx: 0, cy: 0, a: 0, pts });
    const [a, b] = [at(one), at(other)];
    return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h && [one, other].every((pts) => pts.every(([ax, ay], i) => { // is there a side with everything of the other one behind it?
      const [bx, by] = pts[(i + 1) % 4];
      return (pts === one ? other : one).some(([x, y]) => (by - ay) * (x - ax) + (ax - bx) * (y - ay) < 0.02);
    }));
  };

  // ---------- loose things ----------
  // A ball or a loose block has a body of spel-botsen.js. b.x, b.y, b.w and b.h are the box around it, so everything else can
  // look at it like at any other thing. b.base is where it was put.
  const isOut = (b) => !b.gone && !b.isSoft && Boolean(b.body) && (b.type !== 'ball' || b.state === 'out');
  const TOP_DRAG = 1.6; // seen from above nothing falls, it slides and stops
  const push = (body, x, y, px, py) => {
    body.vx += px * body.im;
    body.vy += py * body.im;
    body.va += ((x - body.cx) * py - (y - body.cy) * px) * body.ii;
  };
  function makeBody(b) {
    b.base ||= { x: b.x, y: b.y, w: b.w, h: b.h };
    const { x, y, w, h } = b.base;
    Object.assign(b, { x, y, w, h, sore: 0, port: false });
    const more = { key: b.id, isHeld: false };
    const { weight, bounce } = b;
    if (b.type === 'ball' || b.shape === 'round') {
      const r = Math.min(w, h) * (b.type === 'ball' ? 0.42 : 0.49);
      b.body = Botsen.body({ x: x + w / 2, y: b.type === 'ball' ? y + h / 2 : y + h - r, r, weight, bounce, grip: 0.6, more });
      if (b.type === 'ball') Object.assign(b, { state: b.way === 'move' ? 'out' : 'ready', left: b.tries, isUsed: false, pull: null });
      return;
    }
    let [wide, high] = [w - 0.02, h - 0.02];
    let up = 0;
    if (b.shape === 'plank') { if (w >= h) { high = 0.4; up = (h - high) / 2; } else wide = 0.4; }
    const pts = b.shape === 'ramp' ? [[0, -high / 2], [wide / 2, high / 2], [-wide / 2, high / 2]] : Botsen.rect(wide, high);
    b.body = Botsen.body({ x: x + w / 2, y: y + h / 2 + up, pts, weight, bounce, grip: 0.7, more });
    b.isHanging = b.hang;
  }
  // The walls as a few big boxes: with a box for every cell a ball would trip over the seams
  function groundOf(g) {
    const { w, h } = g.fixed;
    const done = new Uint8Array(w * h);
    const isWall = (x, y) => !done[y * w + x] && cellAt(g, x, y) & SOLID;
    const list = [];
    const add = (x, y, wide, high, grip) => list.push(Botsen.body({ x: x + wide / 2, y: y + high / 2, pts: Botsen.rect(wide, high), grip, isFixed: true, more: { key: `g${list.length}` } }));
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        if (!isWall(x, y)) continue;
        const kind = cellAt(g, x, y);
        const isSame = (cx, cy) => isWall(cx, cy) && cellAt(g, cx, cy) === kind;
        let [wide, high] = [1, 1];
        while (x + wide < w && isSame(x + wide, y)) wide += 1;
        while (y + high < h && Array.from({ length: wide }, (_, n) => isSame(x + n, y + high)).every(Boolean)) high += 1;
        for (let n = 0; n < high; n += 1) done.fill(1, (y + n) * w + x, (y + n) * w + x + wide);
        add(x, y, wide, high, kind & ICE ? 0.02 : 0.7);
      }
    }
    if (!isSide(g)) for (const [x, y, wide, high] of [[-2, -2, w + 4, 2], [-2, h, w + 4, 2], [-2, 0, 2, h], [w, 0, 2, h]]) add(x, y, wide, high, 0.5);
    return list;
  }
  const boxBody = (box, more) => Botsen.body({ x: box.x + box.w / 2, y: box.y + box.h / 2, pts: Botsen.rect(box.w, box.h), grip: 0.6, isFixed: true, more });
  // An enemy that stands still can be knocked over, in a game with loose things from the side
  const canTumble = (g, one) => g.fixed.loose.length > 0 && isSide(g) && one.act === 'still';

  function breakIt(g, b) {
    if (b.gone) return;
    b.gone = b.on = true;
    b.isBroken = true;
    happen(g, 'break', b, { color: b.color, size: Math.max(b.base.w, b.base.h) });
    if (b.reward) earn(g, b.reward, b);
    if (b.boom) explode(g, middle(b), b.boom, b);
  }
  function knock(g, b, speed) {
    if (b.type !== 'loose' || !b.strength || g.tick < 45 || speed < b.strength * 0.35) return;
    b.sore += speed / b.strength;
    if (b.sore >= 1) breakIt(g, b); else happen(g, 'thud', b);
  }
  function explode(g, at, size, from) {
    happen(g, 'boom', { ...at, w: 0, h: 0 }, { size, sfx: 0 });
    g.quiet = 0;
    const strong = (box) => Math.max(0, 1 - Math.max(0, far(at, middle(box)) - Math.min(box.w, box.h) / 2) / size);
    const throwAway = (body, part) => {
      const way = Math.hypot(body.cx - at.x, body.cy - at.y) || 1;
      body.vx += ((body.cx - at.x) / way) * part * 16;
      body.vy += ((body.cy - at.y) / way) * part * 16 - (isSide(g) ? part * 5 : 0);
      body.va += (body.cx - at.x) * part * 3;
    };
    for (const i of g.fixed.loose) {
      const b = g.things[i];
      const part = b !== from && !b.isStuck && isOut(b) ? strong(b) : 0;
      if (!part) continue;
      b.isHanging = false;
      throwAway(b.body, part);
      knock(g, b, part * 24);
    }
    for (const one of g.enemies) {
      const part = one.gone ? 0 : strong(one);
      if (!part) continue;
      if (one.body) throwAway(one.body, part);
      harm(g, one, Math.ceil(part * 4));
    }
    for (const b of g.things) if (b.shot && !b.gone && strong(b)) b.wasShot = g.tick + 1;
    if (!isStill(g) && strong(g.player) > 0.2) hurt(g);
  }

  // How far it is pulled: from its place to the finger, and never further than it can
  function pullTo(b, at) {
    const home = middle(b.base);
    const [dx, dy] = [at.x - home.x, at.y - home.y];
    const way = Math.hypot(dx, dy);
    const part = way > b.far ? b.far / way : 1;
    return { x: dx * part, y: dy * part };
  }
  const speedOf = (b) => ({ x: (-b.pull.x / b.far) * b.power, y: (-b.pull.y / b.far) * b.power });
  // Can you grab it now?
  const canDrag = (g, b) => b.type === 'ball' && !b.gone && b.seen !== false && (b.way === 'move' ? b.tries === 0 || b.left > 0 : b.state === 'ready');
  // The dots: where it goes when you let go, until it hits something
  function pathOf(g, b) {
    const list = [];
    if (!b.pull || Math.hypot(b.pull.x, b.pull.y) < 0.25) return list;
    const home = middle(b.base);
    const at = { x: home.x + b.pull.x, y: home.y + b.pull.y };
    const speed = speedOf(b);
    for (let n = 1; n <= 66; n += 1) {
      const slower = 1 - DT * ((isSide(g) ? 0 : TOP_DRAG) + 0.05);
      if (isSide(g)) speed.y += GRAVITY * g.game.gravity * DT;
      speed.x *= slower;
      speed.y *= slower;
      at.x += speed.x * DT;
      at.y += speed.y * DT;
      if (n % 5 === 0) list.push({ ...at });
      if (cellAt(g, at.x, at.y) & SOLID && at.x > 0 && at.x < g.fixed.w) break;
    }
    return list;
  }
  function moveBall(g, b, i, drag) {
    const { body } = b;
    if (rises(b, 'nieuw') && b.tries) { b.left += rises(b, 'nieuw'); b.on = false; if (b.state === 'empty') toHome(g, b); }
    const isMine = drag && drag.id === b.id && Number.isFinite(drag.x) && Number.isFinite(drag.y);
    if (isMine && !b.isDragged && !b.isRefused) {
      if (canDrag(g, b)) { b.isDragged = true; b.isUsed = true; happen(g, 'grab', b); if (b.way === 'move' && b.tries) b.left -= 1; }
      else b.isRefused = true;
    }
    if (!isMine) b.isRefused = false;
    if (b.way === 'move') {
      body.isHeld = b.isDragged && isMine;
      b.isDragged = body.isHeld;
      if (body.isHeld) {
        const [dx, dy] = [drag.x - body.cx, drag.y - body.cy];
        const way = Math.hypot(dx, dy);
        const speed = Math.min(b.power, way * 14);
        body.vx = way ? (dx / way) * speed : 0;
        body.vy = way ? (dy / way) * speed : 0;
        g.quiet = 0;
      }
    } else if (b.state === 'ready') {
      const home = middle(b.base);
      if (isMine && b.isDragged) b.pull = pullTo(b, drag);
      else if (b.isDragged) {
        b.isDragged = false;
        if (Math.hypot(b.pull.x, b.pull.y) < 0.25) { b.pull = null; b.isUsed = false; }
        else {
          const speed = speedOf(b);
          Object.assign(body, { vx: speed.x, vy: speed.y, va: 0 });
          Object.assign(b, { state: 'out', pull: null, since: g.tick, slow: 0, isBoomed: false });
          if (b.tries) b.left -= 1;
          g.quiet = 0;
          happen(g, 'launch', b);
          return;
        }
      }
      body.cx = home.x + (b.pull?.x || 0);
      body.cy = home.y + (b.pull?.y || 0);
      sync(b);
      return;
    } else if (b.state === 'out') {
      b.slow = Math.hypot(body.vx, body.vy) < 0.6 ? b.slow + 1 : 0;
      if (b.slow > 40 || g.tick - b.since > 480 || b.isBoomed) toHome(g, b);
    }
    // Used up, and nothing moves any more: then the wire can say that it is over
    if (b.tries && b.left <= 0 && !b.isDragged && (b.state === 'empty' || b.way === 'move') && (g.quiet > 30 || g.tick - (b.over ||= g.tick) > 480)) b.on = true;
    if (b.left > 0 || b.isDragged) b.over = 0;
  }
  function toHome(g, b) {
    if (b.state === 'out') happen(g, 'cut', b, { sfx: -1 });
    makeAgain(b);
    if (b.tries && b.left <= 0) { b.state = 'empty'; b.isAway = true; return; }
    happen(g, 'appear', b, { sfx: -1 });
  }
  function makeAgain(b) { // its place, but not its tries
    const { left } = b;
    makeBody(b);
    Object.assign(b, { left, isAway: false, isUsed: true });
  }
  function sync(b) {
    const { x, y, w, h } = Botsen.place(b.body);
    Object.assign(b, { x, y, w, h });
  }
  // What a ball can take or push while it flies by
  function flyBy(g, b) {
    for (const one of g.things) {
      if (one.gone || !one.shot || Blokken.BLOCKS[one.type].solid) continue;
      const isIn = meets(b, one);
      const was = one.isBalled === b.id;
      if (isIn && !was) { one.wasShot = g.tick + 1; one.isBalled = b.id; } else if (!isIn && was) one.isBalled = null;
    }
  }
  function around(g, b, body) { // the place it is in
    const cell = cellAt(g, body.cx, body.cy);
    if (cell & WATER && body.cy > 0) {
      if (isSide(g)) body.vy -= GRAVITY * g.game.gravity * DT * Math.min(2, 1.3 / (b.weight || 1));
      body.vx *= 0.97;
      body.vy *= 0.95;
      body.va *= 0.95;
      g.quiet = Math.min(g.quiet, 5);
    }
    for (const one of g.things) {
      if (one.gone) continue;
      if (one.type === 'wind' && one.isOn && meets(b, one)) { body.vx += one.dx * DT; body.vy += one.dy * DT; g.quiet = 0; }
      if (one.type === 'spring' && isSide(g) && body.vy > 1 && meets(b, one)) { body.vy = -Math.sqrt(2 * GRAVITY * g.game.gravity * one.high); one.hit = g.tick; happen(g, 'spring', one); g.quiet = 0; }
      if (one.type === 'belt' && !isSide(g) && one.isOn && meets(b, one)) { body.cx += one.speed * DT; g.quiet = 0; }
    }
    if (b.type) goBody(g, b, body);
    const isLost = body.cy > g.fixed.h + 3 || body.cx < -4 || body.cx > g.fixed.w + 4;
    return cell & LAVA && body.cy > 0 ? 'lava' : isLost ? 'lost' : null;
  }
  function goBody(g, b, body) {
    const portals = g.things.filter(({ type, gone, use }) => type === 'portal' && !gone && !use);
    const here = portals.find((one) => meets(b, one, 0.2));
    if (!here) { b.port = false; return; }
    if (b.port) return;
    const pair = portals.filter(({ pair: number }) => number === here.pair);
    const there = pair[(pair.indexOf(here) + 1) % pair.length];
    if (there === here) return;
    happen(g, 'portal', b, { sfx: here.sfx });
    Object.assign(body, { cx: middle(there).x, cy: middle(there).y });
    b.port = true;
    sync(b);
  }
  function runLoose(g, input) {
    if (!g.fixed.loose.length) return;
    g.quiet = g.quiet ?? 0;
    const bodies = [];
    const who = new Map(); // body: its thing or enemy
    const fixed = [...g.fixed.ground];
    const add = (list, body, one) => { list.push(body); who.set(body, one); };
    for (const i of g.fixed.loose) {
      const b = g.things[i];
      if (b.type === 'ball' && !b.gone) moveBall(g, b, i, input.drag);
      if (!isOut(b) || b.isAway) continue;
      if (b.isStuck) add(fixed, b.body, b); else if (b.isHanging) add(fixed, { ...b.body, im: 0, ii: 0 }, b); else add(bodies, b.body, b);
    }
    // What moves by itself wakes up what lies still
    let sum = 0;
    for (const i of g.fixed.solids) {
      const b = g.things[i];
      const isThere = isShut(b);
      sum += (b.x * 7 + b.y * 13 + 1) * (isThere ? 1 : 0) + (b.type === 'belt' && b.isOn ? 3 : 0);
      if (!isThere) continue;
      const old = b.last || b;
      add(fixed, boxBody(b, { key: `t${i}`, vx: clamp((b.x - old.x) / DT, -20, 20), vy: clamp((b.y - old.y) / DT, -20, 20), belt: b.type === 'belt' && b.isOn ? b.speed : 0 }), b);
      b.last = { x: b.x, y: b.y };
    }
    const walkers = isStill(g) ? [] : [g.player];
    for (const one of g.enemies) {
      if (one.gone) continue;
      if (canTumble(g, one)) {
        one.body ||= Botsen.body({ x: one.x + one.w / 2, y: one.y + one.h / 2, pts: Botsen.rect(one.w, one.h), weight: 1, grip: 0.7, more: { key: `e${one.id}` } });
        add(bodies, one.body, one);
      } else walkers.push(one);
    }
    for (const b of g.things) if (b.type === 'racer' && !b.gone) walkers.push(b);
    for (const one of walkers) {
      const near = { x: one.x - 0.2, y: one.y - 0.2, w: one.w + 0.4, h: one.h + 0.4 };
      if (!g.fixed.loose.some((i) => isOut(g.things[i]) && meets(near, g.things[i]))) continue;
      sum += one.x + one.y;
      add(fixed, boxBody(one, { key: one === g.player ? 'p' : `w${one.id}` }), one);
    }
    sum += bodies.length * 1000;
    if (Math.abs(sum - (g.sum ?? sum)) > 1e-4) g.quiet = 0;
    g.sum = sum;
    if (g.quiet > 40) return;

    const hits = [];
    Botsen.step(bodies, fixed, { gravity: isSide(g) ? GRAVITY * g.game.gravity : 0, drag: isSide(g) ? 0 : TOP_DRAG, memory: g.fixed.memory, onHit: (a, b, speed, x, y) => hits.push([who.get(a), who.get(b), speed, x, y, a.im, b.im]) });
    let fastest = 0;
    const isMoved = []; // who walks, and can be pushed
    if (!isStill(g) && g.game.control !== 'step') isMoved.push(g.player);
    if (isSide(g)) isMoved.push(...walkers.filter((one) => one !== g.player && !one.type && !['path', 'fly'].includes(one.act)));
    for (const body of bodies) {
      const one = who.get(body);
      if (one.type) sync(one); else { one.x = body.cx - one.w / 2; one.y = body.cy - one.h / 2; one.isDown = true; }
      fastest = Math.max(fastest, Math.hypot(body.vx, body.vy), Math.abs(body.va) * 0.6);
    }
    for (const one of isMoved) squeeze(g, one);
    g.quiet = fastest < 0.25 ? g.quiet + 1 : 0;
    if (g.quiet > 40) for (const body of bodies) Object.assign(body, { vx: 0, vy: 0, va: 0 });
    for (const [one, other, speed, x, y, im, om] of hits) {
      const share = im && om ? 2 / (im + om) : 0; // something light does not break something heavy
      onKnock(g, one, other, share ? speed * share * im : speed, { x, y });
      onKnock(g, other, one, share ? speed * share * om : speed, { x, y });
    }
    for (const body of bodies) {
      const one = who.get(body);
      if (one.gone) continue;
      if (one.type === 'ball' && one.isUsed) flyBy(g, one);
      const end_ = around(g, one, body);
      if (!end_) continue;
      if (one.type === 'ball') {
        if (one.way === 'pull') one.isBoomed = true;
        else { makeAgain(one); happen(g, 'appear', one, { sfx: -1 }); }
      } else if (one.type) { one.gone = one.on = true; if (end_ === 'lava') happen(g, 'gone', one, { color: one.color }); } else { one.gone = true; happen(g, 'gone', one, { color: one.color }); }
    }
  }
  // one was hit by other, this hard. Something heavy that is hit by something light hardly feels it
  function onKnock(g, one, other, speed, at) {
    if (!one || one.gone || (other && !other.type && !other.body)) return; // somebody who walks does not hit anything
    if (one.isHanging && speed > 1.5) { one.isHanging = false; g.quiet = 0; }
    if (one.type === 'ball') {
      if (one.boom && one.isUsed && !one.isBoomed && speed > 3 && (one.way === 'pull' || !one.isDragged)) { one.isBoomed = one.way === 'pull'; explode(g, at, one.boom, one); if (one.way === 'move') { makeAgain(one); happen(g, 'appear', one, { sfx: -1 }); } }
      else if (speed > 4) happen(g, 'thud', one);
    } else if (one.type === 'loose') knock(g, one, speed);
    else if (one.type === 'drawn') { if (speed > 5 && !one.isStuck) happen(g, 'thud', one); }
    else if (one.type) { if (other?.type === 'ball') { if (one.type === 'racer') { one.dazed = 1.2; happen(g, 'hit', one); } else if (one.shot) one.wasShot = g.tick + 1; } } // a door, or another car
    else if (one !== g.player && g.tick > 45 && speed > (other?.type ? 4 : 9)) harm(g, one, Math.max(1, Math.floor(speed / 5)));
  }

  // ---------- things ----------
  const rises = (b, input) => Math.max(0, (b.ins[input] || 0) - (b.was[input] || 0));
  function pulse(g, b) { b.until = g.tick + 2; }

  // Friends who play the same game now (spel-samen.js): input.others, where they are. They can hold a button or a door for you
  const isFriendAt = (g, b, less) => Boolean(g.asks.others?.some((one) => meets(one, b, less)));
  function isPressed(g, b, who) {
    const { player } = g;
    const less = isSide(g) ? 0.05 : 0.2;
    if ((who === 'any' || who === 'player') && b.type !== 'note' && !b.price && isFriendAt(g, b, less)) return true; // not with your coins
    if ((who === 'any' || who === 'crate') && g.fixed.loose.some((i) => { const one = g.things[i]; return isOut(one) && !one.isAway && !one.isStuck && meets(one, b, less) && (!one.body.parts || Botsen.isIn(b, one.body, less)); })) return true;
    if (isStill(g) && who !== 'enemy') return false;
    if (g.game.control === 'mouse') return false;
    if ((who === 'any' || who === 'player') && meets(player, b, less)) return true;
    if ((who === 'any' || who === 'crate') && g.fixed.crates.some((i) => meets(g.things[i], b, less))) return true;
    return who === 'enemy' && g.enemies.some((one) => meets(one, b, less));
  }

  function moveLift(g, b, i) {
    const isOn = powered(g, i, 'aan', true);
    if (b.way === 'power') b.phase = toward(b.phase, isOn ? 1 : 0, DT / b.seconds);
    else if (isOn) b.phase = (b.phase + DT / b.seconds) % 2;
    const part = (1 - Math.cos(b.phase * Math.PI)) / 2;
    const dx = b.fromX + b.dx * part - b.x;
    const dy = b.fromY + b.dy * part - b.y;
    b.on = part > 0.98;
    if (dx || dy) shift(g, b, i, dx, dy);
  }
  // Moves something you can stand on, with everybody who stands on it or is in the way
  function shift(g, b, i, dx, dy) {
    const others = [g.player, ...g.fixed.crates.map((n) => g.things[n]), ...g.enemies];
    const riders = isSide(g) ? others.filter((one) => Math.abs(one.y + one.h - b.y) < 0.09 && one.x + one.w > b.x && one.x < b.x + b.w && !(one.vy < 0)) : [];
    b.x += dx;
    b.y += dy;
    for (const one of others) {
      const isRider = riders.includes(one);
      if (!isRider && !meets(one, b)) continue;
      slide(g, one, 'x', dx, { skip: i });
      slide(g, one, 'y', isRider ? b.y - one.h - one.y : dy, { skip: i });
      if (one === g.player && meets(one, b, 0.15)) hurt(g); // squeezed
    }
  }

  // Out of the game. It keeps giving power when it was on
  function cut(g, b) {
    const isThere = !b.gone;
    b.isCut = b.gone = true;
    if (b.type === 'enemy') { for (const one of g.enemies) if (one.from === b.id) one.gone = true; }
    if (isThere && !['zone', 'spawner', 'press'].includes(b.type) && b.seen !== false) happen(g, 'cut', b);
    if (b.type === 'draw') wipe(g, b);
    if (b.type === 'crate') Object.assign(b, { x: -99, y: -99 }); // nothing can bump into it there
    g.quiet = 0;
  }
  function appear(g, b) {
    b.gone = b.isCut = b.isWaiting = b.on = false;
    if (b.type === 'enemy') makeEnemy(g, b);
    if (b.type === 'crate') [b.x, b.y] = b.home;
    if (b.body) { makeBody(b); g.quiet = 0; }
    if (!['zone', 'spawner', 'press'].includes(b.type) && b.seen !== false) happen(g, 'appear', b);
  }
  const BALL_TAKES = new Set(['coin', 'key', 'heart', 'snack', 'finish']);
  function runThing(g, b, i) {
    if (b.gone && rises(b, 'komt')) appear(g, b);
    if (b.isCut) return;
    if (rises(b, 'weg')) return cut(g, b);
    const p = g.player;
    const isTouched = !b.gone && !(b.isHeld && TAKES.has(b.type)) && ((!isStill(g) && meets(p, b, 0.08)) || (BALL_TAKES.has(b.type) && g.fixed.loose.some((n) => { const one = g.things[n]; return one.type === 'ball' && one.isUsed && !one.isAway && isOut(one) && meets(one, b, 0.05); })));
    const isUsed = b.use && b.type !== 'portal' && !b.gone && canUse(g, b) && g.isAsking;
    const take = (kind) => { b.gone = b.on = true; happen(g, kind, b); };
    switch (b.type) {
      case 'lift': moveLift(g, b, i); break;
      case 'draw':
        b.isOn = powered(g, i, 'aan', true);
        if (rises(b, 'wis')) { if (b.strokes.length) happen(g, 'cut', b); wipe(g, b); b.drawn = 0; }
        if (g.draws === null && canDraw(g, b) && (b.click === g.tick || (g.isUsing && canUse(g, b)))) { g.draws = b.id; happen(g, 'button', b); }
        b.on = b.strokes.length > 0;
        break;
      case 'drawn':
        if (b.makes !== 'lava' || b.gone) break;
        if (!isStill(g) && meets(p, b) && Botsen.isIn(p, b.body, 0.1)) hurt(g);
        for (const one of g.enemies) if (!one.gone && isFoe(one) && meets(one, b) && Botsen.isIn(one, b.body, 0.1)) { one.gone = true; happen(g, 'gone', one, { color: one.color }); }
        break;
      case 'belt':
        b.isOn = powered(g, i, 'aan', true);
        if (!isSide(g) && b.isOn) for (const one of [p, ...g.fixed.crates.map((n) => g.things[n])]) if (g.game.control !== 'step' && meets(one, b, 0.1)) slide(g, one, 'x', b.speed * DT);
        break;
      case 'spring':
        if (isSide(g) && isTouched && p.vy > 0.5) {
          p.vy = -Math.sqrt(2 * GRAVITY * g.game.gravity * b.high);
          p.isJump = false;
          b.hit = g.tick;
          pulse(g, b);
          happen(g, 'spring', b);
        }
        b.on = g.tick < b.until;
        break;
      case 'portal': b.on = g.tick < b.until; break; // see goThrough
      case 'crate': b.on = g.tick - (b.pushed ?? -9) < 3 || g.player.push?.thing === i; break;
      case 'start': b.on = true; break;
      case 'number': {
        const now = rises(b, 'reset') ? b.begin : g.numbers[b.nr] + (rises(b, 'plus') - rises(b, 'min')) * b.step;
        g.numbers[b.nr] = clamp(Math.round(now * 100) / 100, -999999, 999999);
        b.on = { more: now >= b.target, less: now <= b.target, same: g.numbers[b.nr] === b.target }[b.when];
        break;
      }
      case 'door': {
        if ((b.click === g.tick || b.wasShot === g.tick) || isUsed) b.isTapped = !b.isTapped;
        const isOpen = Boolean((b.touch && !isStill(g) && (meets(p, b, -0.35) || isFriendAt(g, b, -0.35))) || b.isTapped || (b.power && b.ins.open > 0));
        const isBlocked = b.gap > 0.5 && [p, ...g.enemies, ...g.fixed.crates.map((n) => g.things[n])].some((one) => meets(one, b));
        if (isOpen !== b.on) happen(g, 'door', b);
        b.on = isOpen;
        b.gap = toward(b.gap, isOpen || isBlocked ? 1 : 0, DT * 4);
        break;
      }
      case 'wind':
        b.isOn = powered(g, i, 'aan', true);
        if (b.isOn && isTouched && g.game.control !== 'step') { p.vx += b.dx * DT; p.vy += b.dy * DT; if (g.game.control === 'walk') { slide(g, p, 'x', b.dx * DT * 0.15); slide(g, p, 'y', b.dy * DT * 0.15); } }
        break;
      case 'button': {
        const isIn = Boolean((b.touch && isPressed(g, b, 'any')) || b.click === g.tick || b.wasShot === g.tick || isUsed || (b.power && b.ins.aan > 0));
        if (isIn && !b.isIn) {
          b.isPaid = g.money >= b.price;
          if (b.isPaid && b.price && !(b.mode === 'once' && b.on)) g.money -= b.price;
          happen(g, b.isPaid ? 'button' : 'poor', b);
        }
        if (b.mode === 'hold') b.on = isIn && b.isPaid;
        else if (isIn && !b.isIn && b.isPaid) b.on = b.mode === 'once' ? true : !b.on;
        b.isIn = isIn;
        if (b.on && b.mode === 'once' && isStill(g)) b.gone = true; // nothing left to click. It still gives power
        break;
      }
      case 'note': {
        const isIn = b.touch && isPressed(g, b, 'player');
        if (((isIn && !b.isIn) || (b.click === g.tick || b.wasShot === g.tick) || isUsed || (b.power && rises(b, 'aan'))) && g.reads === null) {
          if ([].concat(b.text).some((text) => text.trim())) { g.reads = b.id; happen(g, 'button', b); } else b.on = true;
        }
        b.isIn = isIn;
        break;
      }
      case 'press': {
        const isDown = isForKey(g, b, i) && Boolean(g.asks[`key:${b.key}`]);
        const isNew = isDown && (!b.wasDown || b.mode === 'repeat') && g.tick >= (b.again || 0); // when it was held until it could again: only with repeat
        b.wasDown = isDown;
        b.isIn = isNew || (b.isIn && isDown);
        if (isNew) { b.again = g.tick + Math.max(b.wait, b.mode === 'repeat' ? 0.15 : 0) * 60; happen(g, 'press', b); }
        if (b.mode === 'hold') b.on = b.isIn;
        else if (b.mode === 'repeat') { if (isNew) pulse(g, b); b.on = g.tick < b.until; }
        else if (isNew) b.on = b.mode === 'once' || !b.on;
        break;
      }
      case 'zone': b.on = b.who === 'shot' ? !b.gone && g.shots.some((shot) => shot.isMine && meets({ x: shot.x - 0.12, y: shot.y - 0.12, w: 0.24, h: 0.24 }, b)) || (!b.gone && b.who === 'shot' && g.fixed.loose.some((n) => g.things[n].type === 'ball' && g.things[n].isUsed && isOut(g.things[n]) && !g.things[n].isAway && meets(g.things[n], b))) : isPressed(g, b, b.who); break;
      case 'key': if (isTouched) { g.keys[b.color] = (g.keys[b.color] || 0) + 1; take('key'); } break;
      case 'lock':
        if (!b.gone && g.keys[b.color] && meets(p, { x: b.x - 0.12, y: b.y - 0.12, w: b.w + 0.24, h: b.h + 0.24 })) { g.keys[b.color] -= 1; take('unlock'); }
        break;
      case 'empty': b.on = !g.enemies.some(isFoe); break;
      case 'fight': b.on = g.tick < b.until; break; // see endFight
      case 'purse': b.on = b.many ? g.money >= b.many : g.fixed.coins > 0 && !g.things.some((one) => one.type === 'coin' && (!one.gone || one.isWaiting)); break;
      case 'counter':
        b.count = rises(b, 'reset') ? 0 : b.count + rises(b, 'plus');
        b.on = b.count >= b.target;
        break;
      case 'timer':
        if (rises(b, 'start')) b.left = b.seconds;
        if (b.left >= 0) {
          b.left -= DT;
          if (b.left < 0) {
            pulse(g, b);
            b.left = b.repeat === 'yes' && powered(g, i, 'start', true) ? b.seconds : -1;
          }
        }
        b.on = g.tick < b.until;
        break;
      case 'and': b.on = wired(g, i, 'aan') && b.ins.aan >= g.fixed.count[`${i}:aan`]; break;
      case 'or': b.on = b.ins.aan > 0; break;
      case 'not': b.on = !b.ins.aan; break;
      case 'random':
        if (rises(b, 'aan') && g.fixed.random() * 100 < b.chance) pulse(g, b);
        b.on = g.tick < b.until;
        break;
      case 'memory':
        if (rises(b, 'aan')) b.on = true;
        if (rises(b, 'uit')) b.on = false;
        break;
      case 'spawner':
        if (rises(b, 'start') && !b.isBusy) Object.assign(b, { isBusy: true, made: 0, left: 0, on: false });
        if (!b.isBusy) break;
        b.left -= DT;
        if (b.left > 0 || g.enemies.length >= 200) break;
        makeEnemy(g, b);
        b.made += 1;
        b.left = b.every;
        if (b.made >= b.count) { b.isBusy = false; b.on = true; }
        break;
      case 'turret': runTurret(g, b, i); break;
      case 'spot': b.on = b.level > 0; if (b.level) runTower(g, b); break;
      case 'base':
        for (const one of g.enemies) {
          if (!isFoe(one) || !meets(one, b, 0.1)) continue;
          one.gone = true;
          b.health -= 1;
          happen(g, 'bite', b);
        }
        if (b.health <= 0) { b.on = true; end(g, 'lost'); }
        break;
      case 'racer': if (g.wait <= 0) drive(g, b); b.on = b.isDone; break;
      case 'spikes': b.isOn = powered(g, i, 'aan', true); b.on = Boolean(b.isOn && isTouched && meets(p, b, 0.15)); if (b.on) hurt(g); break;
      case 'finish': {
        const isOpen = powered(g, i, 'open', true);
        b.isOpen = isOpen;
        if (g.game.control !== 'car') { if (isTouched && isOpen) { b.on = true; end(g, 'won'); } break; }
        if (isTouched && !b.isIn && isOpen && Object.keys(g.seen).length >= g.fixed.checks) {
          if (g.fixed.checks || g.lap || b.hasLeft) { g.lap += 1; g.seen = {}; happen(g, 'lap', b); }
          if (g.lap >= b.laps) {
            g.place = 1 + g.things.filter((one) => one.isDone).length;
            b.on = true;
            end(g, g.place <= b.place ? 'won' : 'lost');
          }
        }
        if (!isTouched) b.hasLeft = true;
        b.isIn = isTouched;
        break;
      }
      case 'check':
        if (!isTouched) break;
        if (g.game.control === 'car') { if (!g.seen[i]) { g.seen[i] = true; } } else if (!b.on) { for (const one of g.things) if (one.type === 'check') one.on = false; happen(g, 'check', b); }
        b.on = true;
        g.back = g.game.control === 'car' ? middle(b) : { x: b.x + b.w / 2, y: b.y + b.h - 0.5 };
        break;
      case 'coin': if (isTouched) { take('taken'); earn(g, b.worth, b); } break;
      case 'heart': if (isTouched) { g.lives += 1; take('heart'); } break;
      case 'snack':
        if (rises(b, 'aan') && !isTouched) { g.mine.bag[b.what] += b.many; happen(g, 'snack', isStill(g) ? b : g.player, { what: b.what, many: b.many, sfx: b.sfx }); }
        if (isTouched) { g.mine.bag[b.what] += b.many; b.gone = b.on = true; happen(g, 'snack', b, { what: b.what, many: b.many }); }
        break;
      case 'buddy': {
        const isWith = g.buddy === b.id;
        if (!isWith && !b.gone && (rises(b, 'aan') || (b.touch && isTouched && !b.isIn))) { g.buddy = b.id; g.trail = null; happen(g, 'buddy', b); }
        b.isIn = isTouched;
        b.on = g.buddy === b.id;
        if (!b.on) { b.isMoving = false; if (!b.isTold) b.dir = p.x + p.w / 2 < b.x + b.w / 2 ? -1 : 1; }
        break;
      }
      case 'enemy': {
        const one = rises(b, 'vecht') && g.enemies.find(({ from, gone }) => from === b.id && !gone);
        if (one) g.fight ||= { id: one.id, isFirst: false };
        break;
      }
      case 'film': {
        const isIn = b.touch && isPressed(g, b, 'player');
        if (rises(b, 'aan') || (isIn && !b.isIn) || (!b.touch && !wired(g, i, 'aan') && g.tick === 1)) b.isAsked = !(b.once && b.hasRun);
        b.isIn = isIn;
        if (b.over && g.tick > b.over + 1) { b.on = true; b.over = 0; } // one moment later, so what is behind it always notices
        if (!b.isAsked || g.film || g.reads !== null || g.fight || g.draws !== null) break; // one after another
        Object.assign(b, { isAsked: false, hasRun: true, on: false, over: 0 });
        g.film = { id: b.id, at: 0, past: 0, isBegun: false, emote: null };
        if (!isStill(g)) { landPush(g); Object.assign(p, { safe: 0, to: null }); }
        break;
      }
      case 'light': b.isOn = powered(g, i, 'aan', true); if (b.isOn) g.isLit = true; break;
      case 'show': if (rises(b, 'aan') || (!wired(g, i, 'aan') && g.tick === 1)) g.says = { text: b.text, until: g.tick + b.seconds * 60 }; break;
      case 'sound': {
        const isOn = powered(g, i, 'aan', false);
        const more = { tune: b.tune, song: b.song, how: b.how, from: i };
        if (rises(b, 'aan')) happen(g, 'tune', null, { ...more, isOn: true });
        else if (b.isOn && !isOn && b.how === 'loop') happen(g, 'tune', null, { ...more, isOn: false });
        b.isOn = isOn;
        break;
      }
      case 'pay': if (rises(b, 'aan')) earn(g, b.many * rises(b, 'aan')); break;
      case 'hero': {
        const isIn = b.touch && b.does !== 'move' && isPressed(g, b, 'player');
        // Whoever stays in it is hurt again and again, just like with spikes
        if (rises(b, 'aan') || (isIn && (!b.isIn || b.does === 'hurt'))) { HERO[b.does](g, b); pulse(g, b); }
        b.isIn = isIn;
        b.on = b.until > g.tick;
        break;
      }
      case 'win': if (b.ins.aan > 0) end(g, 'won'); break;
      case 'lose': if (b.ins.aan > 0) end(g, 'lost'); break;
      default:
    }
  }

  // ---------- a fight, and what you keep of it ----------
  const mostOf = (level) => ({ hp: 16 + level * 4, energy: 8 + level });
  const needOf = (level) => 5 * level * (level - 1); // the experience for this level
  function levelOf(xp) { let level = 1; while (level < 50 && xp >= needOf(level + 1)) level += 1; return level; }
  // What you get when you beat this one: { xp, level }
  function gainOf(g, one) {
    const b = one && g.things[g.fixed.at.get(one.from)];
    const xp = g.game.grow && b ? Math.round(b.xp) * Math.round(b.group) : 0;
    return { xp, level: levelOf(g.mine.xp + xp) };
  }
  function keepMine(g, how, one, mine) {
    const now = g.mine;
    const count = (n, top) => clamp(Math.round(Number(n) || 0), 0, top);
    if (mine) {
      const most = mostOf(now.level);
      if (g.game.grow || g.things.some(({ type }) => type === 'snack')) for (const what of Object.keys(now.bag)) now.bag[what] = count(mine.bag?.[what], 9999);
      if (g.game.grow) Object.assign(now, { hp: Math.max(1, count(mine.hp, most.hp)), energy: count(mine.energy, most.energy) });
    }
    if (how === 'lost') Object.assign(now, mostOf(now.level));
    if (how !== 'won') return;
    const { xp, level } = gainOf(g, one);
    now.xp += xp;
    if (level > now.level) Object.assign(now, { level, ...mostOf(level) }); // and all better
  }

  // ---------- where somebody is: the middle of his feet from the side, and his middle from above ----------
  const spotOf = (g, one) => ({ x: one.x + one.w / 2, y: isSide(g) ? one.y + one.h : one.y + one.h / 2 });
  function putAt(g, one, x, y) { one.x = x - one.w / 2; one.y = isSide(g) ? y - one.h : y - one.h / 2; }
  // The floor here: up out of a wall, or down to it. Where there is none it stays as it is
  function floorAt(g, one, x, y) {
    const at = (foot) => wallFor(g, { x: x - one.w / 2, y: foot - one.h, w: one.w, h: one.h }, -1);
    let foot = y;
    for (let n = 0; at(foot); n += 1) { if (n > 80) return y; foot -= 0.1; }
    for (let n = 0; !at(foot + 0.1); n += 1) { if (n > 80) return y; foot += 0.1; }
    let [low, high] = [0, 0.1];
    for (let n = 0; n < 6; n += 1) { const half = (low + high) / 2; if (at(foot + half)) high = half; else low = half; }
    return foot + low;
  }

  // ---------- a buddy, who walks where you walked ----------
  const BEHIND = 1.1;
  function runBuddy(g) {
    const b = g.things[g.fixed.at.get(g.buddy)];
    if (!b || b.gone) { g.buddy = null; return; }
    if (isStill(g)) return;
    const p = g.player;
    const at = spotOf(g, b);
    const me = { ...spotOf(g, p), isDown: !isSide(g) || p.isDown };
    if (!g.trail) g.trail = [{ ...at, isDown: true }, me];
    const last = g.trail.at(-1);
    if (far(last, me) > 2.5) { g.trail = [me]; putAt(g, b, me.x, me.y); } // the player went through a portal
    else if (far(last, me) > 0.04) g.trail.push(me);
    let goal = null;
    let long = 0;
    for (let i = g.trail.length - 1; i > 0; i -= 1) {
      const [one, before] = [g.trail[i], g.trail[i - 1]];
      const part = far(one, before);
      if (long + part < BEHIND) { long += part; continue; }
      const back = (BEHIND - long) / part;
      goal = { x: one.x + (before.x - one.x) * back, y: one.y + (before.y - one.y) * back, isDown: one.isDown };
      if (!one.isDown && me.isDown && !p.isMoving) goal = g.trail.slice(i).find(({ isDown }) => isDown) || me; // not hanging in the air
      if (i > 1) g.trail.splice(0, i - 1);
      break;
    }
    const way = goal ? far(at, goal) : 0;
    b.isMoving = way > 0.02;
    b.isAir = Boolean(goal && !goal.isDown);
    if (!b.isMoving) return;
    const part = Math.min(1, (Math.max(7, way * 12) * DT) / way);
    if (Math.abs(goal.x - at.x) > 0.02) b.dir = Math.sign(goal.x - at.x);
    b.isTold = false;
    b.walked = (b.walked || 0) + way * part;
    putAt(g, b, at.x + (goal.x - at.x) * part, at.y + (goal.y - at.y) * part);
  }

  // ---------- a short film ----------
  // Who plays: -1 is the player, and the rest is the id of a block. Null: he is not there now
  function actorOf(g, who) {
    if (who === -1) return g.player;
    const b = who > 0 ? g.things[g.fixed.at.get(who)] : null;
    if (b?.type === 'enemy') return g.enemies.find(({ from, gone }) => from === who && !gone) || null;
    return b && !b.gone ? b : null;
  }
  const soft = (t) => t * t * (3 - 2 * t);
  const partOf = (f, seconds) => Math.min(1, f.past / Math.max(DT, seconds));
  const isWalker = (g, one) => isSide(g) && one.type !== 'decor' && one.act !== 'fly';
  function face(one, dir) { if (one.type === 'decor') one.isTurned = dir > 0; else { one.dir = dir; if (one.type) one.isTold = true; } }
  function goalOf(g, one, s) {
    const goal = { x: s.x + 0.5, y: isSide(g) ? s.y + 1 : s.y + 0.5 };
    return isWalker(g, one) ? { ...goal, y: floorAt(g, one, goal.x, goal.y) } : goal;
  }
  // begin: once. run: every moment, and true when it is done. end: how it is afterwards, also when it is skipped
  const FILM = {
    say: { run: (g, s, f, input) => Boolean(input.close) || ![].concat(s.text).some((text) => text.trim()) },
    walk: {
      begin(g, s, f) {
        const one = actorOf(g, s.who);
        if (one) { f.from = spotOf(g, one); f.goal = goalOf(g, one, s); }
        if (one === g.player) Object.assign(one, { to: null, vx: 0, vy: 0, speed: 0, isClimbing: false, isSliding: false });
      },
      run(g, s, f) {
        const one = actorOf(g, s.who);
        if (!one || !f.goal || f.past > 60) return true;
        const at = spotOf(g, one);
        const way = far(at, f.goal);
        const by = s.pace * DT;
        if (Math.abs(f.goal.x - at.x) > 0.02) face(one, Math.sign(f.goal.x - at.x));
        if (one === g.player) { one.look = Math.atan2(f.goal.y - at.y, f.goal.x - at.x); if (g.game.control === 'car') one.angle = one.look; }
        one.isMoving = true;
        one.walked = (one.walked || 0) + Math.min(by, way);
        const isLong = Math.abs(f.goal.x - f.from.x) > 0.02;
        if (isWalker(g, one) && isLong) { // over the floor, also up and down the stairs
          const x = toward(at.x, f.goal.x, by);
          const line = f.from.y + (f.goal.y - f.from.y) * Math.abs((x - f.from.x) / (f.goal.x - f.from.x));
          putAt(g, one, x, toward(at.y, floorAt(g, one, x, Math.min(line, at.y)), 16 * DT));
          return x === f.goal.x;
        }
        const part = way > by ? by / way : 1;
        putAt(g, one, at.x + (f.goal.x - at.x) * part, at.y + (f.goal.y - at.y) * part);
        return part === 1;
      },
      end(g, s, f) {
        const one = actorOf(g, s.who);
        if (!one) return;
        const goal = f.goal || goalOf(g, one, s);
        putAt(g, one, goal.x, goal.y);
        one.isMoving = false;
        if (one.homeX !== undefined) Object.assign(one, { homeX: goal.x, to: null, vy: 0 });
      },
    },
    look: {
      begin(g, s, f) { const goal = { x: s.x + 0.5, y: s.y + 0.5, zoom: s.zoom }; f.from = g.look?.part > 0 ? { ...g.look } : { ...goal, part: 0 }; f.goal = goal; },
      run(g, s, f) {
        const part = partOf(f, s.seconds);
        const mix = (a, b) => a + (b - a) * soft(part);
        g.look = { x: mix(f.from.x, f.goal.x), y: mix(f.from.y, f.goal.y), zoom: mix(f.from.zoom, f.goal.zoom), part: mix(f.from.part, 1) };
        return part === 1;
      },
    },
    back: {
      begin(g, s, f) { f.from = g.look?.part || 0; },
      run(g, s, f) { const part = partOf(f, s.seconds); if (g.look) g.look.part = f.from * (1 - soft(part)); return !g.look || part === 1; },
    },
    wait: { run: (g, s, f) => partOf(f, s.seconds) === 1 },
    hop: {
      begin: (g, s) => { const one = actorOf(g, s.who); if (one) happen(g, 'jump', one); },
      run(g, s, f) {
        const one = actorOf(g, s.who);
        if (!one || f.past >= s.many * 0.34) return true;
        one.up = Math.abs(Math.sin((f.past / 0.34) * Math.PI)) * 0.7;
        return false;
      },
      end(g, s) { const one = actorOf(g, s.who); if (one) one.up = 0; },
    },
    turn: { run: () => true, end(g, s) { const one = actorOf(g, s.who); if (one) face(one, s.side === 'left' ? -1 : 1); } },
    emote: {
      begin(g, s, f) { f.emote = actorOf(g, s.who) ? { who: s.who, icon: s.icon } : null; },
      run: (g, s, f) => !f.emote || partOf(f, s.seconds) === 1,
      end(g, s, f) { f.emote = null; },
    },
    scene: { begin(g, s) { g.scene = s.scene; }, run: (g, s, f) => partOf(f, s.seconds) === 1 },
    fade: {
      begin(g, s, f) { f.from = g.fade; },
      run(g, s, f) { const part = partOf(f, s.seconds); g.fade = f.from + ((s.to === 'black' ? 1 : 0) - f.from) * part; return part === 1; },
    },
    shake: { begin(g, s) { g.shake = s.seconds; }, run: (g, s, f) => partOf(f, s.seconds) === 1, end(g) { g.shake = 0; } },
    sound: { begin: (g, s) => happen(g, 'tune', null, { tune: s.tune, song: s.song, how: 'once', from: -1, isOn: true }), run: () => true },
  };
  function runFilm(g, input) {
    const f = g.film;
    const { steps } = g.things[g.fixed.at.get(f.id)];
    const p = g.player;
    let isPlaying = false; // the film moves the player
    for (; f.at < steps.length; f.at += 1) {
      const s = steps[f.at];
      const it = FILM[s.does];
      if (!input.skip) {
        if (!f.isBegun) { Object.assign(f, { isBegun: true, past: 0, from: null, goal: null }); it.begin?.(g, s, f); }
        f.past += DT;
        isPlaying ||= s.does === 'walk' && s.who === -1;
        if (!it.run(g, s, f, input)) break;
        input = { ...input, close: false };
      } else if (!f.isBegun) f.goal = null;
      it.end?.(g, s, f);
      f.isBegun = false;
    }
    if (!isPlaying && !isStill(g)) MOVE[g.game.control](g, {}); // he stops, and falls when he was in the air
    if (g.holds.length) holdOn(g);
    if (f.at < steps.length || g.state !== 'play') return;
    g.things[g.fixed.at.get(f.id)].over = g.tick;
    Object.assign(g, { film: null, scene: 0, shake: 0, trail: null });
    p.safe = 0.6;
  }
  // After it the camera and the light come back by themselves
  function afterFilm(g) {
    g.fade = Math.max(0, g.fade - DT / 0.5);
    if (!g.look) return;
    g.look.part -= DT / 0.6;
    if (g.look.part <= 0) g.look = null;
  }

  // ---------- shooting ----------
  function runTurret(g, b, i) {
    if (!powered(g, i, 'aan', true)) return;
    b.left -= DT;
    const me = middle(b);
    if (b.at === 'enemy') {
      const goal = firstEnemy(g, me, b.range);
      if (goal) b.aim = Math.atan2(middle(goal).y - me.y, middle(goal).x - me.x);
      if (goal && b.left <= 0) { b.left = b.every; shoot(g, me, goal, { damage: b.damage }); }
      return;
    }
    const goal = middle(g.player);
    if (far(me, goal) > b.range) return;
    b.aim = Math.atan2(goal.y - me.y, goal.x - me.x);
    if (b.left > 0) return;
    b.left = b.every;
    g.shots.push({ ...me, vx: Math.cos(b.aim) * 6, vy: Math.sin(b.aim) * 6, left: b.range / 6 + 0.5, from: i });
    happen(g, 'shoot', b);
  }
  const firstEnemy = (g, me, range) => g.enemies.filter((one) => !one.gone && isFoe(one) && far(me, middle(one)) <= range).sort((a, b) => b.gone_ - a.gone_)[0];
  const shoot = (g, me, goal, more) => { g.shots.push({ ...me, goal: goal.id, left: 2, ...more }); happen(g, 'shoot', { x: me.x, y: me.y, w: 0, h: 0 }); };
  function runTower(g, b) {
    const kind = TOWERS[b.tower];
    const me = middle(b);
    b.left -= DT;
    const goal = firstEnemy(g, me, rangeOf(b));
    if (!goal) return;
    b.aim = Math.atan2(middle(goal).y - me.y, middle(goal).x - me.x);
    if (b.left > 0) return;
    b.left = kind.every;
    shoot(g, me, goal, { damage: kind.damage * b.level, slow: kind.slow, area: kind.area, tower: b.tower });
  }
  const rangeOf = (b, tower = b.tower, level = b.level || 1) => TOWERS[tower].range + (level - 1) * 0.5;
  const priceOf = (b, tower = b.tower) => Math.round(b.cost * TOWERS[tower].cost * (b.level + 1));
  // Builds a tower on a spot, or makes the one that is there better. The id is the one of the block
  function build(g, id, tower) {
    const b = g.things[g.fixed.at.get(id)];
    if (b?.type !== 'spot' || b.gone || !Object.hasOwn(TOWERS, tower) || (b.tower && b.tower !== tower) || b.level >= MAX_LEVEL) return false;
    const price = priceOf(b, tower);
    if (g.money < price) return false;
    g.money -= price;
    b.tower = tower;
    b.level += 1;
    happen(g, 'build', b);
    return true;
  }
  // A shot of the player. What it touches can be a trigger: 'shot' of a button, a door or a text button, and an area sees it itself
  function hitWith(g, shot, spot, wall) {
    for (const b of g.things) {
      if (b.gone || !(b.type === 'racer' || b.shot) || !(meets(spot, b) || (wall && g.things[wall.thing] === b))) continue;
      shot.left = 0;
      if (b.type === 'racer') { b.dazed = 1.2; happen(g, 'hit', b); } else b.wasShot = g.tick + 1;
    }
    const one = shot.left > 0 && g.enemies.find((enemy) => !enemy.gone && isFoe(enemy) && meets(spot, enemy));
    if (!one) return;
    shot.left = 0;
    if (shot.ammo === 'snow') one.cold = 2;
    if (shot.damage && isFighter(g, one)) g.fight ||= { id: one.id, isFirst: true };
    else if (shot.damage) harm(g, one, shot.damage); else happen(g, 'hit', one);
  }
  function runShots(g) {
    for (const shot of g.shots) {
      shot.left -= DT;
      if (shot.goal === undefined) {
        shot.x += shot.vx * DT;
        shot.y += shot.vy * DT;
        const spot = { x: shot.x - 0.12, y: shot.y - 0.12, w: 0.24, h: 0.24 };
        const wall = wallFor(g, spot, shot.from);
        if (wall) shot.left = 0;
        const hit = g.things[wall?.thing];
        if (hit?.body) { hit.isHanging = false; push(hit.body, shot.x, shot.y, shot.vx * 0.12, shot.vy * 0.12); g.quiet = 0; if (shot.damage) knock(g, hit, 6 * shot.damage); }
        if (shot.isMine) { hitWith(g, shot, spot, wall); continue; }
        if (meets(spot, g.player)) { shot.left = 0; hurt(g); }
        continue;
      }
      const goal = g.enemies.find((one) => one.id === shot.goal && !one.gone);
      if (!goal) { shot.left = 0; continue; }
      const at = middle(goal);
      const way = far(shot, at);
      const by = 14 * DT;
      if (way > by) { shot.x += ((at.x - shot.x) / way) * by; shot.y += ((at.y - shot.y) / way) * by; continue; }
      shot.left = 0;
      const all = shot.area ? g.enemies.filter((one) => !one.gone && far(middle(one), at) <= shot.area) : [goal];
      if (shot.area) happen(g, 'boom', goal, { size: shot.area });
      for (const one of all) {
        if (shot.slow) one.cold = shot.slow;
        harm(g, one, shot.damage);
      }
    }
    g.shots = g.shots.filter((shot) => shot.left > 0);
  }

  // ---------- enemies ----------
  function makeEnemy(g, b) {
    const size = 0.76 * b.size;
    const id = (g.lastEnemy = (g.lastEnemy || 0) + 1);
    const at = middle(b);
    const y = isSide(g) && b.act !== 'path' ? b.y + b.h - size : at.y - size / 2;
    g.enemies.push({ id, from: b.id, x: at.x - size / 2, y, w: size, h: size, act: b.act, speed: b.speed, health: b.health, most: b.health, reward: b.reward, sfx: b.sfx, route: b.route, color: b.color, look: b.look, hits: b.hits, flee: b.flee, lose: b.lose, arena: b.arena, pic: b.pic, faces: b.faces, dir: -1, vy: 0, point: 0, cold: 0, gone_: 0, to: null, homeX: at.x, isDown: false });
  }
  // An enemy you can only beat in a fight (js/gevecht.js). Not in a game where nobody walks
  const isFighter = (g, one) => one.hits === 'fight' && !isStill(g);
  function endFight(g, how, mine) {
    const { id } = g.fight;
    const p = g.player;
    const one = g.enemies.find((other) => other.id === id);
    g.fight = null;
    keepMine(g, how, one, mine);
    p.safe = 0;
    g.things.forEach((b, i) => { // the block 'After a fight'. A wire going in says of which enemy
      if (b.type !== 'fight' || b.how !== how) return;
      const from = g.fixed.wires.filter(([, to, name]) => to === i && name === 'van').map(([at]) => g.things[at].id);
      if (!from.length || from.includes(one?.from)) b.until = g.tick + 3;
    });
    if ((how === 'lost' && one?.lose !== 'none') || (how === 'fled' && one?.flee === 'hurt')) return hurt(g);
    p.safe = how === 'won' ? 0.6 : 2;
    if (how === 'won' && one) beat(g, one);
  }
  function harm(g, one, damage) {
    if (!isFoe(one)) return;
    if (isFighter(g, one)) { one.hit = g.tick; return happen(g, 'hit', one); }
    one.health -= damage;
    one.hit = g.tick;
    if (one.health > 0) return happen(g, 'hit', one);
    beat(g, one);
  }
  function beat(g, one) {
    one.gone = true;
    happen(g, 'gone', one, { color: one.color });
    if (one.reward) earn(g, one.reward, one);
  }
  const isFree = (g, x, y) => !(cellAt(g, x, y) & (SOLID | LAVA)) && !(g.fixed.drawn.length && inDrawn(g, { x, y, w: 1, h: 1 }, null, 0.1)) && !g.fixed.solids.some((i) => isShut(g.things[i]) && meets({ x, y, w: 1, h: 1 }, g.things[i], 0.2));
  const WAYS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

  // How many steps every cell is away from the player, so a hunter only has to go downhill
  function findPlayer(g) {
    const { w, h } = g.fixed;
    const flow = new Int16Array(w * h).fill(-1);
    const at = middle(g.player);
    const first = Math.floor(at.y) * w + Math.floor(at.x);
    if (first < 0 || first >= flow.length) return;
    flow[first] = 0;
    const list = [first];
    for (let n = 0; n < list.length; n += 1) {
      const x = list[n] % w;
      const y = Math.floor(list[n] / w);
      if (flow[list[n]] >= 30) break;
      for (const [dx, dy] of WAYS) {
        if (x + dx < 0 || x + dx >= w || y + dy < 0 || y + dy >= h) continue;
        const next = (y + dy) * w + x + dx;
        if (flow[next] >= 0 || !isFree(g, x + dx, y + dy)) continue;
        flow[next] = flow[list[n]] + 1;
        list.push(next);
      }
    }
    g.flow = flow;
  }
  function chooseWay(g, one, x, y) {
    const ways = WAYS.filter(([dx, dy]) => isFree(g, x + dx, y + dy));
    if (!ways.length) return null;
    const steps = (dx, dy) => g.flow?.[(y + dy) * g.fixed.w + x + dx] ?? -1;
    if (one.act === 'chase' && steps(0, 0) >= 0 && steps(0, 0) <= 8 && g.player.safe <= 0) {
      one.isAngry = true;
      const best = ways.filter((way) => steps(...way) >= 0).sort((a, b) => steps(...a) - steps(...b))[0];
      if (best) return best;
    }
    one.isAngry = false;
    const onward = ways.filter(([dx, dy]) => !one.way || dx !== -one.way[0] || dy !== -one.way[1]);
    if (one.act === 'walk' && one.way && onward.some(([dx, dy]) => dx === one.way[0] && dy === one.way[1])) return one.way;
    const list = onward.length ? onward : ways;
    return list[Math.floor(g.fixed.random() * list.length)];
  }

  function runEnemy(g, one) {
    const speed = one.speed * (one.cold > 0 ? 0.45 : 1);
    one.cold = Math.max(0, one.cold - DT);
    const p = g.player;
    if (one.act === 'path') {
      const route = g.fixed.routes[one.route];
      let by = speed * DT;
      while (route && one.point < route.length && by > 0) {
        const goal = route[one.point];
        const at = middle(one);
        const way = far(at, goal);
        const part = way ? Math.min(1, by / way) : 1;
        if (Math.abs(goal.x - at.x) > 0.01) one.dir = Math.sign(goal.x - at.x);
        one.x += (goal.x - at.x) * part;
        one.y += (goal.y - at.y) * part;
        one.gone_ += Math.min(by, way);
        by -= way;
        if (part === 1) one.point += 1;
      }
    } else if (one.act === 'fly') {
      if (slide(g, one, 'x', one.dir * speed * DT) || Math.abs(middle(one).x - one.homeX) > 4) one.dir = middle(one).x > one.homeX ? -1 : 1;
    } else if (one.body) { // spel-botsen.js moves it, see runLoose
      const away = middle(p).x - middle(one).x;
      if (Math.abs(one.body.a) < 0.5 && away) one.dir = Math.sign(away);
    } else if (isSide(g)) {
      one.vy = Math.min(18, one.vy + GRAVITY * g.game.gravity * DT);
      const floor = slide(g, one, 'y', one.vy * DT);
      one.isDown = Boolean(floor && one.vy > 0);
      if (floor) one.vy = 0;
      const away = middle(p).x - middle(one).x;
      const isNear = one.act === 'chase' && Math.abs(away) < 8 && Math.abs(p.y - one.y - one.h + 0.76) < 4;
      if (isNear && Math.abs(away) > 0.3) one.dir = Math.sign(away);
      one.isAngry = isNear;
      if (one.act !== 'still' && one.isDown) {
        const front = one.dir > 0 ? one.x + one.w + 0.05 : one.x - 0.05;
        const hasFloor = wallFor(g, { x: front - 0.05, y: one.y + one.h + 0.1, w: 0.1, h: 0.2 }, -1);
        if (!hasFloor || slide(g, one, 'x', one.dir * speed * DT)) { if (!isNear) one.dir *= -1; }
      }
      if (cellAt(g, middle(one).x, one.y + one.h - 0.1) & LAVA || one.y > g.fixed.h + 2) { one.gone = true; happen(g, 'gone', one, { color: one.color }); }
    } else if (one.act !== 'still') {
      if (one.to) {
        const goal = { x: one.to[0] + 0.5 - one.w / 2, y: one.to[1] + 0.5 - one.h / 2 };
        one.x = toward(one.x, goal.x, speed * DT);
        one.y = toward(one.y, goal.y, speed * DT);
        if (one.x === goal.x && one.y === goal.y) one.to = null;
      }
      if (!one.to) {
        const x = Math.floor(middle(one).x);
        const y = Math.floor(middle(one).y);
        const way = chooseWay(g, one, x, y);
        one.way = way;
        if (way) { one.to = [x + way[0], y + way[1]]; if (way[0]) one.dir = way[0]; }
      }
    }
    if (isStill(g) || one.gone || !isFoe(one) || !meets(p, one, 0.1)) return;
    if (one.hits === 'push') {
      if (p.safe > 0 || g.game.control === 'step') return;
      const way = Math.atan2(middle(p).y - middle(one).y, middle(p).x - middle(one).x);
      Object.assign(p, isSide(g) ? { vx: Math.cos(way) < 0 ? -13 : 13, vy: -8 } : { vx: Math.cos(way) * 13, vy: Math.sin(way) * 13 }, { speed: 0, fling: 0.3, isJump: false, isClimbing: false, safe: 0.4 });
      happen(g, 'spring', one);
      return;
    }
    if (one.hits === 'fight') {
      if (p.safe > 0) return;
      const isFirst = isSide(g) && p.vy > 0 && p.y + p.h < one.y + 0.5;
      if (isFirst) Object.assign(p, { vy: -10, isJump: false });
      g.fight ||= { id: one.id, isFirst };
      return;
    }
    if (isSide(g) && p.vy > 0 && p.y + p.h < one.y + 0.5) {
      harm(g, one, 1);
      p.vy = -10;
      p.isJump = false;
      p.safe = Math.max(p.safe, 0.15);
    } else hurt(g);
  }

  // The belt under somebody who stands. Not only what stopped the fall: a belt can lie in a floor, at the same height
  function carry(g, body) {
    for (const i of g.fixed.solids) {
      const b = g.things[i];
      if (b.type !== 'belt' || !b.isOn || Math.abs(b.y - body.y - body.h) > 0.05 || body.x + body.w <= b.x || body.x >= b.x + b.w) continue;
      slide(g, body, 'x', b.speed * DT);
      return;
    }
  }

  // ---------- the player ----------
  // Down is ducking, and sliding for somebody who runs. A slide goes on until it is over, or until you jump. Under something low
  // he stays down: then he crawls out, also in a game where you can only slide
  function goLow(g, down, isFree) {
    const p = g.player;
    const { low } = g.game;
    if (!down) p.hasSlid = false;
    if (low === 'none') return;
    if (down && isFree && p.isDown && !p.isSliding) {
      const isSlide = low !== 'crouch' && !p.hasSlid && !p.isLow && Math.abs(p.vx) > 4;
      if ((isSlide || low !== 'slide') && !p.isLow) reshape(g, p.size, true);
      if (isSlide) {
        Object.assign(p, { isSliding: true, hasSlid: true, slid: 0, dir: Math.sign(p.vx) });
        p.vx = p.dir * Math.max(Math.abs(p.vx), SLIDE.speed * paceOf(p));
        happen(g, 'slide', p);
      }
    }
    if (p.isSliding && (Math.abs(p.vx) < SLIDE.end || !isFree || p.air > 0.1)) p.isSliding = false;
    if (p.isLow && !p.isSliding && (!down || !isFree || low === 'slide' || p.air > 0.1)) reshape(g, p.size, false);
    p.lowness = toward(p.lowness, p.isLow ? 1 : 0, DT / 0.1);
    p.slid += DT;
  }

  function walkSide(g, input) {
    const p = g.player;
    const ladderAt = (y) => (g.fixed.drawn.length && inDrawn(g, { x: middle(p).x - 0.3, y: y - 0.3, w: 0.6, h: 0.6 }, 'ladder') ? LADDER : 0);
    const body = cellAt(g, middle(p).x, middle(p).y + 0.2) | ladderAt(middle(p).y + 0.2);
    const isWet = Boolean(body & WATER);
    const wants = (input.right ? 1 : 0) - (input.left ? 1 : 0) || clamp((input.stick?.x || 0) * 1.4, -1, 1);
    const up = input.up || input.stick?.y < -0.6;
    const down = input.down || input.stick?.y > 0.6;
    const isJumping = input.jump || (up && !(body & LADDER) && !p.isClimbing);
    if (isJumping && !p.isHeld) p.asked = 0;
    p.isHeld = isJumping;
    p.asked += DT;
    p.air += DT;

    const isIce = p.isOnIce;
    if (p.fling <= 0 && p.isDown) p.isFlung = false;
    if (p.fling > 0) p.isFlung = true;
    goLow(g, down, !isWet && !p.isClimbing && p.flyLeft <= 0 && !p.isFlung);
    if (p.isSliding) p.vx = toward(p.vx, 0, DT * (isIce ? SLIDE.ice : SLIDE.slower));
    else if (!p.isFlung || wants) p.vx = toward(p.vx, wants * (isWet ? 4 : p.isLow ? 2.8 : 6.5) * paceOf(p), DT * (isIce ? 7 : p.isDown ? 60 : 40));
    if (wants && !p.isSliding) p.dir = Math.sign(wants);

    const hasLadder = (body | cellAt(g, middle(p).x, p.y + p.h - 0.05) | ladderAt(p.y + p.h - 0.05)) & LADDER;
    if (hasLadder && (up || (down && !p.isDown))) p.isClimbing = true;
    if (!hasLadder || (p.isDown && !up)) p.isClimbing = false;
    if (p.isClimbing) {
      p.vy = ((down ? 1 : 0) - (up ? 1 : 0)) * 4.5;
      if (input.jump && p.asked < 0.05) { p.isClimbing = false; p.vy = -JUMP * 0.8; p.asked = 9; }
    } else if (p.flyLeft > 0) p.vy = toward(p.vy, ((down ? 1 : 0) - (up || input.jump ? 1 : 0)) * 6, 40 * DT);
    else {
      p.vy = Math.min(isWet ? 3.5 : 20, p.vy + GRAVITY * g.game.gravity * (isWet ? 0.3 : 1) * DT);
      if (isWet && isJumping) p.vy = Math.max(-6, p.vy - 45 * DT);
      else if (p.isSwimming && isJumping && p.vy < 0) p.vy = -12; // out of the water, onto the side
      else if (p.asked < 0.12 && p.air < 0.1 && (!p.isLow || reshape(g, p.size, false))) { p.isSliding = false; p.vy = -JUMP * (p.highLeft > 0 ? Math.sqrt(p.high) : 1); p.asked = p.air = 9; p.isJump = true; happen(g, 'jump', p); }
      if (p.isJump && !isJumping && p.vy < -5) p.vy = -5; // a short press is a small jump
      if (p.vy >= 0) p.isJump = false;
    }

    const fromX = p.x;
    let side = slide(g, p, 'x', p.vx * DT, { canPush: true });
    if (side && p.isOnLoose && p.isDown) { // from a drawing or a loose block onto the floor, that is a little higher
      const old = { x: p.x, y: p.y };
      p.x = fromX + p.vx * DT;
      for (const up_ of [0.1, 0.2, 0.32]) { p.y = old.y - up_; if (!wallFor(g, p, -1)) { side = null; break; } }
      if (side) Object.assign(p, old);
    }
    if (side) p.vx = ['crate', 'loose', 'ball', 'drawn'].includes(g.things[side.thing]?.type) && !g.things[side.thing].isStuck ? p.vx * 0.9 : 0;
    const bump = slide(g, p, 'y', p.vy * DT);
    const under = g.things[bump?.thing];
    p.isOnLoose = Boolean(under?.body);
    const isBounced = under?.makes === 'bounce' && p.vy > 0.5;
    p.isDown = Boolean(bump && p.vy > 0) && !isBounced;
    if (bump) p.vy = 0;
    if (isBounced) { p.vy = -Math.sqrt(2 * GRAVITY * g.game.gravity * under.high); p.isJump = false; happen(g, 'spring', under); }
    if (p.isDown) { p.air = 0; p.isOnIce = bump.isIce; }
    if (p.isDown) carry(g, p);
    p.isMoving = Math.abs(p.vx) > 0.5;
    p.isSwimming = isWet;
    p.walked += Math.abs(p.vx) * DT;
    if (p.y > g.fixed.h + 1) { p.safe = 0; hurt(g); }
  }

  function walkTop(g, input) {
    const p = g.player;
    let x = (input.right ? 1 : 0) - (input.left ? 1 : 0) || input.stick?.x || 0;
    let y = (input.down ? 1 : 0) - (input.up ? 1 : 0) || input.stick?.y || 0;
    const size = Math.hypot(x, y);
    if (size > 1) { x /= size; y /= size; }
    const body = cellAt(g, middle(p).x, middle(p).y);
    const speed = 5 * (body & (MUD | WATER) ? 0.5 : 1) * paceOf(p);
    const grip = p.fling > 0 ? 10 : 60;
    p.vx = toward(p.vx, x * speed, grip * DT);
    p.vy = toward(p.vy, y * speed, grip * DT);
    if (Math.abs(x) > 0.1) p.dir = Math.sign(x);
    if (size > 0.1) p.look = Math.atan2(y, x);
    // Around the corner: whoever walks just next to an opening slides into it
    const bumpX = slide(g, p, 'x', p.vx * DT, { canPush: true });
    if (bumpX && !y) nudge(g, p, 'y', Math.sign(p.vx), 0);
    const bumpY = slide(g, p, 'y', p.vy * DT, { canPush: true });
    if (bumpY && !x) nudge(g, p, 'x', 0, Math.sign(p.vy));
    p.isMoving = size > 0.1;
    p.walked += Math.hypot(p.vx, p.vy) * DT;
  }
  function nudge(g, p, axis, dx, dy) {
    const size = axis === 'x' ? 'w' : 'h';
    const goal = Math.floor(p[axis] + p[size] / 2) + 0.5 - p[size] / 2;
    if (!wallFor(g, { ...p, [axis]: goal, x: axis === 'x' ? goal : p.x + dx * 0.3, y: axis === 'y' ? goal : p.y + dy * 0.3 })) slide(g, p, axis, clamp(goal - p[axis], -3 * DT, 3 * DT));
  }

  // The cells from where a crate can still get onto a button, as 'x,y'. Counts back from the buttons, and acts as if every door
  // is open and there are no other crates: so what is not in here can really never get there. null: this game has no such thing
  function hopeful(g) {
    if (g.things.some(({ type }) => type === 'portal')) return null;
    const isOpen = (x, y) => x >= 0 && y >= 0 && x < g.fixed.w && y < g.fixed.h && !(cellAt(g, x, y) & SOLID);
    const list = [];
    for (const b of g.things) {
      if (!(b.type === 'button' && b.touch) && !(b.type === 'zone' && ['any', 'crate'].includes(b.who))) continue;
      for (let y = Math.floor(b.y); y < b.y + b.h; y += 1) for (let x = Math.floor(b.x); x < b.x + b.w; x += 1) list.push([x, y]);
    }
    if (!list.length) return null;
    const cells = new Set(list.map(String));
    for (const [x, y] of list) { // it grows while it goes
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const from = [x - dx, y - dy];
        if (cells.has(String(from)) || !isOpen(...from) || !isOpen(x - dx * 2, y - dy * 2)) continue; // somebody has to stand behind it
        cells.add(String(from));
        list.push(from);
      }
    }
    return cells;
  }
  const STUCK = { text: ['Die doos komt nooit meer op een knop. Een stap terug: Z, of de knop Terug.', 'That box can never get onto a button any more. A step back: Z, or the Undo button.'] };
  function warn(g, crate) {
    if (g.fixed.hopeful === undefined) g.fixed.hopeful = hopeful(g);
    const at = middle(crate);
    if (g.fixed.hopeful && !g.fixed.hopeful.has(String([Math.floor(at.x), Math.floor(at.y)]))) g.says = { ...STUCK, isStuck: true, until: g.tick + 480 };
  }

  function stepTop(g, input) {
    const p = g.player;
    if (p.to) {
      p.clock = Math.min(1, p.clock + (DT / STEP_TIME) * paceOf(p));
      const go = (body, [x, y], [toX, toY]) => { body.x = x + (toX - x) * p.clock; body.y = y + (toY - y) * p.clock; };
      go(p, p.fromAt, p.to);
      if (p.push) go(g.things[p.push.thing], p.push.from, p.push.to);
      p.walked += DT * 6;
      if (p.clock < 1) return;
      if (p.push) warn(g, g.things[p.push.thing]);
      p.to = p.push = null;
    }
    p.isMoving = false;
    if (input.undo) { if (!g.isUndone) undo(g); g.isUndone = true; return; }
    g.isUndone = false;
    const stick = input.stick || { x: 0, y: 0 };
    const isFlat = Math.abs(stick.x) > Math.abs(stick.y);
    const dx = (input.right ? 1 : 0) - (input.left ? 1 : 0) || (isFlat && Math.abs(stick.x) > 0.4 ? Math.sign(stick.x) : 0);
    const dy = dx ? 0 : (input.down ? 1 : 0) - (input.up ? 1 : 0) || (!isFlat && Math.abs(stick.y) > 0.4 ? Math.sign(stick.y) : 0);
    if (!dx && !dy) return;
    if (dx) p.dir = dx;
    p.look = Math.atan2(dy, dx);
    const x = Math.floor(middle(p).x) + dx;
    const y = Math.floor(middle(p).y) + dy;
    const cell = { x, y, w: 1, h: 1 };
    let push = null;
    if (cellAt(g, x, y) & SOLID || (g.fixed.drawn.length && inDrawn(g, cell, null, 0.1))) return;
    for (const i of g.fixed.solids) {
      const b = g.things[i];
      if (!isShut(b) || !meets(cell, b, 0.2)) continue;
      if (b.type !== 'crate' || push || !isFree(g, x + dx, y + dy)) return;
      push = { thing: i, from: [b.x, b.y], to: [b.x + dx, b.y + dy] };
    }
    g.past.push(structuredClone({ player: p, things: g.things, money: g.money, keys: g.keys, moves: g.moves, numbers: g.numbers, holds: g.holds }));
    if (g.past.length > 300) g.past.shift();
    g.moves += 1;
    Object.assign(p, { fromAt: [p.x, p.y], to: [p.x + dx, p.y + dy], push, clock: 0, isMoving: true });
    if (push) happen(g, 'push', g.things[push.thing]);
  }
  function undo(g) {
    const last = g.past.pop();
    if (!last) return;
    const { angle } = g.player;
    Object.assign(g, last);
    g.player.angle = angle;
    if (g.says?.isStuck) g.says = null;
    happen(g, 'undo', g.player);
  }

  function driveCar(g, input) {
    const p = g.player;
    if (g.wait > 0) return;
    let gas = (input.up || input.jump ? 1 : 0) - (input.down ? 1 : 0);
    let turn = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const { x = 0, y = 0 } = input.stick || {};
    if (Math.hypot(x, y) > 0.3) { // a stick: drive to where it points
      let away = Math.atan2(y, x) - p.angle;
      away = Math.atan2(Math.sin(away), Math.cos(away));
      turn = clamp(away * 2.5, -1, 1);
      gas = Math.abs(away) > 2 ? 0.4 : 1;
    }
    const isRough = Boolean(cellAt(g, middle(p).x, middle(p).y) & (MUD | WATER));
    const most = (isRough ? 3.6 : 10) * paceOf(p);
    const goal = gas > 0 ? most * gas : gas < 0 ? -3 : 0;
    p.speed = toward(p.speed, goal, DT * (gas < 0 && p.speed > 0 ? 18 : isRough && p.speed > most ? 22 : gas ? 7 : 5));
    p.angle += turn * DT * 3.3 * clamp(p.speed / 3, -1, 1);
    // p.vx and p.vy are only what wind and bumps add
    p.vx = toward(p.vx, 0, DT * 14);
    p.vy = toward(p.vy, 0, DT * 14);
    const hitX = slide(g, p, 'x', (Math.cos(p.angle) * p.speed + p.vx) * DT, { canPush: true });
    const hitY = slide(g, p, 'y', (Math.sin(p.angle) * p.speed + p.vy) * DT, { canPush: true });
    if (hitX || hitY) { if (Math.abs(p.speed) > 4) happen(g, 'crash', p); p.speed *= 0.9; }
    p.isMoving = Math.abs(p.speed) > 0.5;
    p.walked += p.speed * DT;
    follow(g, p, 4);
  }
  // Which point of route 1 is next, to know who is in front
  function follow(g, car, reach, route = g.fixed.routes[1]) {
    if (!route) return;
    if (far(middle(car), route[car.point]) > reach) return;
    car.point += 1;
    if (car.point < route.length) return;
    car.point = 0;
    car.round += 1;
  }
  const progress = (g, car, route = g.fixed.routes[1]) => (route ? car.round * 1000 + car.point * 10 - Math.min(9, far(middle(car), route[car.point]) / 5) : 0);
  const placeNow = (g) => 1 + g.things.filter((one) => one.type === 'racer' && (one.isDone || progress(g, one) > progress(g, g.player))).length;

  function drive(g, b) {
    const route = g.fixed.routes[b.route];
    if (!route) return;
    const goal = route[b.point];
    const at = middle(b);
    let away = Math.atan2(goal.y - at.y, goal.x - at.x) - b.angle;
    away = Math.atan2(Math.sin(away), Math.cos(away));
    b.angle += clamp(away, -4 * DT, 4 * DT);
    const speed = b.speed * (b.dazed > 0 ? 0.15 : 1) * (Math.abs(away) > 0.6 ? 0.65 : 1) * (1 + Math.sin(g.tick / 97 + b.id) * 0.08) * (b.isDone ? 0.5 : 1);
    b.now = toward(b.now || 0, speed, (b.dazed > 0 ? 25 : 6) * DT);
    b.dazed = Math.max(0, (b.dazed || 0) - DT);
    slide(g, b, 'x', Math.cos(b.angle) * b.now * DT);
    slide(g, b, 'y', Math.sin(b.angle) * b.now * DT);
    follow(g, b, 1.6, route);
    if (b.round >= g.fixed.laps && !b.isDone) { b.isDone = true; happen(g, 'passed', b); }
    for (const other of [g.player, ...g.things.filter((one) => one.type === 'racer' && one !== b)]) { // nobody drives through somebody
      const way = far(middle(b), middle(other)) || 0.01;
      if (way > 0.85) continue;
      const by = (0.85 - way) / 2;
      const dx = ((middle(other).x - middle(b).x) / way) * by;
      const dy = ((middle(other).y - middle(b).y) / way) * by;
      slide(g, other, 'x', dx); slide(g, other, 'y', dy);
      slide(g, b, 'x', -dx); slide(g, b, 'y', -dy);
      if (other === g.player && Math.abs(g.player.speed) > 5) happen(g, 'crash', b);
    }
  }

  function goThrough(g) {
    const { player } = g;
    for (const one of [g.player, ...g.fixed.crates.map((i) => g.things[i])]) {
      if (isStill(g) && one === g.player) continue;
      if (g.game.control === 'mouse' || (one === g.player ? one.to : g.player.push && g.things[g.player.push.thing] === one)) continue;
      const portals = g.things.filter(({ type, gone }) => type === 'portal' && !gone);
      const here = portals.find((b) => meets(one, b, 0.25));
      if (!here) { one.port = false; continue; }
      if (here.use) { if (one !== player || !g.isAsking) continue; } else if (one.port) continue;
      const pair = portals.filter(({ pair: number }) => number === here.pair);
      const there = pair[(pair.indexOf(here) + 1) % pair.length];
      if (there === here) continue;
      const at = middle(there);
      const goal = { ...one, x: at.x - one.w / 2, y: isSide(g) ? there.y + there.h - one.h : at.y - one.h / 2 };
      if (g.game.control === 'step' && g.fixed.crates.some((i) => g.things[i] !== one && meets(g.things[i], goal, 0.2))) continue;
      pulse(g, here);
      happen(g, 'portal', one, { sfx: here.sfx });
      one.x = goal.x;
      one.y = goal.y;
      one.port = true;
      happen(g, 'portal', one, { sfx: -1 }); // only what you see
    }
  }
  function dropCrates(g) {
    if (!isSide(g)) return;
    for (const i of g.fixed.crates) {
      const b = g.things[i];
      if (b.gone) continue;
      b.vy = Math.min(18, b.vy + GRAVITY * g.game.gravity * DT);
      const floor = slide(g, b, 'y', b.vy * DT);
      if (floor) b.vy = 0;
      if (floor) carry(g, b);
    }
  }

  // ---------- one moment ----------
  const MOVE = { jump: walkSide, walk: walkTop, step: stepTop, car: driveCar, mouse: () => {}, aim: () => {} };
  function step(g, input = {}) {
    if (g.state !== 'play') return;
    if (g.reads !== null) {
      if (!input.close) return;
      g.things[g.fixed.at.get(g.reads)].on = true;
      g.reads = null;
    }
    if (g.draws !== null) {
      if (!input.drawn) return;
      const b = g.things[g.fixed.at.get(g.draws)];
      g.draws = null;
      if (Array.isArray(input.drawn)) drawn(g, b, input.drawn);
    }
    if (g.fight) {
      if (!input.fight) return;
      endFight(g, input.fight, input.mine);
    }
    if (g.film) { runFilm(g, input); return; }
    if (g.fade || g.look) afterFilm(g);
    g.tick += 1;
    const hero = g.player;
    for (const key of ['stuck', 'paceLeft', 'fling', 'sizeLeft', 'highLeft', 'flyLeft']) hero[key] = Math.max(0, hero[key] - DT);
    if (hero.stuck > 0) input = { click: input.click, undo: input.undo, drag: input.drag, others: input.others };
    if (g.wait > 0) {
      const last = Math.ceil(g.wait);
      g.wait -= DT;
      if (Math.ceil(g.wait) !== last) happen(g, g.wait > 0 ? 'count' : 'go');
    }
    for (const b of g.things) { b.was = b.ins; b.ins = {}; }
    for (const [from, to, name] of g.fixed.wires) if (g.things[from].on) g.things[to].ins[name] = (g.things[to].ins[name] || 0) + 1;

    g.asks = input;
    if (input.click) press(g, input.click);
    const isAsked = Boolean(input.use || (isSide(g) && (input.up || input.stick?.y < -0.6)));
    g.isAsking = isAsked && !g.wasAsked; // only the moment it goes down
    g.wasAsked = isAsked;
    g.isUsing = Boolean(input.use) && !g.wasUsing;
    g.wasUsing = Boolean(input.use);
    g.isLit = false;
    if (g.fixed.hasHunters && !isSide(g) && g.tick % 12 === 1) findPlayer(g);
    g.things.forEach((b, i) => { if (g.state === 'play') runThing(g, b, i); });
    dropCrates(g);
    runLoose(g, input);
    const p = g.player;
    p.safe = Math.max(0, p.safe - DT);
    if (g.state === 'play') MOVE[g.game.control](g, input);
    goThrough(g);
    grow(g);
    if (!isStill(g)) {
      const foot = cellAt(g, middle(p).x, isSide(g) ? p.y + p.h - 0.15 : middle(p).y);
      if (foot & LAVA && !(g.game.control === 'step' && p.to)) { p.safe = 0; hurt(g); }
    }
    for (const one of g.enemies) if (!one.gone && g.state === 'play') runEnemy(g, one);
    runShots(g);
    if (g.enemies.some((one) => one.gone)) {
      for (const one of g.enemies) {
        const b = one.gone && g.things[g.fixed.at.get(one.from)];
        if (b?.type === 'enemy') b.on = true;
      }
      g.enemies = g.enemies.filter((one) => !one.gone);
    }
    if (g.buddy !== null) runBuddy(g);
    if (g.holds.length) holdOn(g);
  }
  // Pointing at something. In a game where you only point, a button always works like that
  // Can this key do something? And when it can: from 1 (just pressed) to 0 (it works again)
  const isForKey = (g, b, i = g.fixed.at.get(b.id)) => !b.gone && !(b.mode === 'once' && b.on) && powered(g, i, 'aan', true);
  const cooling = (g, b) => (b.wait ? Math.min(1, Math.max(0, ((b.again || 0) - g.tick) / 60 / b.wait)) : 0);
  const canUse = (g, b) => !isStill(g) && meets(g.player, b, b.type === 'portal' ? 0.05 : -0.35);
  const canClick = (g, b) => !b.gone && (canDraw(g, b) || (b.type === 'button' && isStill(g)) || (['button', 'note', 'door'].includes(b.type) && b.tap));
  function press(g, at) {
    const b = at.id !== undefined ? g.things.find((one) => one.id === at.id && canClick(g, one)) : g.things.find((one) => canClick(g, one) && at.x >= one.x && at.x <= one.x + one.w && at.y >= one.y && at.y <= one.y + one.h);
    if (b) b.click = g.tick;
  }

  return { DT, canHold, CARRIERS, TOWERS, MAX_LEVEL, start, preview, step, copy, build, priceOf, rangeOf, placeNow, middle, canClick, canUse, canDrag, canDraw, longOf, THICK, pathOf, actorOf, mostOf, needOf, gainOf, isStill, isSide, isForKey, cooling, SOLID, cellAt };
})();
