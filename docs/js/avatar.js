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
// Every avatar has its own way to stand still, walk, jump, duck, slide, fly, swim, attack, win and be game over (see MOVES).
// A game asks for the pose of a moment:
//
//   Avatar.paint(ctx, parts, Avatar.move(avatar, 'walk', steps));    // 1 is a left and a right step, goes on forever
//   Avatar.paint(ctx, parts, Avatar.move(avatar, 'fly', time));      // idle, fly, swim and win go on forever too
//   Avatar.paint(ctx, parts, Avatar.move(avatar, 'jump', part));     // from 0 (leaves the ground) to 1 (lands)
//   Avatar.paint(ctx, parts, Avatar.move(avatar, 'crouch', part, steps));    // from 0 (stands) to 1 (is down). steps: walks like that
//   Avatar.paint(ctx, parts, Avatar.move(avatar, 'slide', part, time));      // the same, over the ground. time: goes on while it slides
//   Avatar.paint(ctx, parts, Avatar.move(avatar, 'attack', part));   // from 0 to 1, it hits at 0.5
//   Avatar.paint(ctx, parts, Avatar.move(avatar, 'death', part));    // from 0 to 1, and it stays at 1
//
// An avatar is plain JSON, so it can be exported and imported:
//
//   {"version": 1, "name": "Miel", "skin": "#eecf98",
//    "parts": {"head": {"item": "Kip"}, "torso": {"item": "Template", "color": "#2e86de"}, ...},
//    "moves": {"walk": "ninja", "jump": "salto", "death": "pannenkoek"}, "hat": "politie", "nature": "gekkie"}      the last two are optional, see HATS and NATURES
//
// A visitor can draw a part too, with js/tekenen.js. Then the part also has {"drawing": "0123456789abcdef"}, see drawings below.
// Who does not have that drawing sees the item. A friend gets it from the server: js/tekeningen.js.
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
  // frame: only for a PNG that is not in the frame of PARTS. pockets: an arm with the hand in the pocket, and there it stays:
  // only the elbow moves. short: how much shorter a leg is. With two short legs the whole avatar stands lower.
  // fingers: how many you see on the hand of an arm. Not there: you cannot tell.
  // whole: only fits together with the same item on the other parts of its group, see TOGETHER.
  // rarity: how often a random avatar wears it, 1 is normal and 0.1 is ten times as rare. The whole set also comes by less
  // often on the homepage. In the fitting room everybody can choose it.
  const SKIN = '#eecf98';
  const WHITE_FEATHERS = '#f4f1ea';
  const ITEMS = [
    { part: 'head', item: 'Template', file: 'TemplateHead.png', set: 'Template', skin: SKIN },
    { part: 'head', item: 'Sans', file: 'SansHead.png', set: 'Sans' },
    { part: 'head', item: 'Kip', file: 'KipHead.png', set: 'Kip', color: WHITE_FEATHERS, name: ['Kip', 'Chicken'] },
    { part: 'head', item: 'Gehaktbal', file: 'GehaktbalHead.png', set: 'Extra', name: ['Gehaktbal', 'Meatball'] },
    { part: 'head', item: 'Doos', file: 'DoosHead.png', set: 'Extra', skin: SKIN, low: 'schuilen', name: ['Doos', 'Box'] },
    { part: 'head', item: 'Super Gerit', file: 'SuperGeritHead.png', set: 'Super Gerit', frame: { x: -13.3, y: 14.4, size: 158.6 }, pivot: [65, 83], skin: '#efe4b0', name: ['Super Gerit', 'Super Gerit'] },
    { part: 'head', item: 'Toaf', file: 'ToafHead.png', set: 'Toaf', skin: '#f4daaa', name: ['Toaf', 'Toaf'] },
    { part: 'head', item: 'Boer Harm', file: 'BoerHarmHead.png', set: 'Boer Harm', skin: '#e0b16e', name: ['Boer Harm', 'Farmer Harm'] },
    { part: 'head', item: 'Crimineel', file: 'CrimineelHead.png', set: 'Crimineel', frame: { x: 35.2, y: 10, size: 84.8 }, pivot: [68, 82], rarity: 0.12, skin: '#eec8a5', name: ['Crimineel', 'Criminal'] },

    { part: 'torso', item: 'Template', file: 'TemplateTorso.png', set: 'Template', color: '#343434' },
    { part: 'torso', item: 'Sans', file: 'SansTorso.png', set: 'Sans' },
    { part: 'torso', item: 'Kip', file: 'KipTorso.png', set: 'Kip', color: WHITE_FEATHERS, name: ['Kip', 'Chicken'] },
    { part: 'torso', item: 'Super Gerit', file: 'SuperGeritTorso.png', set: 'Super Gerit', whole: true, frame: { x: 20.9, y: 81.3, size: 85.2 }, color: '#22b14c', name: ['Super Gerit', 'Super Gerit'] },
    { part: 'torso', item: 'Toaf', file: 'ToafTorso.png', set: 'Toaf', skin: '#f4daaa', name: ['Toaf', 'Toaf'] },
    { part: 'torso', item: 'Boer Harm', file: 'BoerHarmTorso.png', set: 'Boer Harm', name: ['Boer Harm', 'Farmer Harm'] },
    { part: 'torso', item: 'Crimineel', file: 'CrimineelTorso.png', set: 'Crimineel', whole: true, frame: { x: -55.4, y: 10, size: 176.5 }, rarity: 0.12, color: '#604e3d', name: ['Crimineel', 'Criminal'] },

    { part: 'rightArm', item: 'Template', file: 'TemplateArm.png', set: 'Template', fingers: 0, color: '#343434', skin: SKIN },
    { part: 'rightArm', item: 'Sans', file: 'SansArm.png', set: 'Sans', fingers: 4 },
    { part: 'rightArm', item: 'Kip', file: 'KipWing.png', set: 'Kip', fingers: 0, color: WHITE_FEATHERS, name: ['Kippenvleugel', 'Chicken wing'] },
    { part: 'rightArm', item: 'Super Gerit', file: 'SuperGeritArm.png', set: 'Super Gerit', whole: true, frame: { x: 10.2, y: 79.9, size: 72.2 }, pivot: [37, 144], pockets: true, color: '#22b14c', name: ['Super Gerit', 'Super Gerit'] },
    { part: 'rightArm', item: 'Toaf', file: 'ToafArm.png', set: 'Toaf', fingers: 4, pivot: [30, 90], skin: '#f4daaa', name: ['Toaf', 'Toaf'] },
    { part: 'rightArm', item: 'Boer Harm', file: 'BoerHarmArm.png', set: 'Boer Harm', fingers: 5, skin: '#e0b16e', name: ['Boer Harm', 'Farmer Harm'] },
    { part: 'rightArm', item: 'Crimineel', file: 'CrimineelArm.png', set: 'Crimineel', fingers: 0, whole: true, frame: { x: -55.4, y: 10, size: 176.5 }, pivot: [61, 94], rarity: 0.12, color: '#604e3d', name: ['Crimineel', 'Criminal'] },
    { part: 'leftArm', item: 'Template', file: 'TemplateArm.png', set: 'Template', fingers: 0, color: '#343434', skin: SKIN },
    { part: 'leftArm', item: 'Sans', file: 'SansArm.png', set: 'Sans', fingers: 4 },
    { part: 'leftArm', item: 'Kip', file: 'KipWing.png', set: 'Kip', fingers: 0, color: WHITE_FEATHERS, name: ['Kippenvleugel', 'Chicken wing'] },
    { part: 'leftArm', item: 'Super Gerit', file: 'SuperGeritArm.png', set: 'Super Gerit', whole: true, frame: { x: 79.8, y: 79.9, size: 72.2 }, pivot: [88, 144], pockets: true, color: '#22b14c', name: ['Super Gerit', 'Super Gerit'] },
    { part: 'leftArm', item: 'Toaf', file: 'ToafArm.png', set: 'Toaf', fingers: 4, pivot: [98, 90], skin: '#f4daaa', name: ['Toaf', 'Toaf'] },
    { part: 'leftArm', item: 'Boer Harm', file: 'BoerHarmArm.png', set: 'Boer Harm', fingers: 5, skin: '#e0b16e', name: ['Boer Harm', 'Farmer Harm'] },
    { part: 'leftArm', item: 'Crimineel', file: 'CrimineelArm.png', set: 'Crimineel', whole: true, frame: { x: -55.4, y: 10, size: 176.5 }, rarity: 0.12, name: ['Houdt de zak vast', 'Holds the bag'] },

    { part: 'rightLeg', item: 'Template', file: 'TemplateLeg.png', set: 'Template', color: '#343434' },
    { part: 'rightLeg', item: 'Sans', file: 'SansLeg.png', set: 'Sans' },
    { part: 'rightLeg', item: 'Kip', file: 'KipLeg.png', set: 'Kip', color: WHITE_FEATHERS, name: ['Kippenpoot', 'Chicken leg'] },
    { part: 'rightLeg', item: 'Super Gerit', file: 'SuperGeritLeg.png', set: 'Super Gerit', whole: true, frame: { x: 14.5, y: 151.2, size: 53.6 }, pivot: [48, 156], short: 47, name: ['Super Gerit', 'Super Gerit'] },
    { part: 'rightLeg', item: 'Toaf', file: 'ToafLeg.png', set: 'Toaf', pivot: [50, 169], skin: '#f4daaa', name: ['Toaf', 'Toaf'] },
    { part: 'rightLeg', item: 'Boer Harm', file: 'BoerHarmLeg.png', set: 'Boer Harm', skin: '#e0b16e', name: ['Boer Harm', 'Farmer Harm'] },
    { part: 'rightLeg', item: 'Crimineel', file: 'CrimineelLeg.png', set: 'Crimineel', whole: true, short: 84, rarity: 0.12, name: ['Geen benen', 'No legs'] },
    { part: 'leftLeg', item: 'Template', file: 'TemplateLeg.png', set: 'Template', color: '#343434' },
    { part: 'leftLeg', item: 'Sans', file: 'SansLeg.png', set: 'Sans' },
    { part: 'leftLeg', item: 'Kip', file: 'KipLeg.png', set: 'Kip', color: WHITE_FEATHERS, name: ['Kippenpoot', 'Chicken leg'] },
    { part: 'leftLeg', item: 'Super Gerit', file: 'SuperGeritLeg.png', set: 'Super Gerit', whole: true, frame: { x: 61.8, y: 151.2, size: 50.4 }, pivot: [82, 156], short: 47, name: ['Super Gerit', 'Super Gerit'] },
    { part: 'leftLeg', item: 'Toaf', file: 'ToafLeg.png', set: 'Toaf', pivot: [77, 169], skin: '#f4daaa', name: ['Toaf', 'Toaf'] },
    { part: 'leftLeg', item: 'Boer Harm', file: 'BoerHarmLeg.png', set: 'Boer Harm', skin: '#e0b16e', name: ['Boer Harm', 'Farmer Harm'] },
    { part: 'leftLeg', item: 'Crimineel', file: 'CrimineelLeg.png', set: 'Crimineel', whole: true, short: 84, rarity: 0.12, name: ['Geen benen', 'No legs'] },
  ];

  // Colours to choose from in the editor. Other colours are allowed too.
  const COLORS = ['#343434', '#d9d9d9', '#c0392b', '#e67e22', '#f1c40f', '#27ae60', '#1abc9c', '#2e86de', '#8e44ad', '#e84393', '#6d4c41', '#f4f1ea'];
  const SKINS = ['#f6d7b0', '#eecf98', '#d8a777', '#b57a4a', '#8a5530', '#5c3a21', '#f5e663', '#9be07a', '#b9c6ff'];

  // ---------- moves ----------
  // How an avatar moves. The first one of each is the standard one. name is [Dutch, English].
  // pose(t) gives a pose for paint(), for an avatar that looks to the right. An arm or leg hangs down at 0, and points
  // forward at -90. The kinds in LOOPS go on forever, and are back at the start at every whole t. The others go from
  // t = 0 to 1. How high a jump is and how far a walk goes is up to the game, that is not in the pose.
  // Somebody who flies or swims lies around the middle of the box of 130 by 260.
  // speed: how fast this walk is, compared to the standard one.
  // crouch and slide get a second number, for what goes on while you are down: steps or seconds. Then nothing is higher than
  // 160 units above the ground, so it fits through a gap of one cell on /spel.
  const LOOPS = ['idle', 'walk', 'fly', 'swim', 'win'];
  const wave = (t) => Math.sin(t * Math.PI * 2);
  const mix = (a, b, t) => a + (b - a) * t;
  const between = (t, from, to) => Math.min(1, Math.max(0, (t - from) / (to - from)));
  const smooth = (t) => t * t * (3 - 2 * t);
  // Falls from 0 to 1, and bounces twice
  const fall = (t) => (t < 0.6 ? (t / 0.6) ** 2 : t < 0.85 ? 1 - 0.12 * Math.sin(((t - 0.6) / 0.25) * Math.PI) : 1 - 0.03 * Math.sin(((t - 0.85) / 0.15) * Math.PI));

  const INSIDE = ['torso', 'rightArm', 'leftArm', 'rightLeg', 'leftLeg'];
  // Everything goes into the head, and that is on the ground
  const hidden = (t, more = {}) => ({ ground: t, move: Object.fromEntries(INSIDE.map((part) => [part, [0, 84 * t]])), stretch: Object.fromEntries(INSIDE.map((part) => [part, mix(1, 0.25, t)])), hide: t > 0.55 ? INSIDE : [], ...more });

  const MOVES = {
    idle: [
      { id: 'rustig', name: ['Rustig', 'Calm'], pose: (t) => ({ leftArm: -3 + wave(t) * 2, rightArm: 3 - wave(t) * 2, head: wave(t) * 1.5, high: 1 + wave(t) * 0.006 }) },
      { id: 'ongeduldig', name: ['Ongeduldig', 'Impatient'], pose: (t) => ({ body: -3, rightLeg: -Math.max(0, wave(t * 4)) * 13, leftLeg: 4, rightArm: 34, leftArm: -34, head: 5 + wave(t) * 8 }) },
      { id: 'rondkijken', name: ['Rondkijken', 'Looking around'], pose: (t) => { const side = Math.max(-1, Math.min(1, wave(t) * 2.4)); return { body: side * 5, head: side * 15, rightArm: 5 - side * 9, leftArm: side > 0 ? -122 * side : -5 }; } },
      { id: 'dansen', name: ['Dansen', 'Dancing'], pose: (t) => ({ y: -Math.abs(wave(t * 2)) * 9, body: wave(t * 2) * 7, rightArm: 60 + wave(t * 2) * 60, leftArm: -60 + wave(t * 2) * 60, rightLeg: wave(t * 2) * 12, leftLeg: wave(t * 2) * 12, head: -wave(t * 2) * 11 }) },
      { id: 'telefoon', name: ['Op je telefoon', 'On your phone'], pose: (t) => ({ body: 3, rightArm: -58 + Math.max(0, wave(t * 5)) * 6, leftArm: -66, head: 17 + wave(t) * 2, rightLeg: -3, leftLeg: 3 }) },
      { id: 'dutje', name: ['Dutje', 'Nap'], pose: (t) => { const up = t - Math.floor(t); const nod = up < 0.85 ? smooth(up / 0.85) : 1 - smooth((up - 0.85) / 0.15); return { body: nod * 9, head: nod * 26, rightArm: -nod * 10, leftArm: -nod * 8, high: 1 - nod * 0.02 }; } },
      { id: 'hoelahoep', name: ['Hoelahoep', 'Hula hoop'], pose: (t) => ({ x: wave(t * 2) * 7, body: wave(t * 2) * 7, rightArm: 82 + wave(t * 2 + 0.25) * 9, leftArm: -82 + wave(t * 2 + 0.25) * 9, rightLeg: 10 - wave(t * 2) * 8, leftLeg: -10 - wave(t * 2) * 8, head: -wave(t * 2) * 9 }) },
      { id: 'spierballen', name: ['Spierballen', 'Showing off'], pose: (t) => { const side = Math.max(-1, Math.min(1, wave(t) * 3)); const shake = wave(t * 12) * 1.6; return { body: side * 9, rightArm: 92 - side * 48 + shake, leftArm: -92 - side * 48 - shake, rightLeg: 13, leftLeg: -13, head: side * 13 }; } },
      { id: 'zweven', name: ['Zweven', 'Hovering'], pose: (t) => ({ y: -18 - wave(t) * 9, rightArm: 28 + wave(t) * 8, leftArm: -28 - wave(t) * 8, rightLeg: 8 + wave(t) * 4, leftLeg: -10 - wave(t) * 4, head: wave(t) * 4 }) },
    ],
    fly: [
      { id: 'held', name: ['Superheld', 'Superhero'], pose: (t) => ({ spin: 76 + wave(t) * 3, y: wave(t) * 7, rightArm: -174, leftArm: 14, rightLeg: 5 + wave(t * 2) * 5, leftLeg: -3 - wave(t * 2) * 5, head: -34 }) },
      { id: 'fladderen', name: ['Fladderen', 'Flapping'], pose: (t) => ({ y: wave(t + 0.25) * 14, rightArm: 84 + wave(t) * 52, leftArm: -84 - wave(t) * 52, rightLeg: 10 - wave(t) * 10, leftLeg: -6 + wave(t) * 10, head: wave(t) * 5 }) },
      { id: 'vliegtuig', name: ['Vliegtuigje', 'Aeroplane'], pose: (t) => ({ spin: 34 + wave(t) * 9, y: -wave(t) * 8, rightArm: 92 + wave(t) * 6, leftArm: -92 + wave(t) * 6, rightLeg: 22, leftLeg: 12, head: -20 }) },
      { id: 'raket', name: ['Raket', 'Rocket'], pose: (t) => ({ spin: 86 + wave(t * 6) * 1.6, x: wave(t * 7) * 2, y: wave(t * 5) * 3, rightArm: 5, leftArm: -5, rightLeg: 3 + wave(t * 6) * 3, leftLeg: -3 + wave(t * 6) * 3, head: -26 }) },
      { id: 'parachute', name: ['Parachute', 'Parachute'], pose: (t) => ({ spin: wave(t / 2) * 11, y: Math.abs(wave(t / 2)) * -5, rightArm: 162, leftArm: -162, rightLeg: 7 - wave(t / 2) * 13, leftLeg: -7 - wave(t / 2) * 13, head: wave(t / 2) * 6 }) },
      { id: 'luieren', name: ['Luilekker', 'Lounging'], pose: (t) => ({ spin: -72, y: wave(t) * 9, rightArm: -158, leftArm: 6 + wave(t) * 3, rightLeg: -30 + wave(t) * 7, leftLeg: 4, head: 14 + wave(t) * 3 }) },
      { id: 'helikopter', name: ['Helikopter', 'Helicopter'], pose: (t) => ({ wide: Math.cos(t * Math.PI * 4) || 0.01, y: wave(t) * 8, rightArm: 91, leftArm: -91, rightLeg: 4, leftLeg: -4, head: wave(t * 2) * 5 }) },
    ],
    swim: [
      { id: 'crawl', name: ['Borstcrawl', 'Front crawl'], pose: (t) => ({ spin: 82 + wave(t) * 4, y: wave(t * 2) * 3, rightArm: -180 - t * 360, leftArm: -t * 360, rightLeg: wave(t * 3) * 15, leftLeg: -wave(t * 3) * 15, head: -16 + wave(t) * 8 }) },
      { id: 'schoolslag', name: ['Schoolslag', 'Breaststroke'], pose: (t) => { const pull = (1 - Math.cos(t * Math.PI * 2)) / 2; return { spin: 80 - pull * 14, x: wave(t) * 8, rightArm: mix(-176, -62, pull), leftArm: mix(-170, -52, pull), rightLeg: -pull * 58, leftLeg: -pull * 48, head: -18 - pull * 12 }; } },
      { id: 'hondje', name: ['Op z\'n hondjes', 'Doggy paddle'], pose: (t) => ({ spin: 56 + wave(t * 2) * 3, y: wave(t * 2) * 4, rightArm: -72 + wave(t * 2) * 34, leftArm: -72 - wave(t * 2) * 34, rightLeg: -22 + wave(t * 2) * 26, leftLeg: -22 - wave(t * 2) * 26, head: -40 }) },
      { id: 'dolfijn', name: ['Dolfijn', 'Dolphin'], pose: (t) => ({ spin: 84 + wave(t) * 17, y: wave(t + 0.25) * 16, rightArm: -176, leftArm: -170, rightLeg: -wave(t + 0.12) * 24, leftLeg: -wave(t + 0.12) * 24, head: -12 - wave(t) * 8 }) },
      { id: 'haai', name: ['Haai', 'Shark'], pose: (t) => ({ spin: 86 + wave(t) * 3, x: wave(t) * 6, y: wave(t * 2) * 2, rightArm: 94 + wave(t) * 5, leftArm: -176, rightLeg: wave(t * 2) * 17, leftLeg: wave(t * 2) * 17, head: -20 }) },
      { id: 'rugslag', name: ['Rugslag', 'Backstroke'], pose: (t) => ({ wide: -1, spin: -84 + wave(t) * 3, y: wave(t) * 3, rightArm: t * 360, leftArm: 180 + t * 360, rightLeg: wave(t * 3) * 12, leftLeg: -wave(t * 3) * 12, head: 6 }) },
    ],
    attack: [
      { id: 'stoot', name: ['Vuistslag', 'Punch'], pose: (t) => { const back = Math.sin(between(t, 0, 0.35) * Math.PI); const hit = Math.sin(between(t, 0.3, 1) * Math.PI) ** 0.6; return { body: -back * 8 + hit * 13, rightArm: back * 48 - hit * 98, leftArm: -hit * 30 + hit * 62, rightLeg: hit * 18, leftLeg: -hit * 18, head: -hit * 6 }; } },
      { id: 'trap', name: ['Trap', 'Kick'], pose: (t) => { const hit = Math.sin(t * Math.PI); return { body: -hit * 19, rightLeg: Math.sin(t * Math.PI * 2) * 12 - hit * 84, leftLeg: hit * 14, rightArm: hit * 58, leftArm: -hit * 62, head: hit * 12 }; } },
      { id: 'rubber', name: ['Rubberen vuist', 'Rubber fist'], pose: (t) => { const back = Math.sin(between(t, 0, 0.35) * Math.PI); const hit = Math.sin(between(t, 0.28, 0.95) * Math.PI); return { body: -back * 14 + hit * 9, rightArm: back * 70 - Math.min(1, hit * 3) * 98, leftArm: hit * 40, rightLeg: hit * 22, leftLeg: -hit * 22, head: -hit * 5, stretch: { rightArm: 1 + hit * 1.7 } }; } },
      { id: 'tol', name: ['Draaitol', 'Spinning top'], pose: (t) => { const out = Math.min(1, Math.sin(t * Math.PI) * 2.5); return { wide: Math.cos(t * Math.PI * 4) || 0.01, rightArm: out * 92, leftArm: -out * 92, y: -Math.sin(t * Math.PI) * 10 }; } },
      { id: 'kopstoot', name: ['Kopstoot', 'Headbutt'], pose: (t) => { const back = Math.sin(between(t, 0, 0.35) * Math.PI); const hit = Math.sin(between(t, 0.3, 1) * Math.PI) ** 0.6; return { body: -back * 16 + hit * 36, head: -back * 14 + hit * 22, rightArm: hit * 52, leftArm: hit * 44, rightLeg: hit * 8, leftLeg: -hit * 36 }; } },
      { id: 'windmolen', name: ['Windmolen', 'Windmill'], pose: (t) => { const on = Math.min(1, Math.sin(t * Math.PI) * 2.5); return { body: on * 12, rightArm: -smooth(t) * 720, leftArm: -smooth(t) * 720 - on * 180, rightLeg: on * 20, leftLeg: -on * 20, head: -on * 10 }; } },
      { id: 'uppercut', name: ['Uppercut', 'Uppercut'], pose: (t) => { const back = Math.sin(between(t, 0, 0.4) * Math.PI); const hit = Math.sin(between(t, 0.3, 1) * Math.PI) ** 0.6; return { y: -hit * 34, high: 1 - back * 0.1, rightArm: back * 42 - hit * 168, leftArm: hit * 26, rightLeg: hit * 14, leftLeg: -hit * 40, head: -hit * 12 }; } },
    ],
    win: [
      { id: 'juichen', name: ['Juichen', 'Cheering'], pose: (t) => ({ y: -Math.abs(wave(t)) * 26, rightArm: 148 + wave(t * 2) * 14, leftArm: -148 + wave(t * 2) * 14, rightLeg: Math.abs(wave(t)) * 16, leftLeg: -Math.abs(wave(t)) * 16, head: wave(t) * 6 }) },
      { id: 'dab', name: ['Dab', 'Dab'], pose: (t) => { const on = Math.min(1, Math.abs(wave(t / 2)) * 2.2); const right = Math.floor(t) % 2 === 0; return { body: on * 6, wide: right ? 1 : -1, rightArm: -on * 118, leftArm: -on * 128, head: on * 24, rightLeg: on * 12, leftLeg: -on * 12 }; } },
      { id: 'floss', name: ['Floss', 'Floss'], pose: (t) => ({ body: -wave(t) * 5, rightArm: wave(t) * 42, leftArm: wave(t) * 42, rightLeg: -wave(t) * 9, leftLeg: -wave(t) * 9, head: wave(t) * 5 }) },
      { id: 'radslag', name: ['Radslag', 'Cartwheel'], pose: (t) => ({ spin: t * 360, y: -8, rightArm: 142, leftArm: -142, rightLeg: 34, leftLeg: -34 }) },
      { id: 'breakdance', name: ['Breakdance', 'Breakdance'], pose: (t) => ({ spin: 180 + wave(t) * 6, y: 4, wide: Math.cos(t * Math.PI * 4) || 0.01, rightArm: 128, leftArm: -128, rightLeg: 44 + wave(t) * 22, leftLeg: -44 + wave(t) * 22, head: wave(t) * 5 }) },
      { id: 'worm', name: ['De worm', 'The worm'], pose: (t) => ({ body: 88 + wave(t) * 9, x: wave(t + 0.2) * 10, y: -34 - Math.max(0, wave(t + 0.1)) * 14, rightArm: -100 + wave(t) * 34, leftArm: -92 + wave(t) * 34, rightLeg: 12 + wave(t + 0.4) * 26, leftLeg: 6 + wave(t + 0.4) * 26, head: -26 + wave(t + 0.15) * 22 }) },
      { id: 'gitaar', name: ['Luchtgitaar', 'Air guitar'], pose: (t) => ({ body: -11 + wave(t) * 5, rightArm: -34 + wave(t * 4) * 15, leftArm: -98 + wave(t) * 8, rightLeg: 10, leftLeg: -26 + Math.max(0, wave(t * 2)) * 14, head: 9 + wave(t * 2) * 15 }) },
    ],
    walk: [
      { id: 'gewoon', name: ['Gewoon', 'Normal'], pose: (t) => ({ rightLeg: wave(t) * 25, leftLeg: -wave(t) * 25, rightArm: 4 - wave(t) * 20, leftArm: -4 + wave(t) * 20, head: wave(t * 2) * 2.5 }) },
      { id: 'ninja', speed: 1.9, name: ['Ninja', 'Ninja'], pose: (t) => ({ body: 20, rightLeg: wave(t) * 48 - 14, leftLeg: -wave(t) * 48 - 14, rightArm: 72 + wave(t * 2) * 4, leftArm: 64 - wave(t * 2) * 4, head: -12, y: -Math.abs(wave(t)) * 6 }) },
      { id: 'stoer', speed: 0.8, name: ['Stoer', 'Cool'], pose: (t) => ({ body: -7 + wave(t) * 3, rightLeg: wave(t) * 24 + 4, leftLeg: -wave(t) * 24 + 4, rightArm: 14 - wave(t) * 34, leftArm: -14 + wave(t) * 12, head: 8 + wave(t * 2) * 5, high: 1 - Math.abs(wave(t)) * 0.03 }) },
      { id: 'huppel', speed: 1.2, name: ['Huppelen', 'Skipping'], pose: (t) => ({ y: -Math.abs(wave(t)) * 26, rightLeg: wave(t) * 36 - 6, leftLeg: -wave(t) * 36 - 6, rightArm: -wave(t) * 62, leftArm: wave(t) * 62, head: wave(t) * 7 }) },
      { id: 'zombie', speed: 0.55, name: ['Zombie', 'Zombie'], pose: (t) => ({ body: 5 + wave(t) * 5, rightLeg: wave(t) * 13, leftLeg: -wave(t) * 13, rightArm: -88 + wave(t) * 7, leftArm: -80 - wave(t) * 7, head: 14 + wave(t) * 6 }) },
      { id: 'waggelen', speed: 0.7, name: ['Waggelen', 'Waddling'], pose: (t) => ({ body: wave(t) * 12, y: -Math.abs(wave(t)) * 5, rightLeg: wave(t) * 13, leftLeg: -wave(t) * 13, rightArm: 38 + wave(t * 2) * 9, leftArm: -38 - wave(t * 2) * 9, head: -wave(t) * 9 }) },
      { id: 'robot', speed: 0.6, name: ['Robot', 'Robot'], pose: (t) => { const click = (at) => { const step = Math.floor(at * 4); return mix(wave(step / 4 + 0.125), wave((step + 1) / 4 + 0.125), smooth(between(at * 4 - step, 0, 0.3))) * 1.4; }; return { body: 0, rightLeg: click(t) * 20, leftLeg: -click(t) * 20, rightArm: -45 - click(t) * 45, leftArm: -45 + click(t) * 45, head: click(t + 0.25) * 9 }; } },
      { id: 'moonwalk', speed: 0.75, name: ['Moonwalk', 'Moonwalk'], pose: (t) => ({ wide: -1, body: 5, rightLeg: wave(t) * 24, leftLeg: -wave(t) * 24, rightArm: -20 + wave(t) * 12, leftArm: 8 - wave(t) * 12, head: 6 + wave(t * 2) * 4 }) },
      { id: 'rubber', name: ['Van rubber', 'Rubber'], pose: (t) => ({ y: -Math.max(0, wave(t * 2)) * 20, high: 1 + wave(t * 2) * 0.13, wide: 1 - wave(t * 2) * 0.11, body: wave(t) * 9, rightLeg: wave(t) * 32, leftLeg: -wave(t) * 32, rightArm: 130 + wave(t * 2) * 24, leftArm: -130 + wave(t * 2) * 24, head: -wave(t) * 12 }) },
    ],
    jump: [
      { id: 'gewoon', name: ['Gewoon', 'Normal'], pose: (t) => { const up = Math.sin(t * Math.PI); return { rightArm: up * 120, leftArm: -up * 120, rightLeg: -up * 28, leftLeg: up * 22, head: -up * 6 }; } },
      { id: 'salto', name: ['Salto', 'Somersault'], pose: (t) => { const up = Math.sin(t * Math.PI); return { spin: smooth(t) * 360, rightLeg: -up * 72, leftLeg: -up * 60, rightArm: -up * 70, leftArm: -up * 60, head: up * 14 }; } },
      { id: 'ster', name: ['Ster', 'Star'], pose: (t) => { const up = Math.min(1, Math.sin(t * Math.PI) * 1.6); return { rightArm: up * 118, leftArm: -up * 118, rightLeg: up * 42, leftLeg: -up * 42, head: wave(t * 2) * 6 }; } },
      { id: 'held', name: ['Superheld', 'Superhero'], pose: (t) => { const up = Math.min(1, Math.sin(t * Math.PI) * 1.6); return { body: up * 14, rightArm: -up * 172, leftArm: up * 34, rightLeg: up * 10, leftLeg: -up * 44, head: -up * 14 }; } },
      { id: 'fladder', name: ['Fladderen', 'Flapping'], pose: (t) => { const up = Math.min(1, Math.sin(t * Math.PI) * 3); const flap = 74 + wave(t * 4) * 38; return { rightArm: up * flap, leftArm: -up * flap, rightLeg: wave(t * 4) * 18 * up, leftLeg: -wave(t * 4) * 18 * up, head: wave(t * 4) * 6 }; } },
      { id: 'schroef', name: ['Schroef', 'Corkscrew'], pose: (t) => { const up = Math.min(1, Math.sin(t * Math.PI) * 1.8); return { wide: Math.cos(smooth(t) * Math.PI * 6) || 0.01, body: 0, rightArm: up * 168, leftArm: -up * 168, rightLeg: -up * 5, leftLeg: up * 5 }; } },
      { id: 'bommetje', name: ['Bommetje', 'Cannonball'], pose: (t) => { const up = Math.min(1, Math.sin(t * Math.PI) * 1.8); return { body: -up * 12, rightLeg: -up * 92, leftLeg: -up * 82, rightArm: -up * 58, leftArm: -up * 48, head: up * 16, y: up * 14 }; } },
    ],
    crouch: [
      { id: 'gewoon', name: ['Gewoon', 'Normal'], pose: (t, s = 0) => ({ sink: 0.8 * t, rightLeg: -58 * t + wave(s) * 16 * t, leftLeg: 34 * t + wave(s) * 16 * t, stretch: { rightLeg: mix(1, 0.4, t), leftLeg: mix(1, 0.24, t) }, rightArm: -48 * t - wave(s) * 14 * t, leftArm: -30 * t + wave(s) * 14 * t, head: 5 * t, y: -Math.abs(wave(s)) * 4 * t }) },
      { id: 'schuilen', name: ['In je hoofd', 'Inside your head'], pose: (t, s = 0) => hidden(t, { head: wave(s) * 7 * t, y: -Math.abs(wave(s)) * 9 * t }) },
      { id: 'plat', name: ['Platgedrukt', 'Squashed'], pose: (t, s = 0) => ({ high: mix(1, 0.2, t) + Math.sin(Math.min(1, t) * Math.PI) * 0.04 + Math.abs(wave(s)) * 0.05 * t, wide: mix(1, 1.6, t) - Math.abs(wave(s)) * 0.18 * t, rightArm: 78 * t, leftArm: -78 * t, rightLeg: 26 * t, leftLeg: -26 * t }) },
      { id: 'dekking', name: ['Dekking zoeken', 'Taking cover'], pose: (t, s = 0) => ({ sink: 0.82 * t, rightLeg: -30 * t + wave(s) * 18 * t, leftLeg: 26 * t + wave(s) * 18 * t, stretch: { rightLeg: mix(1, 0.24, t), leftLeg: mix(1, 0.24, t), rightArm: mix(1, 0.72, t), leftArm: mix(1, 0.72, t) }, rightArm: -152 * t, leftArm: 152 * t, head: 12 * t + wave(s * 2) * 3 * t }) },
      { id: 'schildpad', name: ['Schildpad', 'Turtle'], pose: (t, s = 0) => ({ sink: t, move: { torso: [-8 * t, 0], rightArm: [-8 * t, 0], leftArm: [-8 * t, 0], head: [34 * t + wave(s) * 5 * t, 34 * t], rightLeg: [-20 * t, -14 * t], leftLeg: [14 * t, -14 * t] }, stretch: { rightLeg: mix(1, 0.16, t), leftLeg: mix(1, 0.16, t), rightArm: mix(1, 0.3, t), leftArm: mix(1, 0.3, t) }, rightArm: -20 * t + wave(s) * 22 * t, leftArm: 20 * t - wave(s) * 22 * t, rightLeg: -wave(s) * 30 * t, leftLeg: wave(s) * 30 * t }) },
      { id: 'ninja', name: ['Ninja', 'Ninja'], pose: (t, s = 0) => ({ x: -12 * t, sink: 0.8 * t, rightLeg: mix(0, -80, t) + Math.abs(wave(s)) * 12 * t, leftLeg: 40 * t, stretch: { leftLeg: mix(1, 0.26, t), rightLeg: mix(1, 0.85, t) }, rightArm: -26 * t - wave(s) * 10 * t, leftArm: 112 * t + wave(s) * 8 * t, head: 6 * t, y: -Math.abs(wave(s)) * 3 * t }) },
    ],
    slide: [
      { id: 'gewoon', name: ['Gewoon', 'Normal'], pose: (t, s = 0) => ({ spin: -66 * t, y: 58 * t + wave(s * 5) * 1.2 * t, rightLeg: -12 * t, leftLeg: 10 * t, stretch: { leftLeg: mix(1, 0.72, t), rightArm: mix(1, 0.75, t) }, rightArm: 78 * t, leftArm: 118 * t + wave(s * 2) * 8 * t, head: 34 * t }) },
      { id: 'bobslee', name: ['Bobslee', 'Bobsleigh'], pose: (t, s = 0) => ({ x: -14 * t, sink: 0.8 * t, rightLeg: -82 * t + wave(s * 6) * 1.5 * t, leftLeg: -84 * t - wave(s * 6) * 1.5 * t, rightArm: -66 * t, leftArm: -70 * t, head: wave(s * 3) * 4 * t }) },
      { id: 'pinguin', name: ['Pinguïn', 'Penguin'], pose: (t, s = 0) => ({ spin: 84 * t, y: 84 * t + wave(s * 5) * 1.5 * t, rightArm: 16 * t + wave(s * 4) * 12 * t, leftArm: 26 * t - wave(s * 4) * 12 * t, rightLeg: 8 * t, leftLeg: -4 * t, head: -40 * t }) },
      { id: 'rockster', name: ['Rockster', 'Rock star'], pose: (t, s = 0) => ({ sink: 0.78 * t, rightLeg: 74 * t, leftLeg: 66 * t, stretch: { rightLeg: mix(1, 0.7, t), leftLeg: mix(1, 0.6, t) }, rightArm: -50 * t + wave(s * 8) * 16 * t, leftArm: -96 * t, head: -10 * t + wave(s * 5) * 7 * t }) },
      { id: 'schuilen', name: ['In je hoofd', 'Inside your head'], pose: (t, s = 0) => hidden(t, { head: -5 * t + wave(s * 4) * 4 * t }) },
      { id: 'plat', name: ['Vloerkleed', 'Doormat'], pose: (t, s = 0) => ({ high: mix(1, 0.14, t) + Math.abs(wave(s * 4)) * 0.03 * t, wide: mix(1, 1.7, t) + wave(s * 4) * 0.06 * t, rightArm: 80 * t, leftArm: -80 * t, rightLeg: 24 * t, leftLeg: -24 * t }) },
    ],
    death: [
      { id: 'omvallen', name: ['Omvallen', 'Falling over'], pose: (t) => { const down = fall(t); return { body: -88 * down, rightArm: -Math.sin(t * Math.PI) * 50 - 8 * down, leftArm: -Math.sin(t * Math.PI) * 30 - 24 * down, rightLeg: -Math.sin(Math.min(1, t * 1.3) * Math.PI) * 34, leftLeg: -Math.sin(Math.min(1, t * 1.1) * Math.PI) * 20, head: -Math.sin(t * Math.PI) * 14, y: -34 * down }; } },
      { id: 'drama', name: ['Vol drama', 'Dramatic'], pose: (t) => {
        const sway = Math.sin(between(t, 0, 0.6) * Math.PI * 3) * 11;
        const down = fall(between(t, 0.6, 1));
        const hand = smooth(between(t, 0, 0.12));
        return { body: mix(sway, 88, down), rightArm: mix(-152 * hand, -184, down), leftArm: mix(26 * hand, 14, down), rightLeg: -12 * hand * (1 - down), leftLeg: 8 * hand * (1 - down), head: -14 * hand * (1 - down), y: -34 * down };
      } },
      { id: 'losse-delen', name: ['Uit elkaar', 'Falling apart'], pose: (t) => {
        const down = (from) => fall(between(t, from, from + 0.7));
        const [head, torso, right, left, legs] = [0.3, 0.16, 0.08, 0.12, 0].map(down);
        const roll = smooth(between(t, 0.5, 1));
        return {
          rightLeg: legs * 82, leftLeg: -legs * 82, torso: torso * 8, rightArm: right * 96, leftArm: -left * 98, head: head * 40 + roll * 60,
          move: { rightLeg: [-10 * legs, 80 * legs], leftLeg: [10 * legs, 80 * legs], torso: [0, 62 * torso], rightArm: [-18 * right, 138 * right], leftArm: [18 * left, 138 * left], head: [30 * head + 42 * roll, 112 * head + 20 * roll] },
        };
      } },
      { id: 'pannenkoek', name: ['Pannenkoek', 'Pancake'], pose: (t) => {
        const flat = smooth(between(t, 0.12, 0.3));
        const wobble = Math.sin(between(t, 0.3, 1) * Math.PI * 7) * (1 - between(t, 0.3, 1)) * 0.05;
        return { high: mix(1, 0.1, flat) + wobble, wide: mix(1, 1.75, flat) - wobble * 2, rightArm: 80 * flat, leftArm: -80 * flat, rightLeg: 30 * flat, leftLeg: -30 * flat, head: Math.sin(between(t, 0, 0.12) * Math.PI) * -12 };
      } },
      { id: 'uit-beeld', name: ['Uit beeld', 'Off the screen'], pose: (t) => {
        const up = between(t, 0.2, 1);
        return { y: -420 * up * (1 - up * 2.1), rightArm: 135 + wave(t * 5) * 14, leftArm: -135 - wave(t * 5) * 14, rightLeg: 26, leftLeg: -26, head: wave(t * 5) * 8 };
      } },
      { id: 'klif', name: ['Over de rand', 'Off the cliff'], pose: (t) => { // still running, looks down, waves, and then he falls
        const run = 1 - between(t, 0.38, 0.45);
        const bye = between(t, 0.55, 0.62);
        const down = between(t, 0.74, 1);
        return { rightLeg: wave(t * 9) * 42 * run, leftLeg: -wave(t * 9) * 42 * run, rightArm: mix(-wave(t * 9) * 40 * run, 150 + wave(t * 8) * 22, bye), leftArm: mix(wave(t * 9) * 40 * run, -70, down), head: Math.sin(between(t, 0.42, 0.62) * Math.PI) * 26, y: -14 * (1 - down) + 460 * down * down, high: 1 + down * 0.25 };
      } },
      { id: 'leegloper', name: ['Leegloper', 'Deflating'], pose: (t) => {
        const size = mix(1 + Math.sin(between(t, 0, 0.18) * Math.PI) * 0.12, 0.06, between(t, 0.18, 1));
        const fly = between(t, 0.18, 1);
        return { high: size, wide: size, x: Math.sin(fly * Math.PI * 4) * 62, y: -Math.sin(fly * Math.PI) * 130 - Math.sin(fly * Math.PI * 6) * 26 * (1 - fly), spin: fly * 1080, rightArm: 90, leftArm: -90, rightLeg: 24, leftLeg: -24 };
      } },
    ],
  };

  const findMove = (kind, id) => MOVES[kind].find((move) => move.id === id);

  const FISTS = ['stoot', 'rubber', 'uppercut']; // somebody with his hands in his pockets kicks instead
  // The pose of this avatar at one moment of its walk, jump and so on: see MOVES
  function move(avatar, kind, t, more = 0) {
    let chosen = findMove(kind, avatar?.moves?.[kind]) || MOVES[kind][0];
    if (kind === 'attack' && FISTS.includes(chosen.id) && find('rightArm', avatar?.parts?.rightArm?.item)?.pockets) chosen = findMove(kind, 'trap');
    return chosen.pose(LOOPS.includes(kind) ? t : between(t, 0, 1), more);
  }

  // How fast this avatar walks, compared to the standard walk
  const walkSpeed = (avatar) => findMove('walk', avatar?.moves?.walk)?.speed || 1;

  // ---------- drawn by the visitor ----------
  // A drawing is 300 x 300 in the frame of PARTS, and fits both arms or both legs. Every drawing is under its own key, as
  // {id, kind, body, png, changed, name, fingers}. fingers: only for an arm, the visitor counts them himself. isBought: it came with an avatar of somebody else. {id, changed, gone} was thrown away.
  // js/profiel.js keeps them the same on every device
  const KINDS = { head: 'head', torso: 'torso', rightArm: 'arm', leftArm: 'arm', rightLeg: 'leg', leftLeg: 'leg' };
  // spread and hip: how much further apart the arms and legs are on this torso. drop: how much lower its shoulders are.
  // short: see ITEMS. The shapes themselves are in js/tekenen.js
  const BODIES = {
    normal: { name: ['Normaal', 'Normal'] },
    big: { name: ['Groot', 'Big'], spread: 14, hip: 6 },
    small: { name: ['Klein', 'Small'], drop: 20, short: 26 },
  };
  const DRAWING = 'tekening-';
  const DRAWN = 300;
  // A drawing has to be seen, or you are invisible: at least this many dots, and this high. A stick figure is enough
  const LEAST = { head: [900, 80], torso: [1000, 100], arm: [450, 80], leg: [450, 80] };
  const isId = (id) => typeof id === 'string' && /^[0-9a-f]{16}$/.test(id);
  function cleanDrawing(input) {
    const { id, kind, body, png, isBought, gone } = input || {};
    const name = typeof input?.name === 'string' ? input.name.trim().slice(0, drawings.MAX_NAME) : '';
    const changed = Number.isFinite(input?.changed) ? input.changed : 0;
    if (!isId(id)) return null;
    if (gone) return { id, changed, gone: true };
    if (!Object.values(KINDS).includes(kind) || !Object.hasOwn(BODIES, body) || typeof png !== 'string' || png.length > drawings.MAX_SIZE || !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(png)) return null;
    const { fingers } = input;
    const isCounted = kind === 'arm' && Number.isInteger(fingers) && fingers >= 0 && fingers <= drawings.MAX_FINGERS;
    return { id, kind, body, png, changed, ...(name && { name }), ...(isCounted && { fingers }), ...(isBought && { isBought: true }) };
  }
  const known = new Map(); // the drawings of this page: { one, picture }
  function drawn(id) {
    if (!known.has(id)) {
      let one = null;
      try { one = cleanDrawing(JSON.parse(localStorage.getItem(DRAWING + id))); } catch { /* no storage or broken */ }
      known.set(id, { one, picture: null });
    }
    return known.get(id);
  }
  // The drawing on this part of an avatar, or null
  function drawingOf(avatar, part) {
    const { drawing } = avatar?.parts?.[part] || {};
    const one = drawing ? drawn(drawing).one : null;
    return one && !one.gone && one.kind === KINDS[part] ? one : null;
  }
  function drawnPicture(id) {
    const entry = drawn(id);
    entry.picture ??= new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = DRAWN;
        canvas.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, DRAWN, DRAWN);
        resolve(canvas);
      };
      img.onerror = () => resolve(null); // broken: then the item
      img.src = entry.one.png;
    });
    return entry.picture;
  }
  // A drawing of a friend that is not in this browser: js/tekeningen.js asks the server. Once per page
  const asked = new Map();
  function fetchDrawn(avatar) {
    if (!drawings.ask) return null;
    return Promise.all(Object.keys(PARTS).map((part) => avatar.parts[part].drawing).filter((id) => id && !drawn(id).one).map((id) => {
      if (!asked.has(id)) asked.set(id, Promise.resolve().then(() => drawings.ask(id)).then((one) => { if (one) drawings.show(one); }).catch(() => { asked.delete(id); }));
      return asked.get(id);
    }));
  }
  const tellDrawing = (isSynced) => dispatchEvent(new CustomEvent('tekening', { detail: { isSynced } }));
  const drawings = {
    KINDS,
    BODIES,
    SIZE: DRAWN,
    MAX: 60,
    MAX_SIZE: 100000, // characters of one PNG
    MAX_NAME: 20,
    MAX_FINGERS: 20,
    NAMES: { head: ['Hoofd', 'Head'], torso: ['Romp', 'Torso'], arm: ['Arm', 'Arm'], leg: ['Been', 'Leg'] },
    // A new one is called Hoofd 1, Hoofd 2...
    newName(kind) {
      const taken = drawings.list().map((one) => one.name);
      const word = drawings.NAMES[kind][document.documentElement.lang === 'en' ? 1 : 0];
      let number = 1;
      while (taken.includes(`${word} ${number}`)) number += 1;
      return `${word} ${number}`;
    },
    clean: cleanDrawing,
    isEnough(canvas, kind) {
      const { data } = canvas.getContext('2d').getImageData(0, 0, DRAWN, DRAWN);
      let count = 0;
      let top = -1;
      let bottom = -1;
      for (let i = 0; i < DRAWN * DRAWN; i += 1) {
        if (data[i * 4 + 3] <= 128) continue;
        count += 1;
        bottom = Math.floor(i / DRAWN);
        if (top < 0) top = bottom;
      }
      return count >= LEAST[kind][0] && bottom - top >= LEAST[kind][1];
    },
    // Only the ones that are kept, not those of show()
    has(id) {
      try { return Boolean(localStorage.getItem(DRAWING + id)) && !drawn(id).one?.gone; } catch { return false; }
    },
    // Also those that were thrown away
    all() {
      try {
        return Object.keys(localStorage).filter((key) => key.startsWith(DRAWING)).map((key) => drawn(key.slice(DRAWING.length)).one).filter(Boolean);
      } catch {
        return [];
      }
    },
    list: () => drawings.all().filter((one) => !one.gone).sort((a, b) => b.changed - a.changed),
    // Only on this page, for an avatar from a file
    show(input) {
      const one = cleanDrawing(input);
      if (one && !drawings.has(one.id)) known.set(one.id, { one, picture: null });
    },
    // False: there is no room in this browser. isSynced: it comes from another device
    save(input, isSynced = false) {
      const one = cleanDrawing(input);
      if (!one) return false;
      try { localStorage.setItem(DRAWING + one.id, JSON.stringify(one)); } catch { return false; }
      known.set(one.id, { one, picture: null });
      tellDrawing(isSynced);
      return true;
    },
    remove: (id) => drawings.save({ id, changed: Date.now(), gone: true }),
  };
  addEventListener('storage', (event) => { // changed in another tab
    if (!event.key?.startsWith(DRAWING)) return;
    known.delete(event.key.slice(DRAWING.length));
    tellDrawing(true);
  });
  // How much shorter this leg is, see ITEMS
  function shortOf(avatar, part) {
    const drawing = drawingOf(avatar, part);
    return (drawing ? BODIES[drawing.body].short : find(part, avatar.parts[part]?.item)?.short) || 0;
  }

  // How many fingers this hand has, or null when nobody knows. part: rightArm or leftArm
  function fingersOf(avatar, part) {
    const drawing = drawingOf(avatar, part);
    return (drawing || find(part, avatar.parts[part]?.item))?.fingers ?? null;
  }

  const KEY = 'avatar';
  const KEY_ALL = 'avatars';
  const MAX = 12; // avatars per visitor
  const WIDTH = 130;
  const HEIGHT = 260;

  const isColor = (value) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
  const find = (part, item) => ITEMS.find((i) => i.part === part && i.item === item);

  // Hands in the pockets are fixed to the trousers, so those arms and that body are one. Two short legs are a pair
  const TOGETHER = [['torso', 'rightArm', 'leftArm'], ['rightLeg', 'leftLeg']];

  // How somebody ducks and slides who chose nothing: with a box on his head he goes into the box
  const LOW = ['crouch', 'slide'];
  const lowOf = (kind, head) => (findMove(kind, find('head', head)?.low) || MOVES[kind][0]).id;

  // Puts one item on an avatar. What cannot stay with it changes along
  function wear(avatar, part, item) {
    const chosen = find(part, item);
    if (part === 'head') for (const kind of LOW) if (avatar.moves?.[kind] === lowOf(kind, avatar.parts.head?.item)) avatar.moves[kind] = lowOf(kind, item);
    avatar.parts[part] = { item };
    for (const other of TOGETHER.find((group) => group.includes(part)) || []) {
      if (other === part) continue;
      if (chosen.whole) avatar.parts[other] = { item };
      else if (find(other, avatar.parts[other].item).whole) avatar.parts[other] = { item: (ITEMS.find((i) => i.part === other && i.set === chosen.set) || find(other, 'Template')).item };
    }
  }

  // What somebody is like: on the homepage it decides what he says, how he walks and what happens to him (js/karakter.js). A
  // visitor chooses it in the fitting room. Nothing chosen: it follows from how he looks, so he is always the same one
  const NATURES = {
    vrolijk: { icon: '😄', name: ['Vrolijk', 'Cheerful'], text: ['Zegt iedereen gedag. Twee keer.', 'Says hello to everybody. Twice.'] },
    mopperig: { icon: '😤', name: ['Mopperig', 'Grumpy'], text: ['Vindt overal iets van. Bedoelt het goed.', 'Has an opinion on everything. Means well.'] },
    verlegen: { icon: '🫣', name: ['Verlegen', 'Shy'], text: ['Verstopt zich, soms in een doos.', 'Hides, sometimes in a box.'] },
    slaperig: { icon: '🥱', name: ['Slaperig', 'Sleepy'], text: ['Loopt langzaam en valt zomaar in slaap.', 'Walks slowly and falls asleep anywhere.'] },
    stoer: { icon: '😎', name: ['Stoer', 'Cool'], text: ['Kan alles. Zegt hij.', 'Can do anything. So he says.'] },
    ondeugend: { icon: '😏', name: ['Ondeugend', 'Naughty'], text: ['Haalt grapjes uit. Heeft soms iets in zijn zak dat niet van hem is.', 'Plays tricks. Sometimes has something in his pocket that is not his.'] },
    gekkie: { icon: '🤪', name: ['Gekkie', 'Silly'], text: ['Denkt dat een laadbalk een thermometer is.', 'Thinks a loading bar is a thermometer.'] },
  };
  function natureOf(avatar) {
    if (Object.hasOwn(NATURES, avatar?.nature ?? '')) return avatar.nature;
    const look = JSON.stringify([avatar?.skin, ...Object.keys(PARTS).map((part) => [avatar?.parts?.[part]?.item, avatar?.parts?.[part]?.color])]);
    let sum = 7;
    for (const letter of look) sum = Math.imul(sum ^ letter.charCodeAt(0), 16777619) >>> 0;
    return Object.keys(NATURES)[(sum >>> 8) % Object.keys(NATURES).length];
  }

  // Turns anything (old saves, imported files, other people's JSON) into a valid avatar
  function clean(avatar) {
    const input = avatar && typeof avatar === 'object' ? avatar : {};
    const out = {
      version: 1,
      name: typeof input.name === 'string' ? input.name.trim().slice(0, 20) : '',
      skin: isColor(input.skin) ? input.skin.toLowerCase() : SKIN,
      parts: {},
      moves: {},
    };
    for (const kind in MOVES) out.moves[kind] = (findMove(kind, input.moves?.[kind]) || findMove(kind, LOW.includes(kind) && lowOf(kind, input.parts?.head?.item)) || MOVES[kind][0]).id;
    for (const part in PARTS) {
      const chosen = input.parts && typeof input.parts === 'object' ? input.parts[part] : null;
      const item = chosen && find(part, chosen.item) ? chosen.item : 'Template';
      out.parts[part] = { item };
      if (chosen && isColor(chosen.color) && find(part, item).color) out.parts[part].color = chosen.color.toLowerCase();
      if (chosen && isId(chosen.drawing) && !find(part, item).whole) out.parts[part].drawing = chosen.drawing;
    }
    if (typeof input.hat === 'string' && Object.hasOwn(HATS, input.hat)) out.hat = input.hat;
    if (typeof input.nature === 'string' && Object.hasOwn(NATURES, input.nature)) out.nature = input.nature;
    // Somebody who once wore a single arm or leg of Super Gerit has the drawing of then, and that one is called Boer Harm now
    if (input.odd === true) out.odd = true; // put together wrong, on purpose: see random()
    else for (const group of TOGETHER) {
      const wholes = group.filter((part) => find(part, out.parts[part].item).whole);
      if (wholes.length < group.length) for (const part of wholes) out.parts[part] = { item: 'Boer Harm' };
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
  // The same, but something rare is chosen less often
  function draws(items) {
    let left = Math.random() * items.reduce((sum, { rarity = 1 }) => sum + rarity, 0);
    return items.find(({ rarity = 1 }) => (left -= rarity) < 0) || items[0];
  }

  const ODD = 0.15; // how often a random avatar is put together wrong
  // A completely random avatar, every part from any set, with random moves
  function random(name = '') {
    const avatar = { name, skin: pick(SKINS), parts: {}, moves: {} };
    // Not the moonwalk: when nobody chose it, it looks like a bug
    for (const kind in MOVES) avatar.moves[kind] = pick(MOVES[kind].filter((one) => one.id !== 'moonwalk')).id;
    for (const part in PARTS) {
      const item = draws(ITEMS.filter((i) => i.part === part && !i.whole));
      avatar.parts[part] = { item: item.item };
      if (item.color && Math.random() < 0.7) avatar.parts[part].color = pick(COLORS);
    }
    if (Math.random() < ODD) { // one or two parts of Super Gerit where they do not belong
      avatar.odd = true;
      avatar.parts[pick(TOGETHER[0])] = { item: 'Super Gerit' };
      avatar.parts[pick(TOGETHER[1])] = { item: 'Super Gerit' };
    } else {
      for (const [part] of TOGETHER) if (Math.random() < 1 / 6) wear(avatar, part, 'Super Gerit');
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

  // A hat fits on every head: withHat() measures the head. draw: in a box of 100 by 100, with the edge of the hat at 60.
  // avatar.hat is the id, or nothing. js/avatar-editor.js decides who may wear it, js/koopwaar.js has the prices
  const LINE = '#120b24';
  function shape(ctx, fill, path, width = 4) { // width 0: without a line around it
    const one = new Path2D(path);
    ctx.lineWidth = width;
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.strokeStyle = LINE;
    ctx.fillStyle = fill;
    if (fill) ctx.fill(one);
    if (width) ctx.stroke(one);
  }
  const HATS = {
    feest: {
      name: ['Feesthoedje', 'Party hat'],
      draw(ctx) {
        shape(ctx, '#e84393', 'M26 58L50 10 74 58Q50 66 26 58z', 0);
        shape(ctx, '#f1c40f', 'M42 26L58 26 62 34 38 34zM34 42L66 42 70 50 30 50z', 0);
        shape(ctx, null, 'M26 58L50 10 74 58Q50 66 26 58z');
        shape(ctx, '#5fd0e8', 'M50 0l3 6 7-2-3 6 6 4-7 1 0 7-6-4-6 4 0-7-7-1 6-4-3-6 7 2z', 3);
      },
    },
    vergiet: {
      name: ['Vergiet', 'Colander'],
      draw(ctx) {
        shape(ctx, null, 'M10 50C-4 46-4 60 10 58M90 50c14-4 14 10 0 8', 5);
        shape(ctx, '#c3cad6', 'M10 54C10 22 30 10 50 10s40 12 40 44z');
        shape(ctx, '#e6ebf2', 'M20 44C22 28 32 19 44 17 34 24 28 32 27 44z', 0);
        shape(ctx, '#aab2c0', 'M6 52h88v9H6z');
        ctx.fillStyle = LINE;
        for (const [x, y] of [[50, 20], [38, 27], [62, 27], [50, 32], [28, 39], [40, 42], [60, 42], [72, 39], [74, 30]]) { ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 7); ctx.fill(); }
      },
    },
    kok: {
      name: ['Koksmuts', 'Chef\'s hat'],
      draw(ctx) {
        shape(ctx, '#ffffff', 'M20 44C2 40 2 16 22 16 26 0 48-4 56 7 68-3 88 6 82 22 100 24 98 44 80 44z');
        shape(ctx, null, 'M36 42V28M50 42V24M64 42V28', 3);
        shape(ctx, '#ffffff', 'M18 42h64v20H18z');
      },
    },
    propeller: {
      name: ['Propellerpet', 'Propeller cap'],
      draw(ctx) {
        shape(ctx, '#d43a3a', 'M14 56C14 30 30 20 50 20V56z', 0);
        shape(ctx, '#2e86de', 'M86 56C86 30 70 20 50 20V56z', 0);
        shape(ctx, '#f1c40f', 'M32 56C32 36 40 24 50 20 60 24 68 36 68 56z', 0);
        shape(ctx, null, 'M14 56C14 30 30 20 50 20S86 30 86 56zM32 56C32 36 40 24 50 20 60 24 68 36 68 56');
        shape(ctx, '#27ae60', 'M50 52h46c10 2 8 12-2 11-16-1-30 0-44-1z');
        shape(ctx, null, 'M50 20V8', 5);
        shape(ctx, '#f1c40f', 'M50 8C38-2 20 0 18 6c4 6 20 6 32 2zM50 8C62 18 80 16 82 10 78 4 62 4 50 8z', 3);
      },
    },
    stro: {
      name: ['Strohoed', 'Straw hat'],
      draw(ctx) {
        shape(ctx, '#eac25a', 'M-14 58C0 48 100 48 114 58 100 72 0 72-14 58z');
        shape(ctx, '#f0cf73', 'M18 54C16 22 30 12 50 12s34 10 32 42C70 60 30 60 18 54z');
        shape(ctx, '#c0392b', 'M17 42C34 49 66 49 83 42l0 12C66 61 34 61 17 54z', 3);
        shape(ctx, null, 'M34 22l8 4M52 18l9 3M44 32l8 2M66 28l7 4M0 58l10 1M90 60l12-2', 2);
      },
    },
    cowboy: {
      name: ['Cowboyhoed', 'Cowboy hat'],
      draw(ctx) {
        shape(ctx, '#7d4f2a', 'M-14 42C-4 62 104 62 114 42 116 66 84 70 50 70S-16 66-14 42z');
        shape(ctx, '#95622f', 'M20 56C22 30 24 10 36 10c6 0 10 6 14 6s8-6 14-6c12 0 14 20 16 46C66 62 34 62 20 56z');
        shape(ctx, '#3b2412', 'M20 46C36 53 64 53 80 46l1 9C64 62 36 62 19 55z', 2);
        shape(ctx, '#f1c40f', 'M50 47l2 4 5 0-4 3 1 5-4-3-4 3 1-5-4-3 5 0z', 1.5);
      },
    },
    hoog: {
      name: ['Hoge hoed', 'Top hat'],
      draw(ctx) {
        shape(ctx, '#2a2438', 'M22 54L18 4C36-2 64-2 82 4L78 54z');
        shape(ctx, '#443b5c', 'M27 8l4 32h7L35 6z', 0);
        shape(ctx, '#8e44ad', 'M21 40C38 45 62 45 79 40l-1 14H22z', 3);
        shape(ctx, '#2a2438', 'M-4 54C20 60 80 60 104 54c2 8-20 14-54 14S-6 62-4 54z');
      },
    },
    piraat: {
      name: ['Piratenhoed', 'Pirate hat'],
      draw(ctx) {
        shape(ctx, '#2b2338', 'M-8 58C6 50 10 14 50 8 90 14 94 50 108 58 80 72 20 72-8 58z');
        shape(ctx, null, 'M-1 57C20 52 28 24 50 20 72 24 80 52 101 57', 2.5);
        shape(ctx, null, 'M28 59L72 27M28 27L72 59', 9);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4.5;
        ctx.stroke(new Path2D('M28 59L72 27M28 27L72 59'));
        shape(ctx, '#d99a4e', 'M50 29c13 0 17 6 17 12 0 7-6 12-17 12s-17-5-17-12c0-6 4-12 17-12z', 3); // a biscuit
        ctx.fillStyle = '#5a3218';
        for (const [x, y] of [[43, 38], [53, 35], [59, 43], [49, 46]]) { ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 7); ctx.fill(); }
      },
    },
    wormpje: {
      name: ['Wormpje', 'Little worm'],
      draw(ctx) {
        const body = new Path2D('M20 54C30 40 40 62 52 52 64 42 58 34 62 20');
        ctx.lineCap = ctx.lineJoin = 'round';
        for (const [color, width] of [[LINE, 25], ['#f08a9b', 17]]) {
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.stroke(body);
        }
        shape(ctx, null, 'M30 41l-2 11M45 49l3 11M57 34l9 4', 2);
        for (const x of [59, 69]) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(x, 17, 5, 0, 7); ctx.fill();
          ctx.lineWidth = 2; ctx.strokeStyle = LINE; ctx.stroke();
          ctx.fillStyle = LINE;
          ctx.beginPath(); ctx.arc(x + 1, 17, 2.2, 0, 7); ctx.fill();
        }
        shape(ctx, null, 'M61 26q4 3 7 0', 2);
      },
    },
    kroon: {
      name: ['Kroon', 'Crown'],
      draw(ctx) {
        shape(ctx, '#f4c430', 'M14 60L8 18 30 36 50 6 70 36 92 18 86 60Q50 68 14 60z');
        shape(ctx, '#ffe58a', 'M19 46L16 30 30 42zM50 18L40 38 48 40z', 0);
        shape(ctx, '#d79a12', 'M13 50Q50 58 87 50L86 61Q50 69 14 61z', 3);
        for (const [x, y, color] of [[8, 17, '#e84393'], [50, 6, '#2e86de'], [92, 17, '#e84393'], [30, 58, '#27ae60'], [50, 59, '#d43a3a'], [70, 58, '#27ae60']]) {
          ctx.fillStyle = color;
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = LINE;
          ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); ctx.stroke();
        }
      },
    },
    politie: {
      name: ['Politiepet', 'Police cap'],
      draw(ctx) {
        const top = new Path2D('M12 50C2 34 8 20 30 17h42c22 3 28 17 18 33z');
        ctx.lineWidth = 4;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#120b24';
        ctx.fillStyle = '#27408b';
        ctx.fill(top);
        ctx.stroke(top);
        ctx.fillStyle = '#120b24';
        ctx.fill(new Path2D('M14 48h74v13H14z'));
        ctx.fill(new Path2D('M46 58h48c8 3 8 10 0 11-16 1-34-2-48-11z'));
        ctx.fillStyle = '#f4c95d';
        ctx.fill(new Path2D('M62 22l4 8 9 1-7 6 2 9-8-4-8 4 2-9-7-6 9-1z'));
        ctx.fillRect(14, 52, 74, 3);
      },
    },
    kerst: {
      name: ['Kerstmuts', 'Christmas hat'],
      draw(ctx) {
        const top = new Path2D('M14 50C18 22 38 4 62 8c20 3 32 18 32 36-8-8-16-11-22-10 6 5 10 10 12 16z');
        ctx.lineWidth = 4;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#120b24';
        ctx.fillStyle = '#d43a3a';
        ctx.fill(top);
        ctx.stroke(top);
        ctx.fillStyle = '#ffffff';
        for (const fur of ['M14 46h72a8 8 0 0 1 0 16H14a8 8 0 0 1 0-16z', 'M85 44a9 9 0 1 0 18 0 9 9 0 1 0-18 0z'].map((path) => new Path2D(path))) {
          ctx.fill(fur);
          ctx.stroke(fur);
        }
      },
    },
  };
  // The head with the hat on it, as one picture with room around it. So a game does not have to know about hats
  const hatted = new WeakMap(); // the picture of a head: { hat: the new one }
  const ROOM = 0.4;
  function withHat(layer, hat) {
    const head = layer.picture;
    if (!hatted.has(head)) hatted.set(head, {});
    const made = hatted.get(head);
    if (!made[hat]) {
      const grid = 100;
      const small = document.createElement('canvas');
      small.width = small.height = grid;
      const look = small.getContext('2d', { willReadFrequently: true });
      look.drawImage(head, 0, 0, grid, grid);
      const { data } = look.getImageData(0, 0, grid, grid);
      const rows = [];
      for (let y = 0; y < grid; y++) {
        let [from, to] = [grid, 0];
        for (let x = 0; x < grid; x++) if (data[(y * grid + x) * 4 + 3] > 90) [from, to] = [Math.min(from, x), x];
        if (to - from > 8) rows.push({ y, from, to });
      }
      const upper = rows.slice(0, Math.ceil(rows.length * 0.6)); // without the neck
      const middle = (key) => upper.map((row) => row[key]).sort((a, b) => a - b)[Math.floor(upper.length / 2)] ?? grid / 2;
      const [from, to, top, low] = [middle('from'), middle('to'), rows[0]?.y ?? 0, rows.at(-1)?.y ?? grid];
      const wide = Math.max(40, to - from) * 1.16;
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = Math.round(head.width * (1 + ROOM * 2));
      const ctx = canvas.getContext('2d', { willReadFrequently: true }); // not in the graphics card: that can lose it
      ctx.drawImage(head, head.width * ROOM, head.width * ROOM);
      ctx.translate(head.width * ROOM, head.width * ROOM);
      ctx.scale(head.width / grid, head.width / grid);
      ctx.translate((from + to) / 2 - wide / 2, top + (low - top) * 0.3 - wide * 0.6);
      ctx.scale(wide / 100, wide / 100);
      HATS[hat].draw(ctx);
      made[hat] = canvas;
    }
    return { ...layer, picture: made[hat], x: layer.x - layer.size * ROOM, y: layer.y - layer.size * ROOM, size: layer.size * (1 + ROOM * 2) };
  }

  // The parts back to front, each with its picture and frame. The editor uses this to find which part you click.
  // draft: a drawing that is not finished, for js/tekenen.js: {pictures: {rightArm: a canvas}, body}
  async function layers(avatar, draft = null) {
    avatar = clean(avatar);
    if (!draft) await fetchDrawn(avatar);
    const drawnOn = {};
    const pics = await Promise.all(ORDER.map(async (part) => {
      if (draft?.pictures[part]) {
        drawnOn[part] = BODIES[draft.body];
        return draft.pictures[part];
      }
      const drawing = drawingOf(avatar, part);
      const own = drawing && await drawnPicture(drawing.id);
      if (own) drawnOn[part] = BODIES[drawing.body];
      return own || picture(avatar, part);
    }));
    const itemOf = (part) => drawnOn[part] || find(part, avatar.parts[part].item);
    const lower = Math.min(itemOf('rightLeg').short || 0, itemOf('leftLeg').short || 0);
    const { spread = 0, hip = 0, drop = 0 } = drawnOn.torso || {};
    const MOVED = { head: [0, drop], rightArm: [-spread, drop], leftArm: [spread, drop], rightLeg: [-hip, 0], leftLeg: [hip, 0] };
    return ORDER.map((part, i) => {
      const { pivot = PARTS[part].pivot, frame = PARTS[part], pockets = false, short = 0 } = itemOf(part);
      const [right, down] = MOVED[part] || [0, 0];
      const layer = { part, picture: pics[i], ...PARTS[part], x: frame.x + right, y: frame.y + lower + down, size: frame.size, pivot: [pivot[0] + right, pivot[1] + lower + down], pockets, short };
      return part === 'head' && avatar.hat ? withHat(layer, avatar.hat) : layer;
    });
  }

  // Paints the parts from layers() on ctx right away, in avatar units: the avatar fills the box
  // (0, 0) to (130, 260) of the current transform. Games call this every frame with a new pose.
  // pose: angles in degrees, for example {rightArm: 150} waves. Also: head, leftArm, leftLeg, rightLeg,
  //       and body to tilt the whole avatar around its feet, or spin to turn it around its middle.
  // Not angles: x and y move the avatar, wide and high stretch it from its feet (1 is normal, wide: -1 looks the other
  // way), move: {head: [x, y]} moves one part away from its place, and stretch: {rightArm: 2} makes one part longer.
  // hide: ['torso'] leaves parts out, and ground: 1 puts the head on the ground, however long the legs are.
  // sink: how far the hips go down, from 0 to 1 (on the ground).
  function paint(ctx, parts, pose = {}) {
    ctx.save();
    const { x = 0, y = 0, wide = 1, high = 1 } = pose;
    if (x || y) ctx.translate(x, y);
    if (pose.body || wide !== 1 || high !== 1) {
      ctx.translate(WIDTH / 2, HEIGHT - 12);
      ctx.rotate(((pose.body || 0) * Math.PI) / 180);
      ctx.scale(wide, high);
      ctx.translate(-WIDTH / 2, -(HEIGHT - 12));
    }
    if (pose.spin) {
      ctx.translate(WIDTH / 2, HEIGHT / 2);
      ctx.rotate((pose.spin * Math.PI) / 180);
      ctx.translate(-WIDTH / 2, -HEIGHT / 2);
    }
    if (pose.sink) ctx.translate(0, pose.sink * (HEIGHT - 12 - (parts.find(({ part }) => part === 'rightLeg')?.pivot[1] ?? 156)));
    for (const layer of parts) {
      if (pose.hide?.includes(layer.part)) continue;
      ctx.save();
      if (pose.ground && layer.part === 'head') ctx.translate(0, pose.ground * (HEIGHT - 12 - layer.pivot[1]));
      const away = pose.move?.[layer.part];
      if (away) ctx.translate(away[0], away[1]);
      let angle = pose[layer.part];
      let longer = pose.stretch?.[layer.part];
      if (layer.pockets) {
        angle = Math.max(-4, Math.min(4, (angle || 0) * 0.04));
        longer = longer < 1 ? longer : 0;
      }
      if (layer.short && angle) angle *= 0.6; // short legs, small steps
      if (angle || longer) {
        ctx.translate(layer.pivot[0], layer.pivot[1]);
        ctx.rotate(((angle || 0) * Math.PI) / 180);
        if (longer) ctx.scale(1, longer);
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
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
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

  window.Avatar = { PARTS, ORDER, ITEMS, HATS, NATURES, natureOf, MOVES, LOOPS, COLORS, SKINS, WIDTH, HEIGHT, KEY, KEY_ALL, MAX, clean, load, save, saved, loadAll, saveAll, random, layers, outline, paint, draw, find, wear, move, walkSpeed, drawings, drawingOf, shortOf, fingersOf };
})();
