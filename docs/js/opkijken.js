// Ordinary people on the street of the homepage look up from what happens around them, and use what stands there.
// js/voorbijgangers.js loads this and lends its tools. In the console: mieles.opkijken('deur-99').
//
//   SEES    something happened: Opkijken.now?.see('val', w). Who is near reacts. To add one: a line here, and see() where it happens
//   THINGS  what somebody does with a door, the car, the ship and so on, in the lands of js/wereld.js. Only by who walks past there
//   GAMES   what somebody does with player 1 (js/speler.js): jump along, duck along, or sneak up on him
//
// An act is a generator, see the top of js/sloper.js.
window.Opkijken = function ({ road, walkers, say, tell, put, size, begin, during, idle, walkTo, snap, clamp, pick, pose, isCalm, isStage, isSeen, isOrdinary, canStop, camera, add }) {
  const { both, unlock } = window.Eggs;
  const fresh = (lines, group) => lines[window.Afwisseling?.choose(lines.map((_, i) => i), { group: `opkijken ${group}`, must: true }) ?? 0];
  const isFree = (w) => !w.act && !w.away && !w.isPlayer && !w.isCop && !w.sprite && !w.isShy && !w.isSure && !w.plan && !w.plot && !w.person.isAsked && w.going === 'walk' && w.wait <= 0 && !(w.lift > 0) && isSeen(w);
  // Those who are near, the nearest one first. Friends with a name too
  const near = (x, far, most) => walkers.filter((w) => isFree(w) && Math.abs(w.x - x) < far).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x)).slice(0, most);
  const lasts = ([nl, en]) => clamp(1.2 + Math.max(nl.length, en.length) * 0.045, 1.8, 3.6);
  // Turns to it, and back again when it is over. get: where it is now
  function* looking(w, get, act) {
    const { dir } = w;
    w.dir = Math.sign(get() - w.x) || dir;
    try {
      yield* act;
    } finally {
      w.dir = dir;
      w.lift = 0;
    }
  }
  function* speak(w, line, shape) {
    say(w, line, lasts(line));
    yield* during(lasts(line) + 0.1, (t, time) => { w.pose = shape(time); });
  }
  const SHAPES = {
    schrikt: (time) => ({ rightArm: 150 + snap(time, 0.08) * 6, leftArm: -150 + snap(time, 0.08, 1) * 6, body: -7, head: -6, y: time < 0.3 ? -Math.sin((time / 0.3) * Math.PI) * 28 : 0 }),
    wijst: (time) => ({ rightArm: -96 + Math.sin(time * 15) * 7, leftArm: 12, body: 5 }),
    omhoog: (time) => ({ head: -24, body: -7, rightArm: 10, leftArm: -10, y: -Math.abs(Math.sin(time * 2)) * 2 }),
    schuilt: (time) => ({ rightArm: 168, leftArm: -168, head: 14, high: 0.9, x: snap(time, 0.07) * 2 }),
    juicht: (time) => pose('win', 'juichen', time * 1.3),
    ogen: (time) => ({ rightArm: -150, leftArm: -146, head: 18, body: 8 + Math.sin(time * 7) * 3 }),
    rekt: (time) => ({ rightArm: 170, leftArm: -170, body: Math.sin(time * 2) * 9, high: 1 + Math.min(1, time) * 0.05 }),
    staat: (time) => pose('idle', 'rustig', time / 2.6),
  };

  // ---------- something happened ----------
  // most: how many react. pause: seconds before this is new again. waits: nobody free? Then for so many seconds whoever is first. lines: [shape, Dutch, English]
  const SEES = {
    // Somebody falls off a bicycle (js/wielen.js)
    val: { far: 520, most: 2, pause: 8, cards: ['8', '9½', '3', '10', '7+', '6-'], lines: [
      ['schrikt', 'Gaat het? ...Mag ik de fiets dan?', 'Are you all right? ...Can I have the bike then?'],
      ['juicht', 'NOG EEN KEER!', 'DO IT AGAIN!'],
      ['wijst', 'De landing was slordig. De val was prachtig.', 'The landing was messy. The fall was gorgeous.'],
    ] },
    // Player 1 comes back from a fight (js/gevecht.js)
    gewonnen: { far: 700, most: 3, pause: 4, waits: 7, lines: [
      ['juicht', 'WAT EEN GEVECHT! Ik begreep er niks van!', 'WHAT A FIGHT! I did not understand any of it!'],
      ['juicht', 'Om de beurt! Zo beleefd!', 'Taking turns! So polite!'],
      ['wijst', 'Ik had popcorn moeten halen.', 'I should have got popcorn.'],
    ] },
    verloren: { far: 700, most: 2, pause: 4, waits: 7, lines: [
      ['staat', 'Ik heb niks gezien. Twee keer.', 'I saw nothing. Twice.'],
      ['ogen', 'Au. Ik voelde hem hier.', 'Ouch. I felt that over here.'],
      ['staat', 'Meedoen is belangrijker. Zeggen ze. Tegen wie verliest.', 'Taking part is what counts. They say. To whoever loses.'],
    ] },
    // Player 1 falls off the roof, or walks out of a wall (js/krijt.js)
    dakval: { far: 600, most: 2, pause: 3, waits: 5, lines: [
      ['schuilt', 'Het regent MENSEN!', 'It is raining PEOPLE!'],
      ['omhoog', 'Wat ligt er daarboven nog MEER?', 'What ELSE is up there?'],
      ['wijst', 'Er is ook een trap. O. Nee. Er is geen trap.', 'There are stairs, you know. Oh. No. There are no stairs.'],
    ] },
    muur: { far: 500, most: 2, pause: 3, waits: 5, lines: [
      ['schrikt', 'Kwam jij nou UIT DE MUUR?', 'Did you just come OUT OF THE WALL?'],
      ['staat', 'Ik ga vannacht de buren nakijken.', 'Tonight I am going to check my walls.'],
      ['wijst', 'Je hebt krijt op je. Overal.', 'You have chalk on you. Everywhere.'],
    ] },
    // The hat of somebody takes off (js/ufo.js)
    ufo: { far: 700, most: 2, pause: 20, lines: [
      ['omhoog', 'Dat is een weerballon. Met een gezicht.', 'That is a weather balloon. With a face.'],
      ['schuilt', 'Neem hem! Hij heeft meer vitamines!', 'Take that one! More vitamins!'],
      ['wijst', 'Eindelijk! Mijn lift!', 'Finally! My ride!'],
    ] },
    // The switch of the lighthouse
    'licht-uit': { far: 900, most: 2, pause: 12, lines: [
      ['schrikt', 'WIE DEED HET LICHT UIT?', 'WHO TURNED OFF THE LIGHT?'],
      ['staat', 'Vaart er iets op zee? Dan hoop ik dat het goed mikt.', 'Is anything out at sea? Then I hope it can aim.'],
      ['wijst', 'Laat die knop met rust. Boten hebben ook gevoel.', 'Leave that switch alone. Boats have feelings too.'],
    ] },
    'licht-aan': { far: 900, most: 2, pause: 12, lines: [
      ['ogen', 'MIJN OGEN!', 'MY EYES!'],
      ['juicht', 'We zijn weer vindbaar!', 'They can find us again!'],
    ] },
    // The moon grows, and somebody dances in front of it (js/luffy.js)
    maan: { far: 2000, most: 3, pause: 60, dance: true, lines: [
      ['omhoog', 'De maan komt dichterbij. Is dat normaal?', 'The moon is getting closer. Is that normal?'],
      ['omhoog', 'Hoor jij ook trommels?', 'Do you hear drums too?'],
      ['omhoog', 'Er danst iemand op de maan. Dinsdag, zeker.', 'Somebody is dancing on the moon. Must be Tuesday.'],
    ] },
    // Another part of the day (js/dagdeel.js)
    ochtend: { far: 2000, most: 2, pause: 5, lines: [['rekt', 'Goedemorgen, straat!', 'Good morning, street!'], ['rekt', 'Ik ben al wakker. Mijn benen nog niet.', 'I am awake. My legs are not.']] },
    dag: { far: 2000, most: 1, pause: 5, lines: [['ogen', 'Zo. Iemand heeft de zon harder gezet.', 'Wow. Somebody turned the sun up.']] },
    schemer: { far: 2000, most: 2, pause: 5, lines: [['omhoog', 'Kijk die lucht. Zet dat maar op een ansichtkaart.', 'Look at that sky. Put it on a postcard.'], ['omhoog', 'De lucht is oranje. Heeft iemand eraan gezeten?', 'The sky is orange. Did somebody touch it?']] },
    avond: { far: 2000, most: 1, pause: 5, lines: [['staat', 'Avond al? Ik moest nog ontbijten.', 'Evening already? I still had to have breakfast.']] },
    nacht: { far: 2000, most: 2, pause: 5, lines: [['rekt', 'Is het al zo laat? Of zo vroeg?', 'Is it that late? Or that early?'], ['staat', 'Sst. De muur slaapt.', 'Shh. The wall is asleep.']] },
    // The visitor keeps clicking the same thing
    klikken: { far: 700, most: 1, pause: 40, lines: [
      ['wijst', 'Wie dóét dat steeds?', 'Who KEEPS doing that?'],
      ['wijst', 'Hij is niet stuk. Nog niet.', 'It is not broken. Not yet.'],
      ['staat', 'Dat ben JIJ, hè? Achter dat glas.', 'That is YOU, right? Behind that glass.'],
    ] },
  };
  const said = {}; // when it was seen last
  function* reacting(w, kind, i) {
    const { lines, cards, dance } = SEES[kind];
    yield* idle(w, 0.15 + i * 0.5);
    if (cards && Math.random() < 0.6) { // the jury
      const el = put(`<b>${fresh(cards, `${kind} cijfer`)}</b>`, 'krijt-cijfer');
      try {
        yield* during(2.6, (t) => {
          const up = Math.min(1, t * 8);
          w.pose = { rightArm: 160 * up, leftArm: -160 * up };
          el.style.transform = `translate(${w.x}px, ${-w.lane - (150 + 95 * up) * size()}px) translate(-50%, 0) scale(${0.6 + 0.4 * up})`;
        });
      } finally {
        el.remove();
      }
      return;
    }
    const [shape, ...line] = fresh(lines, kind);
    yield* speak(w, line, SHAPES[shape]);
    if (dance) yield* during(4.5, (t, time) => { w.pose = pose('win', i % 2 ? 'floss' : 'juichen', time * 1.5); w.lift = Math.abs(Math.sin(time * 5.2)) * 16 * size(); });
  }
  // at: a walker, or a place on the street
  function see(kind, at, waits = SEES[kind]?.waits) {
    const one = SEES[kind];
    if (!one || isCalm || isStage() || performance.now() - (said[kind] ?? -1e9) < one.pause * 1000) return 0;
    const get = () => (typeof at === 'number' ? at : at.x);
    const all = near(get(), one.far, one.most).filter((w) => w !== at);
    if (all.length) said[kind] = performance.now();
    else if (waits > 0) setTimeout(() => see(kind, at, waits - 1), 1000);
    all.forEach((w, i) => begin(w, looking(w, get, reacting(w, kind, i))));
    return all.length;
  }

  // ---------- what stands next to the homepage ----------
  const things = Object.fromEntries([...document.querySelectorAll('.thing')].map((el) => [el.dataset.art, el])); // of the trees the last one
  const middle = (art) => { const box = things[art].getBoundingClientRect(); return (box.left + box.right) / 2 - road.getBoundingClientRect().left; };
  const answer = (art, line) => window.Wereld.words(things[art], line);
  function rattle(art, does = 'shake') {
    const el = things[art];
    el.classList.remove(`does-${does}`);
    void el.offsetWidth; // so it starts again
    el.classList.add(`does-${does}`);
  }
  const knock = (w, seconds) => during(seconds, (t, time) => { w.pose = { rightArm: -100 + Math.max(0, Math.sin(time * 18)) * 14, body: 4 }; });
  // Smaller, somewhere else, and big again: just like player 1
  function* through(w, to) {
    yield* during(0.45, (t, time) => { w.scale = Math.max(0.05, 1 - t); w.pose = { rightArm: 150, leftArm: -150, spin: time * 900 }; });
    w.x = middle(to);
    yield* during(0.45, (t, time) => { w.scale = Math.max(0.05, t); w.pose = { rightArm: 150, leftArm: -150, spin: time * -900 }; });
    w.scale = 1;
  }
  // ahead: how far in front of the middle he stops, in avatar units
  const THINGS = {
    'deur-101': { art: 'door-101', ahead: 0, * act(w) {
      yield* tell(w, ['Deur 101. Even kijken waar die heen gaat.', 'Door 101. Let me see where it goes.'], 2);
      rattle('door-101');
      yield* through(w, 'door-99');
      yield* tell(w, ['Naar deur 99. Dat had ik ook kunnen LOPEN.', 'To door 99. I could have WALKED that.'], 2.3);
      yield* tell(w, ['Nog een keer!', 'Again!'], 1);
      for (const to of ['door-101', 'door-99', 'door-101']) yield* through(w, to);
      yield* during(1.6, (t, time) => { w.pose = { body: Math.sin(time * 6) * 12 * (1 - t), head: Math.sin(time * 9) * 18 * (1 - t) }; });
      yield* tell(w, ['Draaideuren zijn dus niet ALTIJD rond.', 'So revolving doors are not ALWAYS round.'], 2.2);
    } },
    'deur-99': { art: 'door-99', ahead: 40, * act(w) {
      yield* tell(w, ['Een sleutelgat! Even gluren.', 'A keyhole! Just one peek.'], 1.7);
      const bent = (time) => ({ body: 34, head: -10, rightArm: -40, leftArm: -30, x: Math.sin(time) * 2 });
      yield* during(1.8, (t, time) => { w.pose = bent(time); });
      say(w, ['Ik zie... een oog.', 'I see... an eye.'], 1.7);
      yield* during(1.8, (t, time) => { w.pose = bent(time); });
      answer('door-99', ['Ik ook.', 'So do I.']);
      yield* during(0.9, (t, time) => { w.pose = bent(time); });
      say(w, ['AAAH!', 'AAAH!'], 1.2);
      const { dir } = w;
      yield* walkTo(w, w.x - dir * 190, 330);
      w.dir = dir;
      yield* tell(w, ['Hallo oog. Sorry oog.', 'Hello eye. Sorry eye.'], 1.8);
    } },
    'deur-100': { art: 'door-100', ahead: 55, * act(w) {
      yield* knock(w, 0.8);
      answer('door-100', ['Zevenennegentig... achtennegentig...', 'Ninety-seven... ninety-eight...']);
      yield* idle(w, 1.8);
      say(w, ['Verstoppertje?! Ik doe mee!', 'Hide and seek?! I am in!'], 1.6);
      yield* during(1.2, (t, time) => { w.pose = SHAPES.schrikt(time); });
      const hiding = (t, time) => ({ ...Avatar.move(w.person.avatar, 'crouch', t, 0), head: Math.sin(time * 5) * 6 });
      yield* during(0.4, (t, time) => { w.pose = hiding(t, time); });
      yield* during(3.4, (t, time) => { w.pose = hiding(1, time); });
      say(w, ['Goede plek, hè? Midden op straat.', 'Good spot, right? In the middle of the street.'], 2.2);
      yield* during(2.6, (t, time) => { w.pose = hiding(1, time); });
      answer('door-100', ['Ik zie je knieën.', 'I can see your knees.']);
      yield* during(1.6, (t, time) => { w.pose = hiding(1, time); });
      yield* during(0.3, (t, time) => { w.pose = hiding(1 - t, time); });
      yield* tell(w, ['Hij is goed. Hij is HEEL goed.', 'He is good. He is VERY good.'], 2);
    } },
    auto: { art: 'car', ahead: 120, * act(w) {
      yield* tell(w, ['Eén keer op de toeter. Niemand die het merkt.', 'One go on the horn. Nobody will notice.'], 2.2);
      yield* during(0.4, () => { w.pose = { body: 22, rightArm: -86 }; });
      rattle('car');
      answer('car', ['TOEEEEEET!', 'HOOOOONK!']);
      yield* during(0.7, (t, time) => { w.pose = SHAPES.schrikt(time); });
      for (const one of near(w.x, 480, 2)) {
        Object.assign(one, { jump: 0.8, wait: 1.6, dir: Math.sign(w.x - one.x) || 1 });
        say(one, fresh([['IK STA HIER AL OP DE STOEP!', 'I AM ALREADY ON THE PAVEMENT!'], ['Rustig! Het is hier dertig!', 'Easy! The limit here is thirty!']], 'toeter'), 1.9);
      }
      yield* tell(w, ['Dat was... een gans. Een grote gans.', 'That was... a goose. A big goose.'], 2.3);
    } },
    trekker: { art: 'tractor', ahead: 60, * act(w) {
      yield* idle(w, 0.4);
      rattle('tractor');
      answer('tractor', ['Prrrrrt.', 'Prrrrrt.']);
      yield* during(1.2, () => { w.pose = { head: 6, body: -4 }; });
      yield* tell(w, ['DAT WAS DE TREKKER.', 'THAT WAS THE TRACTOR.'], 1.8);
      yield* idle(w, 0.7);
      say(w, ['Niet kijken. Het was echt de trekker.', 'Do not look. It really was the tractor.'], 2);
      yield* during(2.1, (t, time) => { w.pose = { rightArm: 40 + Math.sin(time * 14) * 20, head: 10 }; });
    } },
    schuur: { art: 'barn', ahead: 30, * act(w) {
      yield* knock(w, 0.7);
      answer('barn', ['Tok?', 'Bawk?']);
      yield* idle(w, 1.4);
      yield* tell(w, ['Tok... tok tok?', 'Bawk... bawk bawk?'], 1.5);
      answer('barn', ['TOK?! TOK TOK TOK!', 'BAWK?! BAWK BAWK BAWK!']);
      rattle('barn');
      yield* during(1.5, (t, time) => { w.pose = SHAPES.schrikt(time); });
      yield* tell(w, ['Ik weet niet wat ik zei. Maar het was over haar moeder.', 'I do not know what I said. But it was about her mother.'], 2.8);
    } },
    // Off, and on again: it is as it was
    vuurtoren: { art: 'lighthouse', ahead: 30, * act(w) {
      const el = things.lighthouse;
      const isOn = el.classList.contains('is-on');
      yield* tell(w, ['Wat doet deze knop?', 'What does this switch do?'], 1.6);
      try {
        el.classList.toggle('is-on', !isOn);
        answer('lighthouse', ['Klik.', 'Click.']);
        yield* during(0.8, () => { w.pose = { rightArm: -96 }; });
        yield* tell(w, ['Niks. Ik zie niks veranderen.', 'Nothing. I see no difference.'], 2);
        answer('ship', isOn ? ['HÉ! WIJ PROBEREN HIER TE PARKEREN!', 'HEY! WE ARE TRYING TO PARK HERE!'] : ['HÉ! WIJ SLAPEN HIER!', 'HEY! WE ARE SLEEPING HERE!']);
        yield* during(1.6, (t, time) => { w.pose = SHAPES.schrikt(time); });
      } finally {
        el.classList.toggle('is-on', isOn);
      }
      answer('lighthouse', ['Klik.', 'Click.']);
      yield* tell(w, ['Ik was hier niet.', 'I was never here.'], 1.7);
    } },
    schip: { art: 'ship', ahead: 150, * act(w) {
      say(w, ['AHOOOOI!', 'AHOOOOY!'], 1.5);
      yield* during(1.6, (t, time) => { w.pose = { rightArm: 145 + Math.sin(time * 14) * 18, body: -6 }; });
      answer('ship', ['Ssst! De kapitein slaapt!', 'Shhh! The captain is asleep!']);
      yield* idle(w, 1.7);
      say(w, ['(ahooi)', '(ahoy)'], 1.3);
      yield* during(1.4, (t, time) => { w.pose = { rightArm: 20 + Math.sin(time * 14) * 8, head: 8, high: 0.96 }; });
      rattle('ship', 'rock');
      answer('ship', ['(ahooi)', '(ahoy)']);
      yield* idle(w, 1.4);
    } },
    bakker: { art: 'bakery', ahead: 60, * act(w) {
      const isShut = window.Dagdeel?.isShut('bakery');
      if (isShut) {
        yield* knock(w, 0.8);
        yield* tell(w, ['Hallo? Ik hoor kruimels. Er is iemand.', 'Hello? I can hear crumbs. Somebody is in there.'], 2.3);
        answer('bakery', ['Wij zijn... broodjes. Broodjes praten niet.', 'We are... buns. Buns do not talk.']);
        yield* idle(w, 2.3);
        yield* tell(w, ['O. Sorry, broodjes.', 'Oh. Sorry, buns.'], 1.6);
        return;
      }
      say(w, ['Ik kijk alleen even.', 'I am only looking.'], 1.7);
      yield* during(2.6, (t, time) => { w.pose = { body: 20, head: -8, rightArm: -120, leftArm: -116, x: Math.sin(time * 9) * 1.5 }; });
      answer('bakery', ['Kijken is ook proeven. Dat is dan één koekje.', 'Looking is tasting. That will be one biscuit.']);
      yield* idle(w, 2.2);
      say(w, ['Ik keek met mijn ogen DICHT.', 'I looked with my eyes SHUT.'], 1.9);
      yield* during(1.9, (t, time) => { w.pose = SHAPES.schuilt(time); });
    } },
    // The end of the world. So back he goes, really
    einde: { art: 'end', ahead: 70, * act(w) {
      yield* idle(w, 0.6);
      yield* tell(w, ['Einde van het internet?', 'End of the internet?'], 1.8);
      yield* tell(w, ['En ik had nog zó veel tabbladen open.', 'And I still had so many tabs open.'], 2.2);
      w.turnsBack = true;
    } },
  };
  let last = -Infinity; // when somebody used a thing
  function* using(w, thing) {
    const { dir } = w;
    try {
      yield* walkTo(w, middle(thing.art) - dir * thing.ahead * size());
      w.dir = dir;
      yield* thing.act(w);
    } finally {
      last = performance.now();
      Object.assign(w, { dir: w.turnsBack ? -dir : dir, scale: 1, lift: 0, turnsBack: false });
    }
  }
  function use(w) {
    if (!w.wants && (performance.now() - last < 9000 || !canStop(w))) return false;
    for (const [name, thing] of Object.entries(THINGS)) {
      if (!things[thing.art]) continue;
      const far = (middle(thing.art) - w.x) * w.dir - thing.ahead * size();
      if (far < 0 || far > 40) continue;
      w.passed ??= new Set();
      if (w.passed.has(name)) continue;
      w.passed.add(name);
      if (w.wants !== name && Math.random() > 0.5) continue;
      if (w.wants !== name && !window.Afwisseling.choose([name], { group: 'opkijken ding', minutes: 1.5 })) continue; // not the same one twice in a row
      begin(w, using(w, thing));
      return true;
    }
    return false;
  }

  // ---------- behind the camera of a vlogger ----------
  const seenBy = new WeakSet();
  function* bomb(w, star) {
    const { dir } = w;
    try {
      if (Math.random() < 0.5) {
        say(w, fresh([['HOI MAM! IK BEN OP TV!', 'HI MUM! I AM ON TV!'], ['BEN IK IN BEELD? BEN IK NU IN BEELD?', 'AM I ON? AM I ON NOW?']], 'mam'), 2.6);
        w.dir = Math.sign(star.x - w.x) || dir;
        yield* during(3, (t, time) => { w.pose = { rightArm: 150 + Math.sin(time * 16) * 22, leftArm: -150 - Math.sin(time * 16) * 22 }; w.lift = Math.abs(Math.sin(time * 7)) * 60 * size(); });
        return;
      }
      // Just walks past. And again. Every time a little different
      const walks = ['stoer', 'robot', 'ninja'];
      for (const [i, id] of walks.entries()) {
        const from = w.x;
        const side = star.x < from ? -1 : 1;
        w.dir = side;
        yield* during(1.5, (t, time) => { w.x = from + side * 230 * size() * t * 1.3; w.pose = pose('walk', id, time * 1.7); });
        if (i === 1) say(w, ['Let niet op mij. Ik loop hier toevallig.', 'Never mind me. I just happen to walk here.'], 2);
      }
    } finally {
      w.dir = dir;
      w.lift = 0;
    }
  }

  // ---------- player 1 ----------
  const spotted = { x: 0, lift: 0, dir: 1, moved: 0, hops: [], turns: [], low: 0 };
  let gameAt = -Infinity; // when somebody played with him last
  const GAMES = {
    // He hops on the spot, so that must be a game
    * springen(w, me) {
      say(w, ['O, doen we dit? Ik doe mee!', 'Oh, are we doing this? I am in!'], 1.9);
      let quiet = 0;
      for (let time = 0; time < 12 && quiet < 1.6; ) {
        const dt = yield;
        time += dt;
        quiet = me.lift > 0 ? 0 : quiet + dt;
        w.lift = Math.min(me.lift, 260 * size());
        w.pose = w.lift > 0 ? me.pose : SHAPES.staat(time);
      }
      w.lift = 0;
      yield* tell(w, fresh([['Pfff. Wat hebben we gewonnen?', 'Phew. What did we win?'], ['Zelfde tijd morgen?', 'Same time tomorrow?']], 'springen'), 2.1);
    },
    // He ducks, so there must be a reason
    * bukken(w, me) {
      const down = (t, time) => ({ ...Avatar.move(w.person.avatar, 'crouch', t, 0), head: Math.sin(time * 3) * 8 });
      yield* during(0.35, (t, time) => { w.pose = down(t, time); });
      say(w, ['(Waarom doen we dit?)', '(Why are we doing this?)'], 2.2);
      let isAsked = false;
      for (let time = 0; time < 12 && (time < 1.5 || me.low > 0.5); time += yield) {
        w.pose = down(1, time);
        if (time > 5 && !isAsked) { isAsked = true; say(w, ['(Is het al weg?)', '(Is it gone yet?)'], 2); }
      }
      yield* during(0.3, (t, time) => { w.pose = down(1 - t, time); });
      yield* tell(w, ['Ik heb ons gered. Graag gedaan.', 'I saved us. You are welcome.'], 2.1);
    },
    // Nobody presses a button
    * stil(w, me) {
      const side = me.x < w.x ? 1 : -1;
      yield* walkTo(w, me.x + side * 78 * size());
      w.dir = -side;
      const x = me.x;
      const isStill = () => Math.abs(me.x - x) < 3 && !(me.lift > 0) && !(me.low > 0.3);
      const acting = (function* () {
        yield* tell(w, ['Hallo?', 'Hello?'], 1.2);
        yield* during(1.4, (t, time) => { w.pose = { rightArm: -112 + Math.sin(time * 15) * 24, body: 6 }; });
        yield* tell(w, ['Hij is vastgelopen.', 'He has frozen.'], 1.8);
        yield* during(0.9, (t, time) => { w.pose = { rightArm: -92 + Math.max(0, Math.sin(time * 14)) * 12, body: 9 }; });
        yield* tell(w, ['Uit en weer aan? Waar zit de knop?', 'Off and on again? Where is the switch?'], 2.3);
      })();
      for (let dt = 0; isStill(); dt = yield) if (acting.next(dt).done) break;
      if (isStill()) return void (yield* tell(w, ['Ik zet hem wel in de zon. Gaat vanzelf over.', 'I will leave him in the sun. It passes.'], 2.4));
      w.dir = Math.sign(me.x - w.x) || 1;
      say(w, ['HIJ LEEFT!', 'IT IS ALIVE!'], 1.3);
      yield* during(0.7, (t, time) => { w.pose = SHAPES.schrikt(time); });
      yield* walkTo(w, w.x - w.dir * 230, 320);
    },
    // Back and forth
    * zoeken(w) {
      yield* tell(w, ['Ben je iets kwijt?', 'Did you lose something?'], 1.8);
      yield* during(1.8, (t, time) => { w.pose = { body: 34, head: 10 + Math.sin(time * 5) * 14, rightArm: -40, leftArm: -30 }; });
      yield* tell(w, fresh([['Ik zie het niet. Wat is het?', 'I do not see it. What is it?'], ['Gevonden! O. Dat is de stoep.', 'Found it! Oh. That is the pavement.']], 'zoeken'), 2.2);
    },
    // He jumps right over somebody
    * overheen(w) {
      yield* during(0.7, (t, time) => { w.pose = SHAPES.schuilt(time); });
      yield* speak(w, fresh([['Was dat een vogel?', 'Was that a bird?'], ['Ik zag een SCHOENZOOL. Van dichtbij.', 'I saw a SHOE. From up close.'], ['Er is ook een zebrapad!', 'There is such a thing as a crossing!']], 'overheen'), SHAPES.omhoog);
    },
    // Sneaks after him, and is a statue as soon as he looks
    * sluipen(w, me) {
      let seen = 0;
      let isCaught = false;
      let step = 0;
      for (let time = 0; time < 28; ) {
        const dt = yield;
        time += dt;
        if (me.deep > 0.1 || !me.isPlayer) return;
        const to = Math.sign(me.x - w.x) || 1;
        const far = Math.abs(me.x - w.x);
        const isLooking = me.dir === -to;
        if (isLooking) {
          if (!isCaught) {
            isCaught = true;
            seen += 1;
            if (seen === 1) say(w, ['...', '...'], 1);
            if (seen === 2) say(w, ['Ik ben een struik.', 'I am a bush.'], 1.6);
            if (seen === 3) say(w, ['Ik stond hier al. Als kind al.', 'I was always here. Ever since I was a child.'], 2.2);
            if (seen === 4) break;
          }
          w.pose = { rightArm: -120, leftArm: 60, rightLeg: -30, leftLeg: 12, body: 6 }; // in the middle of a step
          continue;
        }
        isCaught = false;
        w.dir = to;
        if (far > 105) {
          step += dt;
          w.x += to * Math.min(190, 60 + far * 0.5) * dt;
          w.pose = { ...pose('walk', 'zombie', step * 1.5), body: 14, rightArm: -100, leftArm: -84 };
        } else w.pose = { body: 14, rightArm: -100 + Math.sin(time * 6) * 8, leftArm: -84, head: 6 };
      }
      if (seen >= 4) unlock('standbeeld');
      yield* tell(w, seen >= 4 ? ['Oké, jij wint. Goede ogen.', 'Okay, you win. Good eyes.'] : ['Hij heeft NIKS gemerkt.', 'He did not notice a THING.'], 2.2);
    },
  };
  const isPlayable = (me) => !(me.deep > 0.05) && !isStage() && !window.Vecht?.isOn;
  function play(kind, me, far = 380) {
    const [w] = near(me.x, far, 3).filter((one) => !(Math.abs(one.x - me.x) < 20 && kind !== 'overheen'));
    if (!w) return false;
    gameAt = performance.now();
    begin(w, looking(w, () => me.x, GAMES[kind](w, me)));
    return true;
  }
  // Every frame, for player 1
  function watch(me) {
    const now = performance.now();
    const s = spotted;
    if (!isPlayable(me)) return void Object.assign(s, { moved: now, hops: [], turns: [], low: 0 });
    if (me.x !== s.x || me.lift > 0 || me.low > 0.3) s.moved = now;
    if (me.lift > 0 && !(s.lift > 0)) s.hops.push({ at: now, x: me.x });
    if (me.dir !== s.dir) s.turns.push({ at: now, x: me.x });
    s.low = me.low > 0.5 && me.x === s.x ? s.low || now : 0;
    s.hops = s.hops.filter(({ at, x }) => now - at < 5000 && Math.abs(x - me.x) < 60);
    s.turns = s.turns.filter(({ at }) => now - at < 5000);
    Object.assign(s, { x: me.x, lift: me.lift, dir: me.dir });
    if (me.lift > 175 * size()) { // over somebody
      const under = walkers.find((w) => w !== me && isFree(w) && isOrdinary(w) && Math.abs(w.x - me.x) < 26 && !w.isJumped);
      if (under) {
        under.isJumped = true;
        begin(under, looking(under, () => me.x, GAMES.overheen(under)));
      }
    }
    if (now - gameAt < 9000) return;
    if (s.hops.length >= 4) { if (play('springen', me)) s.hops = []; } else if (s.low && now - s.low > 1600) play('bukken', me, 300);
    else if (s.turns.length >= 7) { if (play('zoeken', me, 300)) s.turns = []; } else if (now - s.moved > 11000) { if (play('stil', me, 500)) s.moved = now + 25000; } else if (now - gameAt > 60000 && now - s.moved < 300 && Math.random() < 0.0006) play('sluipen', me, 420);
  }

  // ---------- what the rest of the site tells ----------
  addEventListener('vuurtoren', ({ detail }) => { if (things.lighthouse) see(detail ? 'licht-aan' : 'licht-uit', middle('lighthouse')); });
  const part = () => window.Dagdeel?.part();
  let day = part();
  addEventListener('dagdeel', () => {
    if (part() === day) return;
    day = part();
    const { left, right } = window.Wereld?.view() || { left: 0, right: innerWidth };
    const tower = ['schemer', 'ochtend'].includes(day) && walkers.find((w) => w.person.avatar.hat === 'vuurtoren' && isFree(w)); // his hat goes on or off
    if (tower) say(tower, day === 'schemer' ? fresh([['Klik. Ik ben open.', 'Click. I am open.'], ['O! Ik ga aan!', 'Oh! I am on!']], 'toren') : ['Klik. Mijn dienst zit erop.', 'Click. My shift is over.'], 2.4);
    setTimeout(() => see(day, (left + right) / 2), 700);
  });
  let clicks = [];
  addEventListener('ding', ({ detail: el }) => {
    if (walkers.some((w) => w.isPlayer)) return;
    const now = performance.now();
    clicks = [...clicks.filter((one) => now - one.at < 7000 && one.el === el), { at: now, el }];
    if (clicks.length < 4) return;
    const box = el.getBoundingClientRect();
    if (see('klikken', (box.left + box.right) / 2 - road.getBoundingClientRect().left)) clicks = [];
  });

  window.mieles.opkijken = (kind) => {
    unlock('console');
    const all = [...Object.keys(SEES), ...Object.keys(THINGS), ...Object.keys(GAMES)];
    if (!all.includes(kind)) return all.join(', ');
    if (isCalm) return '🧘';
    const me = walkers.find((w) => w.isPlayer);
    if (GAMES[kind]) return me ? (play(kind, me, 1500) ? '👋' : '⏳') : '🎮';
    const { left, right } = window.Wereld.view();
    if (SEES[kind]) {
      delete said[kind];
      return see(kind, (left + right) / 2) ? '👀' : '⏳';
    }
    const thing = THINGS[kind];
    const x = middle(thing.art);
    if (!me) window.Wereld.look(x, true);
    last = -Infinity;
    setTimeout(() => add({ avatar: Avatar.random(), lines: [['Hoi.', 'Hi.']], isPlain: true }, x - (thing.ahead * size() + 190)).then((w) => {
      Object.assign(w, { dir: 1, visits: false, isSure: true, wants: kind });
    }).catch(() => {}), 900);
    return '👀';
  };

  return window.Opkijken.now = {
    see,
    // Every frame, for everybody. True: he does something now
    move(w) {
      if (isCalm) return false;
      if (w.isPlayer) return void watch(w);
      if (w.act || !(isFree(w) || w.wants) || !isOrdinary(w) || isStage()) return false;
      const star = camera?.();
      if (star && star !== w && !seenBy.has(w) && Math.abs(star.x - w.x) < 330 * size()) {
        seenBy.add(w);
        if (Math.random() < 0.4) {
          begin(w, bomb(w, star));
          return true;
        }
      }
      return use(w);
    },
  };
};
