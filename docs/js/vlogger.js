// Now and then somebody on the street of the homepage is making a video: a vlogger with a cameraman and somebody with a microphone
// on a pole behind him, or a small streamer who films himself with his phone. js/voorbijgangers.js loads this and lends its tools.
// In the console: mieles.vlogger('ploeg', 'interview') or mieles.vlogger('mobiel').
//
// To add something: a scene in EXTRAS, and its name in the list of ploeg or mobiel (KINDS).
// A thief who runs by with something (js/boef.js) goes before everything: scoop().
window.Vlogger = function ({ robbery = () => null, walkers, add, say, begin, during, put, pick, size, shake, isCalm, isStage }) {
  const CHANCE = 0.05;
  const PAUSE = 100000; // one video at a time, and then a while nothing
  let last = -Infinity;
  const view = () => window.Wereld?.view() || { left: 0, right: document.querySelector('.home').clientWidth };
  const svg = (box, inner) => `<svg viewBox="${box}" aria-hidden="true"><g stroke="#120b24" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>`;
  // The drawings are Claude's: TEKENLIJST.md. They look to the right
  const ART = {
    camera: svg('0 0 130 84', '<path fill="#3a3148" d="M22 30h70v40H22z"/><path fill="#5c5470" d="M92 38h14l16-10v44l-16-10H92z"/><path fill="#5c5470" d="M30 8h44l-6 22H36z"/><circle cx="40" cy="50" r="10" fill="#8a8fa6"/><circle cx="68" cy="50" r="10" fill="#8a8fa6"/><path fill="#8a4f26" d="M4 44h18v16H4z"/><circle class="film-lamp" cx="84" cy="38" r="5" fill="#ff4a3d"/>'),
    hengel: svg('0 0 330 150', '<path fill="none" stroke="#120b24" stroke-width="10" d="M6 142L282 26"/><path fill="none" stroke="#8a8fa6" stroke-width="4" d="M6 142L282 26"/><path fill="#8d84a8" d="M262 14l12 6 6-12 10 9 12-8 3 13 14 0-5 13 11 8-12 8 3 13-14-2-6 12-10-9-12 7-2-13-13-3 7-11-10-9 11-6z"/>'),
    mobiel: svg('0 0 40 66', '<path fill="#120b24" d="M5 4h30v58H5z"/><path fill="#6fd0ff" stroke="none" d="M9 10h22v42H9z"/><path fill="#ffd9b0" stroke="none" d="M14 24h12v14H14z"/>'),
  };
  const fresh = (lines, group) => lines[window.Afwisseling?.choose(lines.map((_, i) => i), { group: `vlog ${group}`, must: true }) ?? 0];
  const KINDS = {
    ploeg: {
      speed: 105, extras: ['interview', 'interview', 'opnieuw', 'bonk', 'uit'],
      hello: [['Hallo allemaal! We zijn hier bij... een stoep!', 'Hello everybody! We are here at... a pavement!'], ['Vandaag: vierentwintig uur op één stoep!', 'Today: twenty-four hours on one pavement!'], ['Dit gebouw heeft een deur. Geen grap.', 'This building has a door. I am not joking.'], ['Welkom terug! Jullie waren nooit weg!', 'Welcome back! You never left!']],
      bye: [['Vergeet niet te abonneren! Ik vergeet het zelf ook.', 'Do not forget to subscribe! I forget it myself.'], ['Tot morgen! Of straks, als dit mislukt is!', 'See you tomorrow! Or later, when this went wrong!'], ['Duimpje omhoog! Of een elleboog!', 'Thumbs up! Or an elbow!']],
    },
    mobiel: {
      speed: 78, extras: ['interview', 'kijkers', 'kijkers', 'chat', 'struikel'],
      hello: [['Hoi chat! Hoi! ...Hoi mam.', 'Hi chat! Hi! ...Hi mum.'], ['We zijn live! Met zijn drieën!', 'We are live! All three of us!'], ['Even kijken of ik in beeld ben. Een half oog. Prima.', 'Let me see if I am in the picture. Half an eye. Fine.']],
      bye: [['Ik moet stoppen, mijn arm is moe.', 'I have to stop, my arm is tired.'], ['Dat was de stream! Bedankt, alle vier!', 'That was the stream! Thank you, all four of you!'], ['Nog twee procent batterij! Doei!', 'Two per cent battery left! Bye!']],
    },
  };
  const WAVES = [['HOI MAM!', 'HI MUM!'], ['Kom ik nu op televisie?', 'Will I be on television?'], ['Ik zie er niet uit!', 'I look terrible today!'], ['Welke kant is mijn goede kant?', 'Which side is my good side?'], ['Doe alsof ik er niet ben.', 'Pretend I am not here.'], ['Abonneren doe ik nooit. Uit principe.', 'I never subscribe. On principle.']];
  const QUESTIONS = [
    [['Wat is uw geheim?', 'What is your secret?'], [['Dat zeg ik niet. Daarom is het er een.', 'I will not say. That is why it is one.'], ['Boterhammen.', 'Sandwiches.'], ['Ik kan mijn eigen naam achterstevoren. Bijna.', 'I can say my own name backwards. Nearly.']]],
    [['Hoeveel tegels heeft deze stoep?', 'How many tiles does this pavement have?'], [['Genoeg.', 'Enough.'], ['Honderdtwaalf. Ik loop hier al even.', 'A hundred and twelve. I have been here for a while.'], ['Is dit een quiz? Win ik iets?', 'Is this a quiz? Do I win something?']]],
    [['Beschrijf uzelf in één woord!', 'Describe yourself in one word!'], [['Eén woord is te weinig.', 'One word is not enough.'], ['Lopend.', 'Walking.'], ['Eh.', 'Er.']]],
    [['Wat vindt u van mijn filmpjes?', 'What do you think of my videos?'], [['Wie bent u?', 'Who are you?'], ['Vooral het einde is mooi.', 'The end is the best bit.'], ['Mijn oma kijkt. Zij kan de knop niet vinden.', 'My grandma watches. She cannot find the button.']]],
  ];
  // A thief. {it}: what he has
  const SCOOP = {
    ploeg: {
      see: [['EEN DIEF! MET {it}! DRAAIEN! DRAAIEN!', 'A THIEF! WITH {it}! KEEP ROLLING!'], ['STOP HET FILMPJE! Nee! NIET STOPPEN! HEM FILMEN!', 'STOP THE VIDEO! No! DO NOT STOP! FILM HIM!']],
      behind: [['Niet MIJ filmen! HEM! Achter jullie!', 'Do not film ME! HIM! Behind you!']],
      live: [['We zijn er live bij! Hij heeft {it}!', 'We are here live! He has {it}!'], ['Meneer de dief! Eén vraag voor de kijkers!', 'Mister thief! One question for the viewers!']],
      crew: [['Ik heb hem! Een beetje scheef, maar ik heb hem!', 'I got him! A bit crooked, but I got him!'], ['Dit is beter dan "vierentwintig uur op een stoep".', 'This beats "twenty-four hours on a pavement".']],
    },
    mobiel: {
      see: [['CHAT! CHAT! EEN DIEF! MET {it}!', 'CHAT! CHAT! A THIEF! WITH {it}!']],
      live: [['Chat zegt: "Is dit nep?" NEE CHAT!', 'Chat says: "Is this fake?" NO CHAT!'], ['Chat zegt: "Doe iets!" Ik DOE iets! Ik film!', 'Chat says: "Do something!" I AM! I am filming!']],
    },
  };
  const ENDINGS = {
    gepakt: [['GEPAKT! Voor de camera! Duimpje omhoog!', 'CAUGHT! On camera! Thumbs up!'], ['Hij ligt! Dit wordt mijn beste filmpje!', 'He is down! This will be my best video!']],
    weg: [['Weg is hij. Maar wij hebben de beelden!', 'He is gone. But we have the footage!'], ['Ontsnapt! Wordt vervolgd! Hoop ik!', 'He got away! To be continued! I hope!']],
    kwijt: [['Waar is hij gebleven? Net was hij er nog.', 'Where did he go? He was here a moment ago.']],
  };
  const isFree = (w) => !w.act && !w.isPlayer && !w.away && !w.isShy && !w.isCop && !w.sprite && !w.plot && w.going === 'walk' && w.wait <= 0 && !(w.lift > 0);

  // Something in his hands. It is a part of him, so it goes where he goes
  function hold(w, art, { wide, ahead, up, isBehind }) {
    const el = document.createElement('div');
    el.className = 'rit film';
    el.innerHTML = ART[art];
    if (isBehind) w.el.prepend(el);
    else w.el.append(el);
    return {
      el,
      at(more = 0, turn = 0, high = 0) {
        el.style.width = `${wide * size()}px`;
        el.style.transform = `translate(${(w.dir * (ahead + more) * size()).toFixed(1)}px, ${(-(up + high) * size()).toFixed(1)}px) translate(-50%, 50%) scaleX(${w.dir}) rotate(${turn}deg)`;
      },
      remove() { el.remove(); },
    };
  }
  const CREW = {
    camera: { gap: 175, arms: { rightArm: -104, leftArm: -96, head: 4 }, thing: { wide: 118, ahead: 40, up: 196 } },
    hengel: { gap: 330, arms: { rightArm: -128, leftArm: -112, head: -6 }, thing: { wide: 330, ahead: 182, up: 262 } },
  };

  // The cameraman and the one with the microphone. They follow the vlogger until the video is over
  function* following(one, show, what) {
    const { gap, arms, thing } = CREW[what];
    const held = hold(one, what, thing);
    let time = 0;
    let isWalking = false;
    try {
      while (!show.isOver) {
        const goal = show.w.x - show.way * gap * size();
        const far = goal - one.x;
        isWalking = Math.abs(far) > (isWalking ? 4 : 16); // not the same number, or he stops and starts at every step
        // Slower when he is close. So he goes just as fast as the vlogger, a little behind his place
        const pace = Math.min(260 * (size() / 0.75), Math.abs(far) * 3.2);
        const dt = yield;
        time += dt;
        if (isWalking) {
          one.x += Math.sign(far) * Math.min(Math.abs(far), pace * dt);
          one.step += dt * Math.max(3, pace * 0.085);
        }
        one.dir = (show.aim && Math.sign(show.aim() - one.x)) || show.way;
        one.pose = { ...Avatar.move(one.person.avatar, isWalking ? 'walk' : 'idle', isWalking ? one.step / (Math.PI * 2) : time / 2.6), ...arms, ...show.poses[what]?.(time) };
        const swing = isWalking ? Math.sin(one.step * 2) * 2 : 0;
        held.at(0, swing + (show.turns[what] || 0), swing);
        held.el.classList.toggle('is-on', show.isOn);
      }
    } finally {
      held.remove();
      one.dir = show.way;
    }
  }

  function* filming(w, kind, asked) {
    const { extras, speed, hello, bye } = KINDS[kind];
    const way = w.dir;
    const isCrew = kind === 'ploeg';
    const show = { w, way, speed, isOn: true, isOver: false, poses: {}, turns: {}, crew: {} };
    const met = new Set();
    let phone = null;
    let count = null;
    let viewers = 3;
    last = performance.now();
    live = show;
    if (isCrew) {
      for (const what of Object.keys(CREW)) {
        add({ avatar: Avatar.random(), lines: [['Sst. We draaien.', 'Shh. We are rolling.']], role: 'ploeg', isPlain: true }, w.x - way * CREW[what].gap * size()).then((one) => {
          if (show.isOver) return;
          one.dir = way;
          show.crew[what] = one;
          begin(one, following(one, show, what));
        }).catch(() => {});
      }
    } else {
      phone = hold(w, 'mobiel', { wide: 36, ahead: 62, up: 188 });
      count = document.createElement('b');
      count.className = 'film-teller';
      w.el.append(count);
    }
    const watch = (number) => { viewers = number; if (count) count.innerHTML = `<i></i> ${number}`; };
    watch(viewers);
    const arms = (time) => (isCrew ? { rightArm: -62 + Math.sin(time * 5) * 26, leftArm: 24 + Math.sin(time * 4) * 14 } : { rightArm: -104, leftArm: 14 + Math.sin(time * 3) * 10, head: -6 });
    let time = 0;
    // One frame further. to: 1 walks on, 0 stands still, -1 walks back. isBack: he looks at the camera behind him
    function step(dt, { to = 1, isBack = false, dir = isBack ? -way : way, pose = {} } = {}) {
      time += dt;
      w.dir = dir;
      w.x += way * to * speed * (size() / 0.75) * dt;
      w.step += dt * speed * 0.085 * (isBack ? -to : to);
      w.pose = { ...Avatar.move(w.person.avatar, to ? 'walk' : 'idle', to ? w.step / (Math.PI * 2) : time / 2.6), ...arms(time), ...pose };
      phone?.at(0, 0, Math.sin(time * 6) * 1.5);
      if (count) count.style.transform = `translate(${w.dir * 62 * size()}px, ${-238 * size()}px) translate(-50%, 0)`;
    }
    function* keep(seconds, how) { for (let past = 0; past < seconds;) { const dt = yield; past += dt; step(dt, how); } }
    // Says it to his viewers. The one with a crew looks at them
    function* speak(line, seconds = 2.4, how = {}) {
      say(w, line, seconds);
      yield* keep(seconds + 0.1, { isBack: isCrew, ...how });
    }
    const others = () => walkers.filter((one) => one !== w && !Object.values(show.crew).includes(one) && isFree(one));
    function waves() {
      const other = others().find((one) => !met.has(one) && Math.abs(one.x - w.x) < 150);
      if (!other) return;
      met.add(other);
      if (Math.random() < 0.5) return;
      Object.assign(other, { dir: Math.sign(w.x - other.x) || 1, wait: 2, wave: 1.6 });
      if (Math.random() < 0.7) say(other, fresh(WAVES, 'zwaai'), 2);
    }

    // The crew has something to say too. Not there yet: then nobody says it
    const crewSays = (what, line, seconds) => { if (show.crew[what]) say(show.crew[what], line, seconds); };
    const EXTRAS = {
      * interview() {
        const { left, right } = view();
        const guest = others().filter((one) => one.x > left + 60 && one.x < right - 60 && (one.x - w.x) * way > 0).sort((a, b) => Math.abs(a.x - w.x) - Math.abs(b.x - w.x))[0];
        if (!guest) return yield* EXTRAS[isCrew ? 'bonk' : 'chat']();
        met.add(guest);
        const talk = show.talk = { isOver: false, wave: false };
        begin(guest, (function* () {
          for (let at = 0; !talk.isOver && at < 25; at += yield) {
            guest.dir = Math.sign(w.x - guest.x) || -way;
            guest.pose = { ...Avatar.move(guest.person.avatar, 'idle', at / 2.6), ...(talk.wave && { rightArm: -140 + Math.sin(at * 14) * 16 }) };
          }
        })());
        for (let past = 0; (guest.x - w.x) * way > 125 * size() && past < 9;) { const dt = yield; past += dt; step(dt, { pose: {} }); }
        say(w, ['Meneer! Mevrouw! Iemand!', 'Sir! Madam! Anybody!'], 1.5);
        yield* keep(1.6, { to: 0 });
        const [question, answers] = fresh(QUESTIONS, 'vraag');
        say(w, question, 2);
        yield* keep(2.1, { to: 0, pose: { rightArm: -88 } });
        w.talk = 0;
        say(guest, fresh(answers, question[1]), 2.4);
        yield* keep(2.5, { to: 0, pose: { rightArm: -88 } });
        guest.talk = 0;
        talk.wave = true;
        yield* speak(fresh([['Wauw. Dat wordt de titel.', 'Wow. That will be the title.'], ['Jullie hoorden het hier het eerst!', 'You heard it here first!'], ['Dit knippen we eruit.', 'We will cut this out.']], 'na'), 2.1, { to: 0 });
        talk.isOver = true;
      },
      // Once more, from the beginning
      * opnieuw() {
        yield* speak(['En dan zeg ik nu iets heel leuks!', 'And now I say something very funny!'], 1.9);
        crewSays('camera', ['Stond je duim ervoor? Nee. Mijn duim.', 'Was your thumb in the way? No. My thumb.'], 2);
        yield* keep(2.1, { to: 0, isBack: true });
        yield* keep(1.5, { to: -1.3 });
        say(w, ['TAKE TWEE!', 'TAKE TWO!'], 1.2);
        yield* keep(1.3, { to: 0, isBack: true, pose: { rightArm: -150 } });
        yield* speak(['En dan zeg ik nu iets heel leuks! Weer!', 'And now I say something very funny! Again!'], 2);
        crewSays('hengel', ['De eerste was leuker.', 'The first one was funnier.'], 1.8);
        yield* keep(1.8, { isBack: true });
      },
      // That microphone is heavy
      * bonk() {
        say(w, ['Het gaat vandaag precies zoals het...', 'Today is going exactly as it...'], 1.5);
        yield* keep(1.1, { isBack: true });
        yield* during(0.3, (t) => { show.turns.hengel = 15 * t; w.pose = { ...w.pose }; });
        shake();
        w.talk = 0;
        say(w, ['*pof*', '*poof*'], 0.9);
        yield* keep(0.9, { to: 0, isBack: true, pose: { head: 26, body: 14, high: 0.93, rightArm: 20, leftArm: -20 } });
        show.turns.hengel = 0;
        crewSays('hengel', ['Sorry. Hij werd slaperig.', 'Sorry. It got sleepy.'], 1.7);
        yield* keep(1.8, { to: 0, isBack: true });
        yield* speak(['Laten zitten! Dat worden veel kijkers!', 'Leave it in! That will get many views!'], 2.1);
      },
      // The red light
      * uit() {
        yield* speak(['Dit was mijn beste filmpje ooit!', 'This was my best video ever!'], 2);
        show.isOn = false;
        crewSays('camera', ['Eh... hij stond niet aan.', 'Er... it was not on.'], 2);
        yield* keep(2.1, { to: 0, isBack: true, pose: { rightArm: -10, leftArm: 10 } });
        say(w, ['...', '...'], 1.2);
        yield* keep(1.3, { to: 0, isBack: true, pose: { rightArm: 4, leftArm: -4, head: 16 } });
        show.isOn = true;
        yield* speak(['Goed. Hallo allemaal! Voor het eerst!', 'Right. Hello everybody! For the first time!'], 2.1);
      },
      * kijkers() {
        yield* speak(['Drie kijkers! Dat zijn er drie meer dan op dinsdag!', 'Three viewers! That is three more than on Tuesday!'], 2.4);
        watch(4);
        w.jump = 0;
        yield* speak(['VIER! CHAT! WE ZIJN MET VIER!', 'FOUR! CHAT! THERE ARE FOUR OF US!'], 2, { to: 0, pose: { leftArm: 150, body: -6 } });
        yield* keep(1);
        watch(3);
        yield* speak(['O. Dat was ik zelf, op mijn computer thuis.', 'Oh. That was me, on my computer at home.'], 2.6);
      },
      * chat() {
        yield* speak(['Chat zegt: "Kijk achter je."', 'Chat says: "Look behind you."'], 2);
        yield* keep(1, { to: 0, isBack: true });
        yield* keep(0.5, { to: 0 });
        yield* speak(['Niks. Heel grappig, chat.', 'Nothing. Very funny, chat.'], 1.9);
        yield* speak(['Chat zegt: "Kijk vóór je."', 'Chat says: "Look in front of you."'], 1.9);
        yield* EXTRAS.struikel();
      },
      * struikel() {
        yield* speak(['Ik kan dit met mijn ogen di...', 'I can do this with my eyes clo...'], 1.2);
        shake();
        yield* during(0.4, (t) => { w.x += way * 1.5; w.pose = { body: 84 * t, y: -24 * t, rightArm: -150, leftArm: -110 }; phone?.at(50 * t, 80 * t, -150 * t); });
        yield* during(1, () => { w.pose = { body: 84, y: -24, rightArm: -150, leftArm: -110 }; });
        say(w, ['Niet erg! De telefoon is heel!', 'No worries! The phone is fine!'], 2);
        yield* keep(2.1, { to: 0 });
        watch(12);
        yield* speak(['Twaalf kijkers?! ...Zal ik nog eens vallen?', 'Twelve viewers?! ...Shall I fall again?'], 2.4, { to: 0 });
      },
    };

    // Close enough to see, and not seen yet
    const news = () => {
      const j = robbery();
      if (!j || (j === show.saw && !(j.cop && !show.sawCop))) return null; // the police behind him: that is news again
      const { left, right } = view();
      return [w, j.thief].every(({ x }) => x > left - 40 && x < right + 40) || Math.abs(j.thief.x - w.x) < 620 * (size() / 0.75) ? j : null;
    };
    // What he was doing, until there is a thief
    function* unless(act) {
      try {
        for (let dt = 0; !news() && !act.next(dt).done;) dt = yield;
      } finally { act.return(); }
    }
    // Everything stops: the camera turns to the thief, for as long as he is there
    function* scoop(j) {
      const { see, behind, live, crew } = SCOOP[kind];
      const { thief } = j;
      show.saw = j;
      show.sawCop = Boolean(j.cop);
      if (show.talk) show.talk.isOver = true;
      for (const one of walkers) if (one.scene === w.scene) one.talk = 0;
      Object.assign(show, { isOn: true, turns: {}, aim: () => thief.x });
      const tells = (line, seconds = 2.2) => say(w, line.map((text, i) => text.replace('{it}', text === text.toUpperCase().replace('{IT}', '{it}') ? j.loot.name[i].toUpperCase() : j.loot.name[i])), seconds);
      function* look(seconds, pose = {}) {
        for (let past = 0; past < seconds;) {
          const dt = yield;
          past += dt;
          if (j.cop) show.sawCop = true;
          // After him, with the phone in the air. Not off the screen
          const far = thief.x - w.x;
          const { left, right } = view();
          const isAfter = pose.y === 0 && isGoing() && Math.abs(far) > 260 * (size() / 0.75) && w.x + Math.sign(far) * 90 > left && w.x + Math.sign(far) * 90 < right;
          step(dt, { to: isAfter ? Math.sign(far) * way * 1.7 : 0, dir: Math.sign(far) || way, pose: { rightArm: -98 + Math.sin(past * 15) * 7, leftArm: isCrew ? 30 : 14, body: 6, ...pose, y: past < 0.3 && pose.y !== 0 ? -Math.sin((past / 0.3) * Math.PI) * 26 : 0 } });
        }
      }
      const isGoing = () => robbery() === j;
      watch(47);
      const isBehind = isCrew && show.crew.camera && (thief.x - w.x) * way < 0;
      tells(fresh(isBehind && behind ? [...see, ...behind] : see, `dief ${kind}`));
      yield* look(2.3);
      if (isGoing()) {
        watch(312);
        tells(fresh(live, `live ${kind}`), 2.4);
        yield* look(2.5, { y: 0 });
      }
      if (isGoing() && crew && show.crew.camera) {
        w.talk = 0;
        crewSays('camera', fresh(crew, 'camera'), 2.2);
        yield* look(2.3, { y: 0 });
      }
      for (let past = 0.25; isGoing() && past < 45; past += 0.25) {
        if (past % 4 === 0) tells(fresh(live, `live ${kind}`), 2.4);
        yield* look(0.25, { y: 0 });
      }
      watch(911);
      const end = j.isTripped || j.state === 'down' || j.isSolved ? 'gepakt' : j.state === 'gone' ? 'weg' : 'kwijt';
      yield* look(0.5, { y: 0, rightArm: -40 });
      show.aim = null;
      yield* speak(fresh(ENDINGS[end], `einde ${end}`), 2.6, { to: 0 });
    }

    const isOut = () => { const { left, right } = view(); const edge = isCrew ? 420 * size() : 90; return way > 0 ? w.x > right + edge : w.x < left - edge; };
    const { left, right } = view();
    const part = (much) => (way > 0 ? left + (right - left) * much : right - (right - left) * much);
    const helloAt = part(isCrew ? 0.3 : 0.16);
    const passed = (x) => (w.x - x) * way > 0;
    const eventAt = part(isCrew ? 0.42 : 0.38);
    const byeAt = part(0.76);
    let stage = 0;
    try {
      while (!isOut()) {
        const thief = news();
        if (thief) { yield* scoop(thief); stage = Math.max(stage, 2); }
        if (stage === 0 && passed(helloAt)) { stage = 1; yield* unless(speak(fresh(hello, `hoi ${kind}`), 2.5)); }
        if (stage === 1 && passed(eventAt)) { stage = 2; yield* unless(EXTRAS[asked || fresh(extras, `wat ${kind}`)]()); }
        if (stage === 2 && passed(byeAt)) { stage = 3; yield* unless(speak(fresh(bye, `doei ${kind}`), 2.4)); }
        waves();
        step(yield);
      }
    } finally {
      show.isOver = true;
      if (live === show) live = null;
      if (show.talk) show.talk.isOver = true;
      last = performance.now();
      phone?.remove();
      count?.remove();
      w.dir = way;
      w.lift = 0;
    }
  }

  let live = null; // the show that goes on now
  window.mieles.vlogger = (kind = pick(Object.keys(KINDS)), what) => {
    window.Eggs.unlock('console');
    if (!KINDS[kind] || (what && !KINDS[kind].extras.includes(what))) return Object.entries(KINDS).map(([name, { extras }]) => `${name}: ${[...new Set(extras)].join(', ')}`).join(' | ');
    if (isCalm) return '🧘';
    window.Wereld?.center();
    add({ avatar: Avatar.random(), lines: [['Niet nu, ik film.', 'Not now, I am filming.']], role: 'vlogger', isPlain: true, film: [kind, what] }, 'left').catch(() => {});
    return '🎬';
  };

  return {
    star: () => (live?.isOn && !live.isOver && !live.aim ? live.w : null), // who is in the picture now: js/opkijken.js
    // Somebody new. True: he makes a video
    meet(w) {
      if (w.person.film) w.film = w.person.film;
      else if (!isCalm && !isStage() && performance.now() - last > PAUSE && !w.person.role && !w.person.isPlain && !w.person.isAsked && !w.person.isShy && !w.person.quirk && w.going === 'walk' && Math.random() < CHANCE) {
        const { left, right } = view();
        if (w.x < left || w.x > right) w.film = [right - left > 700 && Math.random() < 0.5 ? 'ploeg' : 'mobiel'];
      }
      if (w.film) last = performance.now();
      return Boolean(w.film);
    },
    // Every frame. True: he films now
    move(w) {
      if (!w.film || w.act || w.away) return false;
      const [kind, what] = w.film;
      if (isStage()) return false; // after that
      w.film = null;
      begin(w, filming(w, kind, what));
      return true;
    },
  };
};
