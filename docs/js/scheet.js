// Now and then somebody on the street of the homepage lets one go. A silent one: he walks on as if nothing happened, and the others
// find out, and sometimes a bird too. Or a loud one, and then one of LOUD happens. js/voorbijgangers.js loads this and lends
// its tools. In the console: mieles.scheet('stil'), or one of LOUD.
//
// To add a loud one: a generator in LOUD, with who did it, and the others who are near.
window.Scheet = function ({ building, road, walkers, add, say, begin, during, idle, tell, put, pick, size, shake, clamp, width, isCalm, isFree, canStop }) {
  const CHANCE = 0.1; // of everybody who walks by
  const PAUSE = 90000; // at least this long between two of them
  const FAR = 340;
  // The bird is Claude's: TEKENLIJST.md
  const BIRD = '<svg viewBox="0 0 64 48" aria-hidden="true"><g stroke="#120b24" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="none" d="M27 38v7M37 38v7"/><path fill="#5fb8e8" d="M6 18l14 4C26 10 44 6 52 18c4 14-8 22-22 22C16 40 12 32 6 18z"/><path fill="#ff9d2e" d="M53 17l9 4-10 4z"/><path class="wing" fill="#2f8fc4" d="M22 24c8-4 16 0 18 6-8 4-16 2-18-6z"/></g><circle cx="45" cy="17" r="3" fill="#120b24"/></svg>';

  const fresh = (lines, group) => {
    const at = window.Afwisseling?.choose(lines.map((_, i) => i), { group: `scheet ${group}`, must: true }) ?? 0;
    return lines[at];
  };
  const lasts = ([nl, en]) => clamp((document.documentElement.lang === 'en' ? en : nl).length * 0.07, 1.4, 3.4);
  const near = (w) => walkers.filter((one) => one !== w && isFree(one) && Math.abs(one.x - w.x) < FAR).sort((a, b) => Math.abs(a.x - w.x) - Math.abs(b.x - w.x)).slice(0, 3);
  const speak = function* (w, line) { w.talk = 0; yield* tell(w, line, lasts(line)); };
  const face = (one, x) => { one.dir = Math.sign(x - one.x) || 1; };

  // ---------- what you hear and see ----------
  let audio;
  // Softly, and only for somebody who clicked on something here: a browser does not allow it before that
  function sound(seconds, pitch = 1) {
    if (!navigator.userActivation?.hasBeenActive || document.hidden) return;
    try {
      audio = audio || new AudioContext();
      audio.resume?.();
      const now = audio.currentTime;
      const [tone, flap, soft, out] = [audio.createOscillator(), audio.createOscillator(), audio.createBiquadFilter(), audio.createGain()];
      const depth = audio.createGain();
      tone.type = 'sawtooth';
      tone.frequency.setValueAtTime(95 * pitch, now);
      for (let t = 0.05; t < seconds; t += 0.07) tone.frequency.linearRampToValueAtTime((70 + Math.random() * 45) * pitch, now + t);
      flap.type = 'square'; // the prrr
      flap.frequency.setValueAtTime(26, now);
      flap.frequency.linearRampToValueAtTime(17, now + seconds);
      depth.gain.value = 0.045;
      soft.type = 'lowpass';
      soft.frequency.value = 620 * pitch;
      out.gain.setValueAtTime(0.055, now);
      out.gain.setValueAtTime(0.055, now + seconds * 0.8);
      out.gain.linearRampToValueAtTime(0, now + seconds);
      depth.gain.setValueAtTime(0.045, now + seconds * 0.8);
      depth.gain.linearRampToValueAtTime(0, now + seconds);
      flap.connect(depth).connect(out.gain);
      tone.connect(soft).connect(out).connect(audio.destination);
      for (const one of [tone, flap]) { one.start(now); one.stop(now + seconds + 0.05); }
    } catch { /* then you only see it */ }
  }
  // Behind him, at the height of his trousers
  const behind = (w) => [w.x - w.dir * 34 * size(), w.lane + (w.lift || 0) + 82 * size()];
  function cloud(w, much = 1) {
    const [x, up] = behind(w);
    const el = put('<i></i><i></i><i></i>', 'scheet-wolk');
    el.style.setProperty('--much', much);
    el.animate([
      { transform: `translate(${x}px, ${-up}px) scale(${0.3 * much})`, opacity: 0 },
      { offset: 0.15, transform: `translate(${x - w.dir * 14}px, ${-up - 6}px) scale(${much})`, opacity: 0.8 },
      { transform: `translate(${x - w.dir * 34}px, ${-up - 70}px) scale(${1.7 * much})`, opacity: 0 },
    ], { duration: 4200, easing: 'ease-out' }).onfinish = () => el.remove();
  }
  function noise(w, text, seconds, pitch = 1, much = 1) {
    sound(seconds, pitch);
    cloud(w, much);
    const [x, up] = behind(w);
    const el = put('', 'scheet-tekst');
    el.textContent = text;
    el.style.fontSize = `${Math.round(24 + 14 * much)}px`;
    const { left, right } = window.Wereld?.view() || { left: 0, right: width() };
    const half = el.offsetWidth / 2 + 6;
    const at = clamp(x - w.dir * 50, left + half, Math.max(left + half, right - half));
    const place = (turn, zoom, more) => `translate(${at}px, ${-up - more}px) translate(-50%, 0) rotate(${turn}deg) scale(${zoom})`;
    el.animate([{ transform: place(-9, 0.4, 0) }, { offset: 0.15, transform: place(7, 1.15, 8) }, { offset: 0.3, transform: place(-6, 1, 12) }, { offset: 0.45, transform: place(5, 1, 16) }, { offset: 0.75, transform: place(-3, 1, 24), opacity: 1 }, { transform: place(0, 1, 44), opacity: 0 }], { duration: Math.max(1400, seconds * 1000 + 600) }).onfinish = () => el.remove();
  }
  // It falls out of the sky, lies on its back for a moment, and is fine
  async function bird(x) {
    const el = put(`${BIRD}<b></b>`, 'scheet-vogel');
    const words = el.querySelector('b');
    const talk = (line) => { words.textContent = line ? line[document.documentElement.lang === 'en' ? 1 : 0] : ''; };
    const at = (left, up, turn = 0) => `translate(${left}px, ${-up}px) translate(-50%, 0) rotate(${turn}deg)`;
    const high = road.closest('.home').clientHeight;
    const go = (frames, duration, easing) => el.animate(frames, { duration, easing, fill: 'forwards' }).finished;
    try {
      el.classList.add('is-flying');
      await go([{ transform: at(x - 260, high * 0.72) }, { transform: at(x, high * 0.68) }], 900, 'linear');
      el.classList.remove('is-flying');
      talk(['*snuf*', '*sniff*']);
      await go([{ transform: at(x, high * 0.68) }, { transform: at(x, high * 0.68, -8) }], 450);
      talk(null);
      el.classList.add('is-out');
      await go([{ transform: at(x, high * 0.68, 0) }, { transform: at(x, 14, 540) }], 850, 'cubic-bezier(.5,0,.9,.6)');
      await go([{ transform: at(x, 14, 540) }, { transform: at(x + 14, 46, 540) }, { transform: at(x + 24, 14, 540) }], 380);
      await go([{ transform: at(x + 24, 14, 540) }, { transform: at(x + 24, 14, 540) }], 1800);
      el.classList.remove('is-out');
      await go([{ transform: at(x + 24, 14, 540) }, { transform: at(x + 24, 40, 630) }, { transform: at(x + 24, 12, 720) }], 500);
      talk(pick([['Piep. Bah.', 'Tweet. Yuck.'], ['Ik verhuis.', 'I am moving out.'], ['WIE. WAS. DAT.', 'WHO. WAS. THAT.']]));
      await go([{ transform: at(x + 24, 12) }, { transform: at(x + 24, 12) }], 1500);
      talk(null);
      el.classList.add('is-flying');
      await go([{ transform: at(x + 24, 12) }, { transform: at(x + 420, high + 60, -18) }], 1300, 'ease-in');
    } catch { /* gone already */ } finally {
      el.remove();
    }
  }

  // ---------- a silent one ----------
  const SMELL = [
    ['Ruik jij dat ook?', 'Do you smell that too?'], ['Wie heeft er een ei laten vallen?', 'Who dropped an egg?'], ['Mijn neus wil naar huis.', 'My nose wants to go home.'], ['Is er iets met het riool?', 'Is something wrong with the sewer?'],
    ['O. O nee. OOO.', 'Oh. Oh no. OHHH.'], ['Ik proef het.', 'I can taste it.'], ['Spruitjes. Van gisteren.', 'Brussels sprouts. From yesterday.'], ['Mijn ogen gaan ervan tranen.', 'My eyes are watering.'],
  ];
  const BLAME = [
    [['Was jij dat?', 'Was that you?'], ['Ik? Ik dacht dat jij het was.', 'Me? I thought it was you.']],
    [['Wie het rook, die het stook.', 'Who smelt it, dealt it.'], ['Dat is geen wetenschap.', 'That is not science.']],
    [['Zeg het maar gewoon.', 'You can just say it.'], ['Ik heb niks te zeggen. Ik houd mijn adem in.', 'I have nothing to say. I am holding my breath.']],
  ];
  // Somebody walks into it
  function* smells(w, x, delay, line) {
    const { dir } = w;
    yield* idle(w, delay);
    yield* during(0.8, (t, time) => { w.pose = { head: -10 + Math.sin(time * 18) * 4 }; }); // sniff sniff
    say(w, line, lasts(line));
    yield* during(lasts(line), (t, time) => { w.pose = { rightArm: -150 + Math.sin(time * 20) * 16, leftArm: 6, body: -7 * (Math.sign(x - w.x) || 1) * w.dir, head: 8 }; }); // waves it away
    w.dir = dir;
  }
  function silent(w) {
    const x = w.x;
    const others = near(w);
    cloud(w, 0.9);
    if (Math.random() < 0.4) say(w, ['♪ ♫', '♪ ♫'], 1.4); // nothing going on here
    const blame = others.length > 1 && Math.random() < 0.5 && fresh(BLAME, 'schuld');
    others.forEach((one, i) => {
      begin(one, (function* () {
        yield* smells(one, x, 1 + i * 1.7, fresh(SMELL, 'lucht'));
        if (!blame || i > 1) return;
        const { dir } = one;
        const other = others[1 - i];
        if (i === 0) yield* idle(one, 2.4);
        face(one, other.x);
        if (i === 1) yield* idle(one, lasts(blame[0]) + 0.6);
        if (walkers.includes(other)) yield* speak(one, blame[i]);
        one.dir = dir;
      })());
    });
    if (!others.length || Math.random() < 0.55) setTimeout(bird, 700, x);
  }

  // ---------- a loud one ----------
  const SHOCK = [['WAT WAS DAT?!', 'WHAT WAS THAT?!'], ['Onweer?', 'Thunder?'], ['Gezondheid!', 'Bless you!'], ['Die had een echo.', 'That one had an echo.'], ['Zo. Die is eruit.', 'Well. That is out.'], ['Ik voelde hem.', 'I felt that.']];
  const squeeze = (w, seconds) => during(seconds, (t, time) => { w.pose = { body: 13, head: -8, leftLeg: -34, rightArm: 14, leftArm: -14, x: Math.sin(time * 60) * 2.5 }; });
  // They jump, and one of them has something to say
  function startle(w, others, line) {
    others.forEach((one, i) => begin(one, (function* () {
      const { dir } = one;
      face(one, w.x);
      yield* during(0.45, (t) => { one.pose = { rightArm: 150, leftArm: -150 }; one.lift = Math.sin(t * Math.PI) * 42 * size(); });
      one.lift = 0;
      if (i === 0) yield* speak(one, line);
      else yield* idle(one, 1.2);
      one.dir = dir;
    })()));
  }
  const LOUD = {
    // He knows nothing about it
    * smoes(w, others) {
      noise(w, 'PRRRRT!', 1, 1);
      startle(w, others, fresh(SHOCK, 'schrik'));
      yield* squeeze(w, 1);
      yield* idle(w, others.length ? 1.8 : 0.5);
      yield* speak(w, fresh([['Dat was mijn schoen.', 'That was my shoe.'], ['Dat was de bank.', 'That was the bench.'], ['Een kikker. Een grote.', 'A frog. A big one.'], ['Mijn telefoon staat op trillen.', 'My phone is on vibrate.'], ['Sorry. Ik was bang dat hij binnen bleef.', 'Sorry. I was afraid it would stay in.']], 'smoes'));
    },
    // Faster than walking
    * raket(w, others) {
      yield* speak(w, ['O jee. Hou je vast.', 'Oh dear. Hold on.']);
      noise(w, 'PRRRRRRRT!', 1.7, 1.2, 1.4);
      startle(w, others, ['Hij VLIEGT!', 'He is FLYING!']);
      const from = w.x;
      const { left, right } = window.Wereld?.view() || { left: 0, right: width() };
      const to = clamp(from + w.dir * 330, left + 70, right - 70);
      let puff = 0;
      try {
        yield* during(1.7, (t, time) => {
          w.x = from + (to - from) * t;
          w.lift = Math.sin(t * Math.PI) * 190 * size();
          w.pose = { body: 62 * Math.sin(t * Math.PI), rightArm: -170, leftArm: -165, rightLeg: Math.sin(time * 40) * 6, leftLeg: -Math.sin(time * 40) * 6 };
          if (time > puff) { puff += 0.28; cloud(w, 0.7); }
        });
      } finally {
        w.lift = 0;
      }
      shake();
      yield* speak(w, fresh([['Zo. Dat scheelt lopen.', 'There. That saves walking.'], ['En dat zonder benzine.', 'And no petrol at all.']], 'raket'));
    },
    // The building feels it
    * beving(w, others) {
      noise(w, 'BRRRRAAAP!', 2, 0.7, 2);
      startle(w, others, ['AARDBEVING!', 'EARTHQUAKE!']);
      const signs = [...building.querySelectorAll('.sign, .case')].filter((el) => !el.matches('.held, .crooked')).slice(0, 3);
      setTimeout(() => { for (const el of signs) el.classList.remove('crooked'); }, 9000);
      for (let i = 0; i < 4; i++) {
        shake();
        signs[i]?.classList.add('crooked');
        yield* squeeze(w, 0.5);
      }
      yield* idle(w, 1.2);
      yield* speak(w, fresh([['Hing dat altijd al scheef?', 'Was that always crooked?'], ['Bonen. Nooit meer. Tot morgen.', 'Beans. Never again. Until tomorrow.']], 'beving'));
    },
    // Attack is the best defence
    * wijzen(w, others) {
      noise(w, 'PRRT!', 0.6, 1.3, 0.8);
      yield* squeeze(w, 0.6);
      const other = others.find((one) => walkers.includes(one) && isFree(one));
      if (!other) return void (yield* speak(w, ['Niemand gehoord? Mooi.', 'Nobody heard that? Good.']));
      begin(other, (function* () { face(other, w.x); yield* idle(other, 6.4); })());
      face(w, other.x);
      const point = (line) => {
        w.talk = 0;
        say(w, line, lasts(line));
        return during(lasts(line) + 0.1, (t, time) => { w.pose = { rightArm: -92 + Math.sin(time * 14) * 4, head: -5 }; });
      };
      yield* point(['ZIJ WAS HET! ...HIJ! ...DIE DAAR!', 'IT WAS HER! ...HIM! ...THAT ONE!']);
      if (walkers.includes(other)) { other.talk = 0; say(other, ['Er hangt een wolkje achter JOU.', 'There is a little cloud behind YOU.'], 2.3); }
      yield* idle(w, 2.4);
      yield* speak(w, ['Dat is mijn huisdier.', 'That is my pet.']);
    },
    // Three notes, and a jury
    * concert(w, others) {
      yield* speak(w, ['Dames en heren: mijn nieuwe single.', 'Ladies and gentlemen: my new single.']);
      for (const one of others) if (isFree(one)) begin(one, (function* () { face(one, w.x); yield* idle(one, 4.2); yield* during(1.6, (t, time) => { one.pose = { rightArm: -110 + Math.sin(time * 22) * 16, leftArm: -110 - Math.sin(time * 22) * 16 }; }); })());
      for (const [text, seconds, pitch, much] of [['Prt', 0.25, 1.2, 0.5], ['Prrt', 0.35, 1.5, 0.6], ['PRRRRRT!', 1, 1.9, 1]]) {
        noise(w, text, seconds, pitch, much);
        yield* squeeze(w, seconds);
        yield* idle(w, 0.35);
      }
      yield* during(1, (t) => { w.pose = { body: 40 * Math.sin(t * Math.PI), rightArm: -30, leftArm: 40 }; }); // a bow
      const jury = others.find((one) => walkers.includes(one));
      if (jury) { jury.talk = 0; say(jury, fresh([['Een zeven. Het slot was slordig.', 'A seven. The ending was messy.'], ['Het refrein blijft hangen. Helaas.', 'The chorus lingers. Sadly.'], ['Bis! Nee. Grapje. Niet doen.', 'Encore! No. Kidding. Please do not.']], 'jury'), 2.4); }
      yield* idle(w, 2.4);
      yield* speak(w, ['Dank u. Ik ben hier de hele week.', 'Thank you. I am here all week.']);
    },
  };

  function* loud(w, kind) {
    const { dir } = w;
    const others = near(w);
    try {
      yield* LOUD[kind](w, others);
    } finally {
      w.lift = 0;
      w.dir = dir;
    }
  }

  let last = Date.now() - PAUSE + 20000; // not right away
  function go(w, kind) {
    last = Date.now();
    if (kind === 'stil') silent(w);
    else begin(w, loud(w, kind));
    return true;
  }

  window.mieles.scheet = (kind) => {
    window.Eggs.unlock('console');
    if (kind !== 'stil' && !Object.hasOwn(LOUD, kind || '')) return ['stil', ...Object.keys(LOUD)].join(', ');
    if (isCalm) return '🧘';
    window.Wereld?.center();
    const one = (x, more) => add({ avatar: Avatar.random(), lines: [['Hoi.', 'Hi.']], role: 'scheet', isPlain: true }, x).then((w) => Object.assign(w, more));
    const x = width() / 2;
    Promise.all([one(x, { dir: 1, isWindy: true }), one(x - 110, { dir: 1, isWindy: true }), one(x + 120, { dir: -1, isWindy: true })]).then(([w]) => go(w, kind)).catch(() => {});
    return '💨';
  };

  return {
    // Every frame, for somebody who is only walking. True: he has something else to do now
    move(w) {
      if (w.isWindy) return false;
      w.wind ??= { x: width() * (0.2 + Math.random() * 0.6), isFull: Math.random() < CHANCE };
      if (!w.wind.isFull || Math.abs(w.x - w.wind.x) > 12) return false;
      w.wind.isFull = false;
      if (Date.now() - last < PAUSE || !canStop(w)) return false;
      const kind = Math.random() < 0.5 ? 'stil' : fresh(Object.keys(LOUD), 'soort');
      go(w, kind);
      return kind !== 'stil';
    },
  };
};
