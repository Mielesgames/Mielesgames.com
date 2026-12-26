// What happens when Pejoe programs a bit too much, on the street of the homepage. js/vrienden.js loads this and lends its tools.
//
//   zwartgat  0 / 0. That is a black hole. Press Ctrl+Z (or the hole) to undo it: achievement
//   later     he goes on where it says "// later afmaken", and builds a rocket
//   knopje    a very big machine for a very small thing. It has a real button
//   kloon     a loop without a break
//   poes      he meets a cat, and takes pictures of it. Not to program anything. Just because
//
// In the console: mieles.pejoe('zwartgat').
window.Pejoe = function ({ home, building, road, walkers, put, say, tell, size, begin, puppet, during, idle, walkTo, land, snap, hold, shake, isInside, clamp, mix, pick, width, pose, above }) {
  const { both, unlock } = window.Eggs;
  const typing = (time) => ({ rightArm: -74 + snap(time, 0.09) * 9, leftArm: -70 + snap(time, 0.09, 1) * 9, head: 8, body: 3 });
  const cheer = (t, time) => pose('win', 'juichen', time);

  // The screen above his head, with text that appears while he types
  function editor(w) {
    const el = put('', 'friend-code');
    el.style.transform = `translate(${w.x}px, ${-above(w)}px)`;
    let text = '';
    return {
      el,
      * type(more, seconds) {
        const from = text;
        yield* during(seconds, (t, time) => {
          el.textContent = `${from}${more.slice(0, Math.floor(more.length * t))}${time % 0.5 < 0.25 ? '█' : ' '}`;
          w.pose = typing(time);
        });
        text += more;
        el.textContent = text;
      },
      erase(end) { text = text.slice(0, -end.length); },
      remove() { el.remove(); },
    };
  }

  const ROCKET = `<svg viewBox="0 0 60 120" aria-hidden="true"><g stroke="#000" stroke-width="3" stroke-linejoin="round">
    <path fill="#c0392b" d="M16 70 3 98l14-4zM44 70l13 28-14-4z"/><path fill="#e9e3f7" d="M30 3c14 16 17 34 17 52 0 16-3 30-6 40H19c-3-10-6-24-6-40C13 37 16 19 30 3z"/>
    <path fill="#c0392b" d="M30 3c6 7 10 14 12.500 22h-25C20 17 24 10 30 3z"/><circle cx="30" cy="47" r="8" fill="#8fd3f0"/><path fill="#5b4790" d="M21 95h18v7H21z"/></g>
    <path class="flame" fill="#ffd84a" stroke="#e0651f" stroke-width="3" stroke-linejoin="round" d="M22 103h16l-8 16z"/></svg>`;
  const MACHINE = `<svg viewBox="0 0 220 200" aria-hidden="true"><g stroke="#000" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
    <path fill="none" stroke-width="13" d="M40 78V34h58v26M176 90V22h-42v40"/><path fill="none" stroke="#b7950b" stroke-width="7" d="M40 78V34h58v26M176 90V22h-42v40"/>
    <rect x="16" y="76" width="188" height="112" rx="6" fill="#5b4790"/><rect x="58" y="50" width="96" height="30" fill="#e9e3f7"/><path fill="none" stroke="#c0392b" d="M66 68l12-8 10 10 14-16 12 14 14-8 16 6"/>
    <g class="gear"><circle cx="54" cy="116" r="22" fill="#b7950b" stroke-dasharray="9 5" stroke-width="7"/><circle cx="54" cy="116" r="8" fill="#1d1336"/></g>
    <g class="gear is-back"><circle cx="96" cy="140" r="17" fill="#c9c2dd" stroke-dasharray="7 5" stroke-width="6"/><circle cx="96" cy="140" r="6" fill="#1d1336"/></g>
    <path fill="#1d1336" d="M130 146h58v26h-58z"/><circle cx="24" cy="70" r="7" fill="#e0312b"/><circle cx="196" cy="70" r="7" fill="#2ecc71"/><path fill="#372759" d="M30 188h22v10H30zM168 188h22v10h-22z"/></g></svg>`;

  // The drawings are Claude's: TEKENLIJST.md
  const cat = (fur, light) => `<svg viewBox="0 0 110 100" aria-hidden="true"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path class="poes-staart" fill="none" stroke-width="13" d="M30 88C2 88 4 58 18 48"/><path class="poes-staart" fill="none" stroke="${fur}" stroke-width="6" d="M30 88C2 88 4 58 18 48"/><path fill="${fur}" d="M26 94c-4-34 14-50 34-50s30 18 28 50z"/><path fill="${light}" d="M58 94c-4-18 2-30 12-30s16 12 14 30z"/><path fill="${fur}" d="M44 14l12 12h20l12-12 4 26c0 14-12 20-26 20S42 54 42 40z"/><path fill="none" stroke-width="3" d="M58 48q4 5 8 0 4 5 8 0M40 44l-14-3M41 50l-13 3M92 44l12-3M91 50l12 3"/><path fill="#ff9bc4" stroke-width="2" d="M63 43h6l-3 4z"/></g><circle cx="57" cy="37" r="4" fill="#1d1336"/><circle cx="77" cy="37" r="4" fill="#1d1336"/></svg>`;
  const CATS = [['#f0a04b', '#ffe2b8'], ['#4a4458', '#e9e3f7'], ['#b9b4c6', '#ffffff'], ['#fff3d6', '#ffffff']];
  const PHONE = '<svg viewBox="0 0 40 60" aria-hidden="true"><path fill="#1d1336" stroke="#1d1336" stroke-width="4" stroke-linejoin="round" d="M6 4h28v52H6z"/><circle cx="14" cy="13" r="4" fill="#8fd3f0"/></svg>';
  let photos = 4811; // so far

  const acts = {
    // For the collection
    * poes(w) {
      const way = clamp(w.x + w.dir * 170, 80, width() - 80) === w.x + w.dir * 170 ? w.dir : -w.dir;
      w.dir = way;
      const look = pick(CATS);
      const one = put(cat(...look), 'friend-poes');
      const phone = put(PHONE, 'friend-mobiel');
      const at = { x: w.x + way * 165 * size(), dir: -way, lift: 0 };
      const show = () => {
        one.style.width = `${86 * size()}px`;
        one.style.transform = `translate(${at.x}px, ${-w.lane - at.lift}px) translate(-50%, 0) scaleX(${at.dir})`;
      };
      const film = () => { const isLow = w.pose.body > 20; phone.style.width = `${38 * size()}px`; phone.style.transform = `translate(${w.x + way * (isLow ? 84 : 112) * size()}px, ${-w.lane - (isLow ? 62 : 124) * size()}px) translate(-50%, 0)`; };
      const flash = function* (pose) {
        yield* during(0.7, () => { w.pose = pose; film(); });
        const light = put('', 'friend-flits');
        light.style.transform = `translate(${at.x}px, ${-w.lane - 40 * size()}px)`;
        yield* during(0.25, () => { w.pose = pose; film(); });
        light.remove();
        photos += 1;
      };
      phone.hidden = true;
      show();
      let print = null;
      try {
        yield* tell(w, pick([['KAT.', 'CAT.'], ['Stop alles. Een poes.', 'Stop everything. A cat.'], ['O! Hallo jij!', 'Oh! Hello you!']]), 1.5);
        phone.hidden = false;
        say(w, ['Blijf zitten. Blijf zitten. Goed zo.', 'Stay. Stay. Good.'], 1.8);
        yield* flash({ rightArm: -92, leftArm: -80, head: 4 });
        yield* flash({ rightArm: -78, leftArm: -66, body: 26, head: -8 });
        // It does not work for free
        at.dir = way;
        show();
        yield* during(0.8, () => { film(); });
        say(w, ['Nu alleen je rug. Ook mooi.', 'Only your back now. Lovely too.'], 1.8);
        yield* flash({ rightArm: -78, leftArm: -66, body: 26, head: -8 });
        const from = at.x;
        yield* during(0.7, (t) => { at.x = from + way * 60 * size() * t; at.lift = 40 * size() * 4 * t * (1 - t); show(); film(); });
        at.dir = -way;
        show();
        yield* flash({ rightArm: -78, leftArm: -66, body: 34, head: -14, y: -4 });
        phone.hidden = true;
        // The best one
        print = put(`<div>${cat(...look)}</div><b>${photos}</b>`, 'friend-foto');
        print.style.transform = `translate(${w.x}px, ${-above(w) - 60}px) translate(-50%, 0)`;
        print.classList.toggle('is-wazig', Math.random() < 0.4);
        yield* tell(w, print.classList.contains('is-wazig') ? ['Bewogen. Mijn beste ooit.', 'Blurry. My best one ever.'] : [`Foto ${photos}. Ik heb nog plek voor drie.`, `Picture ${photos}. I have room for three more.`], 2.6);
        yield* during(0.6, (t, time) => { w.pose = { body: 30, rightArm: -52 + Math.sin(time * 16) * 8, head: 8 }; });
        yield* tell(w, ['Dag poes. Dag. Dag. Nog eentje dan.', 'Bye cat. Bye. Bye. Okay, one more.'], 2.2);
      } finally {
        phone.remove();
        print?.remove();
        one.classList.add('is-weg');
        setTimeout(() => one.remove(), 700);
      }
    },

    // Everything goes in. And, with some luck, out again
    * zwartgat(w) {
      const isCentered = window.Wereld?.isCentered() !== false;
      if (!isCentered || building.querySelector('.held, .crooked')) return yield* acts.later(w);
      window.Wereld?.lock(true);
      yield* walkTo(w, clamp(w.x, Math.min(180, width() / 2), Math.max(width() - 180, width() / 2)));
      yield* tell(w, ['Ik reken even uit hoeveel taart iedereen krijgt.', 'Let me work out how much cake everybody gets.'], 2.4);
      const screen = editor(w);
      yield* screen.type('const taart = 0;\nconst gasten = 0;\n\nconst stuk = ', 2.4);
      yield* screen.type('0 / 0;', 1);
      yield* tell(w, ['Hm. Delen door nul. Dat geeft vast gewoon NaN.', 'Hm. Dividing by zero. That probably just gives NaN.'], 2.6);

      const middle = [w.x, Math.min(home.clientHeight * 0.62, above(w) + 150)];
      const hole = put('<button type="button" tabindex="-1" aria-label="Ctrl+Z"></button>', 'friend-hole');
      const grow = (much) => { hole.style.transform = `translate(${middle[0]}px, ${-middle[1]}px) scale(${Math.max(0.01, much)})`; };
      grow(0);
      const start = above(w);
      yield* during(0.9, (t) => { // the screen goes first
        screen.el.style.transform = `translate(${w.x}px, ${-mix(start, middle[1], t)}px) rotate(${t * t * 540}deg) scale(${Math.max(0.01, 1 - t)})`;
        grow(t * 0.35);
        w.pose = { rightArm: 120, leftArm: -120, head: -14 };
      });
      screen.remove();
      shake();
      say(w, ['Dat is geen NaN.', 'That is not NaN.'], 2);

      const others = walkers.filter((one) => one !== w && !one.act && one.going === 'walk' && isInside(one));
      for (const one of others) {
        begin(one, puppet(one));
        one.home = one.x;
        one.order = (time) => ({ spin: time * 260, rightArm: 150, leftArm: -150, rightLeg: 30, leftLeg: -30 });
      }
      const things = ['.now-playing', '.about-me', '.windows li:nth-child(1) a', '.windows li:nth-child(4) a', '.sans', '.windows li:nth-child(2) a', '.windows li:nth-child(3) a', '.sign']
        .map((one) => building.querySelector(one)).filter(Boolean).map((el) => ({ ...hold(el), isSign: el.matches('.sign') }));
      const all = things.length + others.length;
      const LONG = 1.5 + all * 0.32;
      // Where something is after so many seconds: in a spiral, smaller and smaller
      const way = (x, up, i, time) => {
        const s = clamp((time - i * 0.32) / 1.5, 0, 1) ** 2;
        const [dx, dy] = [x - middle[0], up - middle[1]];
        const [c, d] = [Math.cos(s * 4), Math.sin(s * 4)];
        return { x: middle[0] + (dx * c - dy * d) * (1 - s), up: middle[1] + (dx * d + dy * c) * (1 - s), s };
      };
      const swirl = (time) => {
        things.forEach((one, i) => {
          const at = way(one.x, one.up, i + others.length, time);
          one.at(at.x, at.up, at.s * 620, Math.max(0.001, 1 - at.s));
        });
        others.forEach((one, i) => {
          const at = way(one.home, one.lane + 100, i, time);
          one.x = at.x;
          one.lift = Math.max(0, at.up - one.lane - 100 * (1 - at.s));
          one.scale = Math.max(0.01, 1 - at.s);
        });
        grow(0.35 + 0.65 * Math.min(1, time / LONG));
      };
      const hanging = (time) => { // he is too low to go in. Just
        w.lift = 26 + Math.sin(time * 5) * 14;
        w.pose = { rightArm: 165 + snap(time, 0.06) * 10, leftArm: -165 + snap(time, 0.06, 1) * 10, rightLeg: Math.sin(time * 11) * 34, leftLeg: -Math.sin(time * 11) * 34, head: -14 };
      };
      let isUndone = false;
      const undo = (event) => {
        if (event.type === 'keydown') {
          if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'z' || event.target.closest?.('input, textarea')) return;
        } else { // what went in lies in front of the hole, so look at the place and not at what was clicked
          const box = hole.firstChild.getBoundingClientRect();
          if (Math.hypot(event.clientX - (box.left + box.right) / 2, event.clientY - (box.top + box.bottom) / 2) > 110) return;
          event.stopPropagation();
        }
        event.preventDefault();
        isUndone = true;
      };
      window.addEventListener('keydown', undo, true);
      window.addEventListener('click', undo, true);
      let clock = 0;
      try {
        while (clock < LONG && !isUndone) {
          swirl(clock);
          hanging(clock);
          if (clock > 2.2 && w.talk <= 0) say(w, ['CTRL+Z! DRUK OP CTRL+Z! Of op dat gat!', 'CTRL+Z! PRESS CTRL+Z! Or that hole!'], 9);
          clock += yield;
        }
        for (let time = 0; time < 7 && !isUndone; time += yield) hanging(clock + time);
      } finally {
        window.removeEventListener('keydown', undo, true);
        window.removeEventListener('click', undo, true);
      }
      w.talk = 0;
      if (isUndone) unlock('zwartgat');
      else say(w, ['Laat maar, ik kan er net bij!', 'Never mind, I can just reach it!'], 1.6);
      shake();
      const far = Math.min(clock, LONG);
      const high = w.lift;
      yield* during(1.5, (t) => { // the same way back, but faster
        swirl(far * (1 - t));
        w.lift = high * (1 - t);
        w.pose = { rightArm: 40, leftArm: -40, head: -10 };
      });
      yield* during(0.25, (t) => grow(0.35 * (1 - t)));
      hole.remove();
      w.lift = 0;
      for (const one of others) {
        Object.assign(one, { x: one.home, lift: 0, scale: 1, order: null });
        one.isDone = true;
      }
      for (const one of things) if (!one.isSign) one.drop();
      const sign = things.find((one) => one.isSign);
      sign?.at(sign.x, sign.up, 180);
      yield* land(w);
      yield* tell(w, ['Zo. Precies zoals het was.', 'There. Exactly as it was.'], 2.3);
      if (sign) {
        yield* during(1.1, () => { w.pose = { head: -18, rightArm: 6, leftArm: -6 }; });
        say(w, ['...Bijna.', '...Almost.'], 1.6);
        yield* during(0.6, (t) => sign.at(sign.x, sign.up, 180 + 180 * t));
        sign.drop();
        shake();
        yield* idle(w, 1);
      }
      window.Wereld?.lock(false);
      yield* tell(w, ['Er was trouwens geen taart.', 'There was no cake, by the way.'], 2.2);
    },

    * later(w) {
      yield* walkTo(w, clamp(w.x, 160, width() - 160));
      const screen = editor(w);
      const LATER = '// later afmaken';
      yield* screen.type('function bouwRaket() {\n  romp(); vleugels();\n  ', 2.2);
      yield* screen.type(LATER, 1);
      yield* tell(w, ['Zo. Klaar voor vandaag.', 'There. Done for today.'], 1.9);
      yield* during(1.3, () => { w.pose = { head: 14, rightArm: 6, leftArm: -6 }; }); // it looks back at him
      yield* tell(w, ['Nee. Vandaag IS het later.', 'No. Today IS later.'], 2.1);
      screen.erase(LATER);
      yield* screen.type('motor(3000);\n  raampje("rond");\n  aftellen();\n}', 2.6);
      const x = clamp(w.x + w.dir * 130 * size(), 50, width() - 50);
      const rocket = put(ROCKET, 'friend-rocket');
      rocket.style.width = `${90 * size()}px`;
      const at = (px, up, turn = 0, much = 1) => { rocket.style.transform = `translate(${px}px, ${-up}px) translateX(-50%) rotate(${turn}deg) scale(${much})`; };
      yield* during(0.6, (t) => {
        at(x, w.lane, 0, Math.max(0.01, t < 0.7 ? t * 1.6 : 1.12 - 0.12 * ((t - 0.7) / 0.3)));
        w.pose = { rightArm: -120, leftArm: -20 };
      });
      screen.remove();
      for (const word of ['3', '2', '1']) {
        w.talk = 0;
        say(w, [word, word], 0.7);
        yield* during(0.7, (t, time) => {
          at(x + snap(time, 0.05) * 2, w.lane);
          w.pose = { rightArm: 150, leftArm: -10, head: -8 };
        });
      }
      rocket.classList.add('is-on');
      shake();
      const top = home.clientHeight + 160;
      yield* during(2.2, (t, time) => {
        at(x + snap(time, 0.05) * 3 * (1 - t), w.lane + (top - w.lane) * t * t * t);
        w.pose = { ...cheer(t, time), head: -20 };
      });
      yield* tell(w, ['HIJ VLIEGT! Ik heb iets AFGEMAAKT!', 'IT FLIES! I FINISHED something!'], 2.4);
      yield* tell(w, ['Alleen de landing nog. Dat doe ik later.', 'Only the landing is left. I will do that later.'], 2.4);
      const fall = clamp(w.x - w.dir * 120 * size(), 60, width() - 60);
      rocket.classList.remove('is-on');
      yield* during(0.8, (t) => {
        at(fall, mix(top, w.lane - 18, t * t), 180);
        w.pose = { head: -20, rightArm: 6, leftArm: -6 };
      });
      shake(); // nose first
      yield* during(0.7, (t, time) => {
        at(fall, w.lane - 18, 180 + Math.sin(time * 26) * 9 * (1 - t));
        w.pose = { y: -46 * Math.sin(Math.min(1, t * 2) * Math.PI), rightArm: 150, leftArm: -150 };
      });
      yield* tell(w, ['Oké. Later is best snel.', 'Okay. Later is quite soon.'], 2.3);
      yield* during(0.4, (t) => at(fall, w.lane - 18, 180, Math.max(0.01, 1 - t)));
      rocket.remove();
    },

    * knopje(w) {
      yield* walkTo(w, clamp(w.x, Math.min(190, width() / 2), Math.max(width() - 190, width() / 2)));
      const screen = editor(w);
      yield* screen.type('// iets kleins:\n// zeg "hoi"\n', 1.6);
      yield* tell(w, ['Dit is één regeltje. Hooguit twee.', 'This is one line. Two at most.'], 2.1);
      const label = put('', 'friend-words');
      label.style.transform = `translate(${w.x}px, ${-above(w) - 134}px)`;
      const LATER = [['Vijf minuten later', 'Five minutes later'], ['Drie uur later', 'Three hours later'], ['Versie 47', 'Version 47']];
      const WORK = ['class HoiFabriek\n  extends Fabriek {', 'tandwiel(12);\nstoom(true);\nai.vraag("hoi?");', 'raket = null; // nog niet\nblockchain.weg();\nhoi.v47.echt.final();'];
      const lines = [14, 806, 3214];
      yield* during(4.8, (t, time) => {
        const part = Math.min(2, Math.floor(t * 3));
        if (label.dataset.part !== String(part)) {
          label.dataset.part = part;
          label.innerHTML = both(LATER[part]);
        }
        const inside = (t * 3) % 1;
        screen.el.textContent = `${WORK[part].slice(0, Math.floor(WORK[part].length * Math.min(1, inside * 1.6)))}\n\n${Math.round(mix(part ? lines[part - 1] : 2, lines[part], t === 1 ? 1 : inside))} regels`;
        const quick = typing(time * (1 + part));
        w.pose = { ...quick, y: part === 2 ? -Math.abs(snap(time, 0.05)) * 10 : 0 };
      });
      label.remove();
      screen.remove();

      const side = w.x > width() / 2 ? -1 : 1;
      const x = clamp(w.x + side * 165 * size(), 110 * size(), width() - 110 * size());
      const machine = put(`${MACHINE}<button type="button" tabindex="-1" aria-label="hoi"></button>`, 'friend-machine');
      machine.style.width = `${220 * size()}px`;
      const at = (time, much = 1, wild = 0) => { machine.style.transform = `translate(${x + snap(time, 0.05) * 3 * wild}px, ${-w.lane + 4}px) translateX(-50%) scale(${much}, ${much * (1 + Math.sin(time * 18) * 0.02 * wild)})`; };
      w.dir = side;
      yield* during(0.5, (t, time) => {
        at(time, Math.max(0.01, t));
        w.pose = { rightArm: -110, leftArm: -30 };
      });
      shake();
      const papers = new Set();
      function* print() { // it comes out below the button
        machine.classList.add('is-on');
        yield* during(1.7, (t, time) => {
          at(time, 1, 1);
          w.pose = { rightArm: 130 + snap(time, 0.08) * 10, leftArm: -130, head: -6 };
        });
        machine.classList.remove('is-on');
        const paper = put('hoi', 'friend-hoi');
        papers.add(paper);
        const spread = snap(papers.size, 1, 5) * 44;
        const low = 34 * size();
        yield* during(0.7, (t) => {
          at(0);
          paper.style.transform = `translate(${x + 48 * size() + spread * t}px, ${-w.lane - low * (1 - t) - 60 * t * (1 - t)}px) translateX(-50%) rotate(${spread * t * 0.5}deg)`;
        });
      }
      say(w, ['Let op. Dit is het moment.', 'Watch this. This is the moment.'], 1.7);
      yield* print();
      yield* tell(w, ['PERFECT. Precies wat ik wilde.', 'PERFECT. Exactly what I wanted.'], 2.1);
      let presses = 0;
      machine.lastChild.addEventListener('click', () => { presses += 1; });
      say(w, ['Druk maar op de knop. Hij is getest. Eén keer.', 'Go on, press the button. It is tested. Once.'], 4);
      let done = 0;
      for (let time = 0; time < 7 && done < 6;) {
        if (presses > done) {
          done += 1;
          w.talk = 0;
          yield* print();
          time = 3; // some more time for the next press
        } else {
          w.pose = Avatar.move(w.person.avatar, 'idle', time / 2.6);
          time += yield;
        }
      }
      if (done >= 6) yield* tell(w, ['Zes keer hoi. De server smelt.', 'Six times hi. The server is melting.'], 2.2);
      else if (done) yield* tell(w, ['Een gebruiker! Een ECHTE gebruiker!', 'A user! A REAL user!'], 2.2);
      yield* during(0.5, (t, time) => {
        at(time, Math.max(0.01, 1 - t), 1);
        w.pose = { head: 6 };
      });
      machine.remove();
      shake();
      yield* tell(w, ['Volgende week: "doei".', 'Next week: "bye".'], 2.2);
      for (const paper of papers) paper.remove();
    },

    // The copies are him: his own drawing, once more
    * kloon(w) {
      yield* walkTo(w, clamp(w.x, width() * 0.35, width() * 0.65));
      const screen = editor(w);
      yield* screen.type('while (true) {\n  straat.append(\n    new Pejoe()\n  );\n}', 2.8);
      yield* tell(w, ['Wat kan er misgaan? Ik ben best handig.', 'What could go wrong? I am quite handy.'], 2.2);
      screen.remove();
      const real = w.el.querySelector('canvas');
      const copies = [];
      const most = width() > 700 ? 9 : 5;
      const space = width() / (most + 1);
      const make = () => {
        const el = w.el.cloneNode(false);
        const canvas = real.cloneNode(false);
        canvas.width = real.width;
        canvas.height = real.height;
        el.append(canvas);
        road.append(el);
        const to = space * (copies.length + 1);
        copies.push({ el, canvas, ctx: canvas.getContext('2d'), to, age: 0, lane: 6 + Math.abs(snap(copies.length, 1)) * 26 });
      };
      const draw = (dt) => {
        for (const one of copies) {
          one.age += dt;
          one.ctx.clearRect(0, 0, one.canvas.width, one.canvas.height);
          one.ctx.drawImage(real, 0, 0);
          const s = 1 - (1 - Math.min(1, one.age / 0.6)) ** 3;
          one.el.style.transform = `translate(${mix(w.x, one.to, s)}px, ${-one.lane - 70 * 4 * s * (1 - s)}px)`;
          one.el.style.opacity = 1;
        }
      };
      const all = function* (seconds, doing) {
        for (let time = 0; time < seconds;) {
          w.pose = doing(time);
          const dt = yield;
          time += dt;
          draw(dt);
        }
      };
      for (let i = 0; i < most; i++) {
        make();
        yield* all(0.42 - i * 0.03, (time) => ({ rightArm: 150 + snap(time, 0.06) * 8, leftArm: -150, head: -6 }));
      }
      shake();
      say(w, ['Wie van ons is de echte?', 'Which one of us is the real one?'], 2.2);
      yield* all(2.3, (time) => Avatar.move(w.person.avatar, 'idle', time / 2.6));
      say(w, ['IK!', 'ME!'], 1.5);
      yield* all(1.6, (time) => ({ rightArm: 168, leftArm: -8, y: -24 * Math.abs(Math.sin(time * 6)) }));
      say(w, ['Oké. Nu we er toch zijn...', 'Okay. While we are all here...'], 1.6);
      yield* all(1.7, (time) => Avatar.move(w.person.avatar, 'idle', time / 2.6));
      yield* all(3.4, (time) => pose('win', 'floss', time * 1.6));
      say(w, ['break;', 'break;'], 1.4);
      while (copies.length) {
        copies.pop().el.remove();
        yield* all(0.14, () => ({ rightArm: -80, leftArm: -70, head: 8 }));
      }
      shake();
      yield* tell(w, ['Eindelijk rust. Best stil wel.', 'Peace at last. Quite quiet, though.'], 2.4);
    },
  };

  return {
    acts,
    replies: {
      poes: [['Van mij heb je nog nooit een foto gemaakt.', 'You never took a picture of me.'], ['De kat had het door. De kat wilde het.', 'The cat knew. The cat wanted it.']],
      zwartgat: [['Ik zag de achterkant van mijn eigen hoofd.', 'I saw the back of my own head.'], ['Kan het nog een keer?', 'Can we do that again?']],
      later: [['Hij heeft iets afgemaakt. Noteer de datum.', 'He finished something. Write down the date.']],
      knopje: [['Ik had ook gewoon hoi kunnen zeggen.', 'I could have just said hi.']],
      kloon: [['Eén was al veel.', 'One was plenty.'], ['Ik mis nummer vier.', 'I miss number four.']],
    },
  };
};
