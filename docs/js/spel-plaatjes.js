// The pictures that somebody draws for a .mggame, and the little drawing board for them in the editor.
//
//   { id, name, size, colors: ['#rrggbb', ...], frames: ['..00110..', ...], isBack: true }
//
// size: 16 or 32 pixels wide and high. A frame has one letter for every pixel, row after row: '.' is nothing, and the rest is the
// place of the colour in LETTERS. More than one frame: it moves.
// isBack is only there when it goes there and back: 1 2 3 4 3 2, and again. Only this data is in a file, never a real image.
//
//   Plaatjes.clean(list)               safe and complete, whatever is in it
//   Plaatjes.canvas(pic, time)         to draw it
//   SpelTekenen({ el, pics, change })  .open(id) the drawing board, gives back the id of the picture
window.Plaatjes = (() => {
  const LETTERS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const MAX = { pics: 60, frames: 4, colors: LETTERS.length, name: 40 };
  const SIZES = [16, 32];

  function clean(input) {
    const list = [];
    const ids = new Set();
    for (const one of (Array.isArray(input) ? input : []).slice(0, MAX.pics)) {
      if (!one || !Number.isInteger(one.id) || one.id < 1 || one.id > 9999 || ids.has(one.id) || !SIZES.includes(one.size) || !Array.isArray(one.frames)) continue;
      const colors = (Array.isArray(one.colors) ? one.colors : []).slice(0, MAX.colors).map((color) => (typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color) ? color.toLowerCase() : '#000000'));
      const many = one.size ** 2;
      const good = new Set(LETTERS.slice(0, colors.length));
      const frames = one.frames.slice(0, MAX.frames).filter((frame) => typeof frame === 'string').map((frame) => [...frame.slice(0, many).padEnd(many, '.')].map((letter) => (good.has(letter) ? letter : '.')).join(''));
      if (!frames.length) continue;
      ids.add(one.id);
      list.push({ id: one.id, name: typeof one.name === 'string' ? one.name.replace(/\p{Cc}/gu, ' ').slice(0, MAX.name) : '', size: one.size, colors, frames, ...(one.isBack === true && { isBack: true }) });
    }
    return list;
  }

  const made = new WeakMap(); // a picture never changes, a changed one is a new object
  function canvases(pic) {
    if (!made.has(pic)) {
      made.set(pic, pic.frames.map((frame) => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = pic.size;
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
  function canvas(pic, time = 0) {
    const all = canvases(pic);
    const last = all.length - 1;
    const step = Math.floor(time * 5) % (pic.isBack && last ? last * 2 : all.length);
    return all[step > last ? last * 2 - step : step];
  }

  return { LETTERS, MAX, clean, canvas };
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
  let past = [];
  let hole = null; // the last pixel of a line
  const screen = el('canvas', 'pic-screen');
  dialog.addEventListener('keydown', (event) => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !event.target.matches('input')) { event.preventDefault(); back.click(); } });
  screen.width = screen.height = 640;

  const open_ = ({ colors, frames, ...rest }) => ({ ...rest, frames: frames.map((frame) => [...frame].map((letter) => (letter === '.' ? null : colors[LETTERS.indexOf(letter)]))) });
  function shut({ frames, ...rest }) {
    const all = new Map();
    for (const frame of frames) for (const one of frame) if (one) all.set(one, (all.get(one) || 0) + 1);
    const colors = [...all].sort((a, b) => b[1] - a[1]).slice(0, MAX.colors).map(([one]) => one);
    const letter = (one) => (one ? LETTERS[colors.includes(one) ? colors.indexOf(one) : nearest(one, colors)] : '.');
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
    for (let i = 0; i < size * size; i += 1) {
      const [x, y] = [i % size, Math.floor(i / size)];
      c.fillStyle = now.frames[at][i] || ((x + y) % 2 ? '#e4deef' : '#f6f3fb');
      c.fillRect(x * by, y * by, by, by);
    }
    if (at) { // the picture before this one, to see what moves
      c.globalAlpha = 0.25;
      now.frames[at - 1].forEach((one, i) => { if (one && !now.frames[at][i]) { c.fillStyle = one; c.fillRect((i % size) * by, Math.floor(i / size) * by, by, by); } });
      c.globalAlpha = 1;
    }
    c.strokeStyle = '#1c123026';
    c.lineWidth = 1;
    c.beginPath();
    for (let n = 0; n <= size; n += 1) { c.moveTo(n * by, 0); c.lineTo(n * by, 640); c.moveTo(0, n * by); c.lineTo(640, n * by); }
    c.stroke();
    if (isMirror) { c.strokeStyle = '#e8425a'; c.lineWidth = 3; c.setLineDash([10, 8]); c.beginPath(); c.moveTo(320, 0); c.lineTo(320, 640); c.stroke(); c.setLineDash([]); }
  }
  const cellOf = (event) => { const box = screen.getBoundingClientRect(); return [Math.floor(((event.clientX - box.left) / box.width) * now.size), Math.floor(((event.clientY - box.top) / box.height) * now.size)]; };
  function dot(x, y) {
    for (const place of isMirror ? [x, now.size - 1 - x] : [x]) if (place >= 0 && y >= 0 && place < now.size && y < now.size) now.frames[at][y * now.size + place] = tool === 'gum' ? null : color;
  }
  function pour(x, y) {
    const { size } = now;
    const frame = now.frames[at];
    const old = frame[y * size + x];
    if (old === color) return;
    const list = [[x, y]];
    while (list.length) {
      const [px, py] = list.pop();
      if (px < 0 || py < 0 || px >= size || py >= size || frame[py * size + px] !== old) continue;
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
  function stamp(emoji) {
    keep();
    const { size } = now;
    const big = el('canvas');
    big.width = big.height = 128;
    const c = big.getContext('2d', { willReadFrequently: true });
    c.font = '104px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(emoji, 64, 70);
    const { data } = c.getImageData(0, 0, 128, 128);
    const by = 128 / size;
    now.frames[at] = Array.from({ length: size * size }, (_, i) => {
      const sum = [0, 0, 0, 0];
      for (let y = 0; y < by; y += 1) for (let x = 0; x < by; x += 1) {
        const from = ((Math.floor(i / size) * by + y) * 128 + (i % size) * by + x) * 4;
        const see = data[from + 3];
        for (let n = 0; n < 3; n += 1) sum[n] += data[from + n] * see;
        sum[3] += see;
      }
      if (sum[3] < 255 * by * by * 0.45) return null;
      return `#${[0, 1, 2].map((n) => Math.min(255, Math.round(sum[n] / sum[3] / 24) * 24).toString(16).padStart(2, '0')).join('')}`;
    });
    build();
  }
  function setSize(size) {
    if (size === now.size) return;
    keep();
    const by = now.size / size;
    now.frames = now.frames.map((frame) => Array.from({ length: size * size }, (_, i) => frame[Math.floor(Math.floor(i / size) * by) * now.size + Math.floor((i % size) * by)]));
    now.size = size;
    build();
  }

  const film = el('div', 'pic-row pic-film');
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
    moving = now.frames.length > 1 ? shut(now) : null;
    film.replaceChildren(...now.frames.map((frame, i) => {
      const one = button('', 'pic-thumb', () => { at = i; build(); });
      one.setAttribute('aria-pressed', i === at);
      one.setAttribute('aria-label', `${say(['Plaatje', 'Picture'])} ${i + 1}`);
      one.append(Plaatjes.canvas(shut({ ...now, frames: [frame] })));
      return one;
    }));
    if (now.frames.length < MAX.frames) film.append(button(both('+ Laat het bewegen', '+ Make it move'), '', () => { keep(); now.frames.splice(at + 1, 0, [...now.frames[at]]); at += 1; build(); }));
    if (now.frames.length > 1) film.append(button(both('Dit weg', 'Remove this'), '', () => { keep(); now.frames.splice(at, 1); at = Math.max(0, at - 1); build(); }));
    if (!moving) return;
    preview.width = preview.height = now.size;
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
    film.append(ways);
  }
  function build() {
    const row = (className, ...all) => { const one = el('div', className); one.append(...all); return one; };
    const tools = row('pic-row', ...Object.entries(TOOLS).map(([key, [icon, nl, en]]) => {
      const one = button(`${icon} ${both(nl, en)}`, '', () => { tool = key; build(); });
      one.setAttribute('aria-pressed', key === tool);
      return one;
    }));
    const mirror = button(`🦋 ${both('Spiegel', 'Mirror')}`, '', () => { isMirror = !isMirror; build(); });
    mirror.setAttribute('aria-pressed', isMirror);
    tools.append(mirror, back);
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
    const emoji = el('details', 'pic-emoji', `<summary>${both('Begin met een emoji', 'Begin with an emoji')}</summary>`);
    emoji.open = isEmpty();
    emoji.append(row('maker-icons', ...EMOJI.map((one) => button(one, '', () => stamp(one)))));
    const sizes = row('pic-row', ...[[16, 'Grote pixels', 'Big pixels'], [32, 'Kleine pixels', 'Small pixels']].map(([size, nl, en]) => {
      const one = button(both(nl, en), '', () => setSize(size));
      one.setAttribute('aria-pressed', size === now.size);
      return one;
    }));
    const side = row('pic-side', name, tools, paints, film, emoji, sizes);
    const foot = row('pic-row pic-foot', button(both('Klaar', 'Done'), 'pixel-button', () => dialog.close()), button(both('Plaatje weggooien', 'Throw away the picture'), 'maker-bad', () => { now.isGone = true; dialog.close(); }));
    const title = el('h2', '', both('Teken een plaatje', 'Draw a picture'));
    title.id = 'pic-title';
    dialog.replaceChildren(title, row('pic-board', screen), side, foot);
    thumbs();
    paint();
  }

  // Gives back the id, 0 when it was thrown away, and null when there was nothing drawn
  function open(id = 0) {
    const old = pics().find((one) => one.id === id);
    if (!old && pics().length >= MAX.pics) return Promise.resolve(null);
    now = old ? open_(old) : { id: Math.max(0, ...pics().map((one) => one.id)) + 1, name: '', size: 16, frames: [new Array(256).fill(null)] };
    at = 0;
    past = [];
    if (tool !== 'fill') tool = 'pen';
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
