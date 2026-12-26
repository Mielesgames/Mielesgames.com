// The boss of this site sleeps on the roof (js/wakker.js). Very, very seldom he does something: he gets a glass of water from
// the sea, asks somebody else to, wakes up with a start so that everything hangs crooked, or gives you a play button to be him.
// That has to stay special: CHANCE for every minute that he is asleep, and never twice within PAUSE.
// js/voorbijgangers.js loads this and lends its tools. In the console: mieles.dak('dorst').
window.Dak = function ({ building, road, walkers, add, say, size, begin, during, idle, walkTo, snap, shake, put, clamp, mix, pick, width, isCalm, isStage, isFree, speler }) {
  const { read, write, unlock } = window.Eggs;
  const CHANCE = 0.012;
  const PAUSE = 2 * 86400000;
  const GLASS = '<svg viewBox="0 0 34 44"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="#dff3fa" d="M4 4h26l-4 36H8z"/><path fill="#5fb8e8" stroke="none" d="M8 16h18l-2 21H10z"/></g></svg>';
  let isBusy = false;

  // The Minecraft skin as parts of js/avatar.js, so he can do everything that the others can
  let body = null;
  function parts() {
    if (body) return body;
    const { skin } = window.Wakker;
    const unit = 7.5;
    const make = (part, wide, high, x, y, pivot, ...from) => {
      const picture = document.createElement('canvas');
      const side = Math.max(wide, high);
      picture.width = picture.height = side * 20;
      const ctx = picture.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      for (const [sx, sy] of from) ctx.drawImage(skin, sx, sy, wide, high, ((side - wide) / 2) * 20, 0, wide * 20, high * 20);
      return { part, picture, x: x - ((side - wide) / 2) * unit, y, size: side * unit, pivot, pockets: false, short: 0 };
    };
    body = [
      make('leftArm', 4, 12, 95, 72, [110, 80], [36, 52], [52, 52]),
      make('leftLeg', 4, 12, 65, 162, [80, 164], [20, 52], [4, 52]),
      make('rightLeg', 4, 12, 35, 162, [50, 164], [4, 20], [4, 36]),
      make('torso', 8, 12, 35, 72, [65, 150], [20, 20], [20, 36]),
      make('head', 8, 8, 35, 12, [65, 72], [8, 8], [40, 8]),
      make('rightArm', 4, 12, 5, 72, [20, 80], [44, 20], [44, 36]),
    ];
    return body;
  }

  const placeOf = (el) => {
    const box = el.getBoundingClientRect();
    const ground = road.getBoundingClientRect();
    return { x: (box.left + box.right) / 2 - ground.left, right: box.right - ground.left, up: ground.bottom - box.bottom };
  };
  const wait = (seconds) => new Promise((done) => { setTimeout(done, seconds * 1000); });
  const sea = () => { const el = document.querySelector('.thing-sea'); return el ? placeOf(el).right - 50 : null; };
  function* tell(w, line, seconds = 2.2) {
    say(w, line, seconds);
    yield* idle(w, seconds + 0.1);
  }
  // Walks with the glass in his hand
  function* carry(w, x, glass, speed = 250) {
    const act = walkTo(w, x, speed);
    let dt = 0;
    while (!act.next(dt).done) {
      w.pose = { ...w.pose, rightArm: -78 };
      hold(w, glass);
      dt = yield;
    }
  }
  function hold(w, glass) {
    glass.style.transform = `translate(${w.x + w.dir * 62 * size()}px, ${-w.lane - 146 * size()}px) translate(-50%, 0)`;
  }
  function* scoop(w) {
    w.dir = -1;
    yield* during(1, (t) => { w.pose = { body: 40 * Math.sin(t * Math.PI), rightArm: -60 }; });
    const glass = put(GLASS, 'set-prop');
    glass.style.width = `${34 * size()}px`;
    hold(w, glass);
    return glass;
  }

  const EVENTS = {
    // He goes himself. The sea is all the way on the left
    async dorst() {
      if (sea() === null) return false;
      window.Wakker.wake(pick([['Ik heb dorst.', 'I am thirsty.'], ['Droge mond. Van het snurken.', 'Dry mouth. From the snoring.']]));
      await wait(3);
      window.Wakker.away(true);
      await wait(1.6);
      const door = placeOf(building.querySelector('.door')).x;
      const w = await add({ avatar: Avatar.random(), lines: [['Ik ben zo terug op het dak.', 'I will be back on the roof soon.']], role: 'dak' }, door);
      Object.assign(w, { parts: parts(), deep: 1 });
      let glass;
      await new Promise((done) => {
        begin(w, (function* () {
          try {
            yield* during(0.8, (t) => { w.deep = 1 - t; w.pose = Avatar.move(w.person.avatar, 'walk', t * 2); });
            w.deep = 0;
            yield* tell(w, ['Even een glaasje water halen.', 'Just getting a glass of water.']);
            yield* walkTo(w, sea(), 250);
            glass = yield* scoop(w);
            yield* tell(w, ['Vers uit de zee.', 'Fresh from the sea.'], 1.8);
            yield* carry(w, door, glass);
            glass.remove();
            yield* during(0.8, (t) => { w.deep = t; w.pose = Avatar.move(w.person.avatar, 'walk', t * 2); });
          } finally {
            glass?.remove();
            Object.assign(w, { fade: 0, x: width() + 9999, dir: 1 }); // he is inside now
            done();
          }
        })());
      });
      window.Wakker.away(false);
      await wait(2);
      window.Wakker.wake(['PFFFT! ZOUT!', 'PFFFT! SALT!']);
      return true;
    },

    // Or somebody else does
    async vraag() {
      const w = walkers.find((one) => isFree(one));
      if (!w || sea() === null) return false;
      window.Wakker.wake(['Hé! Kan iemand een glaasje water halen?', 'Hey! Can somebody get me a glass of water?']);
      let glass;
      await new Promise((done) => {
        begin(w, (function* () {
          const { dir } = w;
          try {
            yield* idle(w, 2.4);
            yield* tell(w, pick([['Ik? Oké.', 'Me? Okay.'], ['Praat het dak tegen mij?', 'Is the roof talking to me?']]));
            const home = placeOf(window.Wakker.head).x + 40;
            yield* walkTo(w, sea(), 260);
            glass = yield* scoop(w);
            yield* carry(w, home, glass, 260);
            yield* during(0.4, () => { w.pose = { rightArm: -78 }; hold(w, glass); });
            say(w, ['Vang!', 'Catch!'], 1.4);
            const from = [w.x + w.dir * 62 * size(), w.lane + 146 * size()];
            const roof = placeOf(window.Wakker.head);
            yield* during(1.1, (t) => {
              w.pose = { rightArm: -170, high: 1.03 };
              glass.style.transform = `translate(${mix(from[0], roof.x, t)}px, ${-mix(from[1], roof.up + 40, t) - 120 * 4 * t * (1 - t)}px) translate(-50%, 0) rotate(${720 * t}deg)`;
            });
            glass.remove();
            window.Wakker.wake(['ZOUT! Maar bedankt!', 'SALT! But thank you!']);
            yield* idle(w, 1.8);
            yield* tell(w, pick([['Er stond geen kraan bij de zee.', 'There was no tap at the sea.'], ['Volgende keer neem ik limonade.', 'Next time I will bring lemonade.']]));
          } finally {
            glass?.remove();
            w.dir = dir;
            done();
          }
        })());
      });
      return true;
    },

    // A bad dream, and the building feels it
    async schrik() {
      const button = pick([...building.querySelectorAll('.windows li a')]);
      window.Wakker.wake(pick([['AAH! DE DEADLINE!', 'AAH! THE DEADLINE!'], ['AAH! IK DROOMDE VAN INTERNET EXPLORER!', 'AAH! I DREAMT ABOUT INTERNET EXPLORER!']]));
      const signs = [...building.querySelectorAll('.sign, .case')].filter((el) => !el.matches('.held, .crooked'));
      for (const one of walkers.filter(isFree)) {
        begin(one, (function* () {
          yield* during(1.6, (t, time) => { one.pose = { rightArm: 140 + snap(time, 0.06) * 8, leftArm: -140 + snap(time, 0.06, 1) * 8, y: -Math.abs(Math.sin(time * 13)) * 12 * (1 - t) }; });
        })());
      }
      for (let i = 0; i < 7; i++) {
        shake();
        signs[i]?.classList.add('crooked');
        await wait(0.28);
      }
      // One of the buttons comes off. The link still works
      const drop = placeOf(button).up - 6;
      const fall = button.animate([
        { transform: 'none' }, { offset: 0.12, transform: 'rotate(14deg)' }, { offset: 0.2, transform: 'rotate(7deg)' }, { offset: 0.28, transform: 'rotate(12deg)', easing: 'ease-in' },
        { offset: 0.5, transform: `translateY(${drop}px) rotate(-6deg)` }, { offset: 0.6, transform: `translateY(${drop - 26}px) rotate(4deg)` }, { transform: `translateY(${drop}px) rotate(3deg)` },
      ], { duration: 2400, fill: 'forwards' });
      button.style.zIndex = 5;
      await wait(1.2);
      shake();
      const one = walkers.find(isFree);
      if (one) say(one, pick([['Wat droomt díé nou?', 'What is HE dreaming about?'], ['Ik sta hier al scheef genoeg.', 'I am crooked enough as it is.']]), 2.6);
      await wait(4);
      window.Wakker.wake(['Sorry! Ik hang het zo recht. Morgen.', 'Sorry! I will fix that. Tomorrow.']);
      setTimeout(() => {
        for (const el of signs) el.classList.remove('crooked');
        fall.reverse();
        fall.finished.catch(() => {}).then(() => { fall.cancel(); button.style.zIndex = ''; });
      }, 25000);
      return true;
    },

    // You can be him for a while
    async speel() {
      if (!speler?.isFree()) return false;
      window.Wakker.wake(pick([['Weet je wat? Doe jij het maar even.', 'You know what? You do it for a while.'], ['Ik heb pauze. Jij bent mij.', 'I am on a break. You are me.']]));
      await wait(2.6);
      window.Wakker.away(true);
      shake();
      const { x, up } = placeOf(window.Wakker.head);
      const isDropped = speler.drop(x, up, { parts: parts(), name: 'Mielesgames', done: () => window.Wakker.away(false) });
      if (!isDropped) window.Wakker.away(false);
      return isDropped;
    },
  };

  async function start(kind) {
    if (isBusy || !window.Wakker?.isHome()) return false;
    isBusy = true;
    try {
      return await EVENTS[kind]();
    } catch {
      window.Wakker.away(false); // he is always back on his roof
      return false;
    } finally {
      isBusy = false;
    }
  }

  window.mieles.dak = (kind) => {
    unlock('console');
    if (isCalm) return '🧘';
    if (!EVENTS[kind]) return Object.keys(EVENTS).join(', ');
    window.Wereld?.center();
    start(kind);
    return '👑';
  };

  // From the achievement of player 1 on /prestaties: he throws the play button down again
  async function again() {
    history.replaceState(null, '', location.pathname + location.search);
    if (isCalm || !window.Eggs.unlocked().speler) return;
    for (let i = 0; i < 20 && !window.Wakker; i++) await wait(0.25); // his pictures
    await wait(0.8);
    window.Wereld?.center();
    if (!window.Wakker?.isHome() || !speler?.isFree()) return;
    isBusy = true;
    window.Wakker.wake(pick([['Zocht je deze? VANG!', 'Looking for this? CATCH!'], ['O ja. Dit knopje is van jou. Kijk uit je hoofd!', 'Oh right. This button is yours. Watch your head!'], ['Alweer? Vooruit. Van onderen!', 'Again? Fine. Heads up!']]));
    await wait(1.5);
    const { x, up } = placeOf(window.Wakker.head);
    if (speler.drop(x, up)) setTimeout(shake, 450);
    isBusy = false;
  }
  if (location.hash === '#speel') again();

  let next = performance.now() + 60000;
  return {
    move() { // every frame
      const now = performance.now();
      if (now < next) return;
      next = now + 60000;
      if (isCalm || isStage() || !window.Wakker?.isAsleep() || Math.random() > CHANCE || Date.now() - read('dak', 0) < PAUSE) return;
      start(pick(Object.keys(EVENTS))).then((isDone) => { if (isDone) write('dak', Date.now()); });
    },
  };
};
