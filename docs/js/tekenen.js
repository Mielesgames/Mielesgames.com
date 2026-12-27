// Draw a part of your avatar yourself, in the fitting room (js/avatar-editor.js). And the window that asks what to do with the
// drawings in an avatar of somebody else.
//
//   Tekenen.open({avatar, part, one, done})   one: the drawing to change, or null for a new one
//   Tekenen.open({avatar, done})              the whole avatar on one sheet, with a box for every part
//   Tekenen.open({avatar, isNew: true, done}) the same, for a new avatar: always empty. What was not finished becomes a sketch
//                                             done([{id, parts}], moves) after saving. moves: the ones that were chosen here,
//                                             like {walk: 'ninja'}
//   Tekenen.open({avatar, sketch, done})      goes on with a sketch, see Tekenen.sketches: {list, look, picture, add, remove, isNew, shelve}
//   await Tekenen.buy(avatar, drawings)       'with', 'without' or null. With: they are paid and saved
//
// Drawings are in Avatar.drawings (js/avatar.js). A new one costs Miebux when you are done, changing it is free. What you did
// not finish stays in this browser: by itself (one for every kind of part), or as a sketch, when the visitor chooses that. The
// event 'schets' says that the sketches changed. Only you and your friends of /vrienden see your drawings: others see an ordinary part (js/tekeningen.js).
window.Tekenen = (function () {
  const { SIZE, KINDS, BODIES, MAX_SIZE } = Avatar.drawings;
  const DRAFT = 'tekenconcept-'; // and the kind of part, heel for a whole avatar, or nieuw for a new one
  const SKETCH = 'tekenschets-'; // and its id
  const MAX_SKETCHES = 10;
  const FLIP = 'tekenen-gespiegeld'; // what you chose the last time
  const MOST_STEPS = 30; // to undo
  const LINE = '#000000';
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const both = (nl, en) => `<span lang="nl">${nl}</span><span lang="en">${en}</span>`;
  const isDutch = () => document.documentElement.lang !== 'en';

  // The shape to draw over, for every body type: [middle x, middle y, half the width, half the height]. The first one is behind
  const SHAPES = {
    head: { normal: [[150, 142, 71, 95]], big: [[150, 134, 100, 103]], small: [[150, 160, 64, 77]] },
    torso: { normal: [[150, 157, 50, 113]], big: [[150, 158, 92, 113]], small: [[150, 182, 50, 88]] },
    arm: { normal: [[150, 145, 22, 108], [150, 264, 21, 21]], big: [[150, 143, 34, 106], [150, 258, 29, 28]], small: [[150, 118, 22, 81], [150, 204, 20, 20]] },
    leg: { normal: [[150, 145, 22, 108], [159, 261, 31, 18]], big: [[150, 145, 34, 108], [164, 260, 44, 21]], small: [[150, 113, 25, 76], [160, 196, 31, 17]] },
  };
  const SECOND = { arm: '#eecf98', leg: '#855c14' }; // hand and shoe
  const NAMES = { head: ['Hoofd', 'Head'], torso: ['Romp', 'Torso'], arm: ['Arm', 'Arm'], leg: ['Been', 'Leg'] };
  // The sheet of a whole avatar: where every part is, [column, row], in the shape of an avatar. When left and right are the same,
  // both places show the same box: what you draw in one, you see in the other
  const SHEET = { head: [1, 0], rightArm: [0, 1], torso: [1, 1], leftArm: [2, 1], rightLeg: [0.5, 2], leftLeg: [1.5, 2] };
  const APART = { rightArm: ['Rechterarm', 'Right arm'], leftArm: ['Linkerarm', 'Left arm'], rightLeg: ['Rechterbeen', 'Right leg'], leftLeg: ['Linkerbeen', 'Left leg'] };
  const COLORS = [...new Set([LINE, '#ffffff', ...Avatar.COLORS, '#eecf98', '#d8a777', '#8a5530', '#f7a8b8', '#6ec6ff', '#ffe98a'])];
  const TOOLS = { pen: ['Potlood', 'Pencil'], gum: ['Gum', 'Eraser'], fill: ['Vullen', 'Fill'], pick: ['Kleur pakken', 'Pick colour'] };

  const store = {
    get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
    set(key, value) { try { if (value) localStorage.setItem(key, JSON.stringify(value)); else localStorage.removeItem(key); return true; } catch { return false; } },
  };
  const newId = () => [...crypto.getRandomValues(new Uint8Array(8))].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  const coins = (amount) => `${window.Miebux?.coin || ''} ${amount}`;

  let dialog = null;
  // What is being drawn: { avatar, moves, playing, start, isSheet, isPair, isFlipped, twos, boxes, zoom, done, body, tool, color, wide, isMirror, isGuide, steps, undone }
  // A box: { part, parts, kind, one, art, ctx, isEmpty, isChanged }. Without a sheet there is one box
  // isFlipped: left is right the other way around. A drawing cannot do that by itself, so the flipped one is a drawing too, and
  // free. twos: the flipped ones that are there already, for every kind
  let now = null;
  const isFlip = (box, part) => now.isFlipped && part !== box.part;
  function flipped(art, canvas = document.createElement('canvas')) {
    canvas.width = canvas.height = SIZE;
    const paper = canvas.getContext('2d');
    paper.setTransform(-1, 0, 0, 1, SIZE, 0);
    paper.drawImage(art, 0, 0);
    return canvas;
  }
  const $ = (name) => dialog.querySelector(`[data-is="${name}"]`);

  // ---------- drawing ----------
  const look1 = (box) => ({ box, image: box.ctx.getImageData(0, 0, SIZE, SIZE), isEmpty: box.isEmpty, isChanged: box.isChanged });
  function step(boxes) { // before something changes
    now.steps.push(boxes.map(look1));
    if (now.steps.length > MOST_STEPS) now.steps.shift();
    now.undone = [];
    for (const box of boxes) box.isChanged = true;
  }
  function back(from, to) {
    const old = now[from].pop();
    if (!old) return;
    now[to].push(old.map(({ box }) => look1(box)));
    for (const { box, image, isEmpty, isChanged } of old) {
      box.ctx.putImageData(image, 0, 0);
      Object.assign(box, { isEmpty, isChanged });
    }
    changed();
  }
  function line({ ctx }, a, b) {
    ctx.save();
    ctx.globalCompositeOperation = now.tool === 'gum' ? 'destination-out' : 'source-over';
    ctx.strokeStyle = now.color;
    ctx.lineWidth = now.wide;
    ctx.lineCap = 'round';
    for (const side of now.isMirror ? [1, -1] : [1]) {
      const x = (point) => (side === 1 ? point.x : SIZE - point.x);
      ctx.beginPath();
      ctx.moveTo(x(a), a.y);
      ctx.lineTo(x(b), b.y + 0.01); // a dot is a line too
      ctx.stroke();
    }
    ctx.restore();
  }
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

  // False: there is a hole in the line, and it would fill everything
  function fill(box, { x, y }) {
    const { ctx } = box;
    const image = ctx.getImageData(0, 0, SIZE, SIZE);
    const { data } = image;
    const start = Math.floor(y) * SIZE + Math.floor(x);
    const [r, g, b, a] = data.slice(start * 4, start * 4 + 4);
    const isEmpty = a < 128;
    const fits = (i) => (isEmpty ? data[i * 4 + 3] < 128 : data[i * 4 + 3] >= 128 && Math.abs(data[i * 4] - r) + Math.abs(data[i * 4 + 1] - g) + Math.abs(data[i * 4 + 2] - b) < 90);
    const inside = new Uint8Array(SIZE * SIZE);
    const todo = [start];
    inside[start] = 1;
    let isOpen = false;
    while (todo.length) {
      const i = todo.pop();
      const column = i % SIZE;
      if (column === 0 || column === SIZE - 1 || i < SIZE || i >= SIZE * (SIZE - 1)) isOpen = true;
      for (const next of [column > 0 && i - 1, column < SIZE - 1 && i + 1, i - SIZE, i + SIZE]) {
        if (next === false || next < 0 || next >= inside.length || inside[next] || !fits(next)) continue;
        inside[next] = 1;
        todo.push(next);
      }
    }
    if (isOpen && isEmpty) return false;
    step([box]);
    const color = rgb(now.color);
    for (let i = 0; i < inside.length; i += 1) {
      const at = i * 4;
      const isEdge = !inside[i] && (inside[i - 1] || inside[i + 1] || inside[i - SIZE] || inside[i + SIZE]);
      if (!inside[i] && !isEdge) continue;
      const alpha = data[at + 3] / 255;
      if (inside[i] && !isEmpty) for (let c = 0; c < 3; c += 1) data[at + c] = color[c];
      else if (isEmpty) { // behind what is there, so no light edge stays next to the line
        for (let c = 0; c < 3; c += 1) data[at + c] = data[at + c] * alpha + color[c] * (1 - alpha);
        data[at + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    return true;
  }
  function shapes({ kind }, draw) {
    for (const [i, [x, y, wide, high]] of SHAPES[kind][now.body].entries()) {
      const path = new Path2D();
      path.ellipse(x, y, wide, high, 0, 0, Math.PI * 2);
      draw(path, i);
    }
  }
  const inView = () => (now.zoom ? [now.zoom] : now.boxes);
  // Every place on the paper. How many there are next to each other: across()
  const places = () => (now.zoom || !now.isSheet ? inView().map((box) => ({ box, part: box.part, column: 0, row: 0 }))
    : now.boxes.flatMap((box) => box.parts.map((part) => ({ box, part, column: SHEET[part][0], row: SHEET[part][1] }))));
  const across = () => (now.zoom || !now.isSheet ? 1 : 3);
  function fillShape() { // under what is there already
    const boxes = inView();
    step(boxes);
    for (const box of boxes) {
      const under = document.createElement('canvas');
      under.width = under.height = SIZE;
      const paper = under.getContext('2d');
      paper.lineWidth = 6;
      paper.strokeStyle = LINE;
      shapes(box, (path, i) => {
        paper.fillStyle = i ? SECOND[box.kind] : now.color === LINE ? '#8e44ad' : now.color;
        paper.fill(path);
        paper.stroke(path);
      });
      box.ctx.save();
      box.ctx.globalCompositeOperation = 'destination-over';
      box.ctx.drawImage(under, 0, 0);
      box.ctx.restore();
    }
    changed();
  }

  // ---------- what you see ----------
  // On a sheet an empty box is a part you do not draw: the avatar keeps what it has there
  const draft = (isAll = !now.isSheet) => {
    const pictures = {};
    for (const box of now.boxes) if (isAll || !box.isEmpty) for (const part of box.parts) pictures[part] = isFlip(box, part) ? (box.other ||= flipped(box.art)) : box.art;
    return { pictures, body: now.body };
  };
  let layers = [];
  let frames = []; // where a drawing goes. Not always where the part is that the avatar has there now
  let isDirty = false;
  async function look() { // where everything is now
    const { avatar } = now;
    const bare = { ...avatar, hat: undefined };
    const [parts, drawn] = await Promise.all([Avatar.layers(bare, draft()), Avatar.layers(bare, draft(true))]);
    if (!now) return;
    layers = parts;
    frames = drawn;
    paint();
  }
  function paint() {
    const view = $('view');
    const screen = view.getContext('2d');
    for (const box of now.boxes) if (box.other) flipped(box.art, box.other);
    const isAll = across() > 1;
    const wide = isAll ? 440 : SIZE * 2;
    if (view.width !== wide * across()) view.width = view.height = wide * across();
    screen.setTransform(1, 0, 0, 1, 0, 0);
    screen.clearRect(0, 0, view.width, view.height);
    if (isAll) { // around the boxes there is no paper
      screen.fillStyle = '#2e1f51';
      screen.fillRect(0, 0, view.width, view.height);
    }
    for (const { box, part, column, row } of places()) {
      const left = column * wide;
      const top = row * wide;
      screen.save();
      screen.beginPath();
      screen.rect(left, top, wide, wide);
      screen.clip();
      if (isAll) screen.clearRect(left, top, wide, wide);
      const mine = frames.find((layer) => layer.part === part);
      if (now.isGuide && mine) {
        const scale = wide / mine.size;
        // What is around it, where it is on the avatar, so your lines can join. On the whole sheet only what you drew yourself
        screen.setTransform(scale, 0, 0, scale, left - mine.x * scale, top - mine.y * scale);
        screen.globalAlpha = isAll ? 0.3 : 0.22;
        for (const layer of layers) {
          if (layer.part === part) continue;
          const isDrawn = now.boxes.some((other) => !other.isEmpty && other.parts.includes(layer.part));
          const { picture, x, y, size } = (isDrawn && frames.find((one) => one.part === layer.part)) || layer;
          if (isDrawn || !isAll) screen.drawImage(picture, x, y, size, size);
        }
        screen.globalAlpha = 1;
        const side = isFlip(box, part) ? -1 : 1;
        screen.setTransform((wide / SIZE) * side, 0, 0, wide / SIZE, side < 0 ? left + wide : left, top);
        screen.lineWidth = 2;
        screen.setLineDash([7, 6]);
        screen.strokeStyle = '#7a5cc0';
        shapes(box, (path) => screen.stroke(path));
        screen.setLineDash([]);
        screen.setTransform(wide / SIZE, 0, 0, wide / SIZE, left, top);
        if (box.kind !== 'torso') { // the joint: here it turns
          screen.beginPath();
          screen.arc(((mine.pivot[0] - mine.x) / mine.size) * SIZE, ((mine.pivot[1] - mine.y) / mine.size) * SIZE, 6, 0, Math.PI * 2);
          screen.strokeStyle = '#e0532b';
          screen.stroke();
        }
      }
      screen.setTransform(1, 0, 0, 1, 0, 0);
      screen.drawImage((isFlip(box, part) && box.other) || box.art, left, top, wide, wide);
      if (isAll) {
        screen.strokeStyle = '#1a1130';
        screen.lineWidth = 6;
        screen.strokeRect(left, top, wide, wide);
        screen.fillStyle = '#4a3580';
        screen.font = '600 26px "Pixelify Sans", monospace';
        screen.fillText((APART[part] || NAMES[box.kind])[isDutch() ? 0 : 1], left + 16, top + 36);
      }
      screen.restore();
    }
  }
  const nameOf = ({ part, parts, kind }) => (now.isSheet && parts.length === 1 && APART[part]) || (now.isSheet && { arm: ['Armen', 'Arms'], leg: ['Benen', 'Legs'] }[kind]) || NAMES[kind];
  // How small the avatar next to the paper is, so the move fits
  const ZOOMS = { idle: 0.8, walk: 0.8, jump: 0.68, win: 0.66 };
  let zoom = 0.8;
  function show(time) {
    if (!now) return;
    requestAnimationFrame(show);
    if (isDirty) {
      isDirty = false;
      paint();
    }
    const small = $('small');
    const [kind, seconds] = now.line.at(Math.max(0, time - now.start) / 1000);
    zoom += ((now.playing ? ZOOMS[kind] || 0.58 : 0.58) - zoom) * 0.3;
    // Who does not want things to move sees one moment of it
    Bewegen.paint(small, layers, Bewegen.pose(now.avatar, kind, isCalm ? Bewegen.TIMES[kind][0] * 0.3 : seconds), 1.4, zoom, small.width / 2, 318);
  }
  // ---------- how it moves ----------
  const cleanMoves = (moves) => Object.fromEntries(Object.entries(moves || {}).filter(([kind, id]) => Avatar.MOVES[kind]?.some((move) => move.id === id) && !Koopwaar.isLocked(kind, id))); // not what is still in the shop
  function play(kind) { // '' for all of them in a row
    now.playing = kind;
    now.line = Bewegen.after(kind ? [kind] : Object.keys(Bewegen.KINDS));
    now.start = performance.now();
    const say = (words) => words[isDutch() ? 0 : 1];
    $('kind').innerHTML = [...Object.entries(Bewegen.KINDS), ['', ['Alles achter elkaar', 'All in a row']]].map(([id, name]) => `<option value="${id}">${say(name)}</option>`).join('');
    $('kind').value = kind;
    $('move').hidden = !kind;
    if (!kind) return;
    $('move').innerHTML = Avatar.MOVES[kind].filter(({ id }) => id === now.avatar.moves[kind] || !Koopwaar.isLocked(kind, id)).map(({ id, name }) => `<option value="${id}">${say(name)}</option>`).join('');
    $('move').value = now.avatar.moves[kind];
  }

  let keepTimer;
  function changed() {
    isDirty = true;
    $('undo').disabled = !now.steps.length;
    $('redo').disabled = !now.undone.length;
    if (now.isSheet) {
      const were = now.boxes.map(({ isEmpty }) => isEmpty).join();
      for (const box of now.boxes) box.isEmpty = amount(box) < 150;
      if (were !== now.boxes.map(({ isEmpty }) => isEmpty).join()) look(); // the avatar next to it
      showPrice();
    }
    clearTimeout(keepTimer);
    keepTimer = setTimeout(keep, 700);
  }
  function amount({ ctx }) { // how many dots are drawn
    const { data } = ctx.getImageData(0, 0, SIZE, SIZE);
    let count = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 128) count += 1;
    return count;
  }
  const draftKey = () => (now.sketch ? SKETCH + now.sketch : DRAFT + (now.isNew ? 'nieuw' : now.isSheet ? 'heel' : now.boxes[0].kind));
  // What you have now, to go on with later. Null: nothing changed
  function draftOf() {
    const { body, isPair, isFlipped, boxes, isSheet, steps, moves } = now;
    const mine = isSheet ? boxes.filter(({ isChanged }) => isChanged) : steps.length || now.isKept ? boxes : [];
    if (!mine.length) return null;
    const all = mine.map((box) => ({ part: box.part, id: box.one?.id || null, png: box.art.toDataURL('image/png') }));
    return { ...(isSheet ? { boxes: all } : all[0]), body, isPair, isFlipped, moves, ...(isSheet && !now.isNew ? { isEdit: true, on: JSON.stringify(now.worn) } : {}), ...(now.sketch ? { sketch: now.sketch, changed: Date.now() } : {}) };
  }
  function keep() {
    clearTimeout(keepTimer);
    if (!now?.steps.length && !now?.isKept) return;
    const mine = draftOf();
    if (mine || !now.sketch) store.set(draftKey(), mine);
  }

  // ---------- sketches: drawings for later, when you have more Miebux or more time ----------
  const sketchesChanged = () => dispatchEvent(new Event('schets'));
  const sketches = {
    list() {
      const all = [];
      try {
        for (const key of Object.keys(localStorage)) if (key.startsWith(SKETCH)) all.push(store.get(key));
      } catch { /* no storage, no sketches */ }
      return all.filter((one) => one?.sketch && (one.png || one.boxes?.length)).sort((a, b) => b.changed - a.changed);
    },
    remove(sketch) {
      store.set(SKETCH + sketch, null);
      sketchesChanged();
    },
    // A sketch from a file. False: there is no room for it
    add(input) {
      const id = newId();
      if (sketches.list().length >= MAX_SKETCHES || !store.set(SKETCH + id, { ...input, sketch: id, changed: Date.now() })) return false;
      sketchesChanged();
      return true;
    },
    // For a new avatar, or for the one you are wearing now?
    isNew: (one) => Boolean(one.boxes) && !one.isEdit && one.boxes.every(({ id }) => !id),
    // A whole avatar that was not finished becomes a sketch, so the next sheet is empty. False: there is no room for it
    shelve() {
      return ['nieuw', 'heel'].every((name) => {
        const draft = store.get(DRAFT + name);
        if (!draft?.boxes?.length || !sketches.isNew(draft)) return true; // changes to an avatar stay with that avatar
        if (!sketches.add(draft)) return false;
        store.set(DRAFT + name, null);
        return true;
      });
    },
    // What it looks like on this avatar: {avatar, parts}, with the moves that belong to it
    async look(one, wearer) {
      const pictures = {};
      await Promise.all((one.boxes || [one]).map(async ({ part, png }) => {
        const box = makeBox(part, []);
        await load(box, png);
        if (amount(box) < 150) return;
        for (const other of one.isPair ? partsOf(KINDS[part]) : [part]) pictures[other] = one.isFlipped && other !== part ? flipped(box.art) : box.art;
      }));
      const avatar = { ...wearer, hat: undefined, moves: { ...wearer.moves, ...cleanMoves(one.moves) } };
      return { avatar, parts: await Avatar.layers(avatar, { pictures, body: one.body }) };
    },
    async picture(one, wearer) {
      const { parts } = await sketches.look(one, wearer);
      const canvas = document.createElement('canvas');
      canvas.width = 100;
      canvas.height = 200;
      const paper = canvas.getContext('2d');
      paper.setTransform(0.68, 0, 0, 0.68, 50 - 65 * 0.68, 14);
      Avatar.paint(paper, parts);
      return canvas;
    },
  };
  function later() {
    if (!now.boxes.some((box) => amount(box) >= 150)) return tell(both('Er staat nog bijna niks. Teken eerst iets.', 'There is almost nothing yet. Draw something first.'), true);
    if (!now.sketch && sketches.list().length >= MAX_SKETCHES) return tell(both(`Je hebt al ${MAX_SKETCHES} schetsen. Maak er eerst een af, of gooi er een weg.`, `You already have ${MAX_SKETCHES} sketches. Finish one first, or throw one away.`), true);
    const old = draftKey();
    const isNew = !now.sketch;
    now.sketch ||= newId();
    const mine = draftOf();
    const isSaved = mine && store.set(draftKey(), mine);
    if (!isSaved) {
      if (isNew) now.sketch = null;
      return tell(mine ? noRoom() : both('Je hebt nog niks veranderd.', 'You did not change anything yet.'), true);
    }
    clearTimeout(keepTimer);
    if (isNew) store.set(old, null);
    now = null;
    dialog.close();
    sketchesChanged();
  }
  // What is new costs Miebux, what you had already does not
  const fresh = () => now.boxes.filter((box) => !box.one && !box.isEmpty && !twinOf(box));
  // Left that is exactly like right, or right the other way around: you do not pay for it again
  function twinOf(box) {
    const other = now.boxes.find((one) => one.kind === box.kind && one !== box && /^right/.test(one.part) && !one.isEmpty);
    if (!other) return null;
    const png = box.art.toDataURL();
    if (other.art.toDataURL() === png) return { box: other, isSame: true };
    return flipped(other.art).toDataURL() === png ? { box: other, isSame: false } : null;
  }
  function showPrice() {
    const price = (now.isSheet ? fresh().length : now.boxes[0].one ? 0 : 1) * (window.Miebux?.PRICES.draw ?? 0);
    $('done').innerHTML = price ? `<span>${both('Klaar', 'Done')} ${coins(price)}</span>` : both('Bewaren', 'Save');
  }
  function tell(html, isBad = false) {
    $('status').innerHTML = html;
    $('status').classList.toggle('bad', isBad);
  }
  function mark() {
    for (const button of dialog.querySelectorAll('[data-tool]')) button.setAttribute('aria-pressed', button.dataset.tool === now.tool);
    for (const button of dialog.querySelectorAll('[data-body]')) button.setAttribute('aria-pressed', button.dataset.body === now.body);
    for (const button of dialog.querySelectorAll('[data-color]')) button.setAttribute('aria-pressed', button.dataset.color === now.color);
    $('mirror').setAttribute('aria-pressed', now.isMirror);
    $('guide').setAttribute('aria-pressed', now.isGuide);
    $('flip-field').hidden = $('pair-field').hidden || !now.isPair;
    $('flip').checked = now.isFlipped;
    for (const button of $('zoom').children) button.setAttribute('aria-pressed', (button.dataset.zoom || null) === (now.zoom?.part || null));
    $('own').value = now.color;
    $('own').parentElement.classList.toggle('is-on', !COLORS.includes(now.color));
    $('dot').style.cssText = `width:${now.wide}px;height:${now.wide}px;background:${now.tool === 'gum' ? 'transparent' : now.color}`;
    $('view').dataset.tool = now.tool;
  }

  function build() {
    dialog = document.createElement('dialog');
    dialog.className = 'tekenen';
    dialog.setAttribute('aria-labelledby', 'tekenen-title');
    dialog.innerHTML = `
      <div class="tekenen-top">
        <h2 id="tekenen-title" data-is="title"></h2>
        <button type="button" class="window-close" data-is="close">${both('Sluiten', 'Close')}</button>
      </div>
      <div class="tekenen-middle">
        <div class="tekenen-zoom" data-is="zoom" role="group" aria-label="Zoom"></div>
        <div class="tekenen-paper"><canvas data-is="view"></canvas></div>
      </div>
      <div class="tekenen-side">
        <canvas data-is="small" width="260" height="360" aria-hidden="true"></canvas>
        <div>
          <h3>${both('Lichaamstype', 'Body type')}</h3>
          <div class="tekenen-row">${Object.entries(BODIES).map(([id, { name }]) => `<button type="button" data-body="${id}">${both(...name)}</button>`).join('')}</div>
          <label class="tekenen-check" data-is="pair-field"><input type="checkbox" data-is="pair"> <span data-is="pair-text"></span></label>
          <label class="tekenen-check" data-is="flip-field"><input type="checkbox" data-is="flip"> <span>${both('Gespiegeld', 'Mirrored')}</span></label>
          <h3 class="tekenen-moves">${both('Beweging', 'Move')}</h3>
          <select data-is="kind" aria-label="Beweging / Move"></select>
          <select data-is="move" aria-label="Welke / Which"></select>
          <button type="button" class="tekenen-later tekenen-try" data-is="try">${both('Testen', 'Try it out')}</button>
        </div>
      </div>
      <div class="tekenen-tools">
        <div class="tekenen-row">${Object.entries(TOOLS).map(([id, name]) => `<button type="button" data-tool="${id}">${both(...name)}</button>`).join('')}</div>
        <label class="tekenen-wide"><span>${both('Dikte', 'Size')}</span><input type="range" min="2" max="60" data-is="wide"><i><b data-is="dot"></b></i></label>
        <div class="swatches">${COLORS.map((color) => `<button type="button" data-color="${color}" style="background:${color}" aria-label="${color}"></button>`).join('')}<label class="own-colour"><span class="visually-hidden">${both('Eigen kleur', 'Your own colour')}</span><input type="color" data-is="own"></label></div>
        <div class="tekenen-row">
          <button type="button" data-is="undo">${both('↶ Terug', '↶ Undo')}</button><button type="button" data-is="redo">${both('↷ Opnieuw', '↷ Redo')}</button>
          <button type="button" data-is="mirror">${both('Spiegelen', 'Mirror')}</button><button type="button" data-is="guide">${both('Hulplijnen', 'Guides')}</button>
          <button type="button" data-is="shape">${both('Vorm invullen', 'Fill the shape')}</button><button type="button" data-is="empty">${both('Leegmaken', 'Clear')}</button>
        </div>
      </div>
      <div class="tekenen-end">
        <p class="status" data-is="status" role="status"></p>
        <button type="button" class="pixel-button" data-is="done"></button>
        <button type="button" class="tekenen-later" data-is="later">${both('Bewaar als schets', 'Save as sketch')}</button>
      </div>`;
    document.body.append(dialog);

    const view = $('view');
    // Where on the paper, in the dots of the box it is in. Give a spot to stay in that one
    const place = (event, inSpot) => {
      const frame = view.getBoundingClientRect();
      const wide = frame.width / across();
      const x = event.clientX - frame.left;
      const y = event.clientY - frame.top;
      const spot = inSpot || (across() === 1 ? places()[0] : places().find(({ column, row }) => x >= column * wide && x < (column + 1) * wide && y >= row * wide && y < (row + 1) * wide));
      if (!spot) return null;
      const { box, part, column, row } = spot;
      const at = ((x - column * wide) / wide) * SIZE;
      return { box, spot, x: isFlip(box, part) ? SIZE - at : at, y: ((y - row * wide) / wide) * SIZE };
    };
    let last = null; // the end of the line, and its box
    let pointer = null;
    view.addEventListener('pointerdown', (event) => {
      if (pointer !== null || event.button !== 0) return;
      event.preventDefault();
      if ($('status').classList.contains('bad')) tell(''); // that was about what you did before
      const at = place(event);
      if (!at) return;
      if (now.tool === 'pick') {
        const [r, g, b, a] = at.box.ctx.getImageData(Math.floor(at.x), Math.floor(at.y), 1, 1).data;
        if (a < 128) return;
        now.color = `#${[r, g, b].map((one) => one.toString(16).padStart(2, '0')).join('')}`;
        now.tool = 'pen';
        return mark();
      }
      if (now.tool === 'fill') {
        if (at.x < 0 || at.y < 0 || at.x >= SIZE || at.y >= SIZE) return;
        if (fill(at.box, at)) tell('');
        else tell(both('Er zit een gat in je lijn. Maak hem dicht, dan loopt de verf niet weg.', 'There is a hole in your line. Close it, or the paint runs away.'), true);
        return changed();
      }
      pointer = event.pointerId;
      view.setPointerCapture(pointer);
      step([at.box]);
      last = at;
      line(at.box, at, at);
      isDirty = true;
    });
    view.addEventListener('pointermove', (event) => {
      if (event.pointerId !== pointer) return;
      const all = event.getCoalescedEvents?.() || [];
      for (const one of all.length ? all : [event]) {
        const at = place(one, last.spot);
        line(last.box, last, at);
        last = at;
      }
      isDirty = true;
    });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) view.addEventListener(end, (event) => {
      if (event.pointerId !== pointer) return;
      pointer = null;
      changed();
    });

    dialog.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      const { tool, color, body, is, zoom } = button.dataset;
      if (zoom !== undefined) now.zoom = now.boxes.find(({ part }) => part === zoom) || null;
      if (tool) now.tool = tool;
      if (color) {
        now.color = color;
        if (now.tool === 'gum' || now.tool === 'pick') now.tool = 'pen';
      }
      if (body) {
        now.body = body;
        for (const box of now.boxes) if (box.one && box.one.body !== body) box.isChanged = true;
        if (now.steps.length) changed();
        look();
      }
      if (is === 'mirror') now.isMirror = !now.isMirror;
      if (is === 'guide') now.isGuide = !now.isGuide;
      if (is === 'undo') back('steps', 'undone');
      if (is === 'redo') back('undone', 'steps');
      if (is === 'shape') fillShape();
      if (is === 'empty') {
        step(inView());
        for (const box of inView()) box.ctx.clearRect(0, 0, SIZE, SIZE);
        changed();
      }
      if (is === 'close') return dialog.close();
      if (is === 'done') return finish();
      if (is === 'later') return later();
      if (is === 'try') return Testbaan.open({ avatar: now.avatar, parts: layers });
      isDirty = true;
      mark();
    });
    $('wide').addEventListener('input', () => { now.wide = Number($('wide').value); mark(); });
    $('own').addEventListener('input', () => { now.color = $('own').value; if (now.tool === 'gum') now.tool = 'pen'; mark(); });
    $('kind').addEventListener('change', () => play($('kind').value));
    $('move').addEventListener('change', () => { // it goes along with the drawing when you are done
      now.moves[now.playing] = now.avatar.moves[now.playing] = $('move').value;
      now.start = performance.now();
      if (now.steps.length || now.isKept) changed();
    });
    $('pair').addEventListener('change', () => {
      now.isPair = $('pair').checked;
      if (now.isSheet) split();
      else now.boxes[0].parts = now.isPair ? partsOf(now.boxes[0].kind) : [now.boxes[0].part];
      look();
      if (now.isSheet) changed();
      mark();
    });
    $('flip').addEventListener('change', () => {
      now.isFlipped = $('flip').checked;
      store.set(FLIP, now.isFlipped);
      look();
      if (now.steps.length || now.isKept) changed();
    });
    dialog.addEventListener('keydown', (event) => {
      if (!(event.ctrlKey || event.metaKey) || !['z', 'y'].includes(event.key.toLowerCase())) return;
      event.preventDefault();
      if (event.key.toLowerCase() === 'y' || event.shiftKey) back('undone', 'steps');
      else back('steps', 'undone');
    });
    dialog.addEventListener('close', () => {
      const isSketch = Boolean(now?.sketch);
      if (now) {
        keep(); // you can go on with it later
        if (now.isNew && !now.sketch) {
          if (now.boxes.some((box) => amount(box) >= 150)) sketches.shelve();
          else store.set(draftKey(), null);
        }
      }
      now = null;
      if (isSketch) sketchesChanged();
      document.documentElement.classList.remove('is-tekenen');
    });
  }

  function load({ ctx }, png) {
    return new Promise((resolve) => {
      const image = new Image();
      image.onload = () => { ctx.drawImage(image, 0, 0, SIZE, SIZE); resolve(true); };
      image.onerror = () => resolve(false);
      image.src = png;
    });
  }
  const partsOf = (kind) => Object.keys(KINDS).filter((part) => KINDS[part] === kind);
  function makeBox(part, parts, one = null) {
    const art = document.createElement('canvas');
    art.width = art.height = SIZE;
    return { part, parts, kind: KINDS[part], one, art, ctx: art.getContext('2d', { willReadFrequently: true }), isEmpty: true, isChanged: false };
  }
  // The boxes of a sheet, with the drawings this avatar has already. Not the bought ones: you cannot change those
  function sheet(avatar, isPair) {
    const used = new Set();
    return Object.keys(SHEET).filter((part) => !isPair || !/^left/.test(part)).map((part) => {
      let one = Avatar.drawingOf(avatar, part);
      if (one?.isBought || used.has(one?.id)) one = null;
      if (one) used.add(one.id);
      return makeBox(part, isPair ? partsOf(KINDS[part]) : [part], one);
    });
  }
  function zoomButtons() {
    $('zoom').hidden = !now.isSheet;
    $('zoom').innerHTML = now.isSheet ? `<button type="button" data-zoom="">${both('Alles', 'Everything')}</button>${now.boxes.map((box) => `<button type="button" data-zoom="${box.part}">${both(...nameOf(box))}</button>`).join('')}` : '';
  }
  // Left and right get a box of their own, with a copy of what is there. Or back to one box: then right stays
  function split() {
    const old = now.boxes;
    now.boxes = sheet(now.avatar, now.isPair);
    for (const box of now.boxes) {
      const same = old.filter(({ kind }) => kind === box.kind);
      const own = same.find(({ part }) => part === box.part);
      const from = own && !own.isEmpty ? own : same.find(({ isEmpty }) => !isEmpty) || same[0];
      box.ctx.drawImage(now.isFlipped && !now.isPair && from.part !== box.part ? flipped(from.art) : from.art, 0, 0);
      box.isEmpty = from.isEmpty;
      if (own) box.one = own.one;
      box.isChanged = from.isChanged || (from.part !== box.part && !from.isEmpty);
    }
    now.steps = [];
    now.undone = [];
    now.zoom = null;
    now.isKept = true;
    zoomButtons();
  }

  // How left and right are now: 'none' (not drawn), 'same', 'flipped' or 'apart'
  async function relation(avatar, kind) {
    const [right, left] = partsOf(kind).sort((a, b) => (a < b ? 1 : -1)).map((part) => Avatar.drawingOf(avatar, part));
    if (!right && !left) return 'none';
    if (right?.id === left?.id) return 'same';
    if (!right || !left || right.isBought || left.isBought || right.body !== left.body) return 'apart';
    const [a, b] = [makeBox('rightArm', []), makeBox('leftArm', [])];
    await Promise.all([load(a, right.png), load(b, left.png)]);
    const one = flipped(a.art).getContext('2d').getImageData(0, 0, SIZE, SIZE).data;
    const two = b.ctx.getImageData(0, 0, SIZE, SIZE).data;
    let count = 0; // saving can change a colour a tiny bit
    for (let i = 0; i < one.length; i += 1) if (Math.abs(one[i] - two[i]) > 24) count += 1;
    return count < 40 ? 'flipped' : 'apart';
  }

  let opening = 0;
  // A drawing that is still there, and that you may change
  const mineOf = (id) => (id && Avatar.drawings.list().find((one) => one.id === id && !one.isBought)) || null;
  async function open({ avatar, part = null, one = null, sketch = null, isNew = false, done }) {
    if (sketch) {
      part = sketch.boxes ? null : sketch.part;
      one = sketch.boxes ? null : mineOf(sketch.id);
    }
    if (!dialog) build();
    const ticket = ++opening;
    const relations = {};
    for (const kind of part ? [KINDS[part]] : ['arm', 'leg']) relations[kind] = partsOf(kind).length > 1 ? await relation(avatar, kind) : 'none';
    if (ticket !== opening) return;
    const known = Object.values(relations).filter((is) => is !== 'none');
    const isAllFlipped = known.length > 0 && known.every((is) => is === 'flipped');
    const twos = {};
    const isSheet = !part;
    const kept = sketch || (isNew ? null : store.get(DRAFT + (isSheet ? 'heel' : KINDS[part])));
    const others = isSheet ? [] : partsOf(KINDS[part]).filter((other) => other !== part);
    now = {
      avatar: structuredClone(avatar), worn: structuredClone(avatar.parts), isNew, moves: {}, isSheet, sketch: sketch?.sketch || null, zoom: null, done, tool: 'pen', color: LINE, wide: 7, isMirror: false, isGuide: true, steps: [], undone: [],
      isPair: isSheet ? isAllFlipped || known.every((is) => is === 'same') : others.length > 0 && (!one || known[0] !== 'apart'),
      isFlipped: isAllFlipped && (isSheet || Boolean(one)) ? true : known.length && (isSheet || one) ? false : store.get(FLIP) === true,
      twos,
      body: one?.body || Avatar.drawingOf(avatar, 'torso')?.body || 'normal',
    };
    let isKept;
    if (isSheet) {
      // What you were working on only fits the avatar it was for: changing a drawing that is not on this one would be odd
      const fits = (boxes) => Array.isArray(kept?.boxes) && kept.boxes.length > 0 && (!kept.on || kept.on === JSON.stringify(avatar.parts)) && kept.boxes.every(({ part: p, id }) => boxes.some((box) => box.part === p && (box.one?.id || null) === id));
      now.boxes = sheet(avatar, kept ? kept.isPair === true : now.isPair);
      if (sketch) { // it can be for another avatar than this one, or its drawings can be gone
        const drawn = new Map(kept.boxes.map(({ part: p, id }) => [p, mineOf(id)]));
        const ids = [...drawn.values()].map((one_) => one_?.id);
        for (const box of now.boxes) {
          if (drawn.has(box.part)) box.one = drawn.get(box.part);
          else if (ids.includes(box.one?.id)) box.one = null;
        }
      }
      isKept = Boolean(sketch) || fits(now.boxes);
      if (kept && !isKept && sketches.add(kept)) store.set(DRAFT + 'heel', null); // of another avatar: keep it, but not here
      if (isKept) { now.isPair = kept.isPair === true; now.isFlipped = kept.isFlipped === true; }
      else now.boxes = sheet(avatar, now.isPair);
    } else {
      if (sketch) { now.isPair = kept.isPair === true && others.length > 0; now.isFlipped = kept.isFlipped === true; }
      now.boxes = [makeBox(part, now.isPair ? partsOf(KINDS[part]) : [part], one)];
      isKept = Boolean(sketch) || (Boolean(kept?.png) && (kept.id || null) === (one?.id || null));
      if (isKept && !sketch && typeof kept.isPair === 'boolean' && others.length) {
        now.isPair = kept.isPair;
        now.isFlipped = kept.isFlipped === true;
        now.boxes[0].parts = now.isPair ? partsOf(KINDS[part]) : [part];
      }
    }
    now.isKept = isKept;
    // The flipped drawings that are there change along with the other one
    for (const box of now.boxes) {
      const other = partsOf(box.kind).find((p) => p !== box.part);
      if (relations[box.kind] === 'flipped' && other && box.one && box.one.id === Avatar.drawingOf(avatar, box.part)?.id) twos[box.kind] = Avatar.drawingOf(avatar, other);
    }
    if (isKept) {
      now.body = kept.body;
      now.moves = cleanMoves(kept.moves);
      Object.assign(now.avatar.moves, now.moves);
    }
    play('walk');
    if (!Object.hasOwn(BODIES, now.body)) now.body = 'normal';
    const mine = now;
    await Promise.all(now.boxes.map(async (box) => {
      const draft_ = isKept && (isSheet ? kept.boxes.find(({ part: p }) => p === box.part) : kept);
      const png = draft_ ? draft_.png : box.one?.png;
      if (png) await load(box, png);
      box.isEmpty = amount(box) < 150;
      box.isChanged = Boolean(draft_) || Boolean(box.one && box.one.body !== now?.body);
    }));
    if (now !== mine) return; // closed, or another one was opened
    const kind = KINDS[part];
    $('title').innerHTML = isSheet ? (isNew ? both('Hele avatar tekenen', 'Draw a whole avatar') : both('Avatar aanpassen', 'Edit your avatar')) : both(`${NAMES[kind][0]} tekenen`, `Draw: ${NAMES[kind][1].toLowerCase()}`);
    dialog.classList.toggle('is-sheet', isSheet);
    $('pair-field').hidden = !isSheet && !others.length;
    $('pair').checked = now.isPair;
    $('pair-text').innerHTML = isSheet ? both('Links en rechts hetzelfde', 'Left and right the same') : kind === 'arm' ? both('Voor allebei de armen', 'For both arms') : both('Voor allebei de benen', 'For both legs');
    zoomButtons();
    showPrice();
    $('done').disabled = false;
    $('wide').value = now.wide;
    $('undo').disabled = $('redo').disabled = true;
    const each = window.Miebux?.PRICES.draw ?? '';
    tell(sketch ? both('Je schets. Hij bewaart zichzelf terwijl je tekent.', 'Your sketch. It saves itself while you draw.') : isKept ? both('Hier was je nog mee bezig.', 'You were still working on this.')
      : isSheet ? both(`Een tekening kost ${each} Miebux, en twee dezelfde armen of benen zijn er samen één. Wat je al getekend hebt, zie je licht in de andere vakken: zo sluit alles aan. ${isNew ? 'Dit wordt een nieuwe avatar, je andere blijven zoals ze zijn.' : 'In een leeg vak blijft je avatar zoals hij is.'} Je betaalt pas als je klaar bent. Alleen jij en je vrienden zien het.`, `A drawing costs ${each} Miebux, and two arms or legs that are the same count as one. What you drew shows faintly in the other boxes, so everything joins up. ${isNew ? 'This becomes a new avatar, your others stay as they are.' : 'In an empty box your avatar stays as it is.'} You only pay when you are done. Only you and your friends see it.`)
        : both('Je betaalt pas als je klaar bent. Alleen jij en je vrienden zien je tekening: anderen zien een gewoon onderdeel.', 'You only pay when you are done. Only you and your friends see your drawing: others see an ordinary part.'));
    mark();
    await look();
    if (dialog.open || now !== mine) return;
    document.documentElement.classList.add('is-tekenen');
    dialog.showModal();
    requestAnimationFrame(show);
  }

  const noRoom = () => both('Er is geen ruimte meer in deze browser. Gooi een oude tekening weg.', 'There is no room left in this browser. Throw away an old drawing.');
  const tooFew = (price) => {
    const have = window.Miebux?.balance() ?? 0;
    return both(`Je hebt ${have} Miebux, je mist er nog ${price - have}.`, `You have ${have} Miebux, you need ${price - have} more.`);
  };
  // Not everything is drawn: go on, or only buy these?
  function askHalf(missing, price) {
    const names = (i) => {
      const all = missing.map((box) => nameOf(box)[i].toLowerCase());
      return all.length > 1 ? `${all.slice(0, -1).join(', ')} ${i ? 'and' : 'en'} ${all.at(-1)}` : all[0];
    };
    const box = document.createElement('dialog');
    box.className = 'window tekenen-buy tekenen-half';
    box.setAttribute('aria-labelledby', 'tekenen-half-title');
    box.innerHTML = `
      <h2 id="tekenen-half-title">${both('Je avatar is nog niet af', 'Your avatar is not finished')}</h2>
      <p>${both(`Nog niet getekend: ${names(0)}. Koop je alleen wat er al is, dan ${now.isNew ? 'wordt de rest een gewoon poppetje' : 'blijft de rest zoals je avatar nu is'}.`, `Not drawn yet: ${names(1)}. If you only buy what is there, the rest ${now.isNew ? 'is an ordinary figure' : 'stays the way your avatar is now'}.`)}</p>
      <button type="button" class="pixel-button" value="">${both('Avatar afmaken', 'Finish the avatar')}</button>
      <button type="button" class="pixel-button gold" value="parts"><span>${both('Alleen deze onderdelen', 'Only these parts')} ${coins(price)}</span></button>`;
    box.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      box.close();
      if (button.value && now) finish(true);
    });
    box.addEventListener('close', () => box.remove());
    document.body.append(box);
    box.showModal();
  }
  function finish(isSure = false) {
    const { boxes, body, isSheet, done, moves } = now;
    for (const box of boxes) box.isEmpty = amount(box) < 150;
    const drawn = boxes.filter((box) => !box.isEmpty);
    const isOnlyMoves = !now.isNew && Object.keys(moves).length > 0 && boxes.every((box) => !box.one && !amount(box));
    if (!drawn.length && !isOnlyMoves) return tell(both('Er staat nog bijna niks. Teken eerst iets.', 'There is almost nothing yet. Draw something first.'), true);
    const thin = drawn.find((box) => (!isSheet || !box.one || box.isChanged) && !Avatar.drawings.isEnough(box.art, box.kind));
    if (thin) return tell(both(`${nameOf(thin)[0]}: hier zie je bijna niks van, en een onzichtbare avatar mag niet. Teken wat meer, of maak je lijn dikker.`, `${nameOf(thin)[1]}: you can hardly see this, and an invisible avatar is not allowed. Draw some more, or make your line thicker.`), true);
    const twins = new Map(isSheet ? drawn.filter((box) => !box.one && twinOf(box)?.isSame).map((box) => [box, twinOf(box).box]) : []);
    const todo = drawn.filter((box) => !twins.has(box) && (!isSheet || !box.one || box.isChanged)).map((box) => ({ box, one: box.one, id: box.one?.id || newId(), png: box.art.toDataURL('image/png') }));
    const others = new Map(); // the box, and the id of its flipped drawing
    for (const box of drawn) {
      if (!now.isFlipped || box.parts.length < 2) continue;
      const two = now.twos[box.kind];
      const png = flipped(box.art).toDataURL('image/png');
      if (png === box.art.toDataURL('image/png')) continue; // the same on both sides
      others.set(box, two?.id || newId());
      if (box.isChanged || !box.one || !two) todo.push({ box, one: two, id: others.get(box), png, isOther: true });
    }
    const big = todo.find(({ png }) => png.length > MAX_SIZE);
    if (big) return tell(both(`Deze tekening is te groot om te bewaren (${nameOf(big.box)[0].toLowerCase()}). Gebruik iets minder losse streepjes.`, `This drawing is too big to save (${nameOf(big.box)[1].toLowerCase()}). Use fewer loose lines.`), true);
    const count = fresh().length;
    const price = count ? count * (window.Miebux?.PRICES.draw ?? Infinity) : 0;
    if (price && !(window.Miebux?.balance() >= price)) {
      keep();
      return tell(`${tooFew(price)} ${both('Bewaar hem als schets, dan maak je hem later af.', 'Save it as a sketch and finish it later.')}`, true);
    }
    if (Avatar.drawings.list().length + todo.filter((one) => !one.one).length > Avatar.drawings.MAX) return tell(both(`Je mag ${Avatar.drawings.MAX} tekeningen hebben. Gooi er eerst een paar weg.`, `You can have ${Avatar.drawings.MAX} drawings. Throw some away first.`), true);
    // A part with a drawing of somebody else is not in its box, but it is drawn
    const missing = isSheet ? boxes.filter((box) => box.isEmpty && !box.parts.every((part) => Avatar.drawingOf(now.avatar, part))) : [];
    if (price && missing.length && !isSure) return askHalf(missing, price);
    const saved = [];
    for (const { box, one: old, id, png } of todo) {
      if (Avatar.drawings.save({ id, kind: box.kind, body, png, changed: Date.now(), name: old?.name || Avatar.drawings.newName(box.kind), fingers: old?.fingers })) saved.push(old || { id, isNew: true });
      else { // all of them or none
        for (const one of saved) if (one.isNew) Avatar.drawings.remove(one.id); else Avatar.drawings.save({ ...one, changed: Date.now() });
        return tell(noRoom(), true);
      }
    }
    if (price) window.Miebux.spend(price);
    clearTimeout(keepTimer);
    const isSketch = Boolean(now.sketch);
    store.set(draftKey(), null);
    now = null;
    dialog.close();
    if (isSketch) sketchesChanged();
    const idOf = (box) => todo.find((one) => one.box === box && !one.isOther)?.id || box.one.id;
    done(drawn.flatMap((box) => {
      const id = idOf(twins.get(box) || box);
      if (!others.has(box)) return [{ id, parts: box.parts }];
      return [{ id, parts: [box.part] }, { id: others.get(box), parts: box.parts.filter((part) => part !== box.part) }];
    }), moves);
  }

  // ---------- an avatar of somebody else ----------
  const priceOf = (count) => Math.min(window.Miebux?.PRICES.copies ?? 0, count * (window.Miebux?.PRICES.copy ?? 0));
  async function buy(avatar, drawings) {
    drawings.forEach(Avatar.drawings.show); // so you see them, but only on this page
    const price = priceOf(drawings.length);
    const picture = await Avatar.draw(avatar, { scale: 1, margin: 20 });
    const isRoom = Avatar.drawings.list().length + drawings.length <= Avatar.drawings.MAX;
    const box = document.createElement('dialog');
    box.className = 'window tekenen-buy';
    box.setAttribute('aria-labelledby', 'tekenen-buy-title');
    box.innerHTML = `
      <h2 id="tekenen-buy-title">${both('Hier zit tekenwerk in', 'Somebody drew this')}</h2>
      <div class="tekenen-buy-row"><span data-is="picture"></span><p>${drawings.length === 1
    ? both('Eén onderdeel van deze avatar is zelf getekend.', 'One part of this avatar was drawn by hand.')
    : both(`${drawings.length} onderdelen van deze avatar zijn zelf getekend.`, `${drawings.length} parts of this avatar were drawn by hand.`)} ${both('Koop je ze, dan mag je ze ook op je andere avatars gebruiken.', 'When you buy them, you can use them on your other avatars too.')}</p></div>
      <button type="button" class="pixel-button" value="with"><span>${both('Met de tekeningen', 'With the drawings')} ${coins(price)}</span></button>
      <button type="button" class="pixel-button gold" value="without">${both('Zonder, gratis', 'Without, for free')}</button>
      <button type="button" class="throw-away" value="">${both('Toch niet', 'Never mind')}</button>
      <p class="status bad" role="status"></p>`;
    box.querySelector('[data-is="picture"]').append(picture);
    document.body.append(box);
    box.showModal();
    return new Promise((resolve) => {
      let answer = null;
      box.addEventListener('click', (event) => {
        const button = event.target.closest('button');
        if (!button) return;
        const problem = (html) => { box.querySelector('.status').innerHTML = html; };
        if (button.value === 'with') {
          if (!isRoom) return problem(both(`Je mag ${Avatar.drawings.MAX} tekeningen hebben. Gooi er eerst een paar weg.`, `You can have ${Avatar.drawings.MAX} drawings. Throw some away first.`));
          if (!window.Miebux || window.Miebux.balance() < price) return problem(tooFew(price));
          const saved = [];
          for (const one of drawings) {
            if (Avatar.drawings.save({ ...one, changed: Date.now() })) saved.push(one);
            else {
              for (const { id } of saved) Avatar.drawings.remove(id);
              return problem(noRoom());
            }
          }
          window.Miebux.spend(price);
        }
        answer = button.value || null;
        box.close();
      });
      box.addEventListener('close', () => {
        box.remove();
        resolve(answer);
      });
    });
  }

  return { open, buy, sketches };
})();
