// The blocks you make a .mggame with, and what a game looks like.
//
// A game is a world of cells with blocks in it, and wires between blocks. A block that is on sends power through its wires.
// What a block does with that: `ins` are its inputs, and spel-motor.js is where it happens. There is never any code in a game.
//
// A new block: a line in BLOCKS here, what it does in spel-motor.js, and what it looks like in spel-beeld.js.
// The names of blocks, settings and inputs are in the files of visitors: never change or reuse one, only add.
window.Blokken = (() => {
  // The kinds of settings. The first value is what you get when you do not choose
  const num = (standard, min, max, name) => ({ kind: 'number', standard, min, max, name });
  const choice = (options, name) => ({ kind: 'choice', standard: Object.keys(options)[0], options, name });
  const colour = (standard) => ({ kind: 'colour', standard, name: ['Kleur', 'Colour'] });
  // Something out of game.songs, see muziek.js. 0 is what it does without, and -1 is silence
  const song = (name, zero = ['Gewoon', 'Normal'], hasNone = false) => ({ kind: 'song', standard: 0, name, zero, hasNone });
  // first: what a new block gets, when that is not what a block in an old file means without it
  const yes = (standard, name, first = standard) => ({ kind: 'yes', standard, first, name });
  const words = (name = ['Tekst', 'Text'], more = {}) => ({ kind: 'text', standard: '', name, ...more });
  // A picture out of game.pics, see spel-plaatjes.js. 0 is what it looks like without
  const pic = () => ({ kind: 'pic', standard: 0, name: ['Eigen plaatje', 'Your own picture'] });

  const GROUPS = { bouwen: ['Bouwen', 'Building'], bewegen: ['Bewegen', 'Moving'], merken: ['Merken', 'Noticing'], denken: ['Denken', 'Thinking'], leven: ['Leven', 'Living'], spel: ['Spel', 'Game'] };
  const ACTS = { walk: ['Loopt heen en weer', 'Walks up and down'], chase: ['Zit achter je aan', 'Chases you'], fly: ['Vliegt', 'Flies'], path: ['Volgt een route', 'Follows a route'], still: ['Staat stil', 'Stands still'] };
  const route = num(1, 1, 9, ['Route', 'Route']);
  const power = { aan: ['Aan', 'On'] };
  const looks = (options) => choice(options, ['Uiterlijk', 'Look']);
  const when = (touch, tap, more = {}) => ({ touch: yes(touch, ['Bij aanraken', 'On touch']), tap: yes(tap, ['Bij klikken of tikken', 'On click or tap']), use: yes(false, ['Met E of omhoog, als je erbij staat', 'With E or up, when you stand there']), shot: yes(false, ['Als de speler erop schiet', 'When the player shoots it']), power: yes(true, ['Bij stroom', 'On power']), ...more }); // what makes it do something

  // For the block 'press'. Not the keys that a game uses already: see KEYS in spel.js. d1 is the digit 1
  const KEYS = Object.fromEntries([...'FGHQXCVBNMYUIOJKL'].map((key) => [key, [key, key]]).concat([...'1234567890'].map((key) => [`d${key}`, [key, key]])));
  const ICONS = Object.fromEntries('✋ ⭐ ⚡ 🔥 ❄️ 💣 🚀 🏹 🛡️ 🔨 🔧 💡 🔑 🚪 🎁 🍎 ❤️ 👁️ 💬 📣 🎵 🚗 👢 🪄'.split(' ').map((icon, i) => [`i${i + 1}`, [icon, icon]])); // only add at the end

  // For the block 'decor'. Only add at the end
  const DECOR = Object.fromEntries('🌳 🌲 🌴 🌵 🌸 🌻 🍄 🪨 🏠 🏰 ⛺ 🚀 ⛵ 🚗 🪑 🛏️ 📺 🕯️ 🎈 🎄 ⛄ ☁️ 🌙 ⭐ 🌈 🔥 💎 🍕 🍰 🍎 👑 🗡️ 🛡️ 🐱 🐶 🐔 🐟 🦋 👻 🤖 ❓ ➡️'.split(' ').map((icon, i) => [`d${i + 1}`, [icon, icon]]));
  const HITS = choice({ hurt: ['Kost een leven', 'Costs a life'], push: ['Geeft je een duw', 'Pushes you away'], fight: ['Een gevecht om de beurt', 'A fight in turns'], none: ['Niks, hij is aardig', 'Nothing, it is friendly'] }, ['Als hij je aanraakt', 'When it touches you']);
  const wide = (name) => ({ kind: 'pic', standard: 0, wide: true, name }); // a background: a wide picture
  const FLEE = choice({ yes: ['Mag gewoon', 'Just allowed'], hurt: ['Kost een leven', 'Costs a life'], no: ['Kan niet', 'Not possible'] }, ['Wegrennen uit het gevecht', 'Running away from the fight']);
  const LOSE = choice({ hurt: ['Kost een leven', 'Costs a life'], none: ['Kost niks', 'Costs nothing'] }, ['Als je het gevecht verliest', 'When you lose the fight']);
  const SIZE = num(1, 0.5, 6, ['Grootte (1 = gewoon, 2 = dubbel)', 'Size (1 = normal, 2 = double)']);
  const FOES = { slime: ['Blubber', 'Blob'], ghost: ['Spook', 'Ghost'], robot: ['Robot', 'Robot'] };

  // ---------- a fight in turns ----------
  const TRICKS = { ren: ['Rent op je af', 'Runs at you'], gooi: ['Gooit met dingen', 'Throws things'], pik: ['Sluipt en grijpt', 'Sneaks and grabs'], golf: ['Maakt golven over de grond', 'Makes waves over the ground'], schaduw: ['Duikt in de grond en komt onder je omhoog', 'Sinks into the ground and comes up under you'], cape: ['Vliegt laag over', 'Flies over, very low'], boemerang: ['Gooit een boemerang', 'Throws a boomerang'] };
  const FACES = choice({ left: ['Links', 'Left'], right: ['Rechts', 'Right'] }, ['Je tekening kijkt naar', 'Your drawing looks to the']);
  const state = (nl, en) => ({ ...pic(), name: [nl, en] }); // what it looks like when something happens
  // isFight: the editor puts these together
  const fights = (set) => Object.fromEntries(Object.entries(set).map(([key, one]) => [key, { ...one, isFight: true }]));
  const FIGHT = {
    ...fights({
      called: words(['Hoe hij heet', 'What it is called']),
      hello: words(['Wat hij zegt als het gevecht begint', 'What it says when the fight begins']),
      bye: words(['Wat hij zegt als hij verslagen is', 'What it says when it is beaten']),
      group: num(1, 1, 3, ['Met hoeveel ze zijn', 'How many there are']),
      trick: choice({ auto: ['Past bij hoe hij eruitziet', 'Fits what it looks like'], ...TRICKS }, ['Zijn aanval', 'Its attack']),
      trick2: choice({ none: ['Geen', 'None'], ...TRICKS }, ['Nog een aanval', 'Another attack']),
      punch: num(1, 0.5, 5, ['Hoe hard hij slaat (1 = gewoon)', 'How hard it hits (1 = normal)']),
      xp: num(5, 0, 999, ['Ervaring als je wint (voor je level)', 'Experience when you win (for your level)']),
      picHit: state('Plaatje als hij aanvalt', 'Picture when it attacks'),
      picHurt: state('Plaatje als hij geraakt wordt', 'Picture when it is hit'),
      picDown: state('Plaatje als hij verslagen is', 'Picture when it is beaten'),
      fightSong: song(['Muziek in dit gevecht', 'Music in this fight'], ['Gewoon', 'Normal']),
    }),
    faces: FACES,
  };
  // For the block 'buddy': the characters of js/avatar.js. Only add at the end
  const BUDDIES = { Toaf: ['Toaf', 'Toaf'], Kip: ['Kip', 'Chicken'], 'Super Gerit': ['Super Gerit', 'Super Gerit'], 'Boer Harm': ['Boer Harm', 'Farmer Harm'], Crimineel: ['Crimineel', 'Criminal'], Template: ['Blanco', 'Blank'] };

  // ---------- a short film: the block 'film' ----------
  // The steps, one after another. who: the id of a block (see ACTORS), -1 is the player and 0 nobody. x and y are a place in the world.
  // What they do is in FILM in spel-motor.js. Only add
  const who = (hasNone = false) => ({ kind: 'who', standard: hasNone ? 0 : -1, hasNone, name: ['Wie', 'Who'] });
  const place = { x: num(0, 0, 299, ['x', 'x']), y: num(0, 0, 99, ['y', 'y']) }; // the editor lets you click it
  const secs = (standard, name = ['Seconden', 'Seconds'], min = 0.1) => num(standard, min, 30, name);
  const EMOTES = Object.fromEntries('❗ ❓ ❤️ 💢 😂 😭 😴 😱 💡 🎵 💦 😎 🤔 ✨'.split(' ').map((icon, i) => [`e${i + 1}`, [icon, icon]])); // only add at the end
  const STEPS = {
    say: { icon: '💬', name: ['Iemand zegt iets', 'Somebody says something'], set: { who: who(true), text: words(['Wat er gezegd wordt', 'What is said'], { long: true }), pic: { ...pic(), name: ['Plaatje ernaast', 'Picture next to it'] } } },
    walk: { icon: '👣', name: ['Iemand loopt ergens heen', 'Somebody walks somewhere'], set: { who: who(), ...place, pace: num(4, 0.5, 30, ['Snelheid', 'Speed']) } },
    look: { icon: '🎥', name: ['De camera gaat ergens heen', 'The camera goes somewhere'], set: { ...place, zoom: num(1.3, 0.5, 4, ['Hoe dichtbij (1 = gewoon)', 'How close (1 = normal)']), seconds: secs(1) } },
    back: { icon: '↩️', name: ['De camera gaat terug', 'The camera goes back'], set: { seconds: secs(1) } },
    wait: { icon: '⏳', name: ['Even wachten', 'Wait a moment'], set: { seconds: secs(1) } },
    hop: { icon: '🦘', name: ['Iemand springt', 'Somebody jumps'], set: { who: who(), many: num(1, 1, 9, ['Hoe vaak', 'How often']) } },
    turn: { icon: '🔄', name: ['Iemand kijkt een kant op', 'Somebody looks to a side'], set: { who: who(), side: choice({ left: ['Naar links', 'To the left'], right: ['Naar rechts', 'To the right'] }, ['Welke kant', 'Which side']) } },
    emote: { icon: '❗', name: ['Iemand laat iets merken', 'Somebody shows a feeling'], set: { who: who(), icon: { ...choice(EMOTES, ['Wat', 'What']), isIcons: true }, seconds: secs(1) } },
    scene: { icon: '🖼️', name: ['Een groot plaatje in beeld', 'A big picture on the screen'], set: { scene: wide(['Welk plaatje. Het blijft staan tot het filmpje om is', 'Which picture. It stays until the film is over']), seconds: secs(1) } },
    fade: { icon: '🌑', name: ['Het beeld wordt zwart, of weer gewoon', 'The screen goes black, or normal again'], set: { to: choice({ black: ['Zwart', 'Black'], clear: ['Weer gewoon', 'Normal again'] }, ['Wat', 'What']), seconds: secs(0.8) } },
    shake: { icon: '📳', name: ['Alles schudt', 'Everything shakes'], set: { seconds: secs(0.6) } },
    sound: { icon: '🔊', name: ['Je hoort een geluid', 'You hear a sound'], set: { song: song(['Geluid', 'Sound'], ['Kant-en-klaar', 'Ready-made']), tune: choice({ ping: ['Ping', 'Ping'], good: ['Goed', 'Good'], bad: ['Fout', 'Bad'], boom: ['Knal', 'Bang'] }, ['Welk', 'Which']) } },
  };
  const ACTORS = new Set(['enemy', 'buddy', 'decor']); // who can play in a film, next to the player

  // cell: part of the ground, never moves. sends: it can be the start of a wire. hidden: you only see it with the wires on
  const BLOCKS = {
    // ---------- building ----------
    wall: { group: 'bouwen', cell: true, name: ['Muur', 'Wall'], set: { color: colour('#6b4a9c'), look: choice({ plain: ['Glad', 'Plain'], brick: ['Baksteen', 'Brick'], grass: ['Gras erop', 'Grass on top'], wood: ['Hout', 'Wood'], hedge: ['Heg', 'Hedge'] }, ['Uiterlijk', 'Look']) } },
    ice: { group: 'bouwen', cell: true, name: ['IJs', 'Ice'], set: {} },
    lava: { group: 'bouwen', cell: true, name: ['Lava', 'Lava'], set: { color: colour('#ff5a1f') } },
    water: { group: 'bouwen', cell: true, name: ['Water', 'Water'], set: {} },
    ladder: { group: 'bouwen', cell: true, name: ['Ladder', 'Ladder'], set: {} },
    mud: { group: 'bouwen', cell: true, name: ['Stroef gras', 'Rough grass'], set: { color: colour('#4f8f3a') } },
    road: { group: 'bouwen', cell: true, name: ['Vloer', 'Floor'], set: { color: colour('#55536b') } },
    sign: { group: 'bouwen', name: ['Bordje', 'Sign'], set: { text: words() } },
    decor: { group: 'bouwen', name: ['Versiering', 'Decoration'], set: { icon: { ...choice(DECOR, ['Wat het is', 'What it is']), isIcons: true }, moves: choice({ still: ['Staat stil', 'Stands still'], sway: ['Wiebelt', 'Sways'], bob: ['Gaat op en neer', 'Goes up and down'], spin: ['Draait rond', 'Spins around'] }, ['Beweging', 'Movement']), front: yes(false, ['Voor de speler langs', 'In front of the player']) } },

    // ---------- moving ----------
    lift: { group: 'bewegen', solid: true, sends: true, name: ['Lift', 'Lift'], ins: power, set: { dx: num(0, -40, 40, ['Naar rechts', 'To the right']), dy: num(-3, -40, 40, ['Naar beneden', 'Down']), seconds: num(3, 0.5, 30, ['Seconden', 'Seconds']), way: choice({ loop: ['Heen en weer', 'Back and forth'], power: ['Heen met stroom, terug zonder', 'There with power, back without'] }, ['Hoe', 'How']), color: colour('#d9a227') } },
    belt: { group: 'bewegen', solid: true, name: ['Lopende band', 'Conveyor belt'], ins: power, set: { speed: num(3, -10, 10, ['Snelheid', 'Speed']) } },
    spring: { group: 'bewegen', sends: true, name: ['Trampoline', 'Trampoline'], set: { high: num(6, 1, 20, ['Hoogte', 'Height']) } },
    portal: { group: 'bewegen', sends: true, name: ['Portaal', 'Portal'], set: { pair: num(1, 1, 9, ['Paar', 'Pair']), look: looks({ portal: ['Portaal', 'Portal'], door: ['Deur', 'Door'], hole: ['Muizengat', 'Mouse hole'] }), use: yes(false, ['Pas als je op E of omhoog drukt', 'Only when you press E or up']) } },
    crate: { group: 'bewegen', solid: true, sends: true, name: ['Duwblok', 'Crate'], set: { look: looks({ wood: ['Hout', 'Wood'], stone: ['Steen', 'Stone'], gift: ['Cadeau', 'Present'] }), color: colour('#b97a3d') } },
    ball: { group: 'bewegen', sends: true, name: ['Sleepbal', 'Drag ball'], ins: { nieuw: ['Een keer erbij', 'One more try'] }, set: {
      way: choice({ pull: ['Trek hem naar achteren, en laat los', 'Pull it back, and let go'], move: ['Sleep hem rond, en gooi', 'Drag it around, and throw'] }, ['Hoe', 'How']),
      look: looks({ ball: ['Bal', 'Ball'], stone: ['Steen', 'Stone'], head: ['Jouw hoofd', 'Your head'], bomb: ['Bom', 'Bomb'] }),
      power: num(26, 1, 45, ['Hoe hard', 'How hard']),
      far: num(3, 0.5, 10, ['Hoe ver je kunt trekken', 'How far you can pull']),
      tries: num(3, 0, 99, ['Hoe vaak (0 = zo vaak je wilt)', 'How often (0 = as often as you like)']),
      weight: num(3, 0.2, 20, ['Gewicht', 'Weight']),
      bounce: num(0.2, 0, 0.95, ['Hoe goed hij stuitert (0 tot 0,95)', 'How well it bounces (0 to 0.95)']),
      boom: num(0, 0, 8, ['Ontploft bij een klap, zo groot (0 = niet)', 'Explodes when it hits, this big (0 = not)']),
      aim: yes(true, ['Stippen: waar hij heen gaat', 'Dots: where it will go']),
      color: colour('#e8425a'),
    } },
    loose: { group: 'bewegen', sends: true, name: ['Los blok', 'Loose block'], set: {
      shape: choice({ box: ['Blok', 'Block'], plank: ['Plank', 'Plank'], round: ['Rond', 'Round'], ramp: ['Driehoek', 'Triangle'] }, ['Vorm', 'Shape']),
      look: looks({ wood: ['Hout', 'Wood'], stone: ['Steen', 'Stone'], glass: ['Glas', 'Glass'], metal: ['Metaal', 'Metal'] }),
      strength: num(10, 0, 99, ['Hoe hard de klap moet zijn (0 = breekt nooit)', 'How hard the hit has to be (0 = never breaks)']),
      weight: num(1, 0.2, 20, ['Gewicht', 'Weight']),
      bounce: num(0, 0, 0.95, ['Hoe goed het stuitert (0 tot 0,95)', 'How well it bounces (0 to 0.95)']),
      hang: yes(false, ['Zweeft, tot er iets tegenaan komt', 'Floats, until something hits it']),
      boom: num(0, 0, 8, ['Ontploft als het breekt, zo groot (0 = niet)', 'Explodes when it breaks, this big (0 = not)']),
      reward: num(0, 0, 999, ['Munten als het breekt', 'Coins when it breaks']),
      color: colour('#c98a4b'),
    } },
    draw: { group: 'bewegen', sends: true, name: ['Tekenvlak', 'Drawing area'], ins: { ...power, wis: ['Wissen', 'Wipe'] }, set: {
      makes: choice({ solid: ['Vast: je kunt erop lopen', 'Fixed: you can walk on it'], loose: ['Los: het valt en rolt', 'Loose: it falls and rolls'], bounce: ['Trampoline', 'Trampoline'], ice: ['IJs', 'Ice'], ladder: ['Ladder', 'Ladder'], lava: ['Lava', 'Lava'] }, ['Wat je tekent wordt', 'What you draw becomes']),
      ink: num(12, 0, 200, ['Inkt, in vakjes (0 = zoveel je wilt)', 'Ink, in cells (0 = as much as you like)']),
      times: num(0, 0, 99, ['Hoe vaak je mag tekenen (0 = zo vaak je wilt)', 'How often you can draw (0 = as often as you like)']),
      weight: num(1, 0.2, 20, ['Gewicht', 'Weight']),
      bounce: num(0, 0, 0.95, ['Hoe goed het stuitert (0 tot 0,95)', 'How well it bounces (0 to 0.95)']),
      high: num(5, 1, 20, ['Hoe hoog je springt', 'How high you jump']),
      color: colour('#2e86de'),
    } },
    door: { group: 'bewegen', solid: true, sends: true, name: ['Deur', 'Door'], ins: { open: ['Open', 'Open'] }, set: { ...when(false, false, { touch: yes(false, ['Als je ervoor staat', 'When you stand in front of it'], true) }), look: looks({ slide: ['Schuifdeur', 'Sliding door'], wood: ['Hout', 'Wood'], bars: ['Tralies', 'Bars'] }), color: colour('#c0392b') } },
    wind: { group: 'bewegen', name: ['Wind', 'Wind'], ins: power, set: { dx: num(20, -60, 60, ['Naar rechts', 'To the right']), dy: num(0, -60, 60, ['Naar beneden', 'Down']) } },

    // ---------- noticing ----------
    button: { group: 'merken', sends: true, name: ['Knop', 'Button'], ins: power, set: { ...when(true, false), mode: choice({ hold: ['Zolang er iets op staat', 'While something is on it'], once: ['Blijft ingedrukt', 'Stays pressed'], switch: ['Aan en uit', 'On and off'] }, ['Hoe', 'How']), look: looks({ button: ['Knop', 'Button'], lever: ['Hendel', 'Lever'] }), price: num(0, 0, 9999, ['Kost munten (0 = gratis)', 'Costs coins (0 = free)']), text: words(), color: colour('#e74c3c') } },
    zone: { group: 'merken', sends: true, hidden: true, name: ['Is er iemand?', 'Is somebody there?'], set: { who: choice({ player: ['Speler', 'Player'], enemy: ['Vijand', 'Enemy'], crate: ['Duwblok', 'Crate'], shot: ['Schot van de speler', 'Shot of the player'] }, ['Wie of wat', 'Who or what']) } },
    press: { group: 'merken', sends: true, hidden: true, name: ['Toets', 'Press a key'], ins: power, set: { key: choice(KEYS, ['Toets op het toetsenbord', 'Key on the keyboard']), icon: { ...choice(ICONS, ['Icoontje van de knop, voor telefoons', 'Icon of the button, for phones']), isIcons: true }, text: words(['Wat het doet, in een paar woorden', 'What it does, in a few words']), mode: choice({ hold: ['Zolang je hem indrukt', 'While you hold it'], repeat: ['Steeds opnieuw, zolang je hem indrukt', 'Again and again, while you hold it'], once: ['Werkt maar één keer', 'Works only once'], switch: ['Aan en uit', 'On and off'] }, ['Hoe', 'How']), wait: num(0, 0, 600, ['Seconden wachten tot het weer kan', 'Seconds to wait until it works again']) } },
    note: { group: 'merken', sends: true, name: ['Tekstknop', 'Text button'], ins: power, set: { ...when(true, true), text: words(['Tekst (een lege regel is een nieuwe bladzijde)', 'Text (an empty line is a new page)'], { long: true }), label: words(['Wat er op de knop staat (leeg is ?)', 'What is on the button (empty is ?)']), color: colour('#2e86de') } },
    key: { group: 'merken', sends: true, name: ['Sleutel', 'Key'], set: { color: colour('#f1c40f') } },
    lock: { group: 'merken', solid: true, sends: true, name: ['Slot', 'Lock'], set: { color: colour('#f1c40f') } },
    empty: { group: 'merken', sends: true, hidden: true, name: ['Alle vijanden weg', 'No enemies left'], set: {} },
    purse: { group: 'merken', sends: true, hidden: true, name: ['Genoeg munten', 'Enough coins'], set: { many: num(0, 0, 9999, ['Hoeveel (0 = alle)', 'How many (0 = all)']) } },
    fight: { group: 'merken', sends: true, hidden: true, name: ['Na een gevecht', 'After a fight'], ins: { van: ['Van deze vijand', 'Of this enemy'] }, set: { how: choice({ won: ['Gewonnen', 'Won'], lost: ['Verloren', 'Lost'], fled: ['Weggerend', 'Ran away'] }, ['Hoe het afliep', 'How it ended']) } },

    // ---------- thinking ----------
    counter: { group: 'denken', sends: true, hidden: true, name: ['Teller', 'Counter'], ins: { plus: ['Erbij', 'Add'], reset: ['Op nul', 'To zero'] }, set: { target: num(3, 1, 999, ['Aan vanaf', 'On from']) } },
    number: { group: 'denken', sends: true, hidden: true, name: ['Getal', 'Number'], ins: { plus: ['Erbij', 'Add'], min: ['Eraf', 'Take away'], reset: ['Terug naar het begin', 'Back to the beginning'] }, set: {
      text: words(['Hoe het heet (zoals Punten)', 'What it is called (like Points)']),
      show: yes(true, ['Laat het zien op het scherm', 'Show it on the screen']),
      begin: num(0, -99999, 99999, ['Begint op', 'Begins at']),
      step: num(1, 0, 99999, ['Hoeveel erbij of eraf per keer', 'How much is added or taken away each time']),
      when: choice({ more: ['Dit getal of hoger is', 'Is this number or more'], less: ['Dit getal of lager is', 'Is this number or less'], same: ['Precies dit getal is', 'Is exactly this number'] }, ['Gaat aan als het', 'Turns on when it']),
      target: num(10, -99999, 99999, ['Dit getal', 'This number']),
      nr: num(1, 1, 20, ['Welk getal (blokken met hetzelfde nummer delen het)', 'Which number (blocks with the same one share it)']),
    } },
    timer: { group: 'denken', sends: true, hidden: true, name: ['Wekker', 'Timer'], ins: { start: ['Start', 'Start'] }, set: { seconds: num(3, 0.1, 600, ['Seconden', 'Seconds']), repeat: choice({ no: ['Eén keer', 'Once'], yes: ['Steeds opnieuw', 'Again and again'] }, ['Herhalen', 'Repeat']) } },
    and: { group: 'denken', sends: true, hidden: true, name: ['En', 'And'], ins: power, set: {} },
    or: { group: 'denken', sends: true, hidden: true, name: ['Of', 'Or'], ins: power, set: {} },
    not: { group: 'denken', sends: true, hidden: true, name: ['Niet', 'Not'], ins: power, set: {} },
    random: { group: 'denken', sends: true, hidden: true, name: ['Toeval', 'Chance'], ins: power, set: { chance: num(50, 0, 100, ['Kans in procenten', 'Chance in percent']) } },
    memory: { group: 'denken', sends: true, hidden: true, name: ['Geheugen', 'Memory'], ins: { aan: ['Aan', 'On'], uit: ['Uit', 'Off'] }, set: {} },

    // ---------- living ----------
    enemy: { group: 'leven', sends: true, name: ['Vijand of vriend', 'Enemy or friend'], ins: { vecht: ['Begint een gevecht', 'Starts a fight'] }, set: { look: looks(FOES), act: choice(ACTS, ['Wat hij doet', 'What it does']), hits: HITS, speed: num(2, 0, 12, ['Snelheid', 'Speed']), health: num(1, 1, 999, ['Levens', 'Health']), reward: num(0, 0, 999, ['Munten als hij weg is', 'Coins when it is gone']), size: SIZE, flee: FLEE, lose: LOSE, route, color: colour('#8e44ad'), ...FIGHT } },
    buddy: { group: 'leven', sends: true, name: ['Maatje', 'Buddy'], ins: { aan: ['Gaat mee', 'Comes along'] }, set: { look: looks(BUDDIES), called: words(['Hoe hij heet', 'What it is called']), touch: yes(true, ['Gaat mee als je hem aanraakt', 'Comes along when you touch it']), picWalk: state('Plaatje als hij loopt', 'Picture when it walks'), picHit: state('Plaatje als hij aanvalt', 'Picture when it attacks'), picHurt: state('Plaatje als hij geraakt wordt', 'Picture when it is hit'), faces: FACES } },
    spawner: { group: 'leven', sends: true, name: ['Vijandenmaker', 'Enemy maker'], ins: { start: ['Start', 'Start'] }, set: { count: num(5, 1, 200, ['Hoeveel', 'How many']), every: num(1, 0.1, 60, ['Seconden ertussen', 'Seconds in between']), look: looks(FOES), act: choice(ACTS, ['Wat ze doen', 'What they do']), hits: HITS, speed: num(2, 0, 12, ['Snelheid', 'Speed']), health: num(1, 1, 999, ['Levens', 'Health']), reward: num(0, 0, 999, ['Munten als hij weg is', 'Coins when it is gone']), size: SIZE, flee: FLEE, lose: LOSE, route, color: colour('#8e44ad'), ...FIGHT } },
    path: { group: 'leven', hidden: true, name: ['Punt van een route', 'Point of a route'], set: { route, order: num(1, 1, 99, ['Hoeveelste', 'Which one']) } },
    turret: { group: 'leven', name: ['Schieter', 'Shooter'], ins: power, set: { at: choice({ player: ['Op de speler', 'At the player'], enemy: ['Op vijanden', 'At enemies'] }, ['Schiet', 'Shoots']), range: num(6, 1, 30, ['Hoe ver', 'How far']), every: num(1.5, 0.2, 20, ['Seconden ertussen', 'Seconds in between']), damage: num(1, 1, 99, ['Schade', 'Damage']) } },
    spot: { group: 'leven', sends: true, name: ['Bouwplek voor een toren', 'Place to build a tower'], set: { cost: num(20, 0, 9999, ['Prijs', 'Price']) } },
    base: { group: 'leven', sends: true, name: ['Verdedig dit', 'Defend this'], set: { health: num(10, 1, 999, ['Levens', 'Health']), look: choice({ cake: ['Taart', 'Cake'], castle: ['Kasteel', 'Castle'] }, ['Uiterlijk', 'Look']) } },
    racer: { group: 'leven', sends: true, name: ['Andere auto', 'Other car'], set: { route, speed: num(8, 1, 14, ['Snelheid', 'Speed']), color: colour('#2e86de') } },
    spikes: { group: 'leven', sends: true, name: ['Stekels', 'Spikes'], ins: power, set: {} },

    // ---------- game ----------
    start: { group: 'spel', sends: true, name: ['Start', 'Start'], set: { angle: num(0, 0, 359, ['Kijkrichting', 'Direction']), me: state('De speler als eigen plaatje', 'The player as your own picture'), meWalk: state('Plaatje als de speler loopt', 'Picture when the player walks'), meHit: state('Plaatje als de speler aanvalt', 'Picture when the player attacks'), meHurt: state('Plaatje als de speler geraakt wordt', 'Picture when the player is hit'), faces: FACES } },
    finish: { group: 'spel', sends: true, name: ['Finish', 'Finish'], ins: { open: ['Open', 'Open'] }, set: { laps: num(1, 1, 50, ['Rondes (auto)', 'Laps (car)']), place: num(1, 1, 9, ['Gewonnen tot en met plek (auto)', 'Won up to place (car)']) } },
    check: { group: 'spel', sends: true, name: ['Controlepunt', 'Checkpoint'], set: {} },
    coin: { group: 'spel', sends: true, name: ['Munt', 'Coin'], set: { look: looks({ coin: ['Munt', 'Coin'], gem: ['Edelsteen', 'Gem'], star: ['Ster', 'Star'] }), worth: num(1, 1, 999, ['Waarde', 'Worth']) } },
    heart: { group: 'spel', sends: true, name: ['Extra leven', 'Extra life'], set: {} },
    snack: { group: 'spel', sends: true, name: ['Eten voor een gevecht', 'Food for a fight'], ins: { aan: ['Krijg je', 'You get it'] }, set: { what: looks({ koek: ['Koek: maakt je beter', 'Biscuit: makes you better'], limonade: ['Limonade: geeft energie', 'Lemonade: gives energy'] }), many: num(1, 1, 99, ['Hoeveel', 'How many']) } },
    light: { group: 'spel', name: ['Lamp', 'Lamp'], ins: power, set: {} },
    show: { group: 'spel', hidden: true, name: ['Laat tekst zien', 'Show text'], ins: power, set: { text: words(), seconds: num(3, 0.5, 30, ['Seconden', 'Seconds']) } },
    film: { group: 'spel', sends: true, hidden: true, name: ['Filmpje', 'Short film'], ins: power, set: { steps: { kind: 'steps', standard: [], name: ['Wat er gebeurt', 'What happens'] }, touch: yes(false, ['Begint als de speler in dit vak komt', 'Begins when the player enters this area']), once: yes(true, ['Maar één keer', 'Only once']) } },
    sound: { group: 'spel', hidden: true, name: ['Geluid', 'Sound'], ins: power, set: { how: choice({ once: ['Eén keer', 'Once'], loop: ['Zolang er stroom op staat', 'While it has power'], music: ['Wordt de achtergrondmuziek', 'Becomes the background music'], quiet: ['Stopt de achtergrondmuziek', 'Stops the background music'] }, ['Hoe', 'How']), song: song(['Geluid', 'Sound'], ['Kant-en-klaar', 'Ready-made']), tune: choice({ ping: ['Ping', 'Ping'], good: ['Goed', 'Good'], bad: ['Fout', 'Bad'], boom: ['Knal', 'Bang'] }, ['Welk', 'Which']) } },
    pay: { group: 'spel', hidden: true, name: ['Geef munten', 'Give coins'], ins: power, set: { many: num(10, -9999, 9999, ['Hoeveel', 'How many']) } },
    hero: { group: 'spel', sends: true, hidden: true, name: ['Doe iets met de speler', 'Do something to the player'], ins: power, set: {
      does: choice({ move: ['Komt hierheen', 'Comes here'], hurt: ['Raakt levens kwijt', 'Loses lives'], heal: ['Krijgt levens', 'Gets lives'], stop: ['Staat even stil', 'Stands still for a moment'], pace: ['Loopt sneller of langzamer', 'Walks faster or slower'], push: ['Krijgt een duw', 'Gets a push'], shoot: ['Schiet, de kant op waar je kijkt', 'Shoots, the way you look'], safe: ['Kan even niks gebeuren', 'Cannot be hurt for a moment'], high: ['Springt hoger of lager', 'Jumps higher or lower'], fly: ['Kan vliegen', 'Can fly'], size: ['Wordt groter of kleiner', 'Gets bigger or smaller'], rest: ['Rust uit: alle harten en energie voor gevechten', 'Rests: all hearts and energy for fights'] }, ['Wat er gebeurt', 'What happens']),
      touch: yes(false, ['Ook bij aanraken', 'On touch as well']),
      many: num(1, 1, 99, ['Hoeveel levens', 'How many lives']),
      back: yes(true, ['Terug naar het begin of het controlepunt', 'Back to the start or the checkpoint']),
      seconds: num(2, 0.1, 60, ['Seconden', 'Seconds']),
      pace: num(2, 0.2, 3, ['Hoeveel (1 = gewoon, 2 = dubbel)', 'How much (1 = normal, 2 = double)']),
      dx: num(0, -30, 30, ['Duw naar rechts', 'Push to the right']),
      dy: num(-15, -30, 30, ['Duw naar beneden', 'Push down']),
      ammo: choice({ laser: ['Laser', 'Laser'], ball: ['Bal', 'Ball'], fire: ['Vuur', 'Fire'], snow: ['Sneeuwbal: maakt langzaam', 'Snowball: slows down'] }, ['Wat je schiet', 'What you shoot']),
      range: num(10, 1, 60, ['Hoe ver', 'How far']),
      damage: num(1, 0, 99, ['Schade', 'Damage']),
      color: colour('#ff3b5c'),
    } },
    win: { group: 'spel', hidden: true, name: ['Gewonnen', 'Won'], ins: power, set: {} },
    lose: { group: 'spel', hidden: true, name: ['Verloren', 'Lost'], ins: power, set: {} },
  };

  // What a block does, for the editor. sends: also says when it is on
  const HELP = {
    wall: ['Hier kan niemand doorheen. Sleep om hem groter te maken.', 'Nobody gets through. Drag to make it bigger.'],
    ice: ['Een gladde muur: je glijdt door als je erop loopt.', 'A slippery wall: you keep sliding when you walk on it.'],
    lava: ['Wie erin komt, verliest een leven.', 'Whoever gets in loses a life.'],
    water: ['Van opzij kun je erin zwemmen. Van boven ga je er langzamer.', 'From the side you can swim in it. From above it slows you down.'],
    ladder: ['Klimmen met omhoog en omlaag.', 'Climb with up and down.'],
    mud: ['Je gaat hier langzamer, ook met de auto.', 'You are slower here, in the car too.'],
    road: ['Alleen voor hoe het eruitziet: hier loop of rijd je gewoon overheen.', 'Only for the looks: you just walk or drive over it.'],
    sign: ['Laat de tekst zien als je in de buurt komt. Het spel gaat door.', 'Shows its text when you come near. The game goes on.'],
    decor: ['Alleen voor het mooi: iedereen loopt erdoorheen. Sleep om het groter te maken. Of teken zelf een plaatje.', 'Only for the looks: everybody walks through it. Drag to make it bigger. Or draw a picture yourself.'],
    number: ['Onzichtbaar. Houdt een getal bij, zoals punten, energie of een aftelklok, en laat het op het scherm zien. Een draadje kan er iets bij of af doen.', 'Invisible. Keeps a number, like points, energy or a countdown, and shows it on the screen. A wire can add to it or take away from it.'],
    lift: ['Een plaat die heen en weer gaat en je meeneemt. Andere dingen kun je eraan vastmaken. Aan als hij aan het eind is.', 'A platform that goes back and forth and takes you along. You can attach other things to it. On when it is at the end.'],
    belt: ['Schuift je opzij. Een snelheid onder de 0 is naar links.', 'Moves you sideways. A speed below 0 is to the left.'],
    spring: ['Spring erop en je vliegt omhoog. Alleen in een game van opzij. Aan als iemand springt.', 'Land on it and you fly up. Only in a game from the side. On when somebody jumps.'],
    portal: ['Zet er twee neer met hetzelfde paar: wie in de ene stapt, komt uit de andere. Het kan er ook uitzien als een deur.', 'Place two with the same pair: whoever steps into one comes out of the other. It can also look like a door.'],
    crate: ['Kun je duwen, en kan een knop ingedrukt houden. Aan als iemand hem duwt.', 'You can push it, and it can hold down a button. On while somebody pushes it.'],
    ball: ['Pak hem vast met de muis of je vinger, en laat los. Hij raakt losse blokken, vijanden, en alles dat op een schot let. Munten, sleutels en de finish kan hij ook pakken. Aan als hij op is en alles stilligt.', 'Grab it with the mouse or your finger, and let go. It hits loose blocks, enemies, and everything that looks for a shot. It can take coins, keys and the finish too. On when there are no tries left and everything lies still.'],
    loose: ['Valt, kantelt, schuift en breekt bij een harde klap. Stapel ze maar op. Van boven vallen ze niet, daar schuiven ze. Aan als het gebroken is.', 'Falls, tumbles, slides and breaks when it is hit hard. Stack them up. From above they do not fall, there they slide. On when it is broken.'],
    door: ['Dicht is hij een muur. Hieronder kies je wanneer hij opengaat. Voor stroom trek je een draadje naar de deur, vanaf een knop bijvoorbeeld. Wil je er ergens anders weer uitkomen? Trek een draadje van deur naar deur.', 'Shut, it is a wall. Choose below when it opens. For power, run a wire to the door, from a button for example. Want to come out somewhere else? Run a wire from door to door.'],
    wind: ['Duwt je een kant op. In een race is dit een turbostrook.', 'Pushes you one way. In a race this is a boost.'],
    button: ['Geeft stroom als hij ingedrukt is. Hieronder kies je hoe dat gaat.', 'Gives power when it is pressed. Choose below how that happens.'],
    zone: ['Onzichtbaar. Aan zolang er iemand in dit vak is.', 'Invisible. On while somebody is in this area.'],
    press: ['Onzichtbaar. Geeft stroom als de speler een toets indrukt. Op een telefoon komt er een knop met het icoontje. Trek een draadje naar wat er moet gebeuren. Gaat er een draadje in, dan werkt de toets alleen als daar stroom op staat.', 'Invisible. Gives power when the player presses a key. On a phone there is a button with the icon. Run a wire to what should happen. With a wire going in, the key only works when that has power.'],
    note: ['Laat een tekst lezen, en het spel wacht zolang. Goed voor uitleg. Maak hem groot en onzichtbaar, en je leest het als je een kamer binnenkomt. Aan als het gelezen is.', 'Shows a text to read, and the game waits. Good for a tutorial. Make it big and invisible, and you read it when you enter a room. On when it has been read.'],
    key: ['Past op een slot met dezelfde kleur. Aan als hij gepakt is.', 'Fits a lock of the same colour. On when it is taken.'],
    lock: ['Gaat weg als je de sleutel met dezelfde kleur hebt. Aan als het open is.', 'Goes away when you have the key of the same colour. On when it is open.'],
    empty: ['Onzichtbaar. Aan als er geen vijanden zijn.', 'Invisible. On when there are no enemies.'],
    purse: ['Onzichtbaar. Aan als de speler genoeg munten heeft.', 'Invisible. On when the player has enough coins.'],
    fight: ['Onzichtbaar. Geeft een tikje stroom als een gevecht om de beurt voorbij is: gewonnen, verloren of weggerend, dat kies jij. Trek er een draadje naartoe van een vijand, en het gaat alleen over die vijand. Zonder draadje telt elk gevecht.', 'Invisible. Gives a short bit of power when a fight in turns is over: won, lost or ran away, you choose. Run a wire to it from an enemy, and it is only about that enemy. Without a wire every fight counts.'],
    counter: ['Telt hoe vaak er stroom kwam. Aan als het genoeg is.', 'Counts how often power came. On when that is enough.'],
    timer: ['Wacht, en geeft dan een tikje stroom. Zonder draadje erin begint hij meteen.', 'Waits, and then gives a short bit of power. Without a wire going in it starts right away.'],
    and: ['Aan als alles wat eraan vastzit aan is.', 'On when everything connected to it is on.'],
    or: ['Aan als er minstens één ding aan is.', 'On when at least one thing is on.'],
    not: ['Andersom: aan als er geen stroom komt.', 'The other way around: on when no power comes in.'],
    random: ['Geeft soms stroom door, en soms niet.', 'Sometimes passes the power on, and sometimes not.'],
    memory: ['Onthoudt of hij aan of uit gezet is.', 'Remembers whether it was turned on or off.'],
    draw: ['Klik erop, of druk op E als je erbij staat: het spel wacht, en je tekent in dit vak. Na Klaar wordt je tekening echt: een brug, een blok dat valt, een ladder… Aan als er iets getekend is.', 'Click it, or press E when you are next to it: the game waits, and you draw in this area. After Done your drawing becomes real: a bridge, a block that falls, a ladder… On when something was drawn.'],
    enemy: ['Raak je hem aan, dan kost dat een leven. Van opzij kun je erop springen. Hij kan ook aardig zijn, of om de beurt met je vechten: dan is hij pas weg als je dat wint. Met een draadje begint het gevecht wanneer jij wilt, zoals na een filmpje. Aan als hij weg is.', 'Touching it costs a life. From the side you can jump on it. It can be friendly too, or fight you in turns: then it is only gone when you win. With a wire the fight begins when you want, like after a short film. On when it is gone.'],
    buddy: ['Loopt achter je aan als je hem hebt gevonden, en vecht mee in een gevecht om de beurt. Je kunt er één tegelijk bij je hebben. Aan als hij meegaat.', 'Walks behind you once you found it, and helps you in a fight in turns. You can have one with you at a time. On when it comes along.'],
    snack: ['Om te pakken, voor in een gevecht om de beurt. Met een draadje krijg je het ook, zoals van een knop die munten kost. Aan als het gepakt is.', 'To collect, for in a fight in turns. A wire gives it to you too, like from a button that costs coins. On when it is taken.'],
    film: ['Onzichtbaar. Het spel wacht, en iemand loopt, praat of springt, of de camera kijkt ergens heen. Zet er stappen in. Zonder draadje begint het meteen, als begin van je game. Aan als het filmpje om is.', 'Invisible. The game waits, and somebody walks, talks or jumps, or the camera looks somewhere. Put steps in it. Without a wire it begins right away, as the opening of your game. On when the film is over.'],
    spawner: ['Onzichtbaar. Maakt vijanden op deze plek. Aan als ze er allemaal uit zijn.', 'Invisible. Makes enemies on this spot. On when they are all out.'],
    path: ['Onzichtbaar. Vijanden en auto\'s lopen van 1 naar 2 naar 3. Makkelijker: klik op een vijand die een route volgt, en dan op Teken de route.', 'Invisible. Enemies and cars go from 1 to 2 to 3. Easier: click an enemy that follows a route, and then Draw the route.'],
    turret: ['Schiet op de speler of op vijanden.', 'Shoots at the player or at enemies.'],
    spot: ['Hier kan de speler een toren bouwen, voor munten.', 'The player can build a tower here, for coins.'],
    base: ['Komen er te veel vijanden bij, dan is het spel verloren.', 'When too many enemies reach it, the game is lost.'],
    racer: ['Rijdt mee over een route. Zet er punten voor neer.', 'Races along a route. Place points for it.'],
    spikes: ['Kosten een leven als je ze raakt.', 'Cost a life when you touch them.'],
    start: ['Hier begint de speler. Er is er maar één van. Wat je hieraan vastmaakt, beweegt met de speler mee. Aan zodra het spel begint.', 'The player begins here. There is only one. What you attach to it moves along with the player. On as soon as the game begins.'],
    finish: ['Kom hier en je hebt gewonnen. Met een draadje eraan moet er eerst stroom op staan.', 'Get here and you win. With a wire going in, it needs power first.'],
    check: ['Ga je af, dan begin je hier weer. In een race moet je erlangs voordat een ronde telt.', 'When you lose a life you start here again. In a race you have to pass it before a lap counts.'],
    coin: ['Om te pakken. Aan als hij gepakt is.', 'To collect. On when it is taken.'],
    heart: ['Een leven erbij.', 'One more life.'],
    light: ['Maakt een donkere game licht.', 'Lights up a dark game.'],
    show: ['Onzichtbaar. Laat even tekst zien als er stroom komt. Het spel gaat door.', 'Invisible. Shows a text for a moment when power comes. The game goes on.'],
    sound: ['Onzichtbaar. Speelt geluid of muziek als er stroom komt. Zelf iets maken kan ook. Hoort het bij een munt, deur of ander ding? Kies het dan daar, bij Geluid.', 'Invisible. Plays a sound or music when power comes. You can make your own. Does it belong to a coin, a door or another thing? Then choose it there, at Sound.'],
    hero: ['Onzichtbaar. Komt er stroom, dan gebeurt er iets met de speler. Trek er een draadje naartoe van een knop, of van "Is er iemand?". Met "Schiet" raak je vijanden en andere auto\'s, en ook knoppen, deuren en een vak dat op een schot let. Met "Komt hierheen" zet je dit blok neer waar de speler uit moet komen.', 'Invisible. When power comes, something happens to the player. Run a wire to it from a button, or from "Is somebody there?". With "Shoots" you hit enemies and other cars, and also buttons, doors and an area that looks for a shot. With "Comes here" you place this block where the player should end up.'],
    pay: ['Onzichtbaar. Geeft munten als er stroom komt. Onder de 0 kost het munten.', 'Invisible. Gives coins when power comes. Below 0 it costs coins.'],
    win: ['Onzichtbaar. Komt hier stroom, dan is het spel gewonnen.', 'Invisible. When power comes, the game is won.'],
    lose: ['Onzichtbaar. Komt hier stroom, dan is het spel verloren.', 'Invisible. When power comes, the game is lost.'],
  };

  // You can hide everything you see, except what the game can not do without
  for (const [type, one] of Object.entries(BLOCKS)) if (!one.hidden && !['start', 'enemy', 'racer'].includes(type)) one.set.seen = yes(true, ['Zichtbaar', 'Visible']);

  // The sound of a thing itself
  for (const type of ['coin', 'key', 'lock', 'heart', 'snack', 'buddy', 'button', 'note', 'door', 'spring', 'portal', 'check', 'enemy', 'crate', 'spot', 'base', 'press', 'ball', 'loose']) BLOCKS[type].set.sfx = song(['Geluid', 'Sound'], ['Gewoon', 'Normal'], true);

  // Power on 'weg' takes a thing out of the game, on 'komt' it comes (back). With a wire on 'komt' it is not there at first. A wire from a block to itself: it is gone after it was used.
  // Not for the ground, which never changes, and not for what a race counts
  for (const [type, one] of Object.entries(BLOCKS)) if (!one.cell && (!one.hidden || ['zone', 'spawner', 'hero', 'press'].includes(type)) && !['start', 'path', 'racer', 'check'].includes(type)) one.ins = { ...one.ins, komt: ['Tevoorschijn', 'Appear'], weg: ['Weghalen', 'Remove'] };

  // 'vast': it moves along with what the wire comes from (Motor.CARRIERS). Not for what moves by itself
  for (const [type, one] of Object.entries(BLOCKS)) if (!one.cell && (!one.hidden || ['zone', 'spawner', 'hero'].includes(type)) && !['start', 'path', 'racer', 'enemy', 'buddy', 'crate', 'ball', 'loose', 'draw'].includes(type)) one.ins = { ...one.ins, vast: ['Beweegt mee', 'Moves along'] };
  // A picture of your own
  for (const [type, one] of Object.entries(BLOCKS)) if (['wall', 'road', 'spawner'].includes(type) || (!one.cell && !one.hidden && !['start', 'path', 'wind', 'draw'].includes(type))) one.set.pic = pic();
  for (const type of ['enemy', 'spawner']) BLOCKS[type].set.arena = wide(['Eigen arena voor dit gevecht', 'Your own arena for this fight']);
  // A car: your own is the start. Without a turn it stays upright, and only looks left or right
  for (const type of ['racer', 'start']) Object.assign(BLOCKS[type].set, {
    pic: pic(), turns: yes(true, ['Plaatje draait mee', 'Picture turns along']),
    nose: choice({ left: ['Links', 'Left'], right: ['Rechts', 'Right'], up: ['Boven', 'Up'], down: ['Onder', 'Down'] }, ['De voorkant op je tekening zit', 'The front in your drawing is']),
  });

  // The settings of the whole game
  const GAME = {
    name: words(['Naam', 'Name']),
    maker: words(['Maker', 'Maker']),
    goal: words(['Wat je moet doen', 'What you have to do']),
    control: choice({ jump: ['Lopen en springen, van opzij', 'Walk and jump, from the side'], walk: ['Vrij lopen, van boven', 'Walk around, from above'], step: ['Stap voor stap, van boven', 'Step by step, from above'], car: ['Autorijden, van boven', 'Drive a car, from above'], mouse: ['Aanwijzen en bouwen', 'Point and build'], aim: ['Niet lopen, alleen slepen, van opzij', 'No walking, only dragging, from the side'] }, ['Besturing', 'Controls']),
    camera: choice({ follow: ['Loopt mee', 'Follows you'], whole: ['Alles in beeld', 'Everything in view'] }, ['Camera', 'Camera']),
    sky: choice({ day: ['Dag', 'Day'], night: ['Nacht', 'Night'], cave: ['Grot', 'Cave'], grass: ['Gras', 'Grass'], floor: ['Tegels', 'Tiles'], kitchen: ['Keuken', 'Kitchen'], sunset: ['Zonsondergang', 'Sunset'], snow: ['Sneeuw', 'Snow'], desert: ['Woestijn', 'Desert'], space: ['Ruimte', 'Space'], sea: ['Onder water', 'Under water'] }, ['Achtergrond', 'Background']),
    scene: wide(['Zelf getekende achtergrond', 'Background you drew']),
    sceneFit: choice({ still: ['Staat stil en vult het beeld', 'Stands still and fills the view'], far: ['Schuift langzaam mee, ver weg', 'Moves slowly, far away'], world: ['Zit vast en herhaalt zich', 'Fixed, again and again'], whole: ['Eén keer, precies over de hele wereld', 'Once, exactly over the whole world'] }, ['Hoe je achtergrond beweegt', 'How your background moves']),
    arena: wide(['Zelf getekende arena voor gevechten', 'Arena you drew for fights']),
    low: choice({ none: ['Kan niet', 'Not possible'], crouch: ['Bukken', 'Ducking'], slide: ['Glijden', 'Sliding'], both: ['Bukken en glijden', 'Ducking and sliding'] }, ['Bukken en glijden (pijltje omlaag)', 'Ducking and sliding (arrow down)']),
    gravity: num(1, 0.1, 3, ['Zwaartekracht', 'Gravity']),
    dark: num(0, 0, 20, ['Hoe ver je ziet in het donker (0 = licht)', 'How far you see in the dark (0 = light)']),
    grow: yes(false, ['Levels: je wordt sterker van gevechten', 'Levels: fights make you stronger']),
    lives: num(3, 0, 99, ['Levens (0 = oneindig)', 'Lives (0 = endless)']),
    money: num(0, 0, 9999, ['Munten aan het begin', 'Coins at the start']),
    music: song(['Achtergrondmuziek', 'Background music'], ['Geen', 'None']),
    fightSong: song(['Muziek in een gevecht', 'Music in a fight'], ['Gewoon', 'Normal']),
    jumpSound: song(['Geluid van een sprong', 'Sound of a jump'], ['Gewoon', 'Normal'], true),
    hurtSound: song(['Geluid als je geraakt wordt', 'Sound when you are hurt'], ['Gewoon', 'Normal'], true),
    w: num(30, 5, 300, ['Breedte', 'Width']),
    h: num(15, 5, 100, ['Hoogte', 'Height']),
  };
  const MAX = { blocks: 3000, wires: 1000, text: 160, long: 1500, cells: 20000, steps: 60 };

  // ---------- making sure a game is safe and complete: a file can come from anybody ----------
  function cleanValue({ kind, standard, min, max, options, long }, value) {
    if (kind === 'number') return typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : standard;
    if (kind === 'song') return Number.isInteger(value) && value >= -1 && value < 10000 ? value : standard;
    if (kind === 'pic') return Number.isInteger(value) && value >= 0 && value < 10000 ? value : standard;
    if (kind === 'who') return Number.isInteger(value) && value >= -1 ? value : standard;
    if (kind === 'steps') return (Array.isArray(value) ? value : []).slice(0, MAX.steps).filter((one) => one && typeof one.does === 'string' && Object.hasOwn(STEPS, one.does)).map((one) => cleanStep(one));
    if (kind === 'yes') return typeof value === 'boolean' ? value : standard;
    if (kind === 'choice') return typeof value === 'string' && Object.hasOwn(options, value) ? value : standard;
    if (kind === 'colour') return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : standard;
    const line = (one) => (typeof one !== 'string' ? '' : long ? one.replace(/\r\n?/g, '\n').replace(/[^\P{Cc}\n]/gu, ' ').slice(0, MAX.long) : one.replace(/\p{Cc}/gu, ' ').slice(0, MAX.text));
    return Array.isArray(value) ? [line(value[0]), line(value[1])] : line(value); // one language, or [Dutch, English]
  }
  const cleanStep = ({ does, ...more }) => ({ does, ...Object.fromEntries(Object.entries(STEPS[does].set).map(([key, setting]) => [key, cleanValue(setting, more[key])])) });
  // The same block, with every value of one kind (pic, song, who) changed by work(). Also the ones in the steps of a film
  function mapKind(b, kind, work) {
    const next = { ...b };
    for (const [key, setting] of Object.entries(BLOCKS[b.type].set)) {
      if (setting.kind === kind) next[key] = work(b[key]);
      else if (setting.kind === 'steps' && b[key]) next[key] = b[key].map((one) => ({ ...one, ...Object.fromEntries(Object.entries(STEPS[one.does].set).filter(([, { kind: is }]) => is === kind).map(([name]) => [name, work(one[name])])) }));
    }
    return next;
  }
  // Somewhere else in the world, with the places in its film
  const shift = (b, dx, dy) => ({ ...b, x: b.x + dx, y: b.y + dy, ...(b.steps && { steps: b.steps.map((one) => ('x' in one ? { ...one, x: one.x + dx, y: one.y + dy } : one)) }) });
  const whole = (value, min, max) => (Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : min);

  // The number of the format, in every game and at the front of a .mggame. Up by one when the site that is online gets something new
  // in a file (a block, a setting), or when something starts to mean something else. An older page then says that it is too old,
  // instead of quietly losing what it does not know.
  // UPGRADES: what has to change in a game of that number to get to the next one. Nothing, when there is only more: what a file does
  // not have gets its standard value. So never change a standard without a line here. Never remove a line: an old file goes through all of them.
  // Test it with scripts/oude-spellen/controleer.mjs
  const VERSION = 8;
  const UPGRADES = {
    1: (old) => old, // 2 has more: the block "Do something to the player", and music and sounds
    2: (old) => old, // 3 has more: the block for a key, and shooting
    3: (old) => old, // 4 has more: the ball you drag, loose blocks, and a game where you do not walk
    4: (old) => old, // 5 has more: pictures of your own, decoration, numbers, things that move along, and friends
    5: (old) => old, // 6 has more: a picture that moves there and back, ducking and sliding, a fight in turns, and the block to draw on
    6: (old) => old, // 7 has more: how big an enemy is, what running away or losing a fight costs, the block for after a fight, a car of your own that turns, and backgrounds and arenas you draw
    7: (old) => old, // 8 has more: short films, a buddy, food, levels, more about fights, pictures for an attack, and bigger pictures with more frames
  };
  // For everything that was kept: a file, or a game in this browser. After this it is a game of now
  function read(input) {
    if (!input || typeof input !== 'object') throw new Error('no game');
    let version = Number.isInteger(input.version) && input.version > 0 ? input.version : 1; // the first files had no number
    if (version > VERSION) throw new Error('newer');
    for (; version < VERSION; version += 1) input = UPGRADES[version](input);
    return clean(input);
  }

  // For a game of now
  function clean(input) {
    if (!input || typeof input !== 'object') throw new Error('no game');
    const game = { version: VERSION, ...Object.fromEntries(Object.entries(GAME).map(([key, setting]) => [key, cleanValue(setting, input[key])])) };
    game.w = Math.round(game.w);
    game.h = Math.min(Math.round(game.h), Math.floor(MAX.cells / game.w));
    game.lives = Math.round(game.lives);
    game.songs = Muziek.clean(input.songs);
    game.pics = Plaatjes.clean(input.pics);
    game.blocks = [];
    const ids = new Map();
    const typeOf = new Map();
    for (const one of (Array.isArray(input.blocks) ? input.blocks : []).slice(0, MAX.blocks)) {
      const kind = one && typeof one.type === 'string' && Object.hasOwn(BLOCKS, one.type) ? BLOCKS[one.type] : null;
      if (!kind || !Number.isInteger(one.id) || ids.has(one.id)) continue; // made by a newer site: the rest still works
      const x = whole(one.x, 0, game.w - 1);
      const y = whole(one.y, 0, game.h - 1);
      const block = { id: one.id, type: one.type, x, y, w: whole(one.w ?? 1, 1, game.w - x), h: whole(one.h ?? 1, 1, game.h - y) };
      for (const [key, setting] of Object.entries(kind.set)) block[key] = cleanValue(setting, one[key]);
      ids.set(one.id, kind);
      typeOf.set(one.id, one.type);
      game.blocks.push(block);
    }
    game.blocks = game.blocks.map((b) => (b.type === 'film' ? mapKind(b, 'who', (one) => (one > 0 && !ACTORS.has(typeOf.get(one)) ? 0 : one)) : b)); // somebody who is not there
    game.wires = (Array.isArray(input.wires) ? input.wires : []).slice(0, MAX.wires)
      .filter((wire) => Array.isArray(wire) && ids.get(wire[0])?.sends && typeof wire[2] === 'string' && Object.hasOwn(ids.get(wire[1])?.ins || {}, wire[2]))
      .map(([from, to, input_]) => [from, to, input_]);
    return game;
  }

  const fresh = (type) => Object.fromEntries(Object.entries(BLOCKS[type].set).map(([key, { standard, first = standard }]) => [key, first])); // the settings of a new block

  return { BLOCKS, GROUPS, GAME, HELP, MAX, STEPS, ACTORS, VERSION, read, clean, cleanValue, cleanStep, mapKind, shift, fresh };
})();
