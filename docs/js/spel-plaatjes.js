// The pictures that somebody draws for a .mggame, and the little drawing board for them in the editor.
//
//   { id, name, size, colors: ['#rrggbb', ...], frames: ['..00110..', ...], isBack: true }
//
// size: 16, 32 or 64 pixels wide and high. A frame has one letter for every pixel, row after row: '.' is nothing, and the rest is the
// place of the colour in LETTERS. More than one frame: it moves.
// wide: true is a background (the sky of a game, or the arena of a fight): 96 or 192 pixels wide, and high() of them high.
// isBack is only there when it goes there and back: 1 2 3 4 3 2, and again. fps: how many frames in a second, only when it is not 5.
// Only this data is in a file, never a real image: also what you open from your computer (js/spel-importeren.js) becomes this.
//
//   Plaatjes.clean(list)               safe and complete, whatever is in it
//   Plaatjes.canvas(pic, time, isOnce) to draw it. isOnce: it stops at the last frame
//   Plaatjes.room(pics)                how many pixels there is still room for
//   Plaatjes.gif(pic)                  downloads it as a .gif
//   SpelTekenen({ el, pics, change })  .open(id, isWide, hasGround) the drawing board, gives back the id of the picture
window.Plaatjes = (() => {
  const LETTERS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const MAX = { pics: 60, wide: 8, frames: 12, colors: LETTERS.length, name: 40, dots: 1.3e6 }; // dots: of all pictures together, or a file gets too big
  const SIZES = [16, 32, 64];
  const SPEEDS = [3, 5, 8, 12];
  const room = (pics) => MAX.dots - pics.reduce((sum, { frames }) => sum + frames.length * frames[0].length, 0);
  const WIDE = [96, 192];
  const high = ({ size, wide }) => (wide ? (size * 9) / 16 : size);

  function clean(input) {
    const list = [];
    const ids = new Set();
    for (const one of (Array.isArray(input) ? input : []).slice(0, MAX.pics)) {
      if (!one || !Number.isInteger(one.id) || one.id < 1 || one.id > 9999 || ids.has(one.id) || !(one.wide === true ? WIDE : SIZES).includes(one.size) || !Array.isArray(one.frames)) continue;
      if (one.wide === true && list.filter(({ wide }) => wide).length >= MAX.wide) continue;
      const colors = (Array.isArray(one.colors) ? one.colors : []).slice(0, MAX.colors).map((color) => (typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color) ? color.toLowerCase() : '#000000'));
      const many = one.size * high({ size: one.size, wide: one.wide === true });
      const good = new Set(LETTERS.slice(0, colors.length));
      const frames = one.frames.slice(0, MAX.frames).filter((frame) => typeof frame === 'string').map((frame) => [...frame.slice(0, many).padEnd(many, '.')].map((letter) => (good.has(letter) ? letter : '.')).join(''));
      if (!frames.length || room(list) < frames.length * many) continue;
      ids.add(one.id);
      list.push({ id: one.id, name: typeof one.name === 'string' ? one.name.replace(/\p{Cc}/gu, ' ').slice(0, MAX.name) : '', size: one.size, colors, frames, ...(one.wide === true && { wide: true }), ...(one.isBack === true && { isBack: true }), ...(one.fps !== 5 && SPEEDS.includes(one.fps) && { fps: one.fps }) });
    }
    return list;
  }

  const made = new WeakMap(); // a picture never changes, a changed one is a new object
  function canvases(pic) {
    if (!made.has(pic)) {
      made.set(pic, pic.frames.map((frame) => {
        const canvas = document.createElement('canvas');
        canvas.width = pic.size;
        canvas.height = high(pic);
        const c = canvas.getContext('2d');
        [...frame].forEach((letter, i) => {
          if (letter === '.') return;
          c.fillStyle = pic.colors[LETTERS.indexOf(letter)];
          c.fillRect(i % pic.size, Math.floor(i / pic.size), 1, 1);
        });
        return canvas;
      }));
    }
    return made.get(pic);
  }
  function canvas(pic, time = 0, isOnce = false) {
    const all = canvases(pic);
    const last = all.length - 1;
    const at = Math.max(0, Math.floor(time * (pic.fps || 5) + 1e-6));
    if (isOnce) return all[Math.min(last, at)];
    const step = at % (pic.isBack && last ? last * 2 : all.length);
    return all[step > last ? last * 2 - step : step];
  }

  // The same as a .gif to download, with big pixels. js/avatar-gif.js knows how, and is only loaded when somebody wants one
  async function gif(pic) {
    if (!window.AvatarGif) await new Promise((done, reject) => { document.head.append(Object.assign(document.createElement('script'), { src: 'js/avatar-gif.js', onload: done, onerror: reject })); });
    const size = pic.wide ? 768 : 512;
    const by = size / pic.size;
    const all = pic.frames.map((frame) => Uint8Array.from({ length: size * high(pic) * by }, (_, i) => LETTERS.indexOf(frame[Math.floor(Math.floor(i / size) / by) * pic.size + Math.floor((i % size) / by)]) + 1));
    const colours = pic.colors.map((color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)));
    const file = AvatarGif.small({ size, high: high(pic) * by, colours, frames: pic.isBack ? [...all, ...all.slice(1, -1).reverse()] : all, delay: Math.round(100 / (pic.fps || 5)) }); // as fast as canvas()
    AvatarGif.save(file, `${pic.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'mielesgames'}.gif`);
  }

  return { LETTERS, MAX, SPEEDS, room, clean, canvas, gif, high };
})();

