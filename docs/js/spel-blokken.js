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
  const words = (name = ['Tekst', 'Text']) => ({ kind: 'text', standard: '', name });

  const GROUPS = { bouwen: ['Bouwen', 'Building'], bewegen: ['Bewegen', 'Moving'], merken: ['Merken', 'Noticing'], denken: ['Denken', 'Thinking'], leven: ['Leven', 'Living'], spel: ['Spel', 'Game'] };
  const ACTS = { walk: ['Loopt heen en weer', 'Walks up and down'], chase: ['Zit achter je aan', 'Chases you'], fly: ['Vliegt', 'Flies'], path: ['Volgt een route', 'Follows a route'], still: ['Staat stil', 'Stands still'] };
  const route = num(1, 1, 9, ['Route', 'Route']);
  const power = { aan: ['Aan', 'On'] };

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

    // ---------- moving ----------
    lift: { group: 'bewegen', solid: true, name: ['Lift', 'Lift'], ins: power, set: { dx: num(0, -40, 40, ['Naar rechts', 'To the right']), dy: num(-3, -40, 40, ['Naar beneden', 'Down']), seconds: num(3, 0.5, 30, ['Seconden', 'Seconds']), way: choice({ loop: ['Heen en weer', 'Back and forth'], power: ['Heen met stroom, terug zonder', 'There with power, back without'] }, ['Hoe', 'How']), color: colour('#d9a227') } },
    belt: { group: 'bewegen', solid: true, name: ['Lopende band', 'Conveyor belt'], ins: power, set: { speed: num(3, -10, 10, ['Snelheid', 'Speed']) } },
    spring: { group: 'bewegen', name: ['Trampoline', 'Trampoline'], set: { high: num(6, 1, 20, ['Hoogte', 'Height']) } },
    portal: { group: 'bewegen', name: ['Portaal', 'Portal'], set: { pair: num(1, 1, 9, ['Paar', 'Pair']) } },
    crate: { group: 'bewegen', solid: true, name: ['Duwblok', 'Crate'], set: { color: colour('#b97a3d') } },
    door: { group: 'bewegen', solid: true, sends: true, name: ['Deur', 'Door'], ins: { open: ['Open', 'Open'] }, set: { color: colour('#c0392b') } },
    wind: { group: 'bewegen', name: ['Wind', 'Wind'], ins: power, set: { dx: num(20, -60, 60, ['Naar rechts', 'To the right']), dy: num(0, -60, 60, ['Naar beneden', 'Down']) } },

    // ---------- noticing ----------
    button: { group: 'merken', sends: true, name: ['Knop', 'Button'], set: { mode: choice({ hold: ['Zolang er iets op staat', 'While something is on it'], once: ['Blijft ingedrukt', 'Stays pressed'], switch: ['Aan en uit', 'On and off'] }, ['Hoe', 'How']), text: words(), color: colour('#e74c3c') } },
    zone: { group: 'merken', sends: true, hidden: true, name: ['Is er iemand?', 'Is somebody there?'], set: { who: choice({ player: ['Speler', 'Player'], enemy: ['Vijand', 'Enemy'], crate: ['Duwblok', 'Crate'] }, ['Wie', 'Who']) } },
    key: { group: 'merken', sends: true, name: ['Sleutel', 'Key'], set: { color: colour('#f1c40f') } },
    lock: { group: 'merken', solid: true, sends: true, name: ['Slot', 'Lock'], set: { color: colour('#f1c40f') } },
    empty: { group: 'merken', sends: true, hidden: true, name: ['Alle vijanden weg', 'No enemies left'], set: {} },
    purse: { group: 'merken', sends: true, hidden: true, name: ['Genoeg munten', 'Enough coins'], set: { many: num(0, 0, 9999, ['Hoeveel (0 = alle)', 'How many (0 = all)']) } },

    // ---------- thinking ----------
    counter: { group: 'denken', sends: true, hidden: true, name: ['Teller', 'Counter'], ins: { plus: ['Erbij', 'Add'], reset: ['Op nul', 'To zero'] }, set: { target: num(3, 1, 999, ['Aan vanaf', 'On from']) } },
    timer: { group: 'denken', sends: true, hidden: true, name: ['Wekker', 'Timer'], ins: { start: ['Start', 'Start'] }, set: { seconds: num(3, 0.1, 600, ['Seconden', 'Seconds']), repeat: choice({ no: ['Eén keer', 'Once'], yes: ['Steeds opnieuw', 'Again and again'] }, ['Herhalen', 'Repeat']) } },
    and: { group: 'denken', sends: true, hidden: true, name: ['En', 'And'], ins: power, set: {} },
    or: { group: 'denken', sends: true, hidden: true, name: ['Of', 'Or'], ins: power, set: {} },
    not: { group: 'denken', sends: true, hidden: true, name: ['Niet', 'Not'], ins: power, set: {} },
    random: { group: 'denken', sends: true, hidden: true, name: ['Toeval', 'Chance'], ins: power, set: { chance: num(50, 0, 100, ['Kans in procenten', 'Chance in percent']) } },
    memory: { group: 'denken', sends: true, hidden: true, name: ['Geheugen', 'Memory'], ins: { aan: ['Aan', 'On'], uit: ['Uit', 'Off'] }, set: {} },

    // ---------- living ----------
    enemy: { group: 'leven', sends: true, name: ['Vijand', 'Enemy'], set: { act: choice(ACTS, ['Wat hij doet', 'What it does']), speed: num(2, 0, 12, ['Snelheid', 'Speed']), health: num(1, 1, 999, ['Levens', 'Health']), reward: num(0, 0, 999, ['Munten als hij weg is', 'Coins when it is gone']), route, color: colour('#8e44ad') } },
    spawner: { group: 'leven', sends: true, name: ['Vijandenmaker', 'Enemy maker'], ins: { start: ['Start', 'Start'] }, set: { count: num(5, 1, 200, ['Hoeveel', 'How many']), every: num(1, 0.1, 60, ['Seconden ertussen', 'Seconds in between']), act: choice(ACTS, ['Wat ze doen', 'What they do']), speed: num(2, 0, 12, ['Snelheid', 'Speed']), health: num(1, 1, 999, ['Levens', 'Health']), reward: num(0, 0, 999, ['Munten als hij weg is', 'Coins when it is gone']), route, color: colour('#8e44ad') } },
    path: { group: 'leven', hidden: true, name: ['Punt van een route', 'Point of a route'], set: { route, order: num(1, 1, 99, ['Hoeveelste', 'Which one']) } },
    turret: { group: 'leven', name: ['Schieter', 'Shooter'], ins: power, set: { at: choice({ player: ['Op de speler', 'At the player'], enemy: ['Op vijanden', 'At enemies'] }, ['Schiet', 'Shoots']), range: num(6, 1, 30, ['Hoe ver', 'How far']), every: num(1.5, 0.2, 20, ['Seconden ertussen', 'Seconds in between']), damage: num(1, 1, 99, ['Schade', 'Damage']) } },
    spot: { group: 'leven', name: ['Bouwplek voor een toren', 'Place to build a tower'], set: { cost: num(20, 0, 9999, ['Prijs', 'Price']) } },
    base: { group: 'leven', sends: true, name: ['Verdedig dit', 'Defend this'], set: { health: num(10, 1, 999, ['Levens', 'Health']), look: choice({ cake: ['Taart', 'Cake'], castle: ['Kasteel', 'Castle'] }, ['Uiterlijk', 'Look']) } },
    racer: { group: 'leven', name: ['Andere auto', 'Other car'], set: { route, speed: num(8, 1, 14, ['Snelheid', 'Speed']), color: colour('#2e86de') } },
    spikes: { group: 'leven', name: ['Stekels', 'Spikes'], ins: power, set: {} },

    // ---------- game ----------
    start: { group: 'spel', name: ['Start', 'Start'], set: { angle: num(0, 0, 359, ['Kijkrichting', 'Direction']) } },
    finish: { group: 'spel', sends: true, name: ['Finish', 'Finish'], ins: { open: ['Open', 'Open'] }, set: { laps: num(1, 1, 50, ['Rondes (auto)', 'Laps (car)']), place: num(1, 1, 9, ['Gewonnen tot en met plek (auto)', 'Won up to place (car)']) } },
    check: { group: 'spel', sends: true, name: ['Controlepunt', 'Checkpoint'], set: {} },
    coin: { group: 'spel', sends: true, name: ['Munt', 'Coin'], set: { worth: num(1, 1, 999, ['Waarde', 'Worth']) } },
    heart: { group: 'spel', sends: true, name: ['Extra leven', 'Extra life'], set: {} },
    light: { group: 'spel', name: ['Lamp', 'Lamp'], ins: power, set: {} },
    show: { group: 'spel', hidden: true, name: ['Laat tekst zien', 'Show text'], ins: power, set: { text: words(), seconds: num(3, 0.5, 30, ['Seconden', 'Seconds']) } },
    sound: { group: 'spel', hidden: true, name: ['Geluid', 'Sound'], ins: power, set: { tune: choice({ ping: ['Ping', 'Ping'], good: ['Goed', 'Good'], bad: ['Fout', 'Bad'], boom: ['Knal', 'Bang'] }, ['Welk', 'Which']) } },
    pay: { group: 'spel', hidden: true, name: ['Geef munten', 'Give coins'], ins: power, set: { many: num(10, -9999, 9999, ['Hoeveel', 'How many']) } },
    win: { group: 'spel', hidden: true, name: ['Gewonnen', 'Won'], ins: power, set: {} },
    lose: { group: 'spel', hidden: true, name: ['Verloren', 'Lost'], ins: power, set: {} },
  };

  // The settings of the whole game
  const GAME = {
    name: words(['Naam', 'Name']),
    maker: words(['Maker', 'Maker']),
    goal: words(['Wat je moet doen', 'What you have to do']),
    control: choice({ jump: ['Lopen en springen, van opzij', 'Walk and jump, from the side'], walk: ['Vrij lopen, van boven', 'Walk around, from above'], step: ['Stap voor stap, van boven', 'Step by step, from above'], car: ['Autorijden, van boven', 'Drive a car, from above'], mouse: ['Aanwijzen en bouwen', 'Point and build'] }, ['Besturing', 'Controls']),
    camera: choice({ follow: ['Loopt mee', 'Follows you'], whole: ['Alles in beeld', 'Everything in view'] }, ['Camera', 'Camera']),
    sky: choice({ day: ['Dag', 'Day'], night: ['Nacht', 'Night'], cave: ['Grot', 'Cave'], grass: ['Gras', 'Grass'], floor: ['Tegels', 'Tiles'], kitchen: ['Keuken', 'Kitchen'] }, ['Achtergrond', 'Background']),
    gravity: num(1, 0.1, 3, ['Zwaartekracht', 'Gravity']),
    dark: num(0, 0, 20, ['Hoe ver je ziet in het donker (0 = licht)', 'How far you see in the dark (0 = light)']),
    lives: num(3, 0, 99, ['Levens (0 = oneindig)', 'Lives (0 = endless)']),
    money: num(0, 0, 9999, ['Munten aan het begin', 'Coins at the start']),
    w: num(30, 5, 300, ['Breedte', 'Width']),
    h: num(15, 5, 100, ['Hoogte', 'Height']),
  };
  const MAX = { blocks: 3000, wires: 1000, text: 160, cells: 20000 };

  // ---------- making sure a game is safe and complete: a file can come from anybody ----------
  function cleanValue({ kind, standard, min, max, options }, value) {
    if (kind === 'number') return typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : standard;
    if (kind === 'choice') return typeof value === 'string' && Object.hasOwn(options, value) ? value : standard;
    if (kind === 'colour') return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : standard;
    const line = (one) => (typeof one === 'string' ? one.replace(/\p{Cc}/gu, ' ').slice(0, MAX.text) : '');
    return Array.isArray(value) ? [line(value[0]), line(value[1])] : line(value); // one language, or [Dutch, English]
  }
  const whole = (value, min, max) => (Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : min);

  function clean(input) {
    if (!input || typeof input !== 'object') throw new Error('no game');
    const game = Object.fromEntries(Object.entries(GAME).map(([key, setting]) => [key, cleanValue(setting, input[key])]));
    game.w = Math.round(game.w);
    game.h = Math.min(Math.round(game.h), Math.floor(MAX.cells / game.w));
    game.lives = Math.round(game.lives);
    game.blocks = [];
    const ids = new Map();
    for (const one of (Array.isArray(input.blocks) ? input.blocks : []).slice(0, MAX.blocks)) {
      const kind = one && typeof one.type === 'string' && Object.hasOwn(BLOCKS, one.type) ? BLOCKS[one.type] : null;
      if (!kind || !Number.isInteger(one.id) || ids.has(one.id)) continue; // made by a newer site: the rest still works
      const x = whole(one.x, 0, game.w - 1);
      const y = whole(one.y, 0, game.h - 1);
      const block = { id: one.id, type: one.type, x, y, w: whole(one.w ?? 1, 1, game.w - x), h: whole(one.h ?? 1, 1, game.h - y) };
      for (const [key, setting] of Object.entries(kind.set)) block[key] = cleanValue(setting, one[key]);
      ids.set(one.id, kind);
      game.blocks.push(block);
    }
    game.wires = (Array.isArray(input.wires) ? input.wires : []).slice(0, MAX.wires)
      .filter((wire) => Array.isArray(wire) && ids.get(wire[0])?.sends && typeof wire[2] === 'string' && Object.hasOwn(ids.get(wire[1])?.ins || {}, wire[2]))
      .map(([from, to, input_]) => [from, to, input_]);
    return game;
  }

  return { BLOCKS, GROUPS, GAME, MAX, clean };
})();
