// The fitting room on /avatar. js/avatar.js knows the parts and draws the avatar, this file is the buttons around it.
// Every change is saved in this browser right away, so the games can use it. You can have more than one avatar,
// and the one you picked last is the one in the games (see loadAll() in js/avatar.js).

(function () {
  const $ = (id) => document.getElementById(id);
  const both = (nl, en) => `<span lang="nl">${nl}</span><span lang="en">${en}</span>`;
  const escape = (text) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const { KINDS, TIMES, FEET, paint: paintOn } = Bewegen;
  const PART_ORDER = ['head', 'torso', 'rightArm', 'leftArm', 'rightLeg', 'leftLeg'];
  const SET_NAMES = { 'Boer Harm': ['Boer Harm', 'Farmer Harm'], Kip: ['Kip', 'Chicken'], Crimineel: ['Crimineel', 'Criminal'] }; // [Dutch, English] for sets whose name is not the same in both
  // Every set that has all 6 parts gets a "Whole set" button
  const SETS = [...new Set(Avatar.ITEMS.map((i) => i.set))]
    .filter((set) => PART_ORDER.every((p) => Avatar.ITEMS.some((i) => i.part === p && i.set === set)));

  // What you have to earn on the homepage first: the achievement of js/eggs.js, and how to get it. Who wears it already keeps it
  const NEEDS = {
    Crimineel: ['ontsnapt', 'Nog op slot. Laat eerst een dief op de homepage ontsnappen.', 'Still locked. First let a thief on the homepage get away.'],
    politie: ['burgerarrest', 'Nog op slot. Houd eerst een dief op de homepage tegen: klik op hem.', 'Still locked. First stop a thief on the homepage: click on him.'],
    kerst: ['kerst', 'Nog op slot. Kom langs met kerst: 24, 25 of 26 december.', 'Still locked. Come by at Christmas: 24, 25 or 26 December.'],
  };
  // What is still in the shop (js/koopwaar.js) is not here, only the way to it. good: the first one you see there
  function toShop(kind) {
    const good = Koopwaar.GOODS.find((one) => one.kind === kind && !Koopwaar.has(one));
    if (!good) return [];
    const link = document.createElement('a');
    link.className = 'draw-new';
    link.href = `/winkel#${good.id}`;
    link.innerHTML = `<b aria-hidden="true">🛍️</b><span>${both('Naar de winkel', 'To the shop')}</span>`;
    return [link];
  }
  const isLocked = (id) => Boolean(NEEDS[id]) && !Eggs.has(NEEDS[id][0]);
  function lock(button, id) { // true: he cannot have it yet
    button.classList.toggle('is-locked', isLocked(id));
    if (!isLocked(id)) return;
    button.insertAdjacentHTML('beforeend', `<b class="lock" aria-hidden="true">🔒</b><span class="visually-hidden">${both('op slot', 'locked')}</span>`);
  }
  function mayWear(id) {
    if (isLocked(id)) say(both(...NEEDS[id].slice(1)), true);
    return !isLocked(id);
  }

  let all = Avatar.loadAll(); // {active, list}
  let avatar = all.list[all.active];
  let part = 'head';
  const canvas = $('avatar-canvas');
  const SCALE = canvas.width / Avatar.WIDTH;
  const MARGIN = 80; // room for arms that go up, in avatar units. .stage-avatar in avatar.css counts on it

  // ---------- saving ----------
  function store() {
    all.list[all.active] = avatar;
    if (!Avatar.saveAll(all)) {
      say(both('Kon je avatar niet bewaren in deze browser (privémodus?). Exporteer hem om hem te houden.',
        'Could not save your avatar in this browser (private mode?). Export it to keep it.'), true);
    }
  }

  function say(html, bad = false) {
    $('status').innerHTML = html;
    $('status').classList.toggle('bad', bad);
  }

  // ---------- the avatar on the stage, with a little idle movement ----------
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  canvas.width = (Avatar.WIDTH + MARGIN * 2) * SCALE;
  canvas.height = (Avatar.HEIGHT + MARGIN * 2) * SCALE;
  let cheer = 0;
  let last = 0;
  let busy = false;

  function pose(time) {
    if (still.matches) return {};
    const p = Avatar.move(avatar, 'idle', time / 1000 / TIMES.idle[0]);
    if (cheer > 0) {
      // happy flapping, and the canvas hops (see .hop in avatar.css)
      const flap = Math.min(1, (0.8 - cheer) * 8, cheer * 5) * (20 + Math.sin(time / 60) * 6);
      p.rightArm = (p.rightArm || 0) + flap;
      p.leftArm = (p.leftArm || 0) - flap;
    }
    return p;
  }

  let playing = null; // {kind, start}: the move you just chose, on the stage

  const movePose = (kind, seconds) => Bewegen.pose(avatar, kind, seconds);

  const WIDE_IDLES = ['hoelahoep', 'spierballen', 'rondkijken', 'dansen', 'telefoon']; // with an arm that would not fit on the stage
  let zoom = 1;
  async function frame(time) {
    requestAnimationFrame(frame);
    if (busy || time - last < 33) return; // about 30 frames per second is plenty
    cheer = Math.max(0, cheer - (time - last) / 1000);
    last = time;
    busy = true;
    try {
      const parts = await Avatar.layers(avatar);
      let p = pose(time);
      let goal = WIDE_IDLES.includes(avatar.moves.idle) && !still.matches ? 0.74 : 1;
      if (playing) {
        const seconds = Math.max(0, (time - playing.start) / 1000);
        const [length, rest] = TIMES[playing.kind];
        if (seconds > (Avatar.LOOPS.includes(playing.kind) ? length * (length > 2 ? 1 : 3) : length + rest)) playing = null;
        else {
          p = movePose(playing.kind, seconds);
          goal = ['death', 'fly', 'swim', 'attack', 'slide'].includes(playing.kind) ? 0.55 : 0.64;
        }
      }
      zoom += (goal - zoom) * 0.3;
      paintOn(canvas, parts, p, SCALE, zoom, canvas.width / 2, (MARGIN + FEET) * SCALE);
      showMoves(parts, time);
    } finally {
      busy = false;
    }
  }

  // ---------- what it is like ----------
  function showNatures() {
    const now = Avatar.natureOf(avatar);
    $('natures').replaceChildren(...[null, ...Object.keys(Avatar.NATURES)].map((id) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.nature = id || '';
      const { icon, name } = id ? Avatar.NATURES[id] : { icon: '🎲', name: ['Vanzelf', 'By itself'] };
      button.innerHTML = `<i aria-hidden="true">${icon}</i> ${both(...name)}`;
      button.setAttribute('aria-pressed', (avatar.nature || null) === id);
      button.addEventListener('click', () => {
        if (id) avatar.nature = id;
        else delete avatar.nature;
        store();
        showNatures();
        $('natures').querySelector('[aria-pressed="true"]').focus();
      });
      return button;
    }));
    const { icon, name, text } = Avatar.NATURES[now];
    const own = avatar.nature ? ['', ''] : [`${icon} ${name[0]}, dat zie je zo. `, `${icon} ${name[1]}, you can tell. `];
    $('nature-text').innerHTML = both(own[0] + text[0], own[1] + text[1]);
  }

  // ---------- how it moves ----------
  let kind = 'idle';
  let movesStart = 0;

  for (const k in KINDS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.kind = k;
    button.innerHTML = both(...KINDS[k]);
    button.addEventListener('click', () => {
      kind = k;
      listMoves();
    });
    $('move-tabs').append(button);
  }

  function listMoves() {
    for (const tab of $('move-tabs').children) tab.setAttribute('aria-pressed', tab.dataset.kind === kind);
    movesStart = performance.now();
    $('moves').replaceChildren(...Avatar.MOVES[kind].filter(({ id }) => id === avatar.moves[kind] || !Koopwaar.isLocked(kind, id)).map((move) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.move = move.id;
      const picture = document.createElement('canvas');
      picture.width = picture.height = 144;
      const label = document.createElement('span');
      label.innerHTML = both(...move.name);
      button.append(picture, label);
      button.addEventListener('click', () => {
        avatar.moves[kind] = move.id;
        store();
        markMoves();
        if (!still.matches) playing = { kind, start: performance.now() };
      });
      return button;
    }), ...toShop(kind));
    markMoves();
  }

  addEventListener('gekocht', () => { listMoves(); showPart(); });

  function markMoves() {
    for (const button of $('moves').querySelectorAll('button')) button.setAttribute('aria-pressed', avatar.moves[kind] === button.dataset.move);
  }

  // Your avatar does every move of this tab, in the buttons
  let movesSeen = true;
  new IntersectionObserver(([entry]) => { movesSeen = entry.isIntersecting; }).observe($('moves'));
  function showMoves(parts, time) {
    if (!movesSeen) return;
    const [length, rest] = TIMES[kind];
    const seconds = still.matches ? length * (kind === 'death' ? 1 : 0.3) : (Math.max(0, time - movesStart) / 1000) % (length + rest);
    for (const button of $('moves').querySelectorAll('button')) {
      const worn = avatar.moves[kind];
      avatar.moves[kind] = button.dataset.move;
      const p = movePose(kind, seconds);
      avatar.moves[kind] = worn;
      paintOn(button.firstChild, parts, p, kind === 'jump' || kind === 'attack' ? 0.38 : 0.43, 1, 72, 134);
    }
  }

  function changed() {
    cheer = 0.8; // a little hop when something changes
    canvas.classList.remove('hop');
    void canvas.offsetWidth;
    if (!still.matches) canvas.classList.add('hop');
    store();
    showName();
    showPart();
    markMoves();
    showNatures();
    showAll();
    showSketches();
  }

  function showName() {
    $('name-plate').innerHTML = avatar.name ? escape(avatar.name) : both('Naamloos', 'Nameless');
    $('draw-edit').lastElementChild.innerHTML = avatar.name ? both(`${escape(avatar.name)} aanpassen`, `Edit ${escape(avatar.name)}`) : both('Deze avatar aanpassen', 'Edit this avatar');
    if (document.activeElement !== $('avatar-name')) $('avatar-name').value = avatar.name;
  }

  // ---------- your avatars ----------
  // Puts on one of your avatars. Give an avatar to add a new one.
  function wear(index, fresh) {
    if (fresh) all.list.push(fresh);
    all.active = index;
    avatar = all.list[index];
    changed();
  }

  // The visitor never changed anything: then a new avatar takes the place of the standard one
  const isUntouched = () => all.list.length === 1 && !Avatar.saved();
  const isFull = () => all.list.length >= Avatar.MAX;

  let showingAll = 0;
  async function showAll() {
    const ticket = ++showingAll;
    const pictures = await Promise.all(all.list.map((a) => Avatar.draw(a, { scale: 0.6 })));
    if (ticket !== showingAll) return; // something changed meanwhile

    const box = $('my-avatars');
    const focused = box.contains(document.activeElement);
    box.replaceChildren();
    all.list.forEach((a, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-pressed', i === all.active);
      const label = document.createElement('span');
      label.innerHTML = a.name ? escape(a.name) : both('Naamloos', 'Nameless');
      button.append(pictures[i], label);
      button.addEventListener('click', () => {
        wear(i);
        say('');
      });
      box.append(button);
      if (focused && i === all.active) button.focus({ preventScroll: true });
    });
    if (!isFull()) {
      const add = document.createElement('button');
      add.type = 'button';
      add.className = 'new-avatar';
      add.innerHTML = `<b aria-hidden="true">+</b><span>${both('Nieuw', 'New')}</span>`;
      add.addEventListener('click', () => {
        wear(all.list.length, Avatar.clean(null));
        say(both('Nieuwe avatar. De andere blijven gewoon bewaard.', 'New avatar. The others are still there.'));
      });
      box.append(add);
    }
    calmDown();
  }

  // Two clicks, so nobody loses an avatar by accident
  let sure = false;
  function calmDown() {
    sure = false;
    $('throw-away').hidden = all.list.length < 2;
    $('throw-away').innerHTML = both('Deze avatar weggooien', 'Throw this avatar away');
  }
  $('throw-away').addEventListener('blur', calmDown);
  $('throw-away').addEventListener('click', () => {
    if (!sure) {
      sure = true;
      $('throw-away').innerHTML = both('Echt weggooien? Klik nog een keer', 'Really throw it away? Click again');
      return;
    }
    all.list.splice(all.active, 1);
    wear(Math.max(0, all.active - 1));
    say(both('Weggegooid.', 'Thrown away.'));
  });

  // ---------- complete sets ----------
  const sets = document.createElement('div');
  sets.className = 'sets';
  sets.innerHTML = `<h3>${both('Hele set', 'Whole set')}</h3>`;
  for (const set of SETS) {
    const button = document.createElement('button');
    button.type = 'button';
    const name = () => {
      button.innerHTML = both(...(SET_NAMES[set] || [set, set]));
      lock(button, set);
    };
    name();
    addEventListener('prestatie', name);
    button.addEventListener('click', () => {
      if (!mayWear(set)) return;
      for (const p of PART_ORDER) {
        const item = Avatar.ITEMS.find((i) => i.part === p && i.set === set);
        if (item) avatar.parts[p] = { item: item.item };
      }
      changed();
    });
    sets.append(button);
  }
  $('part-tabs').before(sets);

  // ---------- body part tabs ----------
  for (const p of PART_ORDER) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.part = p;
    button.innerHTML = both(...Avatar.PARTS[p].name);
    button.addEventListener('click', () => choosePart(p));
    $('part-tabs').append(button);
  }
  const hatTab = document.createElement('button');
  hatTab.type = 'button';
  hatTab.dataset.part = 'hat';
  hatTab.innerHTML = both('Hoed', 'Hat');
  hatTab.addEventListener('click', () => choosePart('hat'));
  $('part-tabs').append(hatTab);

  function choosePart(p) {
    part = p;
    showPart();
  }

  // Clicking the avatar chooses the body part under the pointer
  canvas.addEventListener('click', async (event) => {
    const box = canvas.getBoundingClientRect();
    let x = ((event.clientX - box.left) / box.width) * (Avatar.WIDTH + MARGIN * 2) - MARGIN;
    let y = ((event.clientY - box.top) / box.height) * (Avatar.HEIGHT + MARGIN * 2) - MARGIN;
    x = Avatar.WIDTH / 2 + (x - Avatar.WIDTH / 2) / zoom;
    y = FEET + (y - FEET) / zoom;
    const layers = await Avatar.layers(avatar);
    for (const layer of layers.reverse()) {
      const px = Math.floor(((x - layer.x) / layer.size) * layer.picture.width);
      const py = Math.floor(((y - layer.y) / layer.size) * layer.picture.height);
      if (px < 0 || py < 0 || px >= layer.picture.width || py >= layer.picture.height) continue;
      if (layer.picture.getContext('2d').getImageData(px, py, 1, 1).data[3] > 40) {
        choosePart(layer.part);
        $('items').querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
        return;
      }
    }
  });

  // ---------- the items of one body part ----------
  // A picture of one item in the current colours, cut to its size
  async function thumbnail(item) {
    const test = structuredClone(avatar);
    delete test.hat;
    // Just like a click on it: Super Gerit alone on one part would turn into Boer Harm, see clean() in js/avatar.js
    if (avatar.parts[item.part].item !== item.item || avatar.parts[item.part].drawing) Avatar.wear(test, item.part, item.item);
    const layer = (await Avatar.layers(test)).find((l) => l.part === item.part);
    return cut(layer.picture, item.set === 'Sans');
  }
  // isSharp: pixel art stays sharp
  function cut(pic, isSharp = false) {
    const data = pic.getContext('2d').getImageData(0, 0, pic.width, pic.height).data;
    let left = pic.width, top = pic.height, right = 0, bottom = 0;
    for (let y = 0; y < pic.height; y++) {
      for (let x = 0; x < pic.width; x++) {
        if (data[(y * pic.width + x) * 4 + 3] > 20) {
          left = Math.min(left, x); right = Math.max(right, x);
          top = Math.min(top, y); bottom = Math.max(bottom, y);
        }
      }
    }
    const thumb = document.createElement('canvas');
    thumb.width = thumb.height = 96;
    const w = right - left + 1, h = bottom - top + 1, s = Math.min(88 / w, 88 / h);
    const ctx = thumb.getContext('2d');
    ctx.imageSmoothingEnabled = !isSharp;
    ctx.drawImage(pic, left, top, w, h, (96 - w * s) / 2, (96 - h * s) / 2, w * s, h * s);
    return thumb;
  }

  let showing = 0;
  async function showPart() {
    const ticket = ++showing;
    for (const tab of $('part-tabs').children) tab.setAttribute('aria-pressed', tab.dataset.part === part);

    $('drawing-actions').hidden = true;
    if (part === 'hat') return showHats();
    const own = Avatar.drawingOf(avatar, part);
    const drawings = Avatar.drawings.list().filter((one) => one.kind === Avatar.drawings.KINDS[part]);
    const items = Avatar.ITEMS.filter((i) => i.part === part);
    const thumbs = await Promise.all(items.map(thumbnail));
    const drawn = await Promise.all(drawings.map(async (one) => {
      const test = structuredClone(avatar);
      delete test.hat;
      draw(test, [part], one.id);
      return cut((await Avatar.layers(test)).find((layer) => layer.part === part).picture);
    }));
    if (ticket !== showing) return; // another part was chosen meanwhile

    const list = $('items');
    const focused = list.contains(document.activeElement) ? document.activeElement.dataset.item : null;
    list.replaceChildren();
    items.forEach((item, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.item = item.item;
      const isOn = !own && avatar.parts[part].item === item.item;
      button.setAttribute('aria-pressed', isOn);
      const label = document.createElement('span');
      label.innerHTML = both(...(item.name || [item.item, item.item]));
      button.append(thumbs[i], label);
      if (!isOn) lock(button, item.set);
      button.addEventListener('click', () => {
        if (!isOn && !mayWear(item.set)) return;
        Avatar.wear(avatar, part, item.item);
        changed();
      });
      list.append(button);
      if (item.item === focused) button.focus({ preventScroll: true });
    });
    // What was drawn is together, under its own title
    const title = document.createElement('h3');
    title.textContent = 'Custom avatars';
    list.append(title);
    drawings.forEach((one, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.item = one.id;
      button.setAttribute('aria-pressed', own?.id === one.id);
      const label = document.createElement('span');
      nameDrawing(label, one);
      button.append(drawn[i], label);
      button.addEventListener('click', () => {
        draw(avatar, [part], one.id);
        changed();
      });
      list.append(button);
      if (one.id === focused) button.focus({ preventScroll: true });
    });
    const pencil = document.createElement('button');
    pencil.type = 'button';
    pencil.className = 'draw-new';
    pencil.innerHTML = `<b aria-hidden="true">✏️</b><span>${both('Zelf tekenen', 'Draw it yourself')}</span>`;
    pencil.addEventListener('click', () => {
      if (Avatar.drawings.list().length < Avatar.drawings.MAX) openDrawing(null);
      else say(both(`Je hebt al ${Avatar.drawings.MAX} tekeningen. Gooi er eerst een weg.`, `You already have ${Avatar.drawings.MAX} drawings. Throw one away first.`), true);
    });
    list.append(pencil);
    if (own) showDrawing(own);

    const item = Avatar.find(part, avatar.parts[part].item);
    $('colours').hidden = !item.color || Boolean(own);
    if (item.color && !own) swatches($('part-colours'), Avatar.COLORS, avatar.parts[part].color || item.color, (colour) => {
      avatar.parts[part] = colour === item.color ? { item: item.item } : { item: item.item, color: colour };
      changed();
    });
    $('skin').hidden = !item.skin || Boolean(own);
    if (item.skin && !own) swatches($('skin-colours'), Avatar.SKINS, avatar.skin, (colour) => {
      avatar.skin = colour;
      changed();
    });
  }

  // ---------- drawn by yourself: js/tekenen.js ----------
  // The name can come from a file of somebody else: only as text
  function nameDrawing(el, one) {
    if (one.name) el.textContent = one.name;
    else el.innerHTML = one.isBought ? both('Van een ander', 'From somebody') : both('Mijn tekening', 'My drawing');
  }
  // Who is not a friend does not get the drawing: he sees the item
  function draw(target, parts, id) {
    for (const p of parts) {
      Avatar.wear(target, p, 'Template');
      target.parts[p].drawing = id;
    }
  }
  function openDrawing(one, isWhole = false, sketch = null) {
    Tekenen.open({
      avatar,
      part: isWhole ? null : part,
      one,
      sketch,
      done(drawn, moves) {
        for (const { id, parts } of drawn) draw(avatar, parts, id);
        Object.assign(avatar.moves, moves);
        changed();
        if (!drawn.length) return say(both('Je avatar beweegt nu anders.', 'Your avatar moves in another way now.'));
        say(both('Je tekening zit op je avatar.', 'Your drawing is on your avatar.'));
        Eggs.unlock('zelfgetekend');
      },
    });
  }
  // A new avatar, on an empty sheet. The one you are wearing stays as it is. With a sketch: goes on with that
  const empty = () => Avatar.clean(null);
  function openNew(sketch = null) {
    if (isFull() && !isUntouched()) return say(both(`Je hebt al ${Avatar.MAX} avatars. Gooi er eerst een weg.`, `You already have ${Avatar.MAX} avatars. Throw one away first.`), true);
    if (!sketch && !Tekenen.sketches.shelve()) return say(both('Er is geen plek meer voor een schets, en je vorige tekening is nog niet af. Maak eerst een schets af, of gooi er een weg.', 'There is no room for another sketch, and your last drawing is not finished. Finish a sketch first, or throw one away.'), true);
    const fresh = empty();
    Tekenen.open({
      avatar: fresh, isNew: true, sketch,
      done(drawn, moves) {
        for (const { id, parts } of drawn) draw(fresh, parts, id);
        Object.assign(fresh.moves, moves);
        if (isUntouched()) all.list = [];
        wear(all.list.length, fresh);
        say(both('Je nieuwe avatar staat bij Mijn avatars. Geef hem nog een naam!', 'Your new avatar is in My avatars. Now give it a name!'));
        Eggs.unlock('zelfgetekend');
      },
    });
  }
  $('draw-whole').addEventListener('click', () => openNew());
  $('draw-edit').addEventListener('click', () => openDrawing(null, true));

  // What is not finished. A whole avatar becomes a new one. A part you see on the avatar you are wearing now, and that is the one that gets it
  const SKETCH_NAMES = Avatar.drawings.NAMES;
  let showingSketches = 0;
  const wearerOf = (one) => (Tekenen.sketches.isNew(one) ? empty() : avatar);
  async function showSketches() {
    const ticket = ++showingSketches;
    const list = Tekenen.sketches.list();
    const pictures = await Promise.all(list.map((one) => Tekenen.sketches.picture(one, wearerOf(one))));
    if (ticket !== showingSketches) return;
    $('sketches').hidden = !list.length;
    $('my-sketches').replaceChildren(...list.map((one, i) => {
      const box = document.createElement('div');
      const go = document.createElement('button');
      go.type = 'button';
      const label = document.createElement('span');
      label.innerHTML = one.boxes ? both('Hele avatar', 'Whole avatar') : both(...SKETCH_NAMES[Avatar.drawings.KINDS[one.part]]);
      go.append(pictures[i], label);
      go.addEventListener('click', () => (Tekenen.sketches.isNew(one) ? openNew(one) : openDrawing(null, false, one)));
      const take = document.createElement('button');
      take.type = 'button';
      take.innerHTML = both('Downloaden', 'Download');
      take.addEventListener('click', async () => AvatarGif.open({
        ...await Tekenen.sketches.look(one, wearerOf(one)),
        name: 'schets',
        file: {
          label: both('Schets downloaden', 'Download the sketch'),
          async save() {
            download(await SchetsBestand.pack(one), `schets-${new Date(one.changed).toISOString().slice(0, 16).replace(/[T:]/g, '-')}${SchetsBestand.EXTENSION}`);
            return both('De schets staat in je downloads. Met Importeren zet je hem terug, en dan teken je verder.', 'The sketch is in your downloads. Import puts it back, and then you can go on with it.');
          },
        },
      }));
      const away = document.createElement('button');
      away.type = 'button';
      away.className = 'throw-away';
      away.innerHTML = both('Weggooien', 'Throw away');
      let isSure = false;
      away.addEventListener('click', () => {
        if (isSure) return Tekenen.sketches.remove(one.sketch);
        isSure = true;
        away.innerHTML = both('Echt weg?', 'Really?');
      });
      box.append(go, take, away);
      return box;
    }));
  }
  addEventListener('schets', showSketches);
  Tekenen.sketches.shelve();
  showSketches();
  let isNaming = false;
  function showDrawing(one) {
    const box = $('drawing-actions');
    const button = (text, action) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.innerHTML = both(...text);
      el.addEventListener('click', () => action(el));
      return el;
    };
    let isSure = false;
    const field = document.createElement('label');
    field.className = 'name-field';
    field.innerHTML = `<span>${both('Naam van deze tekening', 'Name of this drawing')}</span><input autocomplete="off" spellcheck="false" maxlength="${Avatar.drawings.MAX_NAME}">`;
    const input = field.querySelector('input');
    input.value = one.name || '';
    input.addEventListener('keydown', (event) => { if (event.key === 'Enter') input.blur(); });
    const keep = (change) => {
      const next = Avatar.drawings.clean({ ...one, ...change, changed: Date.now() });
      isNaming = true; // the list stays, or the button that is clicked now would be gone
      const isSaved = Avatar.drawings.save(next);
      isNaming = false;
      if (isSaved) one = next;
      else say(both('Er is geen plek meer in deze browser.', 'There is no room left in this browser.'), true);
      return isSaved;
    };
    // js/voorbijgangers.js: what he says about his hands has to be true
    const hand = document.createElement('label');
    hand.className = 'name-field';
    hand.innerHTML = `<span>${both('Vingers aan deze hand', 'Fingers on this hand')}</span><input type="number" inputmode="numeric" min="0" max="${Avatar.drawings.MAX_FINGERS}" placeholder="?">`;
    const count = hand.querySelector('input');
    count.value = one.fingers ?? '';
    count.addEventListener('keydown', (event) => { if (event.key === 'Enter') count.blur(); });
    count.addEventListener('change', () => {
      const many = count.value === '' ? undefined : Math.max(0, Math.min(Avatar.drawings.MAX_FINGERS, Math.round(Number(count.value))));
      keep({ fingers: many });
      count.value = one.fingers ?? '';
    });
    input.addEventListener('change', () => {
      if (!keep({ name: input.value })) return;
      input.value = one.name || '';
      const label = document.querySelector(`#items [data-item="${one.id}"] span`);
      if (label) nameDrawing(label, one);
    });
    box.replaceChildren(
      field,
      ...(one.kind === 'arm' ? [hand] : []),
      ...(one.isBought ? [] : [button(['Aanpassen (gratis)', 'Change it (free)'], () => openDrawing(one))]),
      button(['Tekening weggooien', 'Throw drawing away'], (el) => {
        if (!isSure) {
          isSure = true;
          el.innerHTML = both('Echt weg? Je krijgt geen Miebux terug', 'Really? You get no Miebux back');
          return;
        }
        for (const other of all.list) for (const p of PART_ORDER) if (other.parts[p].drawing === one.id) delete other.parts[p].drawing;
        Avatar.drawings.remove(one.id);
        changed();
        say(both('Tekening weggegooid.', 'Drawing thrown away.'));
      }),
    );
    box.hidden = false;
  }
  addEventListener('tekening', () => { if (!isNaming) { showPart(); showAll(); } });

  // One of them on your head, or nothing
  function showHats() {
    $('colours').hidden = true;
    $('skin').hidden = true;
    const isBusy = $('items').contains(document.activeElement);
    $('items').replaceChildren(...[null, ...Object.keys(Avatar.HATS).filter((id) => id === avatar.hat || !Koopwaar.isLocked('hat', id))].map((id) => {
      const button = document.createElement('button');
      button.type = 'button';
      const isOn = (avatar.hat || null) === id;
      button.setAttribute('aria-pressed', isOn);
      const thumb = id ? Koopwaar.picture(id) : document.createElement('canvas');
      if (!id) thumb.width = thumb.height = 96;
      const label = document.createElement('span');
      label.innerHTML = id ? both(...Avatar.HATS[id].name) : both('Geen hoed', 'No hat');
      button.append(thumb, label);
      if (id && !isOn) lock(button, id);
      button.addEventListener('click', () => {
        if (id && !isOn && !mayWear(id)) return;
        if (id) avatar.hat = id;
        else delete avatar.hat;
        changed();
      });
      return button;
    }), ...toShop('hat'));
    if (isBusy) $('items').querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
  }
  addEventListener('prestatie', () => {
    if ($('status').classList.contains('bad')) say(''); // it can be about the lock that is open now
    showPart();
  });

  function swatches(box, colours, current, choose) {
    box.replaceChildren();
    const list = colours.includes(current) ? colours : [...colours, current];
    for (const colour of list) {
      const button = document.createElement('button');
      button.type = 'button';
      button.style.background = colour;
      button.setAttribute('aria-label', colour);
      button.setAttribute('aria-pressed', colour === current);
      button.addEventListener('click', () => choose(colour));
      box.append(button);
    }
    // Any other colour
    const own = document.createElement('label');
    own.className = 'own-colour';
    own.innerHTML = `<span class="visually-hidden">${both('Eigen kleur', 'Your own colour')}</span>`;
    const input = document.createElement('input');
    input.type = 'color';
    input.value = current;
    input.addEventListener('change', () => choose(input.value.toLowerCase()));
    own.append(input);
    box.append(own);
  }

  // ---------- name and buttons ----------
  $('avatar-name').addEventListener('input', (event) => {
    avatar.name = event.target.value.slice(0, 20);
    store();
    showName();
    showAll();
  });

  $('random').addEventListener('click', () => {
    const { hat, nature } = avatar;
    do avatar = Avatar.random(avatar.name);
    while (PART_ORDER.some((p) => isLocked(Avatar.find(p, avatar.parts[p].item).set)));
    for (const k in Avatar.MOVES) {
      const free = Avatar.MOVES[k].filter(({ id }) => !Koopwaar.isLocked(k, id) && id !== 'moonwalk');
      if (Koopwaar.isLocked(k, avatar.moves[k])) avatar.moves[k] = free[Math.floor(Math.random() * free.length)].id;
    }
    if (hat) avatar.hat = hat;
    if (nature) avatar.nature = nature;
    changed();
  });

  const fileName = (extension) => (avatar.name.replace(/[^\w-]+/g, '-').replace(/^-|-$/g, '') || 'avatar') + extension;

  const download = AvatarGif.save;

  $('export').addEventListener('click', async () => {
    download(await AvatarBestand.pack(avatar), fileName(AvatarBestand.EXTENSION));
    say(both('Je avatar staat in je downloads. Met Importeren zet je hem terug, ook op een andere computer.',
      'Your avatar is in your downloads. Import puts it back, also on another computer.'));
  });

  $('photo').addEventListener('click', async () => {
    const photo = await Avatar.draw(avatar, { scale: 4 });
    photo.toBlob((blob) => download(blob, fileName('.png')));
  });

  $('try').addEventListener('click', async () => Testbaan.open({ avatar: structuredClone(avatar), parts: await Avatar.layers(avatar) }));
  $('gif').addEventListener('click', async () => AvatarGif.open({ avatar: structuredClone(avatar), parts: await Avatar.layers(avatar), name: fileName('') }));

  $('wanted').addEventListener('click', async () => {
    const poster = await Gezocht.draw(avatar, getLanguage());
    poster.toBlob((blob) => {
      download(blob, fileName(getLanguage() === 'nl' ? '-gezocht.png' : '-wanted.png'));
      say(both('De poster staat in je downloads. Hang hem niet op bij de politie.', 'The poster is in your downloads. Do not hang it up at the police station.'));
      Eggs.unlock('gezocht');
    });
  });

  $('import').addEventListener('click', () => $('import-file').click());
  $('import-file').addEventListener('change', async (event) => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    try {
      if (await SchetsBestand.is(file)) {
        const isIn = Tekenen.sketches.add(await SchetsBestand.open(file));
        say(isIn ? both('Schets geïmporteerd. Hij staat bij je schetsen.', 'Sketch imported. You find it with your sketches.')
          : both('Er is geen plek meer voor een schets. Maak er eerst een af, of gooi er een weg.', 'There is no room for another sketch. Finish one first, or throw one away.'), !isIn);
        return;
      }
      const { avatar: imported, drawings } = await AvatarBestand.open(file);
      if (isFull()) {
        say(both(`Je hebt al ${Avatar.MAX} avatars. Gooi er eerst een weg.`, `You already have ${Avatar.MAX} avatars. Throw one away first.`), true);
        return;
      }
      // What he has to earn himself first does not come along
      let isLess = false;
      for (const p of PART_ORDER) {
        if (!isLocked(Avatar.find(p, imported.parts[p].item).set)) continue;
        Avatar.wear(imported, p, 'Template');
        isLess = true;
      }
      if (imported.hat && (isLocked(imported.hat) || Koopwaar.isLocked('hat', imported.hat))) {
        delete imported.hat;
        isLess = true;
      }
      for (const k in Avatar.MOVES) {
        if (!Koopwaar.isLocked(k, imported.moves[k])) continue;
        imported.moves[k] = Avatar.MOVES[k][0].id;
        isLess = true;
      }
      const fresh = drawings.filter((one) => !Avatar.drawings.has(one.id));
      if (fresh.length) {
        const answer = await Tekenen.buy(imported, fresh);
        if (!answer) return;
        if (answer === 'without') for (const p of PART_ORDER) if (fresh.some((one) => one.id === imported.parts[p].drawing)) delete imported.parts[p].drawing;
      }
      if (isUntouched()) all.list = [];
      wear(all.list.length, imported);
      say(both(`Avatar geïmporteerd. Hij staat bij je avatars.${isLess ? ' Wat bij jou nog op slot zit, is vervangen.' : ''}`, `Avatar imported. You find it with your avatars.${isLess ? ' What is still locked for you was replaced.' : ''}`));
    } catch (error) {
      if (error.isNewer) {
        say(both('Dit bestand komt van een nieuwere versie van de site. Ververs de pagina en probeer het nog eens.',
          'This file is from a newer version of the site. Refresh the page and try again.'), true);
        return;
      }
      say(both('Dat bestand is geen avatar of schets, of het is kapot. Kies een .mgavatar-bestand dat je met Exporteren hebt gemaakt, of een .mgschets-bestand. Een oud .json-bestand mag ook.',
        'That file is not an avatar or a sketch, or it is broken. Choose a .mgavatar file you made with Export, or a .mgschets file. An old .json file works too.'), true);
    }
  });

  // Changed in another tab
  window.addEventListener('storage', (event) => {
    if (event.key !== Avatar.KEY && event.key !== Avatar.KEY_ALL) return;
    all = Avatar.loadAll();
    avatar = all.list[all.active];
    showName();
    showPart();
    markMoves();
    showNatures();
    showAll();
  });

  showName();
  showPart();
  listMoves();
  showNatures();
  showAll();
  requestAnimationFrame(frame);
})();
