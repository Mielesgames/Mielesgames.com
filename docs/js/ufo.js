// The UFO hat is a real one. Now and then it takes off from the head of who wears it, and tries to take somebody along.
// js/voorbijgangers.js loads this and lends its tools. In the console: mieles.ufo('mee').
//
// To add one, a line in KINDS: a generator (see the top of js/sloper.js) that gets { w, ship, other }. The ship is in the air
// then, and it goes back to his head by itself afterwards. Player 1 floats with this hat: js/speler.js.
window.Ufo = function ({ walkers, add, say, tell, put, size, begin, during, shake, clamp, mix, pick, isReady, isOrdinary, isCalm, isStage, canStop, hasRoom }) {
  const { both, unlock } = window.Eggs;
  const HIGH = 330; // where it hangs, in avatar units above the street
  const smooth = (t) => t * t * (3 - 2 * t);
  const dangling = (time) => ({ rightArm: 140 + Math.sin(time * 9) * 25, leftArm: -140 + Math.sin(time * 8) * 25, rightLeg: Math.sin(time * 7) * 28, leftLeg: -Math.sin(time * 6) * 28, body: Math.sin(time * 3) * 12 });

  // The hat as a thing of its own. x and up: where the middle of the drawing is
  function launch(w, layer) {
    const { file, frames = [file] } = Avatar.HATS.ufo;
    const el = put(`<div class="ufo-straal"></div><div class="ufo-schip">${frames.map((one) => `<img src="/assets/Hats/${one}" alt="">`).join('')}</div><p hidden></p>`, 'ufo');
    const [beam, body, words] = el.children;
    const wide = layer.hat.size * size();
    el.style.width = `${wide}px`;
    const { dir } = w; // the drawing keeps looking the way he looked
    const ship = {
      x: 0, up: 0, tilt: 0, beam: 0, fade: 1,
      home: () => ({ x: w.x + (layer.hat.x + layer.hat.size / 2 - Avatar.WIDTH / 2) * dir * size(), up: w.lane + w.lift + (Avatar.HEIGHT - 8 - layer.hat.y - layer.hat.size / 2) * size() }),
      over: (one) => ({ x: one.x, up: one.lane + HIGH * size() }),
      show() {
        el.style.transform = `translate(${ship.x.toFixed(1)}px, ${(-ship.up).toFixed(1)}px) translate(-50%, 50%)`;
        el.style.opacity = ship.fade;
        body.style.transform = `scaleX(${dir}) rotate(${(ship.tilt * dir).toFixed(1)}deg)`;
        beam.style.height = `${Math.max(0, ship.up - w.lane + wide * 0.05)}px`;
        beam.style.opacity = ship.beam;
      },
      says(line = null) {
        words.hidden = !line;
        if (line) words.innerHTML = both(line);
      },
      * talk(line, seconds, shape = () => {}) {
        ship.says(line);
        yield* during(seconds, (t, time) => { ship.hang(time); shape(time); });
        ship.says();
      },
      hang(time) {
        ship.tilt = Math.sin(time * 2.4) * 5;
        ship.show();
      },
      // to: a function, because he can move meanwhile
      * fly(to, seconds, shape = () => {}) {
        const from = { x: ship.x, up: ship.up };
        yield* during(seconds, (t, time) => {
          const goal = to();
          ship.x = mix(from.x, goal.x, smooth(t));
          ship.up = mix(from.up, goal.up, smooth(t));
          ship.tilt = clamp((goal.x - from.x) * 0.05, -18, 18) * Math.sin(t * Math.PI) + Math.sin(time * 6) * 3 * Math.sin(t * Math.PI);
          ship.show();
          shape(t, time);
        });
      },
      * light(on) { yield* during(0.35, (t, time) => { ship.beam = on ? t : 1 - t; ship.hang(time); }); },
      remove: () => el.remove(),
    };
    Object.assign(ship, ship.home());
    ship.show();
    return ship;
  }
  const looksUp = (w) => () => { w.pose = { head: -24, body: -7, rightArm: 12, leftArm: -12 }; };

  const KINDS = {
    // The text in the shop is true
    * zwaar({ w, ship }) {
      yield* ship.talk(['MEEKOMEN, AARDBEWONER.', 'COME WITH US, EARTHLING.'], 1.8, looksUp(w));
      yield* ship.light(true);
      const top = ship.up;
      yield* during(1.2, (t, time) => { w.lift = 75 * size() * smooth(t); w.pose = dangling(time); ship.hang(time); });
      ship.says(['HNNNNG...', 'HNNNNG...']);
      yield* during(1.9, (t, time) => { // it does not go up: it comes down
        w.lift = (75 - 20 * t) * size() + Math.sin(time * 31) * 3;
        w.pose = dangling(time);
        ship.up = top - 55 * size() * t + Math.sin(time * 37) * 3;
        ship.tilt = Math.sin(time * 29) * 6;
        ship.show();
      });
      ship.says(['TE ZWAAR.', 'TOO HEAVY.']);
      ship.beam = 0;
      const from = w.lift;
      yield* during(0.28, (t, time) => { w.lift = from * (1 - t * t); ship.hang(time); });
      shake();
      yield* during(1.4, (t, time) => { w.pose = Avatar.move(w.person.avatar, 'crouch', Math.max(0, 1 - t * 1.6), 0); ship.hang(time); });
      ship.says();
      say(w, pick([['Dat zijn mijn BOTTEN.', 'Those are my BONES.'], ['Ik had net gegeten.', 'I just had lunch.']]), 2);
      yield* during(2.1, (t, time) => { w.pose = { head: -16, rightArm: -110 + Math.sin(time * 13) * 12 }; ship.hang(time); });
    },
    // And back again. Nearly the same
    * mee({ w, ship, swap }) {
      yield* ship.talk(['MEEKOMEN, AARDBEWONER.', 'COME WITH US, EARTHLING.'], 1.6, looksUp(w));
      yield* ship.light(true);
      say(w, ['Ik heb om vier uur de tandarts!', 'I have the dentist at four!'], 1.8);
      const inside = () => Math.max(0, ship.up - w.lane);
      const aboard = (t, time) => { w.lift = inside() * smooth(t); w.scale = mix(1, 0.05, t ** 2); w.pose = { ...dangling(time), spin: 360 * t * t }; ship.hang(time); };
      yield* during(1.9, aboard);
      w.fade = 0;
      yield* ship.light(false);
      const here = { x: ship.x, up: ship.up };
      const side = w.dir;
      yield* ship.fly(() => ({ x: here.x + side * 420 * size(), up: here.up + 420 * size() }), 0.9, (t) => { ship.fade = Math.min(1, 2 - 2 * t); });
      yield* during(2.4, () => {});
      if (swap) w.parts = swap.bare;
      ship.x = here.x - side * 420 * size();
      yield* ship.fly(() => here, 1.1, (t) => { ship.fade = Math.min(1, 2 * t); });
      yield* ship.light(true);
      w.fade = 1;
      yield* during(1.5, (t, time) => aboard(1 - t, time));
      Object.assign(w, { lift: 0, scale: 1 });
      yield* ship.light(false);
      yield* ship.talk(['KLAAR. ALLES ZIT ER WEER OP.', 'DONE. EVERYTHING IS BACK ON.'], 1.9, (time) => { w.pose = { body: Math.sin(time * 7) * 9, head: Math.sin(time * 9) * 14 }; });
      if (!swap) return;
      say(w, ['Dit is niet mijn been.', 'This is not my leg.'], 2);
      yield* during(2.1, (t) => { w.pose = { head: 22, body: 8, rightLeg: -46 * Math.sin(Math.min(1, t * 2) * Math.PI / 2), leftLeg: 4, rightArm: 30, leftArm: -30 }; ship.hang(t * 2.1); });
      yield* ship.talk(['DIE HADDEN WE OVER.', 'WE HAD THAT ONE LEFT.'], 1.8);
    },
    // Somebody else, who is not wearing it
    * ander({ w, ship, other }) {
      const b = other.w;
      const look = () => { w.dir = Math.sign(b.x - w.x) || w.dir; };
      look();
      yield* ship.talk(['JOU KENNEN WE AL.', 'WE KNOW YOU ALREADY.'], 1.5, looksUp(w));
      say(w, ['Hé! Mijn hoed!', 'Hey! My hat!'], 1.6);
      yield* ship.fly(() => ship.over(b), 1.3, (t, time) => { w.pose = { rightArm: -100 + Math.sin(time * 14) * 14, body: 6 }; });
      other.pose = looksUp({ get pose() { return null; }, set pose(value) { other.now = value; } });
      other.pose();
      yield* ship.light(true);
      say(b, ['Ik ben alleen aan het WANDELEN!', 'I am just out for a WALK!'], 1.9);
      const waits = (time) => { w.pose = { rightArm: 100 + Math.sin(time * 3) * 6, head: -10 }; };
      yield* during(1.3, (t, time) => { b.lift = 95 * size() * smooth(t); other.now = dangling(time); ship.hang(time); waits(time); });
      const scan = (time) => { b.lift = 95 * size() + Math.sin(time * 4) * 4; other.now = { ...dangling(time), spin: time * 170 }; waits(time); };
      yield* ship.talk(['SCANNEN...', 'SCANNING...'], 2.1, scan);
      yield* ship.talk(pick([['GEVONDEN: 1 BROODJE KAAS.', 'FOUND: 1 CHEESE SANDWICH.'], ['GEEN INTELLIGENT LEVEN. WEL VEEL ZAKPLUIS.', 'NO INTELLIGENT LIFE. LOTS OF POCKET FLUFF.']]), 2.1, (time) => { b.lift = 95 * size() + Math.sin(time * 4) * 4; other.now = dangling(time); waits(time); });
      yield* during(0.7, (t, time) => { b.lift = 95 * size() * (1 - smooth(t)); other.now = dangling(time); ship.hang(time); });
      b.lift = 0;
      other.now = null;
      yield* ship.light(false);
      say(b, ['Kan dat de volgende keer op afspraak?', 'Could you make an appointment next time?'], 2.2);
      yield* during(2.3, (t, time) => { waits(time); ship.hang(time); });
      say(w, ['Sorry. Hij is nog in opleiding.', 'Sorry. It is still in training.'], 1.8);
    },
  };

  // The other one waits, and does what the ship makes him do
  function* taken(b, other) {
    const { dir } = b;
    try {
      for (let time = 0; !other.isOver && time < 40; time += yield) b.pose = other.now || Avatar.move(b.person.avatar, 'idle', time / 2.6);
    } finally {
      Object.assign(b, { lift: 0, dir });
    }
  }
  // The same person with one leg of somebody else
  async function swapped(avatar) {
    const legs = Avatar.ITEMS.filter(({ part, item }) => part === 'rightLeg' && item !== avatar.parts.rightLeg.item);
    const look = { ...avatar, parts: { ...avatar.parts, rightLeg: { item: pick(legs).item } } };
    return { bare: await Avatar.layers({ ...look, hat: undefined }), worn: await Avatar.layers(look) };
  }
  function* flying(w, kind, b) {
    const { dir, parts, person: { avatar } } = w;
    const layer = parts.find(({ hat }) => hat);
    const other = b && { w: b, now: null, isOver: false };
    let after = parts;
    let ship = null;
    let ready = null;
    let isLost = false;
    Promise.all([Avatar.layers({ ...avatar, hat: undefined }), kind === 'mee' ? swapped(avatar) : null]).then((all) => { ready = all; }).catch(() => { isLost = true; });
    if (other) begin(b, taken(b, other));
    try {
      yield* tell(w, pick([['Zoemt mijn hoed?', 'Is my hat humming?'], ['Er tikt iets op mijn hoofd. Van binnenuit.', 'Something is knocking on my head. From inside.']]), 1.8);
      while (!ready && !isLost) yield;
      if (isLost) return;
      const [bare, swap] = ready;
      ship = launch(w, layer);
      w.parts = bare;
      yield* ship.fly(() => ship.over(w), 1.3, looksUp(w));
      window.Opkijken?.now?.see('ufo', w);
      yield* KINDS[kind]({ w, ship, other, swap });
      if (swap) after = swap.worn;
      if (other) other.isOver = true;
      yield* ship.fly(ship.home, 1.1, () => { w.pose = {}; });
      ship.remove();
      w.parts = after;
      yield* tell(w, pick([['Zit weer.', 'It is back on.'], ['Hij bedoelt het goed.', 'It means well.'], ['Voortaan neem ik een pet.', 'From now on I will wear a cap.']]), 1.7);
    } finally {
      if (other) other.isOver = true;
      ship?.remove();
      Object.assign(w, { parts: after, dir, lift: 0, scale: 1, fade: 1 });
    }
  }

  const DONE = new WeakMap(); // who wears it: when it takes off, or Infinity
  const isFree = (w) => isReady(w) && isOrdinary(w) && !w.isShy && !w.isSure && !w.plan && !w.plot && !w.ride && !w.person.isAsked && !w.person.role;
  // Not at the edge: what it says has to fit
  const hasPlace = (w) => { const { left, right } = window.Wereld?.view() || { left: 0, right: innerWidth }; const edge = Math.min(190, (right - left) * 0.3); return w.x > left + edge && w.x < right - edge; };
  function start(w, kind = null) {
    if (!hasPlace(w)) return false;
    const [b] = walkers.filter((one) => one !== w && (isFree(one) || (one.isUfoGuest && isReady(one))) && Math.abs(one.x - w.x) > 110 * size() && Math.abs(one.x - w.x) < 620).sort((one, two) => Math.abs(one.x - w.x) - Math.abs(two.x - w.x));
    if (kind === 'ander' && !b) return false;
    const chosen = kind || window.Afwisseling.choose(Object.keys(KINDS).filter((one) => one !== 'ander' || b), { group: 'ufo', must: true });
    DONE.set(w, Infinity);
    begin(w, flying(w, chosen, chosen === 'ander' ? b : null));
    return true;
  }

  window.mieles.ufo = (kind) => {
    unlock('console');
    if (kind && !Object.hasOwn(KINDS, kind)) return Object.keys(KINDS).join(', ');
    if (isCalm) return '🧘';
    window.Wereld?.center();
    const person = (avatar) => ({ avatar, lines: [['Hoi.', 'Hi.']], isPlain: true });
    add(person({ ...Avatar.random(), hat: 'ufo' }), 'left').then((w) => { Object.assign(w, { visits: false, isSure: true, ufo: kind || pick(['zwaar', 'mee']) }); }).catch(() => {});
    if (kind === 'ander') add(person({ ...Avatar.random(), hat: undefined }), 'right').then((w) => { Object.assign(w, { visits: false, isSure: true, isUfoGuest: true }); }).catch(() => {});
    return '🛸';
  };

  return {
    // Every frame, for everybody. True: it takes off now
    move(w) {
      if (isCalm || w.person.avatar.hat !== 'ufo' || w.act || isStage() || !isReady(w) || !w.parts.some(({ hat }) => hat)) return false;
      if (w.ufo) {
        const kind = w.ufo;
        w.ufoSince ??= performance.now();
        if (performance.now() - w.ufoSince < 1500 || !start(w, kind)) return false;
        w.ufo = null;
        return true;
      }
      if (!isFree(w)) return false;
      if (!DONE.has(w)) DONE.set(w, Math.random() < 0.65 ? performance.now() + 2500 + Math.random() * 6000 : Infinity);
      return performance.now() > DONE.get(w) && canStop(w) && hasRoom(w) && start(w);
    },
  };
};
