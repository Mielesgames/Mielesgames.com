// Pictures from your own computer in a .mggame: one picture, a moving .gif, a few pictures after each other, or a sheet with all the
// moments of an animation next to each other. It becomes the same as what you draw (js/spel-plaatjes.js): pixels as letters, with at
// most 62 colours. The file itself is not kept and goes nowhere.
//
//   const imports = SpelImporteren({ el, button, both, say, pics, change });
//   imports.open(isWide)   gives back the id of the new picture, or null. isWide: a background
//
// The last sheet stays open until you leave the page, so you can take the next animation out of it at the same size.
window.SpelImporteren = ({ el, button, both, say, pics, change }) => {
  const { LETTERS, MAX, SPEEDS } = Plaatjes;
  const MOST = 4096; // pixels, of one side of what you open
  const dialog = el('dialog', 'maker-dialog import-dialog');
  dialog.setAttribute('aria-labelledby', 'import-title');
  const input = el('input');
  Object.assign(input, { type: 'file', accept: 'image/png,image/gif,image/webp,image/jpeg', multiple: true, hidden: true });
  const PAINTS = { none: ['Niks weghalen', 'Remove nothing'], edge: ['Weghalen, vanaf de rand', 'Remove it, from the edge'], all: ['Die kleur overal weghalen', 'Remove that colour everywhere'] };
  let isWide = false;
  let from = null; // what is open: { name, images, columns, rows, order, clean, size, fps, isFlipped, note }
  let result = null; // the picture as it would become now, or null
  let made = null;
  let last = null;

  // ---------- opening files ----------
  function pixelsOf(picture, width, height) {
    const by = Math.min(1, MOST / Math.max(width, height));
    const canvas = el('canvas');
    canvas.width = Math.max(1, Math.round(width * by));
    canvas.height = Math.max(1, Math.round(height * by));
    const c = canvas.getContext('2d', { willReadFrequently: true });
    c.drawImage(picture, 0, 0, canvas.width, canvas.height);
    return c.getImageData(0, 0, canvas.width, canvas.height);
  }
  const some = (count, most) => (count <= most ? Array.from({ length: count }, (_, i) => i) : Array.from({ length: most }, (_, i) => Math.floor((i * count) / most))); // evenly, when there are too many
  async function moving(file) { // the frames of a .gif, or null when it does not move
    if (!/gif|webp|png/.test(file.type) || !window.ImageDecoder || !(await ImageDecoder.isTypeSupported(file.type).catch(() => false))) return null;
    const decoder = new ImageDecoder({ data: await file.arrayBuffer(), type: file.type });
    try {
      await decoder.tracks.ready;
      await decoder.completed;
      const frameCount = decoder.tracks.selectedTrack?.frameCount || 1;
      if (frameCount < 2) return null;
      const images = [];
      let long = 0;
      for (const frameIndex of some(frameCount, MAX.frames)) {
        const { image } = await decoder.decode({ frameIndex });
        images.push(pixelsOf(image, image.displayWidth, image.displayHeight));
        long += image.duration || 100000;
        image.close();
      }
      return { images, fps: (images.length / frameCount) * (1e6 / (long / images.length)), isCut: frameCount > MAX.frames };
    } catch { return null; } finally { decoder.close(); } // then the browser opens it as a normal picture
  }
  async function still(file) {
    const picture = await createImageBitmap(file);
    const pixels = pixelsOf(picture, picture.width, picture.height);
    picture.close();
    return pixels;
  }
  async function take(files) {
    const list = [...files].filter(({ type }) => type.startsWith('image/')).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    if (!list.length) return;
    says(both('Even kijken…', 'Having a look…'));
    try {
      const name = list[0].name.replace(/\.[^.]*$/, '').replace(/[_-]+/g, ' ').slice(0, MAX.name);
      const film = list.length === 1 ? await moving(list[0]) : null;
      const images = film?.images || (list.length === 1 ? [await still(list[0])] : await Promise.all(some(list.length, MAX.frames).map((i) => still(list[i]))));
      const [first] = images;
      const across = first.width / first.height;
      const isSheet = images.length === 1;
      const columns = isSheet && !isWide && across >= 1.9 && Math.abs(across - Math.round(across)) < 0.05 ? Math.round(across) : 1; // squares next to each other
      const note = film?.isCut || list.length > MAX.frames ? both(`Het waren er meer dan ${MAX.frames}. Er zijn er ${MAX.frames} uit gehaald, netjes verdeeld.`, `There were more than ${MAX.frames}. ${MAX.frames} were taken out, evenly.`)
        : !film && list.length === 1 && list[0].type === 'image/gif' && !window.ImageDecoder ? both('Deze browser ziet van een gif alleen het eerste beeldje. Losse plaatjes werken wel.', 'This browser only sees the first picture of a gif. Separate pictures do work.') : '';
      from = { name, images, isSheet, columns, rows: 1, order: null, clean: isWide ? 'none' : hasBack(first) ? 'edge' : 'none', size: 0, fps: film ? near(SPEEDS, film.fps) : images.length > 1 || columns > 1 ? 8 : 5, isFlipped: false, note };
      if (!isWide) last = from;
      build();
    } catch (problem) {
      console.warn(problem);
      welcome();
      says(both('Dit plaatje kan niet geopend worden. Een png, gif, webp of jpg werkt wel.', 'This picture cannot be opened. A png, gif, webp or jpg does work.'));
    }
  }
  const near = (list, value) => list.reduce((best, one) => (Math.abs(one - value) < Math.abs(best - value) ? one : best));

  // ---------- taking the background away ----------
  const isLike = (data, i, color) => Math.abs(data[i] - color[0]) + Math.abs(data[i + 1] - color[1]) + Math.abs(data[i + 2] - color[2]) <= 40;
  function backOf({ data, width, height }) { // the colour that most corners have, or null
    const corners = [0, width - 1, (height - 1) * width, height * width - 1].map((i) => [...data.subarray(i * 4, i * 4 + 4)]);
    return corners.find((color) => color[3] > 200 && corners.filter((other) => other[3] > 200 && isLike(other, 0, color)).length >= 3) || null;
  }
  const hasBack = (image) => Boolean(backOf(image));
  const cleaned = new WeakMap();
  function clean(image, how) {
    if (how === 'none') return image;
    if (!cleaned.has(image)) cleaned.set(image, {});
    const kept = cleaned.get(image);
    if (kept[how]) return kept[how];
    const { width, height } = image;
    const color = backOf(image) || [...image.data.subarray(0, 3)];
    const data = new Uint8ClampedArray(image.data);
    if (how === 'all') { for (let i = 0; i < data.length; i += 4) if (isLike(data, i, color)) data[i + 3] = 0; } else {
      const list = [];
      const add = (at) => { if (data[at * 4 + 3] && isLike(data, at * 4, color)) { data[at * 4 + 3] = 0; list.push(at); } };
      for (let x = 0; x < width; x += 1) { add(x); add((height - 1) * width + x); }
      for (let y = 0; y < height; y += 1) { add(y * width); add(y * width + width - 1); }
      while (list.length) {
        const at = list.pop();
        const x = at % width;
        if (x) add(at - 1);
        if (x < width - 1) add(at + 1);
        if (at >= width) add(at - width);
        if (at < width * (height - 1)) add(at + width);
      }
    }
    kept[how] = new ImageData(data, width, height);
    return kept[how];
  }

  // ---------- from a sheet to a small moving picture ----------
  // Every moment as a piece of an image. All of them have the same size, and smaller ones stand in the middle of the floor
  function cells() {
    const { images, columns, rows, isSheet, clean: how } = from;
    const all = images.map((image) => clean(image, how));
    if (isSheet) {
      const [w, h] = [Math.max(1, Math.floor(all[0].width / columns)), Math.max(1, Math.floor(all[0].height / rows))];
      return { w, h, list: Array.from({ length: columns * rows }, (_, i) => ({ image: all[0], x: (i % columns) * w, y: Math.floor(i / columns) * h, w, h, dx: 0, dy: 0 })) };
    }
    const [w, h] = [Math.max(...all.map((one) => one.width)), Math.max(...all.map((one) => one.height))];
    return { w, h, list: all.map((image) => ({ image, x: 0, y: 0, w: image.width, h: image.height, dx: Math.floor((w - image.width) / 2), dy: h - image.height })) };
  }
  // The part that is used in any of the moments, so somebody does not jump up and down, and the next animation gets the same size
  function boxOf({ w, h, list }) {
    let [left, top, right, bottom] = [w, h, -1, -1];
    for (const one of list) for (let y = 0; y < one.h; y += 1) {
      const row = (one.y + y) * one.image.width + one.x;
      for (let x = 0; x < one.w; x += 1) {
        if (one.image.data[(row + x) * 4 + 3] < 128) continue;
        left = Math.min(left, x + one.dx); right = Math.max(right, x + one.dx); top = Math.min(top, y + one.dy); bottom = Math.max(bottom, y + one.dy);
      }
    }
    return right < 0 ? null : { x: left, y: top, w: right - left + 1, h: bottom - top + 1 };
  }
  const isUsed = (one) => { for (let y = 0; y < one.h; y += 1) for (let x = 0; x < one.w; x += 1) if (one.image.data[((one.y + y) * one.image.width + one.x + x) * 4 + 3] >= 128) return true; return false; };
  function shrink(one, box, size) { // gives a list of colours as numbers, and -1 is nothing
    const high = isWide ? (size * 9) / 16 : size;
    const exact = isWide ? Math.max(size / box.w, high / box.h) : size / Math.max(box.w, box.h);
    const whole = Math.floor(exact);
    const by = !isWide && whole >= 1 && whole / exact >= 0.8 ? whole : exact; // pixels stay whole when that is nearly as big
    const left = (size - box.w * by) / 2;
    const top = isWide ? (high - box.h * by) / 2 : high - box.h * by;
    const { data, width } = one.image;
    const out = new Array(size * high).fill(-1);
    for (let oy = 0; oy < high; oy += 1) for (let ox = 0; ox < size; ox += 1) {
      const [fromX, toX, fromY, toY] = [(ox - left) / by, (ox + 1 - left) / by, (oy - top) / by, (oy + 1 - top) / by].map((n) => n + 1e-6);
      const isNear = by >= 1;
      const [x0, x1] = isNear ? [Math.floor((fromX + toX) / 2), Math.floor((fromX + toX) / 2)] : [Math.floor(fromX), Math.ceil(toX - 1e-5) - 1];
      const [y0, y1] = isNear ? [Math.floor((fromY + toY) / 2), Math.floor((fromY + toY) / 2)] : [Math.floor(fromY), Math.ceil(toY - 1e-5) - 1];
      const sum = [0, 0, 0, 0];
      let all = 0;
      for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) {
        all += 255;
        const [px, py] = [x + box.x - one.dx, y + box.y - one.dy];
        if (x < 0 || y < 0 || x >= box.w || y >= box.h || px < 0 || py < 0 || px >= one.w || py >= one.h) continue;
        const i = ((one.y + py) * width + one.x + px) * 4;
        const see = data[i + 3];
        sum[0] += data[i] * see; sum[1] += data[i + 1] * see; sum[2] += data[i + 2] * see; sum[3] += see;
      }
      if (sum[3] < all * 0.45 || !sum[3]) continue;
      const [r, g, b] = sum.map((part) => Math.min(255, Math.round(part / sum[3])));
      out[oy * size + (from.isFlipped ? size - 1 - ox : ox)] = (r << 16) | (g << 8) | b;
    }
    return out;
  }
  // At most 62 colours: the box with the biggest differences is cut in two, again and again
  const partsOf = (color) => [color >> 16, (color >> 8) & 255, color & 255];
  function palette(count) {
    if (count.size <= MAX.colors) return [...count.keys()].sort((a, b) => count.get(b) - count.get(a));
    const boxFor = (list) => {
      const spread = [0, 1, 2].map((n) => { let [low, high] = [255, 0]; for (const [parts] of list) { low = Math.min(low, parts[n]); high = Math.max(high, parts[n]); } return high - low; });
      const channel = spread.indexOf(Math.max(...spread));
      return { list, channel, much: spread[channel] * Math.sqrt(list.reduce((sum, [, many]) => sum + many, 0)) };
    };
    const boxes = [boxFor([...count].map(([color, many]) => [partsOf(color), many]))];
    while (boxes.length < MAX.colors) {
      const biggest = boxes.reduce((best, one) => (one.much > best.much ? one : best));
      if (!biggest.much) break;
      const { list, channel } = biggest;
      list.sort(([a], [b]) => a[channel] - b[channel]);
      const half = list.reduce((sum, [, many]) => sum + many, 0) / 2;
      let [at, sum] = [0, 0];
      while (at < list.length - 1 && sum < half) { sum += list[at][1]; at += 1; }
      at = Math.max(1, at);
      boxes.splice(boxes.indexOf(biggest), 1, boxFor(list.slice(0, at)), boxFor(list.slice(at)));
    }
    return boxes.map(({ list }) => { const all = list.reduce((sum, [, many]) => sum + many, 0); const [r, g, b] = [0, 1, 2].map((n) => Math.round(list.reduce((sum, [parts, many]) => sum + parts[n] * many, 0) / all)); return (r << 16) | (g << 8) | b; });
  }
  function convert(id = 1) {
    const all = cells();
    const chosen = (from.order || all.list.map((_, i) => i)).filter((i) => all.list[i]);
    const box = isWide ? { x: 0, y: 0, w: all.w, h: all.h } : from.box ||= boxOf(all);
    if (!chosen.length || !box) return null;
    if (!from.size) { const most = Math.max(box.w, box.h); from.size = isWide ? 192 : most <= 16 ? 16 : most <= 40 ? 32 : 64; }
    const frames = chosen.slice(0, MAX.frames).map((i) => shrink(all.list[i], box, from.size));
    const count = new Map();
    for (const frame of frames) for (const one of frame) if (one >= 0) count.set(one, (count.get(one) || 0) + 1);
    if (!count.size) return null;
    const colors = palette(count);
    const parts = colors.map(partsOf);
    const known = new Map([[-1, '.'], ...colors.map((color, i) => [color, LETTERS[i]])]);
    const letter = (color) => {
      if (!known.has(color)) {
        const mine = partsOf(color);
        let [best, away] = [0, Infinity];
        parts.forEach((other, i) => { const far = (other[0] - mine[0]) ** 2 + (other[1] - mine[1]) ** 2 + (other[2] - mine[2]) ** 2; if (far < away) [best, away] = [i, far]; });
        known.set(color, LETTERS[best]);
      }
      return known.get(color);
    };
    return { id, name: from.name, size: from.size, colors: colors.map((color) => `#${color.toString(16).padStart(6, '0')}`), frames: frames.map((frame) => frame.map(letter).join('')), ...(isWide && { wide: true }), ...(from.fps !== 5 && { fps: from.fps }) };
  }

  // ---------- the window ----------
  const row = (className, ...all) => { const one = el('div', className); one.append(...all); return one; };
  const status = el('p', 'maker-hint import-says');
  status.setAttribute('role', 'status');
  const says = (html) => { status.innerHTML = html; };
  const title = () => { const one = el('h2', '', isWide ? both('Een achtergrond openen', 'Open a background') : both('Een plaatje of animatie openen', 'Open a picture or animation')); one.id = 'import-title'; return one; };
  const stop = () => button(both('Toch niet', 'Never mind'), '', () => dialog.close());
  const rights = () => el('p', 'maker-hint', both('Gebruik alleen plaatjes die je zelf hebt gemaakt, of waarvan je weet dat het mag.', 'Only use pictures you made yourself, or that you know you may use.'));
  function welcome() {
    result = null;
    says('');
    dialog.classList.remove('is-open');
    const again = last && !isWide ? [button(`↩ ${both('Nog een animatie uit hetzelfde vel', 'Another animation from the same sheet')}`, 'maker-row', () => { from = { ...last, order: [] }; build(); })] : [];
    dialog.replaceChildren(title(), el('p', '', isWide ? both('Een plaatje dat liggend is past het best.', 'A picture that is wider than it is high fits best.')
      : both('Dit kan een gewoon plaatje zijn, een bewegende gif, een paar plaatjes tegelijk, of een vel waar alle beeldjes van een animatie naast elkaar op staan.', 'This can be a normal picture, a moving gif, a few pictures at once, or a sheet with all the pictures of an animation next to each other.')),
    button(`📂 ${both('Kies van je apparaat', 'Choose from your device')}`, 'pixel-button', () => input.click()), ...again, rights(), status, stop());
  }
  let timer = 0;
  function soon() { clearTimeout(timer); timer = setTimeout(work, 60); }
  const preview = el('canvas', 'import-preview');
  preview.setAttribute('role', 'img');
  const use = button(both('Gebruiken', 'Use it'), 'pixel-button', () => {
    const list = pics();
    made = Math.max(0, ...list.map((one) => one.id)) + 1;
    change([...list, Plaatjes.clean([{ ...result, id: made }])[0]]);
    dialog.close();
  });
  function work() {
    result = from && convert();
    const isBig = result && Plaatjes.room(pics()) < result.frames.length * result.frames[0].length;
    use.disabled = !result || isBig;
    preview.setAttribute('aria-label', say(['Zo wordt het', 'This is what it becomes']));
    if (result) { preview.width = result.size; preview.height = Plaatjes.high(result); }
    says(isBig ? both('Er is geen plek meer voor zoveel pixels in deze game. Kies grotere pixels, of minder beeldjes.', 'There is no room for so many pixels in this game any more. Choose bigger pixels, or fewer pictures.')
      : !result ? (from.isSheet && from.order && !from.order.length ? both('Klik de beeldjes aan, in de goede volgorde.', 'Click the pictures, in the right order.') : both('Hier blijft niks van over. Haal de achtergrond eens niet weg.', 'Nothing is left of this. Try not to remove the background.'))
        : from.order?.length > MAX.frames ? both(`Alleen de eerste ${MAX.frames} doen mee.`, `Only the first ${MAX.frames} are used.`) : from.note);
  }
  function play() {
    if (!dialog.open) return;
    requestAnimationFrame(play);
    if (!result) return;
    const c = preview.getContext('2d');
    c.clearRect(0, 0, preview.width, preview.height);
    c.drawImage(Plaatjes.canvas(result, performance.now() / 1000), 0, 0);
  }
  const sheet = el('canvas', 'import-sheet');
  function showSheet() {
    const [image] = from.images.map((one) => clean(one, from.clean));
    const wide = Math.min(1400, Math.max(500, image.width));
    const by = wide / image.width;
    sheet.width = wide;
    sheet.height = Math.max(1, Math.round(image.height * by));
    const c = sheet.getContext('2d');
    for (let y = 0; y < sheet.height; y += 12) for (let x = 0; x < wide; x += 12) { c.fillStyle = (x + y) / 12 & 1 ? '#d9d2e6' : '#f6f3fb'; c.fillRect(x, y, 12, 12); }
    const small = el('canvas');
    small.width = image.width;
    small.height = image.height;
    small.getContext('2d').putImageData(image, 0, 0);
    c.imageSmoothingEnabled = by < 1;
    c.drawImage(small, 0, 0, wide, sheet.height);
    if (!from.order) return;
    const [w, h] = [Math.floor(image.width / from.columns) * by, Math.floor(image.height / from.rows) * by];
    c.lineWidth = 2;
    for (let i = 0; i < from.columns * from.rows; i += 1) {
      const [x, y] = [(i % from.columns) * w, Math.floor(i / from.columns) * h];
      c.strokeStyle = '#1c1230';
      c.strokeRect(x + 1, y + 1, w - 2, h - 2);
      const places = from.order.map((one, n) => (one === i ? n + 1 : 0)).filter(Boolean);
      if (!places.length) continue;
      c.fillStyle = '#c4cd2655';
      c.fillRect(x, y, w, h);
      const size = Math.max(14, Math.min(34, h * 0.35));
      c.font = `600 ${size}px "Pixelify Sans", monospace`;
      c.textBaseline = 'top';
      c.lineWidth = 5;
      c.strokeText(places.join(' '), x + 6, y + 4);
      c.fillStyle = '#fff';
      c.fillText(places.join(' '), x + 6, y + 4);
      c.lineWidth = 2;
    }
  }
  sheet.addEventListener('click', (event) => {
    if (!from.order) return;
    const box = sheet.getBoundingClientRect();
    const [x, y] = [Math.floor(((event.clientX - box.left) / box.width) * from.columns), Math.floor(((event.clientY - box.top) / box.height) * from.rows)];
    const i = Math.min(from.rows - 1, Math.max(0, y)) * from.columns + Math.min(from.columns - 1, Math.max(0, x));
    from.order = from.order.includes(i) ? from.order.filter((one) => one !== i) : [...from.order, i];
    showSheet();
    soon();
  });
  const isCut = () => from.isSheet && from.columns * from.rows > 1;
  const filled = (list) => { const all = cells().list; return list.filter((i) => isUsed(all[i])); }; // the empty places at the end of a row do not count
  const everything = () => filled(Array.from({ length: from.columns * from.rows }, (_, i) => i));
  function build() {
    dialog.classList.add('is-open');
    if (isCut() && !from.order) from.order = from.rows > 1 ? filled(Array.from({ length: from.columns }, (_, i) => i)) : everything();
    if (!isCut()) from.order = null;
    const field = (nl, en, one) => { const label = el('label', 'maker-field-one', `<span>${both(nl, en)}</span>`); label.append(one); return label; };
    const select = (options, value, work_) => { const one = el('select'); for (const [key, text] of options) one.add(new Option(text, key, false, String(key) === String(value))); one.addEventListener('change', () => work_(one.value)); return one; };
    const number = (key) => {
      const one = el('input');
      Object.assign(one, { type: 'number', min: 1, max: 40, value: from[key] });
      one.addEventListener('change', () => { from[key] = Math.max(1, Math.min(40, Math.round(Number(one.value)) || 1)); Object.assign(from, { order: null, box: null, size: 0 }); build(); });
      return one;
    };
    const side = row('import-side');
    if (from.isSheet && !isWide) {
      side.append(el('p', '', both('Staan er meer beeldjes op? Vul in hoeveel.', 'Are there more pictures on it? Fill in how many.')), row('import-two', field('Naast elkaar', 'Next to each other', number('columns')), field('Onder elkaar', 'Below each other', number('rows'))));
      if (from.order) {
        const rows = Array.from({ length: Math.min(12, from.rows) }, (_, n) => button(both(`Rij ${n + 1}`, `Row ${n + 1}`), '', () => { from.order = filled(Array.from({ length: from.columns }, (_unused, i) => n * from.columns + i)); showSheet(); soon(); }));
        side.append(el('p', '', both('Klik aan wat meedoet, in de goede volgorde.', 'Click what is used, in the right order.')), row('pic-row', ...(from.rows > 1 ? rows : []), button(both('Alles', 'All'), '', () => { from.order = everything(); showSheet(); soon(); }), button(both('Niks', 'None'), '', () => { from.order = []; showSheet(); soon(); })));
      }
    }
    if (!isWide) {
      side.append(field('Achtergrond', 'Background', select(Object.entries(PAINTS).map(([key, words]) => [key, say(words)]), from.clean, (value) => { Object.assign(from, { clean: value, box: null }); showSheet(); soon(); })));
    }
    work();
    const sizes = isWide ? [[96, ['Grote pixels', 'Big pixels']], [192, ['Kleine pixels', 'Small pixels']]] : [[16, ['Grote pixels', 'Big pixels']], [32, ['Kleine pixels', 'Small pixels']], [64, ['Heel kleine pixels', 'Very small pixels']]];
    side.append(field('Pixels', 'Pixels', select(sizes.map(([size, words]) => [size, say(words)]), from.size, (value) => { from.size = Number(value); soon(); })));
    if (from.order || from.images.length > 1) side.append(field('Snelheid', 'Speed', select([[3, say(['Langzaam', 'Slow'])], [5, say(['Gewoon', 'Normal'])], [8, say(['Snel', 'Fast'])], [12, say(['Heel snel', 'Very fast'])]], from.fps, (value) => { from.fps = Number(value); soon(); })));
    const flip = el('input');
    Object.assign(flip, { type: 'checkbox', checked: from.isFlipped });
    flip.addEventListener('change', () => { from.isFlipped = flip.checked; soon(); });
    const flipped = el('label', 'maker-field-one is-yes', `<span>${both('Spiegelen', 'Mirror')}</span>`);
    flipped.prepend(flip);
    side.append(flipped, row('import-result', preview), status);
    dialog.replaceChildren(title(), row('import-board', sheet), side, row('pic-row pic-foot', use, button(`📂 ${both('Iets anders openen', 'Open something else')}`, '', () => input.click()), stop()));
    showSheet();
  }
  input.addEventListener('change', () => { take(input.files); input.value = ''; });
  dialog.addEventListener('drop', (event) => { event.preventDefault(); event.stopPropagation(); take(event.dataTransfer.files); });

  function open(wide = false) {
    if (pics().length >= MAX.pics || (wide && pics().filter((one) => one.wide).length >= MAX.wide)) return Promise.resolve(null);
    isWide = wide;
    from = made = null;
    welcome();
    return new Promise((resolve) => {
      dialog.onclose = () => { clearTimeout(timer); resolve(made); };
      dialog.showModal();
      play();
    });
  }
  dialog.append(input);
  const field = el('div'); // the input stays in the page while the window changes
  field.hidden = true;
  field.append(input);
  return { dialog, field, open, take, now: () => ({ from, result }) };
};
