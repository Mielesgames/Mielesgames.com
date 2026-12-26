// A wanted poster hangs on the wall of the homepage (js/boef.js), and the one who is on it just walks past. Then somebody
// recognizes him: one asks for an autograph, another calls the police from inside a box. js/boef.js loads this and lends its tools.
//
// SPOTTED: what ordinary people do, BY_COP: an officer, LOOKALIKE: when it is only somebody with the same head. For each one the
// lines [who, Dutch, English], 0 is who saw him and 1 is him, and then: what happens after that (THEN). One of outcomes is
// chosen every time. To add something: a line there. In the console: mieles.opsporing('gezien', 'bellen').
window.Herkend = function ({ walkers, add, say, size, begin, during, pick, put, isStage, isOrdinary, isFree, isBusy, view, inView, go, stay, tells, standing, listens, fresh, lasts, art, poster, FACE, BURGLAR_LINES, COP_LINES }) {
  const RETURNS = 0.7; // how often he comes by again
  const MOST = 3; // so many people recognize somebody, for each poster
  const NOTHING = { loot: { name: ['', ''] } }; // for tells(): nothing was taken here

  const SPOTTED = {
    handtekening: { lines: [[0, 'U bent van de poster! Mag ik een handtekening?', 'You are from the poster! May I have an autograph?'], [1, 'Eh. Ja. Natuurlijk. Voor wie?', 'Er. Yes. Of course. For whom?'], [0, 'Voor de politie. Grapje. Voor mijn moeder.', 'For the police. Kidding. For my mother.'], [1, 'Doe haar de groeten. Ik was hier niet.', 'Say hi to her. I was never here.']] },
    tweeling: { lines: [[0, 'Is dat uw tweelingbroer, op die poster?', 'Is that your twin brother, on that poster?'], [1, 'Ja! Precies! Mijn... broer.', 'Yes! Exactly! My... brother.'], [0, 'Wat erg voor uw moeder.', 'How awful for your mother.'], [1, 'Ze huilt elke dag. Om hem. Niet om mij.', 'She cries every day. About him. Not about me.'], [0, 'Sterkte. Hier, een koekje.', 'Stay strong. Here, a biscuit.']] },
    goedgelovig: { lines: [[0, 'Bent u die van de poster?', 'Are you the one from the poster?'], [1, 'Nee.', 'No.'], [0, 'O. Gelukkig!', 'Oh. Thank goodness!'], [1, 'Die op de poster is veel knapper.', 'The one on the poster is much better looking.'], [0, 'Ja, nu u het zegt. Fijne dag!', 'Yes, now that you mention it. Have a nice day!']], then: 'relief' },
    koekjes: { lines: [[0, 'Weet je dat er een beloning op je staat? In koekjes.', 'Do you know there is a reward for you? In biscuits.'], [1, 'Hoeveel?', 'How many?'], [0, 'Heel veel.', 'A lot.'], [1, 'En als ik mezelf breng?', 'And if I bring myself in?'], [0, 'Dan delen we. Ik heb je gevonden.', 'Then we share. I found you.']] },
    recensie: { lines: [[0, 'Die foto doet je geen recht.', 'That picture does not do you justice.'], [1, 'DANK JE. Dat zeg ik ook steeds.', 'THANK YOU. That is what I keep saying.'], [0, 'Ik zou een klacht indienen.', 'I would file a complaint.'], [1, 'Bij wie?', 'With whom?'], [0, 'Bij de... o. Lastig.', 'With the... oh. Tricky.']] },
    speurneus: { lines: [[0, 'Neus: klopt. Oren: kloppen. Schoenen: kloppen.', 'Nose: match. Ears: match. Shoes: match.'], [1, 'Toeval.', 'Coincidence.'], [0, 'Dat had ik ook opgeschreven. Zaak gesloten.', 'That is what I wrote down too. Case closed.']] },
    muur: { lines: [[0, 'Jij lijkt precies op die poster daar.', 'You look exactly like that poster there.'], [1, 'Welke poster?', 'What poster?']], then: 'cover' },
    paniek: { lines: [[0, 'DAT IS HEM! HOUD DE DIEF!', 'THAT IS HIM! STOP THIEF!'], [1, 'Waar?! WAAR?!', 'Where?! WHERE?!']], then: 'run' },
    zweten: { lines: [], then: 'sweat' },
    dapper: { lines: [[0, 'HALT! Burgerarrest!', 'HALT! Citizen\'s arrest!'], [1, 'Jij? Waarmee?', 'You? With what?']], then: 'arrest', outcomes: ['gelukt', 'boe'] },
    bellen: { lines: [], then: 'call', outcomes: ['mee', 'poster'] },
    verstoppen: { lines: [], then: 'hide', outcomes: ['mee', 'poster'] },
  };
  const BY_COP = {
    kijken: { lines: [[0, 'Hé. Kijk eens naar links. Ja. Net als op de poster.', 'Hey. Look to the left. Yes. Just like on the poster.'], [1, 'Kijk! Daar! Een vliegende koe!', 'Look! There! A flying cow!']], then: 'trick' },
    vergelijk: { lines: [[0, 'Die van de poster kijkt bozer dan u.', 'The one on the poster looks angrier than you.'], [1, 'Ik heb vandaag goed geslapen.', 'I slept well today.'], [0, 'Dan bent u het niet. Fijne dag nog.', 'Then it is not you. Have a nice day.']] },
    ophangen: { lines: [[0, 'U bent aangehouden. Voor die poster.', 'You are under arrest. For that poster.'], [1, 'Die heb ik niet opgehangen!', 'I did not put that up!'], [0, '...Dat klopt. Dat was ik.', '...True. That was me.'], [1, 'Dan zijn we klaar.', 'Then we are done here.']], then: 'relief' },
  };
  const LOOKALIKE = {
    toch: { lines: [[0, 'HOUD DE... o. Jij bent het niet.', 'STOP TH... oh. It is not you.'], [1, 'Dat is al de derde keer vandaag.', 'That is the third time today.']] },
    kapper: { lines: [[0, 'Jij lijkt op die van de poster.', 'You look like the one on the poster.'], [1, 'Zelfde kapper. Andere hobby\'s.', 'Same barber. Other hobbies.']] },
  };
  const TO_PLAYER = [['Psst. Jij hangt daar aan de muur.', 'Psst. You are on the wall over there.'], ['Ik heb niks gezien. En jij ook niet.', 'I saw nothing. And neither did you.'], ['Bent u het echt? Op papier lijkt u groter.', 'Is it really you? You look taller on paper.']];

  const same = (a, b) => a.skin === b.skin && Object.keys(Avatar.PARTS).every((part) => a.parts[part]?.item === b.parts[part]?.item);
  const isOnPoster = (w, { avatar }) => (avatar === FACE ? Boolean(w.sprite) : !w.sprite && same(w.person.avatar, avatar));
  const looksLike = (w, { avatar }) => !w.isCop && !w.sprite && avatar.parts.head.item !== 'Template' && w.person.avatar.parts.head.item === avatar.parts.head.item;
  const choose = (list, group) => window.Afwisseling.choose(list, { group: `gezien ${group}`, must: true });
  const act = (one, what) => { one.act?.return?.(); begin(one, what); };

  // He walks past again, as if nothing happened. person: who he was
  function comeBack(mine, person) {
    setTimeout(() => {
      if (poster() !== mine || isBusy() || isStage() || walkers.length > 6 || Math.random() > RETURNS) return;
      const one = person && mine.avatar !== FACE ? { ...person, role: 'gezien', isSprite: false } : { avatar: Avatar.random(), lines: BURGLAR_LINES, role: 'gezien', isSprite: true };
      add(one, pick(['left', 'right'])).catch(() => {}); // he is still on the street
    }, 12000 + Math.random() * 20000);
  }
  function ask(kind, x) {
    const mine = poster();
    Promise.all([
      add({ avatar: Avatar.random(), lines: [['Hoi.', 'Hi.']], role: 'getuige' }, x - 90),
      add({ avatar: Avatar.random(), lines: BURGLAR_LINES, role: 'gezien', isSprite: true }, x + 90),
    ]).then(([w, him]) => { if (poster() === mine) recognize(w, him, SPOTTED, Object.hasOwn(SPOTTED, kind || '') ? kind : choose(Object.keys(SPOTTED), 'mens'), mine); }).catch(() => {});
  }

  // Every frame, for everybody. True: w saw him, and does something now
  function spots(w) {
    const mine = poster();
    if (!mine || isBusy() || w.sprite || w.isShy || w.isPlayer || mine.seen >= MOST || mine.seers.has(w) || !isFree(w) || !(w.isCop || isOrdinary(w)) || isOnPoster(w, mine)) return false;
    const other = walkers.find((one) => one !== w && (one.isPlayer || isFree(one)) && Math.abs(one.x - w.x) < 230 && (isOnPoster(one, mine) || looksLike(one, mine)));
    if (!other || (other.isPlayer && other.lift > 0)) return false;
    mine.seers.add(w);
    const isHim = isOnPoster(other, mine);
    if (!isHim && (other.isPlayer || Math.random() < 0.5)) return false;
    mine.seen += 1;
    if (other.isPlayer) { // the visitor has the controls
      w.dir = Math.sign(other.x - w.x) || 1;
      w.wait = 2.8;
      say(w, fresh(TO_PLAYER, 'speler'), 2.8);
      return true;
    }
    const list = !isHim ? LOOKALIKE : w.isCop ? BY_COP : SPOTTED;
    recognize(w, other, list, choose(Object.keys(list), !isHim ? 'lijkt' : w.isCop ? 'agent' : 'mens'), mine);
    return true;
  }
  function recognize(w, him, list, kind, mine) {
    act(w, spotted(w, him, list[kind], mine, kind));
    act(him, listens(him, w));
  }

  // ---------- what they do ----------
  const speed = () => 230 * size() / 0.75;
  // people: [who saw him, him, the officer]. The first one waits until everybody is done
  function* talk(people, lines) {
    for (const [who, nl, en, time = lasts([nl, en])] of lines) {
      if (!people[who] || !walkers.includes(people[who])) continue;
      for (const one of people) if (one) one.talk = 0;
      say(people[who], [nl, en], time);
      yield* stay(people[0], time + 0.1);
    }
  }
  function* spotted(w, him, { lines, then, outcomes }, mine, kind) {
    const { dir } = w;
    if (mine.trace) mine.trace.isBusy = true; // it stays there until they are done
    if (w.isCop) w.isPatrol = true;
    const scene = { w, him, mine, away: Math.sign(him.x - w.x) || 1, outcome: outcomes && choose(outcomes, `afloop ${kind}`), clean: [] };
    try {
      yield* go(w, () => him.x - (Math.sign(him.x - w.x) || 1) * 110 * size() / 0.75, 110);
      face(w, him);
      yield* talk([w, him], lines);
      if (then) yield* THEN[then](scene);
    } finally {
      for (const work of scene.clean) work();
      if (mine.trace) mine.trace.isBusy = false;
      w.isPatrol = false;
      if (!w.isCop) w.dir = dir;
    }
  }
  function face(w, him) {
    w.dir = Math.sign(him.x - w.x) || 1;
    him.dir = -w.dir;
  }
  function* leaves(one, way, fast) {
    yield* go(one, () => (way > 0 ? view().right + 160 : view().left - 160), fast);
    one.dir = way;
  }
  function* covers(him, x) {
    yield* go(him, inView(x), 190);
    yield* during(5, (t, time) => { him.pose = { rightArm: 92, leftArm: -92, head: Math.sin(time * 5) * 12 }; });
  }
  function drop(w) { // sweat
    const el = put('', 'thief-sweat');
    const [x, up] = [w.x + (Math.random() - 0.5) * 50 * size(), w.lane + (170 + Math.random() * 60) * size()];
    el.animate([{ transform: `translate(${x}px, ${-up}px)` }, { transform: `translate(${x - w.dir * 40}px, ${-w.lane}px)`, opacity: 0.6 }], { duration: 600, easing: 'ease-in' }).onfinish = () => el.remove();
  }
  // With the phone at his ear, whatever he says
  function* phoning(w, him, lines) {
    const phone = put(art.telefoon, 'set-prop thief-phone');
    phone.style.width = `${20 * size() / 0.75}px`;
    const talking = talk([w, him], lines);
    try {
      for (let dt = 0; !talking.next(dt).done; dt = yield) {
        w.pose = { ...standing(w, 0), rightArm: 150, head: -4 };
        phone.style.transform = `translate(${w.x - w.dir * 30 * size()}px, ${-(w.lane + 178 * size())}px) translate(-50%, 0)`;
        phone.hidden = w.el.classList.contains('is-boxed');
      }
    } finally {
      phone.remove();
    }
  }
  // Somebody called. An officer comes running from the other side
  function* police(scene) {
    const { w, him, mine, away, outcome } = scene;
    let cop = walkers.find((one) => one.isCop && isFree(one));
    if (!cop) add({ avatar: Avatar.random(), lines: COP_LINES, role: 'cop' }, away > 0 ? 'right' : 'left').then((one) => { cop = one; }).catch(() => {});
    for (let time = 0; !cop && time < 6; time += yield) w.pose = standing(w, time);
    if (!cop) return yield* talk([w, him], [[0, 'Ze zijn in gesprek. Ik wacht.', 'The line is busy. I am waiting.']]);
    cop.isPatrol = true;
    scene.clean.push(() => { cop.isPatrol = false; });
    act(cop, function* () {
      yield* go(cop, () => him.x + away * 125 * size() / 0.75, speed());
      yield* listens(cop, w);
    }());
    for (let time = 0; Math.abs(cop.x - him.x) > 150 && walkers.includes(cop) && time < 12; time += yield) w.pose = standing(w, time);
    him.dir = away;
    cop.dir = -away;
    const all = [w, him, cop];
    if (outcome === 'poster') {
      yield* talk(all, [[2, 'POLITIE! Waar is de dief?!', 'POLICE! Where is the thief?!'], [1, 'Die hangt daar. Aan de muur.', 'Over there. On the wall.']]);
      act(cop, function* () { yield* go(cop, inView(mine.x + 60), speed()); cop.dir = -1; yield* listens(cop, w); }());
      act(him, leaves(him, away, 105));
      yield* stay(w, 1.2);
      yield* talk(all, [[2, 'HANDEN OMHOOG!', 'HANDS UP!'], [2, 'Hij zegt niks. Verdacht.', 'He says nothing. Suspicious.'], [2, 'Meekomen, jij.', 'You are coming with me.']]);
      if (poster() === mine) mine.drop();
      act(cop, leaves(cop, -away, 120));
      return yield* talk(all, [[0, 'Maar... hij... laat maar.', 'But... he... never mind.']]);
    }
    yield* talk(all, [[2, 'POLITIE! U gaat mee.', 'POLICE! You are coming with me.'], [1, 'Oké. Maar dan wil ik een betere foto.', 'Okay. But then I want a better picture.'], [2, 'Dat regelen we op het bureau.', 'We will arrange that at the station.']]);
    act(him, leaves(him, away, 118));
    act(cop, function* () { yield* go(cop, () => him.x - away * 90 * size() / 0.75, 150); yield* leaves(cop, away, 118); }());
    yield* stay(w, 0.8);
    if (poster() === mine) mine.drop(); // they do not need it any more
    yield* talk(all, [[0, 'Ik ben een held. Een bellende held.', 'I am a hero. A calling hero.']]);
  }

  const THEN = {
    * relief({ w, him, away }) {
      act(him, function* () { yield* go(him, inView(him.x + away * 150), 110); yield* listens(him, w); }());
      yield* stay(w, 1.3);
      yield* talk([w, him], [[1, 'Pfff. Dat ging goed.', 'Phew. That went well.']]);
    },
    // In front of it, as wide as he can
    * cover({ w, him, mine }) {
      act(him, covers(him, mine.x));
      yield* stay(w, 2.4);
      yield* talk([w, him], [[0, 'Die waar jij nu voor staat.', 'The one you are standing in front of.'], [1, 'Mooie muur, hè? Niet naar kijken.', 'Nice wall, right? Do not look at it.', 2.6]]);
    },
    // Both of them, and nobody knows from what
    * run({ w, him, away }) {
      act(him, leaves(him, away, speed()));
      yield* go(w, () => inView(w.x - away * 260), speed());
      yield* tells(w, [['Zo. Dat was dapper van mij.', 'There. That was brave of me.']], NOTHING);
    },
    * trick({ w, him, away }) {
      w.dir *= -1;
      act(him, leaves(him, away, speed()));
      yield* stay(w, 1.8);
      yield* tells(w, [['Ik zie geen koe.', 'I do not see a cow.']], NOTHING);
      w.dir *= -1;
      yield* tells(w, [['...Hé.', '...Hey.']], NOTHING);
    },
    // He saw nothing. Nothing at all
    * sweat({ w, him, away }) {
      let last = 0;
      const sweating = function* (doing) {
        let dt = 0;
        let time = 0;
        while (!doing.next(dt).done) {
          dt = yield;
          time += dt;
          if (time - last < 0.13) continue;
          last = time;
          drop(w);
        }
        last = 0;
      };
      yield* stay(w, 0.8);
      yield* sweating(talk([w, him], [[0, 'Ik heb niks gezien.', 'I did not see anything.'], [1, 'Ik vroeg ook niks.', 'I did not ask anything.'], [0, 'NIKS! Lekker weertje! DOEI!', 'NOTHING! Nice weather! BYE!']]));
      yield* sweating(go(w, () => inView(w.x - away * 420, 20), speed() * 1.2));
      yield* talk([w, him], [[1, 'Rare vent.', 'Weird fellow.']]);
    },
    // With his finger
    * arrest({ w, him, away, outcome }) {
      const pointing = function* (lines) {
        const talking = talk([w, him], lines);
        for (let dt = 0, time = 0; !talking.next(dt).done; time += dt) { w.pose = { ...standing(w, 0), rightArm: -90 + Math.sin(time * 16) * 3, head: -4 }; dt = yield; }
      };
      yield* pointing([[0, 'Met... deze vinger.', 'With... this finger.'], [1, 'Is hij geladen?', 'Is it loaded?'], [0, 'Wil je dat uitproberen?', 'Do you want to find out?']]);
      if (outcome === 'gelukt') {
        yield* pointing([[1, 'Oké, oké! Niet wijzen!', 'Okay, okay! No pointing!']]);
        act(him, leaves(him, away, 105));
        yield* stay(w, 0.6);
        yield* pointing([[0, 'Dit werkt ECHT?', 'This actually WORKS?']]);
        const walk = leaves(w, away, 105);
        for (let dt = 0; !walk.next(dt).done; dt = yield) w.pose = { ...w.pose, rightArm: -90 };
        return;
      }
      yield* talk([w, him], [[1, 'Boe.', 'Boo.', 1]]);
      act(him, leaves(him, away, 105));
      yield* during(2.6, (t) => { w.pose = { body: -88 * Math.min(1, t * 5), y: 0, rightArm: -90 }; });
      yield* talk([w, him], [[0, 'Hij is ontsnapt. Maar hij was BANG.', 'He got away. But he was SCARED.']]);
    },
    * call(scene) {
      const { w, him } = scene;
      w.dir *= -1; // so he does not hear it
      yield* phoning(w, him, [[0, 'Hallo, politie? Hij staat achter me.', 'Hello, police? He is right behind me.'], [1, 'Met wie bel je?', 'Who are you calling?'], [0, 'Met... mijn oma.', 'My... grandma.'], [1, 'Doe haar de groeten!', 'Say hi to her!'], [0, 'U krijgt de groeten van de dief, agent. Oma. OMA.', 'The thief says hi, officer. Grandma. GRANDMA.']]);
      w.dir *= -1;
      yield* police(scene);
    },
    // First far away, then into a box, and then he calls
    * hide(scene) {
      const { w, him, away } = scene;
      say(w, ['AAAAH!', 'AAAAH!'], 1.2);
      yield* go(w, inView(w.x - away * 300, 90), speed() * 1.15);
      const box = put(art.doos, 'set-prop thief-hide');
      box.style.width = `${150 * size() / 0.75}px`;
      box.style.transform = `translate(${w.x}px, ${-w.lane + 4}px) translate(-50%, 0)`;
      w.el.classList.add('is-boxed');
      scene.clean.push(() => { box.remove(); w.el.classList.remove('is-boxed'); });
      act(him, function* () { yield* go(him, () => w.x + away * 130 * size() / 0.75, 95); yield* listens(him, w); }());
      yield* phoning(w, him, [[0, '*fluistert* Politie? Ik zit in een doos.', '*whispers* Police? I am in a box.'], [0, '*fluistert* Nee, dé doos. Die ene met ogen.', '*whispers* No, THE box. The one with eyes.'], [1, 'Praat die doos?', 'Is that box talking?'], [0, 'Nee.', 'No.'], [1, 'O. Oké.', 'Oh. Okay.']]);
      yield* police(scene);
    },
  };

  return { spots, comeBack, ask, kinds: Object.keys(SPOTTED) };
};