// ---------- the drawing board ----------
window.SpelTekenen = ({ el, button, both, say, pics, change }) => {
  const { LETTERS, MAX } = Plaatjes;
  const PAINTS = ['#1c1230', '#6b6480', '#c9c3d6', '#ffffff', '#7a4b22', '#c98f4e', '#f2c79c', '#e8425a', '#ff8a3c', '#ffd84a', '#c4cd26', '#4caf50', '#1f6b3a', '#4fd6e8', '#2e86de', '#2b3a8f', '#8e44ad', '#ff9dbb'];
  const EMOJI = '😀 😎 😡 👽 🤖 👻 💀 🐱 🐶 🐰 🐸 🐔 🐟 🐝 🐉 🦖 🍕 🍔 🍩 🍦 🍎 🥕 ⚽ 🎁 💎 👑 🗡️ 🛡️ 💣 🚀 🚗 ⛵ 🏠 🌳 🌵 🍄 🌸 🔥 ❄️ ☁️ ⭐ 🌙 🚪 🔑 📦 🪨'.split(' ');
  const TOOLS = { pen: ['✏️', 'Tekenen', 'Draw'], fill: ['🪣', 'Vullen', 'Fill'], gum: ['🧽', 'Gum', 'Eraser'], pick: ['💧', 'Kleur oppakken', 'Pick a colour'] };
  const dialog = el('dialog', 'maker-dialog pic-dialog');
  dialog.setAttribute('aria-labelledby', 'pic-title');
  let now = null; // { id, name, size, frames: [[colour or null, ...]] }
  let at = 0; // the frame
  let tool = 'pen';
  let color = PAINTS[7];
  let isMirror = false;
  const BRUSHES = [[1, 'Dun', 'Thin'], [3, 'Gewoon', 'Normal'], [8, 'Dik', 'Thick'], [20, 'Reuzenkwast', 'Giant brush']]; // for a background, in pixels when it is 192 wide
  let brush = 1; // the place in BRUSHES
  let sticker = '🌳'; // the emoji you put down in a background
  let hasGround = false; // there is a line where the fighters stand
  let past = [];
  let hole = null; // the last pixel of a line
  const screen = el('canvas', 'pic-screen');
  dialog.addEventListener('keydown', (event) => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !event.target.matches('input')) { event.preventDefault(); back.click(); } });
  const high = () => Plaatjes.high(now);
  const small = el('canvas'); // the drawing itself, one dot for a pixel

  const open_ = ({ colors, frames, ...rest }) => ({ ...rest, frames: frames.map((frame) => [...frame].map((letter) => (letter === '.' ? null : colors[LETTERS.indexOf(letter)]))) });
  function shut({ frames, ...rest }) {
    const all = new Map();
    for (const frame of frames) for (const one of frame) if (one) all.set(one, (all.get(one) || 0) + 1);
    const colors = [...all].sort((a, b) => b[1] - a[1]).slice(0, MAX.colors).map(([one]) => one);
    const known = new Map([[null, '.'], ...colors.map((one, i) => [one, LETTERS[i]])]);
    const letter = (one) => { if (!known.has(one)) known.set(one, LETTERS[nearest(one, colors)]); return known.get(one); };
    return { ...rest, colors, frames: frames.map((frame) => frame.map(letter).join('')) };
  }
  const parts = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  function nearest(one, colors) {
    const mine = parts(one);
    const away = colors.map((other) => parts(other).reduce((sum, part, i) => sum + (part - mine[i]) ** 2, 0));
    return away.indexOf(Math.min(...away));
  }
  const keep = () => { past.push(structuredClone(now)); if (past.length > 60) past.shift(); };
  const isEmpty = () => now.frames.every((frame) => frame.every((one) => !one));

  function paint() {
    const c = screen.getContext('2d');
    const { size } = now;
    const by = screen.width / size;
    const rows = high();
    if (small.width !== size || small.height !== rows) { small.width = size; small.height = rows; }
    const dots = new ImageData(size, rows);
    const known = new Map();
    const partsOf = (one) => { if (!known.has(one)) known.set(one, parts(one)); return known.get(one); };
    now.frames[at].forEach((one, i) => {
      const before = !one && at ? now.frames[at - 1][i] : null; // the picture before this one, to see what moves
      const empty = (i % size) + Math.floor(i / size) & (now.wide ? 4 : 1) ? [228, 222, 239] : [246, 243, 251];
      const color_ = one ? partsOf(one) : before ? partsOf(before).map((part, n) => part * 0.25 + empty[n] * 0.75) : empty;
      dots.data.set([...color_, 255], i * 4);
    });
    small.getContext('2d').putImageData(dots, 0, 0);
    c.imageSmoothingEnabled = false;
    c.drawImage(small, 0, 0, screen.width, screen.height);
    if (!now.wide) {
      c.strokeStyle = '#1c123026';
      c.lineWidth = 1;
      c.beginPath();
      for (let n = 0; n <= size; n += 1) { c.moveTo(n * by, 0); c.lineTo(n * by, 640); c.moveTo(0, n * by); c.lineTo(640, n * by); }
      c.stroke();
    }
    c.setLineDash([10, 8]);
    c.lineWidth = 3;
    if (isMirror) { c.strokeStyle = '#e8425a'; c.beginPath(); c.moveTo(screen.width / 2, 0); c.lineTo(screen.width / 2, screen.height); c.stroke(); }
    if (hasGround) { c.strokeStyle = '#ffffff'; c.beginPath(); c.moveTo(0, (screen.height * 2) / 3); c.lineTo(screen.width, (screen.height * 2) / 3); c.stroke(); c.lineDashOffset = 9; c.strokeStyle = '#1c1230'; c.stroke(); c.lineDashOffset = 0; }
    c.setLineDash([]);
  }
  const cellOf = (event) => { const box = screen.getBoundingClientRect(); return [Math.floor(((event.clientX - box.left) / box.width) * now.size), Math.floor(((event.clientY - box.top) / box.height) * high())]; };
  const thick = () => (now.wide ? Math.max(1, Math.round((BRUSHES[brush][0] * now.size) / 192)) : 1);
  function dot(x, y) {
    const wide = thick();
    const from = -Math.floor((wide - 1) / 2);
    for (let dy = from; dy < from + wide; dy += 1) for (let dx = from; dx < from + wide; dx += 1) {
      if (wide > 3 && Math.hypot(dx - from - (wide - 1) / 2, dy - from - (wide - 1) / 2) > wide / 2) continue; // round
      const [px, py] = [x + dx, y + dy];
      for (const place of isMirror ? [px, now.size - 1 - px] : [px]) if (place >= 0 && py >= 0 && place < now.size && py < high()) now.frames[at][py * now.size + place] = tool === 'gum' ? null : color;
    }
  }
  function pour(x, y) {
    const { size } = now;
    const rows = high();
    const frame = now.frames[at];
    const old = frame[y * size + x];
    if (old === color) return;
    const list = [[x, y]];
    while (list.length) {
      const [px, py] = list.pop();
      if (px < 0 || py < 0 || px >= size || py >= rows || frame[py * size + px] !== old) continue;
      frame[py * size + px] = color;
      list.push([px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]);
    }
  }
  screen.addEventListener('pointerdown', (event) => {
    if (event.button) return;
    event.preventDefault();
    const [x, y] = cellOf(event);
    if (tool === 'pick') { const one = now.frames[at][y * now.size + x]; if (one) { color = one; tool = 'pen'; build(); } return; }
    keep();
    try { screen.setPointerCapture(event.pointerId); } catch { /* it is gone already */ }
    if (tool === 'fill') { pour(x, y); return void after(); }
    if (tool === 'sticker') { stick(x, y); return void after(); }
    hole = [x, y];
    dot(x, y);
    paint();
  });
  screen.addEventListener('pointermove', (event) => {
    if (!hole) return;
    const [x, y] = cellOf(event);
    const steps = Math.max(Math.abs(x - hole[0]), Math.abs(y - hole[1]), 1);
    for (let i = 1; i <= steps; i += 1) dot(Math.round(hole[0] + ((x - hole[0]) * i) / steps), Math.round(hole[1] + ((y - hole[1]) * i) / steps));
    hole = [x, y];
    paint();
  });
  for (const end of ['pointerup', 'pointercancel']) screen.addEventListener(end, () => { if (hole) { hole = null; after(); } });
  const after = () => { paint(); thumbs(); back.disabled = !past.length; };

  // An emoji becomes pixels, and then you can change it
  function pixels(emoji, size) {
    const big = el('canvas');
    big.width = big.height = 128;
    const c = big.getContext('2d', { willReadFrequently: true });
    c.font = '104px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(emoji, 64, 70);
    const { data } = c.getImageData(0, 0, 128, 128);
    const by = 128 / size;
    const step = Math.max(1, Math.floor(by));
    return Array.from({ length: size * size }, (_, i) => {
      const sum = [0, 0, 0, 0];
      for (let y = 0; y < step; y += 1) for (let x = 0; x < step; x += 1) {
        const from = ((Math.floor(Math.floor(i / size) * by) + y) * 128 + Math.floor((i % size) * by) + x) * 4;
        const see = data[from + 3];
        for (let n = 0; n < 3; n += 1) sum[n] += data[from + n] * see;
        sum[3] += see;
      }
      if (sum[3] < 255 * step * step * 0.45) return null;
      return `#${[0, 1, 2].map((n) => Math.min(255, Math.round(sum[n] / sum[3] / 24) * 24).toString(16).padStart(2, '0')).join('')}`;
    });
  }
  function stamp(emoji) {
    keep();
    now.frames[at] = pixels(emoji, now.size);
    build();
  }
  // In a background it does not become the whole picture: you put it somewhere. The brush says how big
  function stick(x, y) {
    const size = Math.round(([14, 26, 44, 80][brush] * now.size) / 192);
    const left = x - Math.floor(size / 2);
    const top = y - Math.floor(size / 2);
    pixels(sticker, size).forEach((one, i) => {
      const [px, py] = [left + (i % size), top + Math.floor(i / size)];
      if (!one || py < 0 || py >= high()) return;
      for (const place of isMirror ? [px, now.size - 1 - px] : [px]) if (place >= 0 && place < now.size) now.frames[at][py * now.size + place] = one;
    });
  }
  // Begin with a sky of the game
  function stampSky(sky) {
    keep();
    const rows = high();
    const big = el('canvas');
    big.width = now.size;
    big.height = rows;
    const c = big.getContext('2d', { willReadFrequently: true });
    const one = Blokken.clean({ control: 'jump', sky, w: 32, h: 18 });
    SpelBeeld.draw(c, Motor.preview(one), { width: now.size, height: rows, time: 1, camera: { scale: now.size / 32 / SpelBeeld.U, x: 0, y: 0 }, hasPlayer: false });
    const { data } = c.getImageData(0, 0, now.size, rows);
    const step = (part) => Math.min(255, Math.round(part / 12) * 12).toString(16).padStart(2, '0');
    now.frames[at] = Array.from({ length: now.size * rows }, (_, i) => `#${step(data[i * 4])}${step(data[i * 4 + 1])}${step(data[i * 4 + 2])}`);
    build();
  }
  function setSize(size) {
    if (size === now.size || !hasRoom({ size, count: now.frames.length })) return;
    keep();
    const by = now.size / size;
    now.frames = now.frames.map((frame) => Array.from({ length: size * Plaatjes.high({ ...now, size }) }, (_, i) => frame[Math.floor(Math.floor(i / size) * by) * now.size + Math.floor((i % size) * by)]));
    now.size = size;
    build();
  }

  // Is there room for so many pixels in this game?
  const hasRoom = ({ size = now.size, count }) => Plaatjes.room(pics().filter((one) => one.id !== now.id)) >= count * size * Plaatjes.high({ ...now, size });
  const film = el('div', 'pic-row pic-film');
  const asGif = button(`⬇️ ${both('Download als gif', 'Download as a gif')}`, '', async () => {
    asGif.disabled = true;
    try { await Plaatjes.gif(shut(now)); } catch { asGif.innerHTML = both('Dat lukte niet. Probeer het nog eens.', 'That did not work. Try again.'); }
    asGif.disabled = isEmpty();
  });
  const back = button('↶', '', () => { if (!past.length) return; now = past.pop(); at = Math.min(at, now.frames.length - 1); build(); });
  back.setAttribute('aria-label', 'Ongedaan maken / Undo');
  // How it moves, next to the frames
  const preview = el('canvas', 'pic-preview');
  preview.setAttribute('role', 'img');
  let moving = null;
  function play() {
    if (!dialog.open) return;
    requestAnimationFrame(play);
    if (!moving) return;
    const c = preview.getContext('2d');
    c.clearRect(0, 0, preview.width, preview.height);
    c.drawImage(Plaatjes.canvas(moving, performance.now() / 1000), 0, 0);
  }
  function thumbs() {
    asGif.disabled = isEmpty();
    moving = now.frames.length > 1 ? shut(now) : null;
    film.replaceChildren(...now.frames.map((frame, i) => {
      const one = button('', 'pic-thumb', () => { at = i; build(); });
      one.setAttribute('aria-pressed', i === at);
      one.setAttribute('aria-label', `${say(['Plaatje', 'Picture'])} ${i + 1}`);
      one.append(Plaatjes.canvas(shut({ ...now, frames: [frame] })));
      return one;
    }));
    if (now.frames.length < MAX.frames && hasRoom({ count: now.frames.length + 1 })) film.append(button(both('+ Laat het bewegen', '+ Make it move'), '', () => { keep(); now.frames.splice(at + 1, 0, [...now.frames[at]]); at += 1; build(); }));
    if (now.frames.length > 1) film.append(button(both('Dit weg', 'Remove this'), '', () => { keep(); now.frames.splice(at, 1); at = Math.max(0, at - 1); build(); }));
    if (!moving) return;
    preview.width = now.size;
    preview.height = high();
    preview.setAttribute('aria-label', say(['Zo beweegt het', 'This is how it moves']));
    const ways = el('div', 'pic-row pic-ways');
    ways.append(preview);
    if (now.frames.length > 2) { // with two it is the same
      for (const [isBack, nl, en] of [[false, '🔁 Steeds opnieuw', '🔁 Start over'], [true, '↔️ Heen en weer', '↔️ Back and forth']]) {
        const one = button(both(nl, en), '', () => { if (Boolean(now.isBack) === isBack) return; keep(); now.isBack = isBack; build(); });
        one.setAttribute('aria-pressed', Boolean(now.isBack) === isBack);
        ways.append(one);
      }
    }
    const { fps = 5 } = now;
    const speed = el('select');
    speed.setAttribute('aria-label', say(['Hoe snel', 'How fast']));
    [['🐢 Langzaam', '🐢 Slow'], ['Gewoon', 'Normal'], ['🐇 Snel', '🐇 Fast'], ['🚀 Heel snel', '🚀 Very fast']].forEach((words, i) => speed.add(new Option(say(words), Plaatjes.SPEEDS[i], false, Plaatjes.SPEEDS[i] === fps)));
    speed.addEventListener('change', () => { keep(); now.fps = Number(speed.value); build(); });
    ways.append(speed);
    film.append(ways);
  }
  function build() {
    screen.width = now.wide ? 960 : 640;
    screen.height = now.wide ? 540 : 640;
    dialog.classList.toggle('is-wide', Boolean(now.wide));
    const row = (className, ...all) => { const one = el('div', className); one.append(...all); return one; };
    const tools = row('pic-row', ...Object.entries(TOOLS).map(([key, [icon, nl, en]]) => {
      const one = button(`${icon} ${both(nl, en)}`, '', () => { tool = key; build(); });
      one.setAttribute('aria-pressed', key === tool);
      return one;
    }));
    const mirror = button(`🦋 ${both('Spiegel', 'Mirror')}`, '', () => { isMirror = !isMirror; build(); });
    mirror.setAttribute('aria-pressed', isMirror);
    tools.append(mirror, back);
    const brushes = row('pic-row', ...BRUSHES.map(([, nl, en], i) => {
      const one = button(both(nl, en), '', () => { brush = i; build(); });
      one.setAttribute('aria-pressed', i === brush);
      return one;
    }));
    const { sky: { options: skies } } = Blokken.GAME;
    const skyBox = el('details', 'pic-emoji', `<summary>${both('Begin met een gewone achtergrond', 'Begin with a normal background')}</summary>`);
    skyBox.open = isEmpty();
    skyBox.append(row('pic-row', ...Object.entries(skies).map(([key, words]) => button(both(...words), '', () => stampSky(key)))));
    back.disabled = !past.length;
    const paints = row('pic-paints', ...[...new Set([...PAINTS, color])].map((one) => {
      const pot = button('', '', () => { color = one; if (tool !== 'fill') tool = 'pen'; build(); });
      pot.style.background = one;
      pot.setAttribute('aria-label', one);
      pot.setAttribute('aria-pressed', one === color);
      return pot;
    }));
    const own = el('input');
    Object.assign(own, { type: 'color', value: color });
    own.setAttribute('aria-label', say(['Eigen kleur', 'Own colour']));
    own.addEventListener('change', () => { color = own.value; build(); });
    paints.append(own);
    const name = el('input');
    Object.assign(name, { value: now.name, maxLength: MAX.name, placeholder: say(['Naam van het plaatje', 'Name of the picture']) });
    name.setAttribute('aria-label', say(['Naam van het plaatje', 'Name of the picture']));
    name.addEventListener('input', () => { now.name = name.value; });
    const emoji = el('details', 'pic-emoji', `<summary>${now.wide ? both('Zet er emoji in', 'Put emoji in it') : both('Begin met een emoji', 'Begin with an emoji')}</summary>`);
    emoji.open = now.wide ? tool === 'sticker' : isEmpty();
    emoji.append(row('maker-icons', ...EMOJI.map((one) => {
      const put = button(one, '', () => { if (!now.wide) return stamp(one); sticker = one; tool = 'sticker'; build(); });
      if (now.wide) put.setAttribute('aria-pressed', tool === 'sticker' && one === sticker);
      return put;
    })));
    const sizes = row('pic-row', ...[[now.wide ? 96 : 16, 'Grote pixels', 'Big pixels'], [now.wide ? 192 : 32, 'Kleine pixels', 'Small pixels'], ...(now.wide ? [] : [[64, 'Heel kleine pixels', 'Very small pixels']])].map(([size, nl, en]) => {
      const one = button(both(nl, en), '', () => setSize(size));
      one.setAttribute('aria-pressed', size === now.size);
      one.disabled = !hasRoom({ size, count: now.frames.length });
      return one;
    }));
    const side = row('pic-side', name, tools, ...(now.wide ? [brushes] : []), paints, ...(now.wide ? [skyBox] : []), emoji, film, sizes);
    if (now.wide) side.append(el('p', 'maker-hint', hasGround ? both('De vechters staan op de stippellijn. Wat je leeg laat, blijft zoals het was.', 'The fighters stand on the dotted line. What you leave empty stays as it was.') : both('Wat je leeg laat, blijft de gewone achtergrond.', 'What you leave empty stays the normal background.')));
    const foot = row('pic-row pic-foot', button(both('Klaar', 'Done'), 'pixel-button', () => dialog.close()), asGif, button(both('Plaatje weggooien', 'Throw away the picture'), 'maker-bad', () => { now.isGone = true; dialog.close(); }));
    const title = el('h2', '', now.wide ? (hasGround ? both('Teken je arena', 'Draw your arena') : both('Teken je achtergrond', 'Draw your background')) : both('Teken een plaatje', 'Draw a picture'));
    title.id = 'pic-title';
    dialog.replaceChildren(title, row('pic-board', screen), side, foot);
    thumbs();
    paint();
  }

  // Gives back the id, 0 when it was thrown away, and null when there was nothing drawn
  function open(id = 0, isWide = false, isArena = false) {
    hasGround = isArena;
    const old = pics().find((one) => one.id === id);
    if (!old && (pics().length >= MAX.pics || (isWide && pics().filter(({ wide }) => wide).length >= MAX.wide))) return Promise.resolve(null);
    now = old ? open_(old) : { id: Math.max(0, ...pics().map((one) => one.id)) + 1, name: '', ...(isWide ? { size: 192, wide: true, frames: [new Array(192 * 108).fill(null)] } : { size: 16, frames: [new Array(256).fill(null)] }) };
    at = 0;
    past = [];
    if (tool !== 'fill' || isWide) tool = 'pen';
    build();
    return new Promise((resolve) => {
      dialog.onclose = () => {
        const isGone = now.isGone || isEmpty();
        if (isGone) { if (old) change(pics().filter((one) => one.id !== now.id), now.id); return resolve(old ? 0 : null); }
        const next = Plaatjes.clean([shut(now)])[0];
        if (JSON.stringify(next) !== JSON.stringify(old)) change(old ? pics().map((one) => (one.id === now.id ? next : one)) : [...pics(), next]);
        return resolve(now.id);
      };
      dialog.showModal();
      play();
    });
  }
  return { dialog, open };
};
