// Now and then somebody on the street of the homepage is shy. He hides when people come close, and when somebody talks to him
// it does not go well. Or it goes very well, because nobody says anything. js/voorbijgangers.js loads this and lends its tools.
//
// HIDE: what he does when somebody (other) comes close. TALKS: a talks to him (b). An act is a generator, see js/sloper.js.
// Click on him while he hides: achievement. In the console: mieles.introvert('doos').
window.Introvert = function ({ building, road, walkers, say, size, begin, during, idle, walkTo, snap, isCalm, clamp, mix, pick, width, pose, tell, add }) {
  const { unlock, both } = window.Eggs;
  const CHANCE = 0.16; // of everybody without a name that js/vrienden.js knows
  const NEAR = 190;
  const MOST = 4; // after that he is used to it

  const LINES = [
    ['O. Eh. Hoi. Klik. Ik bedoel: hoi.', 'Oh. Er. Hi. Click. I mean: hi.'],
    ['Jij ook. Wacht. Je zei niks.', 'You too. Wait. You did not say anything.'],
    ['Ik ben er niet.', 'I am not here.'],
    ['Kan dit ook via een mailtje?', 'Could this be an email?'],
    ['Druk hier. Eén iemand is al best veel.', 'Busy here. One person is quite a lot already.'],
    ['Dit was mijn gesprek voor vandaag.', 'That was my conversation for today.'],
  ];

  // Hands together, and he looks at his shoes
  const nervous = (time) => ({ head: 13 + snap(time, 0.5) * 6, rightArm: -32 + snap(time, 0.16, 1) * 5, leftArm: -28 + snap(time, 0.16, 2) * 5, x: snap(time, 0.09, 3) * 1.2 });
  const startled = (t) => ({ y: -34 * Math.sin(Math.min(1, t * 1.6) * Math.PI), rightArm: 120, leftArm: -120, head: -8 });
  const isNear = (w, other, far = NEAR + 40) => walkers.includes(other) && !other.away && Math.abs(other.x - w.x) < far;
  // Somebody who walks past sees something, and may stop for it
  function remark(other, line, seconds = 2.4) {
    if (!walkers.includes(other) || other.act || other.isPlayer || other.going !== 'walk') return false;
    say(other, line, seconds);
    other.wait = seconds;
    return true;
  }
  function* until(seconds, most, isDone, draw) {
    for (let time = 0; time < most && (time < seconds || !isDone()); time += yield) draw(time);
  }
  // Something he holds or sits in. It hangs on him, so it goes where he goes
  function hold(w, html, className) {
    const el = document.createElement('div');
    el.className = className;
    el.innerHTML = html;
    w.el.append(el);
    return el;
  }

  // ---------- hiding ----------
  const BOX = '<svg viewBox="0 0 44 32" shape-rendering="crispEdges" aria-hidden="true"><path fill="#1d1336" d="M0 3h44v29H0z"/><path fill="#c89a5b" d="M2 5h40v25H2z"/><path fill="#a87a42" d="M2 5h40v3H2zM2 27h40v3H2z"/><path fill="#e6cf9f" d="M19 5h6v9h-6z"/><path fill="#1d1336" d="M11 16h22v6H11z"/><path class="shy-eyes" fill="#fff" d="M15 17h4v4h-4zM25 17h4v4h-4z"/></svg>';

  const HIDE = {
    // The oldest trick there is
    * doos(w, other) {
      yield* during(0.5, (t) => { w.pose = startled(t); });
      const box = hold(w, BOX, 'shy-box');
      w.el.classList.add('is-boxed');
      yield* during(0.3, (t) => { box.style.translate = `-50% ${-90 * (1 - t * t)}px`; });
      const isSeen = remark(other, pick([['Die doos stond hier net nog niet.', 'That box was not here a moment ago.'], ['Hé. Gratis doos.', 'Hey. Free box.'], ['Heeft die doos ogen?', 'Does that box have eyes?']]));
      yield* during(isSeen ? 2.5 : 1, () => {});
      if (isSeen) say(w, pick([['Nee.', 'No.'], ['Ik ben leeg.', 'I am empty.'], ['Pakketje voor de buren.', 'Parcel for the neighbours.']]), 1.8);
      // The box goes away by itself
      yield* until(2.6, 8, () => !isNear(w, other), (time) => {
        const hop = Math.abs(Math.sin(time * 9));
        w.x = clamp(w.x + w.dir * 0.55, 60, width() - 60);
        box.style.translate = `-50% ${-hop * 5}px`;
        box.style.rotate = `${Math.sin(time * 9) * 2}deg`;
      });
      w.pose = nervous(0);
      box.remove();
      w.el.classList.remove('is-boxed');
      yield* tell(w, pick([['Niemand heeft iets gemerkt.', 'Nobody noticed a thing.'], ['Pfoe. Eigenlijk zat dat best lekker.', 'Phew. It was actually quite comfy.']]), 2.2);
    },

    // He always has one with him
    * boom(w, other) {
      yield* during(0.5, (t) => { w.pose = startled(t); });
      const tree = hold(w, '<img src="/assets/Home/tree.png" alt="">', 'shy-tree');
      yield* during(0.25, (t) => { w.pose = nervous(0); tree.style.translate = `-50% ${40 * (1 - t)}px`; });
      const isSeen = remark(other, ['Stond die boom hier altijd al?', 'Was that tree always here?'], 2.2);
      yield* during(isSeen ? 2.3 : 0.8, () => { w.pose = nervous(0); });
      if (isSeen) {
        say(w, ['Ja.', 'Yes.'], 1.4);
        yield* during(1.5, () => { w.pose = nervous(0); });
        remark(other, ['Oké.', 'Okay.'], 1.2);
      }
      yield* until(2.4, 8, () => !isNear(w, other), (time) => { // on his toes, and the leaves rustle
        w.x = clamp(w.x + w.dir * 0.7, 60, width() - 60);
        w.pose = { rightLeg: Math.sin(time * 14) * 22, leftLeg: -Math.sin(time * 14) * 22, rightArm: -20, leftArm: -16 };
        tree.style.rotate = `${Math.sin(time * 14) * 2.5}deg`;
      });
      tree.remove();
      yield* tell(w, ['Er zat een vogel in. Die wilde ook praten.', 'There was a bird in it. It wanted to talk too.'], 2.4);
    },

    * standbeeld(w, other) {
      yield* during(0.4, (t) => { w.pose = startled(t); });
      w.el.classList.add('is-statue');
      const still = pick([{ rightArm: 150, leftArm: -30, leftLeg: 26, head: -6 }, { rightArm: -95, leftArm: 60, rightLeg: -18, leftLeg: 20, body: 8 }]);
      const isSeen = remark(other, pick([['Mooi beeld. Net echt.', 'Nice statue. So lifelike.'], ['Wie moet dit voorstellen?', 'Who is this supposed to be?']]), 2.6);
      yield* during(isSeen ? 2.4 : 1, () => { w.pose = still; });
      if (isSeen) {
        say(w, ['Dank je.', 'Thank you.'], 1.5); // oh no
        yield* during(1.6, () => { w.pose = still; });
        remark(other, ['...', '...'], 1.4);
      }
      yield* until(1.5, 7, () => !isNear(w, other), () => { w.pose = still; });
      w.el.classList.remove('is-statue');
      yield* tell(w, ['Mijn neus jeukte de hele tijd.', 'My nose itched the whole time.'], 2.2);
    },

    // Very busy
    * bellen(w) {
      const call = (time) => ({ ...pose('idle', 'telefoon', time / 2.6), rightArm: -150, head: 8 + Math.sin(time * 5) * 4 });
      say(w, ['Ja. Hallo. Met mij. Ja. Belangrijk.', 'Yes. Hello. It is me. Yes. Important.'], 2.6);
      yield* during(2.7, (t, time) => { w.pose = call(time); });
      say(w, ['*TRING TRING*', '*RING RING*'], 1.3);
      yield* during(1.4, (t, time) => { w.pose = { ...call(0), x: snap(time, 0.05) * 3 }; });
      yield* tell(w, ['O nee. Nu belt er echt iemand.', 'Oh no. Now somebody is really calling.'], 2.2);
      say(w, ['Ik neem niet op.', 'I am not answering.'], 1.8);
      yield* during(1.9, (t, time) => { w.pose = nervous(time); });
    },

    // Into the arcade, and out again when it is safe
    * deur(w, other) {
      const door = building.querySelector('.door').getBoundingClientRect();
      const x = (door.left + door.right) / 2 - road.getBoundingClientRect().left;
      yield* during(0.4, (t) => { w.pose = startled(t); });
      yield* walkTo(w, x, 260);
      const step = (from, to, seconds) => during(seconds, (t, time) => { w.deep = mix(from, to, t); w.pose = Avatar.move(w.person.avatar, 'walk', time * 2); });
      yield* step(0, 1, 0.6);
      yield* until(2, 7, () => !isNear(w, other), () => {});
      yield* step(1, 0.5, 0.5);
      say(w, ['Is het veilig?', 'Is it safe?'], 1.8);
      yield* during(1.9, (t, time) => { w.pose = { ...nervous(time), head: Math.sin(time * 4) * 22 }; });
      if (walkers.some((one) => one !== w && isNear(w, one, 150))) {
        yield* step(0.5, 1, 0.25);
        yield* during(2.2, () => {});
        yield* step(1, 0.5, 0.4);
      }
      yield* step(0.5, 0, 0.5);
      w.deep = 0;
      yield* tell(w, ['Binnen stond er ook een. Dat was ik, in een spiegel.', 'There was one inside too. It was me, in a mirror.'], 2.8);
    },
  };

  // ---------- talking ----------
  // 0: the other one says it, 1: he does. A function: something they do
  const both2 = (a, b, seconds, one, two) => during(seconds, (t, time) => { a.pose = one(time, t); b.order = () => two(time, t); });
  const TALKS = {
    shirt: [[0, 'Leuk shirt!', 'Nice shirt!'], [1, 'Jij ook.', 'You too.'], [0, '...', '...', 1.2], [1, 'Ik bedoel. Bedankt. Gefeliciteerd.', 'I mean. Thanks. Congratulations.'], [0, 'Met mijn shirt?', 'On my shirt?'], [1, 'Ja. Doei.', 'Yes. Bye.', 1.2], 'weg'],

    geoefend: [[1, 'Goed, en met jou?', 'Good, and you?'], [0, 'Ik zei nog niks.', 'I did not say anything yet.'], [1, 'Je bent laat. Ik had geoefend.', 'You are late. I practised.'], [0, 'Zal ik opnieuw binnenkomen?', 'Shall I come in again?'], [1, 'Ja. Graag.', 'Yes. Please.', 1.5],
      function* (a, b, side) {
        const { x } = a;
        yield* walkTo(a, clamp(x + side * 90, 45, width() - 45));
        yield* walkTo(a, x);
      },
      [0, 'Hoi! Hoe gaat het?', 'Hi! How are you?'], [1, '...', '...', 1.8], [1, 'Nu ben ik het kwijt.', 'Now I have forgotten it.'], 'weg'],

    tijd: [[0, 'Weet jij hoe laat het is?', 'Do you know what time it is?'], [1, 'Ik. Eh. De. Het.', 'I. Er. The. It.'], [1, 'Klok.', 'Clock.', 1.4], [0, 'Ja. Maar hoe laat?', 'Yes. But what time?'], [1, 'Avond.', 'Evening.', 1.4], [0, 'Daar kan ik mee werken.', 'I can work with that.']],

    kaartje: [
      function* (a, b) { b.card = hold(b, '', 'shy-card'); b.order = (time) => ({ rightArm: -78, leftArm: -66, head: 12, x: snap(time, 0.09) }); yield* during(0.5, () => {}); },
      [1, 'Hallo, vul hier naam in.', 'Hello, insert name here.', 2.4, true], [1, 'Lekker weer, hè. Glimlach. Punt.', 'Nice weather, is it not. Smile. Full stop.', 2.8, true], [0, 'Lees je dat nou voor?', 'Are you reading that out?'], [1, 'Nee. Kijk verbaasd.', 'No. Look surprised.', 2.2, true],
      function* (a, b) { b.card.remove(); b.order = null; yield* during(0.3, () => {}); },
      [0, 'Mag ik die kaart ook eens lenen?', 'Can I borrow that card some time?']],

    // Never at the same moment
    hand: [[0, 'High five!', 'High five!', 1.2],
      function* (a, b) {
        const UP = { rightArm: -128 };
        const SHAKE = { rightArm: -72 };
        const BOW = { body: 34, head: 16, rightArm: -8, leftArm: 8 };
        for (const [one, two] of [[UP, SHAKE], [SHAKE, UP], [UP, BOW], [BOW, SHAKE]]) yield* both2(a, b, 0.95, () => one, () => two);
        b.order = null;
      },
      [0, 'Zullen we gewoon zwaaien?', 'Shall we just wave?'],
      function* (a, b) {
        const wave = (time) => ({ rightArm: 145 + Math.sin(time * 14) * 16 });
        yield* both2(a, b, 1.8, wave, (time) => ({ ...wave(time * 0.6), head: 8 }));
        b.order = null;
      },
      [1, 'Dat ging best goed.', 'That went quite well.'], 'weg'],

    // Said goodbye, and then you both go the same way
    doei: [[0, 'Nou, doei!', 'Well, bye!', 1.5], [1, 'Doei.', 'Bye.', 1.3],
      function* (a, b) {
        const way = (a.x + b.x) / 2 < width() / 2 ? 1 : -1;
        const from = [a.x, b.x];
        const far = Math.min(260, Math.max(60, way > 0 ? width() - 50 - Math.max(...from) : Math.min(...from) - 50));
        a.dir = way;
        b.dir = way;
        yield* during(far / 62, (t, time) => {
          a.x = from[0] + way * far * t;
          b.x = from[1] + way * far * t;
          a.pose = Avatar.move(a.person.avatar, 'walk', time * 1.1);
          b.order = () => ({ ...Avatar.move(b.person.avatar, 'walk', time * 1.1 + 0.3), head: 14 });
        });
        b.order = null;
      },
      [0, 'Moet jij ook deze kant op?', 'Are you going this way too?'], [1, 'Nee.', 'No.', 1.2], [1, 'Ik ga nu omkeren.', 'I am going to turn around now.', 1.8], 'weg'],

    // And sometimes it is easy
    stil: [[0, 'Je hoeft niks te zeggen, hoor.', 'You do not have to say anything, you know.', 2.6],
      function* (a, b) {
        a.dir = b.dir = 1; // next to each other
        yield* both2(a, b, 3.4, (time) => Avatar.move(a.person.avatar, 'idle', time / 2.6), (time) => Avatar.move(b.person.avatar, 'idle', time / 2.6));
      },
      [1, 'Dit was gezellig.', 'This was nice.', 2.2, true], [0, 'Vond ik ook.', 'I thought so too.']],
  };
  // Two of them
  const QUIET = [[0, '...', '...', 1.8], [1, '...', '...', 1.8], [0, '...', '...', 1.4], [1, 'Goed gesprek.', 'Good talk.'], [0, 'Het beste van dit jaar.', 'The best one this year.'], [1, 'Volgend jaar weer?', 'Same time next year?'], [0, 'Rustig aan.', 'Easy now.']];

  function* listening(b) {
    Object.assign(b, { goal: null, order: null, isDone: false, leaves: 0 });
    for (let time = 0; !b.isDone && time < 60; time += yield) {
      if (b.goal !== null) yield* walkTo(b, b.goal, 120);
      b.goal = null;
      b.pose = (b.order || nervous)(time);
    }
    b.order = null;
    if (!b.leaves) return;
    b.dir = b.leaves;
    b.speed *= 1.5;
  }
  function* talking(a, b, script) {
    const { dir } = a;
    const side = a.x < b.x ? -1 : 1;
    const way = b.dir;
    yield* during(0.1, () => {}); // the other one is ready then
    b.goal = clamp(b.x, 150, width() - 150);
    yield* walkTo(a, b.goal + side * 95);
    for (let time = 0; b.goal !== null && time < 5; time += yield) a.pose = Avatar.move(a.person.avatar, 'idle', time / 2.6);
    a.dir = -side;
    b.dir = side;
    for (const part of script) {
      if (part === 'weg') {
        b.leaves = a.x < b.x ? 1 : -1;
      } else if (typeof part === 'function') {
        yield* part(a, b, side);
      } else {
        const [who, nl, en, seconds = 2.1, isKept] = part;
        if (who && !isKept) b.order = null;
        (who ? a : b).talk = 0;
        say(who ? b : a, [nl, en], seconds);
        if (a.isShy) yield* during(seconds + 0.1, (t, time) => { a.pose = nervous(time + 3); });
        else yield* idle(a, seconds + 0.1);
      }
    }
    if (!b.leaves) b.dir = way;
    b.isDone = true;
    a.dir = dir;
  }

  function* hiding(w, other, kind) {
    const { dir } = w;
    w.caught = () => { // you clicked on him
      w.caught = null;
      say(w, pick([['Hier zit niemand.', 'There is nobody here.'], ['O nee. Jij kunt mij zien.', 'Oh no. You can see me.']]), 2);
      unlock('introvert');
    };
    yield* HIDE[kind](w, other);
    w.caught = null;
    w.dir = dir;
  }

  let wanted = null; // asked for in the console
  const choose = (list) => window.Afwisseling.choose(Object.keys(list), { group: 'introvert', must: true });
  function hide(w, other, kind) {
    const door = building.querySelector('.door').getBoundingClientRect();
    const far = Math.abs((door.left + door.right) / 2 - road.getBoundingClientRect().left - w.x);
    let chosen = kind || choose(HIDE);
    if (chosen === 'deur' && !kind && far > 420) chosen = 'doos';
    w.hides = (w.hides || 0) + 1;
    begin(w, hiding(w, other, chosen));
  }
  function talk(a, b, kind) {
    begin(b, listening(b));
    begin(a, talking(a, b, kind ? TALKS[kind] : a.isShy ? QUIET : TALKS[choose(TALKS)]));
  }

  window.mieles.introvert = (kind) => {
    unlock('console');
    if (kind && !HIDE[kind] && !TALKS[kind]) return [...Object.keys(HIDE), ...Object.keys(TALKS)].join(', ');
    if (isCalm) return '🧘';
    wanted = kind || choose(Math.random() < 0.5 ? HIDE : TALKS);
    window.Wereld?.center();
    // These two wait for each other, and do nothing else first
    add({ avatar: Avatar.random(), lines: LINES, isShy: true, isAsked: true }, 'left').catch(() => {});
    add({ avatar: Avatar.random(), lines: [['Hoi.', 'Hi.']], isShy: false, isAsked: true }, 'right').catch(() => {});
    return '📦';
  };

  const isWaiting = (w) => Boolean(wanted && w.person.isAsked);
  return {
    isWaiting,
    meet(w) {
      w.isShy = w.person.isShy ?? (window.Karakter ? window.Karakter.of(w.person) === 'verlegen' : Math.random() < CHANCE);
      if (w.isShy) Object.assign(w, { lines: LINES, visits: false });
      return w.isShy;
    },
    // Every frame for somebody who walks and has nothing to do. True: he is shy, and does not do what the others do
    move(w, isReady, isOrdinary) {
      if (!w.isShy) return false;
      if (w.isClicked) { // that was enough
        w.isClicked = false;
        if (Math.random() < 0.5) hide(w, w, 'doos');
        return true;
      }
      w.met ??= new Set();
      const isAsked = isWaiting(w);
      for (const other of walkers) {
        if (other === w || other.away || other.going !== 'walk' || w.met.has(other) || Math.abs(other.x - w.x) > (!isAsked ? NEAR : HIDE[wanted] ? 420 : 2000)) continue;
        const canTalk = isReady(other) && isOrdinary(other);
        if (isAsked !== isWaiting(other) || (isAsked && (!canTalk || other.isShy))) continue;
        w.met.add(other);
        if (isAsked) {
          const kind = wanted;
          wanted = null;
          if (HIDE[kind]) hide(w, other, kind);
          else talk(other, w, kind);
        } else if (canTalk && other.isShy) {
          (other.met ??= new Set()).add(w);
          talk(other, w);
        } else if (canTalk && Math.random() < 0.5) {
          talk(other, w);
        } else if ((w.hides || 0) < MOST) {
          hide(w, other);
        }
        return true;
      }
      return true;
    },
  };
};
