// Mielesgames avatars: you build one on /avatar, and the games on this site use it.
//
// One file for the editor, the games and other websites:
//
//   <script src="https://mielesgames.nl/js/avatar.js"></script>
//   const avatar = Avatar.load();                 // the avatar saved in this browser (or the default one)
//   const canvas = await Avatar.draw(avatar);     // a <canvas> with the avatar on it
//   const canvas = await Avatar.draw(avatar, {scale: 3, pose: {rightArm: 150}});  // bigger, waving
//
// A game that moves the avatar every frame loads the parts once and paints them itself:
//
//   const parts = await Avatar.layers(avatar);
//   Avatar.paint(ctx, parts, {leftLeg: 20, rightLeg: -20});   // in avatar units, 130 x 260
//
// An avatar is plain JSON, so it can be exported and imported:
//
//   {"version": 1, "name": "Miel", "skin": "#eecf98",
//    "parts": {"head": {"item": "Kip"}, "torso": {"item": "Template", "color": "#2e86de"}, ...}}
//
// Add a part: draw a PNG in the same frame as the Template part of that body part (heads are
// 200 x 200, the rest 300 x 300, with the arm or leg hanging down from the middle at the top),
// put it in assets/AvatarItems/<folder>/ and add a line to ITEMS below. See README.md.

