// Somebody with a spray can on the street of the homepage. He puts a drawing on the wall (assets/Home/marogus.png, drawn by the
// boss of this site), and it stays there for a while: js/sporen.js. Who comes by later has something to say about it, and an
// officer (js/boef.js) wants to know whose it is. Sometimes the drawing gets bored, and climbs off the wall.
// js/voorbijgangers.js loads this. In the console: mieles.voorbij('graffiti').
window.Graffiti = function ({ building, road, walkers, say, size, begin, during, walkTo, snap, clamp, mix, pick, width, put, tell }) {
  const HIGH = 170; // on a big screen, in pixels
  const WALL = 74; // where the wall begins, above the street
  const CAN = '<svg viewBox="0 0 26 50" aria-hidden="true"><g stroke="#120b24" stroke-width="3" stroke-linejoin="round"><path fill="#b9b4c6" d="M8 8h10v8H8z"/><path fill="#fff" d="M10 2h6v6h-6z"/><path fill="#e0312b" d="M3 16h20v32H3z"/><path fill="#ffdf8a" d="M3 26h20v10H3z"/></g></svg>';
  const fresh = (list, key) => list[window.Afwisseling.choose(list.map((one, i) => String(i)), { group: `graffiti ${key}`, must: true })];

  // On the building, but not on the door and not on Sans
  function spot(from) {
    const half = HIGH * 0.37 * size() / 0.75;
    const ground = road.getBoundingClientRect();
    const box = (el) => { const { left, right } = el.getBoundingClientRect(); return [left - ground.left, right - ground.left]; };
    const [left, right] = box(building).map((one) => clamp(one, 0, width()));
    const door = box(building.querySelector('.door'));
    const middle = (door[0] + door[1]) / 2;
    let x = clamp(from, left + half + 20, Math.min(right, box(building.querySelector('.sans'))[0]) - half - 20);
    if (width() > 700 && Math.abs(x - middle) < 128 + half) x = middle + (x < middle ? -1 : 1) * (138 + half);
    return { x, half };
  }
  window.Graffiti.spot = spot; // js/boef.js hangs a poster there
  function hang(x) {
    for (const old of [...window.Sporen.list]) if (old.isWall && Math.abs(old.x - x) < 170) window.Sporen.drop(old); // over the old one
    const el = put('<img src="/assets/Home/marogus.png" alt="">', 'graffiti');
    el.style.height = `${HIGH * size() / 0.75}px`;
    el.style.transform = `translate(${x}px, ${-WALL}px) translate(-50%, 0)`;
    return { el, x, remove() {
      el.classList.add('is-gone');
      setTimeout(() => el.remove(), 900);
    } };
  }
  const leave = (art, here = walkers) => window.Sporen.leave({ tag: 'graffiti', name: ['een schildering', 'a painting'], isWall: true, x: art.x, remove: art.remove }, here);
  if (window.Toneel) window.Toneel.walls.graffiti = (x) => leave(hang(spot(x).x), []); // for the console

  // The officer has seen it
  function* visit(c, w, art) {
    const { dir } = c;
    c.isPatrol = true; // a thief goes first: js/boef.js
    const speak = function* (one, line) {
      (one === c ? w : c).talk = 0;
      yield* tell2(one, line);
    };
    const tell2 = function* (one, line) {
      say(one, line, 2.3);
      yield* during(2.4, (t, time) => { c.pose = { ...Avatar.move(c.person.avatar, 'idle', time / 2.6), rightArm: one === c ? -70 : 4 }; });
    };
    try {
      yield* walkTo(c, clamp(w.x + (c.x < w.x ? -92 : 92) * size() / 0.75, 40, width() - 40), 170);
      c.dir = Math.sign(w.x - c.x) || 1;
      for (const [who, ...line] of fresh([
        [[0, 'Is dat van jou?', 'Is that yours?'], [1, 'Nee. Van de spuitbus.', 'No. The spray can did it.'], [0, 'Dan arresteer ik de spuitbus.', 'Then I am arresting the spray can.'], [1, 'Hij is leeg. Hij gaat vrijwillig mee.', 'It is empty. It will come quietly.']],
        [[0, 'Mag dat hier?', 'Is that allowed here?'], [1, 'De baas van de site heeft hem zelf getekend.', 'The boss of this site drew it himself.'], [0, 'O. Dan is het kunst.', 'Oh. Then it is art.'], [0, 'Doorspuiten.', 'Carry on.']],
        [[0, 'Dat snorretje is verdacht.', 'That moustache is suspicious.'], [1, 'Hij is loodgieter. Denk ik.', 'He is a plumber. I think.'], [0, 'Ik hou hem in de gaten. Hij mij ook, zie ik.', 'I am keeping an eye on him. He is on me too, I see.']],
      ], 'agent')) yield* speak(who ? w : c, line);
    } finally {
      art.isChecked = true;
      c.isPatrol = false;
      c.dir = dir;
    }
  }

  function* graffiti(w) {
    const { x, half } = spot(w.x);
    const side = x - half - 60 > 40 ? -1 : 1;
    yield* walkTo(w, x + side * (half + 44));
    w.dir = -side;
    yield* tell(w, fresh([['Deze muur kijkt zo saai.', 'This wall looks so bored.'], ['Even schudden. Tik tik tik tik.', 'Shake it first. Click click click click.'], ['Niemand zeggen. O, je kijkt al.', 'Do not tell anybody. Oh, you are watching.']], 'begin'), 1.9);
    const can = put(CAN, 'set-prop');
    const art = hang(x);
    let isDone = false;
    try {
      can.style.width = `${26 * size()}px`;
      const high = HIGH * size() / 0.75;
      const mist = put('', 'graffiti-mist');
      try {
        yield* during(4.6, (t, time) => {
          // From the bottom to the top, left and right
          const row = Math.sin(time * 6.5);
          const up = WALL + high * t;
          art.el.style.setProperty('--done', `${(t * 112).toFixed(1)}%`);
          mist.style.transform = `translate(${x + row * half * 0.7}px, ${-up}px)`;
          mist.style.opacity = 0.75 + snap(time, 0.06) * 0.2;
          w.pose = { rightArm: -70 - t * 80 + row * 12, leftArm: -10, head: -4 - t * 10 };
          const arm = w.pose.rightArm * Math.PI / 180;
          const unit = size();
          can.style.transform = `translate(${w.x + w.dir * (-21 - Math.sin(arm) * 76) * unit}px, ${-(w.lane + (172 - Math.cos(arm) * 76) * unit)}px) translate(-50%, 40%)`;
        });
      } finally {
        mist.remove();
      }
      art.el.classList.add('is-done');
      isDone = true;
      can.remove();
      yield* tell(w, fresh([['Zo. Nu kijkt hij terug.', 'There. Now it looks back.'], ['Mooi. Ik zet er geen naam op.', 'Lovely. I will not sign it.'], ['De pet was het moeilijkst. En de rest.', 'The cap was the hardest part. And the rest.'], ['Een snor maakt alles af.', 'A moustache completes everything.']], 'klaar'), 2.3);
      const c = walkers.find((one) => one.isCop && !one.act && !one.away && one.going === 'walk' && one.x > 0 && one.x < width());
      if (c) {
        begin(c, visit(c, w, art));
        for (let time = 0; !art.isChecked && time < 22; time += yield) {
          w.dir = Math.sign(c.x - w.x) || 1;
          w.pose = Avatar.move(w.person.avatar, 'idle', time / 2.6);
        }
      }
    } finally {
      can.remove();
      if (isDone) leave(art);
      else art.remove();
    }
  }

  return { graffiti };
};

