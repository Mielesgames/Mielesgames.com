// Stunts: when the right friends of js/vrienden.js are on the street of the homepage together, they do something to the site
// itself. js/vrienden.js loads this and lends its tools.
//
//   flurps       Mielesgames, Pejoe and Bart break open the language menu and tape a new language on it (js/flurps.js)
//   memes        Max and Tomsom improve the sign
//   koekjes      Pejoe makes a cookie banner, and Super Gerit takes that literally
//   zwaartekracht  Mielesgames and Max find a switch
//   and the ones of js/streken.js
//
// In the console: mieles.stunt('flurps').
// To add one: an entry in STUNTS. cast is who has to be there; act gets them in that order. The act of the first one is the
// generator, the others are puppets: goal is a place to walk to, order is a pose (a function of the time).
window.Stunts = function ({ home, building, road, walkers, say, size, begin, during, idle, walkTo, walking, land, snap, hold, shake, isInside, clamp, mix, pick, width, put, pose, puppet, idOf, summon, speler, gerit, isEmpty, monster }) {
  const { unlock, toast, both, load } = window.Eggs;
  const canPopover = 'showPopover' in HTMLElement.prototype;
  const BLOCKY = { rightArm: 172, leftArm: -172, rightLeg: 4, leftLeg: -4 };
  const cheer = (time) => pose('win', 'juichen', time);
  const laugh = (time) => ({ body: Math.sin(time * 14) * 3 - 5, head: -16 + Math.sin(time * 17) * 7, rightArm: -38, leftArm: -30 });

  // One of them says something. lead is the one whose act this is, he waits for it
  function* line(lead, cast, one, words, seconds = 2.2, draw) {
    for (const other of cast) if (other !== one) other.talk = 0;
    say(one, words, seconds);
    if (draw) yield* during(seconds + 0.1, draw);
    else yield* idle(lead, seconds + 0.1);
  }
  // Everybody to his place. The first one of the cast is the lead
  function* gather(cast, places) {
    const [lead, ...rest] = cast;
    rest.forEach((one, i) => { one.goal = places[i + 1]; });
    yield* walkTo(lead, places[0], 150);
    for (let time = 0; rest.some((one) => one.goal !== null) && time < 9; time += yield) lead.pose = Avatar.move(lead.person.avatar, 'idle', time / 2.6);
  }

  // The street in front of everything, also in front of an open window. The walkers move to a layer on top
  let front = null;
  function frontStage() {
    const stage = document.createElement('div');
    stage.className = 'stunt-stage';
    stage.popover = 'manual';
    stage.setAttribute('aria-hidden', 'true');
    stage.innerHTML = '<div class="walkers"></div>';
    document.body.append(stage);
    const street = stage.firstChild;
    const follow = () => {
      const ground = road.getBoundingClientRect();
      Object.assign(street.style, { left: `${ground.left}px`, top: `${ground.bottom}px`, width: `${ground.width}px` });
    };
    follow();
    front = {
      follow,
      street,
      // Again on top, after another window has opened
      up(cast) {
        for (const one of cast) street.append(one.el);
        if (stage.matches(':popover-open')) stage.hidePopover();
        stage.showPopover();
      },
      down(cast) {
        for (const one of cast) if (walkers.includes(one)) road.append(one.el);
        stage.remove();
        front = null;
      },
    };
    return front;
  }

  // Every time another language of js/flurps.js: name, and what Mielesgames, Pejoe and Bart say. The last one is Pejoe
  const SIGN = ['Dan maak ik het bordje. Iets moois.', 'Then I will make the sign. Something beautiful.'];
  const NEWS = {
    flurps: ['Flurps', ['Dat taalmenu. Maar twee talen.', 'That language menu. Only two languages.'], ['Ik heb er een gemaakt. In vijf minuten.', 'I made one. In five minutes.'], SIGN, ['Blub! Dat is Flurps voor hoi. :3', 'Blub! That is Flurps for hi. :3']],
    flurps2: ['Flurps 2', ['Dat taalmenu. Er is nog plek.', 'That language menu. There is room left.'], ['Flurps 2. Nu met meer flurps.', 'Flurps 2. Now with more flurps.'], ['Dus ik schrijf er een 2 achter. Kunst.', 'So I write a 2 behind it. Art.'], ['Blublub! Dat is Flurps 2 voor hoi. :3', 'Blublub! That is Flurps 2 for hi. :3']],
    ur: ['Ur', ['Het taalmenu. Max wil ook een taal.', 'The language menu. Max wants a language too.'], ['Ur. Het woordenboek is één bladzijde.', 'Ur. The dictionary is one page.'], ['Twee letters. Eindelijk een kort bordje.', 'Two letters. Finally a short sign.'], ['Ur! Dat is Ur voor hoi. En voor doei.', 'Ur! That is Ur for hi. And for bye.']],
    uwu: ['UwU', ['Het taalmenu. Wat missen we nog?', 'The language menu. What is still missing?'], ['UwU. Die spreek ik al jaren.', 'UwU. I have been fluent for years.'], ['Ik maak dat bordje. Maar niet van harte.', 'I will make that sign. But not happily.'], ['Het staat ewop! UwU', 'It is on thewe! UwU']],
    tok: ['Tok', ['Het taalmenu. De kip klaagt. Ze kan niks lezen.', 'The language menu. The chicken complains. She cannot read a thing.'], ['Tok. Ik heb het getest op een echte kip.', 'Tok. I tested it on a real chicken.'], ['En? Wat vond ze?', 'And? What did she think?'], ['Tok! Dat is Tok voor alles.', 'Bawk! That is Tok for everything.']],
  };

  const STUNTS = {
    flurps: {
      cast: ['mieles', 'pejoe', 'bart'],
      isDone: () => Boolean(window.Flurps && !window.Flurps.next()), // every language is on the menu
      isPossible: () => canPopover && !document.querySelector(':popover-open') && Boolean(document.querySelector('.language-choice')),
      * act(m, p, b) {
        const cast = [m, p, b];
        const next = window.Flurps?.next() || 'flurps'; // all of them already? Then the first one again
        const [name, needed, made, sign, hello] = NEWS[next];
        const isPhone = innerWidth <= 700;
        const menu = document.getElementById(isPhone ? 'menu' : 'language');
        const button = document.querySelector(isPhone ? '.menu-button' : '.language-button');
        const list = document.querySelector('.language-choice');
        // A place on the screen, as a place on the street
        const place = (el) => {
          const box = el.getBoundingClientRect();
          const ground = road.getBoundingClientRect();
          return { left: box.left - ground.left, right: box.right - ground.left, low: ground.bottom - box.bottom, high: ground.bottom - box.top };
        };
        const spot = place(button);
        const x = clamp((spot.left + spot.right) / 2, 60, width() - 60);
        const side = x > width() / 2 ? -1 : 1;
        const step = Math.min(120, width() * 0.27);
        yield* gather(cast, [x, clamp(x + side * step, 45, width() - 45), clamp(x + side * step * 2, 45, width() - 45)]);
        [m.dir, p.dir, b.dir] = [side, -side, -side];

        yield* line(m, cast, m, needed, 2.4);
        yield* line(m, cast, p, made, 2.4);
        yield* line(m, cast, b, sign, 2.4);

        const paper = put(name, 'flurps-paper stunt-paper');
        const showPaper = (px, up, turn = 0, scale = 1) => { paper.style.transform = `translate(${px}px, ${-up}px) translate(-50%, 50%) rotate(${turn}deg) scale(${scale})`; };
        const inHands = () => [b.x, b.lane + 290 * size()];
        b.order = (time) => ({ rightArm: -110 + snap(time, 0.07) * 40, leftArm: -100 + snap(time, 0.07, 1) * 40, head: 8 });
        yield* during(1.6, (t, time) => {
          showPaper(...inHands(), snap(time, 0.08) * 14, Math.max(0.01, t));
          m.pose = Avatar.move(m.person.avatar, 'idle', time / 2.6);
        });
        b.order = () => ({ rightArm: 165, leftArm: -165 });
        showPaper(...inHands());
        yield* line(m, cast, m, ['Is dat... tape?', 'Is that... tape?'], 1.7);
        yield* line(m, cast, b, ['Mijn goede stiften waren op.', 'I was out of good markers.'], 2);
        b.talk = 0;

        // Up the wall, the way he always does it
        const stage = frontStage();
        stage.up(cast);
        stage.street.append(paper);
        const reach = 262 * size(); // from his feet to his hands
        const top = Math.max(0, spot.low - m.lane - reach);
        yield* during(clamp(top / 260, 0.6, 2.6), (t, time) => {
          stage.follow();
          const hop = Math.floor(t * 6) / 6;
          const inside = (t * 6) % 1;
          m.lift = Math.min(top, top * (hop + (1 / 6) * Math.sin(inside * Math.PI * 0.5)));
          m.pose = { ...BLOCKY, wide: Math.floor(time / 0.2) % 2 ? 1 : 0.38 };
        });
        m.lift = top;
        yield* during(0.5, (t, time) => { m.pose = { ...BLOCKY, rightArm: 172 + Math.sin(time * 40) * 18 }; }); // stuck
        window.Flurps?.peel(next); // asked for in the console, and it was there already
        if (!menu.matches(':popover-open')) menu.showPopover();
        stage.up(cast);
        shake();
        menu.classList.add('stunt-crooked');

        // He hangs on the window, next to the languages
        const window2 = place(list);
        const from = [m.x, m.lift];
        const hang = [clamp(window2.right - 40, 50, width() - 50), Math.max(0, window2.low - m.lane - reach - (isPhone ? 10 : 44))];
        yield* during(0.5, (t) => {
          m.x = mix(from[0], hang[0], t);
          m.lift = mix(from[1], hang[1], t) + 50 * 4 * t * (1 - t);
          m.pose = { ...BLOCKY, spin: 360 * t };
        });
        const hanging = (t, time) => {
          stage.follow();
          m.pose = { ...BLOCKY, rightLeg: Math.sin(time * 5) * 20, leftLeg: Math.sin(time * 5 + 1) * 20, body: Math.sin(time * 2.5) * 4 };
        };
        yield* line(m, cast, m, ['Gooi!', 'Throw it!'], 1.1, hanging);
        b.order = () => ({ rightArm: -150, leftArm: 20 });
        const start = inHands();
        const target = [(window2.left + window2.right) / 2, window2.low - (isPhone ? -24 : 34)];
        yield* during(0.7, (t, time) => {
          hanging(t, time);
          showPaper(mix(start[0], target[0], t), mix(start[1], target[1], t) + 60 * 4 * t * (1 - t), -720 * t);
        });
        paper.remove();
        b.order = null;
        // From here on it is real
        (window.Flurps ? Promise.resolve() : load('/js/flurps.js')).then(() => window.Flurps.find(next)).catch(() => {});
        shake();
        yield* line(m, cast, m, ['*PLAK*', '*SMACK*'], 1.3, (t, time) => {
          hanging(t, time);
          m.pose.rightArm = 172 - Math.max(0, Math.sin(time * 14)) * 50;
        });
        yield* line(m, cast, p, ['Hij hangt scheef.', 'It is crooked.'], 1.7, hanging);
        yield* line(m, cast, m, ['Dan is het goed.', 'Then it is right.'], 1.6, hanging);

        // And down
        m.talk = 0;
        const high = m.lift;
        yield* during(Math.max(0.4, Math.sqrt(high) * 0.03), (t, time) => {
          m.lift = high * (1 - t * t);
          m.pose = { rightArm: 160 + snap(time, 0.05) * 14, leftArm: -160 + snap(time, 0.05, 1) * 14 };
        });
        m.lift = 0;
        shake();
        yield* land(m);
        p.order = cheer;
        b.order = cheer;
        say(p, hello, 2.6);
        yield* during(2.8, (t, time) => { m.pose = cheer(time); });
        p.order = null;
        b.order = null;
        // The visitor can choose it now. It does not close while the mouse is on it
        yield* during(3, (t, time) => {
          stage.follow();
          m.pose = Avatar.move(m.person.avatar, 'idle', time / 2.6);
        });
        menu.classList.remove('stunt-crooked');
        if (menu.matches(':popover-open') && !menu.matches(':hover')) menu.hidePopover();
        stage.down(cast);
        toast('🗯️', both([`Nieuwe taal: ${name}`, `New language: ${name}`]), both(['Hij zit nu met plakband op het taalmenu.', 'It is taped on the language menu now.']));
      },
    },

    memes: {
      cast: ['max', 'tomsom'],
      isDone: () => Boolean(window.Memes), // it is a setting now, so nobody else changes it
      isPossible: () => !building.querySelector('.sign').matches('.held') && !building.querySelector('.stunt-memes'),
      * act(m, t0) {
        const cast = [m, t0];
        const title = building.querySelector('.sign h1');
        const ground = road.getBoundingClientRect();
        const box = title.getBoundingClientRect();
        const middle = clamp(box.left + box.width * 0.28 - ground.left, 90, width() - 90);
        yield* gather(cast, [clamp(middle - 60, 50, width() - 50), clamp(middle + 60, 50, width() - 50)]);
        [m.dir, t0.dir] = [1, -1];
        yield* line(m, cast, m, ['Zie je dat bord?', 'See that sign?']);
        yield* line(m, cast, t0, ['Er staat bijna "memes".', 'It almost says "memes".']);
        yield* line(m, cast, m, ['Bijna is niet goed genoeg.', 'Almost is not good enough.']);
        const paper = put('Memes', 'stunt-paper stunt-memes-paper');
        const goal = [box.left + box.width * 0.28 - ground.left, ground.bottom - (box.top + box.bottom) / 2];
        yield* during(0.9, (t, time) => {
          const [x, up] = [m.x + 30, m.lane + 270 * size()];
          paper.style.transform = `translate(${x}px, ${-up}px) translate(-50%, 50%) rotate(${snap(time, 0.06) * 12}deg) scale(${Math.max(0.01, t)})`;
          m.pose = { rightArm: -160, leftArm: -150 };
        });
        t0.order = (time) => ({ rightArm: 150 + Math.sin(time * 14) * 20, leftArm: -150 });
        yield* during(0.8, (t) => {
          const [x, up] = [m.x + 30, m.lane + 270 * size()];
          paper.style.transform = `translate(${mix(x, goal[0], t)}px, ${-(mix(up, goal[1], t) + 90 * 4 * t * (1 - t))}px) translate(-50%, 50%) rotate(${1080 * t}deg)`;
          m.pose = { rightArm: -160 + 120 * t, leftArm: -20 };
        });
        paper.remove();
        title.innerHTML = '<span class="stunt-memes">Memes</span>games';
        shake();
        // It stays there, and it is a setting now
        (window.Memes ? Promise.resolve() : load('/js/memes.js')).then(() => window.Memes.find()).catch(() => {});
        toast('🪧', 'Memesgames', both(['Dat bord blijft zo. Terugzetten kan in het taalmenu.', 'The sign stays like this. You can change it back in the language menu.']));
        t0.order = laugh;
        const owner = walkers.find((one) => idOf(one.person) === 'mieles' && !one.act && isInside(one));
        yield* line(m, cast, t0, ['Zes sterren. Zeven.', 'Six stars. Seven.'], 2.2, (t, time) => { m.pose = laugh(time); });
        if (owner) {
          say(owner, ['MIJN BORD.', 'MY SIGN.'], 2.4);
          owner.wait = 2.6;
          yield* idle(m, 2.2);
        }
        yield* line(m, cast, m, ['Memesgames. Ur.', 'Memesgames. Ur.'], 2.2, (t, time) => { m.pose = laugh(time); });
      },
    },

    koekjes: {
      cast: ['gerit', 'pejoe'],
      isPossible: () => !document.querySelector('.stunt-banner'),
      * act(g, p) {
        const cast = [g, p];
        const middle = clamp(g.x, 130, width() - 130);
        yield* gather(cast, [middle - 60, middle + 60]);
        [g.dir, p.dir] = [1, -1];
        yield* line(g, cast, p, ['Elke echte website heeft een cookiemelding.', 'Every real website has a cookie banner.'], 2.6);
        yield* line(g, cast, g, ['KOEKJESmelding?', 'COOKIES? A banner?'], 1.8);
        p.order = (time) => ({ rightArm: -74 + snap(time, 0.09) * 9, leftArm: -70 + snap(time, 0.09, 1) * 9, head: 8 });
        yield* line(g, cast, p, ['Even programmeren...', 'Let me program that...'], 1.8);
        p.order = null;

        let answer = null;
        const banner = document.createElement('div');
        banner.className = 'stunt-banner';
        const fill = (text, options) => {
          banner.innerHTML = `<p>🍪 ${both(text)}</p>`;
          for (const [value, words] of options) {
            const choice = document.createElement('button');
            choice.type = 'button';
            choice.innerHTML = both(words);
            choice.addEventListener('click', () => { answer = value; });
            banner.append(choice);
          }
        };
        fill(['Deze site gebruikt geen cookies. Super Gerit wel. Mag hij er een?', 'This site uses no cookies. Super Gerit does. Can he have one?'], [['ja', ['Alle koekjes accepteren', 'Accept all cookies']], ['nee', ['Weigeren', 'Refuse']]]);
        document.body.append(banner);
        const waiting = function* (seconds) {
          for (let time = 0; !answer && time < seconds; time += yield) g.pose = { ...Avatar.move(g.person.avatar, 'idle', time / 2.6), y: -Math.abs(Math.sin(time * 6)) * 6 };
        };
        yield* waiting(14);
        if (answer === 'nee') {
          answer = null;
          banner.hidden = true;
          yield* gerit.furious(g, [['WEIGEREN?!', 'REFUSE?!']]);
          gerit.calm(g);
          yield* line(g, cast, p, ['Ik pas de knoppen even aan.', 'Let me fix those buttons.'], 1.8);
          fill(['Weet je het zeker? Hij kijkt je aan.', 'Are you sure? He is looking at you.'], [['ja', ['Koekje geven', 'Give a cookie']], ['ja', ['Ook koekje geven', 'Also give a cookie']]]);
          banner.hidden = false;
          yield* waiting(14);
        }
        banner.remove();
        if (answer) {
          for (let i = 0; i < 3; i++) {
            const cookie = gerit.bake();
            cookie.at(g.x + (i - 1) * 60, home.clientHeight * 0.7);
            yield* gerit.eat(g, cookie);
          }
          yield* line(g, cast, g, ['Beste. Website. Ooit.', 'Best. Website. Ever.'], 2.4, (t, time) => { g.pose = cheer(time); });
        } else {
          yield* line(g, cast, g, ['Geen antwoord is ook ja.', 'No answer is also a yes.'], 2.2);
          yield* gerit.eat(g, yield* gerit.serve(g));
        }
        yield* line(g, cast, p, ['Volledig volgens de regels. UwU', 'Fully compliant. UwU'], 2.2);
      },
    },

    zwaartekracht: {
      cast: ['mieles', 'max'],
      isPossible: () => !building.querySelector('.held, .crooked'),
      * act(m, x) {
        const cast = [m, x];
        const middle = clamp(m.x, 130, width() - 130);
        yield* gather(cast, [middle - 55, middle + 55]);
        [m.dir, x.dir] = [1, -1];
        yield* line(m, cast, m, ['Ik heb een knop gevonden.', 'I found a switch.']);
        yield* line(m, cast, x, ['Wat staat erop?', 'What does it say?']);
        yield* line(m, cast, m, ['"Zwaartekracht. Niet uitzetten."', '"Gravity. Do not turn off."']);
        yield* line(m, cast, x, ['Zet uit.', 'Turn it off.'], 1.4);
        shake();
        // Everything that is not nailed down
        const things = [...building.querySelectorAll('.sign, .windows li a, .now-playing, .about-me, .sans')].map((el, i) => ({ ...hold(el), i }));
        const others = walkers.filter((one) => !cast.includes(one) && !one.act && one.going === 'walk' && isInside(one));
        for (const one of others) begin(one, puppet(one));
        const everybody = [...cast, ...others];
        const high = Math.min(300, home.clientHeight * 0.32);
        const swim = (one, time, i) => { one.lift = high * Math.min(1, time / 2.6) * (0.7 + 0.3 * Math.sin(time * 1.3 + i * 2)); };
        const drawn = (i) => (time) => ({ spin: time * (i % 2 ? 40 : -34), rightArm: 90 + Math.sin(time * 3) * 40, leftArm: -90 + Math.sin(time * 3 + 1) * 40, rightLeg: 24, leftLeg: -20 });
        everybody.forEach((one, i) => { if (one !== m) one.order = drawn(i); });
        const float = (time) => {
          const s = Math.min(1, time / 2.4);
          for (const { i, x: tx, up, at } of things) at(tx + Math.sin(time * 0.9 + i * 1.7) * 26 * s, up + (46 + Math.sin(time * 1.4 + i * 2.3) * 24) * s, Math.sin(time * 0.8 + i) * 13 * s);
          everybody.forEach((one, i) => swim(one, time, i));
          m.pose = drawn(0)(time);
        };
        let clock = 0;
        const talkFloating = function* (one, words, seconds) {
          const start = clock;
          yield* line(m, cast, one, words, seconds, (t, time) => {
            clock = start + time;
            float(clock);
          });
        };
        yield* talkFloating(x, ['Oh. Alles was dus niet vastgemaakt.', 'Oh. So nothing was fastened.'], 3);
        yield* talkFloating(m, ['Dit is de beste bug ooit.', 'This is the best bug ever.'], 2.6);
        yield* talkFloating(x, ['Hoe gaat hij weer aan?', 'How do we turn it back on?'], 2.2);
        yield* talkFloating(m, ['De knop zweeft ook.', 'The switch is floating too.'], 2.4);
        // And on
        const lifts = everybody.map((one) => one.lift);
        const last = clock;
        everybody.forEach((one) => { if (one !== m) one.order = (time) => ({ rightArm: 160 + snap(time, 0.05) * 14, leftArm: -160 + snap(time, 0.05, 1) * 14 }); });
        yield* during(0.4, (t) => {
          const s = 1 - t * t;
          for (const { i, x: tx, up, at } of things) at(tx + Math.sin(last * 0.9 + i * 1.7) * 26 * s, up + (46 + Math.sin(last * 1.4 + i * 2.3) * 24) * s, Math.sin(last * 0.8 + i) * 13 * s);
          everybody.forEach((one, i) => { one.lift = lifts[i] * s; });
          m.pose = { rightArm: 160, leftArm: -160 };
        });
        for (const thing of things) thing.drop();
        for (const one of everybody) one.lift = 0;
        shake();
        everybody.forEach((one) => { if (one !== m) one.order = (time) => pose('death', 'pannenkoek', Math.min(1, 0.3 + time)); });
        yield* during(1.3, (t) => { m.pose = pose('death', 'pannenkoek', Math.min(1, 0.3 + t)); });
        for (const one of everybody) if (one !== m) one.order = null;
        for (const one of others) one.isDone = true;
        yield* land(m);
        yield* line(m, cast, x, ['Nog een keer?', 'Again?'], 1.6);
        yield* line(m, cast, m, ['Tuurlijk. Volgende week.', 'Of course. Next week.'], 2);
      },
    },
  };

  // To put back what an act changed, also when it goes wrong halfway
  const undo = [];
  const later = (fn) => { undo.push(fn); };
  const putBack = () => { while (undo.length) undo.pop()(); };
  Object.assign(STUNTS, window.Streken?.({ home, building, road, walkers, say, begin, during, idle, land, snap, shake, isInside, clamp, mix, pick, width, size, put, pose, puppet, line, gather, frontStage, cheer, laugh, BLOCKY, later }));

  // ---------- when ----------
  const MONSTER = 0.15; // Tomsom walks by in the middle of it, with something behind him: see kast in js/vrienden.js
  const PAUSE = 180000; // milliseconds between two of them, when nobody asked for one
  let over = -Infinity;
  const CHANCE = 0.55;
  const tried = new Set(); // every stunt gets one chance per visit
  let running = null;
  let wanted = null; // {id, until}: these friends wait for each other
  const find = (id) => walkers.find((w) => idOf(w.person) === id && !w.away);

  function* leading(id, cast) {
    const [lead, ...rest] = cast;
    const { dir } = lead;
    yield* during(0.1, () => {}); // the others are ready then
    for (let time = 0; time < 1.8 && window.Wereld?.isCentered() === false; time += yield) lead.pose = Avatar.move(lead.person.avatar, 'idle', time / 2.6);
    try {
      yield* STUNTS[id].act(...cast);
    } finally {
      putBack();
      for (const one of rest) one.isDone = true;
      lead.dir = dir;
      running = null;
      over = performance.now();
      window.Wereld?.lock(false);
    }
  }

  function start(id, cast) {
    running = { id, lead: cast[0] };
    window.Wereld?.center(); // leading() waits until the camera is there
    window.Wereld?.lock(true);
    wanted = null;
    for (const one of cast) one.plan = null;
    for (const one of cast.slice(1)) begin(one, puppet(one, 90));
    begin(cast[0], leading(id, cast));
    if (!STUNTS[id].cast.includes('tomsom') && Math.random() < MONSTER) setTimeout(() => { if (running?.id === id) monster(); }, 6000);
  }

  function want(id) {
    wanted = { id, until: performance.now() + 45000 };
    if (window.Wereld?.isCentered() === false) window.Wereld.notice(['Verborgen event! Kom kijken, het begint zo.', 'Hidden event! Come and look, it is about to start.']);
    window.Wereld?.center(); // they need the whole screen
    tried.add(id);
    summon(STUNTS[id].cast, () => wanted?.id === id && performance.now() < wanted.until);
  }

  window.mieles.stunt = (id) => {
    unlock('console');
    if (!Object.hasOwn(STUNTS, id || '')) return Object.keys(STUNTS).join(', ');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return '🧘';
    if (running) return '⏳';
    if (id === 'memes') window.Memes?.set(false); // otherwise there is nothing to improve
    want(id);
    return '🎬';
  };

  return {
    isOn: () => Boolean(running || wanted),
    // True: this one has no time for anything else
    isWanted: (person) => Boolean(wanted && STUNTS[wanted.id].cast.includes(idOf(person))),
    // Every frame, for everybody on the street
    check(w) {
      if (running) {
        if (!running.lead.act) { // it went wrong
          running = null;
          putBack();
          window.Wereld?.lock(false);
          front?.down(walkers.filter((one) => one.el.closest('.stunt-stage')));
          document.querySelector('.stunt-crooked')?.classList.remove('stunt-crooked');
        }
        else return false;
      }
      const mine = idOf(w.person);
      if (!mine) return false;
      if (wanted) {
        if (performance.now() > wanted.until) {
          wanted = null;
          return false;
        }
        const { cast, isPossible } = STUNTS[wanted.id];
        if (!cast.includes(mine)) return false;
        w.plan = null;
        w.visits = false;
        const isReady = (one) => one && !one.act && one.going === 'walk' && one.x > width() * 0.15 && one.x < width() * 0.85;
        const all = cast.map(find);
        if (all.every(isReady)) {
          if (isPossible()) {
            start(wanted.id, all);
            return true;
          }
        }
        if (isReady(w)) w.wait = Math.max(w.wait, 0.3); // waits for the others
        return false;
      }
      if (w.act || w.going !== 'walk' || w.wait > 0 || !isInside(w) || speler?.isPlaying() || !isEmpty() || performance.now() - over < PAUSE) return false; // not while the visitor walks here
      // In another order every time, so the first ones do not always win
      for (const [id, { cast, isPossible, season }] of Object.entries(STUNTS).sort(() => Math.random() - 0.5)) {
        if (tried.has(id) || !cast.includes(mine) || STUNTS[id].isDone?.() || (season && !season())) continue;
        // Two of them is enough: a third one hears it, and comes
        const here = cast.map(find).filter((one) => one && !one.act && one.going === 'walk' && isInside(one));
        if (here.length < 2 || here.some((one) => one.plan?.isAsked) || window.Wereld?.isCentered() === false) continue;
        tried.add(id);
        if (Math.random() < CHANCE && isPossible()) {
          want(id);
          return false;
        }
      }
      return false;
    },
  };
};
