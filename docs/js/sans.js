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
  let blanket = null;
  const uncover = () => {
    blanket?.remove();
    blanket = null;
  };
  sans.addEventListener('click', uncover); // he stands up, and it slides off

  let copy = null;
  const comeBack = () => {
    copy?.remove();
    copy = null;
    sans.classList.remove('is-away');
  };

  const ACTS = {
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
      blanket = put(BLANKET, 'set-prop sans-blanket');
      const mine = blanket;
      const at = (x, up, scale) => { mine.style.transform = `translate(${x}px, ${-up}px) translateX(-50%) scale(${scale})`; };
      const from = w.x - side * 40;
      const up = w.lane + 120 * size();
      yield* during(0.9, (t) => {
        at(mix(from, middle(), t), mix(up, 26, t) + 60 * 4 * t * (1 - t), mix(0.3, 1, t));
        w.pose = { rightArm: -110 + 50 * t, leftArm: -80, body: 14 * t };
      });
      mine.style.zIndex = 60; // it is on Sans now: behind everybody who walks past
      yield* tell(w, ['Slaap lekker.', 'Sleep well.'], 1.6);
      const goal = clamp(w.x + side * 130, 45, width() - 45); // on tiptoe
      const start = w.x;
      w.dir = Math.sign(goal - start) || 1;
      yield* during(2, (t, time) => {
        w.x = mix(start, goal, t);
        w.pose = { ...Avatar.move(w.person.avatar, 'walk', time * 0.9), y: -6, rightArm: -60, leftArm: -50 };
      });
      yield* answer(w, ['lekker warm.', 'nice and warm.'], 2);
      setTimeout(() => { if (blanket === mine) uncover(); }, 25000);
    },

    // He knows a shortcut
    * kortere(w) {
      const side = yield* visit(w);
      yield* tell(w, ['Zit jij hier nou altijd?', 'Do you always sit here?'], 2);
      w.dir = side; // looks the other way for a moment
      yield* idle(w, 0.7);
      uncover();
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
      yield* tell(w, ['Hij zit er gewoon weer.', 'He is just sitting there again.'], 2);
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
    if (has(`sans ${kind}`)) return window.mieles.voorbij(`sans ${kind}`);
    unlock('console');
    return [...Object.keys(ACTS), ...Object.keys(FRIENDS), 'super'].join(', ');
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
      if (Math.random() > CHANCE) return [];
      return id ? (FRIENDS[id] ? [`sans ${id}`] : []) : Object.keys(ACTS).map((name) => `sans ${name}`);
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
