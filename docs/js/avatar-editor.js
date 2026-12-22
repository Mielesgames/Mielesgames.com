// The fitting room on /avatar. js/avatar.js knows the parts and draws the avatar, this file is the buttons around it.
// Every change is saved in this browser right away, so the games can use it. You can have more than one avatar,
// and the one you picked last is the one in the games (see loadAll() in js/avatar.js).

(function () {
  const $ = (id) => document.getElementById(id);
  const both = (nl, en) => `<span lang="nl">${nl}</span><span lang="en">${en}</span>`;
  const escape = (text) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const PART_ORDER = ['head', 'torso', 'rightArm', 'leftArm', 'rightLeg', 'leftLeg'];
  const SET_NAMES = { Kip: ['Kip', 'Chicken'] }; // [Dutch, English] for sets whose name is not the same in both
  // Every set that has all 6 parts gets a "Whole set" button
  const SETS = [...new Set(Avatar.ITEMS.map((i) => i.set))]
    .filter((set) => PART_ORDER.every((p) => Avatar.ITEMS.some((i) => i.part === p && i.set === set)));

  let all = Avatar.loadAll(); // {active, list}
  let avatar = all.list[all.active];
  let part = 'head';
  const canvas = $('avatar-canvas');
  const SCALE = canvas.width / Avatar.WIDTH;
  const MARGIN = 26; // room for arms that go up, in avatar units. .stage-avatar in avatar.css counts on it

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
  let cheer = 0;
  let last = 0;
  let busy = false;

  function pose(time) {
    if (still.matches) return {};
    const sway = Math.sin(time / 700);
    const p = { leftArm: -3 + sway * 2, rightArm: 3 - sway * 2, head: sway * 1.5 };
    if (cheer > 0) {
      // happy flapping, and the canvas hops (see .hop in avatar.css)
      const flap = Math.min(1, (0.8 - cheer) * 8, cheer * 5) * (20 + Math.sin(time / 60) * 6);
      p.rightArm += flap;
      p.leftArm -= flap;
    }
    return p;
  }

  async function frame(time) {
    requestAnimationFrame(frame);
    if (busy || time - last < 33) return; // about 30 frames per second is plenty
    cheer = Math.max(0, cheer - (time - last) / 1000);
    last = time;
    busy = true;
    try {
      await Avatar.draw(avatar, { scale: SCALE, margin: MARGIN, pose: pose(time), canvas });
    } finally {
      busy = false;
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
    showAll();
  }

  function showName() {
    $('name-plate').innerHTML = avatar.name ? escape(avatar.name) : both('Naamloos', 'Nameless');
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
    button.innerHTML = both(...(SET_NAMES[set] || [set, set]));
    button.addEventListener('click', () => {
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

  function choosePart(p) {
    part = p;
    showPart();
  }

  // Clicking the avatar chooses the body part under the pointer
  canvas.addEventListener('click', async (event) => {
    const box = canvas.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * (Avatar.WIDTH + MARGIN * 2) - MARGIN;
    const y = ((event.clientY - box.top) / box.height) * (Avatar.HEIGHT + MARGIN * 2) - MARGIN;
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
    const current = avatar.parts[item.part];
    test.parts[item.part] = current.item === item.item ? current : { item: item.item };
    const layer = (await Avatar.layers(test)).find((l) => l.part === item.part);
    const pic = layer.picture;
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
    ctx.imageSmoothingEnabled = item.set !== 'Sans'; // pixel art stays sharp
    ctx.drawImage(pic, left, top, w, h, (96 - w * s) / 2, (96 - h * s) / 2, w * s, h * s);
    return thumb;
  }

  let showing = 0;
  async function showPart() {
    const ticket = ++showing;
    for (const tab of $('part-tabs').children) tab.setAttribute('aria-pressed', tab.dataset.part === part);

    const items = Avatar.ITEMS.filter((i) => i.part === part);
    const thumbs = await Promise.all(items.map(thumbnail));
    if (ticket !== showing) return; // another part was chosen meanwhile

    const list = $('items');
    const focused = list.contains(document.activeElement) ? document.activeElement.dataset.item : null;
    list.replaceChildren();
    items.forEach((item, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.item = item.item;
      button.setAttribute('aria-pressed', avatar.parts[part].item === item.item);
      const label = document.createElement('span');
      label.innerHTML = both(...(item.name || [item.item, item.item]));
      button.append(thumbs[i], label);
      button.addEventListener('click', () => {
        avatar.parts[part] = { item: item.item };
        changed();
      });
      list.append(button);
      if (item.item === focused) button.focus({ preventScroll: true });
    });

    const item = Avatar.find(part, avatar.parts[part].item);
    $('colours').hidden = !item.color;
    if (item.color) swatches($('part-colours'), Avatar.COLORS, avatar.parts[part].color || item.color, (colour) => {
      avatar.parts[part] = colour === item.color ? { item: item.item } : { item: item.item, color: colour };
      changed();
    });
    $('skin').hidden = !item.skin;
    if (item.skin) swatches($('skin-colours'), Avatar.SKINS, avatar.skin, (colour) => {
      avatar.skin = colour;
      changed();
    });
  }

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
    avatar = Avatar.random(avatar.name);
    changed();
  });

  const fileName = (extension) => (avatar.name.replace(/[^\w-]+/g, '-').replace(/^-|-$/g, '') || 'avatar') + extension;

  function download(blob, name) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  $('export').addEventListener('click', () => {
    download(new Blob([JSON.stringify(Avatar.clean(avatar), null, 2)], { type: 'application/json' }), fileName('.json'));
    say(both('Je avatar staat in je downloads. Met Importeren zet je hem terug, ook op een andere computer.',
      'Your avatar is in your downloads. Import puts it back, also on another computer.'));
  });

  $('photo').addEventListener('click', async () => {
    const photo = await Avatar.draw(avatar, { scale: 4 });
    photo.toBlob((blob) => download(blob, fileName('.png')));
  });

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
      const json = JSON.parse(await file.text());
      if (!json || typeof json !== 'object' || typeof json.parts !== 'object') throw new Error('no avatar');
      if (isFull()) {
        say(both(`Je hebt al ${Avatar.MAX} avatars. Gooi er eerst een weg.`, `You already have ${Avatar.MAX} avatars. Throw one away first.`), true);
        return;
      }
      if (isUntouched()) all.list = [];
      wear(all.list.length, Avatar.clean(json));
      say(both('Avatar geïmporteerd. Hij staat bij je avatars.', 'Avatar imported. You find it with your avatars.'));
    } catch {
      say(both('Dat bestand is geen avatar. Kies een .json-bestand dat je met Exporteren hebt gemaakt.',
        'That file is not an avatar. Choose a .json file you made with Export.'), true);
    }
  });

  // Changed in another tab
  window.addEventListener('storage', (event) => {
    if (event.key !== Avatar.KEY && event.key !== Avatar.KEY_ALL) return;
    all = Avatar.loadAll();
    avatar = all.list[all.active];
    showName();
    showPart();
    showAll();
  });

  showName();
  showPart();
  showAll();
  requestAnimationFrame(frame);
})();
