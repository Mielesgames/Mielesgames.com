// More stunts for js/stunts.js, which loads this and lends its tools. The friends do something to the site itself.
//
//   verf         Bart and Pejoe paint the building. It stays, and it is a setting then: js/verf.js
//   muis         Max catches the arrow of your mouse, and Super Gerit gives you something else to click with
//   letters      Bart and Tomsom mend the sign. There is one letter left over
//   kantel       Mielesgames and Tomsom hang the site straight
//   afstand      Tomsom and Pejoe find a remote control
//   ramen        Pejoe makes pop-ups, and Mielesgames cleans them up
//   tabblad      Mielesgames climbs out of the page, into the tab of the browser
//   sneeuw       Bart and Max throw snow, also against your screen
//
// later(fn): puts something back, at the end or when it goes wrong. season: only then without the console.
window.Streken = function ({ home, building, road, walkers, say, begin, during, idle, land, snap, shake, isInside, clamp, mix, pick, width, size, put, pose, puppet, line, gather, frontStage, cheer, laugh, BLOCKY, later }) {
  const { both, t: words, load, toast, read } = window.Eggs;
  const root = document.documentElement;
  const still = (w, time) => Avatar.move(w.person.avatar, 'idle', time / 2.6);
  const typing = (time) => ({ rightArm: -74 + snap(time, 0.09) * 9, leftArm: -70 + snap(time, 0.09, 1) * 9, head: 8 });
  const at = (el, x, up, more = '') => { el.style.transform = `translate(${x}px, ${-up}px) translateX(-50%) ${more}`; };
  const smooth = (t) => t * t * (3 - 2 * t);
  // A place on the street, as a place on the screen
  const onScreen = (x, up) => { const ground = road.getBoundingClientRect(); return [ground.left + x, ground.bottom - up]; };
  // Something on the screen and not on the street
  function glue(html, className, where = document.body) {
    const el = document.createElement('div');
    el.className = className;
    el.innerHTML = html;
    where.append(el);
    later(() => el.remove());
    return el;
  }
  // The two of them next to each other, around x
  function* meet(a, b, x = a.x, apart = 60) {
    const middle = clamp(x, 130, width() - 130);
    yield* gather([a, b], [middle - apart, middle + apart]);
    [a.dir, b.dir] = [1, -1];
  }
  // The visitor can answer, but does not have to
  function* wait(w, seconds, isDone) {
    for (let time = 0; !isDone() && time < seconds; time += yield) w.pose = still(w, time);
  }

  const mouse = { x: innerWidth / 2, y: innerHeight / 3 };
  addEventListener('pointermove', (event) => { if (event.pointerType === 'mouse') Object.assign(mouse, { x: event.clientX, y: event.clientY }); }, { passive: true });

  const ARROW = '<svg viewBox="0 0 24 34" aria-hidden="true"><path fill="white" stroke="black" stroke-width="2" stroke-linejoin="round" d="M2 2v25l6-6 4 11 5-2-4-10h9z"/></svg>';
  const REMOTE = '<svg viewBox="0 0 22 56" aria-hidden="true"><rect x="2" y="2" width="18" height="52" rx="4" fill="#2b2b33" stroke="#000" stroke-width="3"/><circle cx="11" cy="11" r="3.5" fill="#e0312b"/><path fill="#cfd3da" d="M6 19h4v4H6zM12 19h4v4h-4zM6 26h4v4H6zM12 26h4v4h-4zM6 33h4v4H6zM12 33h4v4h-4zM6 42h10v5H6z"/></svg>';
  const ROLLER = '<svg viewBox="0 0 60 190" aria-hidden="true"><path fill="none" stroke="#8a5a2b" stroke-width="7" d="M30 188V60"/><path fill="none" stroke="#59606b" stroke-width="5" d="M30 62V46h24V20H46"/><rect x="4" y="8" width="42" height="24" rx="5" fill="var(--wet)" stroke="#000" stroke-width="3"/></svg>';
  const SPLAT = '<svg viewBox="0 0 170 150" aria-hidden="true"><path fill="#f2f7ff" stroke="#c5d6ee" stroke-width="4" d="M84 18c14-26 26 4 40 0s28 4 18 20 24 12 18 32-20 8-22 24 8 34-10 36-14-18-30-14-18 26-34 18 0-24-16-30-34 4-36-16 22-14 20-30-10-30 8-36 30 16 44-4z"/><circle cx="16" cy="30" r="8" fill="#f2f7ff"/><circle cx="154" cy="126" r="10" fill="#f2f7ff"/></svg>';

  return {
    verf: {
      cast: ['bart', 'pejoe'],
      isDone: () => read('verf-gevonden', false), // it is a setting now
      isPossible: () => !document.querySelector('.stunt-banner'),
      * act(b, p) {
        const cast = [b, p];
        if (!window.Verf) load('/js/verf.js').catch(() => {});
        yield* meet(b, p);
        yield* line(b, cast, b, ['Paars. Al jaren paars.', 'Purple. It has been purple for years.']);
        yield* line(b, cast, p, ['#372759, om precies te zijn.', '#372759, to be exact.']);
        yield* line(b, cast, b, ['Ik heb verf bij me.', 'I brought paint.'], 1.7);
        if (!window.Verf) return yield* line(b, cast, b, ['De verf is op.', 'I am out of paint.']);
        const { COLOURS, pot, now, find } = window.Verf;
        const others = Object.keys(COLOURS).filter((id) => id !== now());
        let chosen = null;
        const banner = glue(`<p>🎨 ${both(['Welke kleur krijgt het gebouw?', 'Which colour for the building?'])}</p>`, 'stunt-banner');
        for (const id of others) banner.append(pot(id, () => { chosen = id; }));
        yield* wait(b, 12, () => chosen);
        banner.remove();
        if (!chosen) {
          chosen = pick(others);
          yield* line(b, cast, b, ['Dan kies ik.', 'Then I will choose.'], 1.5);
        }

        // From the left to the right. The wall behind him is wet
        const wall = building.getBoundingClientRect();
        const ground = road.getBoundingClientRect();
        const [left, right] = [wall.left - ground.left, wall.right - ground.left];
        const layer = document.createElement('div');
        layer.className = 'verf-laag';
        layer.style.setProperty('--verf', COLOURS[chosen][3]);
        layer.style.clipPath = 'inset(0 100% 0 0)';
        building.classList.add('verf-nat');
        building.prepend(layer);
        const roller = put(ROLLER, 'set-prop');
        roller.style.setProperty('--wet', COLOURS[chosen][3]);
        roller.style.width = `${60 * size() * 1.4}px`;
        later(() => {
          layer.remove();
          roller.remove();
          building.classList.remove('verf-nat');
        });
        const paint = (time) => {
          const up = Math.abs(Math.sin(time * 5)) * 130;
          b.pose = { ...Avatar.move(b.person.avatar, 'walk', time * 2.2), rightArm: -128 - up * 0.25, leftArm: -100 };
          at(roller, b.x + b.dir * 34, b.lane + 110 * size() + up);
        };
        p.goal = clamp(left - 20, 60, width() - 60);
        const start = b.x;
        const first = clamp(left, 30, width() - 30);
        b.dir = Math.sign(first - start) || 1;
        yield* during(0.4 + Math.abs(first - start) / 420, (t, time) => { b.x = mix(start, first, t); paint(time); });
        b.dir = 1;
        const last = clamp(right, 30, width() - 30);
        say(b, ['Niet tegen de muur leunen!', 'Do not lean on the wall!'], 2.4);
        yield* during(clamp((last - first) / 230, 2.4, 5.5), (t, time) => {
          b.x = mix(first, last, t);
          paint(time);
          layer.style.clipPath = `inset(0 ${100 - 100 * t}% 0 0)`;
        });
        roller.remove();
        find(chosen);
        layer.remove();
        building.classList.remove('verf-nat');
        const together = clamp(last - 150, 130, width() - 130);
        yield* gather([b, p], [together + 60, together - 60]);
        [b.dir, p.dir] = [-1, 1];
        yield* line(b, cast, p, ['Ik leunde tegen de muur.', 'I leaned on the wall.']);
        toast('🎨', both(['Vers geverfd', 'Fresh paint']), both(['Een andere kleur? De potten staan nu in het taalmenu.', 'Another colour? The pots are in the language menu now.']));
        yield* line(b, cast, b, ['Natuurlijk leunde jij tegen de muur.', 'Of course you leaned on the wall.']);
      },
    },

    muis: {
      cast: ['max', 'gerit'],
      isPossible: () => matchMedia('(pointer: fine)').matches,
      * act(m, g) {
        const cast = [m, g];
        const ground = road.getBoundingClientRect();
        yield* meet(m, g, mouse.x - ground.left);
        yield* line(m, cast, m, ['Er vliegt daar steeds een pijltje.', 'There is an arrow flying around up there.']);
        yield* line(m, cast, g, ['Dat is een muis.', 'That is a mouse.'], 1.7);
        yield* line(m, cast, m, ['EEN MUIS?!', 'A MOUSE?!'], 1.2, (t, time) => { m.pose = { ...laugh(time), rightArm: 140, leftArm: -140 }; });

        const arrow = glue(ARROW, 'streek-muis');
        const point = ([x, y], turn = 0) => { arrow.style.transform = `translate(${x}px, ${y}px) rotate(${turn}deg)`; };
        point([-99, -99]);
        const hand = () => onScreen(m.x + m.dir * 22 * size(), m.lane + m.lift + 262 * size());
        // He jumps, and has it
        const [from, floor] = [m.x, ground.bottom];
        const [toX, toUp] = [clamp(mouse.x - ground.left, 60, width() - 60), Math.max(0, floor - mouse.y - m.lane - 250 * size())];
        m.talk = 0;
        yield* during(0.7, (t) => {
          m.x = mix(from, toX, t);
          m.lift = toUp * Math.sin(t * Math.PI * 0.5);
          m.pose = { rightArm: -170, leftArm: 20, rightLeg: 20, leftLeg: -16 };
        });
        root.classList.add('muis-weg');
        later(() => root.classList.remove('muis-weg'));
        const high = m.lift;
        yield* during(0.55, (t) => {
          m.lift = high * (1 - t * t);
          m.pose = { rightArm: -170, leftArm: -150 };
          point(hand());
        });
        m.lift = 0;
        shake();
        yield* land(m);
        const holding = (t, time) => {
          m.pose = { rightArm: -165 + snap(time, 0.12) * 6, leftArm: -8 };
          point(hand(), snap(time, 0.12) * 12);
        };
        g.goal = clamp(m.x + 120, 60, width() - 45);
        if (g.goal - m.x < 80) g.goal = m.x - 120;
        yield* line(m, cast, m, ['Ik heb hem!', 'Got it!'], 1.6, holding);
        [m.dir, g.dir] = [Math.sign(g.x - m.x) || 1, Math.sign(m.x - g.x) || -1];
        yield* line(m, cast, g, ['Nu heeft de bezoeker niks. Hier, een koekje.', 'Now the visitor has nothing. Here, a biscuit.'], 2.8, holding);
        yield* line(m, cast, m, ['Hij doet het ook hier!', 'It works here too!'], 1.6, holding);
        for (let i = 0; i < 4; i++) {
          const [x, y] = onScreen(clamp(m.x + (Math.random() - 0.5) * 340, 40, width() - 40), 330 * size() + Math.random() * 190);
          const tick = glue(both(['klik', 'click']), 'streek-klik');
          Object.assign(tick.style, { left: `${x}px`, top: `${y}px` });
          yield* during(0.45, (t, time) => {
            const [hx, hy] = hand();
            m.pose = { rightArm: -165 + 60 * Math.sin(t * Math.PI), leftArm: -8 };
            point([mix(hx, x, Math.sin(t * Math.PI)), mix(hy, y, Math.sin(t * Math.PI))]);
            void time;
          });
        }
        yield* line(m, cast, g, ['Geef eens terug. Die is niet van jou.', 'Give it back now. It is not yours.'], 2.2, holding);
        yield* line(m, cast, m, ['Oké, oké. Vangen!', 'Okay, okay. Catch!'], 1.3, holding);
        const [hx, hy] = hand();
        yield* during(0.8, (t) => { // back to wherever your hand is now
          point([mix(hx, mouse.x, t), mix(hy, mouse.y, t) - 120 * 4 * t * (1 - t)], 720 * t);
          m.pose = { rightArm: -165 + 130 * t, leftArm: -8 };
        });
        arrow.remove();
        root.classList.remove('muis-weg');
        yield* line(m, cast, g, ['Mag ik dat koekje terug?', 'Can I have that biscuit back?']);
        yield* line(m, cast, m, ['Er is op geklikt.', 'It has been clicked on.'], 1.9);
      },
    },

    letters: {
      cast: ['bart', 'tomsom'],
      isPossible: () => building.querySelector('.sign h1').textContent === 'Mielesgames' && !building.querySelector('.sign').matches('.held, .crooked'),
      * act(b, o) {
        const cast = [b, o];
        const sign = building.querySelector('.sign');
        const title = sign.querySelector('h1');
        const box = title.getBoundingClientRect();
        const ground = road.getBoundingClientRect();
        const middle = clamp(box.left + box.width / 2 - ground.left, 130, width() - 130);
        yield* gather(cast, [middle - 60, middle + 60]);
        [b.dir, o.dir] = [1, -1];
        yield* line(b, cast, b, ['De M zit los. Ik draai hem even vast.', 'The M is loose. Let me tighten it.']);
        yield* line(b, cast, o, ['Weet je zeker dat...', 'Are you sure that...'], 1.4);

        const text = title.textContent;
        title.innerHTML = [...text].map((letter) => `<span aria-hidden="true">${letter}</span>`).join('');
        title.setAttribute('aria-label', text);
        sign.classList.add('is-loose');
        const letters = [...title.children];
        later(() => {
          if (!title.querySelector('span[aria-hidden]')) return;
          title.textContent = text;
          title.removeAttribute('aria-label');
          sign.classList.remove('is-loose');
        });
        const places = letters.map((el) => el.getBoundingClientRect());
        const move = (i, x, y, turn = 0) => { letters[i].style.transform = `translate(${x}px, ${y}px) rotate(${turn}deg)`; };
        const down = places.map((one, i) => [snap(i, 1) * 60, ground.bottom - b.lane - one.bottom + 14 + snap(i, 1, 2) * 8, snap(i, 1, 3) * 80]);
        b.talk = o.talk = 0;
        b.order = null;
        o.order = (time) => ({ rightArm: 172, leftArm: -172, high: 0.86, x: snap(time, 0.06) * 2 });
        yield* during(1.1, (t, time) => {
          letters.forEach((el, i) => {
            const fall = clamp(time / 0.6 - i * 0.07, 0, 1) ** 2;
            move(i, down[i][0] * fall, down[i][1] * fall, down[i][2] * fall);
          });
          b.pose = { rightArm: 172, leftArm: -172, high: 0.86 };
        });
        shake();
        o.order = null;
        yield* idle(b, 1);
        yield* line(b, cast, o, ['Hij zat inderdaad los.', 'It was loose indeed.'], 2);
        yield* line(b, cast, b, ['Geen paniek. Ik weet nog hoe het was.', 'No panic. I remember how it was.'], 2.2);

        // S L I M E G A M E S, and an E
        const order = [5, 3, 1, 0, 2, 6, 7, 8, 9, 10];
        const over = 4;
        const total = order.reduce((sum, i) => sum + places[i].width, 0);
        const goals = [];
        let edge = box.left + (box.width - total) / 2;
        for (const i of order) {
          goals[i] = edge - places[i].left;
          edge += places[i].width;
        }
        o.order = typing;
        yield* during(2.6, (t, time) => {
          order.forEach((i, n) => {
            const go = smooth(clamp(t * 3.4 - n * 0.24, 0, 1));
            move(i, mix(down[i][0], goals[i], go), mix(down[i][1], 0, go) - 40 * Math.sin(go * Math.PI), mix(down[i][2], snap(i, 1, 5) * 5, go));
          });
          b.pose = { rightArm: -130 + snap(time, 0.1) * 30, leftArm: -110 + snap(time, 0.1, 1) * 30 };
        });
        shake();
        o.order = null;
        yield* line(b, cast, b, ['Zo. Slimegames.', 'There. Slimegames.'], 2);
        yield* line(b, cast, o, ['Er is een E over.', 'There is an E left over.'], 2);
        yield* line(b, cast, b, ['Er is altijd iets over. Dat hoort zo.', 'There is always something left over. That is normal.'], 2.6);
        yield* line(b, cast, o, ['Is dit niet een andere website?', 'Is this not a different website?'], 2.2);
        yield* line(b, cast, b, ['...Ctrl+Z.', '...Ctrl+Z.'], 1.3);
        yield* during(0.8, (t) => {
          letters.forEach((el, i) => {
            const go = smooth(t);
            const from = i === over ? down[i] : [goals[i], 0, snap(i, 1, 5) * 5];
            move(i, from[0] * (1 - go), from[1] * (1 - go) - 50 * Math.sin(go * Math.PI), from[2] * (1 - go));
          });
          b.pose = cheer(t);
        });
        title.textContent = text;
        title.removeAttribute('aria-label');
        sign.classList.remove('is-loose');
        shake();
        yield* line(b, cast, o, ['Ik had de E graag gehouden.', 'I would have liked to keep the E.'], 2.2);
      },
    },

    kantel: {
      cast: ['mieles', 'tomsom'],
      isPossible: () => !document.querySelector(':popover-open'),
      * act(m, o) {
        const cast = [m, o];
        yield* meet(m, o, width() / 2);
        yield* line(m, cast, m, ['Hangt deze site scheef?', 'Is this site crooked?'], 2);
        yield* line(m, cast, o, ['Eén graad. Hooguit.', 'One degree. At most.'], 1.9);
        yield* line(m, cast, m, ['Duw eens.', 'Give it a push.'], 1.2);
        const { body } = document;
        if (innerWidth > root.clientWidth) root.style.scrollbarGutter = 'stable'; // nothing jumps when the scrollbar goes
        root.style.overflow = 'hidden';
        body.style.transformOrigin = `50% ${scrollY + innerHeight / 2}px`;
        later(() => {
          Object.assign(root.style, { overflow: '', scrollbarGutter: '' });
          Object.assign(body.style, { rotate: '', transformOrigin: '' });
        });
        let now = 0;
        const turn = function* (goal, seconds, draw) {
          const from = now;
          yield* during(seconds, (t, time) => {
            now = mix(from, goal, smooth(t));
            body.style.rotate = `${now}deg`;
            (draw || (() => { m.pose = still(m, time); }))(t, time);
          });
        };
        const push = (t, time) => { m.pose = { ...Avatar.move(m.person.avatar, 'walk', time * 1.4), rightArm: -88, leftArm: -84, body: 16 }; };
        yield* turn(-6, 1.3, push);
        yield* line(m, cast, o, ['Iets te ver.', 'A bit too far.'], 1.6);
        yield* turn(5, 1.3, push);
        yield* line(m, cast, o, ['Nu de andere kant te ver.', 'Now too far the other way.'], 1.9);
        yield* line(m, cast, m, ['Dan doe ik het in één keer goed.', 'Then I will do it right in one go.'], 1.9);
        o.order = (time) => ({ rightArm: 160 + snap(time, 0.06) * 14, leftArm: -160 + snap(time, 0.06, 1) * 14 });
        m.talk = 0;
        yield* turn(180, 2.6, push);
        o.order = null;
        yield* idle(m, 0.5);
        yield* line(m, cast, m, ['Kijk. Recht.', 'Look. Straight.'], 2.4);
        yield* line(m, cast, o, ['De bezoeker hangt ondersteboven.', 'The visitor is upside down.'], 2.8);
        o.talk = 0;
        yield* turn(360, 2.6, push);
        body.style.rotate = '';
        shake();
        yield* line(m, cast, o, ['Eén graad scheef.', 'One degree off.'], 1.9);
        yield* line(m, cast, m, ['Laat maar.', 'Never mind.'], 1.6);
      },
    },

    afstand: {
      cast: ['tomsom', 'pejoe'],
      isPossible: () => true,
      * act(o, p) {
        const cast = [o, p];
        yield* meet(o, p);
        const remote = put(REMOTE, 'set-prop streek-remote');
        const tv = glue('<b></b><p></p><i></i><i></i><u></u>', 'streek-tv', root); // outside the page, so it keeps its colour
        const [label, subtitles, above, below, beam] = tv.children;
        later(() => {
          remote.remove();
          root.classList.remove('tv-grijs', 'tv-warm');
        });
        const hold = (press = 0) => {
          o.pose = { rightArm: -92 + press * 10, leftArm: -4 };
          at(remote, o.x + o.dir * 66 * size(), o.lane + 134 * size(), `rotate(${o.dir * 60}deg)`);
        };
        const holding = (t, time) => hold(Math.max(0, Math.sin(time * 9 - 1)) * (time < 0.6 ? 1 : 0));
        const press = (text) => { label.innerHTML = text; };
        yield* line(o, cast, o, ['Deze lag in de bosjes.', 'I found this in the bushes.'], 2, holding);
        yield* line(o, cast, p, ['Een afstandsbediening? Voor welke tv?', 'A remote control? For which TV?'], 2.2, holding);
        root.classList.add('tv-grijs');
        press(both(['KANAAL 1', 'CHANNEL 1']));
        yield* line(o, cast, p, ['O. Voor ons.', 'Oh. For us.'], 2, holding);
        root.classList.replace('tv-grijs', 'tv-warm');
        press(both(['KANAAL 2', 'CHANNEL 2']));
        yield* line(o, cast, o, ['Kanaal 2 is vakantie.', 'Channel 2 is a holiday.'], 2, holding);
        root.classList.remove('tv-warm');
        press('CC');
        const sub = (text) => { subtitles.innerHTML = both(text); };
        sub(['[spannende muziek]', '[tense music]']);
        yield* line(o, cast, p, ['Zijn dat ondertitels?', 'Are those subtitles?'], 2, holding);
        sub(['[jij kijkt naar je scherm]', '[you are looking at your screen]']);
        o.talk = p.talk = 0;
        yield* during(2.6, holding);
        subtitles.innerHTML = '';

        // Everybody stops, in the middle of whatever it is
        const others = walkers.filter((one) => !cast.includes(one) && !one.act && one.going === 'walk' && isInside(one));
        press(both(['▶ SPEEL', '▶ PLAY']));
        say(p, ['En met deze knop kun je zelfs de tijd stopz', 'And with this button you can even stop ti'], 1.4);
        p.order = (time) => ({ rightArm: 120 + Math.sin(time * 5) * 14, leftArm: -30, head: -5 });
        yield* during(1.4, holding);
        for (const one of others) {
          const frozen = Avatar.move(one.person.avatar, 'walk', one.step / (Math.PI * 2));
          begin(one, puppet(one, 30));
          one.order = () => frozen;
          one.isPaused = true;
        }
        yield* during(0.05, holding); // the puppets have started, and forgot what they were told
        for (const one of others) { const frozen = Avatar.move(one.person.avatar, 'walk', one.step / (Math.PI * 2)); one.order = () => frozen; }
        later(() => { for (const one of others) one.isDone = true; });
        p.order = () => ({ rightArm: 128, leftArm: -30, head: -5 });
        press(both(['❚❚ PAUZE', '❚❚ PAUSE']));
        yield* during(1.6, holding);
        yield* line(o, cast, o, ['Wat een rust.', 'So peaceful.'], 2, holding);
        yield* line(o, cast, o, ['Dit had ik jaren geleden moeten vinden.', 'I should have found this years ago.'], 2.6, holding);
        press(both(['▶ SPEEL', '▶ PLAY']));
        for (const one of others) one.isDone = true;
        p.order = null;
        yield* line(o, cast, p, ['etten. Handig, toch?', 'me. Handy, right?'], 2, holding);
        yield* line(o, cast, o, ['En die rode?', 'And the red one?'], 1.5, holding);
        yield* line(o, cast, p, ['NIET DE RO', 'NOT THE RE'], 0.8, holding);

        // The picture of an old TV that goes off
        press('');
        yield* during(0.35, (t) => { above.style.height = below.style.height = `${50 * t}%`; hold(1); });
        yield* during(0.45, (t) => { beam.style.width = `${80 * (1 - t)}vw`; });
        beam.style.width = '0';
        yield* idle(o, 0.7);
        const signal = document.createElement('em');
        signal.innerHTML = both(['Geen signaal. Heb je al op de kip gedrukt?', 'No signal. Did you try pressing the chicken?']);
        tv.append(signal);
        yield* during(2.6, () => hold());
        signal.remove();
        yield* during(0.4, (t) => { above.style.height = below.style.height = `${50 * (1 - t)}%`; hold(); });
        tv.remove();
        yield* line(o, cast, p, ['Terug in de bosjes ermee.', 'Back into the bushes with it.'], 2, holding);
        o.talk = 0;
        const { x, lane, dir } = o;
        yield* during(0.8, (t) => {
          at(remote, x - dir * 520 * t, lane + 134 * size() + 260 * 4 * t * (1 - t) * 0.8, `rotate(${900 * t}deg)`);
          o.pose = { rightArm: 150 * t, body: -8 };
        });
        remote.remove();
      },
    },

    ramen: {
      cast: ['pejoe', 'mieles'],
      isPossible: () => !document.querySelector('.stunt-banner, :popover-open'),
      * act(p, m) {
        const cast = [p, m];
        yield* meet(p, m);
        yield* line(p, cast, p, ['Ik heb pop-ups gemaakt. Behulpzame.', 'I made pop-ups. Helpful ones.'], 2.2);
        yield* line(p, cast, m, ['Bestaan die?', 'Do those exist?'], 1.5);
        const ASKS = [
          [['Vraagje', 'Question'], ['Weet je zeker dat je deze website aan het bekijken bent?', 'Are you sure that you are looking at this website?'], [['Ja', 'Yes'], ['Ook ja', 'Also yes']]],
          [['Melding', 'Notification'], ['Er zijn geen meldingen. Wil je daar een melding van?', 'There are no notifications. Do you want a notification about that?'], [['Graag', 'Please'], ['Meld me dat later', 'Notify me later']]],
          [['Dit venster', 'This window'], ['Dit venster heeft geen doel. Net als de vorige.', 'This window has no purpose. Just like the previous one.'], [['Geeft niks', 'That is fine']]],
          [['Bijna klaar', 'Almost done'], ['Hoe tevreden ben je over het vorige venster?', 'How happy are you with the previous window?'], [['Heel', 'Very'], ['Het was een venster', 'It was a window']]],
        ];
        let answers = 0;
        p.order = null;
        for (const [i, [title, text, options]] of ASKS.entries()) {
          say(p, i ? pick([['Nog eentje!', 'One more!'], ['En deze!', 'And this one!'], ['Deze is ook leuk!', 'This one is nice too!']]) : ['Kijk!', 'Look!'], 1.4);
          let isDone = false;
          const raam = glue(`<b>${both(title)}</b><p>${both(text)}</p><div></div>`, 'streek-raam');
          raam.setAttribute('role', 'dialog');
          raam.setAttribute('aria-label', words(title));
          for (const option of options) {
            const button = document.createElement('button');
            button.type = 'button';
            button.innerHTML = both(option);
            button.addEventListener('click', () => { isDone = true; answers += 1; }, { once: true });
            raam.lastChild.append(button);
          }
          const free = [innerWidth - raam.offsetWidth - 16, innerHeight - raam.offsetHeight - 220];
          Object.assign(raam.style, { left: `${mix(16, Math.max(16, free[0]), [0.2, 0.75, 0.45, 0.1][i])}px`, top: `${mix(90, Math.max(90, free[1]), [0.3, 0.1, 0.8, 0.5][i])}px` });
          for (let time = 0; !isDone && time < 7; time += yield) p.pose = typing(time);
          if (!isDone && !raam.matches(':hover')) { // nobody? Then he does it
            p.talk = 0;
            say(m, pick([['Weg ermee.', 'Away with it.'], ['Hup. Van de muur.', 'Off the wall you go.'], ['Ik test of hij valt.', 'I am testing if it falls.']]), 1.3);
            yield* during(0.4, (t) => { m.order = () => ({ rightArm: -150 * Math.sin(t * Math.PI), body: 8 }); p.pose = still(p, t); });
            m.order = null;
          }
          raam.classList.add('is-gone');
          yield* idle(p, 0.8);
          raam.remove();
        }
        yield* line(p, cast, p, answers > 1 ? [`${answers} antwoorden! Mijn beste onderzoek ooit.`, `${answers} answers! My best survey ever.`] : ['Bijna niemand klikte. Dat is ook een resultaat.', 'Almost nobody clicked. That is a result too.'], 2.6);
        yield* line(p, cast, m, ['En wat doe je ermee?', 'And what will you do with it?'], 1.8);
        yield* line(p, cast, p, ['Een pop-up maken met de uitslag.', 'Make a pop-up with the outcome.'], 2.2);
      },
    },

    tabblad: {
      cast: ['mieles', 'gerit'],
      isPossible: () => innerWidth > 700 && !document.querySelector(':popover-open'), // a phone has no tabs that you see
      * act(m, g) {
        const cast = [m, g];
        yield* meet(m, g, width() * 0.24);
        yield* line(m, cast, m, ['Weet je wat er boven de site zit?', 'Do you know what is above the site?'], 2);
        yield* line(m, cast, g, ['De bakker?', 'The bakery?'], 1.5);
        yield* line(m, cast, m, ['Het tabblad. Ik ga even kijken.', 'The tab. I am going to have a look.'], 2);
        const stage = frontStage();
        stage.up([m]);
        later(() => stage.down([m]));
        const top = road.getBoundingClientRect().bottom + 30;
        g.order = () => ({ head: -18 });
        m.talk = 0;
        yield* during(clamp(top / 420, 1.4, 2.6), (t, time) => {
          stage.follow();
          m.lift = top * t;
          m.pose = { ...BLOCKY, wide: Math.floor(time / 0.2) % 2 ? 1 : 0.38 };
        });

        // He is really there: his face, and what he says
        const old = document.title;
        const icon = document.querySelector('link[rel="icon"]');
        const picture = icon?.getAttribute('href');
        later(() => {
          document.title = old;
          icon?.setAttribute('href', picture);
        });
        if (icon) {
          Avatar.draw(m.person.avatar).then((big) => {
            if (document.title === old || !m.act) return;
            const small = Object.assign(document.createElement('canvas'), { width: 64, height: 64 });
            const scale = big.width / Avatar.WIDTH;
            small.getContext('2d').drawImage(big, 10 * scale, 0, 110 * scale, 110 * scale, 0, 0, 64, 64);
            icon.setAttribute('href', small.toDataURL());
          }).catch(() => {});
        }
        const shout = function* (text, one, answer) {
          document.title = words(text);
          m.pose = still(m, 0);
          yield* idle(m, 0.7);
          if (answer) yield* line(m, cast, one, answer, 2.6);
          else yield* idle(m, 2);
        };
        yield* shout(['👋 Hoi! Ik zit in het tabblad', '👋 Hi! I am in the tab'], g, ['Kijk! Daarboven! In het tabblad!', 'Look! Up there! In the tab!']);
        yield* shout(['🧍 Krap hier', '🧍 Tight in here'], g, ['Zijn er koekjes?', 'Are there any cookies?']);
        yield* shout(['🍪 Ja. Van heel het internet', '🍪 Yes. From the whole internet'], g, ['IK KOM ERAAN.', 'I AM COMING UP.']);
        yield* shout(['❌ Wat doet dit kruisje?', '❌ What does this cross do?'], g, ['NIET AANKOMEN.', 'DO NOT TOUCH IT.']);
        g.order = null;
        document.title = old;
        icon?.setAttribute('href', picture);
        yield* during(0.75, (t, time) => {
          stage.follow();
          m.lift = top * (1 - t * t);
          m.pose = { rightArm: 160 + snap(time, 0.05) * 14, leftArm: -160 + snap(time, 0.05, 1) * 14, spin: 360 * t };
        });
        m.lift = 0;
        shake();
        yield* during(1.2, (t) => { m.pose = pose('death', 'pannenkoek', Math.min(1, 0.3 + t)); });
        stage.down([m]);
        yield* land(m);
        yield* line(m, cast, g, ['En mijn koekje?', 'And my cookie?'], 1.6);
        yield* line(m, cast, m, ['Geweigerd.', 'Rejected.'], 1.8);
      },
    },

    sneeuw: {
      cast: ['bart', 'max'],
      season: () => [11, 0, 1].includes(new Date().getMonth()),
      isPossible: () => true,
      * act(b, m) {
        const cast = [b, m];
        const middle = width() / 2;
        const apart = Math.min(230, width() * 0.32);
        yield* gather(cast, [middle - apart, middle + apart]);
        [b.dir, m.dir] = [1, -1];
        yield* line(b, cast, b, ['Max. Kijk eens wat ik heb.', 'Max. Look what I have.'], 1.8);
        yield* line(b, cast, m, ['Is dat... sneeuw?', 'Is that... snow?'], 1.5);
        b.talk = m.talk = 0;
        const splats = [];
        const splat = (left, top) => {
          const el = glue(SPLAT, 'streek-klodder');
          Object.assign(el.style, { left: `${left}px`, top: `${top}px` });
          el.addEventListener('click', () => el.classList.add('is-gone')); // wipe it off yourself
          splats.push(el);
        };
        // From one of them to the other, and past him
        const thrown = function* (one, spots) {
          const ball = put('', 'set-prop streek-bal');
          const other = one === b ? m : b;
          const start = [one.x + one.dir * 40, one.lane + 200 * size()];
          const [toX, toUp, near] = spots;
          yield* during(near ? 0.62 : 0.55, (t, time) => {
            at(ball, mix(start[0], toX, t), mix(start[1], toUp, t) + 70 * 4 * t * (1 - t), near ? `scale(${1 + 5 * t * t})` : '');
            const arm = { rightArm: mix(150, -120, Math.min(1, t * 3)), body: 8 };
            const duck = t > 0.4 && near ? { high: 0.6, head: 14, rightArm: 40, leftArm: -40 } : null;
            if (one === b) {
              b.pose = arm;
              m.order = duck ? () => duck : null;
            } else {
              m.order = () => arm;
              b.pose = duck || still(b, time);
            }
          });
          ball.remove();
          if (near) splat(...onScreen(toX, toUp));
          else {
            other.lift = 0;
            shake();
            const cold = (time) => ({ x: snap(time, 0.05) * 3, rightArm: 60, leftArm: -60, head: -10 });
            yield* during(0.7, (t, time) => {
              if (other === b) b.pose = cold(time);
              else { m.order = cold; b.pose = laugh(time); }
            });
          }
          m.order = null;
          yield* idle(b, 0.25);
        };
        const high = Math.min(home.clientHeight, innerHeight) * 0.5;
        yield* thrown(b, [m.x, m.lane + 190 * size()]);
        yield* thrown(m, [middle - apart * 0.6, high, true]);
        yield* thrown(b, [middle + apart * 0.7, high * 1.15, true]);
        yield* thrown(m, [b.x, b.lane + 190 * size()]);
        yield* thrown(m, [middle, high * 0.95, true]);
        yield* line(b, cast, m, ['O nee. Dat was het scherm.', 'Oh no. That was the screen.'], 2);
        yield* line(b, cast, b, ['Sorry! Ik veeg het wel even weg.', 'Sorry! Let me wipe that off.'], 2.2);
        b.talk = 0;
        for (const el of splats) {
          yield* during(0.35, (t, time) => { b.pose = { rightArm: -140 + Math.sin(time * 18) * 30, leftArm: -10 }; });
          el.classList.add('is-gone');
        }
        yield* line(b, cast, m, ['Er zit nog een veeg.', 'There is still a smudge.'], 1.8);
        yield* line(b, cast, b, ['Die zat er al.', 'That was there already.'], 2);
        for (const el of splats) el.remove();
      },
    },
  };
};
