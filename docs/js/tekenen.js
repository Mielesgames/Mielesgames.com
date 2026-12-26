// Draw a part of your avatar yourself, in the fitting room (js/avatar-editor.js). And the window that asks what to do with the
// drawings in an avatar of somebody else.
//
//   Tekenen.open({avatar, part, one, done})   one: the drawing to change, or null for a new one. done(id, parts) after saving
//   await Tekenen.buy(avatar, drawings)       'with', 'without' or null. With: they are paid and saved
//
// Drawings are in Avatar.drawings (js/avatar.js). A new one costs Miebux when you are done, changing it is free. What you did
// not finish stays in this browser. Only you see your drawings: others see an ordinary part.
window.Tekenen = (function () {
  const { SIZE, KINDS, BODIES, MAX_SIZE } = Avatar.drawings;
  const VIEW = SIZE * 2; // pixels of the canvas on the screen
  const DRAFT = 'tekenconcept-'; // and the kind of part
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
  const COLORS = [...new Set([LINE, '#ffffff', ...Avatar.COLORS, '#eecf98', '#d8a777', '#8a5530', '#f7a8b8', '#6ec6ff', '#ffe98a'])];
  const TOOLS = { pen: ['Potlood', 'Pencil'], gum: ['Gum', 'Eraser'], fill: ['Vullen', 'Fill'], pick: ['Kleur pakken', 'Pick colour'] };

  const store = {
    get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
    set(key, value) { try { if (value) localStorage.setItem(key, JSON.stringify(value)); else localStorage.removeItem(key); } catch { /* then it is not kept */ } },
  };
  const newId = () => [...crypto.getRandomValues(new Uint8Array(8))].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  const coins = (amount) => `${window.Miebux?.coin || ''} ${amount}`;

  let dialog = null;
  let now = null; // what is being drawn: { avatar, kind, part, one, done, body, tool, color, wide, isMirror, isGuide, steps, undone }
  const art = document.createElement('canvas');
  art.width = art.height = SIZE;
  const ctx = art.getContext('2d', { willReadFrequently: true });
  const $ = (name) => dialog.querySelector(`[data-is="${name}"]`);

  // ---------- drawing ----------
  function step() { // before something changes
    now.steps.push(ctx.getImageData(0, 0, SIZE, SIZE));
    if (now.steps.length > MOST_STEPS) now.steps.shift();
    now.undone = [];
  }
  function back(from, to) {
    const old = now[from].pop();
    if (!old) return;
    now[to].push(ctx.getImageData(0, 0, SIZE, SIZE));
    ctx.putImageData(old, 0, 0);
    changed();
  }
  function line(a, b) {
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
  function fill({ x, y }) {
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
    step();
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
  function shapes(draw) {
    for (const [i, [x, y, wide, high]] of SHAPES[now.kind][now.body].entries()) {
      const path = new Path2D();
      path.ellipse(x, y, wide, high, 0, 0, Math.PI * 2);
      draw(path, i);
    }
  }
  function fillShape() { // under what is there already
    step();
    const under = document.createElement('canvas');
    under.width = under.height = SIZE;
    const paper = under.getContext('2d');
    paper.lineWidth = 6;
    paper.strokeStyle = LINE;
    shapes((path, i) => {
      paper.fillStyle = i ? SECOND[now.kind] : now.color === LINE ? '#8e44ad' : now.color;
      paper.fill(path);
      paper.stroke(path);
    });
    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    ctx.drawImage(under, 0, 0);
    ctx.restore();
    changed();
  }

  // ---------- what you see ----------
  const targets = () => (now.isPair ? Object.keys(KINDS).filter((part) => KINDS[part] === now.kind) : [now.part]);
  const draft = () => ({ parts: targets(), body: now.body, picture: art });
  let layers = [];
  let isDirty = false;
  async function look() { // where everything is now
    const { avatar } = now;
    const parts = await Avatar.layers({ ...avatar, hat: undefined }, draft());
    if (!now) return;
    layers = parts;
    paint();
  }
  function paint() {
    const view = $('view').getContext('2d');
    view.setTransform(1, 0, 0, 1, 0, 0);
    view.clearRect(0, 0, VIEW, VIEW);
    const mine = layers.find((layer) => layer.part === now.part);
    if (now.isGuide && mine) {
      const scale = VIEW / mine.size;
      view.setTransform(scale, 0, 0, scale, -mine.x * scale, -mine.y * scale);
      view.globalAlpha = 0.22;
      for (const layer of layers) if (layer.picture !== art) view.drawImage(layer.picture, layer.x, layer.y, layer.size, layer.size);
      view.globalAlpha = 1;
      view.setTransform(VIEW / SIZE, 0, 0, VIEW / SIZE, 0, 0);
      view.lineWidth = 2;
      view.setLineDash([7, 6]);
      view.strokeStyle = '#7a5cc0';
      shapes((path) => view.stroke(path));
      view.setLineDash([]);
      if (now.kind !== 'torso') { // the joint: here it turns
        view.beginPath();
        view.arc(((mine.pivot[0] - mine.x) / mine.size) * SIZE, ((mine.pivot[1] - mine.y) / mine.size) * SIZE, 6, 0, Math.PI * 2);
        view.strokeStyle = '#e0532b';
        view.stroke();
      }
    }
    view.setTransform(1, 0, 0, 1, 0, 0);
    view.drawImage(art, 0, 0, VIEW, VIEW);
  }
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
    clearTimeout(keepTimer);
    keepTimer = setTimeout(keep, 700);
  }
  function keep() {
    clearTimeout(keepTimer);
    if (now?.steps.length) store.set(DRAFT + now.kind, { id: now.one?.id || null, body: now.body, png: art.toDataURL('image/png') });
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
      <div class="tekenen-paper"><canvas data-is="view" width="${VIEW}" height="${VIEW}"></canvas></div>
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
    const place = (event) => {
      const box = view.getBoundingClientRect();
      return { x: ((event.clientX - box.left) / box.width) * SIZE, y: ((event.clientY - box.top) / box.height) * SIZE };
    };
    let last = null; // the end of the line
    let pointer = null;
    view.addEventListener('pointerdown', (event) => {
      if (pointer !== null || event.button !== 0) return;
      event.preventDefault();
      if ($('status').classList.contains('bad')) tell(''); // that was about what you did before
      const at = place(event);
      if (now.tool === 'pick') {
        const [r, g, b, a] = ctx.getImageData(Math.floor(at.x), Math.floor(at.y), 1, 1).data;
        if (a < 128) return;
        now.color = `#${[r, g, b].map((one) => one.toString(16).padStart(2, '0')).join('')}`;
        now.tool = 'pen';
        return mark();
      }
      if (now.tool === 'fill') {
        if (at.x < 0 || at.y < 0 || at.x >= SIZE || at.y >= SIZE) return;
        if (fill(at)) tell('');
        else tell(both('Er zit een gat in je lijn. Maak hem dicht, dan loopt de verf niet weg.', 'There is a hole in your line. Close it, or the paint runs away.'), true);
        return changed();
      }
      pointer = event.pointerId;
      view.setPointerCapture(pointer);
      step();
      last = at;
      line(at, at);
      changed();
    });
    view.addEventListener('pointermove', (event) => {
      if (event.pointerId !== pointer) return;
      const all = event.getCoalescedEvents?.() || [];
      for (const one of all.length ? all : [event]) {
        const at = place(one);
        line(last, at);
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
      const { tool, color, body, is } = button.dataset;
      if (tool) now.tool = tool;
      if (color) {
        now.color = color;
        if (now.tool === 'gum' || now.tool === 'pick') now.tool = 'pen';
      }
      if (body) {
        now.body = body;
        if (now.steps.length) changed();
        look();
      }
      if (is === 'mirror') now.isMirror = !now.isMirror;
      if (is === 'guide') now.isGuide = !now.isGuide;
      if (is === 'undo') back('steps', 'undone');
      if (is === 'redo') back('undone', 'steps');
      if (is === 'shape') fillShape();
      if (is === 'empty') {
        step();
        ctx.clearRect(0, 0, SIZE, SIZE);
        changed();
      }
      if (is === 'close') return dialog.close();
      if (is === 'done') return finish();
      isDirty = true;
      mark();
    });
    $('wide').addEventListener('input', () => { now.wide = Number($('wide').value); mark(); });
    $('own').addEventListener('input', () => { now.color = $('own').value; if (now.tool === 'gum') now.tool = 'pen'; mark(); });
    $('pair').addEventListener('change', () => { now.isPair = $('pair').checked; look(); });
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

  function load(png) {
    return new Promise((resolve) => {
      const image = new Image();
      image.onload = () => { ctx.drawImage(image, 0, 0, SIZE, SIZE); resolve(true); };
      image.onerror = () => resolve(false);
      image.src = png;
    });
  }

  async function open({ avatar, part, one = null, done }) {
    if (!dialog) build();
    const kind = KINDS[part];
    const kept = store.get(DRAFT + kind);
    const isKept = Boolean(kept?.png) && (kept.id || null) === (one?.id || null);
    const isSame = (a, b) => Avatar.drawingOf(avatar, a)?.id === Avatar.drawingOf(avatar, b)?.id;
    const others = Object.keys(KINDS).filter((other) => KINDS[other] === kind && other !== part);
    now = {
      avatar: structuredClone(avatar), kind, part, one, done, tool: 'pen', color: LINE, wide: 7, isMirror: false, isGuide: true, steps: [], undone: [],
      isPair: others.length > 0 && (!one || isSame(part, others[0])),
      body: (isKept ? kept.body : one?.body) || Avatar.drawingOf(avatar, 'torso')?.body || 'normal',
    };
    if (!Object.hasOwn(BODIES, now.body)) now.body = 'normal';
    ctx.clearRect(0, 0, SIZE, SIZE);
    if (isKept || one) await load(isKept ? kept.png : one.png);
    $('title').innerHTML = both(`${NAMES[kind][0]} tekenen`, `Draw: ${NAMES[kind][1].toLowerCase()}`);
    $('pair-field').hidden = !others.length;
    $('pair').checked = now.isPair;
    $('pair-text').innerHTML = kind === 'arm' ? both('Voor allebei de armen', 'For both arms') : both('Voor allebei de benen', 'For both legs');
    $('done').innerHTML = one ? both('Bewaren', 'Save') : `<span>${both('Klaar', 'Done')} ${coins(window.Miebux?.PRICES.draw ?? '')}</span>`;
    $('done').disabled = false;
    $('wide').value = now.wide;
    $('undo').disabled = $('redo').disabled = true;
    tell(isKept ? both('Hier was je nog mee bezig.', 'You were still working on this.') : both('Je betaalt pas als je klaar bent. Alleen jij ziet je tekening: anderen zien een gewoon onderdeel.', 'You only pay when you are done. Only you see your drawing: others see an ordinary part.'));
    mark();
    await look();
    if (dialog.open) return;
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
    const { data } = ctx.getImageData(0, 0, SIZE, SIZE);
    let count = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 128) count += 1;
    if (count < 150) return tell(both('Er staat nog bijna niks. Teken eerst iets.', 'There is almost nothing yet. Draw something first.'), true);
    const png = art.toDataURL('image/png');
    if (png.length > MAX_SIZE) return tell(both('Deze tekening is te groot om te bewaren. Gebruik iets minder losse streepjes.', 'This drawing is too big to save. Use fewer loose lines.'), true);
    const { one, kind, body, done } = now;
    const price = one ? 0 : window.Miebux?.PRICES.draw ?? Infinity;
    if (price && !(window.Miebux?.balance() >= price)) {
      keep();
      return tell(`${tooFew(price)} ${both('Je tekening blijft hier voor je bewaard.', 'Your drawing stays here for you.')}`, true);
    }
    const id = one?.id || newId();
    if (!Avatar.drawings.save({ id, kind, body, png, changed: Date.now() })) return tell(noRoom(), true);
    if (price) window.Miebux.spend(price);
    const parts = targets();
    clearTimeout(keepTimer);
    store.set(DRAFT + kind, null);
    now = null;
    dialog.close();
    done(id, parts);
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
