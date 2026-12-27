// What somebody on the street of the homepage does because of his head: a chicken lays an egg, a meatball rolls away. Only the
// head counts, so your own avatar does it too. js/voorbijgangers.js loads this and lends its tools. Super Gerit has his own
// acts in js/vrienden.js.
//
// ALONE: [head, act]. PAIRS: [head, other head, act]: the first one acts, the second one is a puppet (goal, order).
// In the console: mieles.voorbij('ei').
window.Setjes = function ({ road, say, size, during, idle, walkTo, snap, shake, clamp, mix, pick, width, pose, tell }) {
  const { unlock } = window.Eggs;

  // Something on the street. place(x, up, more): up is from the pavement he walks on
  function prop(w, html, wide) {
    const el = document.createElement('div');
    el.className = 'set-prop';
    el.innerHTML = html;
    el.style.width = `${wide * size()}px`;
    road.append(el);
    const place = (x, up = 0, more = '') => { el.style.transform = `translate(${x}px, ${-w.lane - up}px) translateX(-50%) ${more}`; };
    place(w.x);
    return { el, place, remove: () => el.remove() };
  }
  const svg = (box, inside) => `<svg viewBox="0 0 ${box}" aria-hidden="true"><g stroke="#000" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${inside}</g></svg>`;
  const EGG = svg('40 50', '<path fill="#fff4dc" d="M20 3c9 0 16 15 16 26 0 11-7 18-16 18S4 40 4 29C4 18 11 3 20 3z"/><path fill="none" stroke="#fff" d="M13 17c-2 4-3 8-3 11"/>');
  const CHICK = svg('60 56', '<path fill="none" stroke="#d98200" d="M24 46v7M36 46v7"/><circle cx="30" cy="28" r="20" fill="#ffd93b"/><path fill="#ff9a1f" d="M48 24l10 4-10 5z"/><circle cx="38" cy="22" r="2.5" fill="#000"/><path fill="#ffc400" d="M14 28c4 8 12 8 16 2z"/>');
  const BEET = svg('60 90', '<path fill="#3f9a35" d="M27 34C12 26 10 12 14 4c10 4 14 14 14 24C28 14 34 6 42 3c4 10 0 24-9 31z"/><path fill="#a3225c" d="M30 32c15 0 22 9 22 20 0 13-13 20-19 26l-3 10-3-10C21 72 8 65 8 52c0-11 7-20 22-20z"/>');
  const SHROOM = svg('60 60', '<path fill="#f4daaa" d="M22 32h16l3 25H19z"/><path fill="#e51f26" d="M4 34C4 14 18 4 30 4s26 10 26 30z"/><circle cx="30" cy="17" r="6" fill="#fff"/><path fill="#fff" d="M9 33c0-8 8-9 10 0zM41 33c1-9 9-8 10 0z"/>');
  const GRAVY = svg('200 40', '<path fill="#6b3a17" d="M8 26C2 14 30 8 52 12 70 2 110 4 128 10c28-6 68 2 64 16-4 10-40 12-70 9-26 5-60 3-76 0-20 1-34-2-38-9z"/><path fill="none" stroke="#a7683a" d="M40 20c14-5 30-5 44-4"/>');
  const BOX = svg('70 60', '<path fill="#c89b61" d="M6 16h58v40H6z"/><path fill="#a67a42" d="M6 28h58v7H6z"/><path fill="#c89b61" d="M6 16L2 5l30 3 3 8 3-8 30-3-4 11z"/>');
  const NOTE = '<b>!</b>';

  const jump = (w, t, high = 60) => {
    w.lift = high * size() * 4 * t * (1 - t);
    w.pose = Avatar.move(w.person.avatar, 'jump', t);
  };
  const ball = (spin) => ({ spin, rightLeg: -95, leftLeg: -85, rightArm: -70, leftArm: -60, head: 24, high: 0.8 });

  const ALONE = {
    // The egg stays for a while. Click on it
    ei: ['Kip', function* (w) {
      yield* tell(w, ['Tok... tok...', 'Bawk... bawk...'], 1.3);
      yield* during(1.8, (t, time) => { w.pose = { high: 0.78 - t * 0.1, x: snap(time, 0.05) * 2 * t, rightArm: 40, leftArm: -40, rightLeg: 24, leftLeg: -24, head: -10 * t }; });
      const egg = prop(w, `<button type="button" tabindex="-1">${EGG}</button>`, 34);
      const x = w.x - w.dir * 14;
      egg.place(x);
      egg.el.firstChild.addEventListener('click', () => hatch(egg, x, w.lane), { once: true });
      setTimeout(egg.remove, 15000);
      yield* during(0.6, (t) => jump(w, t));
      w.lift = 0;
      yield* walkTo(w, clamp(w.x + w.dir * 60, 45, width() - 45));
      w.dir *= -1;
      yield* tell(w, ['TOOOOK!', 'BAAAAWK!'], 1.4);
      yield* tell(w, pick([['Hij lijkt op mij. Rond en stil.', 'It looks like me. Round and quiet.'], ['Zo. Dat was mijn werkdag.', 'There. That was my day at work.']]), 2.4);
    }],
    // For a moment she forgot that chickens cannot do this
    vliegen: ['Kip', function* (w) {
      const { dir } = w;
      const from = w.x;
      const to = clamp(w.x + dir * 200, 60, width() - 60);
      yield* tell(w, ['Vandaag ga ik het doen.', 'Today is the day.'], 1.7);
      yield* during(2.6, (t, time) => {
        w.lift = 150 * size() * Math.min(1, t * 1.6) + Math.sin(time * 9) * 5 * Math.min(1, t * 4);
        w.x = mix(from, to, t);
        w.pose = pose('fly', 'fladderen', time * 1.5);
      });
      const high = w.lift;
      say(w, ['Wacht. Ik ben een kip.', 'Wait. I am a chicken.'], 1.7);
      yield* during(1.4, () => { w.pose = { head: 8, rightArm: 30, leftArm: -30 }; });
      yield* during(0.35, (t) => {
        w.lift = high * (1 - t * t);
        w.pose = { rightArm: 165, leftArm: -165, rightLeg: 20, leftLeg: -20 };
      });
      w.lift = 0;
      shake();
      yield* during(1.1, (t) => { w.pose = pose('death', 'pannenkoek', Math.min(1, t * 2)); });
      yield* tell(w, ['Tok. Bijna.', 'Bawk. Almost.'], 1.8);
    }],

    // The pavement is new. The beet was here first
    biet: ['Boer Harm', function* (w) {
      const beet = prop(w, BEET, 46);
      const x = clamp(w.x + w.dir * 46, 45, width() - 45);
      const under = 58 * size(); // only the leaves stick out
      beet.el.style.clipPath = 'inset(0 -20px 62% -20px)';
      beet.place(x, -under + 8);
      yield* tell(w, ['Krijg nou wat. Een biet.', 'Well, I never. A beet.'], 1.9);
      yield* during(2.2, (t, time) => {
        const pull = Math.abs(Math.sin(time * 5));
        w.pose = { body: 26 - pull * 26, rightArm: -58, leftArm: -50, rightLeg: -18, leftLeg: 12 };
        beet.place(x, -under + 8 + pull * 6, `rotate(${snap(time, 0.08) * 5}deg)`);
      });
      beet.el.style.clipPath = '';
      shake();
      yield* during(0.7, (t) => {
        w.pose = { body: -t * 16, rightArm: -58 - t * 100, leftArm: -50 - t * 105 };
        beet.place(mix(x, w.x, t), mix(-under + 8, 245 * size(), t), `rotate(${t * 360}deg)`);
      });
      say(w, ['Op een stoep! Goeie grond hier.', 'On a pavement! Good soil here.'], 2.3);
      yield* during(2.4, (t, time) => {
        w.pose = { rightArm: -158, leftArm: -155, y: -Math.abs(Math.sin(time * 6)) * 6 };
        beet.place(w.x, 245 * size() + Math.abs(Math.sin(time * 6)) * 5);
      });
      beet.remove();
      yield* tell(w, ['Die gaat in de zak. Naast de andere.', 'That one goes in my pocket. Next to the others.'], 2.3);
    }],
    tellen: ['Boer Harm', function* (w) {
      yield* tell(w, ['Even de kippen tellen.', 'Let me count the chickens.'], 1.7);
      for (const line of [['Eén...', 'One...'], ['Eén...', 'One...'], ['Nog steeds één...', 'Still one...']]) {
        say(w, line, 0.9);
        yield* during(1, (t) => { w.pose = { rightArm: -88 + Math.sin(t * Math.PI) * 18, head: 4 }; });
        w.dir *= -1;
      }
      yield* tell(w, ['Dat was ik zelf.', 'That was me.'], 2);
    }],

    // One bite, and you are big. The other side makes you small
    groei: ['Toaf', function* (w) {
      yield* tell(w, ['Heel klein hapje van mezelf dan.', 'Just a tiny bite of myself, then.'], 2);
      yield* during(0.7, () => { w.pose = { rightArm: -150, head: 10 }; });
      const grow = function* (from, to) {
        yield* during(0.9, (t) => {
          w.scale = Math.floor(t * 9) % 2 ? from : mix(from, to, t); // like in an old game
          w.pose = { rightArm: 40, leftArm: -40 };
        });
        w.scale = to;
      };
      yield* grow(1, 1.55);
      shake();
      yield* tell(w, ['IK BEN GROOT.', 'I AM BIG.'], 1.8);
      yield* during(0.6, () => { w.pose = { rightArm: -150, head: 10 }; });
      yield* grow(1.55, 0.5);
      yield* tell(w, ['ik ben niet meer groot.', 'i am no longer big.'], 2);
      yield* grow(0.5, 1);
    }],
    familie: ['Toaf', function* (w) {
      yield* tell(w, ['Even stilstaan. Heerlijk vochtig hier.', 'Let me stand still. Lovely and damp here.'], 2.2);
      const spots = [-78, 70, -48, 104, 42].map((x) => ({ x: w.x + x, up: 0, ...prop(w, SHROOM, 34 + Math.abs(x) * 0.12) }));
      const draw = (one, t, time = 0) => one.place(one.x, 0, `scale(${Math.max(0.01, t)}) rotate(${Math.sin(time * 5 + one.x) * 5}deg)`);
      yield* during(2, (t, time) => {
        spots.forEach((one, i) => draw(one, clamp(t * 6 - i, 0, 1), time));
        w.pose = Avatar.move(w.person.avatar, 'idle', time / 2.6);
      });
      say(w, ['O. Hoi mam.', 'Oh. Hi mum.'], 1.9);
      yield* during(2, (t, time) => {
        spots.forEach((one) => draw(one, 1, time));
        w.pose = { rightArm: 145 + Math.sin(time * 12) * 14 };
      });
      yield* during(0.7, (t, time) => {
        spots.forEach((one) => draw(one, 1 - t, time));
        w.pose = {};
      });
      spots.forEach((one) => one.remove());
      yield* tell(w, ['Ze blijven nooit lang.', 'They never stay long.'], 1.9);
    }],

    // His enemy. A drawing of Mielesgames himself, from an old Roblox shirt: assets/Home/shadow-toaf.png
    schaduw: ['Toaf', function* (w) {
      const x = clamp(w.x, 130, width() - 130);
      yield* walkTo(w, x);
      const side = x < width() / 2 ? 1 : -1; // where he comes from
      w.dir = side;
      const dark = document.createElement('div');
      dark.className = 'schaduw-donker';
      const villain = document.createElement('div');
      villain.className = 'set-prop schaduw-toaf';
      villain.innerHTML = '<img src="/assets/Home/shadow-toaf.png" alt="">';
      let words = null;
      const high = 236 * size();
      const spot = { x: x + side * 620, up: 0, turn: 0, wide: 1, tall: 1 };
      villain.style.height = `${high}px`;
      const draw = () => { // he looks to the left on the drawing
        villain.style.transform = `translate(${spot.x}px, ${-w.lane - spot.up}px) translateX(-50%) rotate(${spot.turn}deg) scale(${side * spot.wide}, ${spot.tall})`;
        if (words) words.style.transform = `translate(${clamp(spot.x, 110, width() - 110)}px, ${-w.lane - spot.up - high * spot.tall - 16}px)`;
      };
      const quiet = () => { words?.remove(); words = null; };
      const speak = function* (line, seconds) {
        quiet();
        w.talk = 0;
        words = document.createElement('div');
        words.className = 'friend-words';
        words.innerHTML = window.Eggs.both(line);
        road.append(words);
        yield* during(seconds, (t, time) => { spot.turn = Math.sin(time * 9) * 2; draw(); w.pose = Avatar.move(w.person.avatar, 'idle', time / 2.6); });
        spot.turn = 0;
        quiet();
      };
      // Player 1 can help: js/speler.js. Then Toaf fights along
      let isBeaten = false;
      const foe = { kind: 'toaf', x: () => spot.x, isOpen: () => !isBeaten && isHere, partner: { parts: w.parts, avatar: w.person.avatar, name: 'Toaf' }, end(how) { isBeaten = how === 'won'; if (how === 'lost') isHere = false; } };
      let isHere = false;
      window.Vijanden?.push(foe);
      try {
        road.before(dark);
        road.append(villain);
        draw();
        yield* tell(w, ['Wordt het nou donker?', 'Is it getting dark?'], 1.6);
        yield* during(1.5, (t, time) => { // on tiptoe
          spot.x = x + side * mix(620, 135, t);
          spot.up = Math.abs(Math.sin(time * 9)) * 12;
          spot.turn = Math.sin(time * 9) * 5;
          draw();
          w.pose = Avatar.move(w.person.avatar, 'idle', time / 2.6);
        });
        spot.up = 0;
        isHere = true;
        yield* speak(['Eindelijk. Toaf.', 'At last. Toaf.'], 1.8);
        yield* tell(w, ['SHADOW TOAF!', 'SHADOW TOAF!'], 1.4);
        yield* speak(['Ik ben jou. Maar dan met een cape.', 'I am you. But with a cape.'], 2.3);
        yield* tell(w, ['En een masker. Is het carnaval?', 'And a mask. Is it a costume party?'], 2.2);
        yield* speak(['GENOEG! Vecht!', 'ENOUGH! Fight!'], window.Speler && document.querySelector('.player-panel') ? 3 : 1.4);
        isHere = false;
        if (isBeaten) yield* speak(['Twee tegen één! En jullie hadden stokbrood!', 'Two against one! And you had a baguette!'], 2.4);
        else {
        // The oldest move there is
        const from = w.x;
        const top = high * 0.92;
        yield* during(0.75, (t) => {
          w.x = mix(from, spot.x, t);
          w.lift = top * t + 150 * size() * 4 * t * (1 - t);
          w.pose = Avatar.move(w.person.avatar, 'jump', t);
        });
        shake();
        yield* during(0.5, (t) => {
          spot.tall = mix(1, 0.16, Math.min(1, t * 3));
          spot.wide = mix(1, 1.6, Math.min(1, t * 3));
          draw();
          w.lift = high * 0.16 + 60 * size() * 4 * t * (1 - t);
          w.pose = { rightArm: 40, leftArm: -40 };
        });
        const back = w.x;
        yield* during(0.5, (t) => {
          w.x = mix(back, from, t);
          w.lift = high * 0.16 * (1 - t) + 50 * 4 * t * (1 - t);
          w.pose = Avatar.move(w.person.avatar, 'jump', t);
        });
        w.lift = 0;
        }
        w.dir = side;
        yield* speak(['Au. Mijn cape.', 'Ow. My cape.'], 1.8);
        yield* during(0.4, (t) => { spot.tall = mix(0.16, 1, t); spot.wide = mix(1.6, 1, t); draw(); });
        yield* tell(w, ['Volgende week weer?', 'Same time next week?'], 1.8);
        yield* speak(['Dinsdag kan ik niet. Donderdag?', 'I cannot do Tuesday. Thursday?'], 2.4);
        yield* tell(w, ['Donderdag is goed.', 'Thursday is fine.'], 1.7);
        yield* speak(['MWAHAHA! Tot donderdag!', 'MWAHAHA! See you Thursday!'], 1.8);
        dark.classList.add('is-gone');
        yield* during(1.5, (t, time) => {
          spot.x = x + side * mix(135, 640, t);
          spot.up = Math.abs(Math.sin(time * 9)) * 12;
          spot.wide = -1; // turns round
          draw();
          villain.style.opacity = Math.min(1, (1 - t) * 3);
          w.pose = { rightArm: 145 + Math.sin(time * 12) * 14 };
        });
        yield* tell(w, ['Eigenlijk best een aardige vent.', 'Actually quite a nice guy.'], 2.2);
      } finally {
        for (const el of [dark, villain, words]) el?.remove();
        if (window.Vijanden?.includes(foe)) window.Vijanden.splice(window.Vijanden.indexOf(foe), 1);
      }
    }],

    // The street is flat. That does not help
    rollen: ['Gehaktbal', function* (w) {
      yield* tell(w, ['O nee. Ik voel een helling.', 'Oh no. I feel a slope.'], 1.8);
      const side = w.x < width() / 2 ? 1 : -1;
      const from = w.x;
      const to = side > 0 ? width() - 70 : 70;
      w.dir = side;
      const far = Math.abs(to - from);
      say(w, ['WAAAAAAAA', 'AAAAAAAAH'], 2);
      yield* during(clamp(far / 330, 0.8, 3), (t) => {
        w.x = mix(from, to, t * t);
        w.pose = ball((far * t * t) / 1.4);
      });
      shake();
      yield* during(0.5, (t) => {
        jump(w, t, 40);
        w.x = to - side * 50 * t;
        w.pose = ball(-t * 120);
      });
      w.lift = 0;
      yield* during(0.9, (t, time) => { w.pose = { head: Math.sin(time * 14) * 14 * (1 - t), body: Math.sin(time * 9) * 6 * (1 - t) }; });
      yield* tell(w, pick([['Daarom eten ze me met een vork.', 'That is why they eat me with a fork.'], ['De stoep is waterpas. Ik ben het probleem.', 'The pavement is level. I am the problem.']]), 2.6);
    }],
    jus: ['Gehaktbal', function* (w) {
      const gravy = prop(w, GRAVY, 210);
      gravy.el.classList.add('is-under');
      yield* during(0.8, (t) => {
        gravy.place(w.x, -10, `scale(${Math.max(0.01, t)})`);
        w.pose = { head: 14 };
      });
      yield* tell(w, ['Ah. Mijn bad is klaar.', 'Ah. My bath is ready.'], 1.7);
      say(w, ['Heerlijk. Niet te dik, niet te dun.', 'Lovely. Not too thick, not too thin.'], 3);
      yield* during(3.2, (t, time) => {
        const down = Math.min(1, t * 6, (1 - t) * 6);
        w.pose = { body: -78 * down, rightArm: -20 + Math.sin(time * 4) * 24, leftArm: -150 * down, rightLeg: -8, leftLeg: 12 + Math.sin(time * 3) * 8, y: -10 * down };
        gravy.place(w.x, -10, `scale(${1 + Math.sin(time * 4) * 0.03}, 1)`);
      });
      yield* during(0.7, (t) => { gravy.place(w.x, -10, `scale(${Math.max(0.01, 1 - t)})`); });
      gravy.remove();
      yield* tell(w, ['Nu nog een aardappel.', 'All I need now is a potato.'], 1.9);
    }],

    // The best hiding place there is
    sluipen: ['Doos', function* (w) {
      const note = prop(w, NOTE, 40);
      note.el.classList.add('is-note');
      note.place(w.x, 250 * size());
      yield* during(0.8, (t) => {
        note.place(w.x, 250 * size() + Math.sin(Math.min(1, t * 2) * Math.PI) * 18);
        w.pose = { y: -Math.sin(Math.min(1, t * 2.5) * Math.PI) * 12, rightArm: 30, leftArm: -30 };
      });
      note.remove();
      const hide = (extra) => ({ high: 0.42, wide: 1.12, rightLeg: 0, leftLeg: 0, ...extra });
      yield* during(0.3, (t) => { w.pose = hide({ high: 1 - 0.58 * t }); });
      say(w, ['(ik ben een gewone doos)', '(i am an ordinary box)'], 2.4);
      yield* during(1.6, () => { w.pose = hide({}); });
      const from = w.x;
      const to = clamp(from + w.dir * 150, 60, width() - 60);
      yield* during(3, (t, time) => { // three small steps, and stop
        const step = Math.floor(t * 3);
        const part = clamp((t * 3 - step) * 1.8, 0, 1);
        w.x = mix(from, to, Math.min(1, (step + part) / 3));
        w.pose = hide({ body: part < 1 ? Math.sin(time * 22) * 3 : 0 });
      });
      yield* during(0.3, (t) => { w.pose = hide({ high: 0.42 + 0.58 * t }); });
      yield* tell(w, ['Niemand heeft iets gezien.', 'Nobody saw a thing.'], 2.2);
    }],
    // What is in the box?
    uitpakken: ['Doos', function* (w) {
      yield* tell(w, ['Er rammelt iets in mij.', 'Something is rattling inside me.'], 1.8);
      yield* during(1.3, (t, time) => { w.pose = { head: snap(time, 0.05) * 16, rightArm: -120, leftArm: -118, x: snap(time, 0.05, 1) * 2 }; });
      const box = prop(w, BOX, 44);
      const { x, dir } = w;
      yield* during(0.8, (t) => {
        box.place(x + dir * 62 * t, mix(225, 0, t * t) * size() + Math.sin(t * Math.PI) * 40, `rotate(${dir * t * 360}deg)`);
        w.pose = { head: -14 * (1 - t), rightArm: -30, leftArm: 30 };
      });
      yield* tell(w, ['Nog een doos.', 'Another box.'], 1.7);
      yield* during(0.8, (t) => {
        box.place(x + dir * 62, 0, `rotate(${Math.sin(t * 40) * 7}deg)`);
        w.pose = { body: 12, head: 10 };
      });
      yield* tell(w, ['Die rammelt ook.', 'That one rattles too.'], 1.8);
      yield* during(0.4, (t) => { box.place(x + dir * 62, 0, `scale(${Math.max(0.01, 1 - t)})`); });
      box.remove();
    }],
  };

  // Out comes a chick. It has somewhere to be
  function hatch(egg, x, lane) {
    unlock('kuiken');
    egg.el.innerHTML = CHICK;
    const side = x < width() / 2 ? 1 : -1;
    const start = performance.now();
    (function run(now) {
      const time = (now - start) / 1000;
      if (time > 5 || !egg.el.isConnected) return egg.remove();
      const away = Math.max(0, time - 0.7) * 120;
      const hop = Math.abs(Math.sin(time * 11)) * 9;
      egg.el.style.transform = `translate(${x + side * away}px, ${-lane - hop}px) translateX(-50%) scaleX(${side})`;
      egg.el.style.opacity = Math.min(1, (5 - time) * 2);
      requestAnimationFrame(run);
    })(start);
  }

  const PAIRS = {
    // As in De Kippenschuur: she loves meatballs
    gehakt: ['Gehaktbal', 'Kip', function* (a, b, side) {
      b.order = (time) => ({ head: 16 + Math.sin(time * 3) * 4, body: 8 });
      say(b, ['Tok?', 'Bawk?'], 1.3);
      yield* idle(a, 1.4);
      yield* tell(a, ['Waarom kijk je zo?', 'Why are you looking at me like that?'], 1.8);
      say(b, ['*maag knort*', '*stomach growls*'], 1.6);
      yield* idle(a, 1.7);
      say(a, ['O NEE.', 'OH NO.'], 1.4);
      b.order = null;
      const goals = side > 0 ? [width() - 60, 60] : [60, width() - 60];
      for (const goal of goals) {
        const from = a.x;
        const way = Math.sign(goal - from) || 1;
        a.dir = way;
        b.goal = goal - way * 100;
        const far = Math.abs(goal - from);
        yield* during(Math.max(0.5, far / 190), (t) => {
          a.x = mix(from, goal, t);
          a.pose = ball((far * t) / 1.4);
        });
      }
      a.dir = Math.sign(b.x - a.x) || 1;
      for (let time = 0; b.goal !== null && time < 5; time += yield) a.pose = Avatar.move(a.person.avatar, 'idle', time);
      b.dir = -a.dir;
      yield* tell(a, ['Stop! Ik ben vegetarisch!', 'Stop! I am vegetarian!'], 1.9);
      say(b, ['Tok. (Jammer.)', 'Bawk. (Pity.)'], 1.8);
      yield* idle(a, 1.9);
    }],

    soep: ['Boer Harm', 'Toaf', function* (a, b) {
      yield* tell(a, ['Kijk nou. Een mooie voor in de soep.', 'Look at that. A nice one for the soup.'], 2.3);
      say(b, ['Ik ben een persoon.', 'I am a person.'], 1.8);
      yield* idle(a, 1.9);
      yield* during(1.2, (t) => { a.pose = { rightArm: -110, head: -6 + t * 12 }; });
      yield* tell(a, ['Een grote soep, dan.', 'A big soup, then.'], 2);
      b.order = (time) => ({ rightArm: 40 + Math.sin(time * 10) * 10, leftArm: -40, head: -8 });
      say(b, ['Ik ben giftig!', 'I am poisonous!'], 1.7);
      yield* idle(a, 1.8);
      yield* tell(a, ['O. Net als mijn vorige soep.', 'Oh. Just like my last soup.'], 2.3);
    }],

    // A chicken and a box: she does what a cat would do
    broeden: ['Kip', 'Doos', function* (a, b, side) {
      yield* tell(a, ['Tok! Een nest!', 'Bawk! A nest!'], 1.6);
      const from = a.x;
      const top = 178 * size(); // on the head of the other one
      b.order = () => ({ rightArm: 8, leftArm: -8 });
      yield* during(0.8, (t) => {
        a.x = mix(from, b.x, t);
        a.lift = top * t + 90 * size() * 4 * t * (1 - t);
        a.pose = Avatar.move(a.person.avatar, 'jump', t);
      });
      const sit = (time) => ({ high: 0.62, rightLeg: -60, leftLeg: 60, rightArm: 26, leftArm: -26, head: Math.sin(time * 2) * 6 });
      say(b, ['Eh. Hallo?', 'Er. Hello?'], 1.6);
      b.order = () => ({ high: 0.94, head: 0, rightArm: 14, leftArm: -14 });
      yield* during(1.7, (t, time) => { a.pose = sit(time); });
      b.talk = 0;
      say(a, ['Stil. Dozen praten niet.', 'Quiet. Boxes do not talk.'], 2.2);
      yield* during(2.3, (t, time) => { a.pose = sit(time); });
      a.talk = 0;
      say(b, ['Hoe lang duurt dit?', 'How long does this take?'], 1.7);
      yield* during(1.8, (t, time) => { a.pose = sit(time); });
      b.talk = 0;
      say(a, ['Eenentwintig dagen.', 'Twenty-one days.'], 1.7);
      yield* during(1.8, (t, time) => { a.pose = sit(time); });
      b.order = (time) => ({ head: snap(time, 0.05) * 14 });
      yield* during(0.8, (t) => {
        a.x = mix(b.x, clamp(b.x + side * 95, 45, width() - 45), t);
        a.lift = top * (1 - t) + 60 * size() * 4 * t * (1 - t);
        a.pose = pose('fly', 'fladderen', t * 4);
      });
      a.lift = 0;
      b.order = null;
      yield* tell(a, ['TOK! Slecht nest. Eén ster.', 'BAWK! Bad nest. One star.'], 2.2);
    }],

    saus: ['Toaf', 'Gehaktbal', function* (a, b) {
      yield* tell(a, ['Jij bent gehakt. Ik ben een paddenstoel.', 'You are a meatball. I am a mushroom.'], 2.4);
      say(b, ['Samen zijn wij...', 'Together we are...'], 1.6);
      yield* idle(a, 1.7);
      b.order = (time) => pose('win', 'dab', time * 0.9);
      b.talk = 0;
      say(a, ['PASTASAUS!', 'PASTA SAUCE!'], 2.6);
      yield* during(2.8, (t, time) => { a.pose = pose('win', 'dab', time * 0.9); });
      b.order = null;
      say(b, ['Wie wordt de spaghetti?', 'Who will be the spaghetti?'], 1.9);
      yield* idle(a, 2);
      yield* tell(a, ['We kijken naar jou, bezoeker.', 'We are looking at you, visitor.'], 2.2);
    }],

    bezorgd: ['Doos', 'Gehaktbal', function* (a, b) {
      yield* tell(a, ['Pakketje. Bent u van der Bal?', 'Parcel. Are you Mr Ball?'], 2);
      say(b, ['Ja! Wat zit erin?', 'Yes! What is in it?'], 1.7);
      yield* idle(a, 1.8);
      yield* tell(a, ['Niets. Ik bén het pakketje.', 'Nothing. I AM the parcel.'], 2.1);
      say(b, ['Ik had jus besteld.', 'I ordered gravy.'], 1.8);
      b.order = () => ({ head: 14, rightArm: 6, leftArm: -6 });
      yield* idle(a, 1.9);
      b.order = null;
      yield* tell(a, ['Dan bezorg ik mezelf wel bij de buren.', 'Then I will deliver myself to the neighbours.'], 2.4);
    }],

    // They understand each other perfectly
    tok: ['Kip', 'Kip', function* (a, b) {
      const peck = (time) => ({ head: Math.abs(Math.sin(time * 7)) * 26, body: Math.abs(Math.sin(time * 7)) * 6 });
      yield* tell(a, ['Tok tok, tok tok tok.', 'Bawk bawk, bawk bawk bawk.'], 1.9);
      b.order = peck;
      say(b, ['Tok? TOK?!', 'Bawk? BAWK?!'], 1.6);
      yield* idle(a, 1.7);
      yield* tell(a, ['Tok. Echt waar.', 'Bawk. I swear.'], 1.8);
      say(b, ['En toen zei de boer?', 'And what did the farmer say?'], 1.8);
      b.order = null;
      yield* idle(a, 1.9);
      yield* tell(a, ['Moi.', 'Howdy.'], 1.3);
      say(a, ['TOKTOKTOKTOK!', 'BAWKBAWKBAWK!'], 1.8);
      b.order = peck;
      yield* during(2, (t, time) => { a.pose = peck(time + 0.2); });
      b.order = null;
    }],
  };

  // ---------- a friend of Mielesgames meets one of them ----------
  // 'who head': what they say (0 is the friend, 1 is the other), and what happens in between: a name from ENDS below
  const MIXED = {
    'mieles doos': [[0, 'Even de hitbox testen.', 'Let me test the hitbox.'], [1, 'Pardon?', 'Excuse me?'], 'erop', [0, 'Solide. Tien van de tien.', 'Solid. Ten out of ten.'], [1, 'Ik ben breekbaar. Dat staat op me.', 'I am fragile. It says so on me.']],
    'mieles kip': [[0, 'Kun jij door een muur heen?', 'Can you go through a wall?'], [1, 'Tok.', 'Bawk.'], [0, 'Ik ook. Maar dan expres.', 'So can I. But on purpose.'], [1, 'TOK.', 'BAWK.'], 'springen'],
    'mieles gehaktbal': [[0, 'Een ronde speler! Rolt die ook?', 'A round player! Does it roll?'], [1, 'Niet doen.', 'Do not.'], 'duwen', [0, 'Geen wrijving. Dat ga ik misbruiken.', 'No friction. I am going to abuse that.']],
    'mieles toaf': [[0, 'Als ik op jou spring, kom ik hoger, toch?', 'If I jump on you, I get higher, right?'], [1, 'Dat is een ander spel.', 'That is a different game.'], 'erop', [0, 'Zelfde physics.', 'Same physics.']],
    'mieles harm': [[0, 'Mag ik uw trekker lenen?', 'May I borrow your tractor?'], [1, 'Waarvoor?', 'What for?'], [0, 'Ik wil weten of hij door de schuur past.', 'I want to know if it fits through the barn.'], [1, 'Door de deur, ja.', 'Through the door, yes.'], [0, '...Er is een deur?', '...There is a door?']],

    'bart doos': [[0, 'Mooi strak. Goed gevouwen.', 'Nice and tight. Well folded.'], [1, 'Eindelijk iemand die het ziet.', 'Finally somebody who sees it.'], [0, 'Hier zit een kamer in. En een balkon.', 'There is a room in this. And a balcony.'], 'meten', [1, 'Ik word verbouwd.', 'I am being renovated.']],
    'bart kip': [[0, 'Jij hebt een hok nodig.', 'You need a coop.'], [1, 'Tok?', 'Bawk?'], [0, 'Drie verdiepingen. Met uitzicht.', 'Three floors. With a view.'], [1, 'TOK!', 'BAWK!'], 'springen'],
    'bart gehaktbal': [[0, 'Rond is lastig bouwen.', 'Round is hard to build.'], [1, 'Ik ben ook zo gekneed.', 'I was kneaded this way.'], 'meten', [0, 'Van blokken lukt het. Van ver.', 'With blocks it works. From far away.']],
    'bart toaf': [[0, 'In jouw soort kun je wonen.', 'You can live in your kind.'], [1, 'Mijn oom is een flat.', 'My uncle is a block of flats.'], [0, 'Goed dak heeft die.', 'He has a good roof.'], 'knikken'],
    'bart harm': [[0, 'Uw schuur staat scheef.', 'Your barn is crooked.'], [1, 'Al veertig jaar.', 'Forty years now.'], [0, 'Dan is het karakter.', 'Then it is character.'], [1, 'Jij snapt het.', 'You get it.'], 'knikken'],

    'max kip': [[0, 'Een kip. Om middernacht. Op twee poten.', 'A chicken. At midnight. On two legs.'], [1, '...', '...'], [0, 'Ik ken dit spel. Niet bewegen.', 'I know this game. Do not move.'], 'schrik', [0, 'JA HOOR. DAAR IS IE.', 'YEP. THERE IT IS.']],
    'max doos': [[0, 'Wat zit er in de doos?', 'What is in the box?'], [1, 'Een muziekje. Blijf draaien.', 'A tune. Keep winding.'], [0, 'NEE. Dat ken ik. NEE.', 'NO. I know that one. NO.'], 'rennen'],
    'max gehaktbal': [[0, 'Ur ur ur. Bal.', 'Ur ur ur. Ball.'], [1, 'Ur?', 'Ur?'], [0, 'HIJ SPREEKT HET.', 'HE SPEAKS IT.'], 'dansen', [1, 'Ur.', 'Ur.']],
    'max toaf': [[0, 'Jij komt van een koe, hè? Een rode.', 'You came off a cow, right? A red one.'], [1, 'Wij praten niet over de koe.', 'We do not talk about the cow.'], [0, 'Hoeveel hartjes geef je?', 'How many hearts do you give?'], [1, 'Eén. Als je lief bent.', 'One. If you are kind.']],
    'max harm': [[0, 'Sir Maxalot groet u, landheer!', 'Sir Maxalot greets you, lord of the land!'], [1, 'Moi.', 'Howdy.'], [0, 'Heeft u een ros voor mij?', 'Do you have a steed for me?'], [1, 'Ik heb een trekker.', 'I have a tractor.'], [0, 'EEN IJZEREN ROS!', 'AN IRON STEED!'], 'springen'],

    'pejoe doos': [[0, 'Jouw margin is te groot. :3', 'Your margin is too big. :3'], [1, 'Dat is mijn padding.', 'That is my padding.'], [0, 'O. Dan is alles goed. Denk ik.', 'Oh. Then it is all fine. I think.'], 'krimp', [0, 'overflow: hidden. Werkt.', 'overflow: hidden. It works.']],
    'pejoe kip': [[0, 'Rubber duck debugging, maar dan met jou.', 'Rubber duck debugging, but with you.'], [1, 'Tok?', 'Bawk?'], [0, 'Dus deze lus stopt nooit, en... O! IK ZIE HEM!', 'So this loop never stops, and... Oh! I SEE IT!'], 'springen', [1, 'Tok. Dat is dan vijf graantjes.', 'Bawk. That will be five grains.']],
    'pejoe gehaktbal': [[0, 'border-radius: 50%. Prachtig.', 'border-radius: 50%. Beautiful.'], [1, 'Dank je. Met de hand gedraaid.', 'Thank you. Rolled by hand.'], 'duwen', [0, 'Hij heeft ook een animatie!', 'He has an animation too!']],
    'pejoe toaf': [[0, 'Ik maakte een app die paddenstoelen herkent.', 'I made an app that recognises mushrooms.'], [1, 'En? Wat ben ik?', 'And? What am I?'], [0, 'Hij zegt: "trein".', 'It says: "train".'], [1, 'Tsjoek.', 'Choo.'], 'dansen'],
    'pejoe harm': [[0, 'Ik heb een farm geautomatiseerd!', 'I automated a farm!'], [1, 'Met echte bieten?', 'With real beets?'], [0, 'Met... nummers. Ze gaan omhoog.', 'With... numbers. They go up.'], [1, 'Kun je die eten?', 'Can you eat those?'], [0, 'Versie twee.', 'Version two.']],

    'tomsom doos': [[0, 'Is er plek? Het licht flikkerde.', 'Any room? The lights flickered.'], [1, 'Ik ben geen kast.', 'I am not a closet.'], 'krimp', [0, 'Dicht genoeg bij een kast.', 'Close enough to a closet.']],
    'tomsom kip': [[0, 'Zes... zeven.', 'Six... seven.'], [1, 'Acht. TOK.', 'Eight. BAWK.'], [0, 'Dat... dat mag niet.', 'That... is not allowed.'], 'schrik'],
    'tomsom gehaktbal': [[0, 'Deze bal is sus.', 'This ball is sus.'], [1, 'Ik was bij het eten.', 'I was at dinner.'], [0, 'Als gast of als gerecht?', 'As a guest or as a dish?'], [1, '...Geen commentaar.', '...No comment.'], 'rennen'],
    'tomsom toaf': [[0, 'Psst.', 'Psst.'], [1, 'Hoi?', 'Hi?'], [0, 'O. Jij doet niks. Niet gewend. :3', 'Oh. You do nothing. Not used to that. :3'], 'zwaaien'],
    'tomsom harm': [[0, 'Hoeveel deuren heeft uw schuur?', 'How many doors does your barn have?'], [1, 'Eén.', 'One.'], [0, 'En daarachter?', 'And behind that?'], [1, 'Koeien.', 'Cows.'], [0, 'Dat is het engste antwoord tot nu toe.', 'That is the scariest answer so far.']],

    'gerit doos': [[0, 'Mooi. Een hele grote zak.', 'Nice. One very big pocket.'], [1, 'Ik ben een doos.', 'I am a box.'], [0, 'Een zak met hoeken. Super.', 'A pocket with corners. Super.'], 'knikken'],
    'gerit kip': [[0, 'Jij hebt geen zakken.', 'You have no pockets.'], [1, 'Tok.', 'Bawk.'], [0, 'Waar laat je je koekjes dan?', 'Then where do you keep your biscuits?'], [1, 'In mijn krop.', 'In my crop.'], [0, 'Een zak VANBINNEN. Super.', 'A pocket INSIDE. Super.']],
    'gerit gehaktbal': [[0, 'Ben jij een koekje?', 'Are you a biscuit?'], [1, 'Nee. Hartig.', 'No. Savoury.'], [0, 'Jammer. Tot ziens.', 'Pity. Goodbye.'], [1, 'Ik voel me gered en beledigd.', 'I feel saved and insulted.']],
    'gerit toaf': [[0, 'Super.', 'Super.'], [1, 'Zo noemen ze mij ook weleens. Als ik groei.', 'They call me that too sometimes. When I grow.'], 'groot', [0, 'Super.', 'Super.']],
    'gerit harm': [[0, 'Jij lijkt op mij.', 'You look like me.'], [1, 'Jij lijkt op míj.', 'You look like ME.'], [0, 'Handen in de zakken?', 'Hands in your pockets?'], [1, 'Handen uit de mouwen.', 'Sleeves rolled up.'], [0, 'Dan zijn we geen familie.', 'Then we are not related.'], 'knikken'],
  };

  const ENDS = {
    // Jumps on the head of the other one
    * erop(a, b, side) {
      const from = a.x;
      const top = 190 * size();
      yield* during(0.75, (t) => {
        a.x = mix(from, b.x, t);
        a.lift = top * t + 90 * size() * 4 * t * (1 - t);
        a.pose = Avatar.move(a.person.avatar, 'jump', t);
      });
      b.order = () => ({ high: 0.93 });
      for (let i = 0; i < 2; i++) {
        yield* during(0.5, (t) => {
          a.lift = top + 45 * size() * 4 * t * (1 - t);
          a.pose = Avatar.move(a.person.avatar, 'jump', t);
        });
      }
      b.order = null;
      yield* during(0.6, (t) => {
        a.x = mix(b.x, from, t);
        a.lift = top * (1 - t * t);
        a.pose = { rightArm: 120, leftArm: -120 };
      });
      a.lift = 0;
      a.dir = -side;
      shake();
    },
    * duwen(a, b, side) {
      yield* during(0.5, (t) => { a.pose = { body: 14 * t, rightArm: -80 * t, leftArm: -76 * t }; });
      const from = b.x;
      const to = clamp(from - side * 190, 60, width() - 60);
      yield* during(1.4, (t) => {
        b.x = mix(from, to, Math.sin(t * Math.PI));
        b.order = () => ball(Math.abs(b.x - from) / 1.4);
        a.pose = { rightArm: 12, leftArm: -12, head: -4 };
      });
      b.x = from;
      b.order = (time) => ({ head: Math.sin(time * 12) * 9 });
      say(b, ['Hoi. Ik ben terug.', 'Hi. I am back.'], 1.6);
      yield* idle(a, 1.7);
      b.order = null;
    },
    * springen(a, b) {
      yield* during(1.2, (t) => {
        const one = (t * 2) % 1;
        jump(a, one, 46);
        b.lift = a.lift;
        b.order = () => Avatar.move(b.person.avatar, 'jump', one);
      });
      a.lift = 0;
      b.lift = 0;
      b.order = null;
    },
    * dansen(a, b) {
      b.order = (time) => pose('win', 'floss', time * 1.6);
      yield* during(2.6, (t, time) => { a.pose = pose('win', 'floss', time * 1.6); });
      b.order = null;
    },
    * schrik(a, b) {
      b.order = (time) => ({ rightArm: 165, leftArm: -165, y: -20, head: snap(time, 0.05) * 20 });
      say(b, ['TOK!!!', 'BAWK!!!'], 1);
      yield* during(0.9, (t) => { a.pose = pose('death', 'omvallen', t); });
      shake();
      b.order = null;
      yield* during(0.9, () => { a.pose = pose('death', 'omvallen', 1); });
    },
    // Away from here, and back out of breath
    * rennen(a, b, side) {
      const from = a.x;
      yield* walkTo(a, clamp(from + side * 220, 50, width() - 50), 330);
      yield* during(0.5, () => { a.pose = { body: 20, rightArm: -30, leftArm: -26 }; });
      yield* walkTo(a, from, 140);
      a.dir = -side;
      yield* tell(a, ['Oké. Ik ben weer rustig.', 'Okay. I am calm again.'], 1.9);
    },
    * meten(a, b) {
      b.order = () => ({ rightArm: 86, leftArm: -86 });
      yield* during(2.2, (t, time) => {
        const wide = Math.abs(Math.sin(time * 2.4));
        a.pose = { rightArm: -70 - wide * 40, leftArm: -70 + wide * 40, body: 8, head: Math.sin(time * 3) * 8 };
      });
      b.order = null;
    },
    * knikken(a, b) {
      const nod = (time) => ({ head: Math.abs(Math.sin(time * 5)) * 14 });
      b.order = nod;
      yield* during(1.7, (t, time) => { a.pose = nod(time + 0.12); });
      b.order = null;
    },
    * zwaaien(a, b) {
      const wave = (time) => ({ rightArm: 145 + Math.sin(time * 13) * 15 });
      b.order = wave;
      yield* during(1.8, (t, time) => { a.pose = wave(time + 0.1); });
      b.order = null;
    },
    * krimp(a, b) {
      yield* during(0.4, (t) => { b.order = () => ({ high: 1 - t * 0.55, wide: 1 + t * 0.12 }); });
      yield* idle(a, 1.1);
      yield* during(0.4, (t) => { b.order = () => ({ high: 0.45 + t * 0.55, wide: 1.12 - t * 0.12 }); });
      b.order = null;
    },
    * groot(a, b) {
      yield* during(0.8, (t) => { b.scale = Math.floor(t * 8) % 2 ? 1 : 1 + 0.5 * t; });
      b.scale = 1.5;
      yield* idle(a, 1.4);
      yield* during(0.6, (t) => { b.scale = Math.floor(t * 6) % 2 ? 1.5 : 1.5 - 0.5 * t; });
      b.scale = 1;
    },
  };
  function* mixed(a, b, side, key) {
    for (const step of MIXED[key]) {
      a.talk = 0;
      b.talk = 0;
      if (typeof step === 'string') {
        yield* ENDS[step](a, b, side);
        continue;
      }
      const [who, nl, en] = step;
      const seconds = clamp(nl.length * 0.055, 1.3, 2.9);
      say(who ? b : a, [nl, en], seconds);
      yield* idle(a, seconds + 0.1);
    }
  }

  return { ALONE, PAIRS, MIXED, mixed };
};

window.Setjes.HEADS = { kip: 'Kip', harm: 'Boer Harm', toaf: 'Toaf', gehaktbal: 'Gehaktbal', doos: 'Doos' };
// The avatar with this head. The meatball and the box are only a head: they get clothes in their own colour
window.Setjes.avatar = function (head) {
  const colors = { Gehaktbal: '#7a4526', Doos: '#c0935a' };
  const parts = {};
  for (const part of Object.keys(Avatar.PARTS)) {
    const item = Avatar.find(part, head) ? head : 'Template';
    parts[part] = { item, ...(item === 'Template' && colors[head] && { color: colors[head] }) };
  }
  return { skin: Avatar.find('head', head).skin, parts };
};
