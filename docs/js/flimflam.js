// An avatar with the name MrFlimFlam opens the Ultimate Trolling GUI on the street of the homepage, and everybody notices. A wink
// at the videos where he has a panel like that. The panel, the buttons and what he says are our own.
// js/vrienden.js loads this: it gives back a friend, like the others over there. In the console: mieles.flimflam('lava').
//
// To add a button: a line in BUTTONS, and an act with the same name. It gets { w, people, panel, tell }.
window.FlimFlam = function ({ walkers, say, size, begin, puppet, during, idle, snap, shake, clamp, mix, pick, width, put, pose, above, free }) {
  const BUTTONS = {
    lava: ['Vloer = lava', 'Floor = lava'],
    groot: ['Groot', 'Big'],
    fling: ['Fling', 'Fling'],
    banjo: ['Banjo', 'Banjo'],
    stil: ['Bevries', 'Freeze'],
    noob: ['Get noob', 'Get noob'],
  };
  const both = ([nl, en]) => `<span lang="nl">${nl}</span><span lang="en">${en}</span>`;

  function open(w) {
    const el = put(`<h3>ULTIMATE TROLLING GUI</h3><div>${Object.entries(BUTTONS).map(([id, name]) => `<b data-knop="${id}">${both(name)}</b>`).join('')}</div>`, 'utg');
    const half = el.offsetWidth / 2 + 8;
    el.style.transform = `translate(${clamp(w.x, half, Math.max(half, width() - half))}px, ${-(above(w) + 62)}px) translate(-50%, 0)`;
    return {
      el,
      * press(id) {
        const button = el.querySelector(`[data-knop="${id}"]`);
        const all = [...el.querySelectorAll('b')];
        for (const one of [pick(all), pick(all), button]) { // he looks for the right one
          for (const other of all) other.classList.toggle('is-at', other === one);
          yield* during(0.32, (t, time) => { w.pose = { rightArm: -88 + snap(time, 0.1) * 8, leftArm: -50, head: 6 }; });
        }
        button.classList.add('is-on');
        shake();
        yield* during(0.25, () => { w.pose = { rightArm: -112, leftArm: -50, body: 6 }; });
      },
    };
  }

  // The others: they do what the panel says
  const act = (id, hello, work) => function* (w) {
    const panel = open(w);
    const people = free(w).slice(0, 4);
    const order = (draw) => { for (const [i, one] of people.entries()) one.order = (time) => draw(one, time, i); };
    const cry = (lines, seconds = 2) => { const one = pick(people); if (one) say(one, pick(lines), seconds); };
    try {
      say(w, pick(hello), 2);
      yield* idle(w, 1.4);
      for (const one of people) if (!one.act) begin(one, puppet(one, 30));
      yield* during(0.05, () => {});
      yield* panel.press(id);
      w.talk = 0;
      yield* work({ w, people, order, cry, panel });
    } finally {
      panel.el.remove();
      for (const one of people) Object.assign(one, { lift: 0, scale: 1, order: null, isDone: true });
      Object.assign(w, { lift: 0, scale: 1 });
    }
  };
  function* tell(w, line, seconds) {
    say(w, line, seconds);
    yield* idle(w, seconds);
  }
  const HELLO = [['Ik heb admin. Dit komt helemaal goed.', 'I have admin. This will be completely fine.'], ['Rustig allemaal. Ik ga misbruik maken van mijn macht.', 'Stay calm. I am going to abuse my power.'], ['Wie wil er vandaag admin-misbruik?', 'Who wants some admin abuse today?'], ['Ik druk op één knopje. Eén.', 'I will press one button. One.']];
  const jump = (time, i, high) => high * size() * Math.abs(Math.sin(time * 5 + i * 0.9));

  return {
    id: 'flimflam',
    names: ['mrflimflam', 'mr flimflam', 'mr. flimflam', 'flimflam', 'flamingo', 'albertsstuff', 'cleetus'],
    lines: [
      ['Ik heb admin. Niet doorvertellen.', 'I have admin. Do not tell anybody.'],
      ['Ik troll nooit. Behalve nu. En net.', 'I never troll. Except now. And just then.'],
      ['Dat was de server. Niet ik.', 'That was the server. Not me.'],
      ['Wie heeft mij deze knoppen gegeven?', 'Who gave me these buttons?'],
      ['Yeehaw. Sorry. Het is de hoed.', 'Yeehaw. Sorry. It is the hat.'],
    ],
    // Boer Harm has the overalls, and there is a cowboy hat: only parts that were there already
    get avatar() {
      return Avatar.clean({ name: 'MrFlimFlam', hat: 'cowboy', moves: { idle: 'dansen', walk: 'stoer' }, parts: { head: { item: 'Template' }, ...Object.fromEntries(['torso', 'rightArm', 'leftArm', 'rightLeg', 'leftLeg'].map((part) => [part, { item: 'Boer Harm' }])) } });
    },
    replies: {
      lava: [['Mijn schoenen waren nieuw!', 'My shoes were new!'], ['Ik ga dit melden bij de baas.', 'I will report this to the boss.']],
      groot: [['Ik kon mijn huis zien!', 'I could see my house!'], ['Mijn trui is nog steeds te groot.', 'My jumper is still too big.']],
      fling: [['NOG EEN KEER!', 'AGAIN!'], ['Ik zag een satelliet. Hij zwaaide.', 'I saw a satellite. It waved.']],
      banjo: [['Ik kan geen banjo. Mijn benen wel.', 'I cannot play the banjo. My legs can.']],
      stil: [['Waarom is het ineens later?', 'Why is it suddenly later?']],
      noob: [['Eigen schuld.', 'Serves him right.'], ['Wie is hier nou de noob?', 'Who is the noob now?']],
    },
    acts: {
      lava: act('lava', HELLO, function* ({ w, order, cry }) {
        const floor = put('', 'utg-lava');
        floor.style.transform = `translate(${width() / 2}px, 0) translate(-50%, 0)`;
        try {
          say(w, ['DE VLOER IS LAVA!', 'THE FLOOR IS LAVA!'], 2);
          order((one, time, i) => { one.lift = jump(time, i, 78); return { rightArm: 150 + snap(time, 0.07) * 20, leftArm: -150 + snap(time, 0.07, 1) * 20, rightLeg: -30, leftLeg: 26 }; });
          setTimeout(cry, 1400, [['HEET! HEET! HEET!', 'HOT! HOT! HOT!'], ['WAAROM IS DIT EEN KNOP?!', 'WHY IS THIS A BUTTON?!']], 2);
          yield* during(3.4, (t, time) => { w.pose = pose('win', 'juichen', time % 1); });
          w.talk = 0;
          say(w, ['Wacht. Ik sta er ook op.', 'Wait. I am standing on it too.'], 1.8);
          yield* during(1.9, (t, time) => { w.lift = time > 1 ? jump(time, 0, 90) : 0; w.pose = time > 1 ? { rightArm: 150, leftArm: -150, rightLeg: -30, leftLeg: 26 } : { head: 24, rightArm: 4 }; });
        } finally {
          floor.remove();
        }
        order(() => ({ body: 12, head: 14 }));
      }),
      groot: act('groot', HELLO, function* ({ w, people, order, cry }) {
        order((one, time) => { one.scale = mix(1, 1.7, Math.min(1, time / 0.6)); return { rightArm: 40, leftArm: -40, head: Math.sin(time * 4) * 8 }; });
        setTimeout(cry, 700, [['IK BEN ENORM!', 'I AM ENORMOUS!'], ['WAT KLINKT MIJN STEM LAAG!', 'MY VOICE IS SO DEEP!']], 1.8);
        yield* during(2.8, (t, time) => { w.pose = { head: -18, rightArm: -20, body: -6, x: snap(time, 0.2) }; });
        for (const one of people) one.talk = 0;
        say(w, pick([['Oké. Nu ben ik klein. Daar had ik niet aan gedacht.', 'Okay. Now I am small. I did not think of that.']]), 2.6);
        yield* idle(w, 2.7);
        const from = 1.7;
        order((one, time) => { one.scale = mix(from, 1, Math.min(1, time / 0.5)); return { head: 6 }; });
        yield* during(0.7, () => {});
      }),
      fling: act('fling', HELLO, function* ({ w, people, cry }) {
        const one = people[0] || w;
        const isSelf = one === w;
        const high = 560 * size();
        const fly = (t) => high * 4 * t * (1 - t);
        say(one, ['WAAAAAAH!', 'WAAAAAAH!'], 1.9);
        if (isSelf) yield* during(2, (t, time) => { w.lift = fly(t); w.pose = { spin: time * 720, rightArm: 150, leftArm: -150 }; });
        else {
          let at = 0;
          one.order = (time) => { at = Math.min(1, time / 2); one.lift = fly(at); return at < 1 ? { spin: time * 720, rightArm: 150, leftArm: -150 } : { body: 10, high: 0.93 }; };
          yield* during(2.1, (t, time) => { w.pose = { head: -30 * Math.sin(t * Math.PI), rightArm: -40, x: snap(time, 0.3) }; });
        }
        shake();
        Object.assign(one, { lift: 0, talk: 0 });
        yield* tell(w, isSelf ? ['Er was niemand. Dus flingde ik mezelf.', 'Nobody was here. So I flung myself.'] : ['Netjes geland! Acht komma vijf.', 'Nice landing! Eight point five.'], 2.2);
        if (!isSelf) cry([['Mijn maag is nog boven.', 'My stomach is still up there.'], ['Mag ik mijn schoen terug?', 'Can I have my shoe back?']]);
        yield* idle(w, 1.4);
      }),
      banjo: act('banjo', HELLO, function* ({ w, order, cry }) {
        const music = put('♪ ♫ ♪', 'utg-muziek');
        music.style.transform = `translate(${w.x}px, ${-above(w) + 20}px) translate(-50%, 0)`;
        try {
          order((one, time, i) => { one.lift = jump(time * 1.4, i, 20); return pose('win', 'floss', (time * 0.9 + i * 0.2) % 1); });
          setTimeout(cry, 900, [['MIJN BENEN LUISTEREN NIET!', 'MY LEGS DO NOT LISTEN!'], ['Yeehaw?', 'Yeehaw?']], 1.8);
          yield* during(4.2, (t, time) => { w.lift = jump(time, 0, 16); w.pose = pose('win', 'floss', (time * 0.9) % 1); });
        } finally { music.remove(); }
        w.lift = 0;
        yield* tell(w, ['Best gezellig, dat misbruik.', 'Quite cosy, this abuse.'], 2);
      }),
      stil: act('stil', HELLO, function* ({ w, people, order }) {
        const still = people.map((one) => ({ ...one.pose }));
        order((one, time, i) => ({ ...still[i], rightArm: 60, leftArm: -30, rightLeg: -24 }));
        for (const one of people) one.el.classList.add('is-bevroren');
        try {
          yield* tell(w, ['Niemand beweegt. Nu ben ik de snelste.', 'Nobody moves. Now I am the fastest.'], 2.2);
          say(w, ['*rent een rondje*', '*runs a lap*'], 1.6);
          const { x } = w;
          yield* during(1.8, (t, time) => { w.x = clamp(x + Math.sin(t * Math.PI * 2) * 90 * size(), 50, width() - 50); w.dir = Math.cos(t * Math.PI * 2) >= 0 ? 1 : -1; w.pose = Avatar.move(w.person.avatar, 'walk', time * 3); });
          w.x = x;
          yield* tell(w, ['Gewonnen!', 'I won!'], 1.4);
        } finally {
          for (const one of people) one.el.classList.remove('is-bevroren');
        }
      }),
      noob: act('noob', HELLO, function* ({ w, order, panel }) {
        order((one, time) => ({ body: 34 * Math.min(1, time * 2), head: 14 }));
        say(w, ['GET NOOB!', 'GET NOOB!'], 1.8);
        yield* during(1.9, (t, time) => { w.pose = pose('win', 'juichen', time % 1); });
        w.talk = 0;
        panel.el.classList.add('is-stuk');
        yield* tell(w, ['Hé. Waarom knippert mijn paneel?', 'Hey. Why is my panel blinking?'], 1.8);
        say(w, ['NEE NEE NEE NEE!', 'NO NO NO NO!'], 1.7);
        yield* during(1.8, (t, time) => { w.lift = 420 * size() * 4 * t * (1 - t); w.pose = { spin: time * 900, rightArm: 150, leftArm: -150 }; });
        w.lift = 0;
        shake();
        yield* during(1, () => { w.pose = { body: 86, y: -26, rightArm: -150, leftArm: -120 }; });
        yield* tell(w, ['Ik heb mezelf geget-noobd.', 'I get-noobed myself.'], 2.2);
      }),
    },
  };
};
