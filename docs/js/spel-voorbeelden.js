// Seven example games, each of another kind, all made with the same blocks (spel-blokken.js). They are the test of the blocks:
// what cannot be made with them, needs a new block.
//
// Here they are written down in short. Voorbeelden.list has them as real games, and spel.html can save them as .mggame.
window.Voorbeelden = (() => {
  // A small helper to write a game down: add() puts a block in the world and gives its number, wire() connects two of them
  function make(settings, fill) {
    const game = { ...settings, blocks: [], wires: [] };
    let last = 0;
    const add = (type, x, y, more = {}) => {
      last += 1;
      game.blocks.push({ id: last, type, x, y, ...more });
      return last;
    };
    const wire = (from, to, input = 'aan') => game.wires.push([from, to, input]);
    // A drawing of letters. Cells next to each other with the same letter become one block
    const map = (rows, legend, left = 0, top = 0) => rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x += 1) {
        const [type, more] = legend[row[x]] || [];
        if (!type) continue;
        let w = 1;
        if (['wall', 'lava', 'water', 'ice', 'road', 'mud'].includes(type)) while (row[x + w] === row[x]) w += 1;
        add(type, x + left, y + top, { ...more, ...(w > 1 ? { w } : {}) });
        x += w - 1;
      }
    });
    fill({ add, wire, map });
    return Blokken.clean(game);
  }

  // ---------- 1. a platformer ----------
  const soup = () => make({
    name: ['Spring Niet in de Soep', 'Do Not Jump in the Soup'], maker: 'Mielesgames', control: 'jump', camera: 'follow', sky: 'kitchen', lives: 5, w: 104, h: 14,
    goal: ['Loop naar rechts tot aan de vlag. De soep is heet.', 'Go right until the flag. The soup is hot.'],
  }, ({ add, wire }) => {
    const floor = (x, y, w, h, more) => add('wall', x, y, { w, h, look: 'wood', color: '#a8703c', ...more });
    const soupPool = (x, w) => add('lava', x, 13, { w, color: '#e2711d' });
    const coins = (x, y, many) => { for (let i = 0; i < many; i += 1) add('coin', x + i, y); };
    // Walking and jumping
    add('start', 2, 11);
    floor(0, 12, 14, 2);
    add('sign', 4, 10, { w: 2, text: ['Spring met spatie. Kort drukken is een klein sprongetje.', 'Jump with space. A short press is a small jump.'] });
    floor(8, 9, 3, 1);
    coins(8, 8, 3);
    soupPool(14, 4);
    coins(15, 9, 2);
    floor(18, 12, 12, 2);
    floor(21, 9, 3, 1);
    coins(21, 8, 3);
    add('enemy', 26, 11, { act: 'walk', speed: 2, reward: 2, color: '#d64550' });
    add('sign', 19, 10, { w: 1, text: ['Spring erop.', 'Jump on it.'] });
    // Up with the trampoline
    floor(30, 10, 3, 4);
    floor(33, 8, 3, 6);
    add('spring', 34, 7, { high: 6 });
    floor(37, 3, 7, 11);
    floor(36, 8, 1, 6);
    coins(39, 2, 4);
    floor(44, 12, 6, 2);
    add('check', 46, 10, { h: 2 });
    // Over the soup with lifts
    soupPool(50, 14);
    add('lift', 50, 11, { w: 3, dx: 5, dy: 0, seconds: 2.5 });
    coins(54, 8, 3);
    add('enemy', 57, 8, { act: 'fly', speed: 2.5, reward: 3, color: '#5b8c5a' });
    add('lift', 60, 11, { w: 3, dx: 0, dy: -4, seconds: 2.5 });
    floor(64, 8, 14, 6);
    add('check', 65, 6, { h: 2 });
    // A crate on a button keeps the door open
    add('sign', 66, 5, { w: 3, text: ['Een doos kan goed op een knop staan.', 'A box is good at standing on a button.'] });
    add('crate', 69, 7);
    const button = add('button', 72, 7, { mode: 'hold' });
    const door = add('door', 75, 5, { h: 3 });
    floor(75, 0, 1, 5);
    wire(button, door, 'open');
    // Dive for the key
    floor(78, 13, 10, 1);
    floor(78, 8, 2, 5);
    add('water', 80, 9, { w: 6, h: 4 });
    add('key', 83, 12);
    floor(86, 8, 18, 6);
    add('enemy', 90, 7, { act: 'chase', speed: 2.5, reward: 3, color: '#d64550' });
    add('belt', 92, 8, { w: 3, speed: -3 });
    add('lock', 96, 6, { h: 2 });
    floor(96, 0, 1, 6);
    coins(97, 7, 3);
    add('finish', 101, 6, { h: 2 });
  });

  // ---------- 2. a maze ----------
  const dark = () => make({
    name: ['Wie Doet Het Licht Aan?', 'Who Turns On the Light?'], maker: 'Mielesgames', control: 'walk', camera: 'follow', sky: 'cave', dark: 4, lives: 3, w: 29, h: 19,
    goal: ['Zoek de sleutel en de uitgang. Ergens zit een lichtknop.', 'Find the key and the exit. There is a light switch somewhere.'],
  }, ({ add, wire, map }) => {
    map([
      '#############################',
      '#S....#.......#..o..#...o..k#',
      '#.###.#.#####.#.###.#.#######',
      '#.#.....#o....#.#.#...#.....#',
      '#.#.#####.###.#.#.###.#.###.#',
      '#.#.#...#.......#...#.#.#..o#',
      '#.#.#.#.#######.###.#.#.#.###',
      '#...#.#...o...#...#...#.#...#',
      '#####.###.###.###.#####.###.#',
      '#...#.......#...#.....#...#.#',
      '#.#.#######.###.#.###.###.#.#',
      '#.#.........#.....#...#...#.#',
      '#.#######.###.#.#######.###.#',
      '#.#.......#...#.............#',
      '#.#.#####.#.###.#####.#####.#',
      '#...#..o#.#.....#..o#.....#.#',
      '#.###.#.#.#######.#.#####.#.#',
      '#.....#...........#.......#.#',
      '#############################',
    ], { '#': ['wall', { look: 'brick', color: '#5a4b8a' }], S: ['start'], o: ['coin'], k: ['key'] });
    add('lock', 27, 16);
    add('finish', 27, 17);
    // The switch is far away, at the bottom. It turns on the light, and says so
    const button = add('button', 7, 15, { mode: 'switch', text: ['LICHT', 'LIGHT'] });
    wire(button, add('light', 8, 18));
    wire(button, add('show', 9, 18, { text: ['Aha. Zo zag het er dus uit.', 'Aha. So that is what it looked like.'] }));
    add('portal', 1, 9, { pair: 1 });
    add('portal', 25, 5, { pair: 1 });
    add('enemy', 13, 7, { act: 'chase', speed: 3, color: '#c0392b' });
    add('enemy', 19, 15, { act: 'chase', speed: 3, color: '#c0392b' });
    add('enemy', 27, 9, { act: 'walk', speed: 3, color: '#2e86de' });
  });

  // ---------- 3. a race ----------
  const race = () => make({
    name: ['Drie Rondjes Haast', 'Three Laps of Hurry'], maker: 'Mielesgames', control: 'car', camera: 'follow', sky: 'grass', lives: 0, w: 42, h: 28,
    goal: ['Rijd drie rondes en word eerste. Op het gras ga je langzaam.', 'Drive three laps and finish first. The grass is slow.'],
  }, ({ add }) => {
    const points = [[22, 24], [36, 24], [36, 15], [26, 15], [26, 4], [4, 4], [4, 13], [16, 13], [16, 18], [4, 18], [4, 24]];
    add('mud', 0, 0, { w: 42, h: 28 });
    points.forEach(([x, y], i) => { // the road: four wide, from point to point
      const [toX, toY] = points[(i + 1) % points.length];
      const left = Math.max(1, Math.min(x, toX) - 2);
      const top = Math.max(1, Math.min(y, toY) - 2);
      add('road', left, top, { w: Math.min(41, Math.max(x, toX) + 2) - left, h: Math.min(27, Math.max(y, toY) + 2) - top });
      add('path', x, y, { route: 1, order: i + 1 });
    });
    for (const [x, y, w, h] of [[0, 0, 42, 1], [0, 27, 42, 1], [0, 1, 1, 26], [41, 1, 1, 26]]) add('wall', x, y, { w, h, look: 'hedge', color: '#2f6b35' });
    for (const [x, y] of [[30, 19], [31, 8], [21, 9], [34, 5], [10, 8], [21, 19]]) add('wall', x, y, { w: 2, h: 2, look: 'hedge', color: '#2f6b35' });
    add('check', 34, 18, { w: 4, h: 1 });
    add('check', 20, 2, { w: 1, h: 4 });
    add('check', 9, 11, { w: 1, h: 4 });
    add('finish', 16, 22, { h: 4, laps: 3, place: 1 });
    add('wind', 27, 22, { w: 3, h: 4, dx: 45, dy: 0 });
    add('start', 11, 25);
    add('racer', 14, 23, { speed: 8.4, color: '#2e86de' });
    add('racer', 14, 25, { speed: 8, color: '#e67e22' });
    add('racer', 11, 23, { speed: 7.4, color: '#8e44ad' });
  });

  // ---------- 4. a puzzle ----------
  const boxes = () => make({
    name: ['Dozen Zonder Doel', 'Boxes Without a Purpose'], maker: 'Mielesgames', control: 'step', camera: 'whole', sky: 'floor', lives: 0, w: 25, h: 9,
    goal: ['Zet op elke knop een doos, dan gaat de deur open. Z is een stap terug.', 'Put a box on every button, then the door opens. Z takes a step back.'],
  }, ({ add, wire, map }) => {
    map([
      '#########################',
      '#.......#.......#.......#',
      '#.......#..#....#..##...#',
      '#...#...#.$.....#.......#',
      '#S.$....|..#.$..|..$#$..F',
      '#...#...#.......#.......#',
      '#.......#...#...#..$....#',
      '#.......#.......#.......#',
      '#########################',
    ], { '#': ['wall', { look: 'brick', color: '#4d6fa8' }], S: ['start'], $: ['crate'] });
    // A room: all its buttons together open its door
    const room = (door, buttons) => {
      const all = add('and', door[0], 0);
      for (const [x, y] of buttons) wire(add('button', x, y, { mode: 'hold' }), all);
      wire(all, add('door', ...door), 'open');
    };
    room([8, 4], [[5, 2]]);
    room([16, 4], [[12, 2], [10, 6]]);
    room([24, 4], [[22, 2], [18, 5], [21, 6]]);
    add('finish', 24, 4);
  });

  // ---------- 5. tower defence ----------
  const cake = () => make({
    name: ['Blijf Van Mijn Taart Af', 'Hands Off My Cake'], maker: 'Mielesgames', control: 'mouse', camera: 'whole', sky: 'grass', lives: 0, money: 60, w: 22, h: 13,
    goal: ['Bouw torens op de tegels. Laat niemand bij de taart.', 'Build towers on the tiles. Let nobody reach the cake.'],
  }, ({ add, wire }) => {
    const points = [[0, 2], [5, 2], [5, 9], [10, 9], [10, 3], [15, 3], [15, 10], [20, 10]];
    points.forEach(([x, y], i) => {
      add('path', x, y, { route: 1, order: i + 1 });
      const [toX, toY] = points[i + 1] || [x, y];
      add('road', Math.min(x, toX), Math.min(y, toY), { w: Math.abs(toX - x) + 1, h: Math.abs(toY - y) + 1, color: '#c9a86a' });
    });
    for (const [x, y] of [[3, 4], [7, 4], [3, 7], [7, 7], [8, 7], [12, 5], [8, 5], [12, 8], [13, 5], [17, 8], [13, 8], [17, 5]]) add('spot', x, y, { cost: 20 });
    add('base', 20, 9, { w: 2, h: 2, health: 10 });
    add('start', 19, 12);
    // The button starts the first wave. When a wave has come out, the next one waits for a while
    const waves = [
      { count: 6, every: 1.1, speed: 1.6, health: 3, reward: 5, color: '#8e44ad' },
      { count: 10, every: 0.8, speed: 1.8, health: 4, reward: 4, color: '#8e44ad' },
      { count: 12, every: 0.5, speed: 2.6, health: 3, reward: 4, color: '#e67e22' },
      { count: 8, every: 1.4, speed: 1.3, health: 16, reward: 8, color: '#2c3e50' },
      { count: 20, every: 0.55, speed: 2, health: 11, reward: 4, color: '#c0392b' },
    ];
    const go = add('button', 0, 11, { w: 4, h: 2, mode: 'once', color: '#27ae60', text: ['BEGIN', 'START'] });
    add('note', 5, 11, { w: 3, text: [
      'De vijanden lopen over het pad naar je taart. Elke vijand die er komt, neemt een hap.\n\nKlik op een tegel met een + om een toren te bouwen. Dat kost munten. Voor elke vijand die weg is, krijg je er munten bij.\n\nKlik op een toren die er al staat om hem beter te maken. Klaar? Druk op BEGIN.',
      'The enemies walk along the path to your cake. Every one that gets there takes a bite.\n\nClick a tile with a + to build a tower. That costs coins. You get coins for every enemy that is gone.\n\nClick a tower that is there already to make it better. Ready? Press START.',
    ], label: ['UITLEG', 'HELP'] });
    let before = go;
    waves.forEach((wave, i) => {
      const text = add('show', i * 2, 0, { text: [`Golf ${i + 1} van ${waves.length}`, `Wave ${i + 1} of ${waves.length}`], seconds: 2.5 });
      const maker = add('spawner', 0, 2, { act: 'path', route: 1, ...wave });
      if (i) {
        const timer = add('timer', i * 2 + 1, 0, { seconds: 9 });
        wire(before, timer, 'start');
        before = timer;
      }
      wire(before, maker, 'start');
      wire(before, text);
      before = maker;
    });
    // Won: the last wave has come out, and nobody is left
    const all = add('and', 20, 0);
    wire(before, all);
    wire(add('empty', 19, 0), all);
    wire(all, add('win', 21, 0));
  });

  // ---------- 6. pulling and letting go ----------
  const wreck = () => make({
    name: ['Kopstoot op Afstand', 'Long-Distance Headbutt'], maker: 'Mielesgames', control: 'aim', camera: 'whole', sky: 'night', lives: 0, w: 34, h: 17,
    goal: ['Trek je eigen hoofd naar achteren en laat los. Alle vijanden moeten weg.', 'Pull your own head back and let go. All the enemies have to go.'],
  }, ({ add, wire }) => {
    const WOOD = { look: 'wood', color: '#c98a4b' };
    const GLASS = { look: 'glass', color: '#6fc3e8', strength: 6, weight: 0.8 };
    const STONE = { look: 'stone', color: '#8d8799', strength: 24, weight: 2.5 };
    const bad = (x, y, more) => add('enemy', x, y, { act: 'still', color: '#d64550', ...more });
    add('wall', 0, 15, { w: 34, h: 2, look: 'grass', color: '#5b4636' });
    add('start', 1, 14);
    const head = add('ball', 6, 11, { look: 'head', tries: 5, power: 32, weight: 4 });
    // A glass house
    for (const x of [14, 17]) add('loose', x, 12, { h: 3, ...GLASS });
    add('loose', 14, 11, { w: 4, ...WOOD });
    bad(15, 14);
    bad(16, 10);
    // A tower of two floors, with something in it that does not like to be hit
    for (const x of [21, 24]) add('loose', x, 12, { h: 3, ...WOOD });
    add('loose', 21, 11, { w: 4, ...STONE });
    add('loose', 22, 14, { ...WOOD, color: '#e2711d', strength: 5, boom: 3 });
    for (const x of [21, 24]) add('loose', x, 9, { h: 2, ...WOOD });
    add('loose', 21, 8, { w: 4, ...WOOD });
    bad(23, 10);
    add('loose', 22, 7, { w: 2, shape: 'ramp', ...WOOD });
    // Behind a wall, on a hill
    add('wall', 28, 13, { w: 6, h: 2, look: 'grass', color: '#5b4636' });
    add('loose', 28, 11, { h: 2, ...STONE });
    bad(31, 12, { health: 2 });
    add('loose', 30, 6, { w: 3, h: 1, ...STONE, hang: true });
    wire(add('empty', 28, 1), add('win', 31, 1));
    wire(head, add('lose', 31, 3));
  });

  // ---------- 7. an adventure with a story and fights ----------
  const sock = () => make({
    name: ['De Zaak van de Zoekgeraakte Sok', 'The Case of the Missing Sock'], maker: 'Mielesgames', control: 'walk', camera: 'follow', sky: 'grass', lives: 3, grow: true, w: 50, h: 15,
    goal: ['Zoek je sok. Loop naar iemand toe om te vechten, en druk op het goede moment.', 'Find your sock. Walk into somebody to fight, and press at the right moment.'],
  }, ({ add, wire }) => {
    const HEDGE = { look: 'hedge', color: '#2f6b35' };
    const STONE = { look: 'brick', color: '#5b6a8f' };
    const says = (who, nl, en) => ({ does: 'say', who, text: [nl, en] });
    const film = (x, y, steps, more = {}) => add('film', x, y, { steps, ...more });
    for (const [x, y, w, h] of [[0, 0, 50, 1], [0, 14, 50, 1], [0, 1, 1, 13], [49, 1, 1, 13]]) add('wall', x, y, { w, h, ...HEDGE });
    add('road', 1, 6, { w: 48, h: 3, color: '#c9a86a' });
    // At home
    add('decor', 2, 1, { w: 4, h: 4, icon: 'd9' });
    add('decor', 9, 2, { w: 2, h: 3, icon: 'd1' });
    add('decor', 3, 10, { w: 2, h: 2, icon: 'd6', moves: 'sway' });
    add('start', 3, 7);
    const kip = add('buddy', 9, 7, { look: 'Kip', called: ['Kip', 'Chicken'] });
    film(1, 1, [
      { does: 'fade', to: 'black', seconds: 0.1 }, { does: 'look', x: 6, y: 6, zoom: 1.4, seconds: 0.1 }, { does: 'fade', to: 'clear', seconds: 1 },
      says(-1, 'Goedemorgen! Wat een mooie dag. Ik voel het in mijn...', 'Good morning! What a lovely day. I can feel it in my...'),
      { does: 'emote', who: -1, icon: 'e2', seconds: 1 },
      says(-1, '...in één sok.', '...in one sock.'),
      { does: 'shake', seconds: 0.5 }, { does: 'hop', who: -1, many: 2 },
      says(-1, 'MIJN ANDERE SOK IS WEG!', 'MY OTHER SOCK IS GONE!'),
      { does: 'look', x: 9, y: 8, zoom: 1.6, seconds: 0.8 }, { does: 'turn', who: kip, side: 'left' }, { does: 'emote', who: kip, icon: 'e1', seconds: 0.8 },
      says(kip, 'Tok.', 'Bawk.'),
      says(0, '(De kip heeft iets gezien.)', '(The chicken saw something.)'),
      { does: 'back', seconds: 0.8 },
    ]);
    // The chicken comes along, and the gate opens
    for (const y of [1, 9]) add('wall', 13, y, { h: 5, ...HEDGE });
    wire(kip, add('door', 13, 6, { h: 3, touch: false, look: 'bars', color: '#8d7bc0' }), 'open');
    wire(kip, film(2, 1, [says(kip, 'Tok tok. Tok TOK tok.', 'Bawk bawk. Bawk BAWK bawk.'), says(-1, 'Een spoor van natte voetstappen? Naar het oosten?', 'A trail of wet footprints? To the east?'), says(kip, 'Tok.', 'Bawk.'), says(-1, 'Jij zegt met weinig woorden heel veel.', 'You say a lot with very few words.')]));
    // The field
    add('check', 15, 6, { h: 3 });
    for (const [x, y, icon] of [[16, 1, 'd1'], [21, 2, 'd5'], [26, 1, 'd1'], [17, 11, 'd6'], [23, 11, 'd1'], [28, 11, 'd7']]) add('decor', x, y, { w: 2, h: 2, icon });
    add('snack', 18, 3);
    add('snack', 24, 12, { what: 'limonade' });
    for (const x of [19, 20, 21, 22]) add('coin', x, 12);
    const wet = add('enemy', 20, 7, { hits: 'fight', act: 'still', health: 2, xp: 5, color: '#3f9fd8', called: ['Blubber', 'Blob'], hello: ['Ik ben niet nat. Jij bent droog.', 'I am not wet. You are dry.'], bye: ['Splets. Die sok ging naar het oosten!', 'Splat. That sock went east!'], trick: 'ren' });
    const twins = add('enemy', 27, 7, { hits: 'fight', act: 'still', health: 2, xp: 5, group: 2, color: '#d64550', called: ['Tweeling', 'Twin'], hello: ['Wij doen alles samen.', 'We do everything together.'], bye: ['Dat was zijn idee!', 'That was his idea!'], trick: 'gooi' });
    // Both beaten: on to the laundry
    for (const y of [1, 9]) add('wall', 31, y, { h: 5, ...STONE });
    const both = add('and', 30, 1);
    wire(wet, both);
    wire(twins, both);
    wire(both, add('door', 31, 6, { h: 3, touch: false, color: '#5b6a8f' }), 'open');
    // The laundry
    add('road', 32, 1, { w: 17, h: 13, color: '#9aa7c7' });
    add('road', 32, 6, { w: 17, h: 3, color: '#7f8db3' });
    add('check', 33, 6, { h: 3 });
    add('decor', 34, 3, { w: 2, h: 2, icon: 'd16' });
    add('hero', 34, 3, { w: 2, h: 2, does: 'rest', touch: true });
    add('sign', 36, 4, { text: ['Een bed! Even liggen, en je bent weer helemaal beter.', 'A bed! Lie down for a moment, and you are all better.'] });
    add('snack', 36, 11, { many: 2 });
    for (const [x, y] of [[40, 2], [45, 2], [40, 11], [45, 11]]) add('wall', x, y, { w: 2, h: 2, ...STONE });
    const robot = add('enemy', 45, 7, { look: 'robot', act: 'still', hits: 'push', health: 7, xp: 20, size: 1.8, color: '#e8e4f0', called: ['Wasrobot 3000', 'Washbot 3000'], hello: ['DRAAIEN. SPOELEN. VECHTEN.', 'SPIN. RINSE. FIGHT.'], bye: ['PROGRAMMA... KLAAR. *piep*', 'PROGRAMME... DONE. *beep*'], trick: 'golf', trick2: 'boemerang', flee: 'no' });
    const meet = film(38, 1, [
      { does: 'walk', who: -1, x: 41, y: 7, pace: 4 }, { does: 'look', x: 44, y: 8, zoom: 1.5, seconds: 0.8 },
      says(-1, 'Jij daar! Geef mijn sok terug!', 'You there! Give back my sock!'),
      says(robot, 'NEGATIEF. EEN SOK MOET 40 GRADEN.', 'NEGATIVE. A SOCK NEEDS 40 DEGREES.'),
      says(kip, 'TOK!', 'BAWK!'),
      says(robot, 'DE KIP OOK.', 'SO DOES THE CHICKEN.'),
      { does: 'emote', who: kip, icon: 'e8', seconds: 0.9 }, { does: 'shake', seconds: 0.5 },
    ], { h: 13, touch: true });
    wire(meet, robot, 'vecht');
    // He was only doing the laundry
    const calm = add('decor', 45, 6, { w: 2, h: 2, icon: 'd40' });
    wire(robot, calm, 'komt');
    const end = film(48, 1, [
      { does: 'wait', seconds: 0.5 }, { does: 'look', x: 44, y: 8, zoom: 1.7, seconds: 0.8 },
      says(calm, 'Sorry. Ik wilde alleen de was doen.', 'Sorry. I only wanted to do the laundry.'),
      says(-1, 'Dus... mijn sok is schoon?', 'So... my sock is clean?'),
      says(calm, 'Schoon, droog en gestreken.', 'Clean, dry and ironed.'),
      { does: 'emote', who: -1, icon: 'e3', seconds: 1 },
      says(-1, 'Wie strijkt er nou een sok?', 'Who irons a sock?'),
      says(calm, 'Iemand die van zijn werk houdt.', 'Somebody who loves the job.'),
      { does: 'hop', who: kip, many: 3 }, says(kip, 'Tok.', 'Bawk.'), { does: 'fade', to: 'black', seconds: 1 },
    ]);
    wire(robot, end);
    wire(end, add('win', 48, 2));
  });

  const list = [
    { id: 'soep', make: soup, kind: ['Platformer', 'Platformer'] },
    { id: 'licht', make: dark, kind: ['Doolhof', 'Maze'] },
    { id: 'haast', make: race, kind: ['Race', 'Race'] },
    { id: 'dozen', make: boxes, kind: ['Puzzel', 'Puzzle'] },
    { id: 'taart', make: cake, kind: ['Toren verdedigen', 'Tower defence'] },
    { id: 'kopstoot', make: wreck, kind: ['Slepen en slopen', 'Drag and wreck'] },
    { id: 'sok', make: sock, kind: ['Avontuur', 'Adventure'] },
  ];
  return { list, make }; // make is for spel-lessen.js
})();
