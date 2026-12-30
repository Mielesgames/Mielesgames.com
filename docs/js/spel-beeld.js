// What a .mggame looks like: every block of spel-blokken.js on a canvas. It only reads the game, spel-motor.js changes it.
//
//   SpelBeeld.draw(ctx, g, { width, height, time, parts, avatar, wires, sparks, chosen })   gives back { scale, x, y }
//   The editor (spel-maker.js) gives a camera of its own, and isPlan: then you see the invisible blocks and the wires too.
//   SpelBeeld.load(game)                                                                    a promise: the looks of every buddy in it are there
//   SpelBeeld.foe() and SpelBeeld.figure()                                                  somebody big, for a fight (js/gevecht.js)
//   SpelBeeld.icon(canvas, type, control, parts)                                            a picture of one block
//
// Everything is drawn in units of U for one cell, the scale makes it fit. A new block: a function in DRAW.
window.SpelBeeld = (() => {
  const U = 40;
  const INK = '#1c1230';
  const TAU = Math.PI * 2;
  const isDutch = () => document.documentElement.lang !== 'en';
  const say = (words) => (Array.isArray(words) ? words[isDutch() ? 0 : 1] || words[0] || words[1] : words);
  const SKIES = { day: ['#8fd3f4', '#d8f3ff'], night: ['#141233', '#3a2c6b'], cave: ['#241c38', '#241c38'], grass: ['#7cb35a', '#7cb35a'], floor: ['#d9d2e6', '#d9d2e6'], kitchen: ['#ffe9c4', '#ffd199'], sunset: ['#ff9a6b', '#ffd9a0'], snow: ['#dcecf7', '#f7fbff'], desert: ['#f3d28b', '#fbe9bd'], space: ['#0b0a24', '#1d1547'], sea: ['#1f6fa8', '#0f3f6b'] };

  const mix = (hex, by) => { // lighter or darker, by from -1 to 1
    const goal = by > 0 ? 255 : 0;
    return `#${[1, 3, 5].map((i) => { const part = parseInt(hex.slice(i, i + 2), 16); return Math.round(part + (goal - part) * Math.abs(by)).toString(16).padStart(2, '0'); }).join('')}`;
  };
  const box = (c, x, y, w, h, color, { line = 2.5, round = 4, edge = INK } = {}) => {
    c.beginPath();
    c.roundRect(x, y, w, h, round);
    c.fillStyle = color;
    c.fill();
    if (line) { c.lineWidth = line; c.strokeStyle = edge; c.stroke(); }
  };
  const ball = (c, x, y, r, color, line = 2.5) => {
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fillStyle = color;
    c.fill();
    if (line) { c.lineWidth = line; c.strokeStyle = INK; c.stroke(); }
  };
  const letters = (c, text, x, y, size, color = INK, align = 'center') => {
    c.font = `600 ${size}px "Pixelify Sans", monospace`;
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.fillStyle = color;
    c.fillText(text, x, y);
  };
  function lines(c, text, wide) { // where a text goes on to the next line
    const out = [];
    for (const word of String(text).split(' ')) {
      const last = out.at(-1);
      if (last !== undefined && c.measureText(`${last} ${word}`).width <= wide) out[out.length - 1] = `${last} ${word}`;
      else out.push(word);
    }
    return out;
  }
  // ---------- pictures of the maker, see spel-plaatjes.js ----------
  const picOf = (g, b) => (b.pic && g.game.pics.find(({ id }) => id === b.pic)) || null;
  function image(c, picture, x, y, w, h) {
    c.imageSmoothingEnabled = false;
    c.drawImage(picture, x, y, w, h);
    c.imageSmoothingEnabled = true;
  }
  // Somebody who was drawn, with his feet at 0,0. Drawn looking to the left, unless it says otherwise (faces)
  function standing(c, picture, high, dir, faces) {
    c.save();
    if ((dir > 0) !== (faces === 'right')) c.scale(-1, 1);
    image(c, picture, -high / 2, -high, high, high);
    c.restore();
  }
  // ---------- buddies: the characters of js/avatar.js ----------
  const crew = new Map(); // look: { parts, avatar }, and before that the promise
  function meet(look) {
    if (!crew.has(look)) {
      const avatar = Avatar.clean({ parts: Object.fromEntries(Object.keys(Avatar.PARTS).map((part) => [part, { item: look }])) });
      crew.set(look, Avatar.layers(avatar).then((parts) => { crew.set(look, { parts, avatar }); dispatchEvent(new Event('spel-maatje')); }).catch(() => {}));
    }
    return crew.get(look);
  }
  const load = (game) => Promise.all(game.blocks.filter(({ type }) => type === 'buddy').map(({ look }) => meet(look)));
  const buddyOf = (look) => { const one = meet(look); return one?.parts ? one : null; };
  // Something long gets the picture more than once
  function tiles(c, picture, { x, y, w, h }) {
    const side = Math.min(w, h);
    const [across, down] = [Math.max(1, Math.round(w / side)), Math.max(1, Math.round(h / side))];
    for (let i = 0; i < across; i += 1) for (let n = 0; n < down; n += 1) image(c, picture, x + (i * w) / across, y + (n * h) / down, w / across, h / down);
  }
  function ownGround(c, b, pic, { x, y }, time, view) {
    const picture = Plaatjes.canvas(pic, time);
    for (let row = Math.max(0, Math.floor(view.y) - b.y); row < Math.min(b.h, view.y + view.h - b.y); row += 1) for (let at = Math.max(0, Math.floor(view.x) - b.x); at < Math.min(b.w, view.x + view.w - b.x); at += 1) image(c, picture, x + at * U, y + row * U, U + 0.5, U + 0.5);
  }
  // A car that somebody drew. b has the settings: turns, and nose is where the front is in the drawing
  const NOSE = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
  function ownCar(c, picture, { turns, nose }, [x, y], angle, size) {
    c.save();
    c.translate(x, y);
    const isFlat = nose === 'left' || nose === 'right';
    const isBack = isFlat && Math.cos(angle) * Math.cos(NOSE[nose]) < -0.001; // it goes the other way: mirrored, so a car seen from the side is never upside down
    if (turns) c.rotate(isBack ? angle - NOSE[nose] + Math.PI : angle - NOSE[nose]);
    if (isBack) c.scale(-1, 1);
    image(c, picture, -size / 2, -size / 2, size, size);
    c.restore();
  }
  const ONE = new Set(['decor', 'base', 'sign', 'portal']); // these have it only once
  function own(c, b, pic, at, g, time) {
    const picture = Plaatjes.canvas(pic, time);
    const old = c.globalAlpha;
    let { x, y, w, h } = at;
    c.save();
    if (b.type === 'loose') {
      const { body } = b;
      const [wide, high] = body.r ? [body.r * 2, body.r * 2] : [0, 1].map((i) => Math.max(...body.pts.map((p) => p[i])) * 2);
      c.translate(body.cx * U, body.cy * U);
      c.rotate(body.a);
      tiles(c, picture, { x: (-wide / 2) * U, y: (-high / 2) * U, w: wide * U, h: high * U });
      c.restore();
      return null;
    }
    if (b.type === 'door') { c.beginPath(); c.rect(x, y, w, h); c.clip(); if (h >= w) y -= h * b.gap * 0.86; else x -= w * b.gap * 0.86; }
    if (['coin', 'key', 'heart', 'snack'].includes(b.type)) y += Math.sin(time * 3 + b.x) * 3;
    if (b.type === 'button' && (b.on || b.isIn)) { y += h * 0.3; h *= 0.7; }
    if (b.type === 'spring') { const press = Math.max(0, 1 - (g.tick - (b.hit ?? -99)) / 18) * 0.45; y += h * press; h *= 1 - press; }
    if ((['spikes', 'light', 'belt'].includes(b.type) && !b.isOn) || (b.type === 'finish' && b.isOpen === false) || (b.type === 'note' && b.on)) c.globalAlpha = old * 0.45;
    if (b.type === 'racer') { ownCar(c, picture, b, [x + w / 2, y + h / 2], b.angle, w); c.restore(); return null; }
    if (b.type === 'decor') moving(c, b, at, time);
    if (ONE.has(b.type)) { const side = Math.min(w, h); image(c, picture, x + (w - side) / 2, y + h - side, side, side); } else tiles(c, picture, { x, y, w, h });
    c.restore();
    if (b.type === 'base') bar(c, x + w / 2, y - 7, w * 0.8, b.health / b.most);
    return b.type === 'sign' ? signText(c, b, at, g) : null;
  }
  function moving(c, b, { x, y, w, h }, time) {
    if (b.moves === 'bob') c.translate(0, Math.sin(time * 2 + b.x) * 5);
    if (b.moves !== 'sway' && b.moves !== 'spin') return;
    const foot = b.moves === 'sway' ? y + h : y + h / 2;
    c.translate(x + w / 2, foot);
    c.rotate(b.moves === 'sway' ? Math.sin(time * 1.8 + b.x) * 0.09 : time * 1.5);
    c.translate(-x - w / 2, -foot);
  }
  const dots = (x, y) => ((x * 73 + y * 151) % 97) / 97; // always the same chance for a cell
  const eyes = (c, x, y, look, isAngry) => {
    for (const side of [-1, 1]) {
      ball(c, x + side * 6, y, 5, '#fff', 1.5);
      ball(c, x + side * 6 + look * 2, y + 0.5, 2.2, INK, 0);
      if (isAngry) { c.beginPath(); c.moveTo(x + side * 11, y - 9); c.lineTo(x + side * 2, y - 5); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke(); }
    }
  };

  // ---------- the ground. x, y, w and h are in units of U ----------
  const isSide = (g) => Motor.isSide(g);
  // Blocks of the same kind next to each other look like one: no line in between, and the waves go on.
  // open() says which cells of a side have no such neighbour, as [from, to] in cells
  const JOINS = new Set(['wall', 'ice', 'lava', 'water', 'mud', 'road']);
  const joined = new WeakMap(); // for every game: { cells, open }
  const kin = ({ type, color, look, seen, pic }) => `${type} ${color} ${look} ${seen} ${pic}`;
  function open(g, b) {
    let all = joined.get(g.game);
    if (!all) {
      all = { cells: new Set(), open: new Map() };
      for (const one of g.game.blocks) if (JOINS.has(one.type)) for (let x = 0; x < one.w; x += 1) for (let y = 0; y < one.h; y += 1) all.cells.add(`${kin(one)} ${one.x + x} ${one.y + y}`);
      joined.set(g.game, all);
    }
    if (!all.open.has(b)) {
      const name = kin(b);
      const side = (many, x, y, right, down) => {
        const runs = [];
        for (let i = 0; i < many; i += 1) {
          if (all.cells.has(`${name} ${x + i * right} ${y + i * down}`)) continue;
          if (runs.at(-1)?.[1] === i) runs.at(-1)[1] = i + 1;
          else runs.push([i, i + 1]);
        }
        return runs;
      };
      const sides = { top: side(b.w, b.x, b.y - 1, 1, 0), bottom: side(b.w, b.x, b.y + b.h, 1, 0), left: side(b.h, b.x - 1, b.y, 0, 1), right: side(b.h, b.x + b.w, b.y, 0, 1) };
      const isWhole = (runs, many) => runs.length === 1 && runs[0][1] - runs[0][0] >= many;
      // A tiny bit further when there is a neighbour, or you see a thin line
      all.open.set(b, { ...sides, more: isWhole(sides.right, b.w && b.h) ? 0 : 0.8, down: isWhole(sides.bottom, b.w) ? 0 : 0.8 });
    }
    return all.open.get(b);
  }
  const fill = (c, g, b, { x, y, w, h }) => { const { more, down } = open(g, b); c.fillRect(x, y, w + more, h + down); };
  function outline(c, g, b, { x, y, w, h }, color, line = 2.5) {
    const { top, bottom, left, right } = open(g, b);
    c.beginPath();
    for (const [from, to] of top) { c.moveTo(x + from * U, y + 1); c.lineTo(x + to * U, y + 1); }
    for (const [from, to] of bottom) { c.moveTo(x + from * U, y + h - 1); c.lineTo(x + to * U, y + h - 1); }
    for (const [from, to] of left) { c.moveTo(x + 1, y + from * U); c.lineTo(x + 1, y + to * U); }
    for (const [from, to] of right) { c.moveTo(x + w - 1, y + from * U); c.lineTo(x + w - 1, y + to * U); }
    c.lineWidth = line;
    c.strokeStyle = color;
    c.stroke();
  }
  const GROUND = {
    wall(c, b, { x, y, w, h }, g) {
      const { top, bottom, left, more } = open(g, b);
      const isOn = (runs, at) => !runs.some(([from, to]) => at >= from * U && at < to * U); // a neighbour there
      c.fillStyle = b.color;
      fill(c, g, b, { x, y, w, h });
      const dark = mix(b.color, -0.22);
      const light = mix(b.color, 0.18);
      if (b.look === 'brick') {
        c.fillStyle = dark;
        for (let row = 0; row * 20 < h; row += 1) {
          c.fillRect(x, y + row * 20 + 17, w, 3);
          for (let at = row % 2 ? 20 : 0; at <= w; at += 40) if (at < w && (at > 0 || isOn(left, row * 20))) c.fillRect(x + at - 1.5, y + row * 20, 3, 18);
        }
      } else if (b.look === 'wood') {
        c.fillStyle = dark;
        for (let at = 0; at < h; at += 20) if (at || !top.length) c.fillRect(x, y + at - 1, w, 2);
        for (let at = 0; at < w; at += U) c.fillRect(x + at + dots(x + at, y) * 26, y + 4 + ((x + at) % 80 ? 20 : 0), 12, 2);
      } else if (b.look === 'hedge') {
        for (let row = 0; row < h / U; row += 1) for (let at = 0; at < w / U; at += 1) for (let n = 0; n < 3; n += 1) ball(c, x + at * U + 8 + dots(b.x + at + n, b.y + row) * 26, y + row * U + 8 + dots(b.y + row + n * 3, b.x + at) * 26, 5, n % 2 ? light : dark, 0);
      }
      if (b.look === 'grass' || (isSide(g) && b.look !== 'plain' && (h > U || !bottom.length))) {
        c.fillStyle = b.look === 'grass' ? '#62b04a' : light;
        for (const [from, to] of top) c.fillRect(x + from * U, y, (to - from) * U + (to === b.w ? more : 0), b.look === 'grass' ? 11 : 6);
      }
      if (!isSide(g)) { // from above: a front, so it stands up
        c.fillStyle = light;
        for (const [from, to] of top) c.fillRect(x + from * U, y, (to - from) * U, 5);
        c.fillStyle = '#0003';
        for (const [from, to] of bottom) c.fillRect(x + from * U, y + h, (to - from) * U, 6);
      }
      outline(c, g, b, { x, y, w, h }, mix(b.color, -0.5));
    },
    ice(c, b, { x, y, w, h }, g) {
      c.fillStyle = '#b7ecff';
      fill(c, g, b, { x, y, w, h });
      outline(c, g, b, { x, y, w, h }, '#5fa8c9');
      c.fillStyle = '#ffffffb0';
      for (let at = 8; at < w; at += U) { c.beginPath(); c.moveTo(x + at, y + 16); c.lineTo(x + at + 12, y + 4); c.lineTo(x + at + 18, y + 4); c.lineTo(x + at + 6, y + 16); c.fill(); }
    },
    lava(c, b, { x, y, w, h }, g, time) {
      const { top, more, down } = open(g, b);
      c.fillStyle = b.color;
      c.beginPath();
      if (isSide(g)) { // the waves are in the place of the world, so they go on in the next block
        c.rect(x, y + 14, w + more, h - 14 + down);
        let last = 0;
        for (const [from, to] of [...top, [b.w, b.w]]) {
          if (from > last) c.rect(x + last * U, y, (from - last) * U + more, 15); // more lava on top
          last = to;
          if (from === to) continue;
          c.moveTo(x + from * U, y + 15);
          for (let at = from * U; at <= to * U; at += 5) c.lineTo(x + at, y + 8 + Math.sin((x + at) / 14 + time * 2.5) * 3);
          if (to === b.w) c.lineTo(x + w + more, y + 8 + Math.sin((x + w) / 14 + time * 2.5) * 3);
          c.lineTo(x + to * U + more, y + 15);
        }
      } else c.rect(x, y, w + more, h + down);
      c.fill();
      for (let at = 0; at < w / U; at += 1) for (let row = 0; row < h / U; row += 1) {
        const phase = (time * 0.5 + dots(b.x + at, b.y + row)) % 1;
        ball(c, x + at * U + 8 + dots(b.x + at, b.y + row + 3) * 24, y + row * U + 32 - phase * 20, 5 * Math.sin(phase * Math.PI), mix(b.color, 0.4), 0);
      }
    },
    water(c, all, g, time) { // all of it at once: you can see through it, so two layers would be darker
      c.fillStyle = isSide(g) ? '#3b9ddd99' : '#3b9ddd';
      c.beginPath();
      for (const b of all) c.rect(b.x * U, b.y * U, b.w * U + open(g, b).more, b.h * U + open(g, b).down);
      c.fill();
      c.strokeStyle = '#d4f1ff';
      c.lineWidth = 3;
      c.beginPath();
      const wave = (from, to, y, row) => { for (let x = from; x <= to; x += 5) c[x === from ? 'moveTo' : 'lineTo'](x, y + 3 + Math.sin(x / 11 + time * 2 + row) * 2.5); };
      for (const b of all) {
        if (isSide(g)) for (const [from, to] of open(g, b).top) wave((b.x + from) * U, (b.x + to) * U, b.y * U, 0);
        else for (let row = 0.5; row < b.h; row += 1) wave(b.x * U, (b.x + b.w) * U, (b.y + row) * U, b.y + row);
      }
      c.stroke();
    },
    ladder(c, b, { x, y, w, h }) {
      c.strokeStyle = '#8a5a2b';
      c.lineWidth = 5;
      c.beginPath();
      for (const at of [8, w - 8]) { c.moveTo(x + at, y); c.lineTo(x + at, y + h); }
      for (let at = 7; at < h; at += 13) { c.moveTo(x + 8, y + at); c.lineTo(x + w - 8, y + at); }
      c.stroke();
    },
    mud(c, b, { x, y, w, h }, g, time, view) {
      c.fillStyle = b.color;
      fill(c, g, b, { x, y, w, h });
      c.fillStyle = mix(b.color, -0.15);
      for (let row = Math.max(0, Math.floor(view.y - y / U)); row < Math.min(h / U, view.y + view.h - y / U); row += 1) for (let at = Math.max(0, Math.floor(view.x - x / U)); at < Math.min(w / U, view.x + view.w - x / U); at += 1) {
        const left = x + at * U + dots(b.x + at, b.y + row) * 28;
        const top = y + row * U + dots(b.y + row, b.x + at) * 28;
        c.fillRect(left, top, 3, 9);
        c.fillRect(left + 5, top + 3, 3, 6);
      }
    },
    road(c, b, place, g) {
      c.fillStyle = b.color;
      fill(c, g, b, place);
    },
  };

  // ---------- everything else ----------
  const middle = ({ x, y, w, h }) => [x + w / 2, y + h / 2];
  function price(c, b, g) {
    const [x, y] = [(b.x + b.w / 2) * U, b.y * U + (isSide(g) && !say(b.text) ? 10 : -26)];
    const text = String(b.price);
    c.font = '600 15px "Pixelify Sans", monospace';
    const wide = c.measureText(text).width + 28;
    box(c, x - wide / 2, y - 11, wide, 22, g.money >= b.price || g.isLit ? '#fff3a0' : '#cfc8dd', { round: 8, line: 2 });
    ball(c, x - wide / 2 + 11, y, 5, '#f5c431', 1.5);
    letters(c, text, x + 7, y + 1, 15);
  }
  function signText(c, b, { x, y, w }, g) {
    const p = g.player;
    if (!Motor.isStill(g) && Math.hypot(p.x + p.w / 2 - b.x - b.w / 2, p.y + p.h / 2 - b.y - b.h / 2) > 3.2) return null;
    return () => bubble(c, say(b.text), x + w / 2, y - 8); // on top of everything
  }
  const DRAW = {
    decor(c, b, at, g, time) {
      const size = Math.min(at.w, at.h) * 0.92;
      c.save();
      moving(c, b, at, time);
      c.font = `${size}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'alphabetic';
      c.fillStyle = INK;
      c.fillText(Blokken.BLOCKS.decor.set.icon.options[b.icon][0], at.x + at.w / 2, at.y + at.h - size * 0.13);
      c.restore();
    },
    sign(c, b, { x, y, w, h }, g) {
      if (!isSide(g)) { box(c, x + 4, y + 8, w - 8, h - 14, '#c98f4e'); letters(c, '…', x + w / 2, y + h / 2 - 3, 18); }
      else {
        c.fillStyle = '#7a4b22';
        c.fillRect(x + w / 2 - 3, y + h - 6, 6, U + 6);
        box(c, x, y, w, h - 4, '#c98f4e');
        letters(c, '!', x + w / 2, y + h / 2 - 1, 24);
      }
      return signText(c, b, { x, y, w }, g);
    },
    lift(c, b, { x, y, w, h }) {
      box(c, x, y, w, h * 0.55, b.color);
      c.fillStyle = mix(b.color, -0.25);
      for (let at = 10; at < w - 8; at += 20) c.fillRect(x + at, y + 7, 8, 8);
    },
    belt(c, b, { x, y, w, h }, g, time) {
      box(c, x, y, w, h, '#4a4a58');
      c.save();
      c.beginPath();
      c.rect(x + 3, y + 3, w - 6, h - 6);
      c.clip();
      c.strokeStyle = b.isOn ? '#f1c40f' : '#777';
      c.lineWidth = 4;
      const way = Math.sign(b.speed) || 1;
      const move = b.isOn ? ((time * b.speed * U) % 20 + 20) % 20 : 0;
      for (let at = -20; at < w + 20; at += 20) { c.beginPath(); c.moveTo(x + at + move - way * 4, y + 5); c.lineTo(x + at + move + way * 3, y + 11); c.lineTo(x + at + move - way * 4, y + 17); c.stroke(); }
      c.restore();
    },
    spring(c, b, { x, y, w, h }, g) {
      const press = Math.max(0, 1 - (g.tick - (b.hit ?? -99)) / 18);
      const top = y + h * 0.45 - press * 14;
      c.strokeStyle = '#9aa3b5';
      c.lineWidth = 4;
      c.beginPath();
      for (let i = 0; i <= 5; i += 1) c.lineTo(x + w / 2 + (i % 2 ? 9 : -9), y + h - 3 - ((y + h - 3 - top) * i) / 5);
      c.stroke();
      box(c, x + 3, top - 5, w - 6, 9, '#ff5f7e');
    },
    portal(c, b, { x, y, w, h }, g, time) {
      const color = `hsl(${b.pair * 67 + 200} 80% 60%)`;
      const [mx, my] = middle({ x, y, w, h });
      if (b.look === 'door') { // seen from the front, with the dark behind it. Same colour: they belong together
        box(c, x + 3, y + 2, w - 6, h - 3, mix(color, -0.45), { round: [12, 12, 2, 2] });
        box(c, x + 8, y + 7, w - 16, h - 8, INK, { round: [8, 8, 0, 0], line: 0 });
        const wide = (w - 16) * 0.62; // it stands ajar
        c.beginPath();
        c.moveTo(x + 8, y + 9);
        c.lineTo(x + 8 + wide, y + 13);
        c.lineTo(x + 8 + wide, y + h + 2);
        c.lineTo(x + 8, y + h - 1);
        c.closePath();
        c.fillStyle = color;
        c.fill();
        c.lineWidth = 2;
        c.strokeStyle = INK;
        c.stroke();
        ball(c, x + 3 + wide, my + 3, 2.5, '#ffe58a', 1);
        return;
      }
      if (b.look === 'hole') { // an arch in the skirting board. You see somebody's eyes now and then
        box(c, x + 3, y + 3, w - 6, h - 3, mix(color, -0.3), { round: [w / 2, w / 2, 2, 2] });
        box(c, x + 8, y + 9, w - 16, h - 9, INK, { round: [w / 2, w / 2, 0, 0], line: 0 });
        if (Math.sin(time * 0.9 + b.x) > 0.2 && Math.sin(time * 5 + b.x) > -0.95) for (const side of [-4, 4]) ball(c, mx + side, y + h - 14, 2.2, '#fff', 0);
        return;
      }
      for (let i = 3; i > 0; i -= 1) {
        c.beginPath();
        c.ellipse(mx, my, (w / 2) * (i / 3) * (0.86 + Math.sin(time * 3 + i) * 0.06), (h / 2) * (i / 3), time * (i % 2 ? 1 : -1) * 0.4, 0, TAU);
        c.fillStyle = i % 2 ? color : '#fff9';
        c.fill();
      }
    },
    crate(c, b, { x, y, w, h }) {
      if (b.look === 'stone') {
        box(c, x + 1, y + 1, w - 2, h - 2, b.color, { round: 10 });
        c.fillStyle = mix(b.color, 0.25);
        c.fillRect(x + 9, y + 6, w * 0.4, 4);
        c.fillStyle = mix(b.color, -0.25);
        for (const [px, py] of [[0.62, 0.45], [0.3, 0.62], [0.7, 0.75]]) c.fillRect(x + w * px, y + h * py, 6, 4);
        return;
      }
      if (b.look === 'gift') {
        const band = mix(b.color, 0.6);
        box(c, x + 2, y + 8, w - 4, h - 9, b.color);
        c.fillStyle = band;
        c.fillRect(x + w / 2 - 4, y + 9, 8, h - 11);
        c.fillRect(x + 4, y + h / 2, w - 8, 7);
        for (const side of [-1, 1]) { c.beginPath(); c.ellipse(x + w / 2 + side * 7, y + 6, 7, 4.5, side * 0.4, 0, TAU); c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); }
        return;
      }
      box(c, x + 1, y + 1, w - 2, h - 2, b.color);
      c.strokeStyle = mix(b.color, -0.35);
      c.lineWidth = 4;
      c.strokeRect(x + 7, y + 7, w - 14, h - 14);
      c.beginPath();
      c.moveTo(x + 9, y + h - 9);
      c.lineTo(x + w - 9, y + 9);
      c.stroke();
    },
    loose(c, b, at, g, time) {
      const { body } = b;
      const [x, y] = [body.cx * U, body.cy * U];
      c.save();
      c.translate(x, y);
      c.rotate(body.a);
      const outline = () => {
        c.beginPath();
        if (body.r) c.arc(0, 0, body.r * U, 0, TAU); else { body.pts.forEach(([px, py]) => c.lineTo(px * U, py * U)); c.closePath(); }
      };
      const [left, top, w, h] = body.r ? [-body.r * U, -body.r * U, body.r * 2 * U, body.r * 2 * U] : [body.pts[0][0], body.pts[0][1], 0, 0].map((_, i) => { const list = body.pts.map((p) => p[i % 2]); return (i < 2 ? Math.min(...list) : Math.max(...list) - Math.min(...list)) * U; });
      outline();
      const isGlass = b.look === 'glass';
      c.fillStyle = isGlass ? `${mix(b.color, 0.5)}a0` : b.color;
      c.fill();
      c.save();
      c.clip();
      c.lineWidth = 2;
      c.strokeStyle = mix(b.color, -0.3);
      c.fillStyle = mix(b.color, b.look === 'stone' ? -0.22 : 0.3);
      if (b.look === 'wood') { // the grain goes along the longest side
        const isLong = w >= h;
        for (let n = 9; n < (isLong ? h : w); n += 10) { c.beginPath(); if (isLong) { c.moveTo(left, top + n); c.lineTo(left + w, top + n); } else { c.moveTo(left + n, top); c.lineTo(left + n, top + h); } c.stroke(); }
        for (let n = 0; n < Math.max(w, h) / U; n += 1.4) { const along = (n + dots(b.id, Math.round(n * 3)) * 0.8 + 0.2) * U; c.fillStyle = mix(b.color, -0.3); c.fillRect(isLong ? left + along : left + w / 2 - 3, isLong ? top + h / 2 - 3 : top + along, 6, 6); }
      } else if (b.look === 'stone') for (let n = 0; n < (w * h) / U / 60 + 3; n += 1) c.fillRect(left + dots(b.id + n, 5) * w, top + dots(n, b.id + 9) * h, 7, 4);
      else if (isGlass) for (const [part, wide] of [[0.2, 7], [0.42, 3]]) { c.fillStyle = '#ffffffb0'; c.beginPath(); c.moveTo(left + w * part, top); c.lineTo(left + w * part + wide, top); c.lineTo(left + w * part + wide - 12, top + h); c.lineTo(left + w * part - 12, top + h); c.fill(); }
      else { c.fillRect(left, top, w, 5); for (const px of [left + 6, left + w - 6]) for (const py of [top + 6, top + h - 6]) ball(c, px, py, 2.2, mix(b.color, -0.4), 0); }
      if (body.r) { c.beginPath(); c.moveTo(0, 0); c.lineTo(body.r * U, 0); c.lineWidth = 3; c.strokeStyle = mix(b.color, -0.4); c.stroke(); } // so you see it roll
      if (b.sore > 0.3) { // cracks, more of them when it is nearly broken
        c.strokeStyle = INK;
        c.lineWidth = 2;
        for (let n = 0; n < (b.sore > 0.65 ? 4 : 2); n += 1) {
          let [px, py] = [left + dots(b.id, n) * w, top + (n % 2) * h];
          c.beginPath();
          c.moveTo(px, py);
          for (let k = 1; k < 4; k += 1) { px += (dots(b.id + k, n) - 0.5) * 24; py += (n % 2 ? -1 : 1) * h * 0.2; c.lineTo(px, py); }
          c.stroke();
        }
      }
      if (b.boom) letters(c, '💥', 0, 1, Math.min(w, h, 30) * 0.7);
      c.restore();
      outline();
      c.lineWidth = 2.5;
      c.strokeStyle = INK;
      c.stroke();
      c.restore();
      if (b.isHanging) { c.globalAlpha = 0.6; for (const side of [-1, 1]) ball(c, x + side * w * 0.3, y + h / 2 + 7 + Math.sin(time * 4 + side) * 2, 3, '#ffffff', 0); c.globalAlpha = 1; }
    },
    ball(c, b, at, g, time) {
      const { body, base } = b;
      const r = body.r * U;
      const home = middle({ x: base.x * U, y: base.y * U, w: base.w * U, h: base.h * U });
      const [x, y] = [body.cx * U, body.cy * U];
      const isPull = b.way === 'pull';
      if (isPull) { // where it hangs, and the elastic
        c.lineWidth = 3;
        c.strokeStyle = '#ffffff90';
        c.setLineDash([6, 6]);
        c.beginPath();
        c.arc(...home, r + 5, 0, TAU);
        c.stroke();
        c.setLineDash([]);
        if (b.pull) {
          const angle = Math.atan2(b.pull.y, b.pull.x) + Math.PI / 2;
          c.lineCap = 'round';
          for (const [wide, color] of [[9, INK], [5, '#8a4f26']]) for (const side of [-1, 1]) {
            c.lineWidth = wide;
            c.strokeStyle = color;
            c.beginPath();
            c.moveTo(home[0] + Math.cos(angle) * side * (r + 5), home[1] + Math.sin(angle) * side * (r + 5));
            c.lineTo(x + Math.cos(angle) * side * r * 0.9, y + Math.sin(angle) * side * r * 0.9);
            c.stroke();
          }
          c.lineCap = 'butt';
        }
      }
      if (b.tries && (b.left > 0 || isPull)) { // how many you still have
        const text = `×${Math.max(0, b.left)}`;
        const [tx, ty] = isPull ? [home[0], home[1] + r + 18] : [x, y - r - 12];
        letters(c, text, tx + 1.5, ty + 1.5, 18, INK);
        letters(c, text, tx, ty, 18, '#fff');
      }
      if (b.state === 'empty') return null;
      if (!b.isUsed && !b.isDragged) { // this one you can grab
        c.globalAlpha = 0.5 + Math.sin(time * 4) * 0.4;
        c.lineWidth = 3;
        c.strokeStyle = '#fff';
        c.beginPath();
        c.arc(x, y, r + 9 + Math.sin(time * 4) * 3, 0, TAU);
        c.stroke();
        c.globalAlpha = 1;
      }
      c.save();
      c.translate(x, y);
      c.rotate(body.a);
      const head = b.look === 'head' && faces?.find(({ part }) => part === 'head');
      const mine = picOf(g, b);
      if (mine) image(c, Plaatjes.canvas(mine, time), -r * 1.1, -r * 1.1, r * 2.2, r * 2.2);
      else if (head) {
        const size = r * 2.7;
        c.drawImage(head.picture, -size / 2, -size / 2, size, size);
      } else if (b.look === 'bomb') {
        c.lineWidth = 4;
        c.strokeStyle = '#8a4f26';
        c.beginPath();
        c.moveTo(0, -r);
        c.quadraticCurveTo(6, -r - 9, 12, -r - 8);
        c.stroke();
        ball(c, 13, -r - 8, 3 + Math.sin(time * 20), '#ffde59', 0);
        ball(c, 0, 0, r, '#2b2540');
        ball(c, -r * 0.35, -r * 0.35, r * 0.18, '#ffffffb0', 0);
      } else {
        ball(c, 0, 0, r, b.color);
        if (b.look === 'stone') { c.fillStyle = mix(b.color, -0.25); for (const [px, py] of [[-0.4, -0.2], [0.2, 0.35], [0.3, -0.45]]) c.fillRect(px * r, py * r, 6, 4); } else {
          c.lineWidth = 4;
          c.strokeStyle = mix(b.color, 0.6);
          c.beginPath();
          c.arc(0, 0, r * 0.55, 0.3, 2.4);
          c.stroke();
        }
      }
      c.restore();
      const way = b.pull && b.aim ? Motor.pathOf(g, b) : [];
      return way.length ? () => way.forEach((one, i) => { c.globalAlpha = 1 - i / (way.length + 3); ball(c, one.x * U, one.y * U, 5 - i * 0.15, '#fff', 2); c.globalAlpha = 1; }) : null;
    },
    door(c, b, { x, y, w, h }) {
      const isTall = h >= w;
      const gone = b.gap * 0.86;
      c.save();
      c.beginPath();
      c.rect(x, y, w, h);
      c.clip();
      const at = isTall ? { x, y: y - h * gone, w, h } : { x: x - w * gone, y, w, h };
      if (b.look === 'bars') { // you can look through it
        for (let n = 6; n < (isTall ? w : h) - 3; n += 10) isTall ? box(c, at.x + n - 2, at.y + 1, 5, at.h - 2, b.color, { line: 1.5, round: 2 }) : box(c, at.x + 1, at.y + n - 2, at.w - 2, 5, b.color, { line: 1.5, round: 2 });
        for (const part of [0.15, 0.85]) isTall ? box(c, at.x + 1, at.y + h * part - 3, at.w - 2, 6, b.color, { line: 1.5, round: 2 }) : box(c, at.x + w * part - 3, at.y + 1, 6, at.h - 2, b.color, { line: 1.5, round: 2 });
      } else {
        box(c, at.x + 2, at.y + 1, at.w - 4, at.h - 2, b.color);
        c.fillStyle = mix(b.color, -0.25);
        if (b.look === 'wood') {
          for (let n = 12; n < (isTall ? w : h) - 6; n += 10) isTall ? c.fillRect(at.x + n, at.y + 3, 2, h - 6) : c.fillRect(at.x + 3, at.y + n, w - 6, 2);
          ball(c, at.x + (isTall ? w - 10 : w / 2), at.y + (isTall ? h / 2 : h - 10), 3.5, '#ffe58a', 1.5);
        } else if (isTall) for (let row = 8; row < h - 8; row += 20) c.fillRect(at.x + 8, at.y + row, w - 16, 7);
        else for (let row = 8; row < w - 8; row += 20) c.fillRect(at.x + row, at.y + 8, 7, h - 16);
      }
      c.restore();
    },
    // The area where the player can draw. Pale when he can not any more
    draw(c, b, { x, y, w, h }, g) {
      const isFree = b.slots ? Motor.canDraw(g, b) : true;
      const old = c.globalAlpha;
      if (!isFree) c.globalAlpha = old * 0.3;
      c.beginPath();
      c.roundRect(x + 2, y + 2, w - 4, h - 4, 8);
      c.fillStyle = `${b.color}2e`;
      c.fill();
      c.lineWidth = 3;
      c.setLineDash([9, 7]);
      c.strokeStyle = '#fff';
      c.stroke();
      c.lineDashOffset = 8;
      c.strokeStyle = b.color;
      c.stroke();
      c.setLineDash([]);
      c.lineDashOffset = 0;
      if (isFree && !b.strokes?.length && g.draws !== b.id) { // a pencil
        const size = Math.min(w, h, 90) * 0.5;
        c.save();
        c.translate(x + w / 2, y + h / 2);
        c.rotate(Math.PI / 4);
        c.scale(size / 40, size / 40);
        box(c, -6, -22, 12, 7, '#ff9dbb', { round: 2 });
        box(c, -6, -15, 12, 25, b.color, { round: 0 });
        c.beginPath();
        c.moveTo(-6, 10);
        c.lineTo(6, 10);
        c.lineTo(0, 22);
        c.closePath();
        c.fillStyle = '#ffe0b0';
        c.fill();
        c.lineWidth = 2.5;
        c.strokeStyle = INK;
        c.stroke();
        c.restore();
      }
      c.globalAlpha = old;
    },
    drawn(c, b) {
      c.save();
      c.translate(b.body.cx * U, b.body.cy * U);
      c.rotate(b.body.a);
      sketch(c, b.lines, b);
      c.restore();
    },
    wind(c, b, { x, y, w, h }, g, time) {
      if (!b.isOn) return;
      const angle = Math.atan2(b.dy, b.dx);
      const isCar = g.game.control === 'car';
      c.save();
      c.beginPath();
      c.rect(x, y, w, h);
      c.clip();
      if (isCar) { c.fillStyle = '#ffce3a55'; c.fillRect(x, y, w, h); }
      c.strokeStyle = isCar ? '#ffe27a' : '#ffffffaa';
      c.lineWidth = isCar ? 6 : 3;
      for (let row = 0; row < h / U; row += 1) for (let at = 0; at < w / U; at += 1) {
        c.save();
        const part = ((time * 1.6 + (isCar ? at / 3 : dots(at, row))) % 1) - 0.5;
        c.translate(x + (at + 0.5) * U, y + (row + 0.5) * U);
        c.rotate(angle);
        c.globalAlpha = 1 - Math.abs(part) * 1.8;
        c.beginPath();
        if (isCar) { c.moveTo(-8, -12); c.lineTo(6, 0); c.lineTo(-8, 12); } else { c.moveTo(part * U - 10, 0); c.lineTo(part * U + 10, 0); }
        c.stroke();
        c.restore();
      }
      c.restore();
    },
    button(c, b, { x, y, w, h }, g, time) {
      const down = b.on || b.isIn;
      const text = say(b.text);
      if (Motor.isStill(g)) {
        plate(c, { x, y, w, h }, text || '●', b.color);
        c.globalAlpha = 0.5 + Math.sin(time * 4) * 0.4;
        c.strokeStyle = '#fff';
        c.lineWidth = 3;
        c.beginPath();
        c.roundRect(x - 2, y - 2, w + 4, h + 2, 13);
        c.stroke();
        c.globalAlpha = 1;
        return;
      }
      if (b.look === 'lever') {
        const [fx, fy] = [x + w / 2, isSide(g) ? y + h - 5 : y + h / 2 + 5];
        const turn = down ? 0.7 : -0.7;
        c.lineCap = 'round';
        for (const [color, wide] of [[INK, 9], ['#cfc8dd', 4.5]]) { c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + Math.sin(turn) * 24, fy - Math.cos(turn) * 24); c.lineWidth = wide; c.strokeStyle = color; c.stroke(); }
        c.lineCap = 'butt';
        ball(c, fx + Math.sin(turn) * 24, fy - Math.cos(turn) * 24, 6.5, down ? mix(b.color, 0.45) : b.color);
        box(c, fx - 12, fy - 5, 24, 10, '#5d5470');
      } else if (isSide(g)) {
        box(c, x + 4, y + h - (down ? 10 : 15), w - 8, down ? 7 : 12, b.color); // it goes down into its foot
        box(c, x + 1, y + h - 5, w - 2, 5, '#5d5470');
      } else {
        box(c, x + 4, y + 4, w - 8, h - 8, '#5d5470', { round: 8 });
        ball(c, x + w / 2, y + h / 2, down ? 9 : 12, down ? mix(b.color, 0.45) : b.color);
      }
      if (text) letters(c, text, x + w / 2, y - 8, 14, g.game.sky === 'cave' || g.game.sky === 'night' ? '#fff' : INK);
    },
    note(c, b, at, g, time) { // pale when you have read it
      plate(c, { ...at, y: at.y + Math.sin(time * 3 + b.x) * (b.on ? 0 : 2) }, say(b.label).trim() || '?', b.on ? mix(b.color, 0.45) : b.color);
    },
    key(c, b, { x, y, w, h }, g, time) {
      const [mx, my] = middle({ x, y, w, h });
      c.save();
      c.translate(mx, my + Math.sin(time * 3) * 3);
      c.fillStyle = b.color;
      c.strokeStyle = INK;
      c.lineWidth = 2.5;
      c.beginPath();
      c.roundRect(-3, -3.5, 19, 7, 2);
      c.roundRect(6, 1, 4, 8, 1);
      c.roundRect(12, 1, 4, 7, 1);
      c.stroke();
      c.fill();
      c.beginPath();
      c.arc(-7, 0, 8, 0, TAU);
      c.arc(-7, 0, 3, 0, TAU, true);
      c.fill();
      c.stroke();
      c.restore();
    },
    lock(c, b, { x, y, w, h }) {
      box(c, x + 1, y + 1, w - 2, h - 2, mix(b.color, -0.1));
      const [mx, my] = middle({ x, y, w, h });
      ball(c, mx, my - 4, 6, INK, 0);
      c.beginPath();
      c.moveTo(mx - 3, my - 3);
      c.lineTo(mx + 3, my - 3);
      c.lineTo(mx + 5, my + 11);
      c.lineTo(mx - 5, my + 11);
      c.fill();
    },
    turret(c, b, { x, y, w, h }) { tower(c, middle({ x, y, w, h }), b.aim || 0, '#7f8c9b', 1); },
    spot(c, b, { x, y, w, h }, g, time, chosen) {
      box(c, x + 3, y + 3, w - 6, h - 6, '#a9b08f', { round: 7, edge: '#69704f' });
      if (b.level) return void tower(c, middle({ x, y, w, h }), b.aim, { arrow: '#c0392b', ice: '#38a3d6', bomb: '#3d3d4d' }[b.tower], b.level, b.tower);
      if (chosen !== b.id) letters(c, '+', x + w / 2, y + h / 2 - 1, 26, g.money >= b.cost ? '#fff' : '#69704f');
    },
    base(c, b, { x, y, w, h }) {
      const part = b.health / b.most;
      if (b.look === 'castle') {
        box(c, x + 4, y + 14, w - 8, h - 16, '#9aa3b5');
        for (let at = 0; at < 3; at += 1) box(c, x + 4 + (at * (w - 8)) / 2.6, y + 4, (w - 8) / 4.4, 14, '#9aa3b5');
        box(c, x + w / 2 - 8, y + h - 24, 16, 22, '#5a3b22', { round: 8 });
      } else { // a cake, and every bite is a piece less
        const [mx, my] = middle({ x, y, w, h });
        const r = Math.min(w, h) * 0.44;
        ball(c, mx, my + 5, r + 4, '#fff');
        for (const [down, color] of [[5, '#a0603a'], [0, '#ff9dbb']]) { c.beginPath(); c.moveTo(mx, my + down); c.arc(mx, my + down, r, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.02, part)); c.closePath(); c.fillStyle = color; c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke(); }
        for (let i = 0; i < b.most && i < 12; i += 1) { const angle = -Math.PI / 2 + ((i + 0.5) / Math.min(12, b.most)) * TAU; if ((i + 0.5) / Math.min(12, b.most) < part) ball(c, mx + Math.cos(angle) * r * 0.72, my + Math.sin(angle) * r * 0.72, 4.5, '#d6283f', 1.5); }
      }
      bar(c, x + w / 2, y - 7, w * 0.8, part);
    },
    racer(c, b, at) { car(c, middle(at), b.angle, b.color); },
    spikes(c, b, { x, y, w, h }) {
      const up = b.isOn ? 1 : 0.2;
      c.fillStyle = '#c3cad6';
      c.strokeStyle = INK;
      c.lineWidth = 2;
      for (let at = 0; at < w - 5; at += U / 3) { c.beginPath(); c.moveTo(x + at + 1, y + h); c.lineTo(x + at + U / 6, y + h - h * 0.6 * up); c.lineTo(x + at + U / 3 - 1, y + h); c.closePath(); c.fill(); c.stroke(); }
    },
    finish(c, b, { x, y, w, h }, g, time) {
      if (g.game.control === 'car') {
        for (let row = 0; row < h / 10; row += 1) for (let at = 0; at < w / 10; at += 1) { c.fillStyle = (row + at) % 2 ? '#fff' : INK; c.fillRect(x + at * 10, y + row * 10, 10, 10); }
        return;
      }
      if (b.isOpen === false) c.globalAlpha = 0.4;
      if (!isSide(g)) box(c, x + 3, y + 3, w - 6, h - 6, '#ffffffaa', { round: 8, edge: '#27ae60' });
      c.fillStyle = '#e8e2f2';
      c.strokeStyle = INK;
      c.lineWidth = 2;
      c.beginPath();
      c.rect(x + 7, y + 4, 5, h - 4);
      c.fill();
      c.stroke();
      c.beginPath();
      const flag = (row, end) => { const list = []; for (let i = 0; i <= 6; i += 1) list.push([x + 12 + i * 4, y + row + Math.sin(time * 5 + i) * i * 0.35]); return end ? list.reverse() : list; };
      for (const [px, py] of [...flag(5), ...flag(24, true)]) c.lineTo(px, py);
      c.closePath();
      c.fillStyle = '#c4cd26';
      c.fill();
      c.stroke();
      c.globalAlpha = 1;
    },
    check(c, b, { x, y, w, h }, g) {
      if (g.game.control === 'car') { // on the road you do not see it, only in the editor
        if (!g.isLit) return;
        c.fillStyle = '#c4cd2666';
        c.fillRect(x, y, w, h);
        c.setLineDash([8, 6]);
        c.lineWidth = 3;
        c.strokeStyle = '#c4cd26';
        c.strokeRect(x + 2, y + 2, w - 4, h - 4);
        c.setLineDash([]);
        return;
      }
      if (!isSide(g)) return void box(c, x + 6, y + 6, w - 12, h - 12, b.on ? '#c4cd26' : '#fff8', { round: 14 });
      c.fillStyle = '#8f86a8';
      c.fillRect(x + w / 2 - 2.5, y + h * 0.25, 5, h * 0.75);
      ball(c, x + w / 2, y + h * 0.25, 9, b.on ? '#c4cd26' : '#cfc8dd');
    },
    coin(c, b, { x, y, w, h }, g, time) {
      const [mx, my] = middle({ x, y, w, h });
      const wide = Math.max(0.15, Math.abs(Math.cos(time * 2.5 + b.x)));
      c.save();
      c.translate(mx, my);
      c.scale(wide, 1);
      if (b.look === 'gem' || b.look === 'star') {
        c.beginPath();
        if (b.look === 'gem') for (const [px, py] of [[-7, -9], [7, -9], [12, -2], [0, 12], [-12, -2]]) c.lineTo(px, py);
        else for (let i = 0; i < 10; i += 1) c.lineTo(Math.sin((i * TAU) / 10) * (i % 2 ? 5.5 : 13), -Math.cos((i * TAU) / 10) * (i % 2 ? 5.5 : 13));
        c.closePath();
        c.fillStyle = b.look === 'gem' ? '#4fd6e8' : '#ffd84a';
        c.fill();
        c.lineWidth = 2.5;
        c.strokeStyle = INK;
        c.stroke();
        if (b.look === 'gem') { c.fillStyle = '#ffffffa0'; c.fillRect(-6, -6, 6, 4); }
      } else {
        ball(c, 0, 0, 10, '#f5c431');
        ball(c, 0, 0, 5.5, '#ffe58a', 0);
      }
      c.restore();
    },
    heart(c, b, { x, y, w, h }, g, time) {
      const [mx, my] = middle({ x, y, w, h });
      c.save();
      c.translate(mx, my);
      c.scale(1 + Math.sin(time * 5) * 0.07, 1 + Math.sin(time * 5) * 0.07);
      c.beginPath();
      c.moveTo(0, 11);
      c.bezierCurveTo(-18, -2, -9, -15, 0, -5);
      c.bezierCurveTo(9, -15, 18, -2, 0, 11);
      c.fillStyle = '#e8425a';
      c.fill();
      c.lineWidth = 2.5;
      c.strokeStyle = INK;
      c.stroke();
      c.restore();
    },
    snack(c, b, { x, y, w, h }, g, time) {
      const [mx, my] = middle({ x, y, w, h });
      c.save();
      c.translate(mx, my + Math.sin(time * 3 + b.x) * 3);
      if (b.what === 'koek') {
        ball(c, 0, 0, 12, '#d9a05b');
        for (const [px, py] of [[-5, -4], [4, -5], [1, 4], [-5, 5], [7, 3]]) ball(c, px, py, 2, '#6b3a1c', 0);
      } else {
        c.lineWidth = 3;
        c.strokeStyle = '#e8425a';
        c.beginPath();
        c.moveTo(2, -8);
        c.lineTo(7, -18);
        c.stroke();
        c.beginPath();
        for (const [px, py] of [[-9, -9], [9, -9], [6, 13], [-6, 13]]) c.lineTo(px, py);
        c.closePath();
        c.fillStyle = '#ffd84a';
        c.fill();
        c.lineWidth = 2.5;
        c.strokeStyle = INK;
        c.stroke();
        c.fillStyle = '#fffa';
        c.fillRect(-5, -5, 3, 12);
      }
      c.restore();
      if (b.many > 1) { letters(c, `×${b.many}`, x + w - 3, y + h - 3, 15, INK); letters(c, `×${b.many}`, x + w - 4, y + h - 4, 15, '#fff'); }
    },
    buddy(c, b, { x, y, w, h }, g, time) {
      const [mx, foot] = [x + w / 2, isSide(g) ? y + h : y + h / 2 + 0.31 * U];
      const mine = (b.isMoving && picOf(g, { pic: b.picWalk })) || picOf(g, b);
      if (!isSide(g)) { c.fillStyle = '#0003'; c.beginPath(); c.ellipse(mx, foot, 13, 5, 0, 0, TAU); c.fill(); }
      c.save();
      c.translate(mx, foot - (b.up || 0) * U);
      if (mine) standing(c, Plaatjes.canvas(mine, time), (isSide(g) ? 1.7 : 1.4) * U, b.dir, b.faces);
      else {
        const who = buddyOf(b.look);
        const is = (kind, at) => Avatar.move(who.avatar, kind, at);
        const scale = isSide(g) ? 0.235 : 0.19;
        if (who) {
          c.scale(scale * b.dir, scale);
          c.translate(-65, -248);
          Avatar.paint(c, who.parts, b.isMoving ? (b.isAir ? is('jump', 0.5) : is('walk', (b.walked || 0) * 0.42)) : is('idle', time / 2.4));
        }
      }
      c.restore();
    },
    light(c, b, { x, y, w, h }) {
      const [mx, my] = middle({ x, y, w, h });
      ball(c, mx, my, 9, b.isOn ? '#fff3a0' : '#6b6480');
      c.fillStyle = '#9aa3b5';
      c.fillRect(mx - 4, my + 8, 8, 6);
    },
  };

  // Something to tap, with a text that always fits
  function plate(c, { x, y, w, h }, text, color) {
    const thick = Math.min(7, h / 6);
    box(c, x + 3, y + 3 + thick, w - 6, h - 6 - thick, mix(color, -0.35), { round: 9 });
    box(c, x + 3, y + 3, w - 6, h - 6 - thick, color, { round: 9 });
    let size = Math.min(26, h * 0.62);
    c.font = `600 ${size}px "Pixelify Sans", monospace`;
    size = Math.max(7, Math.min(size, (size * (w - 14)) / c.measureText(text).width));
    letters(c, text, x + w / 2, y + (h - thick) / 2 + 1, size, '#fff');
  }
  function tower(c, [x, y], aim, color, level, kind) {
    ball(c, x, y, 13, mix(color, 0.35));
    c.save();
    c.translate(x, y);
    c.rotate(aim);
    if (kind === 'ice') box(c, 2, -7, 15, 14, color, { round: 7 });
    else if (kind === 'bomb') box(c, 0, -8, 18, 16, color, { round: 3 });
    else box(c, 0, -4, 20, 8, color, { round: 2 });
    c.restore();
    ball(c, x, y, 7, color);
    for (let i = 0; i < level && level > 1; i += 1) ball(c, x - (level - 1) * 4 + i * 8, y + 15, 3, '#ffe58a', 1.5);
  }
  function bar(c, x, y, wide, part) {
    c.fillStyle = INK;
    c.fillRect(x - wide / 2 - 2, y - 4, wide + 4, 8);
    c.fillStyle = part > 0.5 ? '#5fd35f' : part > 0.25 ? '#f1c40f' : '#e8425a';
    c.fillRect(x - wide / 2, y - 2, wide * Math.max(0, part), 4);
  }
  function car(c, [x, y], angle, color, face) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.fillStyle = INK;
    for (const [dx, dy] of [[-15, -14], [7, -14], [-15, 8], [7, 8]]) c.fillRect(dx, dy, 10, 6);
    box(c, -20, -11, 40, 22, color, { round: 7 });
    box(c, 4, -8, 8, 16, '#cdeefb', { round: 3 });
    c.fillStyle = '#fff6';
    c.fillRect(-17, -3, 34, 2.5);
    c.restore();
    if (face) face(x, y);
    else ball(c, x - Math.cos(angle) * 3, y - Math.sin(angle) * 3, 6.5, mix(color, 0.55));
  }
  function bubble(c, text, x, y, wide = 230) {
    c.font = '600 15px "Pixelify Sans", monospace';
    const all = lines(c, text, wide);
    const w = Math.max(...all.map((one) => c.measureText(one).width)) + 24;
    const h = all.length * 19 + 14;
    box(c, x - w / 2, y - h, w, h, '#fffdf5', { round: 8 });
    all.forEach((one, i) => letters(c, one, x, y - h + 17 + i * 19, 15));
  }

  function enemy(c, one, g, time) {
    if (one.body && Math.abs(one.body.a) > 0.01) { // it was knocked over
      const [mx, my] = [(one.x + one.w / 2) * U, (one.y + one.h / 2) * U];
      c.save();
      c.translate(mx, my);
      c.rotate(one.body.a);
      c.translate(-mx, -my);
      enemy(c, { ...one, body: null }, g, time);
      c.restore();
      return;
    }
    const [x, y, w, h] = [one.x * U, one.y * U, one.w * U, one.h * U];
    const isHit = g.tick - (one.hit ?? -99) < 6;
    const mine = picOf(g, one);
    const big = one.w / 0.76;
    if (!mine && Math.abs(big - 1) > 0.01) { // the same drawing, bigger or smaller, on the same feet
      c.save();
      c.translate(x + w / 2, y + h);
      c.scale(big, big);
      enemy(c, { ...one, x: -0.38, y: -0.76, w: 0.76, h: 0.76, body: null }, g, time);
      c.restore();
      return;
    }
    if (mine) {
      const size = Math.max(w, h) * 1.25;
      const up = one.act === 'still' ? 0 : Math.abs(Math.sin(time * one.speed * 2.6 + one.id)) * 3;
      const old = c.globalAlpha;
      c.save();
      if (isHit) c.globalAlpha = old * 0.5;
      c.translate(x + w / 2, y + h - up);
      standing(c, Plaatjes.canvas(mine, time), size, one.dir, one.faces);
      c.restore();
      if (one.most > 1 && one.health < one.most) bar(c, x + w / 2, y - 14, w, one.health / one.most);
      return;
    }
    const color = isHit ? '#ffffff' : one.cold > 0 ? '#8fd6f5' : one.color;
    const hop = one.act === 'still' ? 0 : Math.abs(Math.sin(time * one.speed * 2.6 + one.id)) * 3;
    if (!isSide(g)) { c.fillStyle = '#0003'; c.beginPath(); c.ellipse(x + w / 2, y + h, w * 0.42, 5, 0, 0, TAU); c.fill(); }
    if (one.act === 'fly') {
      const flap = Math.sin(time * 18) * 8;
      c.fillStyle = '#ffffffcc';
      c.strokeStyle = INK;
      c.lineWidth = 2;
      for (const side of [-1, 1]) { c.beginPath(); c.ellipse(x + w / 2 + side * 17, y + 8 - flap / 2, 11, 6, side * (0.5 - flap / 20), 0, TAU); c.fill(); c.stroke(); }
    } else if (one.look !== 'ghost') { // feet
      c.fillStyle = INK;
      for (const side of [-1, 1]) c.fillRect(x + w / 2 + side * 8 - 4, y + h - 5 + (side * Math.sin(time * one.speed * 5.2 + one.id) > 0 ? -2 : 0), 8, 5);
    }
    c.beginPath();
    if (one.look === 'robot') c.roundRect(x + 1, y + 2 - hop, w - 2, h - 6, 5);
    else {
      c.moveTo(x + 2, y + h - 4 - hop);
      c.bezierCurveTo(x - 1, y - 6 - hop, x + w + 1, y - 6 - hop, x + w - 2, y + h - 4 - hop);
      if (one.look === 'ghost') for (let i = 1; i <= 6; i += 1) c.lineTo(x + w - 2 - (i * (w - 4)) / 6, y + h - 4 - hop + (i % 2 ? 7 : 0) + Math.sin(time * 6 + i) * 1.5);
      c.closePath();
    }
    c.fillStyle = color;
    c.fill();
    c.lineWidth = 2.5;
    c.strokeStyle = INK;
    c.stroke();
    if (one.look === 'robot') { c.beginPath(); c.moveTo(x + w / 2, y + 2 - hop); c.lineTo(x + w / 2, y - 6 - hop); c.stroke(); ball(c, x + w / 2, y - 8 - hop, 3.5, Math.sin(time * 5 + one.id) > 0 ? '#ff5f5f' : '#ffd84a', 2); }
    eyes(c, x + w / 2 + one.dir * 3, y + h * 0.42 - hop, one.dir, one.isAngry);
    if (one.hits === 'none') { c.beginPath(); c.arc(x + w / 2 + one.dir * 3, y + h * 0.58 - hop, 5, 0.2, Math.PI - 0.2); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); } // it smiles
    if (one.most > 1 && one.health < one.most) bar(c, x + w / 2, y - 8 - hop, w, one.health / one.most);
  }

  // Lines that somebody drew, in cells. unit: how big a cell is
  function sketch(c, lines, { makes, color }, unit = U) {
    const thick = Motor.THICK * unit;
    const stroke = (width, tint, dash = []) => {
      c.beginPath();
      for (const line of lines) {
        line.forEach(([x, y], i) => (i ? c.lineTo(x * unit, y * unit) : c.moveTo(x * unit, y * unit)));
        if (line.length === 1) c.lineTo(line[0][0] * unit + unit / 900, line[0][1] * unit);
      }
      c.lineWidth = thick * width;
      c.strokeStyle = tint;
      c.setLineDash(dash.map((n) => n * unit));
      c.stroke();
    };
    c.save();
    c.lineCap = c.lineJoin = 'round';
    stroke(1.2, INK);
    stroke(0.82, { ice: '#bfeaff', lava: '#ff5a1f', ladder: '#8a5a3b' }[makes] || color);
    c.lineCap = 'butt';
    if (makes === 'ice') stroke(0.25, '#fff');
    if (makes === 'lava') stroke(0.35, '#ffde59', [0.25, 0.2]);
    if (makes === 'bounce') stroke(0.4, '#fff', [0.12, 0.2]);
    if (makes === 'ladder') { stroke(2.6, INK, [0.16, 0.28]); stroke(2.2, '#d9a05b', [0.1, 0.34]); }
    c.restore();
  }

  // One enemy, big, for a fight (js/gevecht.js): his feet are at 0,0 and he looks to the left. state and since: see there
  function foe(c, one, g, high, time, state = 'idle', since = 0) {
    const b = g.things[g.fixed.at.get(one.from)] || {};
    const other = picOf(g, { pic: { hit: b.picHit, hurt: b.picHurt, down: b.picDown }[state] });
    if (other) return standing(c, Plaatjes.canvas(other, since, state !== 'hit'), high * 1.25, -1, one.faces);
    c.save();
    c.scale(high / (one.h * U), high / (one.h * U));
    c.translate((-one.w * U) / 2, -one.h * U);
    enemy(c, { ...one, x: 0, y: 0, dir: -1, hit: -99, health: one.most, cold: 0, body: null, isAngry: true }, g, time);
    c.restore();
  }

  // The same for the player or a buddy with a picture of his own: he looks to the right. Null when he has none
  function figure(g, b, { idle, hit, hurt }) {
    const [still, ...others] = [idle, hit, hurt].map((pic) => picOf(g, { pic }));
    if (!still) return null;
    return (c, high, time, state, since) => {
      const other = { hit: others[0], hurt: others[1], down: others[1] }[state];
      standing(c, other ? Plaatjes.canvas(other, since, true) : Plaatjes.canvas(still, time), high * 1.15, 1, b.faces);
    };
  }

  function player(c, g, time, { parts, avatar, p = g.player }) { // p: somebody else in the same game
    const isMe = p === g.player;
    if (isMe && g.state === 'play' && p.safe > 0.2 && g.tick % 10 < 4) return;
    const isWon = isMe ? g.state === 'won' : p.isWinning;
    const x = (p.x + p.w / 2) * U;
    const foot = (p.y + p.h - (p.up || 0)) * U;
    const place = (scale, pose, dir = p.dir, down = 0) => {
      if (!parts) return void box(c, x - 10, foot - 50, 20, 50, '#c4cd26');
      c.save();
      c.translate(x, foot + down);
      c.scale(scale * dir * (p.size || 1), scale * (p.size || 1));
      c.translate(-65, -248);
      Avatar.paint(c, parts, pose);
      c.restore();
    };
    const is = (kind, at) => Avatar.move(avatar, kind, at);
    if (g.game.control === 'car') {
      const start = g.game.blocks.find((b) => b.type === 'start');
      const mine = start && picOf(g, start);
      if (mine) return ownCar(c, Plaatjes.canvas(mine, time), start, [x, (p.y + p.h / 2) * U], p.angle, 0.9 * U);
      car(c, [x, (p.y + p.h / 2) * U], p.angle, isMe ? '#c4cd26' : '#6fb7e8', (cx, cy) => {
        const head = parts?.find(({ part }) => part === 'head');
        if (!head) return;
        const size = 34 * (head.size / 87);
        c.drawImage(head.picture, cx - size / 2 - Math.cos(p.angle) * 3, cy - size * 0.66, size, size);
      });
      return;
    }
    const first = g.game.blocks.find((b) => b.type === 'start');
    const me = first && picOf(g, { pic: first.me });
    if (me) {
      const walking = p.isMoving && picOf(g, { pic: first.meWalk });
      const high = (isSide(g) ? 1.75 : 1.45) * U * (p.size || 1);
      if (!isSide(g)) { c.fillStyle = '#0003'; c.beginPath(); c.ellipse(x, foot, 13, 5, 0, 0, TAU); c.fill(); }
      c.save();
      c.translate(x, foot + 1 - (isWon ? Math.abs(Math.sin(time * 8)) * 10 : 0));
      if (p.lowness > 0) c.scale(1 + p.lowness * 0.1, 1 - p.lowness * 0.35);
      standing(c, Plaatjes.canvas(walking || me, time), high, p.dir, first.faces);
      c.restore();
      return;
    }
    if (Motor.isStill(g)) return place(isSide(g) ? 0.245 : 0.28, isWon ? is('win', time) : g.state === 'lost' ? is('death', 1) : is('idle', time / 2.6));
    if (!isSide(g)) { c.fillStyle = '#0003'; c.beginPath(); c.ellipse(x, foot, 13, 5, 0, 0, TAU); c.fill(); }
    const pose = isWon ? is('win', time)
      : p.isSwimming ? is('swim', time)
        : p.isClimbing ? { rightArm: 160 + Math.sin(p.y * 4) * 25, leftArm: -160 + Math.sin(p.y * 4) * 25, rightLeg: Math.sin(p.y * 4) * 20, leftLeg: -Math.sin(p.y * 4) * 20 }
          : p.lowness > 0 ? Avatar.move(avatar, p.isSliding ? 'slide' : 'crouch', p.lowness, p.isSliding ? p.slid : p.walked * 0.7)
            : isSide(g) && !p.isDown ? is('jump', Math.min(0.85, Math.max(0.15, 0.5 + p.vy / 40)))
            : p.isMoving ? is('walk', p.walked * 0.42) : is('idle', time / 2.6);
    place(isSide(g) ? 0.245 : 0.2, pose, p.dir, isSide(g) ? 1 : 2);
  }

  // ---------- the wires, to see how a game works ----------
  function drawWires(c, g, time) {
    c.fillStyle = '#120b2499';
    c.fillRect(0, 0, g.game.w * U, g.game.h * U);
    const at = (b) => [(b.x + b.w / 2) * U, (b.y + b.h / 2) * U];
    const isWired = new Set(g.fixed.wires.flatMap(([from, to]) => [g.things[from], g.things[to]]));
    for (const b of g.things) {
      const { hidden, name } = Blokken.BLOCKS[b.type] || {}; // what somebody drew is not a block
      if (!hidden && !isWired.has(b)) continue;
      if (b.type === 'path') { const [x, y] = at(b); ball(c, x, y, 9, '#fff'); letters(c, String(b.order), x, y, 12); continue; }
      const [x, y] = at(b);
      c.font = '600 11px "Pixelify Sans", monospace';
      const wide = c.measureText(say(name)).width + 12;
      box(c, x - wide / 2, y - 10, wide, 20, b.on || b.isOn ? '#fff3a0' : '#cfc8dd', { round: 6 });
      letters(c, say(name), x, y, 11);
      if (b.type === 'counter') letters(c, `${b.count}/${b.target}`, x, y + 18, 11, '#fff');
      if (b.type === 'number') letters(c, String(g.numbers[b.nr]), x, y + 18, 11, '#fff');
      if (b.type === 'timer' && b.left > 0) letters(c, b.left.toFixed(1), x, y + 18, 11, '#fff');
    }
    c.lineWidth = 3;
    for (const [from, to] of g.fixed.wires) {
      if (from === to) { itself(c, g.things[from]); continue; }
      const [x, y] = at(g.things[from]);
      const [toX, toY] = at(g.things[to]);
      const down = Math.min(60, Math.hypot(toX - x, toY - y) / 4) + 8;
      c.strokeStyle = g.things[from].on ? '#ffe14d' : '#8d84b0';
      c.setLineDash(g.things[from].on ? [9, 6] : []);
      c.lineDashOffset = -time * 40;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo((x + toX) / 2, (y + toY) / 2 + down, toX, toY);
      c.stroke();
    }
    c.setLineDash([]);
  }

  // ---------- the plan: what the editor shows on top of the game ----------
  const SIGNS = { zone: '👁', empty: '👻', purse: '👛', counter: '🔢', number: '🧮', timer: '⏰', and: ['EN', 'AND'], or: ['OF', 'OR'], not: ['NIET', 'NOT'], random: '🎲', memory: '🧠', spawner: '👾', show: '💬', film: '🎬', hero: '🧍', sound: '🔊', pay: '💰', win: '🏆', lose: '💔' };
  const TINTS = { merken: '#bfe3ff', denken: '#ffe49a', leven: '#e3c4ff', spel: '#c9f0b8' };
  const heart = (b) => [(b.x + b.w / 2) * U, (b.y + b.h / 2) * U];
  function plan(c, g, picked) {
    const routes = {};
    for (const b of g.game.blocks) if (b.type === 'path') (routes[b.route] ||= []).push(b);
    for (const [route, all] of Object.entries(routes)) {
      all.sort((a, b) => a.order - b.order);
      c.beginPath();
      for (const b of all) c.lineTo(...heart(b));
      if (g.game.control === 'car') c.closePath();
      c.lineWidth = 4;
      c.strokeStyle = `hsl(${route * 67 + 200} 80% 60%)`;
      c.setLineDash([10, 8]);
      c.stroke();
      c.setLineDash([]);
      for (const b of all) { ball(c, ...heart(b), 12, '#fff'); letters(c, String(b.order), ...heart(b), 15); }
    }
    const at = new Map(g.game.blocks.map((b) => [b.id, b]));
    const pairs = {};
    for (const b of g.game.blocks) if (b.type === 'portal') (pairs[b.pair] ||= []).push(b);
    for (const all of Object.values(pairs)) for (const [i, b] of all.entries()) if (i) { // where you come out
      c.beginPath();
      c.moveTo(...heart(all[i - 1]));
      c.lineTo(...heart(b));
      c.lineWidth = 3;
      c.strokeStyle = `hsl(${b.pair * 67 + 200} 80% 60%)`;
      c.setLineDash([4, 8]);
      c.stroke();
      c.setLineDash([]);
    }
    for (const b of g.game.blocks) { // from who walks a route to where it begins
      const [first] = (b.act === 'path' && routes[b.route]) || [];
      if (!first) continue;
      c.beginPath();
      c.moveTo(...heart(b));
      c.lineTo(...heart(first));
      c.lineWidth = 3;
      c.strokeStyle = '#ffffffaa';
      c.setLineDash([3, 7]);
      c.stroke();
      c.setLineDash([]);
    }
    for (const [from, to, input] of g.game.wires) {
      if (from === to) { itself(c, at.get(from)); continue; }
      const isPicked = picked?.has(from) || picked?.has(to);
      wire(c, heart(at.get(from)), heart(at.get(to)), isPicked ? '#ffe14d' : input === 'vast' ? '#7fe3ff' : '#ffffffcc');
    }
    for (const b of g.game.blocks) {
      if (b.type === 'lift') { // where it goes to
        c.setLineDash([6, 5]);
        c.lineWidth = 2.5;
        c.strokeStyle = b.color;
        c.beginPath();
        c.moveTo(...heart(b));
        c.lineTo(...heart({ ...b, x: b.x + b.dx, y: b.y + b.dy }));
        c.roundRect((b.x + b.dx) * U, (b.y + b.dy) * U, b.w * U, b.h * U * 0.55, 4);
        c.stroke();
        c.setLineDash([]);
      }
      if (b.type === 'film' && picked?.has(b.id)) { // where its steps are
        const spots = b.steps.map((one, i) => ('x' in one ? { x: (one.x + 0.5) * U, y: (one.y + 0.5) * U, i: i + 1 } : null)).filter(Boolean);
        c.setLineDash([5, 7]);
        c.lineWidth = 3;
        c.strokeStyle = '#ffe14d';
        c.beginPath();
        for (const { x, y } of spots) c.lineTo(x, y);
        c.stroke();
        c.setLineDash([]);
        for (const { x, y, i } of spots) { ball(c, x, y, 11, '#ffe14d'); letters(c, String(i), x, y + 1, 14); }
      }
      if (b.type === 'turret' && picked?.has(b.id)) { c.beginPath(); c.arc(...heart(b), b.range * U, 0, TAU); c.fillStyle = '#ffffff30'; c.fill(); }
    }
    for (const b of g.game.blocks) { // on top of the wires
      const sign = b.type === 'press' ? say(Blokken.BLOCKS.press.set.key.options[b.key]) : b.type === 'fight' ? { won: '🥊', lost: '😵', fled: '🏃' }[b.how] : SIGNS[b.type];
      if (!sign) continue;
      const [x, y] = heart(b);
      const tint = TINTS[Blokken.BLOCKS[b.type].group];
      if (b.w > 1 || b.h > 1) { c.globalAlpha = 0.35; box(c, b.x * U, b.y * U, b.w * U, b.h * U, tint); c.globalAlpha = 1; }
      box(c, x - 18, y - 18, 36, 36, tint, { round: 8 });
      const text = say(sign);
      letters(c, text, x, y + 1, Array.isArray(sign) ? (text.length > 3 ? 14 : 17) : 21);
    }
  }
  // What the player shoots
  function ownShot(c, { x, y, vx, vy, ammo, color }, time) {
    if (ammo === 'snow') return ball(c, x * U, y * U, 7, '#f4fbff', 2);
    if (ammo === 'ball') return ball(c, x * U, y * U, 6, color, 2);
    if (ammo === 'fire') {
      const size = Math.hypot(vx, vy);
      for (const [back, r, tint] of [[14, 4, '#ff5a1f'], [8, 6, '#ff9b3d'], [0, 8, '#ffde59']]) ball(c, (x * U) - (vx / size) * back, (y * U) - (vy / size) * back + Math.sin(time * 30 + back) * 1.5, r, tint, 0);
      return;
    }
    const by = 0.45 / Math.hypot(vx, vy);
    c.lineCap = 'round';
    for (const [width, tint] of [[9, `${color}66`], [5, color], [2, '#fff']]) {
      c.beginPath();
      c.moveTo((x - vx * by) * U, (y - vy * by) * U);
      c.lineTo((x + vx * by) * U, (y + vy * by) * U);
      c.lineWidth = width;
      c.strokeStyle = tint;
      c.stroke();
    }
    c.lineCap = 'butt';
  }
  // A wire to itself: it is gone after use
  const itself = (c, b) => { ball(c, (b.x + b.w) * U - 3, b.y * U + 3, 9, '#ffb3ba', 2); letters(c, '✕', (b.x + b.w) * U - 3, b.y * U + 4, 12); };
  // A wire hangs a little, and its arrow says which way the power goes. bend() is its middle, to click on
  const bend = ([x, y], [toX, toY]) => [(x + toX) / 2, (y + toY) / 2 + Math.min(60, Math.hypot(toX - x, toY - y) / 4) + 8];
  function wire(c, from, to, color) {
    const [x, y] = bend(from, to);
    const path = () => { c.beginPath(); c.moveTo(...from); c.quadraticCurveTo(x, y, ...to); c.stroke(); };
    c.lineCap = 'round';
    c.lineWidth = 7;
    c.strokeStyle = INK;
    path();
    c.lineWidth = 3.5;
    c.strokeStyle = color;
    path();
    c.lineCap = 'butt';
    const angle = Math.atan2(to[1] - y, to[0] - x);
    c.save();
    c.translate(to[0] - Math.cos(angle) * 27, to[1] - Math.sin(angle) * 27); // next to the middle, so you still see what it is
    c.rotate(angle);
    c.beginPath();
    c.moveTo(11, 0);
    c.lineTo(-5, -9);
    c.lineTo(-5, 9);
    c.closePath();
    c.fillStyle = color;
    c.fill();
    c.lineWidth = 2.5;
    c.strokeStyle = INK;
    c.stroke();
    c.restore();
  }
  function icon(canvas, type, control, parts = null, avatar = null) {
    const size = { base: 2, sign: 1 }[type] || 1;
    const one = Blokken.clean({ control, w: 7, h: 7, sky: 'cave', blocks: [{ id: 1, type, x: 3, y: 3, w: size, h: size }] });
    const isTall = type === 'buddy' || (type === 'start' && control !== 'car');
    const wide = isTall ? 2.1 : size + 0.25;
    const camera_ = { scale: canvas.width / wide / U, x: 3 + size / 2 - wide / 2, y: 3 + size / 2 - wide / 2 - (isTall ? 0.55 : 0) };
    draw(canvas.getContext('2d'), Motor.preview(one), { width: canvas.width, height: canvas.height, time: 1, parts, avatar, camera: camera_, isPlan: true, hasPlayer: type === 'start' });
  }

  // ---------- everything together ----------
  const eye = new WeakMap(); // where the camera of a game is
  let faces = null; // the parts of the player, for a ball with his head
  function camera(g, width, height) {
    const view = follow(g, width, height);
    const { look } = g; // a short film looks somewhere else
    if (!look && !g.shake) return view;
    const [part, zoom] = look ? [look.part, look.zoom] : [0, 1];
    const scale = view.scale * (1 + (zoom - 1) * part);
    const [wide, high] = [width / scale / U, height / scale / U];
    const at = (from, size, goal) => { const middle_ = from + size / view.scale / U / 2; return middle_ + ((goal ?? middle_) - middle_) * part; };
    const fit = (to, size, all) => (size >= all ? (all - size) / 2 : Math.max(0, Math.min(all - size, to - size / 2)));
    const shake = (speed) => (g.shake && !isCalm ? Math.sin(performance.now() / speed) * 0.13 : 0);
    return { scale, x: fit(at(view.x, width, look?.x), wide, g.game.w) + shake(11), y: fit(at(view.y, height, look?.y), high, g.game.h) + shake(13) };
  }
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function follow(g, width, height) {
    const { w, h, control } = g.game;
    if (g.game.camera === 'whole') {
      const scale = Math.min(width / (w * U), height / (h * U));
      return { scale, x: (width / scale / U - w) / -2, y: (height / scale / U - h) / -2 };
    }
    // About 14 cells high, and never less than 11 wide
    const seen = Math.min(isSide(g) ? Math.min(14, h) : control === 'car' ? 17 : 13, (height / width) * 40);
    const scale = Math.min(height / (seen * U), width / (11 * U));
    const [wide, high] = [width / scale / U, height / scale / U];
    const flying = Motor.isStill(g) && g.things.find((b) => b.type === 'ball' && !b.gone && (b.isDragged || (b.state === 'out' && b.isUsed)));
    const first = Motor.isStill(g) && g.things.find((b) => b.type === 'ball' && !b.gone);
    const p = flying || first || g.player; // without walking, you follow the ball
    const ahead = control === 'car' ? [Math.cos(p.angle) * p.speed * 0.25, Math.sin(p.angle) * p.speed * 0.25] : control === 'jump' ? [p.dir * 1.2, 0] : [0, 0];
    const goal = { x: p.x + p.w / 2 + ahead[0], y: p.y + p.h - (p.base ? p.base[1] * p.size : p.h) / 2 + ahead[1] }; // the camera stays where it is when he ducks
    const old = eye.get(g);
    const now = old && Math.hypot(old.x - goal.x, old.y - goal.y) < 14 ? { x: old.x + (goal.x - old.x) * 0.1, y: old.y + (goal.y - old.y) * 0.12 } : goal;
    eye.set(g, now);
    const fit = (at, size, all) => (size >= all ? (all - size) / 2 : Math.max(0, Math.min(all - size, at - size / 2)));
    return { scale, x: fit(now.x, wide, w), y: fit(now.y, high, h) };
  }

  let night = null; // the dark is a layer with holes in it
  function darkness(c, g, view, width, height, ratio) {
    night ||= document.createElement('canvas');
    if (night.width !== width || night.height !== height) { night.width = width; night.height = height; }
    const d = night.getContext('2d');
    d.globalCompositeOperation = 'source-over';
    d.clearRect(0, 0, width, height);
    d.fillStyle = '#0b0716f7';
    d.fillRect(0, 0, width, height);
    d.globalCompositeOperation = 'destination-out';
    const hole = (x, y, size) => {
      const [cx, cy, r] = [(x - view.x) * U * view.scale, (y - view.y) * U * view.scale, size * U * view.scale];
      const glow = d.createRadialGradient(cx, cy, r * 0.45, cx, cy, r);
      glow.addColorStop(0, '#000');
      glow.addColorStop(1, '#0000');
      d.fillStyle = glow;
      d.fillRect(cx - r, cy - r, r * 2, r * 2);
    };
    const p = g.player;
    hole(p.x + p.w / 2, p.y + p.h / 2, g.game.dark);
    for (const b of g.things) if (!b.gone && b.seen !== false && ['portal', 'key', 'finish', 'button', 'note'].includes(b.type)) hole(b.x + b.w / 2, b.y + b.h / 2, b.type === 'button' ? 1.1 : 0.8);
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.drawImage(night, 0, 0);
  }

  // What a short film puts on top of the game
  function filmLayer(c, g, width, height, ratio, time) {
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    const pic = g.scene && g.game.pics.find(({ id, wide }) => id === g.scene && wide);
    if (pic) {
      const wide = Math.min(width, (height * 16) / 9);
      c.fillStyle = '#000';
      c.fillRect(0, 0, width, height);
      image(c, Plaatjes.canvas(pic, time), (width - wide) / 2, (height - (wide * 9) / 16) / 2, wide, (wide * 9) / 16);
    }
    if (g.fade > 0) { c.fillStyle = `rgb(0 0 0 / ${g.fade})`; c.fillRect(0, 0, width, height); }
    if (!g.film) return;
    c.fillStyle = '#000';
    for (const y of [0, height * 0.93]) c.fillRect(0, y, width, height * 0.07 + 1);
  }
  function filmSigns(c, g, time) { // a feeling, or who talks
    const step = g.things[g.fixed.at.get(g.film.id)].steps[g.film.at];
    const { emote } = g.film;
    const one = Motor.actorOf(g, emote ? emote.who : step?.does === 'say' ? step.who : 0);
    if (!one) return;
    const tall = one === g.player || one.type === 'buddy';
    const [x, top] = [(one.x + one.w / 2) * U, Math.min(one.y * U, (one.y + one.h) * U - (tall ? (isSide(g) ? 64 : 54) : 0)) - (one.up || 0) * U];
    if (!emote) return letters(c, '▼', x, top - 12 + Math.sin(time * 7) * 4, 20, '#ffe14d');
    box(c, x - 19, top - 46, 38, 36, '#fffdf5', { round: 12 });
    c.font = '22px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = INK;
    c.fillText(say(Blokken.STEPS.emote.set.icon.options[emote.icon]), x, top - 27);
  }

  function draw(c, g, { width, height, ratio = 1, time = 0, parts = null, avatar = null, wires = false, sparks = [], chosen = null, tower: wanted = null, camera: fixed = null, isPlan = false, hasPlayer = true, picked = null, friends = [], mine = null, drawing = null }) {
    const view = fixed || camera(g, width, height);
    const seen = { x: view.x, y: view.y, w: width / view.scale / U, h: height / view.scale / U };
    const { w, h, sky, control } = g.game;
    const isFromSide = isSide(g);
    faces = parts;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    const back = c.createLinearGradient(0, 0, 0, height);
    back.addColorStop(0, SKIES[sky][0]);
    back.addColorStop(1, SKIES[sky][1]);
    c.fillStyle = isFromSide && !isPlan ? back : '#1c1230';
    c.fillRect(0, 0, width, height);
    c.setTransform(ratio * view.scale, 0, 0, ratio * view.scale, -view.x * U * view.scale * ratio, -view.y * U * view.scale * ratio);
    c.save();
    if (isPlan) { // the plan shows where the world stops
      c.beginPath();
      c.rect(0, 0, w * U, h * U);
      c.clip();
    }
    if (!isFromSide || isPlan) {
      c.fillStyle = SKIES[sky][0];
      c.fillRect(0, 0, w * U, h * U);
    }
    scenery(c, g, seen);
    ownScene(c, g, isPlan ? { x: 0, y: 0, w, h } : seen, time, isPlan);
    const show = (b, paint) => { // what is not visible: pale in the editor and with the wires on
      if (b.seen !== false && !(isPlan && b.isWaiting)) return paint();
      if (!isPlan && !wires) return null;
      const old = c.globalAlpha;
      c.globalAlpha = 0.35;
      const later = paint();
      c.globalAlpha = old;
      return later;
    };
    const isSeen = (b) => b.x < seen.x + seen.w + 1 && b.x + b.w > seen.x - 1 && b.y < seen.y + seen.h + 1 && b.y + b.h > seen.y - 2;
    const at = (b) => ({ x: b.x * U, y: b.y * U, w: b.w * U, h: b.h * U });
    for (const b of g.game.blocks) if (GROUND[b.type] && b.type !== 'water' && isSeen(b)) show(b, () => { const pic = picOf(g, b); if (pic) ownGround(c, b, pic, at(b), time, seen); else GROUND[b.type](c, b, at(b), g, time, seen); });
    if (control === 'car') arrows(c, g.fixed.routes[1]);
    if (isFromSide && seen.y + seen.h > h) { // a tall screen: no sky below the floor
      c.fillStyle = INK;
      c.fillRect(0, h * U, w * U, (seen.y + seen.h - h) * U);
    }
    const last = [];
    const FLAT = ['draw', 'button', 'note', 'wind', 'finish', 'check', 'spot', 'portal', 'decor']; // you walk over these
    const order = isFromSide ? g.things : [...g.things.filter(({ type }) => FLAT.includes(type)), ...g.things.filter(({ type }) => !FLAT.includes(type))];
    const paintThing = (b) => { const pic = b.type !== 'ball' && b.type !== 'start' && b.type !== 'buddy' && !(b.type === 'spot' && b.level) && picOf(g, b); const now = () => (pic ? own(c, b, pic, at(b), g, time) : DRAW[b.type](c, b, at(b), g, time, chosen));
      if (b.type !== 'decor' || (!b.up && !b.isTurned)) return now();
      c.save(); // it plays in a film
      c.translate((b.x + b.w / 2) * U, -(b.up || 0) * U);
      if (b.isTurned) c.scale(-1, 1);
      c.translate(-(b.x + b.w / 2) * U, 0);
      now();
      return void c.restore();
    };
    const inFront = (b) => b.type === 'decor' && b.front;
    for (const b of order) {
      if (inFront(b) || b.type === 'buddy') continue;
      if (drawing !== null && b.of === drawing) continue; // he draws it again now: js/spel-teken.js
      if (b.gone || !DRAW[b.type] || (!isSeen(b) && b.type !== 'sign')) continue;
      const later = show(b, () => paintThing(b));
      if (typeof later === 'function') last.push(later);
      if (b.type === 'button' && b.price > 0 && !(b.on && b.mode === 'once') && b.seen !== false) price(c, b, g);
      const isForUse = b.use || (b.type === 'draw' && b.seen !== false && drawing === null && Motor.canDraw(g, b));
      if (isForUse && !isPlan && Motor.canUse(g, b)) last.push(() => bubble(c, matchMedia('(pointer: coarse)').matches ? say(['Gebruik', 'Use']) : 'E', (b.x + b.w / 2) * U, b.y * U - 8 - (b.type === 'button' ? 14 : 0)));
    }
    const alive = g.enemies.filter(isSeen);
    const enemy_ = (one) => { if (!one.up) return enemy(c, one, g, time); c.save(); c.translate(0, -one.up * U); enemy(c, one, g, time); return c.restore(); };
    const buddies = g.things.filter((b) => b.type === 'buddy' && !b.gone && isSeen(b));
    const isBehind = (b) => isFromSide || b.y + b.h / 2 <= g.player.y + g.player.h / 2;
    const paintBuddies = (list) => { for (const b of list) show(b, () => paintThing(b)); };
    paintBuddies(buddies.filter(isBehind));
    const over = (p) => [(p.x + p.w / 2) * U, Math.min(p.y * U, (p.y + p.h) * U - (isFromSide ? 62 : 52)) - 6];
    for (const { p, name, says, ...looks } of friends) {
      if (!isSeen(p)) continue;
      player(c, g, time, { ...looks, p });
      const [x, y] = over(p);
      last.push(() => { if (says) bubble(c, say(says), x, y - 16); c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = INK; c.font = '600 15px "Pixelify Sans", monospace'; c.textAlign = 'center'; c.strokeText(name, x, y); letters(c, name, x, y, 15, '#bfe6ff'); });
    }
    if (mine) last.push(() => bubble(c, say(mine), ...over(g.player)));
    if (isFromSide || control === 'car') { for (const one of alive) enemy_(one); if (hasPlayer) player(c, g, time, { parts, avatar }); }
    else { // who stands lower is in front
      const foot = g.player.y + g.player.h;
      for (const one of alive) if (one.y + one.h <= foot) enemy_(one);
      if (hasPlayer) player(c, g, time, { parts, avatar });
      for (const one of alive) if (one.y + one.h > foot) enemy_(one);
    }
    paintBuddies(buddies.filter((b) => !isBehind(b)));
    for (const b of order) if (inFront(b) && !b.gone && isSeen(b)) show(b, () => paintThing(b));
    GROUND.water(c, g.game.blocks.filter((b) => b.type === 'water' && b.seen !== false && isSeen(b)), g, time);
    if (isPlan || wires) show({ seen: false }, () => GROUND.water(c, g.game.blocks.filter((b) => b.type === 'water' && b.seen === false && isSeen(b)), g, time));
    c.restore();
    if (isPlan) {
      plan(c, g, picked);
      return { scale: view.scale * U, x: view.x, y: view.y };
    }
    for (const shot of g.shots) if (shot.isMine) ownShot(c, shot, time); else ball(c, shot.x * U, shot.y * U, shot.tower === 'bomb' ? 6 : 4, { ice: '#8fe0ff', bomb: INK }[shot.tower] || '#ffde59', 2);
    if (chosen !== null) {
      const b = g.things[g.fixed.at.get(chosen)];
      const range = Motor.rangeOf(b, b.tower || wanted || 'arrow', Math.max(1, b.level));
      c.beginPath();
      c.arc((b.x + b.w / 2) * U, (b.y + b.h / 2) * U, range * U, 0, TAU);
      c.fillStyle = '#ffffff30';
      c.fill();
      c.lineWidth = 3;
      c.strokeStyle = '#fff';
      c.stroke();
    }
    for (const one of sparks) {
      c.globalAlpha = Math.max(0, Math.min(1, one.life * 2));
      if (one.text) letters(c, one.text, one.x * U, one.y * U, one.size || 18, one.color);
      else if (one.ring) { c.beginPath(); c.arc(one.x * U, one.y * U, one.ring * U * (1 - one.life), 0, TAU); c.lineWidth = 5; c.strokeStyle = one.color; c.stroke(); }
      else ball(c, one.x * U, one.y * U, one.size, one.color, 0);
      c.globalAlpha = 1;
    }
    if (g.game.dark && !g.isLit && !wires) {
      darkness(c, g, view, Math.round(width), Math.round(height), ratio);
      c.setTransform(ratio * view.scale, 0, 0, ratio * view.scale, -view.x * U * view.scale * ratio, -view.y * U * view.scale * ratio);
    }
    if (hasPlayer && g.player.stuck > 0 && !Motor.isStill(g)) last.push(() => letters(c, '💫', (g.player.x + g.player.w / 2) * U, g.player.y * U - 12 + Math.sin(time * 8) * 3, 24));
    for (const later of last) later();
    if (g.film) filmSigns(c, g, time);
    if (g.film || g.fade || g.scene) filmLayer(c, g, width, height, ratio, time);
    if (wires) c.setTransform(ratio * view.scale, 0, 0, ratio * view.scale, -view.x * U * view.scale * ratio, -view.y * U * view.scale * ratio);
    if (wires) drawWires(c, g, time);
    return { scale: view.scale * U, x: view.x, y: view.y };
  }

  function arrows(c, route = []) { // which way the race goes
    c.strokeStyle = '#ffffff55';
    c.lineWidth = 5;
    route.forEach((from, i) => {
      const to = route[(i + 1) % route.length];
      const long = Math.hypot(to.x - from.x, to.y - from.y);
      for (let at = 2.5; at < long - 1.5; at += 3) {
        c.save();
        c.translate((from.x + ((to.x - from.x) * at) / long) * U, (from.y + ((to.y - from.y) * at) / long) * U);
        c.rotate(Math.atan2(to.y - from.y, to.x - from.x));
        c.beginPath();
        c.moveTo(-7, -12);
        c.lineTo(5, 0);
        c.lineTo(-7, 12);
        c.stroke();
        c.restore();
      }
    });
  }

  // The background that somebody drew. What is empty in it shows the normal one
  function ownScene(c, g, seen, time, isPlan) {
    const { scene, sceneFit, w, h, pics } = g.game;
    const pic = scene && pics.find(({ id, wide }) => id === scene && wide);
    if (!pic) return;
    const picture = Plaatjes.canvas(pic, time);
    c.save();
    if (!isSide(g)) { c.beginPath(); c.rect(0, 0, w * U, h * U); c.clip(); } // outside the world there is nothing
    if (sceneFit === 'whole') image(c, picture, 0, 0, w * U, h * U);
    else if (sceneFit === 'still' && !isPlan) { // in the editor you see the whole world at once, and then this would be far too big
      const wide = Math.max(seen.w, (seen.h * 16) / 9);
      const high = (wide * 9) / 16;
      image(c, picture, (seen.x + (seen.w - wide) / 2) * U, (seen.y + (seen.h - high) / 2) * U, wide * U, high * U);
    } else {
      const isFar = sceneFit === 'far' && !isPlan;
      const high = isFar ? seen.h : h;
      const wide = (high * 16) / 9;
      const slow = isFar ? seen.x * 0.7 : 0;
      for (let i = Math.floor((seen.x - slow) / wide); slow + i * wide < seen.x + seen.w; i += 1) image(c, picture, (slow + i * wide) * U, (isFar ? seen.y : 0) * U, wide * U + 1, high * U);
    }
    c.restore();
  }
  function scenery(c, g, seen) { // something far away, so you see that you move
    const { sky, w, h } = g.game;
    if (!isSide(g)) {
      if (sky !== 'floor' && sky !== 'cave' && sky !== 'kitchen') return;
      c.fillStyle = '#00000012';
      for (let y = Math.max(0, Math.floor(seen.y)); y < Math.min(h, seen.y + seen.h); y += 1) for (let x = Math.max(0, Math.floor(seen.x)); x < Math.min(w, seen.x + seen.w); x += 1) if ((x + y) % 2) c.fillRect(x * U, y * U, U, U);
      return;
    }
    if (sky === 'sunset' || sky === 'desert') ball(c, (seen.x + seen.w * 0.72) * U, (seen.y + seen.h * 0.3) * U, 46, sky === 'desert' ? '#fff6d6' : '#fff0c2', 0);
    if (sky === 'space') { ball(c, (seen.x + seen.w * 0.75) * U, (seen.y + seen.h * 0.28) * U, 44, '#c46fb0', 0); c.beginPath(); c.ellipse((seen.x + seen.w * 0.75) * U, (seen.y + seen.h * 0.28) * U, 74, 15, -0.3, 0, TAU); c.lineWidth = 6; c.strokeStyle = '#f0c987aa'; c.stroke(); }
    const slow = seen.x * 0.6;
    for (let i = Math.floor((seen.x - slow) / 7) - 1; i < (seen.x - slow + seen.w) / 7 + 1; i += 1) {
      const x = (slow + i * 7) * U;
      const y = (2 + dots(i + 50, 3) * 4) * U;
      if (sky === 'kitchen') { // tiles and pans on the wall
        c.fillStyle = '#ffffff55';
        c.fillRect(x, 0, 4, h * U);
        ball(c, x + 130, y + 40, 26, '#e0a96d', 0);
        c.fillStyle = '#e0a96d';
        c.fillRect(x + 127, y - 30, 7, 50);
      } else if (sky === 'desert') { c.beginPath(); c.ellipse(x + 120, h * U, 260, 90 + dots(i + 9, 4) * 90, 0, 0, TAU); c.fillStyle = '#e6b96655'; c.fill(); }
      else if (sky === 'sea') for (let n = 0; n < 4; n += 1) ball(c, x + dots(i + n, 1) * 260, dots(n + 9, i + 70) * h * U, 3 + dots(n, i + 30) * 7, '#ffffff33', 0);
      else if (sky === 'night' || sky === 'cave' || sky === 'space') for (let n = 0; n < 4; n += 1) ball(c, x + dots(i + n, 1) * 260, dots(n + 9, i + 70) * h * U * 0.7, 2, '#ffffff88', 0);
      else for (const [dx, dy, r] of [[0, 0, 26], [28, -10, 32], [60, 0, 24]]) ball(c, x + dx, y + dy, r, '#ffffffb0', 0);
    }
  }

  return { draw, foe, figure, load, buddyOf, sketch, icon, wire, bend, say, U };
})();
