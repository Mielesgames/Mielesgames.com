// What you learn the editor of /spel with (spel-maker.js):
//
//   Lessen.fresh     the small start of a new game, one for every kind of controls
//   Lessen.lessons   tiny games about one idea each. You play them, and then look at how they are made
//   Lessen.kits      a few blocks with their wires, ready to put in a game
//
// A new one is written down like the examples in spel-voorbeelden.js.
window.Lessen = (() => {
  const { make } = Voorbeelden;
  const BRICK = { look: 'brick', color: '#4d6fa8' };
  const HEDGE = { look: 'hedge', color: '#2f6b35' };
  const border = (add, w, h, more) => { for (const [x, y, wide, high] of [[0, 0, w, 1], [0, h - 1, w, 1], [0, 1, 1, h - 2], [w - 1, 1, 1, h - 2]]) add('wall', x, y, { w: wide, h: high, ...more }); };

  // ---------- new games ----------
  const jump = () => make({ control: 'jump', camera: 'follow', sky: 'day', w: 40, h: 14 }, ({ add }) => {
    add('wall', 0, 12, { w: 16, h: 2, look: 'grass', color: '#8a5a3b' });
    add('wall', 19, 12, { w: 21, h: 2, look: 'grass', color: '#8a5a3b' });
    add('wall', 23, 9, { w: 4, look: 'grass', color: '#8a5a3b' });
    for (let x = 23; x < 27; x += 1) add('coin', x, 8);
    add('start', 2, 11);
    add('enemy', 31, 11);
    add('finish', 37, 10, { h: 2 });
  });
  const walk = () => make({ control: 'walk', camera: 'follow', sky: 'grass', w: 26, h: 16 }, ({ add }) => {
    border(add, 26, 16, HEDGE);
    add('wall', 12, 1, { h: 10, ...HEDGE });
    add('start', 3, 3);
    add('key', 6, 12);
    add('wall', 20, 1, { h: 4, ...HEDGE });
    add('wall', 21, 4, HEDGE);
    add('wall', 23, 4, { w: 2, ...HEDGE });
    add('lock', 22, 4);
    add('enemy', 17, 9, { act: 'chase', color: '#c0392b' });
    add('finish', 23, 2);
  });
  const step = () => make({ control: 'step', camera: 'whole', sky: 'floor', lives: 0, w: 13, h: 8 }, ({ add, wire }) => {
    border(add, 13, 8, BRICK);
    add('wall', 9, 1, { h: 2, ...BRICK });
    add('wall', 9, 4, { h: 3, ...BRICK });
    add('start', 2, 3);
    add('crate', 4, 3);
    wire(add('button', 6, 5), add('door', 9, 3), 'open');
    add('finish', 11, 3);
  });
  const car = () => make({ control: 'car', camera: 'follow', sky: 'grass', lives: 0, w: 32, h: 20 }, ({ add }) => {
    const points = [[17, 15], [26, 15], [26, 5], [5, 5], [5, 15]];
    add('mud', 0, 0, { w: 32, h: 20 });
    for (const [x, y, w, h] of [[3, 3, 26, 4], [3, 13, 26, 4], [3, 3, 4, 14], [25, 3, 4, 14]]) add('road', x, y, { w, h });
    points.forEach(([x, y], i) => add('path', x, y, { order: i + 1 }));
    border(add, 32, 20, HEDGE);
    add('check', 25, 9, { w: 4 });
    add('check', 3, 9, { w: 4 });
    add('finish', 14, 13, { h: 4, laps: 2 });
    add('start', 10, 15);
    add('racer', 12, 14, { speed: 7 });
  });
  const mouse = (more = {}, note = null) => make({ control: 'mouse', camera: 'whole', sky: 'grass', lives: 0, money: 50, w: 18, h: 11, ...more }, ({ add, wire }) => {
    const points = [[0, 3], [8, 3], [8, 7], [15, 7]];
    points.forEach(([x, y], i) => {
      add('path', x, y, { order: i + 1 });
      const [toX, toY] = points[i + 1] || [x, y];
      add('road', Math.min(x, toX), Math.min(y, toY), { w: Math.abs(toX - x) + 1, h: Math.abs(toY - y) + 1, color: '#c9a86a' });
    });
    for (const [x, y] of [[4, 5], [6, 5], [10, 5], [12, 5]]) add('spot', x, y);
    add('base', 15, 6, { w: 2, h: 2, health: 5 });
    add('start', 16, 10);
    if (note) add('note', 5, 9, { w: 3, h: 2, text: note, label: ['LEES MIJ', 'READ ME'] });
    const wave = add('spawner', 0, 3, { act: 'path', count: 8, health: 3, reward: 5 });
    wire(add('button', 1, 9, { w: 3, h: 2, mode: 'once', color: '#27ae60', text: ['BEGIN', 'START'] }), wave, 'start');
    const all = add('and', 12, 1);
    wire(wave, all);
    wire(add('empty', 10, 1), all);
    wire(all, add('win', 14, 1));
  });
  // Two posts with a roof, and somebody in it
  const hut = (add, x, floor, more = {}) => {
    for (const at of [x, x + 2]) add('loose', at, floor - 2, { h: 2, ...more });
    add('loose', x, floor - 3, { w: 3, ...more });
  };
  const aim = () => make({ control: 'aim', camera: 'whole', sky: 'day', lives: 0, w: 26, h: 13 }, ({ add, wire }) => {
    add('wall', 0, 11, { w: 26, h: 2, look: 'grass', color: '#8a5a3b' });
    add('start', 1, 10);
    const ball = add('ball', 5, 8, { tries: 4 });
    hut(add, 16, 11);
    add('enemy', 17, 10, { act: 'still' });
    add('enemy', 17, 7, { act: 'still' });
    wire(add('empty', 22, 1), add('win', 24, 1));
    wire(ball, add('lose', 24, 3));
  });
  // An adventure: a short film, a buddy, a fight in turns, and a boss at the end
  const story = () => make({ control: 'walk', camera: 'follow', sky: 'grass', lives: 3, grow: true, w: 30, h: 13 }, ({ add, wire }) => {
    border(add, 30, 13, HEDGE);
    add('road', 1, 5, { w: 28, h: 3, color: '#c9a86a' });
    add('start', 3, 6);
    const pal = add('buddy', 7, 6);
    add('film', 1, 1, { steps: [
      { does: 'emote', who: -1, icon: 'e13', seconds: 1 },
      { does: 'say', who: -1, text: ['Vandaag begint mijn avontuur!', 'My adventure begins today!'] },
      { does: 'hop', who: pal, many: 2 },
      { does: 'say', who: pal, text: ['Mag ik mee?', 'Can I come along?'] },
    ] });
    for (const x of [11, 21]) for (const y of [1, 8]) add('wall', x, y, { h: 4, ...HEDGE });
    add('snack', 13, 3);
    const first = add('enemy', 16, 6, { hits: 'fight', act: 'still', health: 2 });
    wire(first, add('door', 21, 5, { h: 3, touch: false }), 'open');
    add('check', 22, 5, { h: 3 });
    const boss = add('enemy', 26, 6, { hits: 'fight', act: 'still', look: 'robot', size: 1.6, health: 5, xp: 15, color: '#c0392b', hello: ['Ik ben de eindbaas!', 'I am the boss!'] });
    const end = add('film', 1, 11, { steps: [{ does: 'hop', who: -1, many: 3 }, { does: 'say', who: -1, text: ['Gelukt!', 'We did it!'] }] });
    wire(boss, end);
    wire(end, add('win', 3, 11));
  });
  const fresh = [
    { kind: ['Platformer', 'Platformer'], make: jump },
    { kind: ['Van boven', 'From above'], make: walk },
    { kind: ['Puzzel', 'Puzzle'], make: step },
    { kind: ['Race', 'Race'], make: car },
    { kind: ['Toren verdedigen', 'Tower defence'], make: () => mouse() },
    { kind: ['Slepen en slopen', 'Drag and wreck'], make: aim },
    { kind: ['Avontuur met gevechten', 'Adventure with fights'], make: story }, // the first six are in the order of the controls, see showMine in spel-maker.js
  ];

  // For the first lesson of spel-cursus.js: only the ground, and a gap for a door before the flag
  // w: narrower on a phone, so all of it fits
  const first = (w = 24) => make({ control: 'jump', camera: 'whole', sky: 'day', lives: 0, w, h: 11 }, ({ add }) => {
    add('wall', 0, 9, { w, h: 2, look: 'grass', color: '#8a5a3b' });
    add('wall', w - 4, 0, { h: 7, ...BRICK });
    add('start', 1, 8);
    add('finish', w - 2, 7, { h: 2 });
  });

  // ---------- lessons ----------
  // A hall from the side with a door in it, and the finish behind that. fill() gets the number of the door
  const hall = (name, goal, note, fill) => () => make({ name, goal, maker: 'Mielesgames', control: 'jump', camera: 'whole', sky: 'day', lives: 0, w: 24, h: 11 }, (tools) => {
    const { add } = tools;
    add('wall', 0, 9, { w: 24, h: 2, ...BRICK });
    for (const x of [0, 23]) add('wall', x, 0, { h: 9, ...BRICK });
    add('wall', 18, 0, { h: 6, ...BRICK });
    add('start', 2, 8);
    add('note', 4, 8, { text: note });
    const door = add('door', 18, 6, { h: 3 });
    add('finish', 21, 7, { h: 2 });
    fill({ ...tools, door });
  });
  const lessons = [
    { id: 'les-knop', kind: ['Truc 1: draadjes', 'Trick 1: wires'], make: hall(['Knop en Deur', 'Button and Door'], ['Druk op de knop.', 'Press the button.'], [
      'Van de knop gaat een draadje naar de deur. Staat de knop aan, dan gaat er stroom doorheen, en stroom maakt de deur open.\n\nMet de T-toets zie je de draadjes tijdens het spelen. Op een telefoon kan het in het pauzescherm.\n\nEn nu jij: open deze les in de editor, klik op de knop en zet hem op "Zolang er iets op staat". Er staat al een duwblok klaar.',
      'A wire goes from the button to the door. When the button is on, power goes through it, and power opens the door.\n\nWith the T key you see the wires while you play. On a phone that is in the pause screen.\n\nNow you: open this lesson in the editor, click the button and choose "While something is on it". There is a crate ready for it.',
    ], ({ add, wire, door }) => {
      add('crate', 8, 8);
      wire(add('button', 13, 8, { mode: 'once' }), door, 'open');
    }) },
    { id: 'les-samen', kind: ['Truc 2: alles tegelijk', 'Trick 2: all together'], make: hall(['Twee Is Meer', 'Two Is More'], ['Eén knop is niet genoeg.', 'One button is not enough.'], [
      'Twee knoppen gaan naar het blok EN. Dat staat pas aan als alles wat eraan vastzit aan is.\n\nZou je OF gebruiken, dan was één knop al genoeg.\n\nJe ziet EN niet tijdens het spelen, alleen in de editor of met de T-toets.',
      'Two buttons go to the block AND. It is only on when everything connected to it is on.\n\nWith OR, one button would be enough.\n\nYou do not see AND while you play, only in the editor or with the T key.',
    ], ({ add, wire, door }) => {
      add('wall', 10, 6, { w: 4, look: 'wood', color: '#a8703c' });
      const all = add('and', 15, 3);
      wire(add('button', 7, 8, { mode: 'once' }), all);
      wire(add('button', 12, 5, { mode: 'once' }), all);
      wire(all, door, 'open');
    }) },
    { id: 'les-tellen', kind: ['Truc 3: tellen', 'Trick 3: counting'], make: hall(['Drie Is Genoeg', 'Three Is Enough'], ['Pak drie munten. Het maakt niet uit welke.', 'Take three coins. It does not matter which.'], [
      'Elke munt geeft stroom als je hem pakt, en de teller houdt bij hoe vaak dat gebeurt. Bij drie gaat hij aan.\n\nEr liggen er vijf, dus je mag kiezen.\n\nTellen werkt met alles wat stroom kan geven: vijanden, sleutels, knoppen.',
      'Every coin gives power when you take it, and the counter keeps track of how often that happens. At three it turns on.\n\nThere are five, so you can choose.\n\nCounting works with everything that gives power: enemies, keys, buttons.',
    ], ({ add, wire, door }) => {
      const count = add('counter', 14, 2, { target: 3 });
      add('wall', 10, 6, { w: 3, look: 'wood', color: '#a8703c' });
      for (const [x, y] of [[7, 8], [9, 8], [10, 5], [12, 5], [15, 8]]) wire(add('coin', x, y), count, 'plus');
      wire(count, door, 'open');
    }) },
    { id: 'les-wachten', kind: ['Truc 4: wachten', 'Trick 4: waiting'], make: hall(['Even Geduld', 'One Moment Please'], ['De deur heeft er even geen zin in.', 'The door does not feel like it yet.'], [
      'De knop start een wekker van drie seconden. Als die afgaat, geeft hij maar een heel kort tikje stroom.\n\nDaar heeft een deur niet genoeg aan. Daarom zit er een geheugen tussen: dat gaat aan door één tikje, en blijft aan.\n\nDe knop zit ook vast aan "Laat tekst zien". Uit één blok kunnen zoveel draadjes komen als je wilt.',
      'The button starts a timer of three seconds. When it goes off, it only gives a very short bit of power.\n\nThat is not enough for a door. So there is a memory in between: it turns on from one short bit, and stays on.\n\nThe button is also connected to "Show text". As many wires as you like can come out of one block.',
    ], ({ add, wire, door }) => {
      const go = add('button', 9, 8, { mode: 'once' });
      const clock = add('timer', 11, 4, { seconds: 3 });
      const memory = add('memory', 14, 4);
      wire(go, clock, 'start');
      wire(go, add('show', 9, 3, { text: ['Ja ja, ik kom al.', 'Yes yes, I am coming.'], seconds: 2.5 }));
      wire(clock, memory);
      wire(memory, door, 'open');
    }) },
    { id: 'les-verrassing', kind: ['Truc 5: verrassingen', 'Trick 5: surprises'], make: hall(['Er Is Niks Aan de Hand', 'Nothing Is Going On'], ['Loop gerust door.', 'Just keep walking.'], [
      'Verderop staat een onzichtbaar vak: "Is er iemand?". Loop je erdoorheen, dan start het een vijandenmaker.\n\nSpring op de vijand. De deur gaat open als de vijandenmaker klaar is EN alle vijanden weg zijn.\n\nWaarom allebei? Aan het begin zijn er ook geen vijanden. Dan zou de deur meteen al open zijn.',
      'Further on there is an invisible area: "Is somebody there?". When you walk through it, it starts an enemy maker.\n\nJump on the enemy. The door opens when the enemy maker is done AND all enemies are gone.\n\nWhy both? At the beginning there are no enemies either. The door would be open right away.',
    ], ({ add, wire, door }) => {
      const zone = add('zone', 9, 5, { w: 2, h: 4 });
      const maker = add('spawner', 15, 8, { count: 1, act: 'chase', speed: 2, color: '#c0392b' });
      const all = add('and', 15, 4);
      wire(zone, maker, 'start');
      wire(zone, add('show', 9, 2, { text: ['Oké, er was wel iets.', 'Okay, there was something.'], seconds: 2.5 }));
      wire(maker, all);
      wire(add('empty', 13, 4), all);
      wire(all, door, 'open');
    }) },
    { id: 'les-route', kind: ['Truc 6: routes en golven', 'Trick 6: routes and waves'], make: () => mouse({ name: ['Achter Elkaar Aan', 'One After Another'], maker: 'Mielesgames', goal: ['Bouw torens en druk op BEGIN.', 'Build towers and press START.'] }, [
      'De witte rondjes met een nummer zijn de punten van een route. Vijanden lopen van 1 naar 2 naar 3. Je ziet ze in de editor, of met de T-toets.\n\nBEGIN start een vijandenmaker die op "Volgt een route" staat. Als die klaar is en alle vijanden weg zijn, heb je gewonnen.\n\nNog een golf? Zet er een tweede vijandenmaker bij, met een wekker ertussen. De game "Blijf Van Mijn Taart Af" doet dat vijf keer.',
      'The white dots with a number are the points of a route. Enemies walk from 1 to 2 to 3. You see them in the editor, or with the T key.\n\nSTART starts an enemy maker that is set to "Follows a route". When it is done and all enemies are gone, you win.\n\nAnother wave? Add a second enemy maker, with a timer in between. The game "Hands Off My Cake" does that five times.',
    ]) },
    { id: 'les-slepen', kind: ['Truc 7: slepen en slopen', 'Trick 7: drag and wreck'], make: () => make({ name: ['Loslaten Is Ook Een Kunst', 'Letting Go Is an Art'], goal: ['Trek de bal naar achteren en laat los. Raak de knop.', 'Pull the ball back and let go. Hit the button.'], maker: 'Mielesgames', control: 'aim', camera: 'whole', sky: 'day', lives: 0, w: 24, h: 12 }, ({ add, wire }) => {
      add('wall', 0, 10, { w: 24, h: 2, ...BRICK });
      add('start', 1, 9);
      add('note', 1, 3, { w: 3, h: 2, label: ['LEES MIJ', 'READ ME'], text: [
        'In deze game loop je niet. Dat kies je bij "Game-instellingen", bij Besturing.\n\nDe bal is een Sleepbal. Je kunt kiezen hoe hard hij gaat, hoe vaak je mag, en of hij stuitert of ontploft. Met "Sleep hem rond, en gooi" wordt het een heel ander spel.\n\nWat hier staat zijn Losse blokken. Bij elk blok kies je hoe hard de klap moet zijn voor het breekt. Glas is hier zwakker dan hout, maar dat bepaal jij.\n\nDe knop luistert naar een schot. Een draadje naar Gewonnen, en klaar.',
        'In this game you do not walk. You choose that at "Game settings", at Controls.\n\nThe ball is a Drag ball. You can choose how hard it goes, how often you may, and whether it bounces or explodes. With "Drag it around, and throw" it becomes a whole different game.\n\nWhat stands here are Loose blocks. For each one you choose how hard the hit has to be before it breaks. Glass is weaker than wood here, but that is up to you.\n\nThe button listens to a shot. A wire to Won, and done.',
      ] });
      add('ball', 5, 7, { tries: 0, weight: 4, power: 30 });
      add('loose', 14, 6, { h: 4, look: 'glass', color: '#6fc3e8', strength: 6 });
      add('loose', 16, 8, { w: 2, h: 2, strength: 12 });
      add('wall', 20, 7, { w: 2, h: 3, ...BRICK });
      wire(add('button', 20, 6, { w: 2, shot: true, touch: false, mode: 'once' }), add('win', 22, 1));
    }) },
    { id: 'les-getallen', kind: ['Truc 8: getallen', 'Trick 8: numbers'], make: hall(['Tien Punten', 'Ten Points'], ['Haal tien punten. Sterren zijn er vijf waard.', 'Get ten points. Stars are worth five.'], [
      'Bovenin staat Punten. Dat is het blok Getal: het houdt een getal bij, en je bepaalt zelf hoe het heet.\n\nEr staan er hier twee met hetzelfde nummer, dus ze delen hun punten. Bij de ene komt er 1 bij, bij de andere 5.\n\nBij tien gaat het eerste aan, en dat opent de deur. Ook leuk: laat een getal omlaag gaan met een wekker, en je hebt een aftelklok.',
      'At the top it says Points. That is the block Number: it keeps a number, and you choose what it is called.\n\nThere are two here with the same number, so they share their points. One adds 1, the other adds 5.\n\nAt ten the first one turns on, and that opens the door. Also fun: let a number go down with a timer, and you have a countdown.',
    ], ({ add, wire, door }) => {
      const one = add('number', 13, 1, { text: ['Punten', 'Points'], target: 10 });
      const five = add('number', 15, 1, { show: false, step: 5 });
      add('wall', 8, 6, { w: 3, look: 'wood', color: '#a8703c' });
      add('wall', 12, 4, { w: 3, look: 'wood', color: '#a8703c' });
      for (const [x, y] of [[8, 5], [10, 5], [7, 8], [12, 8], [15, 8]]) wire(add('coin', x, y), one, 'plus');
      wire(add('coin', 13, 3, { look: 'star' }), five, 'plus');
      wire(one, door, 'open');
    }) },
    { id: 'les-mee', kind: ['Truc 9: vastmaken', 'Trick 9: attaching'], make: hall(['Wie Gaat Er Mee?', 'Who Is Coming Along?'], ['Praat met Bob, en pak de sleutel.', 'Talk to Bob, and get the key.'], [
      'Bob is een vijand die op "Niks, hij is aardig" staat. Zijn tekst zit aan hem vast, dus die loopt mee.\n\nOok de sleutel zit vast: aan de lift. Dat kan met een draadje dat op "Beweegt mee" staat. In de editor is dat draadje blauw.\n\nEn als je de sleutel pakt, word je een tijdje klein. Dat was nergens voor nodig, maar het kan.',
      'Bob is an enemy that is set to "Nothing, it is friendly". His text is attached to him, so it walks along.\n\nThe key is attached too: to the lift. That is a wire set to "Moves along". In the editor that wire is blue.\n\nAnd when you take the key, you get small for a while. There was no need for that, but it is possible.',
    ], ({ add, wire, door }) => {
      const bob = add('enemy', 8, 8, { hits: 'none', speed: 1, color: '#4fa3e0' });
      wire(bob, add('note', 8, 6, { touch: true, tap: true, color: '#4fa3e0', text: ['Hoi, ik ben Bob. Ik loop hier de hele dag heen en weer.\n\nDe sleutel? Die zit in de lift. Vraag me niet waarom.', 'Hi, I am Bob. I walk up and down here all day.\n\nThe key? It is on the lift. Do not ask me why.'] }), 'vast');
      const lift = add('lift', 13, 7, { w: 3, dy: -4 });
      const key = add('key', 14, 6);
      wire(lift, key, 'vast');
      wire(key, door, 'open');
      wire(key, add('hero', 16, 1, { does: 'size', pace: 0.5, seconds: 4 }));
    }) },
  ];

  // ---------- kits: blocks with their wires ----------
  const kit = (w, h, name, help, fill) => ({ name, help, w, h, make: () => { const { blocks, wires } = make({ w: Math.max(5, w), h: Math.max(5, h) }, fill); return { blocks, wires }; } });
  const kits = {
    door: kit(6, 3, ['Knop opent deur', 'Button opens door'], ['De deur is open zolang er iets op de knop staat.', 'The door is open while something is on the button.'], ({ add, wire }) => wire(add('button', 0, 2), add('door', 5, 0, { h: 3 }), 'open')),
    points: kit(6, 4, ['Punten tellen', 'Count points'], ['Elke munt is een punt, en bij drie punten heb je gewonnen. De punten staan boven in beeld.', 'Every coin is a point, and with three points you win. The points are at the top of the screen.'], ({ add, wire }) => {
      const points = add('number', 2, 0, { text: ['Punten', 'Points'], target: 3 });
      for (const x of [0, 2, 4]) wire(add('coin', x, 3), points, 'plus');
      wire(points, add('win', 5, 0));
    }),
    countdown: kit(6, 1, ['Aftelklok', 'Countdown'], ['Dertig seconden. Staat het getal op nul, dan heb je verloren.', 'Thirty seconds. When the number is zero, you lose.'], ({ add, wire }) => {
      const left = add('number', 2, 0, { text: ['Tijd', 'Time'], begin: 30, when: 'less', target: 0 });
      wire(add('timer', 0, 0, { seconds: 1, repeat: 'yes' }), left, 'min');
      wire(left, add('lose', 5, 0));
    }),
    friend: kit(3, 3, ['Vriend die praat', 'Friend who talks'], ['Hij loopt rond en doet niks. Zijn tekst loopt met hem mee.', 'He walks around and does no harm. His text walks along with him.'], ({ add, wire }) => wire(add('enemy', 1, 2, { hits: 'none', speed: 1, color: '#4fa3e0' }), add('note', 1, 0, { color: '#4fa3e0', text: ['Hoi! Wat leuk dat je er bent.', 'Hi! How nice that you are here.'] }), 'vast')),
    meeting: kit(6, 4, ['Filmpje met een gesprek', 'Short film with a talk'], ['Kom je in het vak, dan loopt de speler naar iemand toe en praten ze. Klik op het vak om te veranderen wat er gebeurt.', 'When you enter the area, the player walks to somebody and they talk. Click the area to change what happens.'], ({ add }) => {
      const friend = add('enemy', 5, 3, { hits: 'none', act: 'still', color: '#4fa3e0' });
      add('film', 0, 0, { w: 2, h: 4, touch: true, steps: [
        { does: 'walk', who: -1, x: 3, y: 3 }, { does: 'emote', who: friend, icon: 'e1', seconds: 0.8 },
        { does: 'say', who: friend, text: ['Hé, jou ken ik!', 'Hey, I know you!'] }, { does: 'say', who: -1, text: ['Ik jou niet.', 'I do not know you.'] },
      ] });
    }),
    battle: kit(8, 4, ['Eindbaas met een filmpje', 'Boss with a short film'], ['Eerst praten, dan vechten. En is hij verslagen, dan heb je gewonnen.', 'First they talk, then they fight. And when it is beaten, you win.'], ({ add, wire }) => {
      const big = add('enemy', 6, 3, { hits: 'push', act: 'still', look: 'robot', size: 1.6, health: 5, xp: 15, color: '#c0392b', flee: 'no' });
      const talk = add('film', 0, 0, { w: 2, h: 4, touch: true, steps: [
        { does: 'look', x: 6, y: 3, zoom: 1.5, seconds: 0.8 }, { does: 'shake', seconds: 0.5 },
        { does: 'say', who: big, text: ['Niemand komt langs mij!', 'Nobody gets past me!'] }, { does: 'back', seconds: 0.6 },
      ] });
      wire(talk, big, 'vecht');
      wire(big, add('win', 7, 0));
    }),
    boss: kit(3, 3, ['Vijand die schiet', 'Enemy that shoots'], ['Het kanon zit aan de vijand vast. Is de vijand weg, dan het kanon ook.', 'The cannon is attached to the enemy. When the enemy is gone, so is the cannon.'], ({ add, wire }) => wire(add('enemy', 1, 2, { look: 'robot', health: 5, speed: 1.5, color: '#c0392b' }), add('turret', 1, 1, { range: 8 }), 'vast')),
    ride: kit(4, 2, ['Lift met stekels', 'Lift with spikes'], ['Alles wat aan een lift vastzit, gaat mee.', 'Everything attached to a lift goes along.'], ({ add, wire }) => wire(add('lift', 0, 1, { w: 3 }), add('spikes', 1, 0), 'vast')),
    dash: kit(4, 1, ['Toets voor een sprintje', 'Key for a dash'], ['Druk op F, en je krijgt een duw naar rechts. Daarna moet je twee tellen wachten.', 'Press F, and you get a push to the right. Then you have to wait two seconds.'], ({ add, wire }) => wire(add('press', 0, 0, { key: 'F', icon: 'i3', text: ['Sprintje', 'Dash'], wait: 2 }), add('hero', 3, 0, { does: 'push', dx: 16, dy: -3 }))),
    laser: kit(4, 1, ['Toets om te schieten', 'Key to shoot'], ['Druk op F voor een laser, lopend of met de auto. In het tweede blok kies je wat je schiet, en hoe ver.', 'Press F for a laser, on foot or in the car. In the second block you choose what you shoot, and how far.'], ({ add, wire }) => wire(add('press', 0, 0, { key: 'F', icon: 'i3', text: ['Schieten', 'Shoot'], mode: 'repeat', wait: 0.3 }), add('hero', 3, 0, { does: 'shoot' }))),
    two: kit(8, 4, ['Twee knoppen, één deur', 'Two buttons, one door'], ['Alleen open als allebei de knoppen aan zijn.', 'Only open when both buttons are on.'], ({ add, wire }) => {
      const all = add('and', 4, 0);
      for (const x of [0, 3]) wire(add('button', x, 3, { mode: 'once' }), all);
      wire(all, add('door', 7, 1, { h: 3 }), 'open');
    }),
    coins: kit(8, 4, ['Drie munten openen een deur', 'Three coins open a door'], ['Een teller telt de munten.', 'A counter counts the coins.'], ({ add, wire }) => {
      const count = add('counter', 4, 0);
      for (const x of [0, 2, 4]) wire(add('coin', x, 3), count, 'plus');
      wire(count, add('door', 7, 1, { h: 3 }), 'open');
    }),
    late: kit(8, 4, ['Deur die laat opengaat', 'Door that opens late'], ['Drie seconden na de knop. Een geheugen houdt hem open.', 'Three seconds after the button. A memory keeps it open.'], ({ add, wire }) => {
      const clock = add('timer', 2, 0);
      const memory = add('memory', 5, 0);
      wire(add('button', 0, 3, { mode: 'once' }), clock, 'start');
      wire(clock, memory);
      wire(memory, add('door', 7, 1, { h: 3 }), 'open');
    }),
    lock: kit(4, 1, ['Sleutel en slot', 'Key and lock'], ['Ze horen bij elkaar door hun kleur.', 'They belong together by their colour.'], ({ add }) => { add('key', 0, 0); add('lock', 3, 0); }),
    shop: kit(4, 1, ['Kanon te koop', 'Cannon for sale'], ['Een knop die munten kost, en dan komt er een kanon. Zo maak je van alles een winkel.', 'A button that costs coins, and then a cannon appears. This way you can sell anything.'], ({ add, wire }) => {
      const button = add('button', 0, 0, { mode: 'once', tap: true, price: 20, color: '#27ae60' });
      wire(button, add('turret', 2, 0, { at: 'enemy', range: 5, every: 1 }), 'komt');
      wire(button, button, 'weg');
    }),
    ways: kit(5, 2, ['Twee deuren', 'Two doors'], ['In de ene, uit de andere.', 'In one, out of the other.'], ({ add }) => { for (const x of [0, 4]) add('portal', x, 0, { h: 2, look: 'door', use: true, pair: 2 }); }),
    trap: kit(7, 3, ['Vak dat je verplaatst', 'Area that moves you'], ['Wie in het vak komt, staat ineens ergens anders. Het tweede blok kan ook iets anders met de speler doen.', 'Whoever enters the area is suddenly somewhere else. The second block can do other things to the player too.'], ({ add, wire }) => wire(add('zone', 0, 0, { w: 2, h: 3 }), add('hero', 6, 2))),
    portals: kit(5, 2, ['Twee portalen', 'Two portals'], ['Ze horen bij elkaar door hun paar.', 'They belong together by their pair.'], ({ add }) => { add('portal', 0, 0, { h: 2 }); add('portal', 4, 0, { h: 2 }); }),
    ambush: kit(7, 4, ['Vijand als je langskomt', 'Enemy when you come by'], ['Een onzichtbaar vak start een vijandenmaker.', 'An invisible area starts an enemy maker.'], ({ add, wire }) => wire(add('zone', 0, 1, { w: 2, h: 3 }), add('spawner', 6, 3, { count: 1, act: 'chase', color: '#c0392b' }), 'start')),
    beaten: kit(7, 3, ['Winnen als ze weg zijn', 'Win when they are gone'], ['Vijf vijanden achter elkaar. Alles weg is gewonnen.', 'Five enemies in a row. All gone means you win.'], ({ add, wire }) => {
      const maker = add('spawner', 0, 2, { count: 5, every: 2 });
      const all = add('and', 4, 0);
      wire(maker, all);
      wire(add('empty', 2, 0), all);
      wire(all, add('win', 6, 0));
    }),
    towers: kit(14, 8, ['Toren verdedigen', 'Tower defence'], ['Een pad, vier bouwplekken en een taart. De knop geeft munten en start de vijanden.', 'A path, four places to build and a cake. The button gives coins and starts the enemies.'], ({ add, wire }) => {
      const points = [[0, 1], [7, 1], [7, 4], [12, 4]];
      points.forEach(([x, y], i) => {
        const [toX, toY] = points[i + 1] || [x, y];
        add('path', x, y, { order: i + 1 });
        add('road', x, y, { w: toX - x + 1, h: toY - y + 1, color: '#c9a86a' });
      });
      for (const [x, y] of [[3, 3], [5, 3], [9, 2], [11, 2]]) add('spot', x, y);
      add('base', 12, 3, { w: 2, h: 2, health: 5 });
      const button = add('button', 1, 7, { mode: 'once', color: '#27ae60' });
      const wave = add('spawner', 0, 1, { act: 'path', count: 8, health: 3, reward: 5 });
      const all = add('and', 7, 7);
      wire(button, wave, 'start');
      wire(button, add('pay', 3, 7, { many: 50 }));
      wire(wave, all);
      wire(add('empty', 5, 7), all);
      wire(all, add('win', 9, 7));
    }),
    room: kit(6, 4, ['Uitleg als je binnenkomt', 'Help when you come in'], ['Een onzichtbare tekstknop. Maak hem zo groot als de kamer.', 'An invisible text button. Make it as big as the room.'], ({ add, wire }) => {
      const note = add('note', 0, 0, { w: 6, h: 4, seen: false, tap: false, text: ['Welkom in deze kamer.\n\nPas op voor het tapijt.', 'Welcome to this room.\n\nMind the carpet.'] });
      wire(note, note, 'weg'); // once
    }),
    tower: kit(3, 6, ['Toren om omver te gooien', 'Tower to knock over'], ['Losse palen en planken, met een vijand erin. Zet hem op de grond.', 'Loose posts and beams, with an enemy in it. Place it on the ground.'], ({ add }) => {
      hut(add, 0, 6);
      hut(add, 0, 3);
      add('enemy', 1, 5, { act: 'still' });
    }),
    launch: kit(7, 3, ['Sleepbal met drie kansen', 'Drag ball with three tries'], ['Alle vijanden weg is gewonnen. Ballen op is verloren.', 'All enemies gone means you win. No tries left means you lose.'], ({ add, wire }) => {
      wire(add('ball', 0, 2), add('lose', 6, 2));
      wire(add('empty', 3, 0), add('win', 6, 0));
    }),
    help: kit(1, 1, ['Uitleg voor de speler', 'Help for the player'], ['Een tekstknop met twee bladzijden.', 'A text button with two pages.'], ({ add }) => add('note', 0, 0, { text: ['Hier staat je uitleg.\n\nEn dit is de tweede bladzijde.', 'Here is your explanation.\n\nAnd this is the second page.'] })),
  };

  return { fresh, first, lessons, kits };
})();
