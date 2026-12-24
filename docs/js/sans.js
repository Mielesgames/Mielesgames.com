// What people do with Sans, on his bench in front of the building on the homepage. js/voorbijgangers.js loads this and lends
// its tools: whoever walks past him sometimes stops, one at a time.
//
// ACTS: for anybody. FRIENDS: a talk for each friend, 0 is the friend and 1 is Sans.
// In the console: mieles.sans('deken') or mieles.sans('bart').
window.Sans = function ({ building, road, say, put, size, during, idle, walkTo, snap, shake, clamp, mix, pick, width, pose, tell, add }) {
  const { both, unlock } = window.Eggs;
  const NEAR = 170;
  const CHANCE = 0.35;
  const sans = building.querySelector('.sans');
  const middle = () => {
    const box = sans.getBoundingClientRect();
    return (box.left + box.right) / 2 - road.getBoundingClientRect().left;
  };
  const isStanding = () => sans.ariaPressed === 'true';
  const sit = () => { if (isStanding()) sans.click(); };
  const stand = () => { if (!isStanding()) sans.click(); }; // somebody asked for it in the console

  // ---------- what he says ----------
  let words = null;
  let timer;
  function hush() {
    clearTimeout(timer);
    words?.remove();
    words = null;
  }
  function speak(line, seconds, x = middle(), up = 206) {
    hush();
    words = put(both(line), 'friend-words sans-words');
    const half = words.offsetWidth / 2 + 6;
    words.style.transform = `translate(${clamp(x, half, Math.max(half, width() - half))}px, ${-up}px)`;
    timer = setTimeout(hush, seconds * 1000);
  }
  function* answer(w, line, seconds = 2.2) {
    w.talk = 0;
    speak(line, seconds);
    yield* idle(w, seconds + 0.1);
  }
  // Next to the bench, with his face to Sans
  function* visit(w) {
    const x = middle();
    let side = w.x < x ? -1 : 1;
    if (x + side * 105 < 45 || x + side * 105 > width() - 45) side *= -1;
    yield* walkTo(w, x + side * 105);
    w.dir = -side;
    return side;
  }
  const scared = (time) => ({ y: time < 0.35 ? -40 * Math.sin((time / 0.35) * Math.PI) : 0, rightArm: 140 + snap(time, 0.06) * 8, leftArm: -140 + snap(time, 0.06, 1) * 8 });

  const BLANKET = '<svg viewBox="0 0 120 84" aria-hidden="true"><path fill="#a33a4a" stroke="#1d1336" stroke-width="4" stroke-linejoin="round" d="M14 8c30-8 62-8 92 0l10 66-12 6-12-6-12 6-12-6-12 6-12-6-12 6-12-6-12 6-12-6z"/><path fill="none" stroke="#e9b44c" stroke-width="5" d="M12 26c32-8 64-8 96 0M9 48c34-8 68-8 102 0M42 4l-6 70M78 4l6 70"/></svg>';
  const BOTTLE = '<svg viewBox="0 0 24 56" aria-hidden="true"><path fill="#fff" stroke="#1d1336" stroke-width="3" d="M9 3h6l2 13H7z"/><rect x="3" y="15" width="18" height="38" rx="4" fill="#d0392d" stroke="#1d1336" stroke-width="3"/><path fill="#fff" d="M5 27h14v13H5z"/></svg>';
  const COVERED = 60; // seconds under the blanket
  let blanket = null; // { el, trace }
  let ending;
  const lay = (el, x, up, scale = 1) => { el.style.transform = `translate(${x}px, ${-up}px) translateX(-50%) scale(${scale})`; };
  function uncover() {
    if (!blanket) return;
    clearTimeout(ending);
    const { el, trace } = blanket;
    blanket = null;
    el.remove();
    window.Sporen?.drop(trace);
  }
  // It is on him: who comes by later has something to say about it. js/toneel-straat.js
  function covered(el) {
    el.style.zIndex = 60; // behind everybody who walks past
    lay(el, middle(), 26);
    const mine = blanket = { el };
    mine.trace = window.Sporen?.leave({ tag: 'sans-ingestopt', name: ['een deken', 'a blanket'], isWall: true, x: middle(), remove() { // too many other things on the street
      if (blanket !== mine) return;
      blanket = null;
      clearTimeout(ending);
      blow(el, middle());
    } }, []);
    ending = setTimeout(end, COVERED * 1000);
    return mine.trace;
  }
  // From the hands of w, or out of the air
  async function cover(w) {
    uncover();
    sit();
    const el = put(BLANKET, 'set-prop sans-blanket');
    const [x, up] = w ? [w.x, w.lane + 90 * size()] : [middle(), 260];
    lay(el, middle(), 26);
    try {
      await el.animate([{ transform: `translate(${x}px, ${-up}px) translateX(-50%) scale(0.5)` }, { transform: `translate(${middle()}px, -26px) translateX(-50%) scale(1)` }], { duration: 600, easing: 'ease-out' }).finished;
    } catch { /* then it is there at once */ }
    return covered(el);
  }
  // Nothing just disappears: the wind takes it
  function blow(el, x, up = 26) {
    const way = pick([1, -1]);
    const far = width() * 0.75 + 300;
    el.style.zIndex = 101;
    const steps = [0, 0.12, 0.3, 0.5, 0.75, 1].map((t, i) => ({ offset: t, transform: `translate(${x + way * far * t * t}px, ${-up - 300 * t - (i % 2) * 46}px) translateX(-50%) rotate(${way * 300 * t * t}deg) scale(${1 - 0.35 * t}, ${1 - (i % 2) * 0.35})` }));
    el.animate(steps, { duration: 2900, easing: 'linear', fill: 'forwards' }).finished.catch(() => {}).then(() => el.remove());
  }
  // It slides off, and stays on the street next to him
  function slide(el) {
    const x = middle();
    const goal = clamp(x + pick([1, -1]) * 104, 70, width() - 70);
    const turn = Math.sign(goal - x) * 24;
    el.style.zIndex = 101;
    el.animate([
      { transform: `translate(${x}px, -26px) translateX(-50%)` },
      { offset: 0.35, transform: `translate(${mix(x, goal, 0.2)}px, -20px) translateX(-50%) rotate(${turn / 3}deg)`, easing: 'ease-in' },
      { transform: `translate(${goal}px, -14px) translateX(-50%) rotate(${turn}deg) scale(1, 0.4)` },
    ], { duration: 1500, fill: 'forwards' }).finished.catch(() => {}).then(() => {
      el.remove();
      window.Toneel.found?.('sans-deken', goal);
    });
  }
  // how: 'val', 'waai', or a burglar who happens to be there
  function end(how) {
    if (!blanket) return;
    if (!how && (busy?.act || blanket.trace?.isBusy || blanket.trace?.wants)) return void (ending = setTimeout(end, 3000)); // somebody is looking at it
    if (!how && window.Boef.snatch?.(middle())) return void (ending = setTimeout(end, 40000));
    const { el } = blanket;
    const isWind = how ? how === 'waai' : Math.random() < 0.5;
    const { trace } = blanket;
    blanket = null;
    clearTimeout(ending);
    window.Sporen?.drop(trace);
    if (isWind) blow(el, middle());
    else slide(el);
    if (!words) speak(isWind ? pick([['daar gaat mijn deken.', 'there goes my blanket.'], ['hij had haast.', 'it was in a hurry.']]) : pick([['oeps.', 'oops.'], ['te moe om op te rapen.', 'too tired to pick it up.']]), 2.2);
  }
  sans.addEventListener('click', () => end('val')); // he stands up, and it slides off
  // For js/boef.js: the blanket as something to steal
  const loot = () => {
    if (!blanket) return [];
    const { el, trace } = blanket;
    let isTaken = false;
    return [{
      how: 'low', name: ['de deken van Sans', 'the blanket of Sans'], html: BLANKET, wide: 100 * size() / 0.75,
      get x() { return middle() + 46; },
      hold() { if (trace) trace.isBusy = true; },
      take() {
        isTaken = true;
        clearTimeout(ending);
        if (blanket?.el === el) blanket = null;
        el.remove();
        if (trace) window.Sporen.drop(trace);
        setTimeout(() => speak(['hé. koud.', 'hey. cold.'], 2.4), 900);
      },
      back() {
        if (isTaken) cover();
        else if (trace) trace.isBusy = false;
      },
      home: () => ({ x: middle(), up: 30 }),
    }];
  };
  Object.assign(window.Sans, { speak: (...line) => speak(...line), cover, blow, loot, isCovered: () => Boolean(blanket) });

  let copy = null;
  const comeBack = () => {
    copy?.remove();
    copy = null;
    sans.classList.remove('is-away');
  };

  const ACTS = {
    // ---------- only when he stands: everything with 'sta' in front ----------
    // Finally, the bench is free
    * 'sta-bank'(w) {
      const side = yield* visit(w);
      stand();
      yield* tell(w, ['Je staat! Dan is het bankje vrij.', 'You are standing! So the bench is free.'], 2.2);
      yield* walkTo(w, middle() + side * 34, 90);
      w.dir = side;
      const seated = { rightLeg: -78, leftLeg: -70, rightArm: -24, leftArm: -20, y: 34 };
      say(w, ['Aaah. Eindelijk.', 'Aaah. Finally.'], 1.6);
      yield* during(1.8, () => { w.pose = seated; });
      w.talk = 0;
      speak(['pauze voorbij.', 'break is over.'], 1.5);
      yield* during(1.5, () => { w.pose = { ...seated, head: -14 }; });
      sit();
      shake();
      say(w, ['AU! IK ZAT DAAR!', 'OW! I WAS SITTING THERE!'], 1.8);
      const from = w.x;
      const to = clamp(from + side * 110, 45, width() - 45);
      yield* during(0.7, (t, time) => {
        w.x = mix(from, to, t);
        w.lift = 80 * size() * 4 * t * (1 - t);
        w.pose = scared(time);
      });
      w.lift = 0;
      w.dir = -side;
      yield* answer(w, ['ik ook. al jaren.', 'so was i. for years.'], 2.2);
    },

    * 'sta-lang'(w) {
      yield* visit(w);
      stand();
      yield* tell(w, ['O! Jij kunt staan!', 'Oh! You can stand!'], 1.8);
      yield* during(1.4, (t, time) => { w.pose = { head: -12 + 24 * Math.abs(Math.sin(time * 2)), rightArm: -150 }; }); // measures him
      yield* tell(w, ['Ik dacht dat je langer was.', 'I thought you were taller.'], 1.9);
      yield* answer(w, ['ik ook.', 'me too.'], 1.7);
    },

    * 'sta-sport'(w) {
      yield* visit(w);
      stand();
      yield* tell(w, ['Je staat. Gaan we iets doen?', 'You are up. Are we doing something?'], 2.1);
      yield* answer(w, ['ik heb het al gedaan. ik sta.', 'i already did it. i stood up.'], 2.2);
      yield* during(1.6, (t, time) => { w.pose = { rightArm: 150 + Math.sin(time * 14) * 14, leftArm: -150 - Math.sin(time * 14) * 14, y: -Math.abs(Math.sin(time * 8)) * 10 }; });
      sit();
      yield* answer(w, ['dat was de sport van vandaag.', 'that was my workout for today.'], 2.3);
    },

    * 'sta-rij'(w) {
      const side = yield* visit(w);
      stand();
      yield* tell(w, ['Sta je in de rij?', 'Are you in a queue?'], 1.7);
      yield* answer(w, ['ja.', 'yes.'], 1.2);
      w.dir = side === 1 ? -1 : 1;
      yield* during(2.2, (t, time) => { w.pose = pose('idle', 'ongeduldig', time / 1.6); });
      yield* tell(w, ['Waar is de rij voor?', 'What is the queue for?'], 1.8);
      yield* answer(w, ['voor het bankje.', 'for the bench.'], 1.8);
      yield* tell(w, ['Het bankje is leeg.', 'The bench is empty.'], 1.8);
      speak(['dan ben ik aan de beurt.', 'then it is my turn.'], 2);
      yield* idle(w, 1);
      sit();
      yield* idle(w, 1.1);
      yield* tell(w, ['En ik dan?', 'And what about me?'], 1.6);
    },

    // The only bench on this side of the street
    * bankje(w) {
      yield* visit(w);
      yield* tell(w, ['Is deze plek vrij?', 'Is this seat taken?'], 2.2);
      yield* answer(w, ['...', '...'], 1.8);
      sans.click(); // he stands up. Or sits down again
      yield* tell(w, pick([['O, dank u. Nee, blijf zitten. Nee, sta. Laat maar.', 'Oh, thank you. No, stay seated. No, stand. Never mind.'], ['Rustige buurman. Mag ik wel.', 'Quiet neighbour. I like that.']]), 2.8);
    },

    * klop(w) {
      yield* visit(w);
      yield* answer(w, ['klop klop.', 'knock knock.'], 1.6);
      yield* tell(w, ['Wie is daar?', 'Who is there?'], 1.6);
      yield* answer(w, ['bot.', 'bone.'], 1.5);
      yield* tell(w, ['Bot wie?', 'Bone who?'], 1.6);
      yield* answer(w, ['bot-erham. eet smakelijk.', 'bone appétit.'], 2.2);
      yield* during(2.2, (t, time) => {
        if (time > 0.7 && !w.isLaughing) {
          w.isLaughing = true;
          say(w, ['HAHAHA. Wacht. Nee.', 'HAHAHA. Wait. No.'], 1.8);
        }
        w.pose = time < 0.7 ? { head: 12 } : { body: Math.sin(time * 14) * 3 - 5, head: -16 + Math.sin(time * 17) * 7, rightArm: -38, leftArm: -30 };
      });
      w.isLaughing = false;
    },

    // He sleeps with his eyes open, probably
    * deken(w) {
      const side = yield* visit(w);
      sit();
      yield* tell(w, ['Pardon, weet u waar...', 'Excuse me, do you know where...'], 1.8);
      yield* answer(w, ['zzz.', 'zzz.'], 1.8);
      yield* tell(w, ['O. Hij slaapt. Met zijn ogen open.', 'Oh. He is asleep. With his eyes open.'], 2.3);
      uncover();
      const mine = put(BLANKET, 'set-prop sans-blanket');
      const from = w.x - side * 40;
      const up = w.lane + 120 * size();
      yield* during(0.9, (t) => {
        lay(mine, mix(from, middle(), t), mix(up, 26, t) + 60 * 4 * t * (1 - t), mix(0.3, 1, t));
        w.pose = { rightArm: -110 + 50 * t, leftArm: -80, body: 14 * t };
      });
      covered(mine).known.add(w);
      yield* tell(w, ['Slaap lekker.', 'Sleep well.'], 1.6);
      const goal = clamp(w.x + side * 130, 45, width() - 45); // on tiptoe
      const start = w.x;
      w.dir = Math.sign(goal - start) || 1;
      yield* during(2, (t, time) => {
        w.x = mix(start, goal, t);
        w.pose = { ...Avatar.move(w.person.avatar, 'walk', time * 0.9), y: -6, rightArm: -60, leftArm: -50 };
      });
      yield* answer(w, ['lekker warm.', 'nice and warm.'], 2);
    },

    // He knows a shortcut
    * kortere(w) {
      const side = yield* visit(w);
      yield* tell(w, isStanding() ? ['Sta jij hier nou altijd?', 'Do you always stand here?'] : ['Zit jij hier nou altijd?', 'Do you always sit here?'], 2);
      w.dir = side; // looks the other way for a moment
      yield* idle(w, 0.7);
      end('val');
      sans.classList.add('is-away');
      w.dir = -side;
      yield* idle(w, 0.6);
      yield* tell(w, ['HÈ? Waar is hij?', 'HUH? Where is he?'], 1.7);
      copy = sans.cloneNode(true);
      copy.classList.remove('is-away');
      copy.classList.add('sans-copy');
      Object.assign(copy, { ariaPressed: 'true', tabIndex: -1, inert: true });
      const x = clamp(w.x + side * 105, 62, width() - 62);
      copy.style.transform = `translate(${x}px, ${-w.lane}px) translateX(-50%)`;
      road.append(copy);
      w.talk = 0;
      speak(['kortere weg.', 'shortcut.'], 1.8, x, w.lane + 180);
      yield* idle(w, 1.1);
      w.dir = side;
      say(w, ['AAH!', 'AAH!'], 1.2);
      yield* during(1.3, (t, time) => { w.pose = scared(time); });
      w.dir = -side;
      hush();
      comeBack();
      yield* idle(w, 0.8);
      yield* tell(w, isStanding() ? ['Hij staat er gewoon weer.', 'He is just standing there again.'] : ['Hij zit er gewoon weer.', 'He is just sitting there again.'], 2);
      yield* answer(w, ['ik ben niet weggeweest.', 'i never left.'], 2.2);
    },

    * staren(w) {
      yield* visit(w);
      yield* tell(w, ['Wie het eerst knippert, verliest.', 'First one to blink loses.'], 2);
      yield* during(4, (t, time) => { w.pose = { body: 10, head: 10 + snap(time, 0.05) * 5 * t, x: snap(time, 0.04, 1) * 4 * t, rightArm: 12, leftArm: -12 }; });
      say(w, ['AAH. MIJN OGEN.', 'AAH. MY EYES.'], 1.7);
      yield* during(1.8, (t, time) => { w.pose = { rightArm: -150, leftArm: -140, head: -14 + Math.sin(time * 16) * 7, body: -5 }; });
      yield* answer(w, ['ik heb geen oogleden.', 'i have no eyelids.'], 2.2);
      yield* tell(w, ['Dat had je mogen zeggen.', 'You could have told me.'], 2);
    },

    * saus(w) {
      const side = yield* visit(w);
      sit();
      const bottle = put(BOTTLE, 'set-prop sans-bottle');
      const at = (x, up, turn) => { bottle.style.transform = `translate(${x}px, ${-up}px) translateX(-50%) rotate(${turn}deg)`; };
      const hand = [w.x - side * 60 * size(), w.lane + 110 * size()];
      try {
        at(...hand, 0);
        say(w, ['Ketchup bij je broodje?', 'Ketchup with your sandwich?'], 2);
        yield* during(2.1, () => { w.pose = { rightArm: -82 }; });
        w.talk = 0;
        speak(['welk broodje?', 'what sandwich?'], 1.6);
        yield* during(1.7, () => { w.pose = { rightArm: -82 }; });
        const mouth = [middle() + side * 14, 116];
        yield* during(0.6, (t) => {
          at(mix(hand[0], mouth[0], t), mix(hand[1], mouth[1], t) + 30 * Math.sin(t * Math.PI), side * -120 * t * -1);
          w.pose = { rightArm: -82 + 60 * t };
        });
        speak(['glok glok glok.', 'glug glug glug.'], 2);
        yield* during(2.1, (t, time) => {
          at(mouth[0], mouth[1] + Math.sin(time * 18) * 3, side * 120);
          w.pose = { head: -4, rightArm: 10, leftArm: -10 };
        });
      } finally {
        bottle.remove();
      }
      yield* tell(w, ['Waar... gaat dat heen?', 'Where... does that go?'], 2);
      yield* answer(w, ['goede vraag.', 'good question.'], 2);
    },

    * hand(w) {
      yield* visit(w);
      yield* tell(w, ['Aangenaam!', 'Nice to meet you!'], 1.4);
      yield* during(0.7, (t) => { w.pose = { rightArm: -84 * t, body: 8 * t }; });
      const noise = put(both(['PFFFRRT', 'PFFFRRT']), 'friend-words');
      noise.style.transform = `translate(${(w.x + middle()) / 2}px, ${-w.lane - 120 * size()}px)`;
      shake();
      yield* during(1.2, (t, time) => { w.pose = { rightArm: -84, body: 8, x: snap(time, 0.04) * 3 }; });
      noise.remove();
      yield* tell(w, ['Dat was ik niet!', 'That was not me!'], 1.6);
      yield* answer(w, ['scheetkussen in de mouw. werkt altijd.', 'whoopee cushion up the sleeve. never fails.'], 2.6);
    },
  };

  // Friends have known him for longer
  const FRIENDS = {
    mieles: [
      [[0, 'Hoe doe jij dat, teleporteren?', 'How do you do it, teleporting?'], [1, 'kortere weg.', 'shortcut.'], [0, 'DAT ZEG IK OOK ALTIJD.', 'THAT IS WHAT I ALWAYS SAY.']],
      [[0, 'Jouw bankje glitcht niet. Het mijne wel.', 'Your bench does not glitch. Mine does.'], [1, 'ik zit er gewoon op.', 'i just sit on it.'], [0, 'Hm. Nooit geprobeerd.', 'Hm. Never tried that.']],
    ],
    bart: [
      [[0, 'Mooi bankje. Zelf gebouwd?', 'Nice bench. Built it yourself?'], [1, 'nee. zelf op gaan zitten.', 'no. sat on it myself.'], [0, 'Ook een vak.', 'That is a craft too.']],
      [[0, 'Blijf zo zitten. Ik teken je.', 'Stay like that. I will draw you.'], [1, 'dat komt goed uit.', 'that works out well.'], [0, 'Handen in je zakken. Fijn. Handen zijn moeilijk.', 'Hands in your pockets. Great. Hands are hard.']],
    ],
    max: [
      [[0, 'Ur.', 'Ur.'], [1, 'ur.', 'ur.'], [0, 'HIJ SPREEKT UR!', 'HE SPEAKS UR!']],
      [[0, 'Ben jij een eindbaas?', 'Are you a final boss?'], [1, 'ik heb pauze.', 'i am on my break.'], [0, 'Hoe lang al?', 'Since when?'], [1, 'ja.', 'yes.']],
    ],
    pejoe: [
      [[0, 'UwU', 'UwU'], [1, 'uwu.', 'uwu.'], [0, 'HIJ DEED HET! :3', 'HE DID IT! :3']],
      [[0, 'Ben jij een lettertype?', 'Are you a font?'], [1, 'alleen op papier.', 'only on paper.'], [0, 'Dat ga ik programmeren.', 'I am going to program that.']],
    ],
    tomsom: [
      [[0, 'Capuchon, geen nek. Amogus?', 'Hood, no neck. Amogus?'], [1, 'te veel botten.', 'too many bones.'], [0, 'Dat zou een amogus zeggen.', 'That is what an amogus would say.']],
      [[0, 'Welk deurnummer is dit?', 'Which door number is this?'], [1, 'dit is een bankje.', 'this is a bench.'], [0, 'Dus deur nul.', 'So door zero.']],
    ],
    gerit: [
      [[0, 'Handen in je zakken. Respect.', 'Hands in your pockets. Respect.'], [1, 'insgelijks.', 'likewise.'], [0, 'Super.', 'Super.']],
      [[0, 'Jij krijgt geen koekje.', 'You are not getting a biscuit.'], [1, 'ik heb geen maag.', 'i have no stomach.'], [0, 'Dan mag je er één ruiken.', 'Then you may smell one.'], [1, 'ik heb geen neus.', 'i have no nose.']],
    ],
  };
  // The head of Sans on the clothes of Super Gerit. It happens, with random avatars
  const SUPER = [
    [[0, 'hé. jij hebt mijn hoofd.', 'hey. you have my head.'], [1, 'jij hebt gerits trui.', 'you have gerit\'s jumper.'], [0, 'super.', 'super.'], [1, 'super.', 'super.']],
    [[0, 'ik ben super sans.', 'i am super sans.'], [1, 'ik ben gewone sans.', 'i am regular sans.'], [0, 'wat kan jij?', 'what can you do?'], [1, 'zitten.', 'sit.'], [0, 'dat is ook super.', 'that is super too.']],
  ];
  function* talk(w, id) {
    yield* visit(w);
    for (const [who, ...line] of pick(id === 'super' ? SUPER : FRIENDS[id])) {
      if (who) yield* answer(w, line);
      else yield* tell(w, line, 2.3);
    }
    yield* during(0.9, (t) => { w.pose = { ...(id === 'gerit' || id === 'super' ? { head: 14 * Math.sin(t * Math.PI) } : { rightArm: 150 * Math.sin(t * Math.PI) }) }; });
  }

  let busy = null; // who is with him now
  function* act(w, kind) {
    busy = w;
    hush();
    comeBack();
    try {
      const name = kind.slice(5);
      if (ACTS[name]) yield* ACTS[name](w);
      else yield* talk(w, name);
    } finally {
      if (busy === w) {
        busy = null;
        hush();
        comeBack();
      }
    }
  }

  // Outside this file every kind starts with 'sans ', because others have a 'saus' too
  const has = (kind) => kind.startsWith('sans ') && Boolean(ACTS[kind.slice(5)] || FRIENDS[kind.slice(5)] || kind === 'sans super');
  window.mieles.sans = (kind) => {
    if (kind === 'super') {
      unlock('console');
      const avatar = Avatar.clean({ parts: Object.fromEntries(Object.keys(Avatar.PARTS).map((part) => [part, { item: part === 'head' ? 'Sans' : 'Super Gerit' }])) });
      window.Wereld?.center();
      add({ avatar, lines: window.Sans.superLines(avatar), isShy: false, isAsked: true }, 'right').catch(() => {});
      return '💀';
    }
    if (['val', 'waai', 'steel'].includes(kind)) { // how the blanket goes
      unlock('console');
      if (kind === 'steel') return window.mieles.boef('deken');
      (blanket ? Promise.resolve() : cover()).then(() => setTimeout(end, 900, kind));
      return '🧣';
    }
    if (has(`sans ${kind}`)) return window.mieles.voorbij(`sans ${kind}`);
    unlock('console');
    return [...Object.keys(ACTS), 'val', 'waai', 'steel', ...Object.keys(FRIENDS), 'super'].join(', ');
  };

  return {
    has,
    act,
    friendOf: (kind) => (FRIENDS[kind.slice(5)] ? kind.slice(5) : null),
    // Somebody who walks past: what he could do, once per walk. id: which friend this is
    kinds(w, id) {
      const isSuper = !id && Boolean(window.Sans.superLines(w.person.avatar));
      if (w.sawSans || Math.abs(w.x - middle()) > (isSuper ? NEAR * 3 : NEAR)) return [];
      if (busy && busy.act && busy.el.isConnected) return [];
      w.sawSans = true;
      if (isSuper) return ['sans super'];
      const isUp = isStanding();
      if (Math.random() > (isUp ? CHANCE * 1.8 : CHANCE)) return []; // that is special
      const some = Object.keys(ACTS).filter((name) => (isUp && Math.random() < 0.7 ? name.startsWith('sta-') : isUp || !name.startsWith('sta-')));
      return id ? (FRIENDS[id] ? [`sans ${id}`] : []) : some.map((name) => `sans ${name}`);
    },
  };
};
// What Super Sans says when you click on him. Nothing for anybody else
window.Sans.superLines = ({ parts }) => (parts.head?.item === 'Sans' && parts.torso?.item === 'Super Gerit' ? [
  ['super. denk ik.', 'super. i guess.'],
  ['mijn superkracht? pauze.', 'my superpower? breaks.'],
  ['de G staat voor grapje.', 'the G stands for gag.'],
  ['handen in mijn zakken. dubbel zo goed als gerit.', 'hands in my pockets. twice as good as gerit.'],
] : null);
