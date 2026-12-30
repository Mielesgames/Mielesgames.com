// The course of the editor on /spel: three levels with lessons, from your first game to towers and bosses. Every lesson is a small
// world with something missing, and steps to finish it. spel-eerste.js shows the steps and sees by itself when one is done.
//
//   Cursus.levels    [{ id, name, about, lessons: [{ id, name, about, make, steps }] }]
//
// The kinds of steps. text: why, or what for. The coach adds which buttons to press, one at a time:
// so never two things to do in one text. at: [x, y, w, h], where it lights up in the world
//   put(type, text, place, at, many)   place a block           set(type, key, text, ok)    change a setting of it
//       tip: a good number, when the text has none
//   then(type, choice, to, text, click, at)   a wire with "When this happens, then"     wire(from, to, text, many)   one by hand
//   game(key, text, ok)   a setting of the whole game          test(text)   try it       info(text)   only read
//   gum(type, text, at)   undo(text)   route(type, text, points)
// Every block has to be in here somewhere, in a step or in a text: scripts/oude-spellen/cursus.mjs checks that.
window.Cursus = (() => {
  const { make } = Voorbeelden;
  const put = (type, text, place, at, many = 1) => ({ kind: 'put', type, text, place, at: at ? [at] : [], many });
  const set = (type, key, text, ok) => ({ kind: 'set', type, key, text, ok });
  const then = (type, choice, to, text, click = null, at = null) => ({ kind: 'then', type, choice, to, text, click, at: at ? [at] : [] });
  const wire = (type, to, text, many = 1) => ({ kind: 'wire', type, to, text, many });
  const game = (key, text, ok) => ({ kind: 'game', key, text, ok });
  const test = (...text) => ({ kind: 'test', text });
  const info = (blocks, ...text) => ({ kind: 'info', blocks, text });
  const gum = (type, text, at) => ({ kind: 'gum', type, text, at: [at] });
  const undo = (...text) => ({ kind: 'undo', text });
  const route = (type, text, points) => ({ kind: 'route', type, text, at: points.map(([x, y]) => [x, y, 1, 1]) });
  // In the steps of a film: does is the kind of step that it is about
  const act = (does, text, ok) => ({ ...set('film', 'steps', text, (steps) => steps.some((one) => one.does === does && ok(one))), does });
  const isText = (value) => [].concat(value).some((one) => one.trim().length > 2);

  const GRASS = { look: 'grass', color: '#8a5a3b' };
  const BRICK = { look: 'brick', color: '#4d6fa8' };
  // From the side, and small enough for a phone
  const side = (name, fill, more = {}) => () => make({ name, control: 'jump', camera: 'whole', sky: 'day', lives: 0, w: 16, h: 11, ...more }, (tools) => {
    tools.add('start', 1, 8);
    fill(tools);
  });
  const floor = ({ add }) => { add('wall', 0, 9, { w: 16, h: 2, ...GRASS }); add('finish', 14, 7, { h: 2 }); };

  // ---------- beginner ----------
  const first = {
    id: 'eerste', name: ['Je eerste game', 'Your first game'], about: ['Muur, munten, een vijand, en een knop die een deur opent.', 'A wall, coins, an enemy, and a button that opens a door.'],
    make: () => Lessen.first(16),
    steps: [
      test('Hoi! We maken samen een game. De speler staat links, en de vlag is het doel.', "Hi! Let's make a game together. The player is on the left, and the flag is the goal."),
      put('wall', ['Dat was wel erg makkelijk.', 'That was a bit too easy.'], ['Sleep in de lucht, waar het oplicht. Zo maak je een plank om op te springen.', 'Drag in the air, where it lights up. That makes a ledge to jump on.'], [3, 6, 4, 1]),
      put('coin', ['Mooi! Nu iets om te pakken.', 'Nice! Now something to collect.'], ['Sleep over je plank voor een hele rij munten.', 'Drag over your ledge for a whole row of coins.'], [3, 5, 4, 1], 3),
      put('enemy', ['Het mag wel wat spannender.', 'It could be more exciting.'], ['Klik op de grond. Niet te dicht bij de speler!', 'Click on the ground. Not too close to the player!'], [8, 8, 1, 1]),
      test('Op een vijand kun je springen, dan is hij weg.', 'You can jump on an enemy, then it is gone.'),
      put('door', ['Nu de grote truc: een deur met een knop.', 'Now the big trick: a door with a button.'], ['Klik in het gat vlak voor de vlag, op de grond.', 'Click in the gap just before the flag, on the ground.'], [12, 7, 1, 2]),
      put('button', ['En hier gaat hij mee open.', 'And this is what opens it.'], ['Zet hem ergens vóór de deur, op de grond.', 'Place it somewhere before the door, on the ground.'], [10, 8, 1, 1]),
      then('button', 'open', 'door', ['De knop weet nog niet wat hij moet doen.', 'The button does not know what to do yet.'], ['Klik nu op de deur.', 'Now click the door.'], [12, 7, 1, 2]),
      test('Zie je het draadje? Daar gaat stroom doorheen, van de knop naar de deur.', 'See the wire? Power goes through it, from the button to the door.'),
      game('name', ['Bijna klaar. Hoe heet je game? Typ het bij Naam.', 'Almost done. What is your game called? Type it at Name.'], isText),
    ],
  };
  const yours = {
    id: 'vanjou', name: ['Maak hem van jou', 'Make it yours'], about: ['Gummen, versieren, zelf tekenen, een vriend en een tekst.', 'Erasing, decorating, drawing, a friend and a text.'],
    make: side(['Van Mij', 'All Mine'], (tools) => { floor(tools); tools.add('spikes', 7, 8); tools.add('enemy', 10, 8, { speed: 1 }); }),
    steps: [
      gum('spikes', ['Wie heeft hier stekels neergezet? Weg ermee.', 'Who put spikes here? Away with them.'], [7, 8, 1, 1]),
      undo('Toch zonde? Met het pijltje ↶ bovenin draai je terug wat je deed. Je kunt dus niks kapotmaken!', 'A waste after all? The arrow ↶ at the top takes back what you did. So you cannot break anything!'),
      game('sky', ['Kies bij Achtergrond iets anders. Zonsondergang, ruimte, wat jij wilt.', 'Choose something else at Background. Sunset, space, whatever you like.'], (sky) => sky !== 'day'),
      put('decor', ['Best kaal nog.', 'Still a bit empty.'], ['Klik op de grond. Er komt een boom.', 'Click on the ground. A tree appears.'], [4, 7, 2, 2]),
      set('decor', 'icon', ['Of liever een kasteel? Kies zelf wat het is.', 'Or a castle instead? Choose what it is.'], (icon) => icon !== 'd1'),
      set('enemy', 'pic', ['Deze paarse blubber kan mooier. Druk op "Teken er een".', 'This purple blob could look better. Press "Draw one".'], (pic) => pic > 0),
      set('enemy', 'hits', ['Maak er een vriend van: zet "Als hij je aanraakt" op "Niks, hij is aardig".', 'Turn it into a friend: set "When it touches you" to "Nothing, it is friendly".'], (hits) => hits === 'none'),
      put('note', ['Je vriend wil iets zeggen.', 'Your friend wants to say something.'], ['Klik op de grond, bij je vriend.', 'Click on the ground, near your friend.'], [12, 8, 1, 1]),
      set('note', 'text', ['Wat zegt hij? Typ het bij Tekst.', 'What does it say? Type it at Text.'], isText),
      info(['sign', 'heart'], 'Goed om te weten: een Bordje laat ook tekst zien, maar dan loopt het spel door. Een Extra leven is een leven erbij. En met ♪ Muziek bovenin maak je je eigen liedjes en geluiden.', 'Good to know: a Sign shows text too, but the game goes on. An Extra life is one more life. And with ♪ Music at the top you make your own songs and sounds.'),
      test('Je eigen wereld is klaar voor bezoek!', 'Your own world is ready for a visit!'),
    ],
  };
  const course = {
    id: 'hindernis', name: ['Een hindernisbaan', 'An obstacle course'], about: ['Lava, een ladder, een trampoline, een lift en een controlepunt.', 'Lava, a ladder, a trampoline, a lift and a checkpoint.'],
    make: side(['De Grond Is Lava', 'The Floor Is Lava'], ({ add }) => {
      add('wall', 0, 9, { w: 5, h: 2, ...GRASS });
      add('wall', 5, 10, { w: 3, ...GRASS });
      add('wall', 8, 9, { w: 8, h: 2, ...GRASS });
      add('wall', 12, 5, { w: 4, ...GRASS });
      add('finish', 14, 3, { h: 2 });
    }),
    steps: [
      put('lava', ['Daar is een kuil. Dat vraagt om lava.', 'There is a pit. That asks for lava.'], ['Sleep over de kuil, van links naar rechts.', 'Drag over the pit, from left to right.'], [5, 9, 3, 1]),
      put('ladder', ['De vlag staat te hoog om te springen.', 'The flag is too high to jump.'], ['Sleep van de grond omhoog, tegen de rand aan.', 'Drag up from the ground, against the edge.'], [11, 5, 1, 4]),
      test('Op een ladder klim je met omhoog.', 'On a ladder you climb with up.'),
      put('check', ['Steeds helemaal opnieuw beginnen is niet leuk. Wie hier geweest is, begint voortaan hier.', 'Starting all over again is no fun. Whoever was here starts here from now on.'], ['Klik net voorbij de lava.', 'Click just past the lava.'], [8, 7, 1, 2]),
      put('spring', ['Klimmen kan iedereen. Een trampoline is leuker.', 'Everybody can climb. A trampoline is more fun.'], ['Klik op de grond, naast de ladder.', 'Click on the ground, next to the ladder.'], [10, 8, 1, 1]),
      { tip: 5, ...set('spring', 'high', ['Te wild? Verander de Hoogte. Vier of vijf is genoeg.', 'Too wild? Change the Height. Four or five is enough.'], (high) => high !== 6) },
      put('lift', ['En nu een lift, boven de lava.', 'And now a lift, above the lava.'], ['Klik boven de lava.', 'Click above the lava.'], [5, 7, 3, 1]),
      { tip: -5, ...set('lift', 'dy', ['Een getal onder de 0 bij "Naar beneden" is omhoog. De stippellijn laat zien waar hij heen gaat. Kies een ander getal.', 'A number below 0 at "Down" is up. The dotted line shows where it goes. Choose another number.'], (dy) => dy !== -3) },
      put('ice', ['Nog één gemeen ding.', 'One more mean thing.'], ['Sleep over de grond. Hier glijd je uit.', 'Drag over the ground. You will slip here.'], [12, 9, 3, 1]),
      info(['water', 'belt', 'crate'], 'Er is nog meer om te proberen. In Water kun je zwemmen, een Lopende band schuift je opzij, en een Duwblok kun je verplaatsen en op een knop zetten. En bij ⚙ Game-instellingen zet je bukken en glijden aan, voor lage gangetjes.', 'There is more to try. You can swim in Water, a Conveyor belt moves you sideways, and a Crate can be pushed, also onto a button. And in ⚙ Game settings you turn on ducking and sliding, for low passages.'),
      test('Haal jij je eigen baan?', 'Can you finish your own course?'),
    ],
  };

  // ---------- builder ----------
  const treasure = {
    id: 'schatten', name: ['Schatten en punten', 'Treasures and points'], about: ['Een slot met een sleutel, punten tellen, en een geheime weg.', 'A lock with a key, counting points, and a secret way.'],
    make: side(['De Schatkamer', 'The Treasury'], (tools) => { floor(tools); tools.add('wall', 9, 0, { h: 7, ...BRICK }); tools.add('wall', 4, 6, { w: 3, ...BRICK }); }),
    steps: [
      put('lock', ['Achter deze muur ligt een schat. Dus eerst een slot.', 'There is a treasure behind this wall. So first a lock.'], ['Sleep over het hele gat, van boven naar beneden.', 'Drag over the whole gap, from top to bottom.'], [9, 7, 1, 2]),
      put('key', ['Een slot zonder sleutel is een muur. Ze horen bij elkaar door hun kleur.', 'A lock without a key is a wall. They belong together by their colour.'], ['Klik boven op de plank.', 'Click on top of the ledge.'], [5, 5, 1, 1]),
      put('coin', ['En nu de schat zelf.', 'And now the treasure itself.'], ['Klik achter het slot.', 'Click behind the lock.'], [11, 8, 1, 1]),
      set('coin', 'look', ['Maak er een edelsteen of een ster van, bij Uiterlijk.', 'Make it a gem or a star, at Look.'], (look) => look !== 'coin'),
      then('coin', 'number', 'number', ['Hier krijg je punten voor.', 'You get points for this.']),
      set('number', 'target', ['Je punten staan straks boven in beeld. Het getal kan zelf ook iets doen, als het hoog genoeg is. Zet "Dit getal" op 1.', 'Your points will be at the top of the screen. The number can do something too, when it is high enough. Set "This number" to 1.'], (target) => target === 1),
      then('number', 'show', 'show', ['Eén punt is dus genoeg.', 'So one point is enough.']),
      set('show', 'text', ['Wat komt er in beeld? Typ het bij Tekst.', 'What appears? Type it at Text.'], isText),
      put('portal', ['Nu een geheime weg, voor wie goed zoekt. Twee portalen horen bij elkaar.', 'Now a secret way, for who looks well. Two portals belong together.'], ['Klik links onder de plank.', 'Click on the left, under the ledge.'], [3, 7, 1, 2]),
      put('portal', ['Nog één: waar je er weer uitkomt.', 'One more: where you come out again.'], ['Klik achter het slot.', 'Click behind the lock.'], [12, 7, 1, 2]),
      info(['purse', 'pay'], 'Munten zijn ook geld. Een Knop kan munten kosten, met "Geef munten" krijg je ze of raak je ze kwijt, en "Genoeg munten" gaat aan als je rijk genoeg bent. Zo bouw je een winkel.', 'Coins are money too. A Button can cost coins, "Give coins" gives or takes them, and "Enough coins" turns on when you are rich enough. That is how you build a shop.'),
      test('Zonder sleutel kom je niet bij de schat.', 'Without the key you cannot get to the treasure.'),
    ],
  };
  const surprise = {
    id: 'verrassing', name: ['Verrassingen', 'Surprises'], about: ['Dingen die verschijnen en verdwijnen, wachten, en het donker.', 'Things that appear and disappear, waiting, and the dark.'],
    make: side(['Niks Aan de Hand', 'Nothing to See Here'], (tools) => { floor(tools); tools.add('spikes', 11, 6, { h: 3 }); tools.add('spikes', 12, 6, { h: 3 }); tools.add('spikes', 11, 3, { w: 2, h: 3 }); tools.add('spikes', 11, 0, { w: 2, h: 3 }); }),
    steps: [
      put('zone', ['Dit vak ziet de speler niet, maar het vak ziet de speler wel.', 'The player does not see this area, but the area does see the player.'], ['Sleep een groot vak, tot op de grond.', 'Drag a big area, down to the ground.'], [3, 5, 2, 4]),
      then('zone', 'enemy', 'enemy', ['Iemand loopt erdoor, en dan…', 'Somebody walks through it, and then…'], ['Klik waar de vijand moet verschijnen.', 'Click where the enemy should appear.'], [8, 8, 1, 1]),
      test('Straks wacht rechts een verrassing. Jij weet natuurlijk van niks.', 'A surprise is waiting on the right. You know nothing, of course.'),
      then('zone', 'show', 'show', ['Uit één blok kunnen zoveel draadjes komen als je wilt.', 'As many wires as you like can come out of one block.']),
      set('show', 'text', ['Wat komt er in beeld? Typ het bij Tekst.', 'What appears? Type it at Text.'], isText),
      put('button', ['Die stekels zijn veel te hoog. Er moet een knop komen.', 'Those spikes are far too high. There has to be a button.'], ['Klik op de grond, vóór de stekels.', 'Click on the ground, before the spikes.'], [6, 8, 1, 1]),
      then('button', 'weg', 'spikes', ['De knop moet de onderste stekels weghalen.', 'The button has to take the lower spikes away.'], ['Klik op de linker stekels, onderaan.', 'Click the spikes on the left, at the bottom.'], [11, 6, 1, 3]),
      { ...then('button', 'weg', 'spikes', ['En nu die ernaast.', 'And now the ones next to it.'], ['Klik op de stekels rechts daarvan.', 'Click the spikes to the right of that.'], [12, 6, 1, 3]), many: 2 },
      { ...then('start', 'timer', 'timer', ['Nu iets met tijd: na een poosje hoor je een geluid.', 'Now something with time: after a while you hear a sound.']), next: 'sound' },
      game('dark', ['Doe het licht uit: zet "Hoe ver je ziet in het donker" op 3.', 'Turn off the light: set "How far you see in the dark" to 3.'], (dark) => dark > 0),
      put('light', ['Donker hè? Hier is een lamp.', 'Dark, right? Here is a lamp.'], ['Klik ergens in de lucht.', 'Click somewhere in the air.'], [8, 4, 1, 1]),
      then('button', 'komt', 'light', ['Dezelfde knop doet het licht aan.', 'The same button turns on the light.'], ['Klik op de lamp.', 'Click the lamp.'], [8, 4, 1, 1]),
      test('Durf jij het in het donker?', 'Do you dare in the dark?'),
    ],
  };
  const race = {
    id: 'race', name: ['Een race', 'A race'], about: ['Een weg, een tegenstander met een route, en turbo.', 'A road, an opponent with a route, and a boost.'],
    make: () => make({ name: ['Rondje Rijden', 'Going in Circles'], control: 'car', camera: 'whole', sky: 'grass', lives: 0, w: 20, h: 14 }, ({ add }) => {
      add('mud', 0, 0, { w: 20, h: 14 });
      for (const [x, y, w, h] of [[2, 2, 16, 3], [2, 2, 3, 10], [15, 2, 3, 10]]) add('road', x, y, { w, h });
      for (const [x, y, w, h] of [[0, 0, 20, 1], [0, 13, 20, 1], [0, 1, 1, 12], [19, 1, 1, 12]]) add('wall', x, y, { w, h, look: 'hedge', color: '#2f6b35' });
      add('finish', 8, 9, { h: 3, laps: 1 });
      add('start', 5, 10);
    }),
    steps: [
      put('road', ['De weg is niet af. Buiten de weg is het Stroef gras, daar ga je langzaam.', 'The road is not finished. Next to the road is Rough grass, where you are slow.'], ['Sleep de weg af, van links naar rechts.', 'Finish the road, drag from left to right.'], [2, 9, 16, 3]),
      put('check', ['Anders rijdt iemand stiekem heen en weer over de finish. Hier moet je langs voordat een ronde telt.', 'Or somebody will sneak back and forth over the finish. You have to pass this before a lap counts.'], ['Sleep dwars over de weg, links.', 'Drag across the road, on the left.'], [2, 6, 3, 1]),
      test('Tijd voor een rondje. Omhoog is gas, links en rechts is sturen.', 'Time for a lap. Up is gas, left and right is steering.'),
      put('racer', ['Alleen racen is saai.', 'Racing alone is boring.'], ['Klik op de weg, naast de start.', 'Click on the road, next to the start.'], [5, 9, 1, 1]),
      route('racer', ['Hij weet nog niet waar hij heen moet.', 'It does not know where to go yet.'], [[16, 10], [16, 3], [3, 3], [3, 10]]),
      set('racer', 'speed', ['Hoe goed is hij? Verander de Snelheid. Tien is best pittig.', 'How good is it? Change the Speed. Ten is quite a challenge.'], (speed) => speed !== 8),
      put('wind', ['In een race is Wind een turbo.', 'In a race, Wind is a boost.'], ['Sleep over een stuk van de weg.', 'Drag over a piece of the road.'], [11, 9, 2, 3]),
      set('finish', 'laps', ['Eén ronde is zo voorbij. Maak er meer.', 'One lap is over in no time. Make it more.'], (laps) => laps > 1),
      test('Win je van je eigen auto?', 'Can you beat your own car?'),
    ],
  };
  const wreck = {
    id: 'slopen', name: ['Slepen en slopen', 'Drag and wreck'], about: ['Een katapult, een toren die omvalt, en winnen of verliezen.', 'A slingshot, a tower that falls over, and winning or losing.'],
    make: () => make({ name: ['Omver Ermee', 'Knock It Over'], control: 'aim', camera: 'whole', sky: 'desert', lives: 0, w: 18, h: 11 }, ({ add }) => {
      add('wall', 0, 9, { w: 18, h: 2, look: 'plain', color: '#c9975b' });
      add('start', 0, 8);
    }),
    steps: [
      put('ball', ['In deze game loop je niet, je schiet dingen omver.', 'In this game you do not walk, you knock things over.'], ['Klik links in de lucht.', 'Click on the left, in the air.'], [3, 6, 1, 1]),
      put('loose', ['Nu een toren. Eerst twee palen.', 'Now a tower. First two posts.'], ['Sleep een paal van twee hoog, op de grond.', 'Drag a post of two high, on the ground.'], [11, 7, 1, 2]),
      put('loose', ['En de tweede paal.', 'And the second post.'], ['Sleep hem ernaast, met een vakje ertussen.', 'Drag it next to the first, with one cell in between.'], [13, 7, 1, 2]),
      put('loose', ['Dan een dak erop.', 'Then a roof on top.'], ['Sleep over de twee palen heen.', 'Drag across the two posts.'], [11, 6, 3, 1]),
      set('loose', 'look', ['Hout, steen, glas of metaal? Kies een ander Uiterlijk.', 'Wood, stone, glass or metal? Choose another Look.'], (look) => look !== 'wood'),
      set('loose', 'strength', ['Uiterlijk is alleen hoe het eruitziet. Hoe sterk het is, kies je zelf: maak het dak zwakker, zoals 5.', 'Look is only what you see. How strong it is, you choose yourself: make the roof weaker, like 5.'], (strength) => strength < 10),
      put('enemy', ['Er woont ook iemand.', 'Somebody lives there too.'], ['Klik tussen de palen.', 'Click between the posts.'], [12, 8, 1, 1]),
      set('enemy', 'act', ['Hij moet blijven zitten: kies bij "Wat hij doet" voor "Staat stil".', 'It has to stay put: at "What it does" choose "Stands still".'], (act) => act === 'still'),
      put('empty', ['Wanneer heb je gewonnen? Als alle vijanden weg zijn. Dit blok zie je niet tijdens het spelen.', 'When do you win? When all enemies are gone. You do not see this block while you play.'], ['Klik ergens in de lucht.', 'Click somewhere in the air.'], [7, 1, 1, 1]),
      then('empty', 'win', 'win', ['En dan…', 'And then…']),
      then('ball', 'lose', 'lose', ['Je mag drie keer. Zijn de ballen op, dan…', 'You have three tries. When they are used up, then…']),
      set('ball', 'boom', ['Zin in een knal? Zet "Ontploft bij een klap" op 2.', 'Want a bang? Set "Explodes when it hits" to 2.'], (boom) => boom > 0),
      test('Schieten doe je door de bal naar achteren te trekken.', 'You shoot by pulling the ball back.'),
    ],
  };

  const artist = {
    id: 'tekenen', name: ['De speler tekent', 'The player draws'], about: ['Een brug die je zelf tekent, inkt, en een tekening die valt.', 'A bridge you draw yourself, ink, and a drawing that falls.'],
    make: side(['De Tekenaar', 'The Artist'], ({ add }) => { add('wall', 0, 9, { w: 5, h: 2, ...GRASS }); add('wall', 10, 9, { w: 6, h: 2, ...GRASS }); add('finish', 14, 7, { h: 2 }); }),
    steps: [
      put('draw', ['Een gat, en geen brug. Laat de speler er zelf een tekenen!', 'A gap, and no bridge. Let the player draw one!'], ['Sleep een groot vak over het gat heen.', 'Drag a big area across the gap.'], [4, 6, 7, 4]),
      test('Klik in het vak, teken een brug, en druk op Klaar.', 'Click in the area, draw a bridge, and press Done.'),
      set('draw', 'ink', ['Er is maar weinig inkt: dan moet je nadenken. Zet de inkt op 8.', 'With only a little ink you have to think. Set the ink to 8.'], (ink) => ink > 0 && ink < 12),
      set('draw', 'makes', ['Wat je tekent, kan van alles worden. Kies nu "Los".', 'What you draw can become all kinds of things. Now choose "Loose".'], (makes) => makes === 'loose'),
      test('Nu valt je tekening naar beneden. Kom je zo ook aan de overkant?', 'Now your drawing falls down. Can you still get across?'),
      set('draw', 'makes', ['Kies nu wat jij het leukst vindt: een trampoline, ijs, een ladder…', 'Now choose what you like best: a trampoline, ice, a ladder…'], (makes) => makes !== 'loose'),
      info([], 'Goed om te weten: met een draadje op Wissen haal je de tekening weg. En met een draadje op Aan mag je pas tekenen als er stroom is.', 'Good to know: a wire to Wipe takes the drawing away. And with a wire to On you can only draw when there is power.'),
    ],
  };

  // One world that turns into another game twice. The block in the middle is what you climb, then the middle of a race track, and
  // the route of the other car becomes the path of the enemies
  const change = {
    id: 'verander', name: ['Eén wereld, drie games', 'One world, three games'], about: ['Een parkour wordt een race, en de race wordt een torengame.', 'A parkour turns into a race, and the race into a tower game.'],
    make: () => make({ name: ['Alles Wordt Anders', 'Everything Changes'], control: 'jump', camera: 'whole', sky: 'sunset', lives: 0, w: 20, h: 14 }, ({ add }) => {
      for (const [x, y, w, h] of [[0, 0, 20, 1], [0, 13, 20, 1], [0, 1, 1, 12], [19, 1, 1, 12]]) add('wall', x, y, { w, h, ...BRICK });
      add('wall', 5, 5, { w: 10, h: 4, look: 'grass', color: '#8a5a3b' });
      add('start', 2, 12);
      add('finish', 12, 1, { h: 4 });
    }),
    steps: [
      put('ladder', ['We beginnen met een parkour. De vlag staat boven op dat grote blok.', 'We begin with a parkour. The flag is on top of that big block.'], ['Sleep een ladder tegen het blok, van de grond tot bovenaan.', 'Drag a ladder against the block, from the ground to the top.'], [4, 5, 1, 8]),
      put('spikes', ['Een beetje gevaar hoort erbij.', 'It needs a bit of danger.'], ['Klik boven op het blok.', 'Click on top of the block.'], [8, 4, 1, 1]),
      test('Dit is je parkour. Straks ziet deze wereld er heel anders uit!', 'This is your parkour. Soon this world will look very different!'),
      game('control', ['Let op, nu komt het. Zet Besturing op "Autorijden, van boven".', 'Watch this. Set Controls to "Drive a car, from above".'], (control) => control === 'car'),
      test('Dezelfde wereld, maar nu kijk je er van boven op! Het grote blok is het midden van een racebaan geworden.', 'The same world, but now you look at it from above! The big block is now the middle of a race track.'),
      put('check', ['Een ronde moet wel eerlijk zijn.', 'A lap has to be fair.'], ['Sleep dwars over de baan, links.', 'Drag across the track, on the left.'], [1, 7, 4, 1]),
      put('racer', ['Nu iemand om van te winnen.', 'Now somebody to beat.'], ['Klik naast jouw auto.', 'Click next to your car.'], [2, 10, 1, 1]),
      route('racer', ['Geef hem een route. Onthoud die route, want die gebruiken we straks nog eens!', 'Give it a route. Remember that route, we will use it again!'], [[17, 11], [17, 2], [2, 2], [2, 9]]),
      test('Pas op: de stekels van het parkour liggen nu op de baan.', 'Watch out: the spikes of the parkour are now on the track.'),
      game('control', ['Nog een keer toveren. Zet Besturing op "Aanwijzen en bouwen".', 'One more time. Set Controls to "Point and build".'], (control) => control === 'mouse'),
      gum('racer', ['De auto mag met pensioen, maar zijn route blijft liggen.', 'The car can retire, but its route stays.'], [2, 10, 1, 1]),
      put('spawner', ['Over de racebaan komen nu vijanden.', 'Now enemies come down the race track.'], ['Klik onder het grote blok.', 'Click below the big block.'], [6, 11, 1, 1]),
      set('spawner', 'act', ['Kies bij "Wat ze doen" voor "Volgt een route". Ze lopen dan de route van de auto!', 'At "What they do" choose "Follows a route". They will walk the route of the car!'], (act) => act === 'path'),
      put('base', ['Aan het eind van de route staat iets lekkers.', 'There is something tasty at the end of the route.'], ['Klik links, waar de route ophoudt.', 'Click on the left, where the route ends.'], [2, 9, 2, 2]),
      set('base', 'health', ['Deze taart kan veel te veel hebben, dan is er niks aan. Geef hem 3 levens.', 'This cake can take far too much, and that is no fun. Give it 3 health.'], (health) => health <= 5),
      put('spot', ['Het grote blok komt weer van pas.', 'The big block is useful again.'], ['Klik op de rand van het blok. Hier komt een toren.', 'Click on the edge of the block. A tower goes here.'], [7, 5, 1, 1]),
      put('spot', ['Nog een plek voor een toren.', 'One more place for a tower.'], ['Klik op het blok, aan de andere kant.', 'Click on the block, on the other side.'], [13, 7, 1, 1]),
      game('money', ['Torens kosten munten. Geef de speler er 50, bij "Munten aan het begin".', 'Towers cost coins. Give the player 50, at "Coins at the start".'], (money) => money >= 20),
      test('De taart rekent op jouw torens!', 'The cake is counting on your towers!'),
      info([], 'Eén wereld, drie games. De blokken bleven staan, alleen de Besturing veranderde. Winnen kun je de laatste nog niet: hoe dat moet, leer je in de les Toren verdedigen. Of vind het zelf uit!', 'One world, three games. The blocks stayed, only the Controls changed. You cannot win the last one yet: the lesson Tower defence shows you how. Or find out by yourself!'),
    ],
  };

  const story = {
    id: 'verhaal', name: ['Een verhaal met gevechten', 'A story with fights'], about: ['Een filmpje, een maatje dat meegaat, en een gevecht om de beurt.', 'A short film, a buddy who comes along, and a fight in turns.'],
    make: side(['Het Grote Avontuur', 'The Big Adventure'], (tools) => { floor(tools); tools.add('enemy', 11, 8, { act: 'still' }); }),
    steps: [
      put('film', ['Een avontuur begint met een verhaal.', 'An adventure begins with a story.'], ['Klik ergens in de lucht.', 'Click somewhere in the air.'], [3, 3, 1, 1]),
      act('hop', ['Een filmpje bestaat uit stappen. Kies: "Iemand springt".', 'A short film is made of steps. Choose: "Somebody jumps".'], () => true),
      act('say', ['Nog een stap. Kies: "Iemand zegt iets".', 'Another step. Choose: "Somebody says something".'], () => true),
      act('say', ['Wat zegt de speler? Typ het bij "Wat er gezegd wordt".', 'What does the player say? Type it at "What is said".'], ({ text }) => isText(text)),
      test('Zonder draadje begint het filmpje meteen.', 'Without a wire the film begins right away.'),
      put('buddy', ['Samen is leuker.', 'It is more fun together.'], ['Klik op de grond, vlak bij de speler.', 'Click on the ground, close to the player.'], [4, 8, 1, 1]),
      set('buddy', 'look', ['Wie gaat er mee? Kies een ander Uiterlijk.', 'Who comes along? Choose another Look.'], (look) => look !== 'Toaf'),
      put('snack', ['Eten voor onderweg.', 'Food for on the way.'], ['Klik op de grond.', 'Click on the ground.'], [7, 8, 1, 1]),
      set('enemy', 'hits', ['Hier kom je niet zomaar langs. Zet "Als hij je aanraakt" op "Een gevecht om de beurt".', 'You do not get past this one easily. Set "When it touches you" to "A fight in turns".'], (hits) => hits === 'fight'),
      set('enemy', 'hello', ['Een goede vijand zegt eerst iets. Typ het bij "Wat hij zegt als het gevecht begint".', 'A good enemy says something first. Type it at "What it says when the fight begins".'], isText),
      test('Loop naar de vijand toe. Druk op het goede moment, dan sla je harder!', 'Walk up to the enemy. Press at the right moment to hit harder!'),
      game('grow', ['Word sterker van elk gevecht: vink Levels aan.', 'Get stronger from every fight: tick Levels.'], (grow) => grow),
      { ...then('enemy', 'film', 'film', ['En hoe loopt het af? Is de vijand verslagen, dan…', 'And how does it end? When the enemy is beaten, then…']) },
      info(['film', 'enemy'], 'In elke soort game kunnen filmpjes, dus ook in een race. En bij een vijand kun je plaatjes openen voor als hij aanvalt, geraakt wordt of verslagen is. Ook een GIF kan.', 'Every kind of game can have short films, a race too. And for an enemy you can open pictures for when it attacks, is hit or is beaten. A GIF works too.'),
    ],
  };

  // ---------- inventor ----------
  const keys = {
    id: 'toetsen', name: ['Eigen toetsen en krachten', 'Your own keys and powers'], about: ['Schieten, vliegen, en een deur die op een schot let.', 'Shooting, flying, and a door that looks for a shot.'],
    make: side(['Superkrachten', 'Superpowers'], (tools) => { floor(tools); tools.add('wall', 11, 0, { h: 7, ...BRICK }); tools.add('door', 11, 7, { h: 2, touch: false, power: false }); tools.add('enemy', 8, 8, { speed: 1, health: 2 }); }),
    steps: [
      put('press', ['Met dit blok bedenk je zelf een toets. Op een telefoon wordt het een knop.', 'With this block you make up your own key. On a phone it becomes a button.'], ['Klik ergens in de lucht.', 'Click somewhere in the air.'], [2, 2, 1, 1]),
      then('press', 'shoot', 'hero', ['Wat gebeurt er als je op F drukt?', 'What happens when you press F?']),
      set('hero', 'ammo', ['Een laser is netjes. Wat wil jij schieten?', 'A laser is neat. What do you want to shoot?'], (ammo) => ammo !== 'laser'),
      { tip: 1, ...set('press', 'wait', ['Eindeloos schieten is te makkelijk. Laat de speler wachten: een halve of hele seconde.', 'Endless shooting is too easy. Let the player wait: half a second or a whole one.'], (wait) => wait > 0) },
      set('door', 'shot', ['Deze deur gaat nu nooit open. Vink aan: "Als de speler erop schiet".', 'This door never opens now. Tick: "When the player shoots it".'], (shot) => shot),
      test('Schieten doe je met F. Ook op de deur!', 'You shoot with F. At the door too!'),
      put('press', ['Nog een kracht. Daar is een tweede toets voor nodig.', 'Another power. That needs a second key.'], ['Klik naast de eerste.', 'Click next to the first one.'], [5, 2, 1, 1]),
      set('press', 'key', ['Kies voor deze een andere Toets, zoals G.', 'Choose another Key for this one, like G.'], (key) => key !== 'F'),
      then('press', 'fly', 'hero', ['Deze tweede toets laat je vliegen.', 'This second key lets you fly.'], null, null),
      put('heart', ['Wie kan vliegen, verdient iets dat hoog ligt.', 'Whoever can fly deserves something up high.'], ['Klik hoog in de lucht.', 'Click high in the air.'], [7, 1, 1, 1]),
      info(['hero'], 'Het blok "Doe iets met de speler" kan nog veel meer: een duw, hoger springen, sneller lopen, groter of kleiner worden, of ineens ergens anders staan.', 'The block "Do something to the player" can do much more: a push, jumping higher, walking faster, getting bigger or smaller, or suddenly being somewhere else.'),
      test('Je hebt nu twee krachten!', 'You have two powers now!'),
    ],
  };
  const think = {
    id: 'denken', name: ['Blokken die denken', 'Blocks that think'], about: ['Zelf draadjes trekken, met En, Of, Niet, Toeval en Geheugen.', 'Running wires yourself, with And, Or, Not, Chance and Memory.'],
    make: side(['Even Nadenken', 'Think Twice'], (tools) => { floor(tools); tools.add('wall', 11, 0, { h: 7, ...BRICK }); tools.add('door', 11, 7, { h: 2, touch: false }); tools.add('wall', 6, 6, { w: 3, ...BRICK }); }),
    steps: [
      put('button', ['Deze deur gaat pas open met twee knoppen.', 'This door only opens with two buttons.'], ['Klik op de grond.', 'Click on the ground.'], [4, 8, 1, 1]),
      set('button', 'mode', ['Zet Hoe op "Blijft ingedrukt". Dan kun je doorlopen naar de tweede.', 'Set How to "Stays pressed". Then you can walk on to the second one.'], (mode) => mode === 'once'),
      put('button', ['Nu de tweede knop.', 'Now the second button.'], ['Klik boven op de plank.', 'Click on top of the ledge.'], [7, 5, 1, 1]),
      put('and', ['En is pas aan als alles wat eraan vastzit aan is.', 'And is only on when everything connected to it is on.'], ['Klik in de lucht, boven de plank.', 'Click in the air, above the ledge.'], [7, 2, 1, 1]),
      wire('button', 'and', ['Beide knoppen moeten aan En vastzitten.', 'Both buttons have to be connected to And.'], 2),
      then('and', 'open', 'door', ['Allebei de knoppen aan, en dan…', 'Both buttons on, and then…'], ['Klik op de deur.', 'Click the door.'], [11, 7, 1, 2]),
      test('Eén knop is nu niet genoeg. Met de T-toets zie je de stroom lopen.', 'One button is not enough now. With the T key you see the power flow.'),
      put('random', ['Toeval geeft soms stroom door, en soms niet. Net een dobbelsteen.', 'Chance sometimes passes the power on, and sometimes not. Like a dice.'], ['Klik links in de lucht.', 'Click on the left, in the air.'], [3, 3, 1, 1]),
      wire('button', 'random', ['De onderste knop gaat dobbelen.', 'The lower button is going to roll the dice.']),
      then('random', 'pay', 'pay', ['Heb je geluk, dan…', 'When you are lucky, then…']),
      info(['or', 'not', 'memory', 'counter'], 'Nog vier denkers. Of: één ding aan is genoeg. Niet: draait het om. Geheugen: onthoudt dat iets aan ging. Teller: gaat aan als iets vaak genoeg gebeurd is. Je kunt ze allemaal aan elkaar knopen.', 'Four more thinkers. Or: one thing on is enough. Not: turns it around. Memory: remembers that something turned on. Counter: turns on when something happened often enough. You can connect all of them to each other.'),
      test('Heb jij geluk vandaag?', 'Is it your lucky day?'),
    ],
  };
  const boss = {
    id: 'baas', name: ['Vastmaken en een eindbaas', 'Attaching, and a boss'], about: ['Stekels op een lift, een baas met een kanon, en een huisdier.', 'Spikes on a lift, a boss with a cannon, and a pet.'],
    make: side(['De Eindbaas', 'The Boss'], floor, { lives: 5 }),
    steps: [
      put('lift', ['Alles wat beweegt, kan iets anders meenemen.', 'Everything that moves can take something else along.'], ['Klik in de lucht.', 'Click in the air.'], [4, 6, 3, 1]),
      put('spikes', ['Zet er iets gemeens op.', 'Put something mean on it.'], ['Klik boven op de lift.', 'Click on top of the lift.'], [5, 5, 1, 1]),
      then('lift', 'vast', 'spikes', ['Nu blijven ze nog hangen als de lift vertrekt.', 'Right now they stay behind when the lift leaves.'], ['Klik op de stekels.', 'Click the spikes.'], [5, 5, 1, 1]),
      test('Nu gaan de stekels mee met de lift.', 'Now the spikes go along with the lift.'),
      put('enemy', ['Tijd voor een eindbaas.', 'Time for a boss.'], ['Klik op de grond, vóór de vlag.', 'Click on the ground, before the flag.'], [11, 8, 1, 1]),
      set('enemy', 'look', ['Maak er een robot of een spook van.', 'Make it a robot or a ghost.'], (look) => look !== 'slime'),
      set('enemy', 'health', ['Een baas geeft niet zomaar op. Geef hem 3 levens.', 'A boss does not give up easily. Give it 3 health.'], (health) => health > 1),
      set('enemy', 'hits', ['Op zijn hoofd springen is te makkelijk voor een baas. Zet "Als hij je aanraakt" op "Een gevecht om de beurt".', 'A jump on its head is too easy for a boss. Set "When it touches you" to "A fight in turns".'], (hits) => hits === 'fight'),
      info(['fight'], 'Bij een gevecht kies je zelf of je mag wegrennen, en wat verliezen kost. En met "Als dit gebeurt, dan…" laat je iets anders gebeuren als de speler wint, verliest of wegrent. Zo gaat bij winnen een deur open, en lacht de baas je uit als je vlucht.', 'With a fight you choose if you can run away, and what losing costs. And with "When this happens, then…" something else happens when the player wins, loses or runs away. So winning opens a door, and the boss laughs at you when you flee.'),
      put('turret', ['En een kanon.', 'And a cannon.'], ['Klik vlak boven de baas.', 'Click just above the boss.'], [11, 7, 1, 1]),
      then('enemy', 'vast', 'turret', ['Het kanon hoort bij de baas. Is de baas weg, dan het kanon ook.', 'The cannon belongs to the boss. When the boss is gone, so is the cannon.'], ['Klik op het kanon.', 'Click the cannon.'], [11, 7, 1, 1]),
      then('enemy', 'win', 'win', ['Nu het mooiste moment. Is de baas verslagen, dan…', 'Now the best moment. When the boss is beaten, then…']),
      put('decor', ['Jij krijgt ook hulp: een huisdier.', 'You get some help too: a pet.'], ['Klik boven de speler.', 'Click above the player.'], [1, 5, 2, 2]),
      set('decor', 'icon', ['Een boom als huisdier is raar. Kies een dier, of iets dat nog raarder is.', 'A tree is a strange pet. Choose an animal, or something even stranger.'], (icon) => icon !== 'd1'),
      then('start', 'vast', 'decor', ['Wat aan Start vastzit, beweegt met de speler mee.', 'What is attached to Start moves along with the player.'], ['Klik op je huisdier.', 'Click your pet.'], [1, 5, 2, 2]),
      info([], 'Handig om te weten: bijna alles kun je onzichtbaar maken, met "Zichtbaar" bij Meer instellingen. Zo maak je bijvoorbeeld een onzichtbare muur of een geheime knop.', 'Good to know: you can make almost everything invisible, with "Visible" at More settings. That is how you make an invisible wall or a secret button.'),
      test('Raak je baas aan, en win het gevecht!', 'Touch your boss, and win the fight!'),
    ],
  };
  const towers = {
    id: 'torens', name: ['Toren verdedigen', 'Tower defence'], about: ['Een golf vijanden op een route, bouwplekken en een taart.', 'A wave of enemies on a route, places to build and a cake.'],
    make: () => make({ name: ['Blijf Van Die Taart Af', 'Leave That Cake Alone'], control: 'mouse', camera: 'whole', sky: 'grass', lives: 0, w: 18, h: 11 }, ({ add }) => {
      for (const [x, y, w, h] of [[0, 3, 9, 1], [8, 3, 1, 5], [8, 7, 8, 1]]) add('road', x, y, { w, h, color: '#c9a86a' });
      add('start', 17, 10);
    }),
    steps: [
      put('base', ['Hier draait het om.', 'This is what it is all about.'], ['Klik aan het eind van de weg.', 'Click at the end of the road.'], [15, 6, 2, 2]),
      set('base', 'health', ['Deze taart kan veel te veel hebben, dan is er niks aan. Geef hem 3 levens.', 'This cake can take far too much, and that is no fun. Give it 3 health.'], (health) => health <= 5),
      put('spawner', ['Dit blok maakt een hele rij vijanden.', 'This block makes a whole row of enemies.'], ['Klik aan het begin van de weg.', 'Click at the beginning of the road.'], [0, 3, 1, 1]),
      set('spawner', 'act', ['Ze moeten over de weg lopen: kies bij "Wat ze doen" voor "Volgt een route".', 'They have to follow the road: at "What they do" choose "Follows a route".'], (act) => act === 'path'),
      route('spawner', ['Nu de route zelf. Daar komen Punten van een route van.', 'Now the route itself. It is made of Points of a route.'], [[0, 3], [8, 3], [8, 7], [15, 7]]),
      put('spot', ['Hier kan de speler een toren bouwen.', 'The player can build a tower here.'], ['Klik naast de weg.', 'Click next to the road.'], [6, 5, 1, 1]),
      put('spot', ['Nog een plek.', 'One more place.'], ['Klik op een andere plek naast de weg.', 'Click another place next to the road.'], [10, 5, 1, 1]),
      game('money', ['Torens kosten munten. Geef de speler er 50, bij "Munten aan het begin".', 'Towers cost coins. Give the player 50, at "Coins at the start".'], (money) => money >= 20),
      put('button', ['Een knop om te beginnen.', 'A button to begin.'], ['Klik linksonder.', 'Click at the bottom left.'], [1, 8, 3, 2]),
      wire('button', 'spawner', ['Zonder draadje komen de vijanden meteen. Met een draadje wachten ze op de knop.', 'Without a wire the enemies come right away. With a wire they wait for the button.']),
      put('empty', ['Wanneer heb je gewonnen? Als alle vijanden weg zijn…', 'When do you win? When all enemies are gone…'], ['Klik ergens bovenin.', 'Click somewhere at the top.'], [11, 1, 1, 1]),
      put('and', ['…én er geen nieuwe meer komen. Aan het begin zijn er namelijk ook geen vijanden!', '…and no new ones are coming. Because at the beginning there are no enemies either!'], ['Klik ernaast.', 'Click next to it.'], [13, 1, 1, 1]),
      wire('empty', 'and', ['En moet weten wanneer alle vijanden weg zijn.', 'And has to know when no enemies are left.']),
      wire('spawner', 'and', ['En ook de Vijandenmaker. Die gaat aan als iedereen eruit is.', 'And the Enemy maker too. It turns on when everybody is out.']),
      then('and', 'win', 'win', ['Allebei waar? Dan…', 'Both true? Then…']),
      info(['timer'], 'Goed om te weten: voor nog een golf gebruik je een tweede vijandenmaker, met een Wekker ertussen.', 'Good to know: for another wave you use a second enemy maker, with a Timer in between.'),
      test('De vijanden komen pas als je op de knop drukt. Eerst bouwen dus!', 'The enemies only come when you press the button. So build first!'),
    ],
  };

  const levels = [
    { id: 'beginner', name: ['Beginner', 'Beginner'], about: ['Je leert neerzetten, veranderen en proberen.', 'You learn to place, change and try things.'], lessons: [first, yours, course] },
    { id: 'bouwer', name: ['Bouwer', 'Builder'], about: ['Dingen laten gebeuren, en andere soorten games.', 'Making things happen, and other kinds of games.'], lessons: [treasure, surprise, story, race, wreck, artist, change] },
    { id: 'uitvinder', name: ['Uitvinder', 'Inventor'], about: ['Eigen toetsen, blokken die denken, een baas en golven.', 'Your own keys, blocks that think, a boss and waves.'], lessons: [keys, think, boss, towers] },
  ];
  return { levels, lessons: levels.flatMap(({ lessons }) => lessons) };
})();
