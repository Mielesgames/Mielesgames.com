// What ordinary people on the street of the homepage do, those without the name of a friend. So there is something to see
// too when you did not make an avatar yet. js/vrienden.js loads this and lends its tools.
//
// ALONE: one person does something. TOGETHER: two of them who meet. An act is a generator, see the top of js/sloper.js. The
// other one in TOGETHER is a puppet: goal is a place to walk to, order is a pose (a function of the time).
// In the console: mieles.voorbij('rij').
window.Voorbijgangers = function ({ building, road, walkers, say, size, begin, during, idle, walkTo, snap, shake, isInside, isSeen, isCalm, clamp, mix, pick, width, put, pose, puppet, tell, idOf, add, speler, summon, hasRoom, isStage }) {
  const { unlock, both } = window.Eggs;
  const ALONE_CHANCE = 0.4;
  const TOGETHER_CHANCE = 0.6;
  const SET_CHANCE = 0.75; // somebody with a special head does something special
  const headOf = (w) => w.person.avatar.parts.head.item;
  const isOrdinary = (w) => !idOf(w.person) && !w.isPlayer && !w.isCop && !w.sprite;
  const isReady = (w) => !w.act && !w.away && w.going === 'walk' && w.wait <= 0 && !(w.lift > 0) && isInside(w) && isSeen(w);
  const still = (w, time) => Avatar.move(w.person.avatar, 'idle', time / 2.6);

  // What only the chicken, the meatball and the others do
  const { ALONE: SOLO = {}, PAIRS = {}, MIXED = {}, mixed } = window.Setjes?.({ road, say, size, during, idle, walkTo, snap, shake, clamp, mix, pick, width, pose, tell }) || {};

  // Somebody who would rather not
  const shy = window.Introvert?.({ building, road, walkers, say, size, begin, during, idle, walkTo, snap, isCalm, clamp, mix, pick, width, pose, tell, add });

  // Somebody who thinks he is a bird
  const quirks = window.Trekjes?.({ road, walkers, say, size, begin, during, idle, walkTo, snap, shake, isCalm, clamp, mix, pick, width, pose, tell, add });

  // What people do with Sans on his bench
  const bench = window.Sans?.({ building, road, say, put, size, during, idle, walkTo, snap, shake, clamp, mix, pick, width, pose, tell, add });

  // Somebody who takes what is not his, and the police
  const crime = window.Boef?.({ building, road, walkers, say, size, begin, during, idle, snap, shake, isSeen, isCalm, clamp, mix, pick, width, put, pose, add, hasRoom, isStage, isOrdinary });

  // Some arms have the hand in the pocket, and it does not come out: pockets in js/avatar.js
  const handsOf = (w) => ['rightArm', 'leftArm'].filter((part) => !Avatar.find(part, w.person.avatar.parts[part].item)?.pockets).length;
  // A shoelace. kind: los (loose), knoop (both shoes tied together) or strik (a bow)
  const LACES = {
    los: '<path d="M20 20C10 8 4 22 2 14M20 20C30 6 34 24 39 15"/>',
    knoop: '<path d="M0 21C8 12 12 24 20 17M40 21C32 12 28 24 20 17M20 17C12 4 8 14 20 17C32 4 34 14 20 17"/>',
    strik: '<path d="M20 17C8 2 2 18 20 17C38 2 38 18 20 17M20 17L13 24M20 17L27 24"/>',
  };
  function lace(w) {
    const el = put('', 'friend-lace');
    return {
      tie(kind) { el.innerHTML = `<svg viewBox="0 0 40 26" aria-hidden="true">${LACES[kind]}</svg>`; },
      at(ahead = 24, high = 0) { el.style.transform = `translate(${w.x + w.dir * ahead * size()}px, ${-w.lane - w.lift - high}px) scale(${size()})`; },
      remove() { el.remove(); },
    };
  }

  const ALONE = {
    // Laces are difficult when your hands are in your pockets
    * 'veter-zakken'(w) {
      const { dir } = w;
      const string = lace(w);
      try {
        string.tie('los');
        string.at();
        yield* tell(w, ['Wacht, mijn veter.', 'Wait, my shoelace.'], 1.6);
        yield* during(1.1, (t) => { w.pose = { body: 32 * Math.sin((t * Math.PI) / 2), head: 14 }; });
        say(w, ['Handen? Komen jullie?', 'Hands? Are you coming?'], 1.7);
        yield* during(1.8, () => { w.pose = { body: 32, head: 14 }; });
        w.talk = 0;
        say(w, pick([['Hnnnng!', 'Hnnnng!'], ['Kom. Er. UIT!', 'Come. OUT. Now!']]), 1.8);
        yield* during(1.9, (t, time) => { w.pose = { body: -10 + snap(time, 0.07) * 5, head: -12, high: 1 + Math.abs(Math.sin(time * 9)) * 0.08, x: snap(time, 0.05, 1) * 3 }; });
        w.talk = 0;
        yield* tell(w, pick([['Ze wonen daar nu.', 'They live in there now.'], ['Ze zitten vast. Zo ben ik getekend.', 'They are stuck. I was drawn this way.']]), 2);
        say(w, ['Dan met mijn voeten.', 'With my feet, then.'], 1.8);
        yield* during(2.8, (t, time) => {
          w.pose = { rightLeg: Math.sin(time * 19) * 34, leftLeg: Math.cos(time * 16) * 30, body: Math.sin(time * 8) * 6, head: 12 };
          w.lift = Math.abs(Math.sin(time * 9)) * 9 * size();
          string.at(Math.sin(time * 13) * 22, Math.abs(Math.cos(time * 11)) * 8);
        });
        w.lift = 0;
        string.tie('knoop');
        string.at(0);
        yield* tell(w, ['Gestrikt! Zonder handen!', 'Tied! No hands!'], 1.8);
        yield* during(0.8, (t) => {
          w.pose = pose('death', 'omvallen', t);
          string.at(0);
        });
        shake();
        yield* during(1, () => {});
        yield* tell(w, ['Aan elkaar. Maar wel gestrikt.', 'To each other. But they are tied.'], 2.2);
        // The rest of the way like a rabbit, until it breaks
        const way = w.x + dir * 150 > width() - 60 || w.x + dir * 150 < 60 ? -dir : dir;
        w.dir = way;
        for (let hop = 0; hop < 4; hop++) {
          const from = w.x;
          yield* during(0.42, (t) => {
            w.x = from + way * 36 * t;
            w.lift = 34 * size() * 4 * t * (1 - t);
            w.pose = { high: 1 + Math.sin(t * Math.PI) * 0.06, head: -4 };
            string.at(0);
          });
          w.lift = 0;
          yield* during(0.12, () => { w.pose = { high: 0.92 }; });
        }
        string.remove();
        yield* tell(w, ['Knap. Nu is hij weer los.', 'Snap. Now it is loose again.'], 2.2);
      } finally {
        w.lift = 0;
        string.remove();
      }
    },

    // Or when you do not have any
    * veter(w) {
      if (handsOf(w) === 1) {
        const string = lace(w);
        try {
          string.tie('los');
          string.at();
          yield* tell(w, ['Wacht, mijn veter.', 'Wait, my shoelace.'], 1.6);
          say(w, ['Eén hand zit vast in mijn zak.', 'One hand is stuck in my pocket.'], 2.2);
          yield* during(2.4, (t, time) => {
            w.pose = { body: 34, head: 14, rightArm: -58 + snap(time, 0.12) * 14, leftArm: -50 + snap(time, 0.12, 1) * 14, rightLeg: -34, leftLeg: -20 };
            string.at(24 + snap(time, 0.12) * 4, 3 + snap(time, 0.12, 1) * 3);
          });
          w.talk = 0;
          yield* tell(w, pick([['Een halve strik. Dat is een lus.', 'Half a bow. That is a loop.'], ['Weet jij iemand met een hand over?', 'Do you know anybody with a spare hand?']]), 2.6);
        } finally {
          string.remove();
        }
        return;
      }
      yield* tell(w, ['Wacht, mijn veter.', 'Wait, my shoelace.'], 1.6);
      yield* during(2.4, (t, time) => { w.pose = { body: 34, head: 14, rightArm: -58 + snap(time, 0.12) * 10, leftArm: -50 + snap(time, 0.12, 1) * 10, rightLeg: -34, leftLeg: -20 }; });
      yield* tell(w, pick([['Ik heb geen veters.', 'I have no shoelaces.'], ['Ik heb niet eens schoenen. Getekend, zijn ze.', 'These are not even shoes. They are drawn on.']]), 2.4);
    },

    * bellen(w) {
      const call = pick([
        [['Hallo? Ja. Nee. Ja.', 'Hello? Yes. No. Yes.'], ['Ik sta op een homepage.', 'I am on a homepage.'], ['Nee, HOMEPAGE. Niet camping.', 'No, a HOMEPAGE. Not a campsite.']],
        [['Met mij. Ben jij dat?', 'It is me. Is that you?'], ['O. Ik heb mezelf gebeld.', 'Oh. I called myself.'], ['Ik was in gesprek.', 'I was busy.']],
        [['Ja, ik ben er bijna.', 'Yes, I am almost there.'], ['Ik zie de deur al.', 'I can see the door already.'], ['Ik loop er wel gewoon voorbij.', 'I will just walk past it, though.']],
      ]);
      for (const line of call) {
        say(w, line, 2.3);
        yield* during(2.4, (t, time) => { w.pose = { ...pose('idle', 'telefoon', time / 2.6), rightArm: -150, head: 6 + Math.sin(time * 3) * 4 }; });
      }
    },

    // Somebody has glued it to the street
    * muntje(w) {
      const coin = put('<img src="/assets/Home/coin.png" alt="" width="24" height="24">', 'friend-coin');
      const x = clamp(w.x + w.dir * 130, 60, width() - 60);
      coin.style.transform = `translate(${x}px, ${-w.lane + 4}px)`;
      yield* walkTo(w, x - w.dir * 34);
      yield* tell(w, ['Een muntje!', 'A coin!'], 1.4);
      yield* during(2.4, (t, time) => { w.pose = { body: 38 - Math.abs(Math.sin(time * 7)) * 14, rightArm: -52, leftArm: -46, rightLeg: -24, leftLeg: 12, x: snap(time, 0.07) * 2 }; });
      yield* tell(w, ['Vastgelijmd. Wie doet dat?', 'Glued down. Who does that?'], 2);
      yield* during(0.9, (t, time) => { w.pose = { body: 40, rightArm: -52, leftArm: -46, x: snap(time, 0.04) * 4 }; });
      // It lets go, and so does he
      yield* during(0.8, (t) => {
        w.pose = pose('death', 'omvallen', t);
        coin.style.transform = `translate(${mix(x, x - w.dir * 260, t)}px, ${-w.lane - 700 * t}px)`;
      });
      shake();
      coin.remove();
      yield* idle(w, 0.6);
      yield* tell(w, ['Hebbes. Waar is hij?', 'Got it. Where is it?'], 2.2);
    },

    * dansje(w) {
      yield* tell(w, ['Niemand kijkt.', 'Nobody is looking.'], 1.5);
      yield* during(3, (t, time) => { w.pose = pose('win', 'floss', time * 1.6); });
      yield* during(0.7, () => { w.pose = { head: -4, rightArm: 20, leftArm: -20 }; });
      yield* tell(w, ['Jij keek.', 'You were looking.'], 2);
    },

    // Trips over something that does not belong on a homepage
    * knop(w) {
      const { dir } = w;
      yield* walkTo(w, clamp(w.x + dir * 40, 70, width() - 70));
      speler?.drop(w.x + dir * 70, 60);
      yield* during(1.1, (t) => { w.pose = pose('death', 'omvallen', t); w.x = clamp(w.x + dir * 0.6, 50, width() - 50); });
      shake();
      yield* idle(w, 0.4);
      yield* tell(w, ['Wie laat hier een knop liggen?', 'Who leaves a button lying around here?'], 2.4);
      yield* tell(w, ['Niet indrukken. Of wel. Ik ben je moeder niet.', 'Do not press it. Or do. I am not your mother.'], 2.6);
    },
  };

  const TOGETHER = {
    // Both step aside, to the same side
    * opzij(a, b, side) {
      for (const line of [['Pardon.', 'Excuse me.'], ['O, sorry.', 'Oh, sorry.'], ['Nee, na jou.', 'No, after you.']]) {
        const one = line[0] === 'O, sorry.' ? b : a;
        (one === a ? b : a).talk = 0;
        say(one, line, 1.3);
        yield* during(1.4, (t, time) => {
          const step = Math.sin(t * Math.PI * 2) * 26;
          a.pose = { x: step * side, body: step * 0.3, rightArm: -20, leftArm: 20 };
          b.order = () => ({ x: step * side, body: -step * 0.3, rightArm: -20, leftArm: 20 });
          void time;
        });
      }
      b.order = null;
      a.talk = 0;
      say(b, ['Zo komen we er nooit.', 'We will never get there like this.'], 1.8);
      yield* idle(a, 1.9);
      // Over him, then
      const from = a.x;
      const to = clamp(b.x - side * 95, 45, width() - 45);
      a.dir = Math.sign(to - from) || 1;
      b.order = () => ({ high: 0.62, head: 16, rightArm: 40, leftArm: -40 });
      yield* during(0.95, (t) => {
        a.x = mix(from, to, t);
        a.lift = 215 * size() * 4 * t * (1 - t);
        a.pose = Avatar.move(a.person.avatar, 'jump', t);
      });
      a.lift = 0;
      shake();
      b.order = null;
      yield* tell(a, ['Opgelost.', 'Solved.'], 1.6);
    },

    * groet(a, b) {
      a.pose = still(a, 0);
      const wave = (time) => ({ rightArm: 145 + Math.sin(time * 14) * 16 });
      say(a, ['HOI!', 'HI!'], 1.6);
      yield* during(1.7, (t, time) => { a.pose = wave(time); });
      a.talk = 0;
      say(b, ['Ken ik jou?', 'Do I know you?'], 1.9);
      yield* idle(a, 2);
      yield* tell(a, ['Nee. Ik zwaaide naar iemand achter je.', 'No. I was waving at somebody behind you.'], 2.4);
      a.talk = 0;
      b.dir *= -1;
      yield* idle(a, 1);
      say(b, ['Daar staat niemand.', 'There is nobody there.'], 2);
      yield* idle(a, 2.1);
      b.dir *= -1;
      yield* tell(a, ['Dan zwaait hij straks wel terug.', 'Then he will wave back later.'], 2.4);
    },

    // Nobody knows what for
    * rij(a, b, side) {
      b.dir = side * -1; // with his back to a
      yield* tell(a, ['Is dit de rij?', 'Is this the queue?'], 1.9);
      say(b, ['Ja. Achteraan sluiten.', 'Yes. Join the end.'], 2);
      yield* idle(a, 2.1);
      yield* during(2, (t, time) => { a.pose = pose('idle', 'ongeduldig', time / 1.6); });
      yield* tell(a, ['Waar is de rij voor?', 'What is the queue for?'], 2);
      b.dir = side;
      say(b, ['Geen idee. Jij kwam achter mij staan.', 'No idea. You came and stood behind me.'], 2.4);
      yield* idle(a, 2.5);
      yield* tell(a, ['Dan ben ik de tweede. Mooi.', 'Then I am second. Nice.'], 2.2);
    },

    // Rock, paper, scissors, and it is always rock. Why depends on their hands
    * steen(a, b) {
      yield* tell(a, ['Steen, papier, schaar?', 'Rock, paper, scissors?'], 1.7);
      for (const line of [['Eén, twee, drie!', 'One, two, three!'], ['Nog een keer!', 'Again!']]) {
        say(a, line, 1.4);
        yield* during(1.5, (t, time) => {
          const arm = -70 + Math.abs(Math.sin(time * 6.3)) * 40;
          a.pose = { rightArm: arm };
          b.order = () => ({ rightArm: arm });
        });
        a.talk = 0;
        say(b, ['Steen. Jij ook.', 'Rock. You too.'], 1.5);
        yield* idle(a, 1.6);
      }
      b.order = null;
      const [mine, many] = [a, b].map((w) => Avatar.fingersOf(w.person.avatar, 'rightArm'));
      yield* tell(a, mine === 0 && many === 0 ? ['Wij kunnen alleen steen, hè?', 'We can only do rock, right?']
        : mine === 0 ? ['Ik heb geen vingers. Wat is jouw smoes?', 'I have no fingers. What is your excuse?']
          : ['Jij doet altijd steen.', 'You always do rock.'], 2);
      say(b, many === 0 ? ['Ik heb geen vingers.', 'I have no fingers.']
        : many === 1 ? ['Ik heb één vinger. Dat wordt een halve schaar.', 'I have one finger. That makes half a pair of scissors.']
          : many ? [`Ik heb ${many} vingers en nul ideeën.`, `I have ${many} fingers and zero ideas.`]
            : ['Steen is een levensstijl.', 'Rock is a lifestyle.'], 2.4);
      yield* idle(a, 2.5);
    },

    * duel(a, b) {
      yield* tell(a, ['Kun jij dit ook?', 'Can you do this too?'], 1.4);
      yield* during(2.2, (t, time) => { a.pose = pose('win', 'floss', time * 1.6); });
      say(b, ['Makkelijk.', 'Easy.'], 1.6);
      b.order = (time) => pose('win', 'radslag', time * 0.9);
      yield* idle(a, 2.2);
      a.talk = 0;
      say(a, ['Oké. Samen dan.', 'Fine. Together then.'], 1.8);
      b.order = (time) => pose('win', 'dab', time * 0.9);
      yield* during(3, (t, time) => { a.pose = pose('win', 'dab', time * 0.9); });
      b.order = null;
    },
  };

  // And the ones of js/ontmoetingen.js
  const more = window.Ontmoetingen?.({ road, say, put, size, during, idle, walkTo, snap, shake, clamp, mix, pick, width, pose, tell });
  Object.assign(ALONE, more?.ALONE);
  Object.assign(TOGETHER, more?.TOGETHER);

  // What is drawn in chalk is sometimes real: scenes for the theatre
  if (window.Krijt) window.KrijtEcht?.({ building, road, walkers, say, tell, put, size, during, idle, walkTo, snap, shake, clamp, mix, pick, width, pose });

  // And the scripts of js/toneel-*.js
  const stage = window.Toneel?.({ walkers, walkTo, pick, say, put, size, during, shake, clamp, mix, width, pose });
  Object.assign(ALONE, stage?.ALONE);
  Object.assign(TOGETHER, stage?.TOGETHER);
  Object.assign(SOLO, stage?.SOLO);
  Object.assign(PAIRS, stage?.PAIRS);
  Object.assign(ALONE, window.Graffiti?.({ building, road, walkers, say, size, begin, during, walkTo, snap, clamp, mix, pick, width, put, tell }));
  // Somebody with hands helps somebody without
  PAIRS['veter-hulp'] = [{ hands: 0 }, { hands: 2 }, function* (a, b) {
    const string = lace(a);
    try {
      string.tie('los');
      string.at();
      yield* tell(a, ['Mijn veter is los. En mijn handen zitten vast.', 'My shoelace is loose. And my hands are stuck.'], 2.6);
      a.talk = 0;
      say(b, ['Zal ik even?', 'Shall I?'], 1.4);
      yield* idle(a, 1.5);
      b.order = (time) => ({ body: 36, head: 12, rightArm: -58 + snap(time, 0.12) * 12, leftArm: -50 + snap(time, 0.12, 1) * 12, rightLeg: -34, leftLeg: -20 });
      yield* idle(a, 2.2);
      b.order = null;
      string.tie('strik');
      say(b, ['Dubbele knoop. Die blijft zitten.', 'Double knot. That will hold.'], 2);
      yield* idle(a, 2.1);
      b.order = () => ({ rightArm: -125 });
      say(b, ['High five!', 'High five!'], 1.3);
      yield* idle(a, 1.5);
      say(a, ['Eh. High foot?', 'Er. High foot?'], 1.6);
      b.order = () => ({ rightArm: -75, body: 6 });
      yield* during(1.5, (t) => {
        const up = Math.sin(t * Math.PI);
        a.pose = { rightLeg: -80 * up, body: -14 * up };
        string.at(24 + 34 * up, 62 * up * size());
      });
      string.at();
      b.order = null;
      yield* tell(a, ['Bedankt! Ik geef je een hand zodra ik er een heb.', 'Thanks! I will shake your hand as soon as I have one.'], 2.8);
    } finally {
      string.remove();
    }
  }];
  // Something on the wall is only new once for everybody who passes it, so that does not wait for a quiet moment. As long as
  // nobody is doing something right there, and the street is not full of scenes
  const canStop = (w) => {
    const others = walkers.filter((one) => one.act && !one.isPlayer);
    return !isStage() && new Set(others.map((one) => one.scene)).size < (width() > 1100 ? 3 : 2) && others.every((one) => Math.abs(one.x - w.x) > 200);
  };
  // Something that falls out of a pocket. And who is on the roof
  const lost = window.Toneel && window.Verloren?.({ building, road, walkers, add, say, size, begin, during, idle, walkTo, snap, put, clamp, mix, pick, width, isCalm, isStage, isOrdinary, canStop });
  if (lost) ALONE.verliezen = (w) => lost.lose(w);
  const roof = window.Dak?.({ building, road, walkers, add, say, size, begin, during, idle, walkTo, snap, shake, put, clamp, mix, pick, width, isCalm, isStage, speler, isFree: (w) => isReady(w) && isOrdinary(w) && !w.isShy && !w.isSure && !w.plot && !w.person.isAsked });
  const hay = window.Hooikoorts?.({ road, walkers, add, say, size, begin, during, idle, walkTo, snap, shake, put, clamp, mix, pick, width, pose, tell, isCalm, isStage });
  const trees = window.Bomen?.guests({ road, walkers, add, begin, during, idle, walkTo, put, size, width, tell, pose, isCalm, isStage, canStop });
  // Somebody who does not walk
  const wheels = window.Wielen?.({ walkers, add, say, begin, during, tell, pick, size, shake, snap, isCalm, isStage });
  // Somebody who makes a video
  const film = window.Vlogger?.({ robbery: () => crime?.robbery() || window.Vingers?.news?.(), walkers, add, say, begin, during, put, pick, size, shake, isCalm, isStage });
  // Somebody runs through a puddle
  window.Uitglijden?.({ walkers, add, say, put, size, begin, during, idle, shake, clamp, slipThief: (w) => crime?.slip(w), isCalm, isStage });
  // Who looks up from something, and who uses what stands next to the homepage
  const street = window.Opkijken?.({ road, walkers, add, say, tell, put, size, begin, during, idle, walkTo, snap, clamp, pick, pose, isCalm, isStage, isSeen, isOrdinary, canStop, camera: () => film?.star() });
  // Somebody with a UFO on his head
  const ufo = window.Ufo?.({ walkers, add, say, tell, put, size, begin, during, shake, clamp, mix, pick, isReady, isOrdinary, isCalm, isStage, canStop, hasRoom });
  // What somebody has on his head: more acts
  const hats = window.Hoedjes?.({ walkers, say, put, size, begin, during, idle, walkTo, snap, shake, clamp, mix, pick, width, pose, tell, isCalm, CLOUD: more?.CLOUD || '' });
  const WEARS = hats?.ALONE || {};
  for (const [kind, [, act]] of Object.entries(WEARS)) ALONE[kind] = act;
  Object.assign(PAIRS, hats?.PAIRS);
  // Somebody who is tired
  const sleep = window.Slaap?.({ walkers, add, say, begin, during, idle, tell, put, pick, size, clamp, width, isCalm, isStage, canStop });
  // Somebody who has to go
  const toilet = window.Hokje?.({ walkers, road, add, say, begin, during, idle, walkTo, put, pick, size, clamp, mix, pose, dressed: (head) => dressed(head), isCalm, isStage });
  // Somebody ate beans
  const wind = window.Scheet?.({ building, road, walkers, add, say, begin, during, idle, tell, put, pick, size, shake, clamp, width, isCalm, canStop, isFree: (w) => !w.act && !w.away && !w.isPlayer && !w.isShy && !w.sprite && w.going === 'walk' && !(w.lift > 0) });
  const isNow = (kind) => !stage || stage.isNow(kind); // some are only for the night, or for your tenth visit

  // Farmer Harm has lost a chicken. There it is
  function* chase(a, b) {
    yield* tell(a, ['DAAR ben je!', 'THERE you are!'], 1.6);
    say(b, ['Tok.', 'Bawk.'], 1.2);
    yield* idle(a, 1.2);
    say(a, ['Hier blijven! Je moet nog een ei leggen!', 'Come back! You still have to lay an egg!'], 3);
    const run = a.x < b.x ? 1 : -1;
    const goals = run > 0 ? [width() - 60, 60] : [60, width() - 60];
    for (const goal of goals) {
      b.goal = goal;
      yield* walkTo(a, goal - Math.sign(goal - a.x) * 110, 165);
    }
    yield* tell(a, ['Pfff. Hou dat ei maar.', 'Phew. Keep the egg then.'], 2.2);
    say(b, ['TOK.', 'BAWK.'], 1.6);
    yield* idle(a, 1.7);
  }

  function* alone(w, kind) {
    const { dir } = w;
    yield* bench?.has(kind) ? bench.act(w, kind) : (ALONE[kind] || SOLO[kind][1])(w);
    w.dir = dir;
    w.lift = 0;
  }
  function* together(a, b, kind) {
    const { dir } = a;
    const side = a.x < b.x ? -1 : 1;
    yield* during(0.1, () => {}); // the other one is ready then
    b.goal = clamp(b.x, 150, width() - 150);
    yield* walkTo(a, b.goal + side * 95);
    for (let time = 0; b.goal !== null && time < 5; time += yield) a.pose = still(a, time);
    a.dir = -side;
    b.dir = side;
    if (MIXED[kind]) yield* mixed(a, b, side, kind);
    else yield* (kind === 'kip' ? chase : PAIRS[kind]?.[2] || TOGETHER[kind])(a, b, side);
    b.isDone = true;
    a.dir = dir;
  }

  let wanted = null; // asked for in the console
  // Somebody with this head: the whole set when there is one
  const dressed = (head) => {
    const isSet = Object.keys(Avatar.PARTS).every((part) => Avatar.find(part, head)?.set === head);
    return Avatar.clean(isSet ? { ...Avatar.random(), odd: undefined, parts: Object.fromEntries(Object.keys(Avatar.PARTS).map((part) => [part, { item: head }])) } : window.Setjes.avatar(head));
  };
  const choose = (kinds, minutes = 10) => window.Afwisseling.choose(stage ? stage.first(kinds.filter(isNow)) : kinds, { group: 'voorbij', minutes }); // or null: nothing now
  const start = (a, b, kind) => {
    (a.known ??= new Set()).add(b); // once is enough
    begin(b, puppet(b, 60));
    begin(a, together(a, b, kind));
  };

  // Who does this: [one] or [one, other]. A head, the id of a friend, so many hands that are not in a pocket, or {} for anybody
  function cast(kind) {
    if (bench?.has(kind)) return [bench.friendOf(kind) ? { id: bench.friendOf(kind) } : {}];
    if (kind === 'veter-zakken') return [{ hands: 0 }];
    if (stage?.natureOf(kind)) return ALONE[kind] ? [{ nature: stage.natureOf(kind) }] : [{ nature: stage.natureOf(kind) }, {}];
    if (WEARS[kind]) return [{ hat: WEARS[kind][0] }];
    if (ALONE[kind]) return [{}];
    if (SOLO[kind]) return [{ head: SOLO[kind][0] }];
    if (kind === 'kip') return [{ head: 'Boer Harm' }, { head: 'Kip' }];
    if (PAIRS[kind]) return [PAIRS[kind][0], PAIRS[kind][1]].map((head) => (head === '*' ? {} : typeof head === 'object' ? head : { head })); // '*': anybody
    if (MIXED[kind]) return [{ id: kind.split(' ')[0] }, { head: window.Setjes.HEADS[kind.split(' ')[1]] }];
    return TOGETHER[kind] ? [{}, {}] : null;
  }
  const fits = (w, { id, head, hands, nature, hat }) => (id ? idOf(w.person) === id : isOrdinary(w) && (!hat || w.person.avatar.hat === hat) && (!nature || window.Karakter?.of(w.person) === nature) && (!head || headOf(w) === head) && (hands === undefined || handsOf(w) === hands));
  const isWorn = (w) => (kind) => WEARS[kind][0] === w.person.avatar.hat && (!WEARS[kind][2] || WEARS[kind][2](w)) && w.parts.some(({ hat }) => hat);
  // Somebody with so many hands
  const handy = (hands) => {
    const avatar = Avatar.random();
    const item = hands ? 'Template' : 'Super Gerit';
    return Avatar.clean({ ...avatar, parts: { ...avatar.parts, torso: { item }, rightArm: { item }, leftArm: { item } } });
  };
  const PAIR_OF_ANY = new Set(['hoed-zelfde']); // its own check says who fits
  const DOUBLE = ['kip', ...Object.keys(PAIRS), ...Object.keys(MIXED)];

  window.mieles.voorbij = (kind) => {
    unlock('console');
    if (stage?.seers.includes(kind)) {
      if (isCalm) return '🧘';
      stage.ask(kind);
      add({ avatar: { ...Avatar.random(), nature: stage.natureOf(kind) || 'vrolijk' }, lines: [['Hoi.', 'Hi.']] }, 'left').then((w) => { w.visits = false; }).catch(() => {}); // somebody who does not know it yet
      window.Wereld?.center();
      return '👀';
    }
    const roles = cast(kind || '');
    if (!roles) return [...(stage?.seers || []), ...Object.keys(ALONE), ...Object.keys(TOGETHER), ...Object.keys(SOLO), ...DOUBLE].join(', ');
    if (isCalm) return '🧘';
    wanted = kind;
    window.Wereld?.center();
    const used = [];
    roles.forEach((role, i) => {
      const here = walkers.find((w) => !used.includes(w) && !w.away && w.going !== 'in' && fits(w, role));
      const from = i ? 'right' : 'left';
      if (here) {
        used.push(here);
        here.plan = null; // first this
      } else if (role.id) {
        summon([role.id], () => wanted === kind);
      } else {
        const avatar = role.head ? dressed(role.head) : role.hands === undefined ? Avatar.random() : handy(role.hands);
        add({ avatar: { ...avatar, hat: role.hat, nature: role.nature || 'vrolijk' }, lines: [['Hoi.', 'Hi.']] }, from).catch(() => {}); // not a shy one
      }
    });
    return '👋';
  };

  // The same act for everybody at the same moment. Only what does not depend on the visitor or the hour, and no friends: they
  // are perhaps on the street already
  const forAll = [...Object.keys(TOGETHER), ...DOUBLE].filter((kind) => !window.Toneel?.scenes[kind]?.when && cast(kind)?.length === 2 && cast(kind).every(({ id, nature, hat }) => !id && !nature && !hat)).sort();
  window.Klokslag?.({ walkers, add, width, isCalm, isStage, isReady, kinds: forAll, cast, start, dress: ({ head, hands }) => (head ? dressed(head) : hands === undefined ? Avatar.random() : handy(hands)) });

  return {
    isWanted: (w) => Boolean(wanted) && Boolean(cast(wanted)[0].id) && fits(w, cast(wanted)[0]), // a friend who has to do something here first
    meet(w) {
      if (w.person.isKlok) return void Object.assign(w, { visits: false, isSure: true }); // js/klokslag.js knows what he does
      const isSpecial = Object.values(SOLO).some(([head]) => head === headOf(w)) || Object.values(WEARS).some(([hat]) => hat === w.person.avatar.hat);
      if (!wanted && isOrdinary(w) && wheels?.meet(w)) return void (w.visits = false);
      if (!wanted && isOrdinary(w) && film?.meet(w)) return void (w.visits = false);
      if (!wanted && isOrdinary(w) && sleep?.meet(w)) return void (w.visits = false);
      if (w.person.isPlain || w.person.isAsked) w.visits = false;
      if (w.person.isTreeGuest || w.person.hasHayFever) w.isSure = true; // asked for in the console: nothing else on the way
      if (w.person.isPlain || (w.person.isAsked && !w.person.isShy)) return; // he only walks: js/loopjes.js. Or waits for the shy one
      if ((isOrdinary(w) || w.person.role) && !w.person.isShy && !w.person.isAsked && crime?.meet(w)) return;
      if (isOrdinary(w) && !w.person.isShy && !w.person.quirk && hay?.meet(w)) return;
      if (isOrdinary(w) && !w.person.isShy && quirks?.meet(w)) return;
      if (isOrdinary(w) && (!isSpecial || w.person.isShy) && shy?.meet(w)) return;
      if (!isOrdinary(w) || Math.random() > (isSpecial ? SET_CHANCE : ALONE_CHANCE)) return;
      w.whim = width() * (0.2 + Math.random() * 0.6); // there he gets an idea
      w.visits = false;
    },
    // Every frame, for everybody on the street
    move(w) {
      roof?.move();
      hats?.move(w);
      if (wheels?.move(w) || film?.move(w)) return;
      if (crime?.move(w)) return;
      if (!wanted && (ufo?.move(w) || street?.move(w))) return;
      const isIdle = !w.act && !w.away && w.going === 'walk' && w.wait <= 0 && !(w.lift > 0) && isSeen(w);
      if (isIdle && isOrdinary(w) && ((w.sneezed && hay.move(w)) || trees?.move(w) || toilet?.move(w))) return; // the trees are next to the homepage
      if (!isReady(w)) return;
      if (sleep?.move(w)) return;
      if (!wanted && isOrdinary(w) && !w.isShy && !w.isSure && !w.plot && !w.person.isAsked && !w.person.role && wind?.move(w)) return;
      if (wanted) {
        const [one, two] = cast(wanted);
        if (!fits(w, one)) return;
        const other = two && walkers.find((guest) => guest !== w && isReady(guest) && fits(guest, two));
        if (two && !other) return;
        const kind = wanted;
        wanted = null;
        if (other) start(w, other, kind);
        else begin(w, alone(w, kind));
        return;
      }
      if (lost?.move(w)) return;
      // Something that somebody left here, and he does not know it yet: js/sporen.js
      const sight = !w.plan?.isAsked && !w.isShy && !w.isSure && !w.person.isAsked && stage?.look(w, () => canStop(w));
      if (sight) {
        w.visits = false;
        begin(w, sight);
        return;
      }
      // Asked in the console, or a shy one you clicked on: right away
      if (!w.isSure && !w.person.isAsked && !(w.isShy && w.isClicked) && !hasRoom(w)) return;
      if (shy?.move(w, isReady, isOrdinary) || shy?.isWaiting(w) || quirks?.move(w) || w.isSure) return;
      const kinds = w.plan ? [] : bench?.kinds(w, idOf(w.person)) || [];
      const visit = kinds.length && !w.person.isAsked ? choose(kinds) : kinds[0];
      if (visit) {
        begin(w, alone(w, visit));
        return;
      }
      for (const other of walkers) {
        if (other === w || other.isShy || other.isSure || shy?.isWaiting(other) || !isOrdinary(other) || !isReady(other)) continue;
        w.known ??= new Set();
        if (Math.abs(other.x - w.x) > 170 || w.known.has(other) || other.known?.has(w)) continue;
        w.known.add(other);
        const special = DOUBLE.flatMap((kind) => {
          const [one, two] = PAIR_OF_ANY.has(kind) ? [{}, {}] : cast(kind);
          const suits = (a, b) => !PAIRS[kind]?.[3] || PAIRS[kind][3](a, b);
          if (fits(w, one) && fits(other, two) && suits(w, other)) return [[w, other, kind]];
          return fits(other, one) && fits(w, two) && suits(other, w) ? [[other, w, kind]] : [];
        });
        const fresh = special.length && Math.random() < SET_CHANCE ? choose(special.map(([, , kind]) => kind), 15) : null;
        if (fresh) return start(...special.find(([, , kind]) => kind === fresh));
        const kinds = Object.keys(TOGETHER);
        const kind = isOrdinary(w) && Math.random() < TOGETHER_CHANCE ? choose(stage ? stage.own(kinds, w) : kinds) : null;
        if (kind) return start(w, other, kind);
      }
      if (!isOrdinary(w) || w.whim === undefined || (w.x - w.whim) * w.dir < 0) return;
      w.whim = undefined;
      const mine = [...Object.keys(SOLO).filter((kind) => SOLO[kind][0] === headOf(w)), ...Object.keys(WEARS).filter(isWorn(w))];
      const others = Object.keys(ALONE).filter((one) => (!WEARS[one] || isWorn(w)(one)) && fits(w, cast(one)[0]) && (one !== 'veter' || handsOf(w)) && (one !== 'knop' || speler?.isFree()));
      const kind = (!handsOf(w) && Math.random() < 0.4 && choose(['veter-zakken'])) || choose(mine.length && Math.random() < SET_CHANCE ? mine : stage ? stage.own(others, w) : others);
      if (kind) begin(w, alone(w, kind));
    },
  };
};