// Who comes by later
window.Toneel?.add({
  art: {
    marogus: '<img src="/assets/Home/marogus.png" alt="">',
    'graffiti-spons': '<svg viewBox="0 0 50 34"><path fill="#ffdf8a" stroke="#120b24" stroke-width="4" stroke-linejoin="round" d="M4 8q21-6 42 0v18q-21 6-42 0z"/><g fill="#d9a05b"><circle cx="15" cy="15" r="3"/><circle cx="29" cy="20" r="3"/><circle cx="37" cy="13" r="2"/></g></svg>',
  },
  scenes: {
    'graffiti-snor': {
      sees: 'graffiti',
      near: 120,
      play: [
        { who: 0, pose: { head: -8 }, for: 0.4 },
        [0, 'Die snor staat hem goed.', 'That moustache suits him.', 2],
        { wait: 0.8 },
        [0, [['Mij zou hij ook staan.', 'It would suit me too.'], ['Is die echt? Even voelen.', 'Is it real? Let me feel.'], ['Hij knipoogde. Toch?', 'He winked. Did he not?']], 1.9],
        { who: 0, pose: { rightArm: -110, body: 8 }, for: 0.4 },
        { wait: 0.8 },
        { who: 0, rest: true },
        [0, 'Nog nat.', 'Still wet.', 1.8],
      ],
    },
    'graffiti-verdacht': {
      sees: 'graffiti',
      near: 130,
      play: [
        [0, 'Jij doet verdacht.', 'You are acting suspicious.', 1.9],
        { wait: 1.6 },
        [0, 'Je zegt niks. HEEL verdacht.', 'You say nothing. VERY suspicious.', 2.2],
        { who: 0, walk: -50 },
        [0, [['Ik stem op die op de muur.', 'I vote for the one on the wall.'], ['Waar was jij tijdens de storing?', 'Where were you during the outage?'], ['Welke kleur ben je eigenlijk? Wit? Dat zegt genoeg.', 'What colour are you? White? That says enough.']], 2.4],
      ],
    },
    'graffiti-museum': {
      sees: 'graffiti',
      near: 150,
      play: [
        { who: 0, pose: { head: 8, leftArm: -30 }, for: 0.4 },
        [0, 'Aha. Vroeg werk.', 'Aha. An early work.', 1.8],
        { who: 0, walk: -30 },
        [0, 'De pet staat voor de pet.', 'The cap represents the cap.', 2.2],
        { wait: 0.6 },
        [0, [['Ik geef er twaalf koekjes voor. Met muur.', 'I offer twelve biscuits. Wall included.'], ['Waar is de uitgang van dit museum?', 'Where is the exit of this museum?']], 2.2],
        { who: 0, rest: true },
      ],
    },
    'graffiti-poetsen': {
      sees: 'graffiti',
      near: 80,
      play: [
        [0, 'Tss. Wie moet dat schoonmaken?', 'Tsk. Who has to clean that up?', 2],
        [0, 'Ik dus.', 'Me, then.', 1.3],
        { prop: 's', art: 'graffiti-spons', on: 'hand', who: 0, size: 40 },
        { who: 0, pose: { rightArm: -115, body: 6 }, for: 0.3 },
        { who: 0, tremble: 1.6 }, { wait: 1.6 }, { who: 0, tremble: 0 },
        { wait: 0.7 },
        [0, 'Hij kijkt zo lief.', 'He looks so sweet.', 1.8],
        { who: 0, rest: true },
        { prop: 's', gone: true },
        [0, [['Hij mag blijven. Alleen zijn schoenen zijn nu schoon.', 'He can stay. Only his shoes are clean now.'], ['Ik was de muur wel om hem heen.', 'I will wash the wall around him.']], 2.4],
      ],
    },
    'graffiti-loopt-weg': {
      sees: 'graffiti',
      near: 170,
      play: [
        [0, 'Wauw. Net echt.', 'Wow. So lifelike.', 1.7],
        { wait: 0.5 },
        { prop: 'm', art: 'marogus', on: 'sky', who: 0, dx: 170, up: 80, size: 166 },
        { prop: 'it', gone: true },
        { prop: 'm', turn: -5, for: 0.25 }, { prop: 'm', turn: 5, for: 0.25 }, { prop: 'm', turn: -5, for: 0.2 }, { prop: 'm', turn: 0, for: 0.2 },
        [0, '...Hij bewoog.', '...It moved.', 1.5],
        { prop: 'm', to: { who: 0, dx: 185, up: 0 }, for: 0.5, ease: 'fall', arc: 40 },
        { shake: true },
        { together: [{ who: 0, jump: 60 }, [0, 'AAH!', 'AAH!', 1.2]] },
        { prop: 'm', turn: 7, for: 0.3 }, { prop: 'm', turn: -7, for: 0.3 }, { prop: 'm', turn: 0, for: 0.2 },
        { together: [
          { prop: 'm', to: { who: 0, dx: 320, up: 0 }, for: 0.7, arc: 25 },
          { prop: 'm', turn: 8, for: 0.7 },
        ] },
        { together: [
          { prop: 'm', to: { who: 0, dx: 470, up: 0 }, for: 0.7, arc: 25 },
          { prop: 'm', turn: -8, for: 0.7 },
          { prop: 'm', fade: 0, for: 0.7 },
        ] },
        { prop: 'm', gone: true },
        [0, [['Hij had het gehad met die muur.', 'He was done with that wall.'], ['Dat was dus geen schildering.', 'So that was not a painting.'], ['Er mist een loodgieter. Ergens.', 'A plumber is missing. Somewhere.']], 2.4],
      ],
    },
  },
});
