// The drawings in chalk that Bart makes on the wall (sketch() in js/vrienden.js) are sometimes real for everybody, not only for player 1
// (js/krijt.js). Somebody goes in through the door and comes out somewhere else, climbs the ladder, or takes the cat home.
// js/voorbijgangers.js loads this and lends its tools. SCENES are for js/toneel.js, with an act instead of a script.
// rare: the chance that it is allowed when somebody sees that drawing. In the console: mieles.voorbij('krijt-deur-echt'), or
// mieles.krijt('deur') for only the drawing. Click on a drawing and it does something too.
window.KrijtEcht = function ({ building, road, say, tell, put, size, during, idle, walkTo, snap, shake, clamp, mix, pick, width, walkers, pose }) {
  const { both, unlock } = window.Eggs;
  const WALL = 74; // where the wall begins, above the street: the same as in js/vrienden.js
  // The umbrella is Claude's: TEKENLIJST.md
  const UMBRELLA = '<svg viewBox="0 0 120 130" aria-hidden="true"><g stroke="#120b24" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path fill="none" d="M60 52v62c0 14-18 14-18 2"/><path fill="#e84393" d="M6 54C10 22 34 6 60 6s50 16 54 48c-9-9-19-9-27 0-9-9-18-9-27 0-9-9-18-9-27 0-8-9-18-9-27 0z"/><path fill="none" stroke-width="3" d="M33 54c2-22 12-38 27-48 15 10 25 26 27 48"/></g></svg>';

  const entryOf = (trace) => window.Krijt?.list.find((one) => Math.abs(one.x - trace.x) < 2);
  const place = (art, turn = 0, flip = 1, up = WALL) => { art.el.style.transform = `translate(${art.x}px, ${-up}px) translate(-50%, 0) rotate(${turn}deg) scaleX(${flip})`; };
  function words(line, x, up, seconds = 1.8) {
    const el = put(both(line), 'friend-words');
    el.style.transform = `translate(${x}px, ${-up}px)`;
    setTimeout(() => el.remove(), seconds * 1000);
    return el;
  }

  // ---------- the door ----------
  function open(art, isOpen) {
    if (!art.el.querySelector('.krijt-gat')) art.el.insertAdjacentHTML('afterbegin', '<i class="krijt-gat"></i>');
    void art.el.offsetWidth; // so it turns the first time as well
    art.el.classList.toggle('is-open', isOpen);
  }
  // one stands in front of it. set: gives him a pose, because somebody can also be a puppet
  function* enter(one, art, set) {
    open(art, true);
    yield* during(0.6, () => set({ rightArm: -88, body: 4 }));
    yield* during(0.9, (t, time) => { one.deep = t; set(Avatar.move(one.person.avatar, 'walk', time * 1.4)); });
    open(art, false);
    yield* during(0.6, () => {});
  }
  function* leave(one, art, set) {
    if (art) open(art, true);
    yield* during(0.4, () => {});
    yield* during(0.8, (t, time) => { one.deep = 1 - t; set(Avatar.move(one.person.avatar, 'walk', time * 1.4)); });
    one.deep = 0;
    if (art) open(art, false);
  }
  // White from head to toe, and after a while it blows off
  function dust(one, seconds = 11) {
    one.el.classList.add('is-krijt');
    setTimeout(() => one.el.classList.remove('is-krijt'), seconds * 1000);
  }
  // Where he comes out again. Every one is a generator that starts when he is inside, and ends with him on the street
  const front = () => { const box = building.querySelector('.door').getBoundingClientRect(); return (box.left + box.right) / 2 - road.getBoundingClientRect().left; };
  const OUT = {
    * voordeur(w, art) {
      yield* during(1.2, () => {});
      w.x = front();
      yield* leave(w, null, (shape) => { w.pose = shape; });
      dust(w);
      yield* tell(w, ['Dit is de VOORdeur. Hoe dan?', 'This is the FRONT door. How?'], 2);
      yield* tell(w, ['En waarom ben ik wit?', 'And why am I white?'], 1.8);
    },
    * klein(w, art) {
      yield* during(1.6, () => {});
      w.scale = 0.42;
      yield* leave(w, art, (shape) => { w.pose = shape; });
      yield* tell(w, ['Daarbinnen was alles heel groot.', 'Everything was very big in there.'], 2.2);
      yield* during(1.2, (t, time) => { w.pose = { head: Math.sin(time * 8) * 16 }; });
      yield* tell(w, ['...Hier ook.', '...Out here too.'], 1.7);
      yield* during(0.5, (t) => { w.scale = mix(0.42, 1, t) + Math.sin(t * Math.PI) * 0.18; w.pose = { rightArm: 130 * (1 - t), leftArm: -130 * (1 - t) }; });
      w.scale = 1;
      shake();
      yield* tell(w, ['Plop. Hè, hè.', 'Pop. There we go.'], 1.6);
    },
    // The one who lives there goes for a walk
    * ruil(w, art) {
      yield* during(0.8, () => {});
      open(art, true);
      yield* during(0.4, () => {});
      const way = art.x < width() / 2 ? 1 : -1;
      yield* stroll(art, way, [['Eindelijk. Hij past op mijn huis.', 'At last. He is minding my house.'], ['Doei! De zon moet om zes uur uit!', 'Bye! The sun goes off at six!']]);
      yield* leave(w, art, (shape) => { w.pose = shape; });
      w.dir = way;
      dust(w, 7);
      yield* tell(w, ['Waar is hij heen? Hij zou suiker halen.', 'Where did he go? He was getting sugar.'], 2.4);
      yield* tell(w, ['Ik heb nu een huis van strepen.', 'I own a house made of lines now.'], 2);
    },
    // Not welcome
    * eruit(w, art) {
      yield* during(0.7, () => {});
      words(['HÉ! VOETEN VEGEN!', 'HEY! WIPE YOUR FEET!'], art.x, WALL + art.high + 12, 1.6);
      yield* during(1.2, (t, time) => { place(art, snap(time, 0.06) * 3); });
      place(art);
      open(art, true);
      w.deep = 0;
      shake();
      const from = w.x;
      const way = from < width() / 2 ? 1 : -1;
      w.dir = way;
      yield* during(0.8, (t) => {
        w.x = from + way * 150 * t;
        w.lift = 300 * size() * t * (1 - t);
        w.pose = { spin: 360 * t, rightArm: 120, leftArm: -120 };
      });
      w.lift = 0;
      open(art, false);
      yield* during(1.1, (t) => { w.pose = pose('death', 'pannenkoek', Math.min(1, 0.3 + t)); });
      yield* tell(w, ['Ze hebben daar een deurmat. Getekend. Hoe veeg je dan?', 'They have a doormat in there. Drawn. How do you wipe on that?'], 2.8);
    },
  };

  // The stick figure of the room behind the door
  function* stroll(art, way, lines) {
    const el = put(window.Krijt.MAN || '', 'krijt-man');
    el.style.width = `${88 * size()}px`;
    try {
      let x = art.x;
      const { left, right } = window.Wereld?.view() || { left: 0, right: width() };
      const goal = way > 0 ? Math.min(right + 80, art.x + 900) : Math.max(left - 80, art.x - 900);
      let told = 0;
      for (let time = 0; (goal - x) * way > 0; ) {
        const dt = yield;
        time += dt;
        x += way * 125 * dt;
        const up = mix(WALL, 16, Math.min(1, time * 1.6));
        el.style.opacity = clamp((goal - x) * way / 60, 0, 1);
        el.style.transform = `translate(${x}px, ${-up - Math.abs(Math.sin(time * 9)) * 9}px) translate(-50%, 0) rotate(${Math.sin(time * 9) * 6}deg)`;
        if (told < lines.length && time > told * 2.2 + 0.2) words(lines[told++], x + way * 60, 210 * size() + 20, 2);
        if (time > 9) break;
      }
    } finally {
      el.remove();
    }
  }

  function* door(w, art, ways = Object.keys(OUT)) {
    const { dir } = w;
    w.x = art.x;
    try {
      yield* enter(w, art, (shape) => { w.pose = shape; });
      const way = ways[window.Afwisseling?.choose(ways.map((_, i) => i), { group: 'krijtdeur', must: true }) ?? 0];
      yield* OUT[way](w, art);
    } finally {
      Object.assign(w, { deep: 0, lift: 0, dir });
    }
  }
  const knock = (w, seconds) => during(seconds, (t, time) => { w.pose = { rightArm: -100 + Math.max(0, Math.sin(time * 18)) * 14, body: 4 }; });

  // ---------- what somebody does who comes by later ----------
  // Off the wall: nobody else finds it there
  function take(trace, art) {
    trace.remove = () => {};
    window.Sporen.take(trace);
    window.Krijt.drop(art);
  }
  const SCENES = {
    'krijt-deur-echt': { sees: 'krijt-deur', near: 0, rare: 0.45, * act(w, trace) {
      const art = entryOf(trace);
      if (!art) return;
      yield* tell(w, pick([['Een deur. Zo plat als een dubbeltje.', 'A door. As flat as a pancake.'], ['Wie tekent er nou een deur?', 'Who draws a door?']]), 1.8);
      yield* knock(w, 0.8);
      say(w, ['Hij... gaat OPEN?!', 'It is... OPENING?!'], 1.6);
      open(art, true);
      yield* during(1.5, (t, time) => { w.pose = { rightArm: 120 + snap(time, 0.07) * 8, leftArm: -120 + snap(time, 0.07, 1) * 8, body: -8 }; });
      yield* door(w, art);
    } },
    // He did nothing. Somebody in there wants to go out
    'krijt-deur-bezoek': { sees: 'krijt-deur', near: 120, rare: 0.5, * act(w, trace) {
      const art = entryOf(trace);
      if (!art) return;
      yield* idle(w, 0.8);
      open(art, true);
      say(w, ['Hè?', 'Huh?'], 1);
      yield* during(0.8, () => { w.pose = { head: -12, body: -8 }; });
      const way = art.x < w.x ? 1 : -1; // right past him
      const walk = stroll(art, way, [['Mooi weer. Wie heeft dat ingekleurd?', 'Nice weather. Who coloured it in?'], ['Dag. Jij bent dik, zeg.', 'Hello. My, you are thick.']]);
      for (let time = 0; !walk.next(time ? yield : 0).done; time = 1) w.pose = { rightArm: 10, leftArm: -10, head: 4 };
      open(art, false);
      w.dir = way;
      yield* tell(w, pick([['Ik ben niet dik. Ik heb een ZIJKANT.', 'I am not thick. I have a SIDE.'], ['Vandaag vertel ik aan niemand wat ik zag.', 'I will tell nobody about my day.']]), 2.4);
    } },
    'krijt-ladder-dak': { sees: 'krijt-ladder', near: 0, rare: 0.7, * act(w, trace) {
      const art = entryOf(trace);
      if (!art) return;
      const top = WALL + art.high - w.lane - 150 * size();
      const climbing = (time) => ({ rightArm: 160 + Math.sin(time * 9) * 16, leftArm: -160 + Math.sin(time * 9) * 16, rightLeg: Math.sin(time * 9) * 20, leftLeg: -Math.sin(time * 9) * 20 });
      say(w, ['Hij houdt! Hij HOUDT!', 'It holds! It HOLDS!'], 1.8);
      yield* during(3, (t, time) => { w.lift = top * t; w.pose = climbing(time); });
      yield* tell(w, pick([['Ik zie mijn huis! Er brandt licht. Ik woon alleen.', 'I can see my house! The light is on. I live alone.'], ['Hoi mam! O. Dat is een boom.', 'Hi mum! Oh. That is a tree.']]), 2.6);
      const el = put(UMBRELLA, 'set-prop');
      el.style.width = `${130 * size()}px`;
      const from = w.x;
      const way = from < width() / 2 ? 1 : -1;
      const over = () => { el.style.transform = `translate(${w.x}px, ${-w.lane - w.lift - 170 * size()}px) translate(-50%, 0)`; };
      try {
        over();
        w.dir = way;
        say(w, ['Gelukkig heb ik een paraplu.', 'Good thing I brought an umbrella.'], 2.2);
        yield* during(0.9, () => { w.pose = { rightArm: 172, leftArm: -10 }; over(); });
        yield* during(3.2, (t, time) => {
          w.lift = top * (1 - t);
          w.x = clamp(from + way * 150 * t + Math.sin(time * 2.4) * 16, 55, width() - 55);
          w.pose = { rightArm: 172, leftArm: -20, rightLeg: Math.sin(time * 2.4) * 14, leftLeg: Math.sin(time * 2.4) * 10, body: Math.sin(time * 2.4) * 7 };
          over();
        });
        w.lift = 0;
      } finally {
        el.remove();
      }
      yield* tell(w, ['Perfecte landing. En niemand die een cijfer geeft.', 'Perfect landing. And nobody to give me a score.'], 2.4);
    } },
    // It only moves when nobody looks
    'krijt-astronaut-loopt': { sees: 'krijt-amogus', near: 170, rare: 0.7, * act(w, trace) {
      const art = entryOf(trace);
      if (!art) return;
      const way = Math.sign(w.x - art.x) || 1;
      const step = function* (far) { // behind his back
        const from = art.x;
        yield* during(0.7, (t, time) => {
          art.x = trace.x = from + way * far * t;
          place(art, Math.sin(time * 18) * 6, 1, WALL + Math.abs(Math.sin(time * 18)) * 6);
          w.pose = Avatar.move(w.person.avatar, 'idle', time / 2.6);
        });
        place(art);
      };
      yield* tell(w, ['Leuk. Een astronaut.', 'Nice. An astronaut.'], 1.6);
      w.dir = way;
      yield* step(45);
      w.dir = -way;
      yield* tell(w, ['Stond hij niet verder weg?', 'Was it not further away?'], 2);
      w.dir = way;
      yield* step(65);
      w.dir = -way;
      yield* tell(w, ['Oké. Ik knipper gewoon niet meer.', 'Right. I just will not blink any more.'], 2);
      yield* during(1.8, (t, time) => { w.pose = { head: 8, body: 10, x: snap(time, 0.05) * t * 3 }; });
      say(w, ['Mijn ogen. MIJN OGEN.', 'My eyes. MY EYES.'], 1.3);
      yield* during(0.3, () => { w.pose = { head: 22, rightArm: -150, leftArm: -150 }; });
      yield* step(Math.max(0, Math.abs(w.x - art.x) - 30));
      yield* during(0.8, () => { w.pose = { head: -8 }; });
      say(w, ['AAAH! HOI!', 'AAAH! HELLO!'], 1.4);
      yield* walkTo(w, clamp(w.x + way * 260, 60, width() - 60), 300);
    } },
    // He did not order a cat
    'krijt-kat-mee': { sees: 'krijt-kat', near: 75, * act(w, trace) {
      const art = entryOf(trace);
      if (!art) return;
      yield* tell(w, ['Poes poes poes.', 'Here, kitty.'], 1.5);
      yield* during(1.6, (t, time) => { w.pose = { body: 14, rightArm: -78 + Math.sin(time * 8) * 12 }; });
      words(['Prrrrr.', 'Purrrrr.'], art.x, WALL + art.high + 8, 1.6);
      yield* during(1.4, (t, time) => { w.pose = { body: 14, rightArm: -78 + Math.sin(time * 8) * 12 }; place(art, snap(time, 0.08) * 2); });
      yield* tell(w, ['Nou, dag poes.', 'Well, goodbye kitty.'], 1.4);
      take(trace, art);
      try {
        const way = w.x < width() / 2 ? 1 : -1;
        const goal = clamp(w.x + way * 360, 70, width() - 70);
        w.dir = way;
        const from = art.x;
        const follow = (dt, time) => { // the drawing looks to the left
          const to = w.x - way * 105 * size();
          art.x += clamp(to - art.x, -240 * dt, 240 * dt);
          const hop = Math.abs(to - art.x) > 3 ? Math.abs(Math.sin(time * 13)) * 12 : 0;
          place(art, 0, art.x < w.x ? -1 : 1, mix(WALL, w.lane, Math.min(1, time * 1.5)) + hop);
        };
        const walk = walkTo(w, goal);
        let last = from;
        for (let time = 0, dt = 0; !walk.next(dt).done; time += dt) { follow(dt, time); dt = yield; last = time; }
        w.dir = -way;
        let dt = 0;
        const chat = tell(w, ['Ik heb helemaal geen kat besteld.', 'I did not order a cat at all.'], 2.2);
        while (!chat.next(dt).done) { last += dt; follow(dt, Math.max(1, last)); dt = yield; }
        words(['Miauw.', 'Meow.'], art.x, w.lane + art.high + 12, 1.6);
        yield* idle(w, 1.7);
        yield* tell(w, ['...Je heet Streep. We gaan naar huis.', '...Your name is Stripe. We are going home.'], 2.4);
        // Together out of the picture
        w.dir = way;
        const { left, right } = window.Wereld?.view() || { left: 0, right: width() };
        const home = walkTo(w, way > 0 ? right + 190 : left - 190);
        dt = 0;
        while (!home.next(dt).done) { last += dt; follow(dt, Math.max(1, last)); dt = yield; }
      } finally {
        art.el.remove();
      }
    } },
  };
  window.Toneel?.add({ scenes: SCENES });

  // ---------- by itself: for the console, and for scenes that are asked for ----------
  const NAMES = { amogus: ['een astronaut', 'an astronaut'], deur: ['een deur', 'a door'], ladder: ['een ladder', 'a ladder'], koekje: ['een koekje', 'a biscuit'], kat: ['een kat', 'a cat'] };
  function draw(kind, x) {
    const { box, size: [wide, tall], lines, fill } = window.Krijt.CHALK[kind];
    const scale = size() / 0.75;
    for (const old of [...window.Sporen.list]) if (old.isWall && Math.abs(old.x - x) < 160) window.Sporen.drop(old);
    const el = put(`<svg viewBox="0 0 ${box.join(' ')}">${lines.map((d) => `<path d="${d}"/>`).join('')}</svg>`, 'friend-chalk');
    Object.assign(el.style, { width: `${wide * scale}px`, height: `${tall * scale}px` });
    const art = window.Krijt.add({ kind, el, x, high: tall * scale });
    place(art);
    const paths = el.querySelectorAll('path');
    paths[0].style.fill = fill;
    if (kind === 'amogus') paths[2].style.fill = '#bfe8f5';
    return window.Sporen.leave({ tag: `krijt-${kind}`, name: NAMES[kind], isWall: true, x, remove() {
      window.Krijt.drop(art);
      el.classList.add('is-gone');
      setTimeout(() => el.remove(), 900);
    } });
  }
  if (window.Toneel) {
    for (const kind of Object.keys(NAMES)) window.Toneel.walls[`krijt-${kind}`] = (x) => draw(kind, x);
    window.Toneel.walls.krijt = (x) => draw(pick(Object.keys(NAMES)), x);
  }
  window.mieles.krijt = (kind) => {
    unlock('console');
    if (!NAMES[kind]) return Object.keys(NAMES).join(', ');
    window.Wereld?.center();
    draw(kind, width() * (kind === 'deur' ? 0.72 : 0.6));
    return '🖍️';
  };

  // ---------- somebody touches it: player 1 with E, or the visitor with a click ----------
  const BITE = [['*hap* Krijt. Het smaakt naar krijt.', '*bite* Chalk. It tastes of chalk.'], ['*hap* Met een vleugje muur.', '*bite* With a hint of wall.'], ['*hap* Ik kan niet meer stoppen.', '*bite* I cannot stop any more.'], ['*hap* Op. Ik heb kunst gegeten.', '*bite* All gone. I ate art.']];
  // Gives what player 1 says about it, or null
  function touch(art) {
    const trace = window.Sporen.list.find((one) => one.isWall && Math.abs(one.x - art.x) < 2);
    if (trace?.isBusy) return null; // somebody is doing something with it
    art.touched = (art.touched || 0) + 1;
    const above = WALL + art.high + 10;
    if (art.kind === 'koekje') {
      const n = Math.min(4, art.touched);
      art.el.style.clipPath = `inset(-10% -10% -10% ${n * 25}%)`;
      if (n === 4) {
        if (trace) window.Sporen.take(trace);
        window.Krijt.drop(art);
        setTimeout(() => art.el.remove(), 900);
      }
      return BITE[n - 1];
    }
    if (art.kind === 'kat') {
      words(art.touched % 3 ? ['Prrrrr.', 'Purrrrr.'] : ['MIAUW. Genoeg.', 'MEOW. Enough.'], art.x, above, 1.5);
      art.el.classList.remove('does-krijt');
      void art.el.offsetWidth;
      art.el.classList.add('does-krijt');
      return null;
    }
    if (art.kind === 'amogus' && trace) { // it goes away from him
      const far = (art.touched % 2 ? 1 : -1) * 70;
      const x = clamp(art.x + far, 70, width() - 70);
      art.x = trace.x = x;
      art.el.style.transition = 'transform 0.35s steps(4), opacity 0.8s';
      place(art);
      return ['Hij ging opzij! Dat zagen jullie ook, toch?', 'It moved! You all saw that, right?'];
    }
    return null;
  }
  const DOORBELL = [['Bezet!', 'Occupied!'], ['Ik sta onder de douche!', 'I am in the shower!'], ['Wij kopen niks aan de muur.', 'We do not buy anything at the wall.'], ['Doe dicht! Het tocht hier plat.', 'Shut it! There is a flat draught in here.']];
  road.addEventListener('click', (event) => {
    const el = event.target.closest?.('.friend-chalk');
    const art = el && window.Krijt?.list.find((one) => one.el === el);
    if (!art) return;
    const above = WALL + art.high + 10;
    if (art.kind === 'deur') {
      art.rings = (art.rings || 0) + 1;
      words(DOORBELL[(art.rings - 1) % DOORBELL.length], art.x, above, 1.9);
      open(art, true);
      setTimeout(() => open(art, false), 1100);
    } else if (art.kind === 'ladder') words(['Van onderen!', 'Look out below!'], art.x, above, 1.5);
    else {
      const line = touch(art);
      if (line) words(art.kind === 'koekje' ? ['Krak.', 'Crunch.'] : ['...', '...'], art.x, above, 1.2);
    }
  });

  return window.KrijtEcht.now = {
    touch,
    // For Bart himself, and for a friend who is a puppet of his act: see deur in js/vrienden.js
    door,
    * guest(guest, art) {
      const set = (shape) => { guest.order = () => shape; };
      try {
        yield* enter(guest, art, set);
        yield* during(1.4, () => {});
        yield* leave(guest, art, set);
      } finally {
        guest.deep = 0;
        guest.order = null;
      }
      dust(guest);
    },
  };
};