(function () {
  // The images are next to this script, also when another website loads it
  const script = document.currentScript;
  const BASE = new URL('../assets/AvatarItems/', script ? script.src : location.href).href;

  // Where every part goes, in avatar units. The whole avatar is 130 wide and 260 high.
  // x, y and size are the frame of the PNG. pivot is the joint the part turns around in a pose.
  const PARTS = {
    head: { folder: 'Heads', x: 21, y: 14, size: 85, pivot: [63, 81], name: ['Hoofd', 'Head'] },
    torso: { folder: 'Torsos', x: 5, y: 61, size: 119, pivot: [64, 150], name: ['Romp', 'Torso'] },
    rightArm: { folder: 'Right_Arms', x: -15, y: 69, size: 119, pivot: [44, 88], name: ['Rechterarm', 'Right arm'] },
    leftArm: { folder: 'Left_Arms', x: 26, y: 69, size: 119, pivot: [85, 88], name: ['Linkerarm', 'Left arm'] },
    rightLeg: { folder: 'Right_Legs', x: -2, y: 137, size: 119, pivot: [57, 156], name: ['Rechterbeen', 'Right leg'] },
    leftLeg: { folder: 'Left_Legs', x: 15, y: 137, size: 119, pivot: [74, 156], name: ['Linkerbeen', 'Left leg'] },
  };

  // Back to front. The avatar stands a bit turned: its left arm is behind the body, the right arm in front.
  const ORDER = ['leftArm', 'leftLeg', 'rightLeg', 'torso', 'head', 'rightArm'];

  // Every part you can choose. name is [Dutch, English].
  // color: the colour in the PNG that the player may change. skin: the skin colour in the PNG.
  // pivot: only for a part whose joint is somewhere else than in PARTS, such as the shoulders of a very broad character.
  const SKIN = '#eecf98';
  const WHITE_FEATHERS = '#f4f1ea';
  const ITEMS = [
    { part: 'head', item: 'Template', file: 'TemplateHead.png', set: 'Template', skin: SKIN },
    { part: 'head', item: 'Sans', file: 'SansHead.png', set: 'Sans' },
    { part: 'head', item: 'Kip', file: 'KipHead.png', set: 'Kip', color: WHITE_FEATHERS, name: ['Kip', 'Chicken'] },
    { part: 'head', item: 'Gehaktbal', file: 'GehaktbalHead.png', set: 'Extra', name: ['Gehaktbal', 'Meatball'] },
    { part: 'head', item: 'Doos', file: 'DoosHead.png', set: 'Extra', skin: SKIN, name: ['Doos', 'Box'] },
    { part: 'head', item: 'Super Gerit', file: 'SuperGeritHead.png', set: 'Super Gerit', skin: '#e0b16e', name: ['Super Gerit', 'Super Gerit'] },
    { part: 'head', item: 'Toaf', file: 'ToafHead.png', set: 'Toaf', skin: '#f4daaa', name: ['Toaf', 'Toaf'] },

    { part: 'torso', item: 'Template', file: 'TemplateTorso.png', set: 'Template', color: '#343434' },
    { part: 'torso', item: 'Sans', file: 'SansTorso.png', set: 'Sans' },
    { part: 'torso', item: 'Kip', file: 'KipTorso.png', set: 'Kip', color: WHITE_FEATHERS, name: ['Kip', 'Chicken'] },
    { part: 'torso', item: 'Super Gerit', file: 'SuperGeritTorso.png', set: 'Super Gerit', name: ['Super Gerit', 'Super Gerit'] },
    { part: 'torso', item: 'Toaf', file: 'ToafTorso.png', set: 'Toaf', skin: '#f4daaa', name: ['Toaf', 'Toaf'] },

    { part: 'rightArm', item: 'Template', file: 'TemplateArm.png', set: 'Template', color: '#343434', skin: SKIN },
    { part: 'rightArm', item: 'Sans', file: 'SansArm.png', set: 'Sans' },
    { part: 'rightArm', item: 'Kip', file: 'KipWing.png', set: 'Kip', color: WHITE_FEATHERS, name: ['Kippenvleugel', 'Chicken wing'] },
    { part: 'rightArm', item: 'Super Gerit', file: 'SuperGeritArm.png', set: 'Super Gerit', skin: '#e0b16e', name: ['Super Gerit', 'Super Gerit'] },
    { part: 'rightArm', item: 'Toaf', file: 'ToafArm.png', set: 'Toaf', pivot: [30, 90], skin: '#f4daaa', name: ['Toaf', 'Toaf'] },
    { part: 'leftArm', item: 'Template', file: 'TemplateArm.png', set: 'Template', color: '#343434', skin: SKIN },
    { part: 'leftArm', item: 'Sans', file: 'SansArm.png', set: 'Sans' },
    { part: 'leftArm', item: 'Kip', file: 'KipWing.png', set: 'Kip', color: WHITE_FEATHERS, name: ['Kippenvleugel', 'Chicken wing'] },
    { part: 'leftArm', item: 'Super Gerit', file: 'SuperGeritArm.png', set: 'Super Gerit', skin: '#e0b16e', name: ['Super Gerit', 'Super Gerit'] },
    { part: 'leftArm', item: 'Toaf', file: 'ToafArm.png', set: 'Toaf', pivot: [98, 90], skin: '#f4daaa', name: ['Toaf', 'Toaf'] },

    { part: 'rightLeg', item: 'Template', file: 'TemplateLeg.png', set: 'Template', color: '#343434' },
    { part: 'rightLeg', item: 'Sans', file: 'SansLeg.png', set: 'Sans' },
    { part: 'rightLeg', item: 'Kip', file: 'KipLeg.png', set: 'Kip', color: WHITE_FEATHERS, name: ['Kippenpoot', 'Chicken leg'] },
    { part: 'rightLeg', item: 'Super Gerit', file: 'SuperGeritLeg.png', set: 'Super Gerit', skin: '#e0b16e', name: ['Super Gerit', 'Super Gerit'] },
    { part: 'rightLeg', item: 'Toaf', file: 'ToafLeg.png', set: 'Toaf', pivot: [50, 169], skin: '#f4daaa', name: ['Toaf', 'Toaf'] },
    { part: 'leftLeg', item: 'Template', file: 'TemplateLeg.png', set: 'Template', color: '#343434' },
    { part: 'leftLeg', item: 'Sans', file: 'SansLeg.png', set: 'Sans' },
    { part: 'leftLeg', item: 'Kip', file: 'KipLeg.png', set: 'Kip', color: WHITE_FEATHERS, name: ['Kippenpoot', 'Chicken leg'] },
    { part: 'leftLeg', item: 'Super Gerit', file: 'SuperGeritLeg.png', set: 'Super Gerit', skin: '#e0b16e', name: ['Super Gerit', 'Super Gerit'] },
    { part: 'leftLeg', item: 'Toaf', file: 'ToafLeg.png', set: 'Toaf', pivot: [77, 169], skin: '#f4daaa', name: ['Toaf', 'Toaf'] },
  ];

  // Colours to choose from in the editor. Other colours are allowed too.
  const COLORS = ['#343434', '#d9d9d9', '#c0392b', '#e67e22', '#f1c40f', '#27ae60', '#1abc9c', '#2e86de', '#8e44ad', '#e84393', '#6d4c41', '#f4f1ea'];
  const SKINS = ['#f6d7b0', '#eecf98', '#d8a777', '#b57a4a', '#8a5530', '#5c3a21', '#f5e663', '#9be07a', '#b9c6ff'];

  const KEY = 'avatar';
  const KEY_ALL = 'avatars';
  const MAX = 12; // avatars per visitor
  const WIDTH = 130;
  const HEIGHT = 260;

  const isColor = (value) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
  const find = (part, item) => ITEMS.find((i) => i.part === part && i.item === item);

  // Turns anything (old saves, imported files, other people's JSON) into a valid avatar
  function clean(avatar) {
    const input = avatar && typeof avatar === 'object' ? avatar : {};
    const out = {
      version: 1,
      name: typeof input.name === 'string' ? input.name.trim().slice(0, 20) : '',
      skin: isColor(input.skin) ? input.skin.toLowerCase() : SKIN,
      parts: {},
    };
    for (const part in PARTS) {
      const chosen = input.parts && typeof input.parts === 'object' ? input.parts[part] : null;
      const item = chosen && find(part, chosen.item) ? chosen.item : 'Template';
      out.parts[part] = { item };
      if (chosen && isColor(chosen.color) && find(part, item).color) out.parts[part].color = chosen.color.toLowerCase();
    }
    return out;
  }

  function load() {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) return clean(JSON.parse(saved));
    } catch {
      // No storage (private mode) or a broken save: use the default avatar
    }
    return clean(null);
  }

  // True when this visitor made an avatar, so a game can choose to only show it then
  function saved() {
    try {
      return !!localStorage.getItem(KEY);
    } catch {
      return false;
    }
  }

  function save(avatar) {
    try {
      localStorage.setItem(KEY, JSON.stringify(clean(avatar)));
      return true;
    } catch {
      return false;
    }
  }

  // A visitor can have more than one avatar. The list is under the key "avatars", as {active, list}. The active one is
  // also under the key "avatar", and that is the only one the games need to know: see load().
  function loadAll() {
    let all = {};
    try {
      all = JSON.parse(localStorage.getItem(KEY_ALL)) || {};
    } catch {
      // No storage or a broken save: only the active one is left
    }
    const list = Array.isArray(all.list) ? all.list.slice(0, MAX).map(clean) : [];
    const active = Number.isInteger(all.active) && all.active >= 0 && all.active < list.length ? all.active : 0;
    list[active] = load(); // the active avatar always wins, also when it comes from before there was a list
    return { active, list };
  }

  function saveAll({ active, list }) {
    try {
      localStorage.setItem(KEY_ALL, JSON.stringify({ active, list: list.map(clean) }));
    } catch {
      return false;
    }
    return save(list[active]);
  }

  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  // A completely random avatar, every part from any set
  function random(name = '') {
    const avatar = { name, skin: pick(SKINS), parts: {} };
    for (const part in PARTS) {
      const item = pick(ITEMS.filter((i) => i.part === part));
      avatar.parts[part] = { item: item.item };
      if (item.color && Math.random() < 0.7) avatar.parts[part].color = pick(COLORS);
    }
    return clean(avatar);
  }

  // Images, loaded once
  const images = new Map();
  function image(file) {
    if (!images.has(file)) {
      images.set(file, new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous'; // other websites may draw it on their canvas too
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Avatar image not found: ' + file));
        img.src = BASE + file;
      }));
    }
    return images.get(file);
  }

  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

  // Changes one colour in an image into another. The dark edges between that colour and the black
  // outline change along, so the outline stays smooth.
  function recolor(img, swaps) {
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    if (!swaps.length) return canvas;
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const p = data.data;
    for (let i = 0; i < p.length; i += 4) {
      if (!p[i + 3]) continue;
      for (const [from, to] of swaps) {
        const k = (p[i] * from[0] + p[i + 1] * from[1] + p[i + 2] * from[2]) / (from[0] ** 2 + from[1] ** 2 + from[2] ** 2);
        if (k > 1.02) continue;
        const r = p[i] - k * from[0];
        const g = p[i + 1] - k * from[1];
        const b = p[i + 2] - k * from[2];
        if (r * r + g * g + b * b > 100) continue;
        const f = Math.min(k, 1);
        p[i] = f * to[0];
        p[i + 1] = f * to[1];
        p[i + 2] = f * to[2];
        break;
      }
    }
    ctx.putImageData(data, 0, 0);
    return canvas;
  }

  // The image of one part, with the chosen colours
  const pictures = new Map();
  async function picture(avatar, part) {
    const chosen = avatar.parts[part];
    const item = find(part, chosen.item);
    const swaps = [];
    if (item.color && chosen.color && chosen.color !== item.color) swaps.push([rgb(item.color), rgb(chosen.color)]);
    if (item.skin && avatar.skin !== item.skin) swaps.push([rgb(item.skin), rgb(avatar.skin)]);
    const key = [item.part, item.file, ...swaps.flat(2)].join();
    if (!pictures.has(key)) pictures.set(key, image(PARTS[part].folder + '/' + item.file).then((img) => recolor(img, swaps)));
    return pictures.get(key);
  }

  // The parts back to front, each with its picture and frame. The editor uses this to find which part you click.
  async function layers(avatar) {
    avatar = clean(avatar);
    const pics = await Promise.all(ORDER.map((part) => picture(avatar, part)));
    return ORDER.map((part, i) => {
      const { pivot = PARTS[part].pivot } = find(part, avatar.parts[part].item);
      return { part, picture: pics[i], ...PARTS[part], pivot };
    });
  }

  // Paints the parts from layers() on ctx right away, in avatar units: the avatar fills the box
  // (0, 0) to (130, 260) of the current transform. Games call this every frame with a new pose.
  // pose: angles in degrees, for example {rightArm: 150} waves. Also: head, leftArm, leftLeg, rightLeg,
  //       and body to tilt the whole avatar around its feet.
  function paint(ctx, parts, pose = {}) {
    ctx.save();
    if (pose.body) {
      ctx.translate(WIDTH / 2, HEIGHT - 12);
      ctx.rotate((pose.body * Math.PI) / 180);
      ctx.translate(-WIDTH / 2, -(HEIGHT - 12));
    }
    for (const layer of parts) {
      ctx.save();
      const angle = pose[layer.part];
      if (angle) {
        ctx.translate(layer.pivot[0], layer.pivot[1]);
        ctx.rotate((angle * Math.PI) / 180);
        ctx.translate(-layer.pivot[0], -layer.pivot[1]);
      }
      ctx.drawImage(layer.picture, layer.x, layer.y, layer.size, layer.size);
      ctx.restore();
    }
    ctx.restore();
  }

  // The parts from layers() with an edge around each of them, so a small avatar stands out from the background.
  // width: the thickness in avatar units.
  function outline(parts, color = '#ffffff', width = 6) {
    return parts.map((layer) => {
      const scale = layer.picture.width / layer.size;
      const edge = Math.ceil(width * scale);
      const canvas = document.createElement('canvas');
      canvas.width = layer.picture.width + edge * 2;
      canvas.height = layer.picture.height + edge * 2;
      const ctx = canvas.getContext('2d');
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        ctx.drawImage(layer.picture, edge + Math.cos(angle) * edge, edge + Math.sin(angle) * edge);
      }
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(layer.picture, edge, edge);
      return { ...layer, picture: canvas, x: layer.x - edge / scale, y: layer.y - edge / scale, size: layer.size + (2 * edge) / scale };
    });
  }

  // Draws the avatar on a canvas and returns that canvas.
  // scale: pixels per avatar unit (1 = 130 x 260 pixels).
  // pose: see paint().
  // margin: empty room around the avatar, in avatar units, so raised arms or a tilted body still fit.
  // canvas: draw on this canvas instead of a new one (it is cleared first).
  async function draw(avatar, { scale = 2, pose = {}, margin = 0, canvas } = {}) {
    const parts = await layers(avatar);
    canvas = canvas || document.createElement('canvas');
    canvas.width = Math.round((WIDTH + margin * 2) * scale);
    canvas.height = Math.round((HEIGHT + margin * 2) * scale);
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(margin, margin);
    paint(ctx, parts, pose);
    ctx.restore();
    return canvas;
  }

  window.Avatar = { PARTS, ORDER, ITEMS, COLORS, SKINS, WIDTH, HEIGHT, KEY, KEY_ALL, MAX, clean, load, save, saved, loadAll, saveAll, random, layers, outline, paint, draw, find };
})();
