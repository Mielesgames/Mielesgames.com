// More friends of Mielesgames on the street of the homepage. An avatar with one of their names does what that friend
// likes: Max has his memes and his horror games, Pejoe programs something, and Tomsom opens doors. When two of them meet
// they have something to say to each other. js/sloper.js loads this and lends its tools.
// In the console: mieles.max('ur'), mieles.pejoe('doolhof'), mieles.tomsom('deuren') and mieles.samen('max', 'pejoe').
// To add a friend: a new entry in PEOPLE, and in MEETINGS what happens when they meet the others. An act is a generator, see the top of js/sloper.js.
window.Vrienden = function ({ home, building, road, walkers, own, add, say, size, isCalm, begin, during, idle, walkTo, walking, land, snap, hold, shake, isInside, clamp, mix, pick, width }) {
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
  const free = (w) => walkers.filter((one) => one !== w && !one.act && one.going === 'walk' && one.wait <= 0 && isInside(one));

  // Something on the street that is not a person
  function put(html, className) {
    const el = document.createElement('div');
    el.className = className;
    el.innerHTML = html;
    road.append(el);
    return el;
  }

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
    ],
    replies: {
      kaart: [['Die kaart bestaat niet.', 'That card does not exist.'], ['Wie heeft deze regels bedacht?', 'Who came up with these rules?']],
      doolhof: [['En waar is de uitgang?', 'And where is the exit?'], ['Ik loop er wel omheen.', 'I will just walk around it.']],
      ei: [['Weer een? Dat is de tiende.', 'Another one? That makes ten.'], ['Niemand vindt dat ooit.', 'Nobody will ever find that.']],
      code: [['Het deed het in één keer? Verdacht.', 'It worked the first time? Suspicious.'], ['Wat doet het? Oh. Niks.', 'What does it do? Oh. Nothing.']],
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

  // ---------- Tomsom ----------
  const tomsom = {
    id: 'tomsom',
    names: ['tomsom999'],
    lines: [
      ['Als het licht flikkert: kast in.', 'When the lights flicker: into the closet.'],
      ['Ik ben bij deur 100 geweest. Echt.', 'I made it to door 100. Really.'],
      ['Zes... zeven.', 'Six... seven.'],
      [':3', ':3'],
      ['Psst. Nee, dat was ik niet.', 'Psst. No, that was not me.'],
      ['Deze deur telt niet. Er staat geen nummer op.', 'This door does not count. It has no number.'],
    ],
    replies: {
      kast: [['Wat was DAT?', 'What was THAT?'], ['Waar haalt hij die kast vandaan?', 'Where does he get that closet?']],
      deuren: [['Er is hier maar één deur nodig.', 'You only need one door here.'], ['Hoeveel deuren heeft hij nog?', 'How many doors does he have left?']],
      psst: [['Ik heb niks gehoord. En dat houd ik zo.', 'I heard nothing. And I will keep it that way.'], ['Kijk nou gewoon om!', 'Just look behind you!']],
      zeszeven: [['Zeven. Nee! Nu doe ik het ook.', 'Seven. No! Now I am doing it too.'], ['Ik ben hier te oud voor.', 'I am too old for this.']],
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
        closet.style.transform = `translate(${w.x}px, ${-(w.lane - 4)}px) scale(${size() / 0.75})`;
        shake();
        yield* idle(w, 0.7);
        const thing = put('', 'friend-rush');
        for (const one of free(w)) Object.assign(one, { jump: 0.8, wait: 1 });
        const from = dir > 0 ? -300 : width() + 300;
        yield* during(1.1, (t, time) => {
          thing.style.transform = `translate(${mix(from, width() - from, t)}px, ${-w.lane - 10 + snap(time, 0.05) * 9}px) translate(-50%, 0) scale(${1 + snap(time, 0.07, 1) * 0.06})`;
          closet.style.rotate = `${t > 0.25 && t < 0.8 ? snap(time, 0.05) * 3 : 0}deg`;
        });
        thing.remove();
        dark.style.opacity = 0;
        yield* idle(w, 1.1);
        closet.remove();
        dark.remove();
        yield* land(w);
        yield* tell(w, pick([['Weg. Deur 43. Nog 57.', 'Gone. Door 43. Only 57 to go.'], ['En daarom heb ik altijd een kast bij me.', 'And that is why I always carry a closet.']]));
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

      // Nobody knows what it means. That is the joke
      * zeszeven(w) {
        yield* tell(w, ['Hoe laat is het?', 'What time is it?'], 1.6);
        for (let i = 0; i < 3; i++) {
          for (const [word, side] of [[['Zes...', 'Six...'], 1], [['ZEVEN!', 'SEVEN!'], -1]]) {
            say(w, word, 0.7);
            yield* during(0.6, (t, time) => {
              const up = Math.sin(time * 10) * 14 * side;
              w.pose = { rightArm: -78 + up, leftArm: 78 + up, body: side * 4, head: side * 7 };
            });
          }
        }
        yield* tell(w, pick([['Ik weet ook niet wat het betekent.', 'I do not know what it means either.'], ['Tien uur, trouwens.', 'Ten o\'clock, by the way.']]));
      },
    },
  };

  // ---------- Bart ----------
  // When Mielesgames breaks something, js/sloper.js has him. On his own he builds, and it always turns out beautiful
  const BLOCKS = { r: '#b0413e', w: '#e9dcc0', b: '#6b4226', d: '#8a5a2b', g: '#9fd8ea', G: '#4c9a3f', f: '#ffd94a', p: '#f29ac0', q: '#ffc9de', t: '#5a3a22', s: '#8d8f99', y: '#ffe27a' };
  const BUILDS = [
    { name: ['Een huisje.', 'A little house.'], rows: ['.....rrr.....', '....rrrrr....', '...rrrrrrr...', '..rrrrrrrrr..', '.rrrrrrrrrrr.', '..bwwwwwwwb..', '..bwgwwwgwb..', '..bwgwdwgwb..', '..bwwwdwwwb..', 'fGbwwwdwwwbGf'] },
    { name: ['Een kersenboom.', 'A cherry tree.'], rows: ['....ppqpp....', '..ppqppppqp..', '.pqpppqppppp.', '.ppppqpppqpp.', '..pppptppqp..', '....p.t.p....', '......t......', '.....tt......', '.....tt......', '.GfGGttGGfGG.'] },
    { name: ['Een vuurtoren.', 'A lighthouse.'], rows: ['.....rrr.....', '....ryyyr....', '.....yyy.....', '....sssss....', '.....www.....', '.....rrr.....', '.....www.....', '.....rrr.....', '.....wdw.....', '.GGsswdwssGG.'] },
  ];
  const bart = {
    id: 'bart',
    names: ['bartjebro', 'mcgibble'],
    lines: [['Ik bouw even iets.', 'Let me build something.']],
    replies: {
      bouwen: [['Wauw. Hoe doe je dat toch?', 'Wow. How do you do that?'], ['Die is mooier dan mijn huis.', 'That one is nicer than my house.'], ['Mag ik erin wonen?', 'Can I live in it?']],
    },
    acts: {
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
        setTimeout(() => box.classList.add('is-gone'), 25000);
        setTimeout(() => box.remove(), 26000);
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
  const who = (name) => PEOPLE.find((one) => one.names.includes((name || '').trim().toLowerCase()));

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
      [[0, 'Hoi.', 'Hi.'], [1, 'Hoi.', 'Hi.'], [0, 'Lekker weer.', 'Nice weather.'], [1, 'Het is nacht.', 'It is night.'], [0, 'Ja.', 'Yes.'], 'stil'],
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
      [[1, 'UwU', 'UwU'], [0, ':3', ':3'], [1, 'Zes. :3', 'Six. :3'], [0, 'Zeven. UwU', 'Seven. UwU'], 'zeszeven'],
      [[1, 'Ik ben bij deur 100.', 'I am at door 100.'], [0, 'Ik ook. Ik ging door de muur.', 'Me too. I went through the wall.'], 'schrik'],
      [[0, 'Welke deur is dit?', 'Which door is this?'], [1, 'Zes...', 'Six...'], [0, 'Niet doen.', 'Do not.'], [1, 'ZEVEN!', 'SEVEN!'], 'zeszeven'],
    ],
    'bart max': [
      [[1, 'Mooi gebouwd.', 'Nicely built.'], [0, 'Dank je.', 'Thanks.'], [1, 'Ik zat op de bank.', 'I sat on the couch.'], [0, 'Dat was de trap.', 'Those were the stairs.'], 'stil'],
      [[0, 'Wat doe je?', 'What are you doing?'], [1, 'Staan.', 'Standing.'], [0, 'Ik ook.', 'Me too.'], [1, 'Goed bezig.', 'Good work.'], 'stil'],
      [[1, 'Weet je wat gek is?', 'You know what is weird?'], [0, 'Nou?', 'What?'], [1, 'Nee, ik vroeg het aan jou.', 'No, I was asking you.'], 'stil'],
      [[0, 'Die stoep is best lang.', 'This pavement is quite long.'], [1, 'Aan beide kanten.', 'On both sides.'], [0, 'Hm.', 'Hm.'], [1, 'Hm.', 'Hm.'], 'stil'],
      [[1, 'Wil je een filmpje zien?', 'Want to see a video?'], [0, 'Is het weer die ene?', 'Is it that one again?'], [1, 'Het is weer die ene.', 'It is that one again.'], 'lachen'],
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
      [[0, 'Alles goed?', 'All good?'], [1, 'Zes op zeven.', 'Six out of seven.'], 'zeszeven'],
    ],
    'max pejoe': [
      // About technical things Max is serious. Until the end
      [[1, 'De server loopt vast bij veertig spelers.', 'The server freezes with forty players.'], [0, 'Stuur alleen de wijzigingen, niet de hele wereld.', 'Send only the changes, not the whole world.'], [1, 'Dat scheelt negentig procent.', 'That saves ninety percent.'], 'knik'],
      [[0, 'Geef je doolhof een seed. Dan kun je hem testen.', 'Give your maze a seed. Then you can test it.'], [1, 'Dat is eigenlijk heel slim.', 'That is actually very smart.'], [0, 'Dank je. Ur.', 'Thank you. Ur.'], 'knik'],
      [[1, 'Mijn zoekfunctie is traag.', 'My search is slow.'], [0, 'Een lus in een lus? Neem een hashmap.', 'A loop in a loop? Use a hash map.'], [1, 'Van acht seconden naar niks. :3', 'From eight seconds to nothing. :3'], [0, ':3', ':3'], 'knik'],
      [[1, 'UwU', 'UwU'], [0, 'UwUr.', 'UwUr.'], [1, 'Goed. En nu over die database.', 'Good. Now, about that database.'], 'knik'],
    ],
    'max tomsom': [
      [[0, 'Ur ur ur.', 'Ur ur ur.'], [1, 'Zes zeven.', 'Six seven.'], [0, 'Ur ur?', 'Ur ur?'], [1, 'Goed gesprek.', 'Good talk.'], 'dansen'],
      [[1, 'Hoorde je dat?', 'Did you hear that?'], [0, 'Dat was mijn maag.', 'That was my stomach.'], 'schrik'],
      [[0, 'Ik heb een nieuwe meme.', 'I have a new meme.'], [1, 'Die is van gisteren.', 'That is from yesterday.'], [0, 'Dus hij is klassiek.', 'So it is a classic.'], 'lachen'],
    ],
    'pejoe tomsom': [
      [[0, ':3', ':3'], [1, 'UwU', 'UwU'], [0, 'Dat is het wachtwoord. Deur open.', 'That is the password. Door open.'], 'dansen'],
      [[0, 'Hoeveel deuren zitten er in dat spel?', 'How many doors does that game have?'], [1, 'Honderd.', 'A hundred.'], [0, 'Ik maak er oneindig.', 'I will make it infinite.'], 'schrik'],
      [[1, 'Kun jij een kast programmeren?', 'Can you program a closet?'], [0, 'Wat moet hij doen?', 'What should it do?'], [1, 'Dicht.', 'Close.'], 'vijf'],
    ],
  };
  const PEOPLE = [bart, max, pejoe, tomsom];
  const NAMES = { mieles: ['mielesgames'] };
  for (const one of PEOPLE) NAMES[one.id] = one.names;
  const idOf = (person) => Object.keys(NAMES).find((id) => NAMES[id].includes((person.name || '').trim().toLowerCase()));

  // Both do the same: [seconds, pose]
  const ENDS = {
    stil: [2.2, () => ({ rightArm: 4, leftArm: -4 })], // nothing more to say
    knik: [1.8, (t, time) => ({ rightArm: -34, leftArm: 4, head: 7 + Math.sin(time * 9) * 8 })],
    vijf: [0.8, (t) => { const up = Math.sin(Math.min(1, t * 1.25) * Math.PI); return { rightArm: -128 * up, leftArm: 20 * up, y: -34 * up, head: -6 * up }; }],
    lachen: [2.2, (t, time) => ({ body: Math.sin(time * 14) * 3 - 5, head: -16 + Math.sin(time * 17) * 7, rightArm: -38, leftArm: -30 })],
    dansen: [3.4, (t, time) => pose('idle', 'dansen', time * 0.9)],
    schrik: [1.5, (t, time) => ({ y: time < 0.35 ? -40 * Math.sin((time / 0.35) * Math.PI) : 0, rightArm: 140 + snap(time, 0.06) * 8, leftArm: -140 + snap(time, 0.06, 1) * 8, head: snap(time, 0.06, 2) * 5 })],
    ur: [2.4, (t, time) => { const beat = Math.abs(Math.sin(time * 7)); return { head: -16 * beat, high: 1 - 0.05 * beat, rightArm: 22 * beat, leftArm: -22 * beat }; }],
    zeszeven: [2.4, (t, time) => { const up = Math.sin(time * 9) * 24; return { rightArm: -78 + up, leftArm: 78 + up, head: up * 0.3 }; }],
  };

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
    const [seconds, draw] = ENDS[script[script.length - 1]];
    yield* during(seconds, (t, time) => {
      a.pose = draw(t, time);
      b.order = draw(t, time);
    });
    a.dir = back;
    b.order = null;
    b.isDone = true;
  }
  function* listening(b) {
    const { dir } = b;
    b.isDone = false;
    yield; // the other one says where
    if (b.goal) yield* walkTo(b, b.goal);
    b.goal = null;
    for (let time = 0; !b.isDone && time < 30; time += yield) b.pose = b.order || Avatar.move(b.person.avatar, 'idle', time / 2.6);
    b.dir = dir;
  }

  const met = new Set(); // every pair once per visit
  let forced = null; // asked for in the console
  function greet(w) {
    const mine = idOf(w.person);
    if (!mine || w.act || w.wait > 0 || w.going !== 'walk' || !isInside(w)) return;
    for (const other of free(w)) {
      const theirs = idOf(other.person);
      const pair = MEETINGS[`${mine} ${theirs}`] ? `${mine} ${theirs}` : `${theirs} ${mine}`;
      if (!MEETINGS[pair] || met.has(pair) || (forced ? forced !== pair : Math.abs(other.x - w.x) > 170)) continue;
      met.add(pair);
      forced = null;
      const [a, b] = pair.startsWith(`${mine} `) ? [w, other] : [other, w];
      b.goal = undefined;
      begin(b, listening(b));
      begin(a, together(a, b, pick(MEETINGS[pair])));
      return;
    }
  }

  window.mieles.samen = (one, two) => {
    unlock('console');
    const pair = [`${one} ${two}`, `${two} ${one}`].find((name) => MEETINGS[name]);
    if (!pair) return Object.keys(MEETINGS).join(', ');
    if (isCalm) return '🧘';
    met.delete(pair);
    forced = pair;
    pair.split(' ').forEach((id, i) => {
      const here = walkers.find((w) => idOf(w.person) === id);
      if (here) {
        here.plan = null; // first this
        return;
      }
      const name = { mieles: 'Mielesgames', bart: 'Bartjebro', max: 'Melvin', pejoe: 'Pejoe', tomsom: 'Tomsom999' }[id];
      const lines = PEOPLE.find((friend) => friend.id === id)?.lines || [['Hoi.', 'Hi.']];
      add(own.find((person) => idOf(person) === id) || { avatar: Avatar.random(name), name, lines }, i ? 'right' : 'left').catch(() => {}); // on the way already
    });
    return '👋';
  };

  const wanted = {}; // asked for in the console
  const last = {}; // not the same twice in a row
  function plan(w, friend, kind) {
    last[friend.id] = kind || pick(Object.keys(friend.acts).filter((one) => one !== last[friend.id]));
    w.plan = { kind: last[friend.id], x: width() * (0.22 + Math.random() * 0.56) };
    w.visits = false;
  }

  for (const friend of PEOPLE) {
    window.mieles[friend.id] = (kind) => {
      unlock('console');
      const kinds = Object.keys(friend.acts);
      if (kind && !kinds.includes(kind)) return kinds.join(', ');
      if (isCalm) return '🧘';
      const w = walkers.find((one) => who(one.person.name) === friend && one.going !== 'in');
      if (w) {
        if (!w.act) plan(w, friend, kind);
      } else {
        wanted[friend.id] = { kind };
        const name = { bart: 'Bartjebro', max: 'Melvin', pejoe: 'Pejoe', tomsom: 'Tomsom999' }[friend.id];
        add(own.find((person) => who(person.name) === friend) || { avatar: Avatar.random(name), name, lines: friend.lines }, 'left').catch(() => {}); // on the way already
      }
      return '👋';
    };
  }

  return {
    lines: (name) => who(name)?.lines,
    meet(w) {
      const friend = who(w.person.name);
      if (!friend || forced?.split(' ').includes(friend.id) || (!wanted[friend.id] && Math.random() > CHANCE)) return;
      plan(w, friend, wanted[friend.id]?.kind);
      delete wanted[friend.id];
    },
    move(w) {
      greet(w);
      if (w.act || !w.plan || w.going !== 'walk' || w.wait > 0 || !isInside(w) || (w.x - w.plan.x) * w.dir < 0) return;
      const friend = who(w.person.name);
      if (!friend) return;
      const { kind } = w.plan;
      w.plan = null;
      begin(w, acting(w, friend, kind));
    },
  };
};
