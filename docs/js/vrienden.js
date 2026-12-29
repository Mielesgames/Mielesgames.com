// More friends of Mielesgames on the street of the homepage. An avatar with one of their names does what that friend
// likes: Max has his memes and his horror games, Pejoe programs something, and Tomsom opens doors. When two of them meet
// they have something to say to each other. js/sloper.js loads this and lends its tools.
// In the console: mieles.max('ur'), mieles.pejoe('doolhof'), mieles.tomsom('deuren') and mieles.samen('max', 'pejoe').
// To add a friend: a new entry in PEOPLE, and in MEETINGS what happens when they meet the others. An act is a generator, see the top of js/sloper.js.
window.Vrienden = function ({ home, building, road, walkers, own, add, say, size, isCalm, begin, during, idle, walkTo, walking, land, snap, hold, shake, isInside, isSeen, clamp, mix, pick, width, speler, hasRoom, isEmpty }) {
  const { toast, both, unlock } = window.Eggs;
  const CHANCE = 0.4;

  // Says it, and does nothing else until it is said
  function* tell(w, line, seconds = 2.4) {
    say(w, line, seconds);
    yield* idle(w, seconds);
  }
  // Above his head, and above what he says
  const above = (w) => w.lane + (size() > 0.7 ? 288 : 240);
  const pose = (kind, id, t) => ({ ...Avatar.MOVES[kind].find((move) => move.id === id).pose(t) });
  const free = (w) => walkers.filter((one) => one !== w && !one.act && !one.isCop && !one.sprite && !one.plot && one.going === 'walk' && one.wait <= 0 && isInside(one));

  // Something on the street that is not a person
  function put(html, className) {
    const el = document.createElement('div');
    el.className = className;
    el.innerHTML = html;
    road.append(el);
    return el;
  }

  // Not drawn with a letter: not every phone has that one
  const SUS = '<svg viewBox="0 0 20 24" aria-hidden="true"><path fill="currentColor" d="M5 8a7 7 0 0 1 14 0v14a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2v-3h-2v3a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-4H3a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h2z"/><rect x="10" y="5" width="10" height="6" rx="3" fill="#bfe8f5"/></svg>';

  // ---------- Max ----------
  const max = {
    id: 'max',
    names: ['max', 'melvin', 'minemax176', 'sir maxalot'],
    lines: [
      ['Ur ur ur ur ur.', 'Ur ur ur ur ur.'],
      ['Heb je dat filmpje al gezien? Nee? Kijk dan.', 'Have you seen that video? No? Watch it.'],
      ['UwU. Ur-wU.', 'UwU. Ur-wU.'],
      ['Sir Maxalot, aangenaam.', 'Sir Maxalot, a pleasure.'],
      ['Is het al vijf uur \'s nachts? Nog een uurtje dan.', 'Is it five in the morning yet? One more hour then.'],
      ['Niet achterom kijken. Grapje. Of niet.', 'Do not look behind you. Just kidding. Or not.'],
    ],
    // What the others say about it
    replies: {
      jumpscare: [['Ik schrok niet. Ik sprong gewoon.', 'I was not scared. I just jumped.'], ['Elke keer. ELKE keer.', 'Every time. EVERY time.']],
      ur: [['Is hij stuk?', 'Is he broken?'], ['Nee hè. Nu zit het in mijn hoofd.', 'Oh no. Now it is stuck in my head.'], ['Ur?', 'Ur?']],
      buit: [['Niet laten vallen. Oh.', 'Do not drop it. Oh.'], ['Dat ging van onze quota af.', 'There goes our quota.']],
      filmpje: [['Die stuurde je gisteren ook al.', 'You sent me that one yesterday too.'], ['Hij ligt weer dubbel.', 'He is on the floor again.']],
    },
    acts: {
      // He comes at you. Without a sound, so also safe at work
      * jumpscare(w) {
        yield* walkTo(w, clamp(w.x, width() * 0.25, width() * 0.75));
        yield* tell(w, pick([['Ssst. Hoorde je dat?', 'Shh. Did you hear that?'], ['Camera 4 doet het niet meer...', 'Camera 4 stopped working...']]), 2.2);
        yield* during(1.1, () => { w.pose = { head: 24, rightArm: 4, leftArm: -4 }; }); // too quiet
        const big = Math.min(2.7, (home.clientHeight * 0.9) / (248 * size()));
        yield* during(1, (t, time) => {
          w.scale = mix(1, big, Math.min(1, time / 0.13));
          w.lift = -w.lane - 20 * w.scale;
          w.pose = { rightArm: 150 + snap(time, 0.05) * 14, leftArm: -150 + snap(time, 0.05, 1) * 14, head: snap(time, 0.05, 2) * 16, x: snap(time, 0.05, 3) * 5, rightLeg: 12, leftLeg: -12 };
        });
        w.scale = 1;
        w.lift = 0;
        yield* tell(w, pick([['HAHAHA. Jij schrok!', 'HAHAHA. Got you!'], ['Zes uur. Je hebt het overleefd.', 'Six o\'clock. You survived.']]));
      },

      * ur(w) {
        yield* during(4.4, (t, time) => {
          const count = Math.min(8, 1 + Math.floor(time / 0.45));
          if (count !== w.count) {
            w.count = count;
            const text = `Ur${' ur'.repeat(count - 1)}.`;
            say(w, [text, text], 2);
          }
          const beat = Math.abs(Math.sin((time / 0.45) * Math.PI));
          w.pose = { head: -16 * beat, high: 1 - 0.05 * beat, rightArm: 22 * beat, leftArm: -22 * beat };
        });
        w.count = 0;
        yield* tell(w, ['Ur.', 'Ur.'], 1.6);
      },

      // Valuable things have to be carried with care. That is where it goes wrong
      * buit(w) {
        const { dir } = w;
        yield* walkTo(w, clamp(w.x, 160, width() - 160));
        w.dir = dir;
        yield* tell(w, pick([['Dit is vast veel waard.', 'This must be worth a lot.'], ['De quota is nog niet gehaald.', 'We did not reach the quota yet.']]), 2);
        const things = ['.now-playing', '.about-me', '.sans', '.windows li:nth-child(1) a', '.windows li:nth-child(4) a'].map((one) => building.querySelector(one)).filter((one) => !one.matches('.held'));
        const thing = hold(pick(things));
        const small = Math.min(1, (150 * size()) / 0.75 / thing.big);
        const near = () => ({ x: w.x + dir * 125 * size(), up: w.lane + 150 * size() });
        const arms = { rightArm: -82, leftArm: -74 };
        yield* during(1.2, (t, time) => { // it floats to him
          const to = near();
          const s = t * t * (3 - 2 * t);
          thing.at(mix(thing.x, to.x, s), mix(thing.up, to.up, s), Math.sin(time * 5) * 8, mix(1, small, s));
          w.pose = arms;
        });
        let money = 4200;
        say(w, ['€ 4.200! Voorzichtig...', '€ 4,200! Careful...'], 2);
        const from = w.x;
        const to = clamp(from + dir * 300, 130, width() - 130);
        const bumps = [0.3, 0.52, 0.76];
        const falls = [3100, 640, 7];
        let hits = 0;
        yield* during(7, (t, time) => {
          w.x = mix(from, to, t);
          const place = near();
          const since = hits ? t - bumps[hits - 1] : 1;
          const drop = since < 0.09 ? Math.sin((since / 0.09) * Math.PI) : 0; // on the ground, and up again
          thing.at(place.x, mix(place.up, w.lane + (thing.big * small) / 4, drop), Math.sin(time * 3) * 9 + drop * 34, small);
          w.pose = { ...walking(w, time * 0.55), ...arms };
          if (hits < 3 && t >= bumps[hits]) {
            money = falls[hits];
            hits += 1;
            shake();
            say(w, [`€ ${money.toLocaleString('nl')}.${hits === 3 ? ' Oeps.' : ''}`, `€ ${money.toLocaleString('en')}.${hits === 3 ? ' Oops.' : ''}`], 1.5);
          }
        });
        thing.drop();
        yield* tell(w, pick([['Zeven euro. Quota gehaald!', 'Seven euros. Quota reached!'], ['Er zaten alleen wat krasjes op.', 'It only had a few scratches.']]));
      },

      * filmpje(w) {
        yield* during(1.6, (t, time) => { w.pose = pose('idle', 'telefoon', time / 2.6); });
        say(w, pick([['Oh deze is goed. Kijk. KIJK.', 'Oh this one is good. Look. LOOK.'], ['Wacht, hier komt het...', 'Wait, here it comes...']]), 2.2);
        yield* during(2.3, (t, time) => { w.pose = { ...pose('idle', 'telefoon', time / 2.6), y: time > 1.4 ? snap(time, 0.07) * 3 : 0 }; });
        say(w, ['HAHAHAHAHA', 'HAHAHAHAHA'], 3);
        yield* during(0.8, (t) => { w.pose = pose('death', 'omvallen', t); });
        yield* during(2.4, (t, time) => { // on his back, kicking
          const down = pose('death', 'omvallen', 1);
          w.pose = { ...down, rightLeg: -40 + Math.sin(time * 17) * 30, leftLeg: -40 - Math.sin(time * 17) * 30, head: Math.sin(time * 21) * 8 };
        });
        yield* land(w);
        yield* tell(w, ['Oké. Nog één keer.', 'Okay. One more time.'], 2);
      },
    },
  };

  // ---------- Pejoe ----------
  const COLORS = ['#c0392b', '#2471a3', '#1e8449', '#b7950b'];
  const pejoe = {
    id: 'pejoe',
    names: ['pejoe'],
    lines: [
      ['Ik wilde alleen even iets kleins maken. Dat was in maart.', 'I just wanted to make something small. That was in March.'],
      ['Wist je dat hier een easter egg zit? Ik ook niet.', 'Did you know there is an Easter egg here? Me neither.'],
      ['Eén project tegelijk. Per uur.', 'One project at a time. Per hour.'],
      ['Mijn doolhof is af. Hij houdt alleen niet op.', 'My maze is finished. It just does not end.'],
      ['Volgens mijn regels heb jij verloren. :3', 'By my rules, you lost. :3'],
      ['UwU', 'UwU'],
      ['Ik heb een app gemaakt die alleen :3 zegt. Hij is af.', 'I made an app that only says :3. It is finished.'],
      ['Ik zie echt niet overal amogus in. Wel daar. En daar.', 'I do not see amogus in everything. Just there. And there.'],
    ],
    replies: {
      kaart: [['Die kaart bestaat niet.', 'That card does not exist.'], ['Wie heeft deze regels bedacht?', 'Who came up with these rules?']],
      doolhof: [['En waar is de uitgang?', 'And where is the exit?'], ['Ik loop er wel omheen.', 'I will just walk around it.']],
      ei: [['Weer een? Dat is de tiende.', 'Another one? That makes ten.'], ['Niemand vindt dat ooit.', 'Nobody will ever find that.']],
      code: [['Het deed het in één keer? Verdacht.', 'It worked the first time? Suspicious.'], ['Wat doet het? Oh. Niks.', 'What does it do? Oh. Nothing.']],
      amogus: [['Nu zie ik het ook. Bedankt.', 'Now I see it too. Thanks.'], ['Dat is gewoon een gebouw.', 'That is just a building.']],
    },
    acts: {
      // His own card game, with his own rules. Somebody on the street has to do what the card says
      * kaart(w) {
        yield* tell(w, pick([['Ik heb zelf een kaartspel gemaakt.', 'I made my own card game.'], ['Mijn beurt. Altijd.', 'My turn. Always.']]), 2);
        const [text, nl, en] = pick([['+17', '+17, en je moet dansen.', '+17, and you have to dance.'], ['🕺', 'De danskaart. Die is nieuw.', 'The dance card. That one is new.'], ['↻∞', 'Beurt omdraaien. Voor altijd. En dansen.', 'Reverse. Forever. And dance.']]);
        const card = put(text, 'friend-card');
        card.style.background = pick(COLORS);
        const at = (x, up, turn, scale = 1) => { card.style.transform = `translate(${x}px, ${-up}px) translate(-50%, 0) rotate(${turn}deg) scale(${scale})`; };
        const hand = () => [w.x + w.dir * 78 * size(), w.lane + 175 * size()];
        yield* during(0.5, (t) => {
          w.pose = { rightArm: -110 * t };
          at(...hand(), 360 * t, t);
        });
        say(w, [nl, en], 2.4);
        yield* during(2.4, (t, time) => {
          w.pose = { rightArm: -110 + Math.sin(time * 5) * 6 };
          at(...hand(), Math.sin(time * 5) * 8);
        });
        const other = pick(free(w));
        const target = other || w;
        if (other) {
          w.dir = Math.sign(other.x - w.x) || 1;
          begin(other, dance()(other));
        }
        const [x, up] = hand();
        yield* during(0.55, (t) => {
          w.pose = { rightArm: -110 + 60 * t };
          at(mix(x, target.x, t), mix(up, target.lane + 120 * size(), t) + 90 * 4 * t * (1 - t), 720 * t);
        });
        card.remove();
        if (!other) yield* dance()(w);
        yield* during(2.6, (t, time) => { w.pose = pose('win', 'juichen', time); });
        yield* tell(w, pick([['Regel 48. Staat gewoon in de code.', 'Rule 48. It is right there in the code.'], ['Laatste kaart! Nog 112 te gaan.', 'Last card! Only 112 to go.']]));
      },

      // A maze that makes itself. When it is finished it makes a bigger one
      * doolhof(w) {
        yield* walkTo(w, clamp(w.x, 160, width() - 160));
        yield* tell(w, pick([['Even een doolhof genereren.', 'Let me generate a maze.'], ['Kijk, hij maakt zichzelf.', 'Look, it makes itself.']]), 2);
        const box = put('<canvas></canvas>', 'friend-maze');
        const canvas = box.firstChild;
        const ctx = canvas.getContext('2d');
        box.style.transform = `translate(${w.x}px, ${-above(w)}px)`;
        for (const [cols, rows] of [[16, 9], [25, 14], [44, 25]]) {
          canvas.width = cols * 2 + 1;
          canvas.height = rows * 2 + 1;
          ctx.fillStyle = '#5b4790';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.fillStyle = '#120b24';
          ctx.fillRect(1, 1, 1, 1);
          const seen = new Set([0]);
          const path = [0];
          const total = cols * rows;
          const step = () => { // one cell further, or one back when he cannot go on
            const cell = path[path.length - 1];
            const x = cell % cols;
            const y = (cell - x) / cols;
            const ways = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => x + a >= 0 && x + a < cols && y + b >= 0 && y + b < rows && !seen.has(cell + a + b * cols));
            if (!ways.length) return path.pop();
            const [a, b] = pick(ways);
            ctx.fillRect(Math.min(x, x + a) * 2 + 1, Math.min(y, y + b) * 2 + 1, a ? 3 : 1, b ? 3 : 1);
            seen.add(cell + a + b * cols);
            return path.push(cell + a + b * cols);
          };
          yield* during(2.2, (t, time) => {
            while (seen.size < total * t) step();
            w.pose = { rightArm: -150 + Math.sin(time * 9) * 14, leftArm: -20, head: -12 };
          });
          yield* idle(w, 0.4);
        }
        yield* tell(w, pick([['Hij is oneindig. Ik zoek de uitgang nog. UwU', 'It is infinite. I am still looking for the exit. UwU'], ['En nu nog een Minotaurus. Volgende week.', 'Now it needs a Minotaur. Next week.']]), 2.6);
        box.remove();
      },

      // He hides an Easter egg. You can click on it, more than once
      * ei(w) {
        yield* walkTo(w, clamp(w.x, 120, width() - 120));
        yield* tell(w, pick([['Niet kijken. Ik verstop iets.', 'Do not look. I am hiding something.'], ['Hier past nog wel een easter egg.', 'There is room for another Easter egg here.']]), 2);
        yield* during(0.8, (t) => { w.pose = { body: 34 * Math.sin(t * Math.PI), rightArm: -70 * Math.sin(t * Math.PI), leftArm: -50 * Math.sin(t * Math.PI) }; });
        const egg = put('<button type="button" tabindex="-1">🥚</button>', 'friend-egg');
        egg.style.transform = `translate(${w.x + w.dir * 40}px, ${-w.lane}px)`;
        let layers = 0;
        egg.firstChild.addEventListener('click', () => {
          layers += 1;
          if (layers < 4) {
            egg.firstChild.style.scale = String(1 - layers * 0.2);
            toast('🥚', both(['Het easter egg van Pejoe', 'Pejoe\'s Easter egg']), both([['Er zit een easter egg in.', 'There is an Easter egg inside.'], ['En daarin zit er weer een.', 'And inside that is another one.'], ['Dit is recursie. Bijna klaar.', 'This is recursion. Almost done.']][layers - 1]));
          } else if (layers === 4) {
            egg.firstChild.style.scale = '';
            egg.firstChild.textContent = '🐣';
            toast('🐣', both(['Stack overflow', 'Stack overflow']), both(['Er zat een kuikentje in. Dat stond niet in de code.', 'There was a chick inside. That was not in the code.']));
          }
        });
        setTimeout(() => egg.remove(), 40000);
        yield* tell(w, pick([['Zo. Dat vindt niemand. :3', 'There. Nobody will find that. :3'], ['Ik zeg niks. Maar klik eens rond.', 'I am not saying anything. But click around.']]));
      },

      // He made a scanner that recognises one thing, and sees it in everything
      * amogus(w) {
        yield* walkTo(w, clamp(w.x, 160, width() - 160));
        yield* tell(w, pick([['Mijn scanner is af. Hij herkent één ding.', 'My scanner is finished. It recognises one thing.'], ['Wacht. Ik zie iets.', 'Wait. I see something.']]), 2.2);
        const boxes = [];
        const mark = (left, low, wide, high, score) => {
          const box = put(`${SUS}<b>AMOGUS ${score}%</b>`, 'friend-scan');
          Object.assign(box.style, { width: `${wide}px`, height: `${high}px`, translate: `${left}px ${-low}px` });
          box.firstChild.style.height = `${Math.min(wide, high) * 0.62}px`;
          boxes.push(box);
          return box;
        };
        const scan = (el, score) => {
          const box = el.getBoundingClientRect();
          const ground = road.getBoundingClientRect();
          mark(box.left - ground.left, ground.bottom - box.bottom, box.width, box.height, score);
          return [(box.left + box.right) / 2 - ground.left, ground.bottom - (box.top + box.bottom) / 2];
        };
        // The arm points at it
        const pointing = (x, up) => {
          w.dir = Math.sign(x - w.x) || 1;
          const arm = -90 - (Math.atan2(up - w.lane - 170 * size(), Math.abs(x - w.x)) * 180) / Math.PI;
          return (t, time) => { w.pose = { rightArm: arm + Math.sin(time * 12) * 4, leftArm: -6, head: -8 }; };
        };
        const things = [
          ['.door', 'Die deur? Amogus.', 'That door? Amogus.'],
          ['.sans', 'Capuchon, geen nek. Amogus.', 'Hood, no neck. Amogus.'],
          ['.sign', 'Houd je hoofd scheef. Amogus.', 'Tilt your head. Amogus.'],
          ['.about-me', 'Dat oog is een visor. Amogus.', 'That eye is a visor. Amogus.'],
          ['.now-playing', 'Daar zit er ook een in. Amogus.', 'There is one in there too. Amogus.'],
          ['.windows li:nth-child(1) a', 'Zet er beentjes onder. Amogus.', 'Put little legs under it. Amogus.'],
        ].map(([one, ...line]) => [building.querySelector(one), line]).filter(([el]) => el && !el.matches('.held'));
        for (let i = 0; i < 3; i++) {
          const [[el, line]] = things.splice(Math.floor(Math.random() * things.length), 1);
          const draw = pointing(...scan(el, 91 + i * 3));
          say(w, line, 1.9);
          yield* during(2, draw);
        }
        // Somebody on the street is one too
        const other = pick(free(w));
        if (other) {
          other.wait = 4.4;
          const wide = 130 * size();
          mark(other.x - wide / 2, other.lane, wide, 262 * size(), 99).style.zIndex = 99; // in front of this one
          say(w, ['En jij. Jij zeker.', 'And you. Definitely you.'], 1.9);
          yield* during(2, pointing(other.x, other.lane + 130 * size()));
          const answers = {
            mieles: [['Ik ben niet sus. Ik ben stuk. :3', 'I am not sus. I am broken. :3']],
            bart: [['Ik ben Bart.', 'I am Bart.']],
            max: [['Oké, ik was het. Ur.', 'Okay, it was me. Ur.']],
            tomsom: [['EINDELIJK. Iemand die het snapt.', 'FINALLY. Somebody who gets it.']],
            rest: [['Ik liep hier gewoon.', 'I was just walking here.']],
          };
          w.talk = 0;
          say(other, pick(answers[idOf(other.person)] || answers.rest), 2.2);
          yield* idle(w, 2.3);
        }
        const draw = pointing(...scan(building, 100));
        say(w, ['Wacht. Het hele gebouw...', 'Wait. The whole building...'], 2.2);
        yield* during(2.4, draw);
        for (const box of boxes) box.remove();
        yield* tell(w, pick([['Honderd procent. Dus geen bugs. UwU', 'A hundred percent. So no bugs. UwU'], ['Ik kan het niet meer niet zien.', 'I cannot unsee it.']]), 2.6);
      },

      // He starts, and whoever is on the street does it too. Except one
      * uwu(w) {
        const { dir } = w;
        yield* tell(w, pick([['UwU', 'UwU'], [':3', ':3'], ['OwO, wat is dit? Een straat.', 'OwO, what is this? A street.']]), 1.8);
        const answers = {
          mieles: [[':3', ':3'], ['UwU. Even kijken of dat stuk kan.', 'UwU. Let me see if that can break.'], ['OwO', 'OwO']],
          max: [['UwUr ur ur.', 'UwUr ur ur.'], [':3 :3 :3', ':3 :3 :3'], ['UwU, zei de jumpscare.', 'UwU, said the jumpscare.']],
          tomsom: [['UwU. Zes. Zeven.', 'UwU. Six. Seven.'], [':3', ':3'], ['OwO. Er zit iets achter die deur.', 'OwO. There is something behind that door.']],
          bart: [['Nee.', 'No.'], ['Ik doe hier niet aan mee.', 'I am not taking part in this.'], ['Jullie zijn verloren.', 'You are all lost.']],
        };
        const others = free(w).filter((one) => answers[idOf(one.person)]).sort((a, b) => (idOf(a.person) === 'bart') - (idOf(b.person) === 'bart')); // he is the last one
        for (const one of others) {
          if (one.act || !isInside(one)) continue;
          w.dir = Math.sign(one.x - w.x) || 1;
          w.talk = 0;
          say(one, pick(answers[idOf(one.person)]), 2);
          one.wait = 2.1;
          yield* idle(w, 2.1);
        }
        w.dir = dir;
        if (others.length) say(w, pick([['Hihi. :3', 'Hihi. :3'], ['Mijn werk hier is klaar. UwU', 'My work here is done. UwU']]), 2.2);
        else say(w, ['Niemand? Oké. :3', 'Nobody? Okay. :3'], 2.2);
        yield* during(2.2, (t, time) => { w.pose = pose('win', 'juichen', time); });
      },

      // One mistake, and there is a play button on the street. See js/speler.js
      * speelknop(w) {
        yield* tell(w, ['Nog één regeltje. Wat kan er misgaan?', 'Just one more line. What could go wrong?'], 2);
        const screen = put('', 'friend-code');
        screen.style.transform = `translate(${w.x}px, ${-above(w)}px)`;
        const text = 'const knop = maakKnop();\nknop.tekst = "play";\nstraat.append(knop);\n// oeps, verkeerde pagina';
        yield* during(3.6, (t, time) => {
          screen.textContent = `${text.slice(0, Math.floor(text.length * t))}${time % 0.5 < 0.25 ? '█' : ' '}`;
          w.pose = { rightArm: -74 + snap(time, 0.09) * 9, leftArm: -70 + snap(time, 0.09, 1) * 9, head: 8, body: 3 };
        });
        speler?.drop(w.x + w.dir * 100, 320);
        yield* during(0.8, (t, time) => { w.pose = { rightArm: 140 + snap(time, 0.06) * 8, leftArm: -140 + snap(time, 0.06, 1) * 8 }; });
        shake();
        screen.remove();
        yield* tell(w, ['Oeps. Die hoort in een game.', 'Oops. That one belongs in a game.'], 2.2);
        yield* tell(w, ['Als je hem indrukt, ben ik niet verantwoordelijk. UwU', 'If you press it, I am not responsible. UwU'], 2.6);
      },

      // Programming, on nothing, on the street
      * code(w) {
        say(w, pick([['Wacht, ik heb een idee.', 'Wait, I have an idea.'], ['Dit duurt vijf minuten.', 'This will take five minutes.']]), 2);
        yield* idle(w, 2);
        const screen = put('', 'friend-code');
        screen.style.transform = `translate(${w.x}px, ${-above(w)}px)`;
        const [lines, nl, en] = pick([
          [['while (true) {', '  idee = nieuwIdee();', '  bouw(idee);', '  // af maken: later', '}'], 'Hij doet het! Geen idee waarom. :3', 'It works! No idea why. :3'],
          [['const bugs = 99;', 'fix(bugs[0]);', 'console.log(bugs);', '// 127', ''], 'Eén bug opgelost. 28 erbij.', 'Fixed one bug. Got 28 new ones.'],
          [['function geheim() {', '  if (klikken > 7) {', '    return easterEgg;', '  }', '}'], 'En dat vindt over tien jaar iemand.', 'Somebody will find that in ten years.'],
        ]);
        const text = lines.join('\n');
        yield* during(4.2, (t, time) => {
          screen.textContent = `${text.slice(0, Math.floor(text.length * t))}${time % 0.5 < 0.25 ? '█' : ' '}`;
          w.pose = { rightArm: -74 + snap(time, 0.09) * 9, leftArm: -70 + snap(time, 0.09, 1) * 9, head: 8, body: 3 };
        });
        yield* idle(w, 1);
        say(w, [nl, en], 2.6);
        yield* during(2.6, (t, time) => { w.pose = pose('win', 'juichen', time); });
        screen.remove();
      },
    },
  };

  // ---------- the monster of the doors ----------
  // Whoever is not in a closet dies, each in his own way (moves.death in the fitting room), and is gone. Somebody who was in
  // the middle of something gets a revive: then he does the rest of it
  function* dying(one) {
    one.talk = 0;
    yield* during(1.3, (t) => { one.pose = Avatar.move(one.person.avatar, 'death', t); });
    yield* during(0.4, (t) => { one.fade = 1 - t; });
  }
  function* gone(one) {
    yield* dying(one);
    Object.assign(one, { going: 'in', deep: 1 }); // js/home.js takes him off the street
  }
  function* revived(one, act) {
    const { x, dir, lift = 0, scale, pose: before, wall, floor, poke, room, deep } = one;
    const was = { x, dir, lift, scale, pose: before, wall, floor, poke, room, deep };
    let heart;
    try {
      yield* dying(one);
      yield* during(0.7, () => {});
      Object.assign(one, was);
      heart = put(both(['❤ REVIVE', '❤ REVIVE']), 'friend-words friend-revive');
      if (one.el.parentElement !== road) one.el.parentElement.append(heart); // on the stage of js/stunts.js
      yield* during(0.9, (t, time) => {
        heart.style.transform = `translate(${x}px, ${-(one.lane + lift + 270 * size() + 46 * t)}px)`;
        one.fade = Math.floor(time * 12) % 2 ? 0.35 : t;
        one.pose = lift ? before : { rightArm: 150 * t, leftArm: -150 * t };
      });
      heart.remove();
      one.fade = 1;
      Object.assign(one, was);
      say(one, pick([['Revive gebruikt. Waar waren we?', 'Used a revive. Where were we?'], ['Au. Oké. Verder.', 'Ow. Okay. Moving on.'], ['Die was van mijn zakgeld.', 'That one came out of my allowance.']]), 1.7);
      yield* during(1.8, (t, time) => { one.pose = lift ? before : Avatar.move(one.person.avatar, 'idle', time / 2.6); });
      Object.assign(one, was);
    } finally {
      heart?.remove();
      one.fade = 1;
    }
    // Not yield*: that one would start with a frame without a time
    for (let dt = yield; !act.next(dt).done;) dt = yield;
  }
  // The visitors are not part of the game, and in a building or in a box you are safe
  const isSafe = (one) => one.isPlayer || one.isDying || one.caught || one.deep > 0.4 || one.lift > home.clientHeight || !isInside(one);
  function kill(one) {
    one.isDying = true; // once per monster
    if (one.act) one.act = revived(one, one.act);
    else begin(one, gone(one));
  }

  // ---------- Tomsom ----------
  const tomsom = {
    id: 'tomsom',
    names: ['tomsom999'],
    lines: [
      ['Als het licht flikkert: kast in.', 'When the lights flicker: into the closet.'],
      ['Ik ben bij deur 100 geweest. Echt.', 'I made it to door 100. Really.'],
      ['Zes... zeven.', 'Six... seven.'],
      ['Sus.', 'Sus.'],
      [':3', ':3'],
      ['Psst. Nee, dat was ik niet.', 'Psst. No, that was not me.'],
      ['Deze deur telt niet. Er staat geen nummer op.', 'This door does not count. It has no number.'],
    ],
    replies: {
      kast: [['Wat was DAT?', 'What was THAT?'], ['Waar haalt hij die kast vandaan?', 'Where does he get that closet?']],
      deuren: [['Er is hier maar één deur nodig.', 'You only need one door here.'], ['Hoeveel deuren heeft hij nog?', 'How many doors does he have left?']],
      psst: [['Ik heb niks gehoord. En dat houd ik zo.', 'I heard nothing. And I will keep it that way.'], ['Kijk nou gewoon om!', 'Just look behind you!']],
    },
    acts: {
      // The lights go, something comes, and he knows where to be
      * kast(w) {
        const { dir } = w;
        yield* walkTo(w, clamp(w.x, 120, width() - 120));
        w.dir = dir;
        const dark = document.createElement('div');
        dark.className = 'friend-dark';
        home.append(dark);
        const lights = function* (level, seconds) {
          dark.style.opacity = level;
          yield* idle(w, seconds);
        };
        yield* lights(0.75, 0.5);
        yield* lights(0.2, 0.6);
        say(w, pick([['Het licht flikkert. KAST IN.', 'The lights flicker. INTO THE CLOSET.'], ['Dat geluid ken ik.', 'I know that sound.']]), 1.8);
        yield* lights(0.7, 0.6);
        yield* lights(0.45, 1.2);
        const closet = put('', 'friend-closet');
        closet.style.transform = `translate(${w.x}px, ${-(w.lane - 4)}px) scale(${size() / 0.75}) rotate(var(--turn, 0deg))`;
        shake();
        yield* idle(w, 0.7);
        const thing = put('', 'friend-rush');
        for (const one of free(w)) Object.assign(one, { jump: 0.8, wait: 1 });
        const from = dir > 0 ? -300 : width() + 300;
        let dead = 0;
        for (const one of walkers) one.isDying = false;
        yield* during(1.1, (t, time) => {
          const x = mix(from, width() - from, t);
          for (const one of [...walkers]) {
            if (one === w || isSafe(one) || (x - one.x) * dir < 0) continue;
            kill(one);
            dead += 1;
          }
          thing.style.transform = `translate(${mix(from, width() - from, t)}px, ${-w.lane - 10 + snap(time, 0.05) * 9}px) translate(-50%, 0) scale(${1 + snap(time, 0.07, 1) * 0.06})`;
          closet.style.setProperty('--turn', `${t > 0.25 && t < 0.8 ? snap(time, 0.05) * 3 : 0}deg`);
        });
        thing.remove();
        dark.style.opacity = 0;
        yield* idle(w, 1.1);
        closet.remove();
        dark.remove();
        yield* land(w);
        yield* tell(w, pick(dead ? [['Ik zei nog: kast in.', 'I did say: into the closet.'], ['Er was plek voor één. Sorry.', 'There was room for one. Sorry.'], ['Weg. En de rest ook.', 'Gone. And so are the others.']] : [['Weg. Deur 43. Nog 57.', 'Gone. Door 43. Only 57 to go.'], ['En daarom heb ik altijd een kast bij me.', 'And that is why I always carry a closet.']]));
      },

      // A door, and behind that a door, and behind that
      * deuren(w) {
        const { dir } = w;
        let number = 97;
        yield* tell(w, pick([['Nog drie deuren.', 'Three doors to go.'], ['Ik ben er bijna. Deur 97.', 'Almost there. Door 97.']]), 2);
        const places = [0, 0.28, 0.72, 0.45].map((one) => one * width());
        let at = clamp(w.x + dir * 120, 80, width() - 80);
        for (let i = 1; i < 4; i++) {
          const frame = put(`<b>${number}</b>`, 'friend-door');
          const show = (x) => { frame.style.transform = `translate(${x}px, ${-(w.lane - 2)}px) scale(${size() / 0.75})`; };
          show(at);
          number += 1;
          yield* during(0.35, () => {});
          yield* walkTo(w, at, 170);
          frame.classList.add('is-open');
          yield* during(0.25, () => {});
          w.floor = Infinity; // through
          yield* during(0.3, () => {});
          at = Math.abs(places[i] - w.x) < 110 ? clamp(w.x + 260, 80, width() - 80) : clamp(places[i], 80, width() - 80);
          frame.firstChild.textContent = number;
          show(at);
          w.x = at;
          yield* during(0.4, () => {});
          w.floor = null;
          w.dir = at < width() / 2 ? 1 : -1;
          yield* walkTo(w, clamp(at + w.dir * 95, 60, width() - 60), 170);
          frame.remove();
          at = clamp(w.x + w.dir * 110, 80, width() - 80);
        }
        yield* during(1.6, (t, time) => { w.pose = pose('win', 'juichen', time); });
        yield* tell(w, pick([['Deur 100! Oh. Weer dezelfde straat.', 'Door 100! Oh. The same street again.'], ['Honderd! En ik sta gewoon buiten.', 'A hundred! And I am just outside.']]));
      },

      // Something small behind him. Look at it, and it is gone
      * psst(w) {
        yield* walkTo(w, clamp(w.x, 120, width() - 120));
        const back = w.dir;
        const ball = put('', 'friend-psst');
        const place = (up, scale = 1) => { ball.style.transform = `translate(${w.x - back * 74}px, ${-(w.lane + up)}px) translate(-50%, 0) scale(${scale})`; };
        yield* during(0.5, (t) => {
          place(120 * size(), t);
          w.pose = Avatar.move(w.person.avatar, 'idle', 0);
        });
        const words = put(both(['Psst.', 'Psst.']), 'friend-words');
        words.style.transform = `translate(${w.x - back * 74}px, ${-(w.lane + 120 * size() + 58)}px)`;
        yield* during(1.4, (t, time) => {
          place(120 * size() + Math.sin(time * 5) * 6);
          w.pose = { head: time > 0.5 ? -9 : 0 };
        });
        words.remove();
        say(w, ['Niet. Omkijken.', 'Do not. Look back.'], 1.6);
        yield* during(1.6, (t, time) => { place(120 * size() + Math.sin(time * 5) * 6 + 10 * t, 1 + 0.35 * t); });
        w.dir = -back;
        ball.remove(); // seen
        w.pose = { ...pose('idle', 'dansen', 0), rightArm: 60, leftArm: -60 };
        yield* during(0.7, () => {});
        yield* tell(w, pick([['HA. Ik zag je.', 'HA. I saw you.'], ['Altijd omkijken. Regel één.', 'Always look back. Rule one.']]));
      },

      // Nobody likes it. He goes on until they do. Not often: see RARE
      * zeszeven(w) {
        yield* tell(w, ['Hoe laat is het?', 'What time is it?'], 1.6);
        yield* sixSeven(w, 2);
        const others = free(w).slice(0, 3);
        yield* grumble(w, others, {
          mieles: [['Nee. Niet deze weer.', 'No. Not this one again.'], ['Ik glitch liever door de vloer.', 'I would rather glitch through the floor.']],
          bart: [['Ik ga naar huis.', 'I am going home.'], ['Waarom ben ik hier.', 'Why am I here.']],
          max: [['En ze zeggen dat ur dom is.', 'And they say ur is dumb.'], ['Die is zó niet grappig.', 'That is so not funny.']],
          pejoe: [['Dat is dertien. Klaar.', 'That is thirteen. Done.'], ['Ik programmeer daar een filter voor.', 'I will program a filter for that.']],
          rest: [['Hou op.', 'Stop it.'], ['Niet weer.', 'Not again.']],
        });
        if (!others.length) return yield* tell(w, ['Ik weet ook niet wat het betekent.', 'I do not know what it means either.']);
        say(w, ['Nog één keer dan.', 'One more time then.'], 1.6);
        yield* idle(w, 1.7);
        others.filter((one) => !one.act && one.going === 'walk').forEach((one, i) => begin(one, givesIn(one, i)));
        yield* sixSeven(w, 2);
        yield* tell(w, pick([['Zie je? Iedereen wordt er blij van.', 'See? It makes everybody happy.'], ['Uiteindelijk doet iedereen mee.', 'In the end everybody joins in.']]));
      },

      // One of them is the impostor. They vote, and it is always him
      * amogus(w) {
        yield* walkTo(w, clamp(w.x, width() * 0.25, width() * 0.75));
        yield* tell(w, pick([['Eén van ons is de impostor.', 'One of us is the impostor.'], ['Die prullenbak lijkt op een amogus.', 'That bin looks like an amogus.']]), 2.2);
        const small = put(SUS, 'friend-sus');
        const { dir } = w;
        say(w, ['AMOGUS!', 'AMOGUS!'], 1.8);
        yield* during(2.2, (t, time) => {
          small.style.transform = `translate(${w.x + dir * mix(40, 260, t)}px, ${-w.lane - Math.abs(Math.sin(time * 9)) * 7}px) rotate(${Math.sin(time * 9) * 7}deg)`;
          w.pose = { rightArm: -92, head: Math.sin(time * 9) * 6 };
        });
        small.remove();
        const others = free(w).slice(0, 3);
        yield* grumble(w, others, {
          mieles: [['Ik stem op jou.', 'I vote for you.'], ['Jij doet wel heel verdacht.', 'You are acting very sus.']],
          bart: [['Weg ermee.', 'Out with him.'], ['Ik stem. Nu.', 'I vote. Now.']],
          max: [['Die meme is uit 2020.', 'That meme is from 2020.'], ['Eruit.', 'Out.']],
          pejoe: [['Die zag ik al. Daar staat er nog een.', 'I saw that one already. There is another one.'], ['Ik heb een stemknop gemaakt. Hij lijkt op een amogus.', 'I made a vote button. It looks like an amogus.']],
          rest: [['Eruit.', 'Out.'], ['Ik was bij de elektra. Hij niet.', 'I was in electrical. He was not.']],
        });
        if (!others.length) return yield* tell(w, ['Ik ben alleen. Dus ik ben het.', 'I am alone. So it is me.']);
        // Out into space, and back, because there is gravity here
        const words = put('', 'friend-words friend-vote');
        const from = w.x;
        const high = Math.min(home.clientHeight * 0.62, 620);
        words.style.transform = `translate(${width() / 2}px, ${-Math.min(home.clientHeight * 0.42, 420)}px)`;
        const nameTag = w.person.name.trim();
        const text = [`${nameTag} was niet de impostor.`, `${nameTag} was not the impostor.`];
        others.filter((one) => !one.act && one.going === 'walk').forEach((one) => begin(one, laughing(one)));
        yield* during(4, (t, time) => {
          const typed = Math.ceil(Math.min(1, time / 2.2) * 40);
          words.innerHTML = both(text.map((one) => one.slice(0, typed)));
          w.lift = high * Math.sin(Math.min(1, t * 1.4) * Math.PI * 0.5);
          w.pose = { spin: time * 130, rightArm: 40, leftArm: -30, rightLeg: 18, leftLeg: -24 };
        });
        words.remove();
        yield* during(0.6, (t) => {
          w.x = from;
          w.lift = high * (1 - t * t);
          w.pose = { rightArm: 160, leftArm: -160 };
        });
        w.lift = 0;
        shake();
        yield* land(w);
        yield* tell(w, pick([['Ik zei toch dat ik het niet was.', 'I told you it was not me.'], ['Jullie lachten wel.', 'You did laugh, though.']]));
      },
    },
  };

  // The hands go up and down
  const weighing = (time) => { const up = Math.sin(time * 10) * 24; return { rightArm: -78 + up, leftArm: 78 + up, head: up * 0.3 }; };
  function* sixSeven(w, times) {
    for (let i = 0; i < times; i++) {
      for (const word of [['Zes...', 'Six...'], ['ZEVEN!', 'SEVEN!']]) {
        say(w, word, 0.7);
        yield* during(0.6, (t, time) => { w.pose = weighing(time + i); });
      }
    }
  }
  // One by one they say what they think of it
  function* grumble(w, others, lines) {
    for (const one of others) {
      if (one.act || !isInside(one)) continue;
      w.talk = 0;
      w.dir = Math.sign(one.x - w.x) || 1;
      say(one, pick(lines[idOf(one.person)] || lines.rest), 2);
      one.wait = others.length * 2.1 + 2; // they stay to complain
      yield* idle(w, 2.1);
    }
  }
  const grumpy = (time) => ({ rightArm: -46, leftArm: 40, head: 12 + Math.sin(time * 5) * 7, body: 3 });
  function* givesIn(w, i) {
    yield* during(1.4 + i * 0.9, (t, time) => { w.pose = grumpy(time); });
    say(w, pick([['Zes... nee! Oké, zeven.', 'Six... no! Okay, seven.'], ['Oké, die is best leuk.', 'Okay, it is quite fun.'], ['Nu zit het in mijn armen.', 'Now it is in my arms.'], ['ZEVEN! Sorry.', 'SEVEN! Sorry.']]), 2.4);
    yield* during(4.6 - i * 0.9, (t, time) => { w.pose = { ...weighing(time), y: -Math.abs(Math.sin(time * 10)) * 9 }; });
  }
  function* laughing(w) {
    yield* during(1.2, (t, time) => { w.pose = grumpy(time); });
    say(w, pick([['Hahaha!', 'Hahaha!'], ['Oké, dát is grappig.', 'Okay, THAT is funny.']]), 2.4);
    yield* during(3.4, (t, time) => { w.pose = { body: Math.sin(time * 14) * 3 - 5, head: -16 + Math.sin(time * 17) * 7, rightArm: -38, leftArm: -30 }; });
  }

  // ---------- Bart ----------
  // When Mielesgames breaks something, js/sloper.js has him. On his own he builds, and it always turns out beautiful
  const BLOCKS = { r: '#b0413e', w: '#e9dcc0', b: '#6b4226', d: '#8a5a2b', g: '#9fd8ea', G: '#4c9a3f', f: '#ffd94a', p: '#f29ac0', q: '#ffc9de', t: '#5a3a22', s: '#8d8f99', y: '#ffe27a' };
  const BUILDS = [
    { name: ['Een huisje.', 'A little house.'], rows: ['.....rrr.....', '....rrrrr....', '...rrrrrrr...', '..rrrrrrrrr..', '.rrrrrrrrrrr.', '..bwwwwwwwb..', '..bwgwwwgwb..', '..bwgwdwgwb..', '..bwwwdwwwb..', 'fGbwwwdwwwbGf'] },
    { name: ['Een kersenboom.', 'A cherry tree.'], rows: ['....ppqpp....', '..ppqppppqp..', '.pqpppqppppp.', '.ppppqpppqpp.', '..pppptppqp..', '....p.t.p....', '......t......', '.....tt......', '.....tt......', '.GfGGttGGfGG.'] },
    { name: ['Een vuurtoren.', 'A lighthouse.'], rows: ['.....rrr.....', '....ryyyr....', '.....yyy.....', '....sssss....', '.....www.....', '.....rrr.....', '.....www.....', '.....rrr.....', '.....wdw.....', '.GGsswdwssGG.'] },
  ];
  // What Bart draws on the wall with chalk: lines in a box, drawn one after another. The fill comes when it is finished
  const CHALK = {
    amogus: { box: [100, 120], size: [120, 144], lines: ['M28 40C28 4 86 4 86 40V112H64V92H50V112H28Z', 'M28 46H14V88H28', 'M52 26H88C98 26 98 48 88 48H52C42 48 42 26 52 26Z'], fill: '#d8433b' },
    deur: { box: [100, 160], size: [128, 205], lines: ['M8 158L10 6L92 4L93 158Z', 'M22 22L78 20L77 66L23 68Z', 'M23 86L77 84L78 142L22 143Z', 'M82 88A5 5 0 1 0 82.1 88'], fill: '#8a5a2b' },
    ladder: { box: [60, 300], size: [84, 420], lines: ['M12 298L15 4', 'M48 298L45 3', ...Array.from({ length: 11 }, (one, i) => `M13 ${278 - i * 26}L47 ${274 - i * 26 + (i % 3) * 4}`)], fill: 'none' },
    koekje: { box: [100, 100], size: [120, 120], lines: ['M50 6C80 4 96 26 94 52C92 80 72 95 48 94C20 93 5 74 6 48C7 24 24 8 50 6Z', 'M34 34A5 5 0 1 0 34.1 34', 'M64 28A5 5 0 1 0 64.1 28', 'M54 56A5 5 0 1 0 54.1 56', 'M30 66A5 5 0 1 0 30.1 66', 'M72 66A5 5 0 1 0 72.1 66'], fill: '#c98a4b' },
    kat: { box: [130, 90], size: [156, 108], lines: ['M22 40L20 12L34 24H52L66 12L64 42C64 58 22 58 22 40Z', 'M60 48C80 40 104 44 108 62V86H98V72H64V86H54V56', 'M108 60C124 56 124 34 116 26', 'M34 36V38', 'M52 36V38', 'M40 45L43 48L46 45', 'M30 46L14 42', 'M30 50L14 52'], fill: '#e08a3c' },
  };
  if (window.Krijt) window.Krijt.CHALK = CHALK; // js/krijt-echt.js
  const WALL = 74; // where the wall begins, above the street
  // He draws it next to him, on the wall of the building. Gives the drawing, with its place on the street
  function* sketch(w, kind) {
    const { box, size: [wide, tall], lines, fill } = CHALK[kind];
    const scale = size() / 0.75;
    const wall = building.getBoundingClientRect();
    const ground = road.getBoundingClientRect();
    const [left, right] = [wall.left - ground.left, wall.right - ground.left].map((one) => clamp(one, 0, width()));
    const entrance = building.querySelector('.door').getBoundingClientRect();
    const door = (entrance.left + entrance.right) / 2 - ground.left;
    const half = (wide * scale) / 2;
    const bench = building.querySelector('.sans').getBoundingClientRect();
    let x = clamp(w.x, left + half + 20, Math.min(right, bench.left - ground.left) - half - 20); // and not on Sans
    if (width() > 700 && Math.abs(x - door) < 128 + half) x = door + (x < door ? -1 : 1) * (138 + half); // not on the real door
    const side = x - half - 60 > 40 ? -1 : 1; // on which side he stands
    for (const old of [...window.Sporen.list]) if (old.isWall && Math.abs(old.x - x) < half + 90) window.Sporen.drop(old); // over the old one
    yield* walkTo(w, x + side * (half + 44));
    w.dir = -side;
    yield* tell(w, pick([['Deze muur is nog leeg.', 'This wall is still empty.'], ['Ik heb stoepkrijt gevonden.', 'I found some chalk.'], ['Hier mist iets.', 'Something is missing here.']]), 1.8);
    const el = put(`<svg viewBox="0 0 ${box.join(' ')}">${lines.map((d) => `<path d="${d}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>`).join('')}</svg>`, 'friend-chalk');
    Object.assign(el.style, { width: `${wide * scale}px`, height: `${tall * scale}px` });
    const at = (px, up, turn = 0) => { el.style.transform = `translate(${px}px, ${-up}px) translate(-50%, 0) rotate(${turn}deg)`; };
    at(x, WALL);
    const paths = [...el.querySelectorAll('path')];
    yield* during(1.2 + paths.length * 0.32, (t, time) => {
      paths.forEach((path, i) => path.setAttribute('stroke-dashoffset', 1 - clamp(t * paths.length - i, 0, 1)));
      w.pose = { rightArm: -110 + Math.sin(time * 17) * 22 - (kind === 'ladder' ? 40 * t : 0), leftArm: -8, head: -6 };
    });
    paths[0].style.fill = fill;
    if (kind === 'amogus') paths[2].style.fill = '#bfe8f5';
    const real = window.Krijt?.add({ kind, el, x, high: tall * scale }); // player 1 can use it
    return { el, x, at, high: tall * scale, remove() {
      if (real) window.Krijt.drop(real);
      el.classList.add('is-gone');
      setTimeout(() => el.remove(), 900);
    } };
  }
  // It stays on the wall for a while, for people who come by later: js/sporen.js
  const CHALK_NAMES = { amogus: ['een astronaut', 'an astronaut'], deur: ['een deur', 'a door'], ladder: ['een ladder', 'a ladder'], koekje: ['een koekje', 'a biscuit'], kat: ['een kat', 'a cat'] };
  const leave = (art, kind) => window.Sporen.leave({ tag: `krijt-${kind}`, name: CHALK_NAMES[kind], isWall: true, x: art.x, remove: art.remove }, walkers);
  const real = (art) => (window.KrijtEcht?.now && window.Krijt.list.find((one) => one.el === art.el)) || null;
  // Somebody to react to it, best one of ids. Nobody there? Then the first of them comes to have a look
  function* audience(w, ids) {
    const find = () => {
      const others = free(w).filter((one) => !stunts?.isWanted(one.person));
      return ids.map((id) => others.find((one) => idOf(one.person) === id)).find(Boolean) || others[0];
    };
    let one = find();
    if (!one && !walkers.some((other) => idOf(other.person) === ids[0])) invite(ids[0], w.x < width() / 2 ? 'right' : 'left');
    for (let time = 0; !one && time < 11; time += yield) {
      w.pose = Avatar.move(w.person.avatar, 'idle', time / 2.6);
      one = find();
    }
    if (one) {
      one.plan = null;
      begin(one, stealing(one, 60));
      yield* during(0.1, () => {}); // he listens now
    }
    return one;
  }
  function* send(w, one, x) {
    one.goal = x;
    for (let time = 0; one.goal !== null && time < 14; time += yield) w.pose = Avatar.move(w.person.avatar, 'idle', time / 2.6);
  }
  // From the street to the wall (1 is inside), and back
  function* stepBack(w, one, from, to, seconds) {
    yield* during(seconds, (t, time) => {
      one.deep = mix(from, to, t);
      w.pose = Avatar.move(w.person.avatar, 'idle', time / 2.6);
    });
  }

  const bart = {
    id: 'bart',
    names: ['bartjebro', 'mcgibble'],
    lines: [['Ik bouw even iets.', 'Let me build something.']],
    replies: {
      tekenen: [['Kun je mij ook tekenen? Met spieren?', 'Can you draw me too? With muscles?'], ['Ik kan alleen een poppetje met streepjes.', 'I can only do stick figures.']],
      bouwen: [['Wauw. Hoe doe je dat toch?', 'Wow. How do you do that?'], ['Die is mooier dan mijn huis.', 'That one is nicer than my house.'], ['Mag ik erin wonen?', 'Can I live in it?']],
    },
    acts: {
      // In real life he is the one who designed Super Gerit. Here he draws him again, and it is so good that it walks away
      * tekenen(w) {
        yield* walkTo(w, clamp(w.x, 160, width() - 160));
        yield* tell(w, pick([['Even iemand tekenen.', 'Let me draw somebody.'], ['Niet bewegen. Oh, er staat niemand.', 'Do not move. Oh, there is nobody.']]), 2);
        const box = put('<canvas width="300" height="300"></canvas>', 'friend-paper');
        box.style.transform = `translate(${w.x}px, ${-above(w)}px) rotate(var(--turn, 0deg))`;
        const ctx = box.firstChild.getContext('2d');
        let picture = null;
        Avatar.draw(gerit.avatar, { scale: 1.45, margin: 20 }).then((canvas) => { picture = canvas; }).catch(() => {});
        // Strokes of the pencil, from top to bottom. The drawing is only there where he has been
        const strokes = document.createElement('canvas');
        strokes.width = strokes.height = 300;
        const pencil = strokes.getContext('2d');
        pencil.lineWidth = 26;
        pencil.lineCap = 'round';
        let [px, py] = [40, 20];
        yield* during(6, (t, time) => {
          const [x, y] = [150 + Math.sin(time * 11) * 135, 10 + 285 * t];
          pencil.beginPath();
          pencil.moveTo(px, py);
          pencil.lineTo(x, y);
          pencil.stroke();
          [px, py] = [x, y];
          if (picture) {
            ctx.globalCompositeOperation = 'copy';
            ctx.drawImage(strokes, 0, 0);
            ctx.globalCompositeOperation = 'source-in';
            ctx.drawImage(picture, 150 - picture.width / 2, 285 - picture.height + 40);
          }
          w.pose = { rightArm: -150 + Math.sin(time * 11) * 16, leftArm: -6, head: -12 };
        });
        yield* tell(w, ['Super Gerit. Die heb ik bedacht.', 'Super Gerit. I came up with him.'], 2.4);
        const here = walkers.find((one) => idOf(one.person) === 'gerit');
        if (here) {
          if (!here.act) {
            say(here, pick([['Hé! Dat ben ik!', 'Hey! That is me!'], ['Mooi. Er mist alleen een koekje.', 'Nice. It only needs a biscuit.']]), 2.6);
            here.wait = 2.8;
          }
          yield* idle(w, 2.6);
        } else {
          yield* during(0.9, (t, time) => { // the paper moves
            box.style.setProperty('--turn', `${snap(time, 0.06) * 5 * t}deg`);
            w.pose = { head: -14 };
          });
          const side = w.x < width() / 2 ? 1 : -1;
          let isBorn = false;
          add(own.find((person) => idOf(person) === 'gerit') || { avatar: gerit.avatar, name: 'Super Gerit', lines: gerit.lines }, w.x + side * 150).then((baby) => {
            isBorn = true;
            Object.assign(baby, { dir: side, visits: false });
            const high = above(w) - baby.lane + 10;
            begin(baby, (function* () { // out of the paper, onto the street
              yield* during(0.6, (t) => {
                baby.x = w.x + side * 150 * t;
                baby.lift = high * (1 - t * t);
                baby.pose = { spin: 360 * t };
              });
              baby.lift = 0;
              shake();
              yield* land(baby);
              yield* tell(baby, pick([['Super. Waar zijn de koekjes?', 'Super. Where are the biscuits?'], ['Ik leef! Heb je een koekje?', 'I am alive! Do you have a biscuit?']]), 2.6);
            })());
          }).catch(() => {}); // on his way already
          for (let time = 0; !isBorn && time < 2; time += yield) w.pose = { head: -14 };
          if (isBorn) {
            ctx.clearRect(0, 0, 300, 300); // an empty sheet
            box.style.removeProperty('--turn');
            yield* during(4.4, () => { w.pose = { head: -8 }; }); // first the new one has something to say
            yield* tell(w, pick([['Dat gebeurt nou altijd.', 'That happens every time.'], ['Hij is wel heel goed gelukt.', 'He turned out a little too well.']]), 2.4);
          }
        }
        box.remove();
      },

      // Chalk on the wall. Pejoe sees what it is from the other side of the street
      * amogus(w) {
        const art = yield* sketch(w, 'amogus');
        yield* tell(w, ['Een astronaut. Met een rugzak.', 'An astronaut. With a backpack.'], 2);
        const fan = yield* audience(w, ['pejoe', 'tomsom']);
        if (fan) {
          yield* send(w, fan, clamp(art.x + (art.x < w.x ? -1 : 1) * 95, 45, width() - 45));
          fan.dir = Math.sign(art.x - fan.x) || 1;
          const isFan = ['pejoe', 'tomsom'].includes(idOf(fan.person));
          if (isFan) {
            fan.order = (time) => ({ rightArm: -95 + Math.sin(time * 20) * 8, leftArm: -150, y: -Math.abs(Math.sin(time * 9)) * 18 });
            say(fan, idOf(fan.person) === 'pejoe' ? ['AMOGUS! Ik zei het toch! OVERAL!', 'AMOGUS! I told you! EVERYWHERE!'] : ['AMOGUS! Hij snapt het!', 'AMOGUS! He gets it!'], 2.8);
          } else say(fan, ['Leuk mannetje.', 'Nice little man.'], 2.8);
          yield* idle(w, 2.9);
          yield* tell(w, ['Het is een astronaut.', 'It is an astronaut.'], 2);
          say(fan, isFan ? ['Dat is precies wat de impostor zou zeggen.', 'That is exactly what the impostor would say.'] : ['Een beetje sus wel.', 'A bit sus, though.'], 2.6);
          yield* idle(w, 2.6);
          fan.isDone = true;
        } else yield* tell(w, ['Niemand? Jammer.', 'Nobody? Pity.'], 2);
        leave(art, 'amogus');
      },

      // It looks so real that somebody wants to go in
      * deur(w) {
        const art = yield* sketch(w, 'deur');
        yield* tell(w, ['Lijkt net echt.', 'Looks almost real.'], 1.8);
        const guest = yield* audience(w, ['tomsom', 'max', 'mieles', 'gerit', 'pejoe']);
        if (!guest) {
          yield* tell(w, ['Ik ben te goed. Ik wilde zelf naar binnen.', 'I am too good. I wanted to go in myself.'], 2.6);
          const own = real(art);
          if (own && Math.random() < 0.5) {
            yield* walkTo(w, art.x);
            yield* window.KrijtEcht.now.door(w, own, ['voordeur', 'klein']);
            yield* tell(w, ['Ik ga voortaan alleen nog fietsen tekenen.', 'From now on I will only draw bicycles.'], 2.4);
          }
          leave(art, 'deur');
          return;
        }
        const id = idOf(guest.person);
        yield* send(w, guest, art.x);
        say(guest, id === 'tomsom' ? ['Deur 101. Die kende ik nog niet.', 'Door 101. That one is new.'] : ['Hé, een deur.', 'Hey, a door.'], 1.6);
        yield* idle(w, 1.6);
        guest.order = (time) => walking(guest, time);
        if (id === 'mieles') { // for him it does work
          yield* stepBack(w, guest, 0, 1, 1.1);
          yield* tell(w, ['Dat was een tekening.', 'That was a drawing.'], 2);
          const real = building.querySelector('.door').getBoundingClientRect();
          guest.x = (real.left + real.right) / 2 - road.getBoundingClientRect().left;
          yield* stepBack(w, guest, 1, 0, 1.1);
          guest.deep = 0;
          guest.order = null;
          w.dir = Math.sign(guest.x - w.x) || 1;
          say(guest, ['Hij klemt een beetje.', 'It sticks a little.'], 2.4);
          yield* idle(w, 2.5);
          yield* tell(w, ['...', '...'], 1.6);
        } else if (real(art) && Math.random() < 0.3) { // for once it is a door
          for (const steps = window.KrijtEcht.now.guest(guest, real(art)); !steps.next(yield).done;) w.pose = { head: -4, rightArm: 8, leftArm: -8 };
          say(guest, pick([['Leuk huis. Weinig meubels.', 'Nice house. Not much furniture.'], ['Je zon lekt.', 'Your sun is leaking.'], ['Er woont daar een poppetje. Hij wil vingers.', 'A stick figure lives in there. He wants fingers.']]), 2.6);
          yield* idle(w, 2.7);
          yield* tell(w, ['Ik heb daar helemaal niks achter getekend.', 'I did not draw anything behind it.'], 2.4);
          yield* tell(w, ['Waar bén je geweest?', 'Where HAVE you been?'], 1.8);
        } else {
          yield* stepBack(w, guest, 0, 0.45, 0.6);
          shake();
          const words = put('BONK', 'friend-words');
          words.style.transform = `translate(${art.x}px, ${-WALL - art.high - 10}px)`;
          let fell = 0;
          guest.order = () => pose('death', 'omvallen', Math.min(1, fell / 0.7));
          yield* during(1.7, (t, time) => {
            fell = time;
            guest.deep = 0.45 * Math.max(0, 1 - time / 0.3);
            w.pose = { head: 8 };
          });
          words.remove();
          guest.deep = 0;
          guest.order = null;
          const LINES = {
            tomsom: ['Deur 101 was nep. Dat doet het spel ook.', 'Door 101 was fake. The game does that too.'],
            max: ['Au. Ur.', 'Ouch. Ur.'],
            gerit: ['Ik wilde kloppen. Maar ja. Handen.', 'I wanted to knock. But, well. Hands.'],
            pejoe: ['Geen deurklink-event. Slordig. UwU', 'No doorknob event. Sloppy. UwU'],
          };
          say(guest, LINES[id] || ['Wie zet daar nou een muur achter?', 'Who puts a wall behind that?'], 2.8);
          yield* idle(w, 2.9);
          yield* tell(w, pick([['Dank je. Dat is een compliment.', 'Thank you. I take that as a compliment.'], ['Ik zet er wel een bordje bij.', 'I will add a sign.']]), 2.4);
        }
        guest.isDone = true;
        leave(art, 'deur');
      },

      // Where there is a ladder, somebody climbs it. Nobody knows why
      * ladder(w) {
        const art = yield* sketch(w, 'ladder');
        const climber = yield* audience(w, ['max', 'mieles', 'tomsom', 'gerit', 'pejoe']);
        if (!climber) {
          yield* tell(w, ['Niet op klimmen. Oh, er is niemand.', 'Do not climb it. Oh, there is nobody.'], 2.2);
          leave(art, 'ladder');
          return;
        }
        yield* send(w, climber, art.x);
        climber.order = (time) => ({ rightArm: 160 + Math.sin(time * 9) * 16, leftArm: -160 + Math.sin(time * 9) * 16, rightLeg: Math.sin(time * 9) * 20, leftLeg: -Math.sin(time * 9) * 20, body: Math.sin(time * 9) * 3 });
        const top = WALL + art.high - climber.lane - 150 * size();
        yield* during(3.2, (t) => {
          climber.lift = top * (Math.floor(t * 11) / 11);
          w.pose = { head: -14 * t };
        });
        climber.lift = top;
        climber.order = () => ({ rightArm: 40, leftArm: -40 });
        yield* tell(w, ['Waarom klim je daarop?', 'Why are you climbing that?'], 2);
        say(climber, idOf(climber.person) === 'gerit' ? ['Er was een ladder. Kijk, zonder handen.', 'There was a ladder. Look, no hands.'] : ['Er was een ladder.', 'There was a ladder.'], 2.2);
        yield* idle(w, 2.3);
        yield* tell(w, ['Dat is krijt.', 'That is chalk.'], 1.5);
        climber.talk = 0;
        art.remove();
        climber.order = () => ({ rightArm: 20, leftArm: -20, head: 14 }); // looks down first
        say(climber, ['Oh.', 'Oh.'], 1);
        yield* during(1, () => { w.pose = { head: -14 }; });
        climber.order = (time) => ({ rightArm: 160 + snap(time, 0.05) * 14, leftArm: -160 + snap(time, 0.05, 1) * 14 });
        yield* during(0.55, (t) => { climber.lift = top * (1 - t * t); });
        climber.lift = 0;
        shake();
        climber.order = (time) => pose('death', 'pannenkoek', Math.min(1, 0.3 + time));
        yield* idle(w, 1.3);
        climber.order = null;
        say(climber, pick([['Toch leuk uitzicht.', 'Nice view, though.'], ['Teken er nog een.', 'Draw another one.']]), 2.2);
        yield* idle(w, 2.3);
        climber.isDone = true;
      },

      // Art is safe from everybody except one
      * koekje(w) {
        const art = yield* sketch(w, 'koekje');
        yield* tell(w, ['Een stilleven. Met koekje.', 'A still life. With a biscuit.'], 2);
        const eater = yield* audience(w, ['gerit']);
        if (eater && idOf(eater.person) === 'gerit') {
          say(eater, ['KOEKJE?', 'BISCUIT?'], 1.6);
          yield* send(w, eater, art.x);
          yield* stepBack(w, eater, 0, 0.3, 0.3);
          eater.order = (time) => ({ head: Math.sin(time * 25) * 8, body: Math.sin(time * 12) * 3 });
          yield* during(1.8, (t) => { art.el.style.clipPath = `inset(0 0 0 ${Math.ceil(t * 4) * 25}%)`; });
          art.el.remove();
          yield* stepBack(w, eater, 0.3, 0, 0.3);
          eater.order = null;
          eater.deep = 0;
          say(eater, pick([['Smaakt naar baksteen. Nog een.', 'Tastes like brick. Another one.'], ['Beetje droog. Wel een koekje.', 'A bit dry. Still a biscuit.']]), 2.6);
          yield* idle(w, 2.7);
          yield* tell(w, ['Dat was kunst.', 'That was art.'], 2.2);
        } else {
          if (eater) say(eater, ['Laat Gerit dit niet zien.', 'Do not let Gerit see this.'], 2.4);
          yield* idle(w, 2.5);
          leave(art, 'koekje');
        }
        if (eater) eater.isDone = true;
      },

      // Drawn too well
      * kat(w) {
        const art = yield* sketch(w, 'kat');
        yield* tell(w, ['Wat een lieve kat.', 'What a sweet cat.'], 1.8);
        yield* during(0.8, (t, time) => { art.at(art.x, WALL, snap(time, 0.07) * 4); });
        const words = put(both(['Miauw.', 'Meow.']), 'friend-words');
        words.style.transform = `translate(${art.x}px, ${-WALL - art.high - 10}px)`;
        yield* idle(w, 1.2);
        words.remove();
        if (Math.random() < 0.5) { // it is too comfortable there. Somebody else takes it home: js/krijt-echt.js
          art.at(art.x, WALL);
          yield* tell(w, ['Hij blijft zitten. Eindelijk eentje.', 'It stays. Finally, one that does.'], 2.2);
          leave(art, 'kat');
          return;
        }
        say(w, ['Hé. HÉ. Blijf op de muur!', 'Hey. HEY. Stay on the wall!'], 2.4);
        yield* during(2.6, (t, time) => { // the drawing looks to the left, so that is where it goes
          const run = (art.x + 180) * t * t;
          art.at(art.x - run, mix(WALL, w.lane, Math.min(1, t * 3)) + Math.abs(Math.sin(time * 13)) * 24, Math.sin(time * 13) * 8);
          w.dir = art.x - run < w.x ? -1 : 1;
          w.pose = { rightArm: -96, leftArm: -90, head: -4 };
        });
        art.el.remove();
        yield* tell(w, pick([['Al mijn tekeningen lopen weg.', 'All my drawings walk away.'], ['Volgende keer teken ik een riem.', 'Next time I will draw a leash.']]), 2.4);
      },

      * bouwen(w) {
        const { dir } = w;
        const block = size() > 0.7 ? 16 : 12;
        const room = 13 * block * 0.5 + 60;
        yield* walkTo(w, clamp(w.x, dir > 0 ? 60 : 2 * room, dir > 0 ? width() - 2 * room : width() - 60));
        w.dir = dir;
        yield* tell(w, pick([['Hier kan wel iets moois staan.', 'Something nice could go here.'], ['Even bouwen. Vijf minuutjes.', 'Let me build. Five minutes.']]), 2);
        const { name, rows } = pick(BUILDS);
        const box = put('<canvas></canvas>', 'friend-build');
        const canvas = box.firstChild;
        const ctx = canvas.getContext('2d');
        canvas.width = 13 * 8;
        canvas.height = 10 * 8;
        canvas.style.width = `${13 * block}px`;
        box.style.transform = `translate(${w.x + dir * room}px, ${-w.lane}px)`;
        const place = (x, y) => { // a block, with light from above
          ctx.fillStyle = BLOCKS[rows[y][x]];
          ctx.fillRect(x * 8, y * 8, 8, 8);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
          ctx.fillRect(x * 8, y * 8, 8, 1);
          ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
          ctx.fillRect(x * 8, y * 8 + 7, 8, 1);
          ctx.fillRect(x * 8 + 7, y * 8, 1, 8);
        };
        const cells = [];
        for (let y = 9; y >= 0; y--) for (let x = 0; x < 13; x++) if (rows[y][x] !== '.') cells.push([x, y]);
        let done = 0;
        yield* during(6.5, (t, time) => {
          while (done < cells.length * t) place(...cells[done++]);
          w.pose = { rightArm: -80 - Math.abs(Math.sin(time * 13)) * 34 - 30 * t, leftArm: -8, head: -10 * t, body: 3 };
        });
        yield* tell(w, name, 2);
        const breaker = free(w).find((one) => idOf(one.person) === 'mieles');
        if (breaker) { // that had to happen
          const [x, y] = pick(cells.filter((cell) => cell[1] > 4 && cell[1] < 9));
          ctx.clearRect(x * 8, y * 8, 8, 8);
          say(breaker, pick([['Ik raakte maar één blokje aan. :3', 'I only touched one block. :3'], ['Mooi! Mag ik hem testen?', 'Beautiful! Can I test it?']]), 2.4);
          breaker.wait = 7;
          yield* idle(w, 2.4);
          yield* tell(w, pick([['Afblijven.', 'Hands off.'], ['Geef dat blokje terug.', 'Give that block back.']]), 2);
          yield* during(0.5, (t) => { w.pose = { rightArm: -110 * Math.sin(t * Math.PI) }; });
          place(x, y);
          yield* tell(w, ['Zo. Weer mooi.', 'There. Beautiful again.'], 2);
        } else {
          yield* during(2.4, (t, time) => { w.pose = Avatar.move(w.person.avatar, 'idle', time / 2.6); }); // just looking at it
        }
        window.Sporen.leave({ tag: 'bouwwerk', name: [name[0].replace('.', '').toLowerCase(), name[1].replace('.', '').toLowerCase()], isWall: true, x: w.x + dir * room, remove() {
          box.classList.add('is-gone');
          setTimeout(() => box.remove(), 1000);
        } }, walkers);
      },
    },
  };

  // ---------- Super Gerit ----------
  // He loves biscuits, and his hands never leave his pockets. So the biscuit goes on his head, and somebody can steal it: a
  // person on the street, or the visitor with a click
  const MOUTH = 131; // above his feet, in avatar units
  const HAIR = 190;
  const POCKET = 57;
  function bake() {
    const el = put('<button type="button" tabindex="-1">🍪</button>', 'friend-egg friend-cookie');
    const cookie = {
      el, isLoose: false, isStolen: false, x: 0, up: 0,
      at(x, up, turn = 0, scale = 1) {
        Object.assign(cookie, { x, up });
        el.style.transform = `translate(${x}px, ${-up}px) rotate(${turn}deg) scale(${scale})`;
      },
    };
    el.firstChild.addEventListener('click', (event) => { if (cookie.isLoose) Object.assign(cookie, { isStolen: true, hand: [event.clientX, event.clientY] }); });
    return cookie;
  }
  // In an arc to a place that can move
  function* toss(cookie, seconds, high, to, draw = () => {}) {
    const from = [cookie.x, cookie.up];
    yield* during(seconds, (t, time) => {
      const [x, up] = to();
      draw(t, time);
      cookie.at(mix(from[0], x, t), mix(from[1], up, t) + high * 4 * t * (1 - t), 360 * t);
    });
  }
  const onHead = (w, tilt = 0) => [w.x + w.dir * tilt * 1.6, w.lane + HAIR * size() * w.scale];
  function* serve(w) {
    const cookie = bake();
    cookie.at(w.x - w.dir * 28 * size(), w.lane + POCKET * size());
    yield* toss(cookie, 0.7, 70, () => onHead(w), (t) => { w.pose = { body: Math.sin(t * Math.PI) * -7, y: -Math.sin(t * Math.PI) * 10 }; });
    return cookie;
  }
  function* balance(w, cookie, seconds) {
    for (let time = 0; time < seconds && !cookie.isStolen; time += yield) {
      const tilt = Math.sin(time * 3) * 6;
      w.pose = { head: tilt, rightLeg: tilt * 0.6, leftLeg: -tilt * 0.6 };
      const [x, up] = onHead(w, tilt);
      cookie.at(x, up, tilt);
    }
  }
  function* eat(w, cookie) {
    cookie.isLoose = false;
    const mouth = () => [w.x + w.dir * 4, w.lane + MOUTH * size() * w.scale - 12];
    yield* toss(cookie, 0.6, 60, mouth, () => { w.pose = { head: -10 }; });
    yield* during(1.5, (t, time) => { // three bites
      const [x, up] = mouth();
      cookie.at(x, up, 0, Math.max(0.01, 1 - Math.ceil(t * 3) / 3));
      w.pose = { head: Math.sin(time * 25) * 4, high: 1 + Math.sin(time * 25) * 0.015 };
    });
    cookie.el.remove();
  }
  const raging = (time) => ({ x: snap(time, 0.04) * 4, head: snap(time, 0.05, 1) * 9, rightArm: 90, leftArm: -90, rightLeg: -Math.max(0, Math.sin(time * 16)) * 34, leftLeg: Math.max(0, -Math.sin(time * 16)) * 34 });
  // First very quiet. Then not
  function* furious(w, lines) {
    w.talk = 0;
    yield* during(1.1, () => { w.pose = { head: 0 }; });
    say(w, ['...', '...'], 0.9);
    yield* during(1, () => { w.pose = { head: 6 }; });
    w.el.classList.add('is-furious');
    for (const line of lines) {
      shake();
      say(w, line, 1.9);
      yield* during(1.9, (t, time) => {
        w.scale = Math.min(1.18, w.scale + 0.01);
        w.pose = raging(time);
      });
    }
  }
  function calm(w) {
    w.scale = 1;
    w.el.classList.remove('is-furious');
  }
  const RAGE = [
    [['WIE.', 'WHO.'], ['HEEFT.', 'TOOK.'], ['MIJN KOEKJE.', 'MY BISCUIT.']],
    [['DAT WAS MIJN KOEKJE.', 'THAT WAS MY BISCUIT.'], ['MIJN. KOEKJE.', 'MY. BISCUIT.']],
  ];
  const LOOT = {
    mieles: [['Ik wilde alleen testen of het kon. :3', 'I only wanted to test if it was possible. :3']],
    bart: [['Bouwen maakt hongerig.', 'Building makes you hungry.']],
    max: [['Dit is loot. Voor de quota.', 'This is loot. For the quota.']],
    pejoe: [['Er stond: cookies accepteren? Ja dus.', 'It said: accept cookies? So yes.']],
    tomsom: [['Die stukjes chocola vormen een amogus.', 'Those chocolate chips look like an amogus.']],
    rest: [['Het is maar één koekje.', 'It is just one biscuit.'], ['Lag dit hier gewoon?', 'Was this just lying here?']],
  };
  // The thief goes where Gerit's act sends him: goal is a place, order is a pose
  function* stealing(b, most = 45) {
    const { dir } = b;
    Object.assign(b, { goal: null, order: null, isDone: false });
    for (let time = 0; !b.isDone && time < most; time += yield) {
      if (b.goal !== null) {
        yield* walkTo(b, b.goal, 170);
        b.goal = null;
      }
      b.pose = b.order ? b.order(time) : Avatar.move(b.person.avatar, 'idle', time / 2.6);
    }
    Object.assign(b, { dir, order: null });
  }

  // Stealing a biscuit is a serious crime. His hands are in his pockets, so the gun lies on his head. It shoots a cork
  const RIFLE = '<svg viewBox="0 0 120 30" aria-hidden="true"><path fill="#7a4a24" stroke="#000" stroke-width="3" stroke-linejoin="round" d="M3 10l34-4h22v11H44l-6 4-32 6z"/><path fill="none" stroke="#000" stroke-width="3" d="M42 18c0 9 12 9 12 0"/><path fill="#59606b" stroke="#000" stroke-width="3" d="M56 5h52v9H56z"/><path fill="#d9a867" stroke="#000" stroke-width="3" d="M108 4h9v11h-9z"/></svg>';
  function* shoot(w, target, count, aimed) {
    const gun = put(RIFLE, 'friend-rifle');
    const wide = 150 * size();
    gun.style.width = `${wide}px`;
    const from = () => onHead(w);
    const aim = (scale = 1, back = 0) => {
      const [gx, gup] = from();
      const [x, up] = target();
      const angle = Math.atan2(up - gup, x - gx);
      gun.style.transform = `translate(${gx - Math.cos(angle) * back}px, ${-gup + Math.sin(angle) * back}px) translate(-50%, 50%) rotate(${-angle}rad) scale(${scale}, ${Math.cos(angle) < 0 ? -scale : scale})`;
      return angle;
    };
    yield* during(0.35, (t) => {
      w.pose = { y: -Math.sin(t * Math.PI) * 14 };
      aim(Math.max(0.01, t));
    });
    for (const line of count) {
      say(w, line, 1);
      yield* during(1, (t, time) => {
        w.pose = { head: snap(time, 0.06) * 2 };
        aim();
        aimed?.();
      });
    }
    const angle = aim();
    const [gx, gup] = from();
    const start = [gx + Math.cos(angle) * wide * 0.5, gup + Math.sin(angle) * wide * 0.5];
    const end = target();
    const cork = put('', 'friend-cork');
    const words = put('PLOP', 'friend-words');
    words.style.transform = `translate(${start[0]}px, ${-start[1] - 34}px)`;
    yield* during(0.28, (t) => {
      cork.style.transform = `translate(${mix(start[0], end[0], t)}px, ${-mix(start[1], end[1], t)}px) rotate(${t * 500}deg)`;
      aim(1, 16 * (1 - t));
      w.pose = { body: -8 * (1 - t) };
    });
    shake();
    // It bounces off, and rolls away
    const roll = Math.sign(end[0] - start[0]) || 1;
    const falling = (t) => { cork.style.transform = `translate(${end[0] - roll * 60 * t}px, ${-mix(end[1], w.lane + 6, t * t)}px) rotate(${-t * 700}deg)`; };
    return { falling, clear() { for (const el of [gun, cork, words]) el.remove(); } };
  }

  const gerit = {
    id: 'gerit',
    names: ['super gerit', 'supergerit', 'gerit'],
    avatar: { skin: '#efe4b0', parts: Object.fromEntries(Object.keys(Avatar.PARTS).map((part) => [part, { item: 'Super Gerit' }])) },
    lines: [
      ['Super.', 'Super.'],
      ['Ik ben Gerit. Die van super.', 'I am Gerit. The super one.'],
      ['Ik zwaai wel. In mijn zakken.', 'I am waving. In my pockets.'],
      ['Mijn superkracht? Die zit in mijn zakken.', 'My superpower? It is in my pockets.'],
      ['Kun jij die deur even opendoen? Ik heb mijn handen vol. Met zakken.', 'Could you get that door? My hands are full. Of pockets.'],
      ['Wat er in mijn zakken zit? Koekjes. En handen.', 'What is in my pockets? Biscuits. And hands.'],
      ['Deze site gebruikt geen cookies. Ik wel. Veel.', 'This site uses no cookies. I do. Many.'],
      ['Eén koekje per dag. Per zak. Per uur.', 'One biscuit a day. Per pocket. Per hour.'],
    ],
    replies: {
      koekje: [['Krijg ik er ook een? Nee? Oké.', 'Can I have one too? No? Okay.'], ['Hij at het zonder handen.', 'He ate it without hands.']],
      dief: [['Nooit aan zijn koekjes komen.', 'Never touch his biscuits.'], ['Ik heb niks gezien.', 'I saw nothing.']],
    },
    acts: {
      // A biscuit, without hands. Click on it and it is yours. That is not a good idea
      * koekje(w) {
        yield* walkTo(w, clamp(w.x, 140, width() - 140));
        yield* tell(w, pick([['Koekjestijd.', 'Biscuit time.'], ['Ik heb het verdiend.', 'I have earned this.']]), 1.8);
        const cookie = yield* serve(w);
        cookie.isLoose = true;
        say(w, pick([['Afblijven. Deze is van mij.', 'Hands off. This one is mine.'], ['Niet op klikken. Echt niet.', 'Do not click on it. Really.']]), 3);
        yield* balance(w, cookie, 5.5);
        if (!cookie.isStolen) {
          yield* eat(w, cookie);
          say(w, pick([['Mmm. Super.', 'Mmm. Super.'], ['Nog één dan. Morgen. Of straks.', 'One more then. Tomorrow. Or soon.']]), 2.4);
          yield* during(2.4, (t, time) => { w.pose = pose('win', 'juichen', time); });
          return;
        }
        yield* toss(cookie, 0.5, 40, () => [w.x, home.clientHeight + 60], () => { w.pose = { head: -14 }; });
        cookie.el.remove();
        // Where the mouse is now
        const hand = ({ clientX, clientY }) => { cookie.hand = [clientX, clientY]; };
        document.addEventListener('pointermove', hand);
        const target = () => {
          const ground = road.getBoundingClientRect();
          const [x, up] = [cookie.hand[0] - ground.left, ground.bottom - cookie.hand[1]];
          w.dir = Math.sign(x - w.x) || 1;
          return [x, up];
        };
        const isTouch = matchMedia('(pointer: coarse)').matches;
        yield* furious(w, [['JIJ.', 'YOU.'], isTouch ? ['JA, JIJ. MET DIE VINGER.', 'YES, YOU. WITH THAT FINGER.'] : ['JA, JIJ. MET DIE MUIS.', 'YES, YOU. WITH THAT MOUSE.']]);
        const shot = yield* shoot(w, target, [['DAT WAS MIJN KOEKJE.', 'THAT WAS MY BISCUIT.'], ['DRIE.', 'THREE.'], ['TWEE.', 'TWO.']]);
        document.removeEventListener('pointermove', hand);
        unlock('koekje');
        yield* during(0.9, (t) => {
          shot.falling(t);
          w.pose = { head: 0 };
        });
        shot.clear();
        calm(w);
        yield* tell(w, ['...', '...'], 1.4);
        yield* tell(w, pick([['Eén heb ik niet meer afgewacht.', 'I did not wait for one.'], ['Ik heb er nog één. In mijn andere zak.', 'I have another one. In my other pocket.'], ['Je had het ook kunnen vragen. Dan had ik nee gezegd.', 'You could have asked. I would have said no.']]), 3);
      },

      // Somebody on the street takes it. Nobody there? Then it is a mystery
      * dief(w) {
        yield* walkTo(w, clamp(w.x, width() * 0.3, width() * 0.7));
        yield* tell(w, pick([['Deze bewaar ik voor straks.', 'I am saving this one for later.'], ['Het laatste koekje. Het beste koekje.', 'The last biscuit. The best biscuit.']]), 2);
        const cookie = yield* serve(w);
        const thief = pick(free(w));
        if (!thief) {
          yield* balance(w, cookie, 1.6);
          yield* eat(w, cookie);
          yield* tell(w, ['Waar is mijn koekje?', 'Where is my biscuit?'], 1.8);
          yield* furious(w, pick(RAGE));
          calm(w);
          yield* tell(w, ['Oh. Ik had het zelf al op.', 'Oh. I ate it myself.'], 2.8);
          return;
        }
        begin(thief, stealing(thief));
        const side = thief.x < w.x ? -1 : 1;
        w.dir = -side; // he looks the other way
        yield* balance(w, cookie, 0.1);
        const arrive = function* (goal, draw) { // until the thief is there
          thief.goal = goal;
          for (let time = 0; thief.goal !== null && time < 9; time += yield) draw(time);
        };
        yield* arrive(w.x + side * 75, (time) => {
          const tilt = Math.sin(time * 3) * 6;
          w.pose = { head: tilt };
          cookie.at(...onHead(w, tilt), tilt);
        });
        thief.dir = -side;
        thief.order = () => ({ rightArm: -140 });
        const held = () => [thief.x + thief.dir * 52 * size(), thief.lane + 175 * size()];
        yield* toss(cookie, 0.45, 25, held);
        thief.order = null;
        // Away with it, to the side with the most room
        const away = clamp(w.x + side * 260, 70, width() - 70);
        yield* arrive(away, () => {
          cookie.at(...held());
          w.pose = { head: 0 };
        });
        thief.dir = -side;
        thief.order = () => ({ rightArm: -95 });
        cookie.at(...held());
        say(thief, pick(LOOT[idOf(thief.person)] || LOOT.rest), 2.6);
        yield* idle(w, 1.4);
        w.dir = side;
        thief.order = (time) => ({ rightArm: -95, head: snap(time, 0.06) * 4, x: snap(time, 0.05, 1) * 2 }); // oh no
        yield* furious(w, pick(RAGE));
        // Hands up. The biscuit too
        thief.order = (time) => ({ rightArm: 168 + snap(time, 0.06) * 4, leftArm: -168 + snap(time, 0.06, 1) * 4 });
        const top = () => [thief.x, thief.lane + 238 * size()];
        yield* toss(cookie, 0.3, 10, top, (t, time) => { w.pose = raging(time); });
        const face = () => [thief.x, thief.lane + 205 * size()];
        let isSorry = false;
        let time = 0;
        const shot = yield* shoot(w, face, [['GEEF. TERUG.', 'GIVE. IT. BACK.'], ['DRIE.', 'THREE.'], ['TWEE.', 'TWO.']], () => {
          time += 1;
          if (isSorry || time < 60) return;
          isSorry = true;
          say(thief, pick([['Oké! Oké! Sorry!', 'Okay! Okay! Sorry!'], ['Ik had nog niet gehapt! Bijna niet!', 'I had not taken a bite! Almost!']]), 1.8);
        });
        // The cork hits him, and he makes a lot of drama of it. The biscuit comes home
        let fell = 0;
        thief.order = () => pose('death', 'omvallen', Math.min(1, fell / 0.7));
        yield* toss(cookie, 0.9, 60, () => onHead(w), (t, at) => {
          fell = at;
          shot.falling(t);
          w.pose = { head: 0 };
        });
        shot.clear();
        calm(w);
        yield* eat(w, cookie);
        say(thief, pick([['Au. Oh. Het was een kurk.', 'Ouch. Oh. It was a cork.'], ['Zeg maar tegen mijn moeder... oh, ik leef nog.', 'Tell my mother... oh, I am still alive.']]), 2.6);
        yield* idle(w, 1.6);
        thief.order = null;
        yield* idle(w, 1);
        thief.talk = 0;
        yield* tell(w, pick([['Mmm. Weer super.', 'Mmm. Super again.'], ['Niks aan de hand. Fijne avond.', 'All is well. Have a nice evening.']]), 2.4);
        thief.isDone = true;
      },
    },
  };

  // For somebody who got the card
  function dance() {
    return function* (w) {
      yield* during(0.5, (t, time) => { w.pose = Avatar.move(w.person.avatar, 'idle', time / 2.6); });
      say(w, pick([['Oké dan.', 'Fine then.'], ['Staat dat echt op die kaart?', 'Does the card really say that?']]), 2);
      yield* during(3.4, (t, time) => { w.pose = pose('idle', 'dansen', time * 0.9); });
    };
  }

  // ---------- who does what, and when ----------
  const nameOf = (person) => (person.name || '').trim().toLowerCase();
  // There is only one real Super Gerit: the name alone is not enough, he has to look like it too
  const isReal = (id, { avatar }) => id !== 'gerit' || Object.values(avatar.parts).every((part) => part.item === 'Super Gerit');
  const who = (person) => PEOPLE.find((one) => one.names.includes(nameOf(person)) && isReal(one.id, person));

  function* acting(w, friend, kind) {
    const { dir } = w;
    yield* friend.acts[kind](w);
    w.dir = dir;
    // Somebody else has an opinion
    const other = pick(free(w));
    if (!other || !friend.replies[kind]) return;
    say(other, pick(friend.replies[kind]), 2.6);
    other.wait = 2.6;
  }

  // ---------- when two of them meet ----------
  // 0 and 1: who says it. After that the end: what they do together, see ENDS
  const MEETINGS = {
    'mieles bart': [
      [[1, 'Ik heb een kasteel gebouwd.', 'I built a castle.'], [0, 'Waar?', 'Where?'], [1, 'Dat zeg ik niet.', 'I am not telling you.'], 'stil'],
      [[0, 'Dat is een deur.', 'That is a door.'], [1, 'Klopt.', 'Correct.'], [0, 'Ik gebruik hem niet.', 'I do not use it.'], [1, 'Weet ik.', 'I know.'], 'stil'],
      [[1, 'Je loopt gewoon. Ben je ziek?', 'You are just walking. Are you ill?'], [0, 'Ik ben aan het opwarmen.', 'I am warming up.'], 'vijf'],
      [[0, 'Hé! Wil je iets zien?', 'Hey! Want to see something?'], [1, 'Nee. Ja. Wat gaat er stuk?', 'No. Yes. What is going to break?'], 'vijf'],
    ],
    // Four of them say UwU and :3. Bart does not
    'mieles max': [
      // The driest conversations there are
      [[0, ':3', ':3'], [1, ':3', ':3'], [0, 'Goed gesprek.', 'Good talk.'], 'stil'],
      [[0, 'Hoi.', 'Hi.'], [1, 'Hoi.', 'Hi.'], [0, 'Lekker weer.', 'Nice weather.'], [1, 'Dit is een website.', 'This is a website.'], [0, 'Ja.', 'Yes.'], 'stil'],
      [[1, 'Ik heb brood gegeten.', 'I ate bread.'], [0, 'Welke?', 'Which one?'], [1, 'Een boterham.', 'A slice.'], [0, 'Klassieker.', 'A classic.'], 'stil'],
      [[0, 'Kijk, een muur.', 'Look, a wall.'], [1, 'Mooi.', 'Nice.'], [0, 'Ik ga er zo doorheen.', 'I will go through it in a bit.'], [1, 'Doe voorzichtig.', 'Take care.'], 'stil'],
      [[1, 'Ur.', 'Ur.'], [0, 'Ur?', 'Ur?'], [1, 'Ur.', 'Ur.'], [0, 'Dat vind ik ook.', 'I think so too.'], 'ur'],
    ],
    'mieles pejoe': [
      [[1, 'UwU', 'UwU'], [0, 'OwO', 'OwO'], [1, 'Hij doet het! Zonder bugs.', 'It works! Without bugs.'], [0, 'Wacht maar. :3', 'Just wait. :3'], 'dansen'],
      [[1, 'Ik heb iets gebouwd dat niet stuk kan.', 'I built something that cannot break.'], [0, 'Geef eens hier.', 'Give me that.'], [1, 'Het is al stuk.', 'It is already broken.'], 'lachen'],
      [[0, 'Je doolhof is oneindig, toch?', 'Your maze is infinite, right?'], [1, 'Ja?', 'Yes?'], [0, 'Ik ben aan het eind geweest.', 'I have been to the end.'], 'schrik'],
    ],
    'mieles tomsom': [
      [[1, 'UwU', 'UwU'], [0, ':3', ':3'], [1, 'Zes...', 'Six...'], [0, 'En weg is het moment.', 'And the moment is gone.'], 'mopper'],
      [[1, 'Ik ben bij deur 100.', 'I am at door 100.'], [0, 'Ik ook. Ik ging door de muur.', 'Me too. I went through the wall.'], 'schrik'],
      [[0, 'Welke deur is dit?', 'Which door is this?'], [1, 'Zes...', 'Six...'], [0, 'Niet doen.', 'Do not.'], [1, 'ZEVEN!', 'SEVEN!'], 'mopper'],
    ],
    'bart max': [
      [[1, 'Bart. Baaaart.', 'Bart. Baaaart.'], [0, 'Nee.', 'No.'], [1, 'Je weet nog niet wat ik ga zeggen.', 'You do not know what I am going to say.'], 'hammetje'],
      [[0, 'Wat eet jij vanavond?', 'What are you having for dinner?'], [1, 'Hihihi.', 'Hehehe.'], [0, 'O nee. Ik had niks moeten vragen.', 'Oh no. I should not have asked.'], 'hammetje'],
      [[1, 'Mooi gebouwd.', 'Nicely built.'], [0, 'Dank je.', 'Thanks.'], [1, 'Ik zat op de bank.', 'I sat on the couch.'], [0, 'Dat was de trap.', 'Those were the stairs.'], 'stil'],
      [[0, 'Wat doe je?', 'What are you doing?'], [1, 'Staan.', 'Standing.'], [0, 'Ik ook.', 'Me too.'], [1, 'Goed bezig.', 'Good work.'], 'stil'],
      [[1, 'Weet je wat gek is?', 'You know what is weird?'], [0, 'Nou?', 'What?'], [1, 'Nee, ik vroeg het aan jou.', 'No, I was asking you.'], 'stil'],
      [[0, 'Die stoep is best lang.', 'This pavement is quite long.'], [1, 'Aan beide kanten.', 'On both sides.'], [0, 'Hm.', 'Hm.'], [1, 'Hm.', 'Hm.'], 'stil'],
      [[1, 'Wil je een filmpje zien?', 'Want to see a video?'], [0, 'Is het weer die ene?', 'Is it that one again?'], [1, 'Het is weer die ene.', 'It is that one again.'], 'lachen'],
      [[1, 'De auto start niet.', 'The car does not start.'], [0, 'Heb je hem gevraagd?', 'Did you ask it?'], [1, 'Hij zei ur.', 'It said ur.'], 'auto'],
      [[0, 'Vandaag krijgen we hem aan de praat.', 'Today we get it running.'], [1, 'Dat zei je gisteren ook.', 'You said that yesterday too.'], [0, 'Vandaag is het nog vroeg.', 'Today it is still early.'], 'auto'],
      [[0, 'Heb jij de quota gehaald?', 'Did you reach the quota?'], [1, 'Ik heb een lamp.', 'I have a lamp.'], [0, 'Is dat genoeg?', 'Is that enough?'], [1, 'Nee.', 'No.'], 'stil'],
    ],
    'bart pejoe': [
      [[0, 'Ik bouw de buitenkant, jij de binnenkant.', 'I build the outside, you build the inside.'], [1, 'Er komt een doolhof in.', 'It will have a maze.'], [0, 'Natuurlijk.', 'Of course.'], 'vijf'],
      [[1, 'UwU', 'UwU'], [0, 'Nee.', 'No.'], [1, ':3?', ':3?'], [0, 'Ook niet.', 'Not that either.'], [1, 'Zo dichtbij.', 'So close.'], 'lachen'],
      [[1, 'Zin in een potje? Mijn eigen regels.', 'Fancy a game? My own rules.'], [0, 'Hoeveel kaarten krijg ik?', 'How many cards do I get?'], [1, 'Ja.', 'Yes.'], 'dansen'],
      [[0, 'Test jij je spullen op hem?', 'Do you test your things on him?'], [1, 'Hij vindt alles in tien seconden.', 'He finds everything in ten seconds.'], 'vijf'],
    ],
    'bart tomsom': [
      [[1, 'Mooi huis. Hoeveel deuren?', 'Nice house. How many doors?'], [0, 'Eén.', 'One.'], [1, 'Zonde.', 'What a waste.'], 'stil'],
      [[1, 'Als ik KAST roep, dan ren je.', 'When I shout CLOSET, you run.'], [0, 'Er is hier geen kast.', 'There is no closet here.'], [1, 'Dan ren je harder.', 'Then you run faster.'], 'schrik'],
      [[0, 'Alles goed?', 'All good?'], [1, 'Zes. Zeven.', 'Six. Seven.'], [0, 'Ik vroeg het niet eens.', 'I did not even ask that.'], 'mopper'],
    ],
    'max pejoe': [
      // About technical things Max is serious. Until the end
      [[1, 'De server loopt vast bij veertig spelers.', 'The server freezes with forty players.'], [0, 'Stuur alleen de wijzigingen, niet de hele wereld.', 'Send only the changes, not the whole world.'], [1, 'Dat scheelt negentig procent.', 'That saves ninety percent.'], 'knik'],
      [[0, 'Geef je doolhof een seed. Dan kun je hem testen.', 'Give your maze a seed. Then you can test it.'], [1, 'Dat is eigenlijk heel slim.', 'That is actually very smart.'], [0, 'Dank je. Ur.', 'Thank you. Ur.'], 'knik'],
      [[1, 'Mijn zoekfunctie is traag.', 'My search is slow.'], [0, 'Een lus in een lus? Neem een hashmap.', 'A loop in a loop? Use a hash map.'], [1, 'Van acht seconden naar niks. :3', 'From eight seconds to nothing. :3'], [0, ':3', ':3'], 'knik'],
      [[1, 'UwU', 'UwU'], [0, 'UwUr.', 'UwUr.'], [1, 'Goed. En nu over die database.', 'Good. Now, about that database.'], 'knik'],
    ],
    'max tomsom': [
      [[1, 'Amogus.', 'Amogus.'], [0, 'Nee.', 'No.'], [1, 'Beetje sus dat je nee zegt.', 'Bit sus that you say no.'], 'mopper'],
      [[0, 'Ur ur ur.', 'Ur ur ur.'], [1, 'Amogus.', 'Amogus.'], [0, 'Dat is een domme meme.', 'That is a dumb meme.'], [1, 'Jij zei net drie keer ur.', 'You just said ur three times.'], 'mopper'],
      [[1, 'Hoorde je dat?', 'Did you hear that?'], [0, 'Dat was mijn maag.', 'That was my stomach.'], 'schrik'],
      [[0, 'Ik heb een nieuwe meme.', 'I have a new meme.'], [1, 'Die is van gisteren.', 'That is from yesterday.'], [0, 'Dus hij is klassiek.', 'So it is a classic.'], 'lachen'],
    ],
    // Never about his biscuits
    'mieles gerit': [
      [[0, 'Ik kan door muren heen. Jij?', 'I can go through walls. You?'], [1, 'Ik kan een koekje eten zonder handen.', 'I can eat a biscuit without hands.'], [0, 'Oké, jij wint.', 'Okay, you win.'], 'dansen'],
      [[0, 'Wat gebeurt er als ik je koekje aanraak?', 'What happens if I touch your biscuit?'], [1, 'Dan gaat er iets stuk. Jij.', 'Then something breaks. You.'], 'boos'],
    ],
    'bart gerit': [
      [[1, 'Jij hebt mij getekend, toch?', 'You drew me, right?'], [0, 'Klopt.', 'Correct.'], [1, 'Waarom zitten mijn handen in mijn zakken?', 'Why are my hands in my pockets?'], [0, 'Handen zijn moeilijk.', 'Hands are hard.'], 'stil'],
      [[1, 'Teken eens een koekje.', 'Draw me a biscuit.'], [0, 'Die at je vorige keer op. Met papier.', 'You ate the last one. Paper and all.'], 'lachen'],
      [[0, 'Ik heb een huisje van koek gebouwd.', 'I built a gingerbread house.'], [1, 'Had.', 'You had.'], [0, 'Wat bedoel je, had?', 'What do you mean, had?'], 'stil'],
      [[1, 'Kun jij een kluis bouwen?', 'Can you build a safe?'], [0, 'Voor goud?', 'For gold?'], [1, 'Voor koekjes.', 'For biscuits.'], [0, 'Dus ja. Voor goud.', 'So yes. For gold.'], 'knik'],
    ],
    'max gerit': [
      [[0, 'High five!', 'High five!'], [1, 'Mijn handen zitten in mijn zakken.', 'My hands are in my pockets.'], [0, 'Low five?', 'Low five?'], [1, 'Nog lager.', 'Even lower.'], 'stil'],
      [[0, 'Ur.', 'Ur.'], [1, 'Is dat een koekje?', 'Is that a biscuit?'], [0, 'Nee.', 'No.'], [1, 'Dan niet.', 'Never mind then.'], 'stil'],
    ],
    'pejoe gerit': [
      [[0, 'Accepteer je alle cookies?', 'Do you accept all cookies?'], [1, 'JA.', 'YES.'], [0, 'Ik bedoel op websites.', 'I mean on websites.'], [1, 'Hebben ze DAAR ook koekjes?', 'They have cookies THERE too?'], 'dansen'],
      [[0, 'Ik heb je cookies gewist. Je browser was traag.', 'I cleared your cookies. Your browser was slow.'], [1, 'Je hebt WAT?', 'You did WHAT?'], 'boos'],
    ],
    'tomsom gerit': [
      [[0, 'Hoeveel koekjes heb je?', 'How many biscuits do you have?'], [1, 'Zes.', 'Six.'], [0, 'Weet je het zeker?', 'Are you sure?'], [1, 'Vijf. WIE WAS DAT?', 'Five. WHO DID THAT?'], 'boos'],
      [[0, 'Achter deur 50 ligt een koekje.', 'There is a biscuit behind door 50.'], [1, 'Welke kant op?', 'Which way?'], 'schrik'],
    ],
    // Best friends for a very long time, and both love board games
    'pejoe tomsom': [
      [[0, 'Potje?', 'A game?'], [1, 'Altijd.', 'Always.'], 'bordspel'],
      [[1, 'Ik heb een nieuw bordspel.', 'I have a new board game.'], [0, 'Hoe lang duurt het?', 'How long does it take?'], [1, 'Op de doos staat een uur.', 'The box says an hour.'], [0, 'Dus vier.', 'So four.'], 'bordspel'],
      [[0, 'Ik heb de uitbreiding gekocht.', 'I bought the expansion.'], [1, 'Van welk spel?', 'Of which game?'], [0, 'Van allemaal. :3', 'Of all of them. :3'], 'bordspel'],
      [[1, 'Hoe lang kennen wij elkaar al?', 'How long have we known each other?'], [0, 'Sinds level 1.', 'Since level 1.'], [1, 'En nog steeds co-op.', 'And still co-op.'], 'vijf'],
      [[0, 'Weet je nog, vroeger?', 'Remember the old days?'], [1, 'Toen speelden we ook al vals.', 'We were cheating back then too.'], [0, 'JIJ speelde vals.', 'YOU were cheating.'], 'lachen'],
      [[1, 'Zie jij hem ook?', 'Do you see it too?'], [0, 'In die deur? Ja. En in de maan.', 'In that door? Yes. And in the moon.'], [1, 'Eindelijk iemand die het snapt.', 'Finally somebody who gets it.'], 'lachen'],
      [[1, 'Hoeveel bugs heb je nog?', 'How many bugs are left?'], [0, 'Nul.', 'Zero.'], [1, 'Echt?', 'Really?'], [0, 'Nee, de teller is ook stuk.', 'No, the counter is broken too.'], 'lachen'],
      [[0, ':3', ':3'], [1, 'UwU', 'UwU'], [0, 'Dat is het wachtwoord. Deur open.', 'That is the password. Door open.'], 'dansen'],
      [[0, 'Hoeveel deuren zitten er in dat spel?', 'How many doors does that game have?'], [1, 'Honderd.', 'A hundred.'], [0, 'Ik maak er oneindig.', 'I will make it infinite.'], 'schrik'],
      [[1, 'Kun jij een kast programmeren?', 'Can you program a closet?'], [0, 'Wat moet hij doen?', 'What should it do?'], [1, 'Dicht.', 'Close.'], 'vijf'],
    ],
  };
  const flimflam = window.FlimFlam?.({ walkers, say, size, begin, puppet: stealing, during, idle, snap, shake, clamp, mix, pick, width, put, pose, above, free });
  const PEOPLE = [bart, max, pejoe, tomsom, gerit, ...(flimflam ? [flimflam] : [])];
  const NAMES = { mieles: ['mielesgames'] };
  for (const one of PEOPLE) NAMES[one.id] = one.names;
  const idOf = (person) => Object.keys(NAMES).find((id) => NAMES[id].includes(nameOf(person)) && isReal(id, person));

  // Mostly both do the same: [seconds, pose]
  const ENDS = {
    stil: [2.2, () => ({ rightArm: 4, leftArm: -4 })], // nothing more to say
    knik: [1.8, (t, time) => ({ rightArm: -34, leftArm: 4, head: 7 + Math.sin(time * 9) * 8 })],
    vijf: [0.8, (t) => { const up = Math.sin(Math.min(1, t * 1.25) * Math.PI); return { rightArm: -128 * up, leftArm: 20 * up, y: -34 * up, head: -6 * up }; }],
    lachen: [2.2, (t, time) => ({ body: Math.sin(time * 14) * 3 - 5, head: -16 + Math.sin(time * 17) * 7, rightArm: -38, leftArm: -30 })],
    dansen: [3.4, (t, time) => pose('idle', 'dansen', time * 0.9)],
    schrik: [1.5, (t, time) => ({ y: time < 0.35 ? -40 * Math.sin((time / 0.35) * Math.PI) : 0, rightArm: 140 + snap(time, 0.06) * 8, leftArm: -140 + snap(time, 0.06, 1) * 8, head: snap(time, 0.06, 2) * 5 })],
    ur: [2.4, (t, time) => { const beat = Math.abs(Math.sin(time * 7)); return { head: -16 * beat, high: 1 - 0.05 * beat, rightArm: 22 * beat, leftArm: -22 * beat }; }],
    boos: [2.4, (t, time, who) => (who ? raging(time) : { rightArm: 140 + snap(time, 0.06) * 6, leftArm: -140 + snap(time, 0.06, 1) * 6, body: -8 })], // Gerit, and somebody who is sorry
    mopper: [3, (t, time, who) => (who ? weighing(time) : grumpy(time))], // only Tomsom likes it
  };

  // Bart (a) at the engine and Max (b) under the car. In the end it runs, and nobody is in it
  function* wrench(a, b) {
    const scale = size() / 0.75;
    const half = 164 * scale;
    const way = a.x > b.x ? 1 : -1; // where the front is
    const x = clamp((a.x + b.x) / 2, Math.min(half + 78 * scale, width() / 2), Math.max(width() - half - 78 * scale, width() / 2));
    const car = put('<img src="/assets/Home/car.png" alt=""><img src="/assets/Home/car-open.png" alt="">', 'friend-car');
    car.style.width = `${half * 2}px`;
    const at = (px, turn = 0, up = 6) => { car.style.transform = `translate(${px}px, ${-up}px) translate(-50%, 0) scaleX(${way}) rotate(${turn}deg)`; };
    const puff = (px, up) => {
      const smoke = put('', 'friend-smoke');
      smoke.style.transform = `translate(${px}px, ${-up}px)`;
      setTimeout(() => smoke.remove(), 1200);
    };
    const speak = (one, line, seconds) => {
      (one === a ? b : a).talk = 0;
      say(one, line, seconds);
    };
    const start = x - way * (width() / 2 + half + 140);
    at(start);
    b.goal = clamp(x - way * (half + 22 * scale), 30, width() - 30);
    yield* walkTo(a, clamp(x + way * (half + 34 * scale), 40, width() - 40), 150);
    a.dir = -way;
    let puffs = 0;
    yield* during(2.6, (t, time) => { // it rolls in, with hiccups
      const s = 1 - (1 - t) ** 2;
      at(mix(start, x, s), snap(time, 0.12) * (1 - t) * 2);
      a.pose = Avatar.move(a.person.avatar, 'idle', time / 2.6);
      if (time > puffs * 0.45) {
        puffs += 1;
        puff(mix(start, x, s) - way * half, 34);
      }
    });
    speak(a, ['Hij rolt. Dat is al wat.', 'It rolls. That is something.'], 2);
    yield* idle(a, 2);
    car.classList.add('is-open');
    // Max goes under it, only his legs stick out
    b.dir = -way;
    const lying = (time) => ({ ...pose('death', 'omvallen', 1), rightLeg: Math.sin(time * 3) * 10, leftLeg: -Math.sin(time * 2.4) * 10 });
    yield* during(0.7, (t) => {
      b.order = pose('death', 'omvallen', t);
      a.pose = { body: 20, rightArm: -78, leftArm: -60, head: 10 };
    });
    const work = (seconds) => during(seconds, (t, time) => {
      b.order = lying(time);
      a.pose = { body: 24, rightArm: -80 + snap(time, 0.12) * 16, leftArm: -58 + snap(time, 0.16, 1) * 10, head: 14 };
      at(x, snap(time, 0.14, 2) * 0.8);
    });
    for (const [who, nl, en] of pick([
      [[b, 'Geef eens een sleutel.', 'Pass me a wrench.'], [a, 'Welke?', 'Which one?'], [b, 'Die past.', 'The one that fits.'], [a, 'Die hebben we niet.', 'We do not have that one.']],
      [[a, 'Zie je iets?', 'Do you see anything?'], [b, 'Het is hier donker. Net een horrorgame.', 'It is dark down here. Like a horror game.'], [a, 'Zie je de uitlaat?', 'Do you see the exhaust?'], [b, 'Hij ziet mij.', 'It sees me.']],
    ])) {
      speak(who, [nl, en], 2.2);
      yield* work(2.3);
    }
    // Something flies out of the engine
    const bolt = put('', 'friend-bolt');
    yield* during(1, (t) => {
      bolt.style.transform = `translate(${x + way * half * (0.6 + 0.9 * t)}px, ${-(80 + 420 * t * (1 - t) - 70 * t)}px) rotate(${t * 900}deg)`;
      a.pose = { head: -18, rightArm: -40, leftArm: -30 };
    });
    speak(a, ['Hoeveel schroeven mogen er overblijven?', 'How many screws may be left over?'], 2.3);
    yield* work(2.4);
    speak(b, ['Eén. Voor geluk.', 'One. For luck.'], 2);
    yield* work(2);
    yield* during(0.7, (t) => { b.order = pose('death', 'omvallen', 1 - t); });
    b.order = null;
    car.classList.remove('is-open');
    shake();
    speak(a, ['Start hem maar.', 'Start it.'], 1.5);
    yield* idle(a, 1.6);
    const words = put('Ur ur ur ur ur...', 'friend-words');
    words.style.transform = `translate(${x}px, ${-190 * scale}px)`;
    yield* during(2, (t, time) => {
      at(x, snap(time, 0.06) * 1.6, 6 + Math.abs(snap(time, 0.06, 1)) * 3);
      a.pose = Avatar.move(a.person.avatar, 'idle', time / 2.6);
    });
    words.remove();
    speak(b, ['Hij spreekt mijn taal!', 'It speaks my language!'], 2);
    b.order = pose('win', 'juichen', 0.2);
    yield* idle(a, 2);
    b.order = null;
    // And away it goes, past Bart
    const far = width() / 2 + half + 200;
    puffs = 0;
    yield* during(1.7, (t, time) => {
      const px = x + way * far * t * t;
      at(px, snap(time, 0.07));
      if (time > puffs * 0.2) {
        puffs += 1;
        puff(px - way * half, 34);
      }
      a.pose = t > 0.2 ? { y: -60 * Math.sin(Math.min(1, (t - 0.2) * 2) * Math.PI), rightArm: 140, leftArm: -140 } : { head: -6 };
    });
    car.remove();
    a.dir = way;
    b.dir = way;
    speak(a, ['Hij doet het!', 'It works!'], 1.8);
    yield* idle(a, 1.9);
    speak(b, ['Zat er iemand in?', 'Was anybody in it?'], 2);
    yield* idle(a, 2.1);
    speak(a, ['Nee.', 'No.'], 1.8);
    yield* idle(a, 1.9);
    bolt.remove();
  }

  // Pejoe (a) and Tomsom (b) at a table with a board game. With two dice six and seven come up quite often
  const TABLE = `<svg viewBox="0 0 120 84" aria-hidden="true"><g stroke="#000" stroke-width="3" stroke-linejoin="round">
    <path fill="#8a5a2b" d="M18 40h8l-4 42h-8zM94 40h8l4 42h-8z"/><rect x="5" y="32" width="110" height="10" rx="2" fill="#a8713a"/>
    <path fill="#f4e6c1" d="M30 24h60l8 8H22z"/></g><path stroke="#2f9e5b" stroke-width="3" d="M32 28h9"/><path stroke="#d0392d" stroke-width="3" d="M45 28h9"/><path stroke="#3b6fd0" stroke-width="3" d="M58 28h9"/><path stroke="#e0a020" stroke-width="3" d="M71 28h9"/></svg>`;
  const PAWN = (color) => `<svg viewBox="0 0 12 18" aria-hidden="true"><path fill="${color}" stroke="#000" stroke-width="2" stroke-linejoin="round" d="M1 17h10L8 9a4 4 0 1 0-4 0z"/></svg>`;
  const DOTS = { 1: [[6, 6]], 2: [[3, 3], [9, 9]], 3: [[3, 3], [6, 6], [9, 9]], 4: [[3, 3], [9, 3], [3, 9], [9, 9]], 5: [[3, 3], [9, 3], [6, 6], [3, 9], [9, 9]], 6: [[3, 3], [9, 3], [3, 6], [9, 6], [3, 9], [9, 9]] };
  const DIE = (number) => `<svg viewBox="0 0 12 12" aria-hidden="true"><rect x="0.7" y="0.7" width="10.6" height="10.6" rx="2" fill="#fff" stroke="#000" stroke-width="1.4"/>${DOTS[number].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.2"/>`).join('')}</svg>`;
  function* boardGame(a, b, side) {
    const unit = size();
    const middle = clamp((a.x + b.x) / 2, 150 * unit, width() - 150 * unit);
    const things = [];
    const thing = (html, wide, extra = '') => {
      const el = put(html, `set-prop ${extra}`);
      el.style.width = `${wide * unit}px`;
      things.push(el);
      return el;
    };
    const at = (el, x, up, more = '') => { el.style.transform = `translate(${middle + x * unit}px, ${-14 - up * unit}px) translateX(-50%) ${more}`; };
    b.goal = middle - side * 112 * unit;
    yield* walkTo(a, middle + side * 112 * unit);
    for (let time = 0; b.goal !== null && time < 3; time += yield) a.pose = Avatar.move(a.person.avatar, 'idle', time / 2.6);
    a.dir = -side;
    b.dir = side;
    const table = thing(TABLE, 150);
    const pawns = [thing(PAWN('#d0392d'), 15), thing(PAWN('#3b6fd0'), 15)];
    const place = [-34, -34]; // on the board
    const stand = () => pawns.forEach((el, i) => at(el, side * -place[i], 72 + i * 5));
    const lean = (time, one) => ({ body: 7, head: 9 + Math.sin(time * 2 + one) * 3, rightArm: -46, leftArm: -40 });
    const speak = function* (who, words, seconds = 2.1) {
      const [one, other] = who ? [b, a] : [a, b];
      other.talk = 0;
      say(one, words, seconds);
      yield* during(seconds + 0.1, (t, time) => {
        a.pose = lean(time, 0);
        b.order = lean(time, 2);
      });
    };
    const sum = function* (who, one, two) {
      const [thrower, watcher] = who ? [b, a] : [a, b];
      const from = who ? side * -70 : side * 70;
      const dice = [thing(DIE(1), 17), thing(DIE(1), 17)];
      let seen = -1;
      yield* during(1.1, (t, time) => {
        if (Math.floor(time * 14) !== seen) {
          seen = Math.floor(time * 14);
          for (const el of dice) el.innerHTML = DIE(1 + Math.floor(Math.random() * 6));
        }
        dice.forEach((el, i) => at(el, mix(from, (i ? 11 : -11), t), 76 + 70 * Math.abs(Math.cos(t * Math.PI * 1.5)) * (1 - t), `rotate(${(1 - t) * 700}deg)`));
        const poses = [{ body: 8, rightArm: -90 + 40 * t, leftArm: -30, head: 8 }, lean(time, 1)];
        a.pose = poses[thrower === a ? 0 : 1];
        b.order = poses[watcher === a ? 0 : 1];
      });
      dice[0].innerHTML = DIE(one);
      dice[1].innerHTML = DIE(two);
      yield* during(0.5, (t, time) => {
        a.pose = lean(time, 0);
        b.order = lean(time, 2);
      });
      const start = place[who];
      const goal = Math.min(34, start + (one + two) * 3.4);
      yield* during(0.9, (t) => {
        place[who] = mix(start, goal, t);
        stand();
        at(pawns[who], side * -place[who], 72 + who * 5 + Math.abs(Math.sin(t * Math.PI * 4)) * 10);
      });
      for (const el of dice) el.remove();
    };
    try {
      yield* during(0.5, (t) => {
        at(table, 0, 0, `scale(${Math.max(0.01, t)})`);
        pawns.forEach((el) => at(el, side * 34, 72, `scale(${Math.max(0.01, t)})`));
      });
      stand();
      shake();
      yield* pick([
        function* () {
          yield* speak(1, ['Ik begin. Ik ben het laatst in een kast geweest.', 'I go first. I was in a closet most recently.'], 2.6);
          yield* sum(1, 2, 4);
          yield* speak(1, ['Zes...', 'Six...'], 1.6);
          yield* sum(0, 3, 4);
          yield* speak(0, ['O nee.', 'Oh no.'], 1.2);
          say(b, ['ZEVEN!!!', 'SEVEN!!!'], 2.2);
          yield* during(2.4, (t, time) => {
            b.order = weighing(time);
            a.pose = grumpy(time);
          });
          yield* speak(0, ['Daarom speel ik met jou. Denk ik.', 'That is why I play with you. I think.'], 2.4);
        },
        function* () {
          yield* sum(0, 5, 6);
          yield* speak(0, ['Hoe lang spelen we dit al?', 'How long have we been playing this?']);
          yield* speak(1, ['Al jaren. Beste vrienden, toch?', 'For years. Best friends, right?']);
          yield* speak(0, ['Nee, dit potje.', 'No, this game.'], 1.8);
          yield* speak(1, ['O. Ook jaren.', 'Oh. Also years.'], 1.9);
          yield* sum(1, 1, 1);
        },
        function* () {
          yield* speak(1, ['Wat zeggen de regels?', 'What do the rules say?']);
          yield* speak(0, ['Pagina 38: "zie pagina 12".', 'Page 38: "see page 12".']);
          yield* speak(1, ['En pagina 12?', 'And page 12?'], 1.7);
          yield* speak(0, ['"Zie pagina 38." Een oneindige lus!', '"See page 38." An infinite loop!'], 2.4);
          yield* sum(1, 6, 5);
          yield* speak(1, ['Ik win. Volgens pagina 25.', 'I win. According to page 25.'], 2.2);
        },
      ])();
      yield* speak(0, ['Gelijkspel?', 'Call it a draw?'], 1.5);
      yield* speak(1, ['Gelijkspel. Morgen weer.', 'A draw. Same time tomorrow.'], 2);
      b.talk = 0;
      yield* during(0.4, (t) => {
        at(table, 0, 0, `scale(${Math.max(0.01, 1 - t)})`);
        pawns.forEach((el, i) => at(el, side * -place[i], 72, `scale(${Math.max(0.01, 1 - t)})`));
      });
      const [seconds, draw] = ENDS.vijf;
      yield* during(seconds, (t, time) => {
        a.pose = draw(t, time, 0);
        b.order = draw(t, time, 1);
      });
    } finally {
      for (const el of things) el.remove();
    }
  }

  const ham = window.Hammetje?.({ put, say, size, during, idle, walkTo, snap, shake, clamp, mix, width, pose });

  function* together(a, b, script) {
    const back = a.dir;
    // a goes and stands in front of b, on the side where there is room
    const side = a.x < b.x ? -1 : 1;
    b.goal = clamp(b.x, 160, width() - 160); // not at the edge of the screen
    yield* walkTo(a, b.goal + side * 100);
    for (let time = 0; b.goal !== null && time < 5; time += yield) a.pose = Avatar.move(a.person.avatar, 'idle', time / 2.6);
    a.dir = -side;
    b.dir = side;
    for (const [who, nl, en] of script.slice(0, -1)) {
      const [one, other] = who ? [b, a] : [a, b];
      other.talk = 0;
      say(one, [nl, en], 2.3);
      yield* idle(a, 2.4);
    }
    const end = script[script.length - 1];
    if (end === 'auto') {
      yield* wrench(a, b);
    } else if (end === 'bordspel') {
      yield* boardGame(a, b, side);
    } else if (end === 'hammetje') {
      yield* ham(a, b, side);
    } else {
      const [seconds, draw] = ENDS[end];
      yield* during(seconds, (t, time) => {
        a.pose = draw(t, time, 0);
        b.order = draw(t, time, 1);
      });
    }
    a.dir = back;
    b.order = null;
    b.isDone = true;
  }
  function* listening(b) {
    const { dir } = b;
    b.isDone = false;
    yield; // the other one says where
    for (let time = 0; !b.isDone && time < 70; time += yield) {
      if (b.goal) yield* walkTo(b, b.goal);
      b.goal = null;
      b.pose = b.order || Avatar.move(b.person.avatar, 'idle', time / 2.6);
    }
    b.dir = dir;
  }

  const met = new Set(); // every pair once per visit
  let forced = null; // asked for in the console
  let forcedEnd = null;
  function greet(w) {
    const mine = idOf(w.person);
    if (!mine || w.act || w.wait > 0 || w.going !== 'walk' || !isInside(w) || !isSeen(w) || (!forced && !hasRoom(w))) return;
    for (const other of free(w)) {
      const theirs = idOf(other.person);
      const pair = MEETINGS[`${mine} ${theirs}`] ? `${mine} ${theirs}` : `${theirs} ${mine}`;
      if (!MEETINGS[pair] || met.has(pair) || (forced ? forced !== pair : Math.abs(other.x - w.x) > 170)) continue;
      met.add(pair);
      forced = null;
      const [a, b] = pair.startsWith(`${mine} `) ? [w, other] : [other, w];
      b.goal = undefined;
      begin(b, listening(b));
      const scripts = MEETINGS[pair].filter((script) => script.at(-1) === forcedEnd);
      forcedEnd = null;
      begin(a, together(a, b, pick(scripts.length ? scripts : MEETINGS[pair])));
      return;
    }
  }

  // Comes to the street, as your own avatar with that name or as a new one
  const CALLED = { mieles: 'Mielesgames', bart: 'Bartjebro', max: 'Melvin', pejoe: 'Pejoe', tomsom: 'Tomsom999', gerit: 'Super Gerit', flimflam: 'MrFlimFlam' };
  const invited = new Set(); // their images are still loading
  function invite(id, from) {
    if (invited.has(id)) return;
    invited.add(id);
    const name = CALLED[id];
    const { lines = [['Hoi.', 'Hi.']], avatar = Avatar.random(name) } = PEOPLE.find((friend) => friend.id === id) || {};
    add(own.find((person) => idOf(person) === id) || { avatar: window.Figuren?.avatar(id) || avatar, name, lines }, from).catch(() => {}).finally(() => invited.delete(id)); // on the way already
  }
  // Keeps calling until they are all here. Somebody who is just out of sight, or goes into a building, is gone a moment later
  function summon(ids, isNeeded) {
    const call = () => {
      if (!isNeeded()) return clearInterval(timer);
      ids.forEach((id, i) => {
        if (!walkers.some((w) => idOf(w.person) === id && !w.away && w.going !== 'in')) invite(id, i % 2 ? 'right' : 'left');
      });
    };
    const timer = setInterval(call, 1000);
    call();
  }

  window.mieles.samen = (one, two, end) => { // end: only a meeting that ends like that, such as 'auto'
    unlock('console');
    const pair = [`${one} ${two}`, `${two} ${one}`].find((name) => MEETINGS[name]);
    if (!pair) return Object.keys(MEETINGS).join(', ');
    if (isCalm) return '🧘';
    met.delete(pair);
    forced = pair;
    forcedEnd = end;
    window.Wereld?.center();
    for (const w of walkers) if (pair.split(' ').includes(idOf(w.person))) w.plan = null; // first this
    summon(pair.split(' '), () => forced === pair);
    return '👋';
  };

  // Pejoe has so many plans that they have their own file
  const plans = window.Pejoe?.({ home, building, road, walkers, put, say, tell, size, begin, puppet: stealing, during, idle, walkTo, land, snap, hold, shake, isInside, clamp, mix, pick, width, pose, above });
  Object.assign(pejoe.acts, plans?.acts);
  Object.assign(pejoe.replies, plans?.replies);

  // When the right ones are together they do something to the site itself
  const stunts = window.Stunts?.({ home, building, road, walkers, say, size, begin, during, idle, walkTo, walking, land, snap, hold, shake, isInside, clamp, mix, pick, width, put, pose, puppet: stealing, idOf, summon, speler, isEmpty, monster: () => ask(tomsom, 'kast'), gerit: { bake, eat, serve, furious, calm } });

  // And everybody without the name of a friend
  const others = window.Voorbijgangers?.({ building, road, walkers, say, size, begin, during, idle, walkTo, snap, shake, isInside, isSeen, isCalm, clamp, mix, pick, width, put, pose, puppet: stealing, tell, idOf, add, speler, summon, hasRoom, isStage: () => Boolean(stunts?.isOn()) });

  // The whole street feels it when the window changes size
  window.Aardbeving?.({ home, building, road, walkers, say, begin, during, snap, shake, isInside, isSeen, isCalm, idOf, clamp, pick, width, pose, isTaken: (w) => Boolean(stunts?.isWanted(w.person) || others?.isWanted(w)) });

  const wanted = {}; // asked for in the console
  const RARE = ['zeszeven']; // a joke that gets old: once in ten times that it could be chosen
  function plan(w, friend, kind) {
    const kinds = Object.keys(friend.acts).filter((one) => !RARE.includes(one) || Math.random() < 0.1);
    const chosen = kind || window.Afwisseling.choose(kinds, { group: friend.id });
    if (!chosen) return; // everything he does was there not long ago: he only walks
    w.plan = { kind: chosen, isAsked: Boolean(kind), x: width() * (0.22 + Math.random() * 0.56) };
    w.visits = false;
  }

  // Somebody has to come and do this
  function ask(friend, kind) {
    const w = walkers.find((one) => who(one.person) === friend && one.going !== 'in');
    if (w) {
      if (!w.act) plan(w, friend, kind);
    } else {
      wanted[friend.id] = { kind };
      invite(friend.id, 'left');
    }
  }
  for (const friend of PEOPLE) {
    window.mieles[friend.id] = (kind) => {
      unlock('console');
      const kinds = Object.keys(friend.acts);
      if (kind && !kinds.includes(kind)) return kinds.join(', ');
      if (isCalm) return '🧘';
      ask(friend, kind);
      return '👋';
    };
  }

  return {
    lines: (person) => who(person)?.lines,
    isStage: () => Boolean(stunts?.isOn()), // the whole street is for a stunt
    isBusy: (w) => Boolean(stunts?.isWanted(w.person) || others?.isWanted(w)), // waits for the others of a stunt
    meet(w) {
      others?.meet(w);
      const friend = who(w.person);
      if (!friend || stunts?.isWanted(w.person) || others?.isWanted(w) || forced?.split(' ').includes(friend.id) || (!wanted[friend.id] && Math.random() > CHANCE)) return;
      plan(w, friend, wanted[friend.id]?.kind);
      if (w.plan && wanted[friend.id]) w.plan.isAsked = true;
      delete wanted[friend.id];
    },
    move(w) {
      if (stunts?.check(w) || stunts?.isWanted(w.person)) return;
      if (!others?.isWanted(w)) greet(w);
      others?.move(w);
      if (w.act || others?.isWanted(w) || !w.plan || w.going !== 'walk' || w.wait > 0 || !isInside(w) || !isSeen(w) || (w.x - w.plan.x) * w.dir < 0 || (!w.plan.isAsked && !hasRoom(w))) return;
      const friend = who(w.person);
      if (!friend) return;
      const { kind } = w.plan;
      w.plan = null;
      begin(w, acting(w, friend, kind));
    },
  };
};
