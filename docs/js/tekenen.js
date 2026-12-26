// Draw a part of your avatar yourself, in the fitting room (js/avatar-editor.js). And the window that asks what to do with the
// drawings in an avatar of somebody else.
//
//   Tekenen.open({avatar, part, one, done})   one: the drawing to change, or null for a new one
//   Tekenen.open({avatar, done})              the whole avatar on one sheet, with a box for every part
//                                             done([{id, parts}]) after saving
//   await Tekenen.buy(avatar, drawings)       'with', 'without' or null. With: they are paid and saved
//
// Drawings are in Avatar.drawings (js/avatar.js). A new one costs Miebux when you are done, changing it is free. What you did
// not finish stays in this browser. Only you see your drawings: others see an ordinary part.
window.Tekenen = (function () {
  const { SIZE, KINDS, BODIES, MAX_SIZE } = Avatar.drawings;
  const DRAFT = 'tekenconcept-'; // and the kind of part, or heel for a whole avatar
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
    set(key, value) { try { if (value) localStorage.setItem(key, JSON.stringify(value)); else localStorage.removeItem(key); } catch { /* then it is not kept */ } },
  };
  const newId = () => [...crypto.getRandomValues(new Uint8Array(8))].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  const coins = (amount) => `${window.Miebux?.coin || ''} ${amount}`;

  let dialog = null;
  // What is being drawn: { avatar, isSheet, isPair, boxes, zoom, done, body, tool, color, wide, isMirror, isGuide, steps, undone }
  // A box: { part, parts, kind, one, art, ctx, isEmpty, isChanged }. Without a sheet there is one box
  let now = null;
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
    for (const box of now.boxes) if (isAll || !box.isEmpty) for (const part of box.parts) pictures[part] = box.art;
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
        if (!isAll) { // what is around it
          screen.setTransform(scale, 0, 0, scale, left - mine.x * scale, top - mine.y * scale);
          screen.globalAlpha = 0.22;
          for (const layer of layers) if (layer.part !== part) screen.drawImage(layer.picture, layer.x, layer.y, layer.size, layer.size);
          screen.globalAlpha = 1;
        }
        screen.setTransform(wide / SIZE, 0, 0, wide / SIZE, left, top);
        screen.lineWidth = 2;
        screen.setLineDash([7, 6]);
        screen.strokeStyle = '#7a5cc0';
        shapes(box, (path) => screen.stroke(path));
        screen.setLineDash([]);
        if (box.kind !== 'torso') { // the joint: here it turns
          screen.beginPath();
          screen.arc(((mine.pivot[0] - mine.x) / mine.size) * SIZE, ((mine.pivot[1] - mine.y) / mine.size) * SIZE, 6, 0, Math.PI * 2);
          screen.strokeStyle = '#e0532b';
          screen.stroke();
        }
      }
      screen.setTransform(1, 0, 0, 1, 0, 0);
      screen.drawImage(box.art, left, top, wide, wide);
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
  function show(time) {
    if (!now) return;
    requestAnimationFrame(show);
    if (isDirty) {
      isDirty = false;
      paint();
    }
    const small = $('small');
    const screen = small.getContext('2d');
    screen.setTransform(1, 0, 0, 1, 0, 0);
    screen.clearRect(0, 0, small.width, small.height);
    screen.setTransform(1.2, 0, 0, 1.2, small.width / 2 - 78, 24);
    const t = time / 1000;
    Avatar.paint(screen, layers, isCalm ? {} : t % 8 < 4 ? Avatar.move(now.avatar, 'walk', t / 1.1) : Avatar.move(now.avatar, 'idle', t / 2.6));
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
  const draftKey = () => DRAFT + (now.isSheet ? 'heel' : now.boxes[0].kind);
  function keep() {
    clearTimeout(keepTimer);
    if (!now?.steps.length && !now?.isKept) return;
    const { body, isPair, boxes } = now;
    const png = ({ art }) => art.toDataURL('image/png');
    if (!now.isSheet) return store.set(draftKey(), { id: boxes[0].one?.id || null, body, png: png(boxes[0]) });
    const isAny = boxes.some(({ isChanged }) => isChanged);
    store.set(draftKey(), isAny ? { body, isPair, boxes: boxes.filter(({ isChanged }) => isChanged).map((box) => ({ part: box.part, id: box.one?.id || null, png: png(box) })) } : null);
  }
  // What is new costs Miebux, what you had already does not
  const fresh = () => now.boxes.filter((box) => !box.one && !box.isEmpty && !twinOf(box));
  // Left that is exactly like right: one drawing is enough for both
  const twinOf = (box) => now.boxes.find((other) => other.kind === box.kind && other !== box && /^right/.test(other.part) && !other.isEmpty && other.art.toDataURL() === box.art.toDataURL());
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
      const { box, column, row } = spot;
      return { box, spot, x: ((x - column * wide) / wide) * SIZE, y: ((y - row * wide) / wide) * SIZE };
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
      isDirty = true;
      mark();
    });
    $('wide').addEventListener('input', () => { now.wide = Number($('wide').value); mark(); });
    $('own').addEventListener('input', () => { now.color = $('own').value; if (now.tool === 'gum') now.tool = 'pen'; mark(); });
    $('pair').addEventListener('change', () => {
      now.isPair = $('pair').checked;
      if (now.isSheet) split();
      else now.boxes[0].parts = now.isPair ? partsOf(now.boxes[0].kind) : [now.boxes[0].part];
      look();
      if (now.isSheet) changed();
      mark();
    });
    dialog.addEventListener('keydown', (event) => {
      if (!(event.ctrlKey || event.metaKey) || !['z', 'y'].includes(event.key.toLowerCase())) return;
      event.preventDefault();
      if (event.key.toLowerCase() === 'y' || event.shiftKey) back('undone', 'steps');
      else back('steps', 'undone');
    });
    dialog.addEventListener('close', () => {
      if (now) keep(); // you can go on with it later
      now = null;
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
      box.ctx.drawImage(from.art, 0, 0);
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

  async function open({ avatar, part = null, one = null, done }) {
    if (!dialog) build();
    const isSheet = !part;
    const kept = store.get(DRAFT + (isSheet ? 'heel' : KINDS[part]));
    const isSame = (a, b) => Avatar.drawingOf(avatar, a)?.id === Avatar.drawingOf(avatar, b)?.id;
    const others = isSheet ? [] : partsOf(KINDS[part]).filter((other) => other !== part);
    now = {
      avatar: structuredClone(avatar), isSheet, zoom: null, done, tool: 'pen', color: LINE, wide: 7, isMirror: false, isGuide: true, steps: [], undone: [],
      isPair: isSheet ? isSame('rightArm', 'leftArm') && isSame('rightLeg', 'leftLeg') : others.length > 0 && (!one || isSame(part, others[0])),
      body: one?.body || Avatar.drawingOf(avatar, 'torso')?.body || 'normal',
    };
    let isKept;
    if (isSheet) {
      // What you were working on only fits the avatar it was for: changing a drawing that is not on this one would be odd
      const fits = (boxes) => Array.isArray(kept?.boxes) && kept.boxes.length > 0 && kept.boxes.every(({ part: p, id }) => boxes.some((box) => box.part === p && (box.one?.id || null) === id));
      now.boxes = sheet(avatar, kept ? kept.isPair === true : now.isPair);
      isKept = fits(now.boxes);
      if (isKept) now.isPair = kept.isPair === true;
      else now.boxes = sheet(avatar, now.isPair);
      now.isKept = isKept;
    } else {
      now.boxes = [makeBox(part, now.isPair ? partsOf(KINDS[part]) : [part], one)];
      isKept = Boolean(kept?.png) && (kept.id || null) === (one?.id || null);
    }
    if (isKept) now.body = kept.body;
    if (!Object.hasOwn(BODIES, now.body)) now.body = 'normal';
    const mine = now;
    await Promise.all(now.boxes.map(async (box) => {
      const draftOf = isKept && (isSheet ? kept.boxes.find(({ part: p }) => p === box.part) : kept);
      const png = draftOf ? draftOf.png : box.one?.png;
      if (png) await load(box, png);
      box.isEmpty = amount(box) < 150;
      box.isChanged = Boolean(draftOf) || Boolean(box.one && box.one.body !== now?.body);
    }));
    if (now !== mine) return; // closed, or another one was opened
    const kind = KINDS[part];
    $('title').innerHTML = isSheet ? both('Hele avatar tekenen', 'Draw a whole avatar') : both(`${NAMES[kind][0]} tekenen`, `Draw: ${NAMES[kind][1].toLowerCase()}`);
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
    tell(isKept ? both('Hier was je nog mee bezig.', 'You were still working on this.')
      : isSheet ? both(`Een tekening kost ${each} Miebux, en twee dezelfde armen of benen zijn er samen één. In een leeg vak blijft je avatar zoals hij is. Je betaalt pas als je klaar bent, en alleen jij ziet het.`, `A drawing costs ${each} Miebux, and two arms or legs that are the same count as one. In an empty box your avatar stays as it is. You only pay when you are done, and only you see it.`)
        : both('Je betaalt pas als je klaar bent. Alleen jij ziet je tekening: anderen zien een gewoon onderdeel.', 'You only pay when you are done. Only you see your drawing: others see an ordinary part.'));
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
  function finish() {
    const { boxes, body, isSheet, done } = now;
    for (const box of boxes) box.isEmpty = amount(box) < 150;
    const drawn = boxes.filter((box) => !box.isEmpty);
    if (!drawn.length) return tell(both('Er staat nog bijna niks. Teken eerst iets.', 'There is almost nothing yet. Draw something first.'), true);
    const twins = new Map(isSheet ? drawn.filter((box) => !box.one && twinOf(box)).map((box) => [box, twinOf(box)]) : []);
    const todo = drawn.filter((box) => !twins.has(box) && (!isSheet || !box.one || box.isChanged)).map((box) => ({ box, id: box.one?.id || newId(), png: box.art.toDataURL('image/png') }));
    const big = todo.find(({ png }) => png.length > MAX_SIZE);
    if (big) return tell(both(`Deze tekening is te groot om te bewaren (${nameOf(big.box)[0].toLowerCase()}). Gebruik iets minder losse streepjes.`, `This drawing is too big to save (${nameOf(big.box)[1].toLowerCase()}). Use fewer loose lines.`), true);
    const count = fresh().length;
    const price = count ? count * (window.Miebux?.PRICES.draw ?? Infinity) : 0;
    if (price && !(window.Miebux?.balance() >= price)) {
      keep();
      return tell(`${tooFew(price)} ${both('Je tekening blijft hier voor je bewaard.', 'Your drawing stays here for you.')}`, true);
    }
    if (Avatar.drawings.list().length + count > Avatar.drawings.MAX) return tell(both(`Je mag ${Avatar.drawings.MAX} tekeningen hebben. Gooi er eerst een paar weg.`, `You can have ${Avatar.drawings.MAX} drawings. Throw some away first.`), true);
    const saved = [];
    for (const { box, id, png } of todo) {
      if (Avatar.drawings.save({ id, kind: box.kind, body, png, changed: Date.now() })) saved.push(box.one || { id, isNew: true });
      else { // all of them or none
        for (const one of saved) if (one.isNew) Avatar.drawings.remove(one.id); else Avatar.drawings.save({ ...one, changed: Date.now() });
        return tell(noRoom(), true);
      }
    }
    if (price) window.Miebux.spend(price);
    clearTimeout(keepTimer);
    store.set(draftKey(), null);
    now = null;
    dialog.close();
    const idOf = (box) => todo.find((one) => one.box === box)?.id || box.one.id;
    done(drawn.map((box) => ({ id: idOf(twins.get(box) || box), parts: box.parts })));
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

  return { open, buy };
})();
