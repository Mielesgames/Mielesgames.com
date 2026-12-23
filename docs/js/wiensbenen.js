// Wiens Benen Heb Ik Aan? You are a seagull, disguised as somebody on the beach. Everybody sees as whom, except you.
// The rules and the secrets are on the server: server/src/spellen/wiensbenen.js. This file only shows what it is told, and
// it is never told your own disguise.
(function () {
  const WIDTH = 1000; // the beach of the server
  const HEIGHT = 500;
  const INK = '#23324a';
  const GULL = 0.8; // a bit smaller than the people, or eight of them hide the beach
  const { say, both } = Kamer;
  const $ = (id) => document.getElementById(id);
  const canvas = $('beach');
  const ctx = canvas.getContext('2d');
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isPoster = new URLSearchParams(location.search).has('poster');
  const SHOUTS = [['Ha ha!', 'Ha ha!'], ['Echt waar!', 'Honestly!'], ['Leugenaar!', 'Liar!']];
  const COLORS = ['#e8503a', '#2f9e9b', '#f0a92e', '#7a5bbd', '#e0679a', '#4c8fd6', '#6aa84f', '#c9713d'];

  let game = null; // null in the lobby
  let view = {}; // where the beach is on this screen
  const looks = new Map(); // id: { avatar, plain, gull }, the parts to paint. gull has a beak

  const safe = (text) => String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const nameOf = (id) => game?.names.get(id) || kamer.player(id)?.name || '?';
  const meId = () => kamer.me?.id;

  // ---------- drawings ----------
  function shape(c, fill, path, line = 3) {
    c.beginPath();
    path(c);
    c.fillStyle = fill;
    c.fill();
    if (line) {
      c.lineWidth = line;
      c.strokeStyle = INK;
      c.lineJoin = c.lineCap = 'round';
      c.stroke();
    }
  }

  // A beak on an elastic band, and a tail. They are extra parts of the avatar, so they turn along with the head and the body
  function costume() {
    const make = (draw) => {
      const picture = document.createElement('canvas');
      picture.width = picture.height = 200;
      const c = picture.getContext('2d');
      draw(c);
      return picture;
    };
    const beak = make((c) => {
      c.lineWidth = 5;
      c.strokeStyle = '#ffffff';
      c.beginPath(); c.moveTo(16, 92); c.lineTo(112, 104); c.stroke();
      shape(c, '#ffb52e', (p) => { p.moveTo(104, 78); p.quadraticCurveTo(160, 70, 192, 112); p.quadraticCurveTo(194, 128, 180, 124); p.quadraticCurveTo(150, 116, 106, 124); p.closePath(); }, 6);
      shape(c, '#f08c1e', (p) => { p.moveTo(108, 124); p.quadraticCurveTo(146, 118, 170, 127); p.quadraticCurveTo(140, 146, 110, 138); p.closePath(); }, 6);
      shape(c, '#d8432f', (p) => p.arc(174, 113, 6, 0, 7), 0);
    });
    const tail = make((c) => {
      for (const [y, long] of [[84, 20], [106, 8], [128, 26]]) shape(c, '#ffffff', (p) => { p.moveTo(110, 90); p.quadraticCurveTo(60, y - 20, long, y); p.quadraticCurveTo(60, y + 18, 110, 122); p.closePath(); }, 6);
    });
    return { beak, tail };
  }
  const { beak, tail } = costume();

  function dress(id, avatar) {
    if (looks.has(id)) return;
    const look = { avatar: Avatar.clean(avatar), plain: null, gull: null };
    looks.set(id, look);
    Avatar.layers(look.avatar).then((parts) => {
      look.plain = parts;
      const torso = parts.find((one) => one.part === 'torso');
      const head = parts.find((one) => one.part === 'head');
      look.gull = [{ part: 'torso', picture: tail, x: 2, y: 104, size: 74, pivot: torso.pivot }, ...parts, { part: 'head', picture: beak, x: 34, y: 22, size: 86, pivot: head.pivot }];
    }).catch(() => {});
  }

  // The feet are at x, y. size: how many pixels one avatar unit is
  function figure(parts, x, y, size, pose, side = 1) {
    if (!parts) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size * side, size);
    ctx.translate(-65, -252);
    Avatar.paint(ctx, parts, isCalm && !game?.over ? { ...pose, y: 0 } : pose);
    ctx.restore();
  }

  function shadow(x, y, wide) {
    ctx.fillStyle = 'rgb(120 72 30 / 28%)';
    ctx.beginPath();
    ctx.ellipse(x, y, wide, wide * 0.3, 0, 0, 7);
    ctx.fill();
  }

  // You, as you see yourself: a professional
  function seagull(x, y, size, { side = 1, step = 0, isBusy = false, fall = 0, wing = 0 } = {}) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size * side, size);
    ctx.rotate(-fall * 1.5);
    const swing = Math.sin(step * Math.PI * 2);
    for (const way of [1, -1]) {
      ctx.strokeStyle = '#f08c1e';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(way * 9, -42); ctx.lineTo(way * 9 + swing * way * 15, -3); ctx.lineTo(way * 9 + swing * way * 15 + 15, -2); ctx.stroke();
    }
    ctx.translate(0, -Math.abs(swing) * 5);
    if (isBusy) ctx.rotate(0.35 + Math.sin(performance.now() / 60) * 0.06);
    shape(ctx, INK, (p) => { p.moveTo(-40, -78); p.lineTo(-92, -88); p.lineTo(-84, -70); p.lineTo(-94, -58); p.lineTo(-36, -50); p.closePath(); }, 5);
    shape(ctx, '#ffffff', (p) => { p.moveTo(-58, -72); p.quadraticCurveTo(-20, -112, 26, -100); p.lineTo(20, -140); p.quadraticCurveTo(26, -178, 58, -172); p.quadraticCurveTo(86, -164, 74, -124); p.quadraticCurveTo(76, -34, 4, -34); p.quadraticCurveTo(-40, -36, -58, -72); p.closePath(); }, 5);
    ctx.save();
    ctx.translate(20, -88);
    ctx.rotate(-wing);
    shape(ctx, '#a9b8c9', (p) => { p.moveTo(8, -6); p.quadraticCurveTo(-30, -26, -84, 6); p.quadraticCurveTo(-34, 40, 6, 22); p.closePath(); }, 5);
    ctx.restore();
    shape(ctx, '#ffb52e', (p) => { p.moveTo(74, -152); p.quadraticCurveTo(104, -156, 118, -134); p.quadraticCurveTo(98, -134, 74, -132); p.closePath(); }, 5);
    shape(ctx, INK, (p) => { p.moveTo(34, -160); p.lineTo(84, -158); p.lineTo(80, -140); p.lineTo(62, -140); p.lineTo(58, -152); p.lineTo(54, -141); p.lineTo(38, -143); p.closePath(); }, 3); // sunglasses
    ctx.restore();
  }

  const THINGS = [
    () => { shape(ctx, '#e8503a', (p) => { p.moveTo(-14, -14); p.lineTo(14, -14); p.lineTo(9, 14); p.lineTo(-9, 14); p.closePath(); }); for (const x of [-9, -2, 5]) shape(ctx, '#ffd84d', (p) => p.rect(x, -25 - (x % 2) * 4, 6, 16), 2); }, // chips
    () => { shape(ctx, '#e4ecf2', (p) => p.ellipse(0, -13, 8, 11, 0, 0, 7)); shape(ctx, '#e4ecf2', (p) => p.rect(-2.5, -2, 5, 20), 2.5); }, // the famous spoon
    () => { for (const x of [-10, 10]) shape(ctx, '#7a5bbd', (p) => p.arc(x, 0, 8, 0, 7)); ctx.beginPath(); ctx.moveTo(-3, -2); ctx.lineTo(3, -2); ctx.stroke(); }, // glasses
    () => { shape(ctx, '#ffd84d', (p) => p.arc(0, 0, 12, 0, 7)); shape(ctx, '#fff3b0', (p) => p.arc(-3, -3, 4, 0, 7), 0); }, // something round that shines
  ];
  function thing(kind, x, y, size, time) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    THINGS[kind]?.();
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 3;
    const star = 4 + Math.abs(Math.sin(time * 3)) * 6;
    ctx.beginPath(); ctx.moveTo(16 - star, -16); ctx.lineTo(16 + star, -16); ctx.moveTo(16, -16 - star); ctx.lineTo(16, -16 + star); ctx.stroke();
    ctx.restore();
  }

  function words(text, x, y, size, { fill = 'white', edge = INK, font = 'Pixelify Sans', max } = {}) {
    ctx.font = `600 ${size}px "${font}", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    const half = Math.min(max || view.w, ctx.measureText(text).width) / 2 + 6;
    x = Math.max(half, Math.min(view.w - half, x));
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = Math.max(4, size / 4.5);
      ctx.strokeText(text, x, y, max);
    }
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y, max);
  }

  function sign(text, x, y, { fill = '#fff8e2', color = INK, size = 14 } = {}) {
    ctx.font = `600 ${size}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const wide = ctx.measureText(text).width + 10;
    x = Math.max(wide / 2 + 2, Math.min(view.w - wide / 2 - 2, x));
    ctx.fillStyle = fill;
    ctx.fillRect(x - wide / 2, y - size * 0.7, wide, size * 1.4);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y + 1);
  }

  function bubble(text, x, y) {
    ctx.font = '600 17px "Pixelify Sans", system-ui';
    const wide = ctx.measureText(text).width + 20;
    x = Math.max(wide / 2 + 4, Math.min(view.w - wide / 2 - 4, x));
    shape(ctx, 'white', (p) => { p.roundRect(x - wide / 2, y - 30, wide, 28, 8); }, 3);
    shape(ctx, 'white', (p) => { p.moveTo(x - 6, y - 4); p.lineTo(x, y + 7); p.lineTo(x + 6, y - 4); }, 0);
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y - 15);
  }

  // ---------- the screen ----------
  const scenery = document.createElement('canvas');
  function measure() {
    const w = innerWidth;
    const h = innerHeight;
    const dots = Math.min(2, devicePixelRatio || 1);
    canvas.width = w * dots;
    canvas.height = h * dots;
    const isTall = h > w; // on a phone the beach stands on its side
    const top = ($('top').hidden ? 60 : $('top').getBoundingClientRect().bottom) + 26;
    const bottom = $('planks').hidden ? h - 70 : $('planks').getBoundingClientRect().top;
    const columns = isTall ? 2 : Math.max(2, Math.ceil((game?.guests.length || 8) / 2));
    const rows = isTall ? Math.max(2, Math.ceil((game?.guests.length || 8) / 2)) : 2;
    const size = Math.min((w / columns) * 0.72 / 260, ((bottom - top) / rows) * 0.8 / 260, 0.95);
    view = { w, h, dots, isTall, top, bottom, size: Math.max(0.3, size) };
    paintScenery();
  }

  // From the server to the screen. The feet of somebody at the top edge still have a head above them
  function place(x, y) {
    const side = 26 + view.size * 30;
    const above = view.top + view.size * 105;
    const below = view.bottom - 20;
    const [a, b] = view.isTall ? [y / HEIGHT, x / WIDTH] : [x / WIDTH, y / HEIGHT];
    return [side + a * (view.w - side * 2), above + b * (below - above)];
  }
  function unplace(px, py) {
    const side = 26 + view.size * 30;
    const above = view.top + view.size * 105;
    const below = view.bottom - 20;
    const a = (px - side) / (view.w - side * 2);
    const b = (py - above) / (below - above);
    return view.isTall ? [b * WIDTH, a * HEIGHT] : [a * WIDTH, b * HEIGHT];
  }

  function paintScenery() { // what never moves, painted once
    const { w, h, top, dots } = view;
    scenery.width = w * dots;
    scenery.height = h * dots;
    const c = scenery.getContext('2d');
    c.scale(dots, dots);
    const sand = c.createLinearGradient(0, top, 0, h);
    sand.addColorStop(0, '#e9bd72');
    sand.addColorStop(0.18, '#f6d896');
    sand.addColorStop(1, '#f2c97c');
    c.fillStyle = sand;
    c.fillRect(0, 0, w, h);
    const sky = c.createLinearGradient(0, 0, 0, top * 0.6);
    sky.addColorStop(0, '#8fdcf0');
    sky.addColorStop(1, '#e7f8ec');
    c.fillStyle = sky;
    c.fillRect(0, 0, w, top * 0.6);
    c.fillStyle = '#2f9e9b';
    c.fillRect(0, top * 0.55, w, top * 0.3);
    let seed = 7;
    const luck = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < (w * h) / 900; i++) {
      c.fillStyle = luck() < 0.5 ? 'rgb(170 110 50 / 22%)' : 'rgb(255 250 220 / 50%)';
      c.fillRect(luck() * w, top + 8 + luck() * (h - top), 2, 2);
    }
    for (let i = 0; i < 14; i++) { // ripples of the wind
      const x = luck() * w;
      const y = top + 30 + luck() * (h - top);
      c.strokeStyle = 'rgb(190 130 65 / 26%)';
      c.lineWidth = 3;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 22, y - 9, x + 44, y); c.quadraticCurveTo(x + 60, y + 7, x + 78, y); c.stroke();
    }
    for (let i = 0; i < 8; i++) { // shells
      const x = luck() * w;
      const y = top + 40 + luck() * (h - top - 40);
      shape(c, ['#f7a8a0', '#ffffff', '#f3b46b'][i % 3], (p) => { p.arc(x, y, 6, Math.PI, 0); p.lineTo(x, y + 6); p.closePath(); }, 2);
    }
  }

  function paintSea(time) {
    const { w, top } = view;
    for (let row = 0; row < 3; row++) {
      ctx.fillStyle = ['#38aeaa', '#5cc6bf', '#fffdf0'][row];
      const y = top * 0.68 + row * top * 0.11 + Math.sin(time * 0.8 + row) * 3;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= w + 20; x += 20) ctx.lineTo(x, y + Math.sin(x / 34 + time * (1 + row * 0.3) + row * 2) * 4);
      const end = row === 2 ? 5 : top * 0.16;
      for (let x = w + 20; x >= 0; x -= 20) ctx.lineTo(x, y + end + Math.sin(x / 34 + time * (1 + row * 0.3) + row * 2) * 4);
      ctx.fill();
    }
  }

  // ---------- somebody who lies in the sun ----------
  function paintTowel(guest, i) {
    const [x, y] = place(guest.x, guest.y);
    const s = view.size;
    const color = COLORS[i % COLORS.length];
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = 'rgb(120 72 30 / 25%)';
    ctx.fillRect(-142, -56, 292, 98);
    shape(ctx, color, (p) => p.roundRect(-146, -64, 292, 98, 6), 5);
    ctx.fillStyle = 'rgb(255 255 255 / 72%)';
    for (const at of [-122, -92, 78, 108]) ctx.fillRect(at, -61, 14, 92);
    ctx.restore();
  }

  function paintGuest(guest, i, time) {
    const [x, y] = place(guest.x, guest.y);
    const s = view.size;
    const look = looks.get(guest.id);
    const awake = (performance.now() - (guest.awakeAt ?? -9999)) / 1000;
    // the parasol behind the head
    ctx.save();
    ctx.translate(x - 118 * s, y - 40 * s);
    ctx.scale(s, s);
    ctx.rotate(-0.16);
    ctx.fillStyle = INK;
    ctx.fillRect(-3, -112, 6, 124);
    for (let k = 0; k < 4; k++) {
      const a = Math.PI + (k * Math.PI) / 4;
      shape(ctx, k % 2 ? '#fffdf0' : COLORS[(i + 3) % COLORS.length], (p) => { p.moveTo(0, -152); p.lineTo(Math.cos(a) * 66, -106); p.quadraticCurveTo(Math.cos(a + Math.PI / 8) * 60, -94, Math.cos(a + Math.PI / 4) * 66, -106); p.closePath(); }, 4);
    }
    ctx.restore();
    // the bag it is all about
    ctx.save();
    ctx.translate(x + 132 * s, y + 24 * s);
    ctx.scale(s, s);
    shape(ctx, '#c9713d', (p) => { p.moveTo(-26, -42); p.lineTo(26, -42); p.lineTo(20, 0); p.lineTo(-20, 0); p.closePath(); }, 5);
    ctx.beginPath(); ctx.arc(0, -42, 14, Math.PI, 0); ctx.stroke();
    ctx.restore();

    if (awake < 1.8) figure(look?.plain, x, y + 20 * s, s, Avatar.move(look?.avatar, awake < 1 ? 'attack' : 'idle', awake < 1 ? awake : awake), guest.side || 1);
    else {
      const breath = Math.sin(time * 1.7 + i) * 0.012;
      // on the back, the head on the side of the parasol. Not everybody lies neatly
      figure(look?.plain, x, y + 108 * s, s, { spin: -88, high: 1, wide: 1 + breath, rightArm: 14 + Math.sin(i) * 10, leftArm: -12, rightLeg: i % 3 === 0 ? -24 : 6, leftLeg: -5, head: 4 + Math.sin(time + i) * 3 });
      if (Math.sin(time * 0.9 + i * 2) > 0.2) words('z', x - (90 - Math.sin(time + i) * 10) * s, y - (78 + (time * 12 + i * 9) % 26) * s, Math.max(14, 26 * s), { edge: null, fill: '#4b6b8f' });
    }
  }

  // What the others said about you, and where you were hit already
  function paintMarks(guest, time) {
    const [x, y] = place(guest.x, guest.y);
    const s = view.size;
    const lift = Math.sin(time * 5) * 3;
    const chosen = game.chosen && game.gulls.get(game.chosen);
    if (chosen) {
      const isTrue = chosen.as === guest.id;
      ctx.strokeStyle = isTrue ? '#1f8a4c' : '#c93a25';
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 7]);
      ctx.lineDashOffset = -time * 20;
      ctx.strokeRect(x - 152 * s, y - 74 * s, 304 * s, 114 * s);
      ctx.setLineDash([]);
      sign(isTrue ? say(['eerlijk +2', 'truth +2']) : say(['liegen +1', 'lie +1']), x, y - 14 * s, { fill: isTrue ? '#1f8a4c' : '#c93a25', color: 'white', size: 15 });
      return;
    }
    if (game.tried.has(guest.id)) {
      ctx.strokeStyle = '#c93a25';
      ctx.lineWidth = 7;
      const r = 22 * s + 6;
      const cy = y - 14 * s;
      ctx.beginPath(); ctx.moveTo(x - r, cy - r); ctx.lineTo(x + r, cy + r); ctx.moveTo(x + r, cy - r); ctx.lineTo(x - r, cy + r); ctx.stroke();
    }
    const tips = game.tips.filter((tip) => tip.wie === meId() && tip.gast === guest.id);
    tips.slice(0, 3).forEach((tip, i) => {
      sign(`${nameOf(tip.van)}: ${say(['jij!', 'you!'])}`, x, y - 80 * s - 9 + lift - i * 21, { fill: '#ffd84d' });
    });
  }

  function paintGull(gull, time) {
    const [x, y] = [gull.sx, gull.sy];
    const s = view.size;
    const isMe = gull.id === meId();
    const now = performance.now();
    const fallen = gull.stunAt ? Math.min(1, (now - gull.stunAt) / 900) : 0;
    const happy = (now - (gull.happyAt ?? -9999)) / 1000;
    shadow(x, y, 44 * s);
    if (isMe) {
      ctx.strokeStyle = 'white';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x, y, 52 * s + 4, 17 * s + 3, 0, 0, 7); ctx.stroke();
      seagull(x, y, s * GULL, { side: gull.side, step: gull.isWalking ? gull.steps : 0, isBusy: gull.busy > 0, fall: fallen, wing: happy < 1 ? Math.abs(Math.sin(happy * 14)) : 0 });
    } else {
      const look = looks.get(gull.as);
      let pose;
      if (gull.stunAt) pose = Avatar.move(look?.avatar, 'death', fallen);
      else if (happy < 1.2) pose = Avatar.move(look?.avatar, 'win', happy);
      else if (gull.busy > 0) pose = { body: 24, rightArm: -66 + Math.sin(now / 50) * 14, leftArm: -56 - Math.sin(now / 50) * 14, head: 12 };
      else pose = Avatar.move(look?.avatar, gull.isWalking ? 'walk' : 'idle', gull.isWalking ? gull.steps * Avatar.walkSpeed(look?.avatar) : time / 2.4 + gull.id);
      if (game.chosen === gull.id) {
        ctx.fillStyle = 'rgb(255 216 77 / 80%)';
        ctx.beginPath(); ctx.ellipse(x, y, 70 * s, 24 * s, 0, 0, 7); ctx.fill();
      }
      figure(look?.gull, x, y, s * GULL, pose, gull.side);
    }
    const head = y - (isMe ? 172 : 236) * s * GULL;
    if (gull.busy > 0) {
      ctx.fillStyle = INK;
      ctx.fillRect(x - 32, head - 6, 64, 12);
      ctx.fillStyle = '#ffd84d';
      ctx.fillRect(x - 29, head - 3, 5.8 * gull.busy, 6);
    }
    if (gull.shout && now - gull.shout.at < 1900) bubble(gull.shout.text, x, Math.max(view.top + 12, head - 6));
  }

  function paintNames() { // on top of everybody, or you do not know who is who
    for (const guest of game.guests) {
      const [x, y] = place(guest.x, guest.y);
      sign(nameOf(guest.id) + (guest.id === meId() ? ` (${say(['jij', 'you'])})` : ''), x, y + 48 * view.size);
    }
    for (const gull of game.gulls.values()) {
      const isMe = gull.id === meId();
      sign(isMe ? say(['jij', 'you']) : nameOf(gull.id), gull.sx, gull.sy + 11, isMe ? { fill: '#ffd84d' } : { fill: INK, color: 'white' });
    }
  }

  function paintTips(time) { // the arms that point: a dotted line from the pointer to the guest
    for (const line of game.lines) {
      const age = (performance.now() - line.at) / 1000;
      const from = game.gulls.get(line.van);
      const guest = game.guests.find((one) => one.id === line.gast);
      if (age > 2.4 || !from || !guest) continue;
      const [x, y] = place(guest.x, guest.y);
      const isMine = line.wie === meId();
      ctx.globalAlpha = Math.min(1, 2.4 - age) * (isMine ? 1 : 0.4);
      ctx.strokeStyle = isMine ? '#ffd84d' : 'white';
      ctx.lineWidth = isMine ? 6 : 3;
      ctx.setLineDash([12, 9]);
      ctx.lineDashOffset = -time * 40;
      ctx.beginPath(); ctx.moveTo(from.sx, from.sy - 120 * view.size); ctx.lineTo(x, y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }
  }

  // ---------- little things that fly around ----------
  const bits = [];
  function burst(x, y, colors, count = 16) {
    if (isCalm) count = 5;
    for (let i = 0; i < count; i++) bits.push({ x, y, vx: (Math.random() - 0.5) * 320, vy: -Math.random() * 300 - 60, color: colors[i % colors.length], spin: Math.random() * 6, life: 1 });
  }
  const rise = (text, x, y, fill, size = 26) => bits.push({ x, y, vx: 0, vy: -46, text, fill, size, life: 1.7 });
  function paintBits(dt) {
    for (let i = bits.length - 1; i >= 0; i--) {
      const bit = bits[i];
      bit.life -= dt;
      if (bit.life <= 0) { bits.splice(i, 1); continue; }
      bit.x += bit.vx * dt;
      bit.y += bit.vy * dt;
      ctx.globalAlpha = Math.min(1, bit.life * 2);
      if (bit.text) words(bit.text, bit.x, bit.y, bit.size, { fill: bit.fill });
      else {
        bit.vy += 620 * dt;
        ctx.save();
        ctx.translate(bit.x, bit.y);
        ctx.rotate(bit.spin + bit.life * 6);
        ctx.fillStyle = bit.color;
        ctx.beginPath(); ctx.ellipse(0, 0, 9, 3.5, 0, 0, 7); ctx.fill(); // a feather
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
  }

  // ---------- sound, only after a click ----------
  let audio;
  let isMuted = false;
  function beep(notes, type = 'triangle', loud = 0.05) {
    if (isMuted || !audio) return;
    notes.forEach(([high, low, at, long]) => {
      const tone = audio.createOscillator();
      const gain = audio.createGain();
      const start = audio.currentTime + at;
      tone.type = type;
      tone.frequency.setValueAtTime(high, start);
      tone.frequency.exponentialRampToValueAtTime(low, start + long);
      gain.gain.setValueAtTime(loud, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + long);
      tone.connect(gain).connect(audio.destination);
      tone.start(start);
      tone.stop(start + long);
    });
  }
  const SOUND = {
    raak: () => beep([[520, 520, 0, 0.09], [660, 660, 0.09, 0.09], [880, 880, 0.18, 0.2]]),
    mis: () => beep([[240, 60, 0, 0.35]], 'square', 0.035),
    tip: () => beep([[900, 1200, 0, 0.08]]),
    pak: () => beep([[1100, 1700, 0, 0.12]]),
    krijs: () => beep([[1300, 700, 0, 0.16], [1250, 650, 0.2, 0.16], [1200, 560, 0.4, 0.25]], 'sawtooth', 0.018),
  };
  addEventListener('pointerdown', () => { audio ||= window.AudioContext && new AudioContext(); audio?.resume(); }, { capture: true });
  $('mute').addEventListener('click', () => { isMuted = !isMuted; $('mute').setAttribute('aria-pressed', isMuted); });

  // ---------- what the server says ----------
  function begin(data) {
    game = {
      guests: data.guests, gulls: new Map(), items: data.items, tips: data.tips, tried: new Set(data.tried), lines: [], names: new Map(),
      scores: data.scores, chosen: 0, left: data.left, wait: data.wait, news: null, target: null, over: null,
    };
    for (const one of [...kamer.players, ...data.fillers]) {
      dress(one.id, one.avatar);
      game.names.set(one.id, one.name);
    }
    $('top').hidden = $('planks').hidden = false;
    showScores();
    showRules();
    measure();
  }

  function state(data) {
    const { gulls } = game;
    game.left = data.t;
    if (game.wait !== data.w) {
      game.wait = data.w;
      showRules();
      if (data.w <= 0) { news(['Graaien maar!', 'Grab away!']); SOUND.krijs(); }
    }
    const here = new Set();
    for (const [id, x, y, as, busy, isStunned] of data.g) {
      here.add(id);
      if (!gulls.has(id)) gulls.set(id, { id, side: 1, steps: 0 });
      const gull = gulls.get(id);
      Object.assign(gull, { x, y, as, busy });
      if (isStunned && !gull.stunAt) gull.stunAt = performance.now();
      if (!isStunned) gull.stunAt = 0;
    }
    for (const id of gulls.keys()) if (!here.has(id)) gulls.delete(id);
    if (game.chosen && !here.has(game.chosen)) choose(0);
    const minutes = Math.max(0, data.t);
    $('clock').textContent = `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
    $('clock').classList.toggle('is-late', minutes <= 20);
    showHint();
  }

  function robbery(data) {
    const isRight = data.k === 'raak';
    const gull = game.gulls.get(data.wie);
    const guest = game.guests.find((one) => one.id === data.gast);
    const isMe = data.wie === meId();
    const isTipped = data.van.includes(meId());
    const [gx, gy] = place(guest.x, guest.y);
    const x = gull?.sx ?? gx;
    const y = (gull?.sy ?? gy) - 130 * view.size;
    game.tips = game.tips.filter((tip) => tip.wie !== data.wie || (!isRight && tip.gast !== data.gast));
    if (isRight) {
      if (gull) gull.happyAt = performance.now();
      burst(x, y, ['#ffffff', '#ffd84d', '#a9b8c9']);
      rise('+3', x, y, '#ffd84d', isMe ? 38 : 24);
    } else {
      guest.awakeAt = performance.now();
      guest.side = x < gx ? -1 : 1;
      burst(x, y, ['#ffffff', '#ffffff', '#a9b8c9'], 10);
      rise(isMe ? '-1' : say(['KLETS!', 'WHACK!']), x, y, isMe ? '#ff8a75' : 'white', isMe ? 38 : 22);
    }
    for (const id of data.van) {
      const friend = game.gulls.get(id);
      if (friend) rise(isRight ? '+2' : '+1', friend.sx, friend.sy - 150 * view.size, isRight ? '#9ff0b0' : '#ffb0a0');
    }
    const names = data.van.map(nameOf).join(', ');
    if (isMe) {
      if (isRight) {
        game.tried.clear();
        game.robbed = (game.robbed || 0) + 1;
        news([`Raak! Je was ${nameOf(data.gast)}. Nu ben je weer iemand anders.`, `Yes! You were ${nameOf(data.gast)}. Now you are somebody else.`]);
        SOUND.raak();
      } else {
        game.tried.add(data.gast);
        news(names ? [`Au! ${names} ${data.van.length > 1 ? 'logen' : 'loog'} tegen je.`, `Ouch! ${names} lied to you.`] : [`Au! Jij bent dus niet ${nameOf(data.gast)}.`, `Ouch! So you are not ${nameOf(data.gast)}.`]);
        SOUND.mis();
      }
    } else if (isTipped) {
      news(isRight ? [`${nameOf(data.wie)} geloofde je. Eerlijk: +2.`, `${nameOf(data.wie)} believed you. Honest: +2.`] : [`${nameOf(data.wie)} trapte in je leugen: +1!`, `${nameOf(data.wie)} fell for your lie: +1!`]);
      SOUND[isRight ? 'pak' : 'krijs']();
      if (!isRight) window.Eggs?.unlock('wiensbenen'); // somebody was hit because of your lie
    }
  }

  const HEAR = {
    begin,
    s: state,
    raak: robbery,
    mis: robbery,
    tip(data) {
      game.tips = game.tips.filter((tip) => tip.van !== data.van || tip.wie !== data.wie);
      game.tips.push(data);
      game.lines = [...game.lines.slice(-6), { ...data, at: performance.now() }];
      if (data.wie === meId()) {
        news([`${nameOf(data.van)} zegt: jij lijkt op ${nameOf(data.gast)}!`, `${nameOf(data.van)} says: you look like ${nameOf(data.gast)}!`]);
        SOUND.tip();
      }
    },
    items({ items }) { game.items = items; },
    pak({ wie, id }) {
      const item = game.items.find((one) => one[0] === id);
      game.items = game.items.filter((one) => one !== item);
      if (!item) return;
      const [x, y] = place(item[1], item[2]);
      rise('+1', x, y - 20, '#ffd84d', 22);
      if (wie === meId()) SOUND.pak();
    },
    scores({ scores }) { game.scores = scores; showScores(); },
    roep({ wie, n }) {
      const gull = game.gulls.get(wie);
      if (gull && SHOUTS[n]) gull.shout = { text: say(SHOUTS[n]), at: performance.now() };
    },
    weg({ wie }) {
      const gull = game.gulls.get(wie);
      if (gull) burst(gull.sx, gull.sy - 60, ['#ffffff'], 24);
      game.tips = game.tips.filter((tip) => tip.van !== wie && tip.wie !== wie);
      news([`${nameOf(wie)} vliegt weg en laat buit vallen!`, `${nameOf(wie)} flies off and drops some loot!`]);
    },
  };

  // ---------- the texts ----------
  const news = (pair) => { game.news = { pair, until: performance.now() + 3200 }; showHint(); };
  let shown = '';
  function write(el, html) { // only when it changes, or a screen reader never stops
    if (shown === html) return;
    shown = html;
    el.innerHTML = html;
  }
  function showHint() {
    if (!game || game.over) return;
    const me = game.gulls.get(meId());
    const mine = game.tips.filter((tip) => tip.wie === meId());
    let pair;
    if (game.chosen) pair = [`Op wie lijkt ${nameOf(game.chosen)}? Tik een badgast aan. Liegen mag.`, `Who does ${nameOf(game.chosen)} look like? Tap a sunbather. You may lie.`];
    else if (me?.stunAt) pair = game.news?.pair || ['Au!', 'Ouch!'];
    else if (game.news && performance.now() < game.news.until) pair = game.news.pair;
    else if (me?.busy > 0) pair = ['Heel onopvallend graaien…', 'Rummaging, very discreetly…'];
    else if (mine.length) pair = ['Geloof jij ze? Tik op een badgast om te stelen.', 'Do you believe them? Tap a sunbather to steal.'];
    else pair = ['Tik op een badgast om te stelen. Tik op een meeuw om hem een tip te geven.', 'Tap a sunbather to steal. Tap a seagull to give it a tip.'];
    write($('hint'), both(pair));
  }

  function showRules() {
    const el = $('rules');
    el.hidden = game.wait <= 0;
    if (el.hidden) return;
    const line = (nl, en) => `<p><span lang="nl">${nl}</span><span lang="en">${en}</span></p>`;
    el.innerHTML = `<h2>${both(['Wiens benen heb ik aan?', 'Whose legs are these?'])}</h2>
      ${line('Je bent een meeuw, vermomd als een van deze badgasten. Iedereen ziet als wie, <b>behalve jij</b>.', 'You are a seagull, disguised as one of these sunbathers. Everybody sees which one, <b>except you</b>.')}
      ${line('Tik op een badgast om te stelen. Lijk je op hem? <b>+3</b> Zo niet: een klap en <b>-1</b>', 'Tap a sunbather to steal. Do you look like them? <b>+3</b> If not: a whack and <b>-1</b>')}
      ${line('Tik op een andere meeuw en wijs aan op wie hij lijkt. Gelooft hij je? Eerlijk <b>+2</b> gelogen <b>+1</b>', 'Tap another seagull and point at who it looks like. If it believes you: truth <b>+2</b> lie <b>+1</b>')}
      <span class="count">${game.wait}</span>`;
  }

  function showScores() {
    const list = [...game.scores].sort((a, b) => b[1] - a[1]);
    $('gulls').innerHTML = list.map(([id, loot, honest, lies]) => `<button type="button" data-id="${id}" class="${id === meId() ? 'is-me' : ''} ${id === game.chosen ? 'is-chosen' : ''} ${kamer.player(id)?.isAway ? 'is-away' : ''}">
      <span>${id === meId() ? both(['Jij', 'You']) : safe(nameOf(id))}</span><b>${loot}</b> <i title="eerlijk, gelogen / honest, lied">${honest ? `✓${honest}` : ''} ${lies ? `✗${lies}` : ''}</i></button>`).join('');
  }

  // ---------- your fingers ----------
  function choose(id) {
    game.chosen = id;
    showScores();
    showHint();
  }
  function hit(px, py, avoid) {
    const s = view.size;
    let best = null;
    const test = (kind, id, x, y, reach) => {
      const far = Math.hypot(px - x, py - y) / reach;
      if (far < 1 && (!best || far < best.far)) best = { kind, id, far };
    };
    for (const guest of game.guests) { const [x, y] = place(guest.x, guest.y); test('guest', guest.id, x, y - 14 * s, Math.max(44, 125 * s)); }
    if (!avoid) for (const gull of game.gulls.values()) if (gull.id !== meId()) test('gull', gull.id, gull.sx, gull.sy - 100 * s, Math.max(32, 70 * s));
    return best;
  }
  function tip(guest) {
    kamer.send({ a: 'wijs', wie: game.chosen, gast: guest });
    news([`Je wijst: ${nameOf(game.chosen)} is ${nameOf(guest)}.`, `You point: ${nameOf(game.chosen)} is ${nameOf(guest)}.`]);
    choose(0);
  }
  const canPlay = () => game && !game.over && game.wait <= 0 && kamer.phase === 'spel';
  let press = null;
  let sentAt = 0;
  function walkTo(px, py) {
    const now = performance.now();
    if (now - sentAt < 125) return;
    sentAt = now;
    const [x, y] = unplace(px, py);
    kamer.send({ a: 'loop', x: Math.round(x), y: Math.round(y) });
    game.target = { x: px, y: py, at: now };
  }
  canvas.addEventListener('pointerdown', (event) => {
    if (!canPlay()) return;
    const { clientX: x, clientY: y } = event;
    canvas.setPointerCapture(event.pointerId);
    const wasChosen = game.chosen;
    const found = hit(x, y, false);
    press = { x, y, found, isWalk: false };
    if (wasChosen) {
      const guest = hit(x, y, true);
      if (guest) tip(guest.id);
      else choose(found?.kind === 'gull' && found.id !== wasChosen ? found.id : 0);
      press = null;
    } else if (found?.kind === 'gull') choose(found.id);
    else if (found) {
      kamer.send({ a: 'steel', id: found.id });
      const guest = game.guests.find((one) => one.id === found.id);
      const [gx, gy] = place(guest.x, guest.y);
      game.target = { x: gx, y: gy, at: performance.now() };
    } else {
      press.isWalk = true;
      walkTo(x, y);
    }
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!press || !canPlay()) return;
    if (press.found?.kind === 'gull') return; // drawing a line from a gull to a guest
    if (!press.isWalk && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 34) press.isWalk = true;
    if (press.isWalk) walkTo(event.clientX, event.clientY);
  });
  canvas.addEventListener('pointerup', (event) => {
    if (press?.found?.kind === 'gull' && canPlay() && game.chosen && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 34) {
      const guest = hit(event.clientX, event.clientY, true);
      if (guest) tip(guest.id);
    }
    press = null;
  });
  canvas.addEventListener('pointercancel', () => { press = null; });

  $('gulls').addEventListener('click', (event) => {
    const id = Number(event.target.closest('button')?.dataset.id);
    if (id && canPlay() && game.gulls.has(id) && id !== meId()) choose(game.chosen === id ? 0 : id);
  });
  document.querySelector('.shouts').addEventListener('click', (event) => {
    const n = event.target.closest('[data-shout]')?.dataset.shout;
    if (n !== undefined && canPlay()) kamer.send({ a: 'roep', n: Number(n) });
  });

  // Arrows or WASD to walk, the space bar steals from whoever is nearest
  const keys = new Set();
  const WAYS = { ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0], ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1] };
  const keyOf = (event) => (event.key.length === 1 ? event.key.toLowerCase() : event.key);
  addEventListener('keydown', (event) => {
    if (!canPlay()) return;
    const key = keyOf(event);
    if (WAYS[key]) { keys.add(key); event.preventDefault(); }
    if (key === 'Escape') choose(0);
    if (key === ' ' && !event.repeat && event.target.tagName !== 'BUTTON') {
      event.preventDefault();
      const me = game.gulls.get(meId());
      const near = me && [...game.guests].sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0];
      if (near) kamer.send({ a: 'steel', id: near.id });
    }
  });
  addEventListener('keyup', (event) => keys.delete(keyOf(event)));
  addEventListener('blur', () => keys.clear());
  function walkWithKeys() {
    const me = keys.size && canPlay() && game.gulls.get(meId());
    if (!me) return;
    let [x, y] = [0, 0];
    for (const key of keys) { x += WAYS[key][0]; y += WAYS[key][1]; }
    if (x || y) walkTo(me.sx + x * 90, me.sy + y * 90);
  }

  // ---------- the end: all beaks off ----------
  function end(data) {
    if (!game) return;
    const gulls = [...(data.gulls || [])].sort((a, b) => b.loot - a.loot);
    game.over = { gulls, at: performance.now() };
    game.chosen = 0;
    SOUND.krijs();
    const mine = gulls.find((one) => one.id === meId());
    write($('hint'), both(mine ? [`Snavels af! Jij liep dus rond als ${nameOf(mine.as)}.`, `Beaks off! So you were walking around as ${nameOf(mine.as)}.`] : ['Snavels af!', 'Beaks off!']));
    const shownGame = game;
    setTimeout(() => {
      if (game !== shownGame || kamer.phase !== 'einde') return;
      const best = gulls[0];
      const liar = [...gulls].sort((a, b) => b.lies - a.lies)[0];
      const isTie = gulls.length > 1 && gulls[1].loot === best?.loot;
      const lines = [];
      if (liar?.lies) lines.push([`De Gouden Graat voor de grootste leugenaar gaat naar ${nameOf(liar.id)}. Prachtig gelogen.`, `The Golden Fishbone for the biggest liar goes to ${nameOf(liar.id)}. Beautiful lies.`]);
      else lines.push(['Niemand heeft iemand erin geluisd. Wat zijn jullie voor meeuwen?', 'Nobody fooled anybody. What kind of seagulls are you?']);
      const win = !best ? ['Klaar!', 'Done!'] : isTie ? ['Gedeelde buit!', 'Shared loot!'] : best.id === meId() ? ['Meesterdief!', 'Master thief!'] : [`${nameOf(best.id)} heeft de buit!`, `${nameOf(best.id)} got the loot!`];
      const count = (n, one, more) => `${n} ${n === 1 ? one : more}`;
      kamer.result({ title: win, lines, order: gulls.map((one) => ({ id: one.id, text: [`${one.loot} buit, ${count(one.lies, 'leugen', 'leugens')}`, `${one.loot} loot, ${count(one.lies, 'lie', 'lies')}`] })) });
    }, 5200);
  }

  function paintEnd(time) {
    const { gulls, at } = game.over;
    const age = (performance.now() - at) / 1000;
    ctx.fillStyle = 'rgb(255 236 190 / 78%)';
    ctx.fillRect(0, view.top, view.w, view.bottom - view.top);
    const rows = view.isTall && gulls.length > 4 ? 2 : 1;
    const perRow = Math.ceil(gulls.length / rows);
    const wide = view.w / perRow;
    const high = (view.bottom - view.top - 60) / rows;
    const size = Math.min((wide / 150) * 0.95, (high / 260) * 0.66, 0.8);
    words(say(['Snavels af!', 'Beaks off!']), view.w / 2, view.top + 34, Math.min(46, view.w / 9), { fill: '#ffd84d' });
    gulls.forEach((one, i) => {
      const x = ((i % perRow) + 0.5) * wide;
      const y = view.top + 60 + (Math.floor(i / perRow) + 1) * high - 34;
      const look = looks.get(one.id);
      const isFirst = one.loot === gulls[0].loot;
      const wait = age - 0.6;
      shadow(x, y, 40 * size);
      if (isFirst) for (let k = 0; k < 9; k++) thing(k % 4, x + (k - 4) * 15 * size, y + 6 - (k % 3) * 12 * size, size * 1.1, time + k);
      figure(wait < 0 ? look?.gull : look?.plain, x, y - (isFirst ? 22 * size : 0), size, wait < 0 ? {} : isFirst ? Avatar.move(look?.avatar, 'win', wait) : wait < 2.2 ? Avatar.move(look?.avatar, 'idle', wait / 2) : Avatar.move(look?.avatar, 'death', (wait - 2.2) / 1.5));
      sign(`${nameOf(one.id)}: ${one.loot}`, x, y + 18, isFirst ? { fill: '#ffd84d' } : {});
    });
  }

  // ---------- every frame ----------
  let before = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - before) / 1000);
    before = now;
    const time = now / 1000;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(scenery, 0, 0);
    ctx.setTransform(view.dots, 0, 0, view.dots, 0, 0);
    paintSea(isCalm ? 0 : time);
    if (isPoster) return void paintPoster(time);
    if (!game) return void paintIdle(time);
    walkWithKeys();
    if (game.over) paintEnd(time);
    else {
      for (const gull of game.gulls.values()) { // between two messages
        gull.vx ??= gull.x;
        gull.vy ??= gull.y;
        const far = Math.hypot(gull.x - gull.vx, gull.y - gull.vy);
        const oldX = gull.sx;
        const part = Math.min(1, dt * 11);
        gull.vx += (gull.x - gull.vx) * part;
        gull.vy += (gull.y - gull.vy) * part;
        [gull.sx, gull.sy] = place(gull.vx, gull.vy);
        gull.isWalking = far > 3;
        gull.steps += dt * 1.5;
        if (gull.isWalking && Math.abs(gull.sx - oldX) > 0.3) gull.side = gull.sx > oldX ? 1 : -1;
      }
      game.guests.forEach(paintTowel);
      const age = game.target ? (now - game.target.at) / 500 : 1;
      if (age < 1) {
        ctx.strokeStyle = `rgb(255 255 255 / ${1 - age})`;
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(game.target.x, game.target.y, 10 + age * 24, 4 + age * 10, 0, 0, 7); ctx.stroke();
      }
      const all = [
        ...game.guests.map((guest, i) => ({ y: place(guest.x, guest.y)[1], draw: () => paintGuest(guest, i, time) })),
        ...game.items.map(([, x, y, kind]) => { const [px, py] = place(x, y); return { y: py, draw: () => { shadow(px, py + 14 * view.size, 20 * view.size); thing(kind, px, py - 6, Math.max(0.8, view.size * 1.7), time); } }; }),
        ...[...game.gulls.values()].map((gull) => ({ y: gull.sy + 1, draw: () => paintGull(gull, time) })),
      ].sort((a, b) => a.y - b.y);
      for (const one of all) one.draw();
      paintNames();
      paintTips(time);
      for (const guest of game.guests) paintMarks(guest, time);
    }
    paintBits(dt);
  }

  function paintIdle(time) { // behind the lobby
    seagull(view.w * 0.16, view.h * 0.86, 0.8, { step: 0, wing: Math.max(0, Math.sin(time * 2)) * 0.2 });
    seagull(view.w * 0.86, view.h * 0.9, 0.6, { side: -1 });
  }

  // The picture on the arcade machine: /wiensbenen?poster
  const MODELS = [
    { parts: { head: { item: 'Boer Harm' }, torso: { item: 'Template', color: '#e84393' }, rightArm: { item: 'Kip' }, leftArm: { item: 'Kip' }, rightLeg: { item: 'Toaf' }, leftLeg: { item: 'Toaf' } } },
    { parts: { head: { item: 'Doos' }, torso: { item: 'Toaf' }, rightArm: { item: 'Sans' }, leftArm: { item: 'Sans' }, rightLeg: { item: 'Kip', color: '#f1c40f' }, leftLeg: { item: 'Kip', color: '#f1c40f' } } },
    { parts: { head: { item: 'Toaf' }, torso: { item: 'Sans' }, rightArm: { item: 'Boer Harm' }, leftArm: { item: 'Boer Harm' }, rightLeg: { item: 'Template', color: '#c0392b' }, leftLeg: { item: 'Sans' } } },
  ];
  function paintPoster(time) {
    const { w, h } = view;
    [[0.13, 'walk', 0.2], [0.72, 'win', 0.2], [0.88, 'walk', 0.7]].forEach(([at, kind, t], i) => {
      const look = looks.get(-1 - i);
      shadow(w * at, h * 0.93, 60);
      figure(look?.gull, w * at, h * 0.93, 0.98, Avatar.move(look?.avatar, kind, t), i === 2 ? -1 : 1);
    });
    shadow(w * 0.4, h * 0.92, 90);
    seagull(w * 0.4, h * 0.92, 1.4, { wing: 0.25 });
    bubble(say(['Niemand ziet dat ik een meeuw ben.', 'Nobody can tell I am a seagull.']), w * 0.49, h * 0.45);
    THINGS.forEach((_, i) => thing(i, w * [0.25, 0.31, 0.5, 0.57][i], h * 0.93, 1.4, time + i));
    words(say(['Wiens benen', 'Whose legs']), w / 2, 72, 92, { fill: '#ffd84d' });
    words(say(['heb ik aan?', 'are these?']), w / 2, 156, 92);
  }

  const kamer = Kamer.open({
    game: 'wiensbenen',
    title: ['Wiens Benen Heb Ik Aan?', 'Whose Legs Are These?'],
    how: [
      ['Jullie zijn meeuwen, vermomd als elkaar.', 'You are all seagulls, disguised as each other.'],
      ['Iedereen ziet op wie jij lijkt. Behalve jij.', 'Everybody sees who you look like. Except you.'],
      ['Steel van degene op wie je lijkt. Je vrienden wijzen, en je vrienden liegen.', 'Steal from the one you look like. Your friends point, and your friends lie.'],
    ],
    min: 2,
    max: 8,
    bots: 5,
    onStart() {
      game = null;
      looks.clear(); // the numbers of the players can belong to others now
      bits.length = 0;
      shown = '';
    },
    onMessage(data) { if (data.k === 'begin' || game) HEAR[data.k]?.(data); },
    onPlayers() { if (game && !game.over) showScores(); },
    onEnd: end,
  });

  if (isPoster) {
    document.body.classList.add('is-poster');
    MODELS.forEach((avatar, i) => dress(-1 - i, avatar));
  }
  new ResizeObserver(measure).observe($('top'));
  new ResizeObserver(measure).observe($('planks'));
  addEventListener('resize', measure);
  measure();
  requestAnimationFrame(frame);
  window.wiensbenen = { kamer, get game() { return game; } }; // to look inside while testing. The own disguise is not in here either
})();
