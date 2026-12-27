// A fight in turns for player 1, with the thief of the street or with Shadow Toaf. It is all about timing: press at the right moment
// and a hit does more, and in the turn of the other one you can jump over what he does, or duck under it. js/speler.js loads this
// the first time somebody fights (window.Vecht), and the street stands still meanwhile (js/home.js). An enemy in a game that somebody
// made can fight like this too: js/spel.js, kind 'eigen'.
//
//   Gevecht.start({ kind: 'dief' | 'toaf', hero: { parts, avatar, name }, partner, foe, place: 'straat' | 'schuur', isFirst })
//     gives a promise of 'won', 'lost' or 'fled'. partner: somebody who helps. foe: { parts, avatar } when the thief is not the
//     burglar himself. isFirst: he jumped on him, so the other one starts with less
//   kind 'eigen': foe: { hp, attacks, color, high, draw(ctx, high, time), view, ground, isMuted, hasMusic }. draw: his feet are at 0,0 and he looks to
//     the left. view: a picture for the background. This gives no level, no Miebux and no achievement
//
// To add something: a line in FOES, with its attacks in ATTACKS. An attack is a generator: dt = yield is one frame. hurt(hero, much)
// when it hits, and isOver(hero) and isUnder(hero) tell if he is out of the way. What he can do himself is in MOVES.
// Your level is kept in this browser (key 'gevecht').
window.Gevecht = (function () {
  // There is no js/eggs.js on /spel
  const { both, unlock, read, write } = window.Eggs || { both: ([nl, en]) => `<span lang="nl">${nl}</span><span lang="en">${en}</span>`, unlock() {}, read: (key, other) => other, write() {} };
  const KEY = 'gevecht';
  const GROUND = 330; // where they stand, in a world of 540 high
  const ZOOM = 0.72; // of an avatar
  const HIGH = 260 * ZOOM;
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = (n, low, top) => Math.min(top, Math.max(low, n));
  const isDutch = () => document.documentElement.lang !== 'en';
  const t2 = (pair) => pair[isDutch() ? 0 : 1];
  const XP = [0, 4, 12, 24, 40, 60, 85, 115, 150, 190]; // so much for every level

  const FOES = {
    dief: {
      name: ['De inbreker', 'The burglar'], hp: 22, xp: 4, pay: 5, image: '/assets/Home/inbreker.png', high: 170, looks: -1,
      attacks: ['ren', 'gooi', 'pik'],
      hello: [['Ha! Jij krijgt mij nooit. Ik heb een ZAK.', 'Ha! You will never get me. I have a BAG.'], ['Kunnen we dit niet uitpraten? Nee? Oké.', 'Can we not talk about this? No? Okay.']],
      lose: [['Au! Oké! Ik geef het op! Mijn zak ook!', 'Ouch! Okay! I give up! My bag too!']],
      win: [['HA! En nu ren ik weg. Heel langzaam. Zodat je het ziet.', 'HA! And now I run away. Very slowly. So you can see it.']],
    },
    toaf: {
      name: ['Shadow Toaf', 'Shadow Toaf'], hp: 38, xp: 10, pay: 12, image: '/assets/Home/shadow-toaf.png', high: 205, looks: -1,
      attacks: ['golf', 'schaduw', 'cape'],
      hello: [['Eindelijk. Iemand die niet Toaf is.', 'At last. Somebody who is not Toaf.'], ['Mijn cape en ik hebben de hele dag geoefend.', 'My cape and I have been practising all day.']],
      half: ['GENOEG! Nu ga ik SNELLER! Even mijn cape rechttrekken.', 'ENOUGH! Now I go FASTER! Let me fix my cape first.'],
      lose: [['Nee! Mijn cape! ...Donderdag weer?', 'No! My cape! ...Same time on Thursday?']],
      win: [['MWAHAHA! O. Gaat het? Wil je water?', 'MWAHAHA! Oh. Are you all right? Do you want some water?']],
    },
    eigen: {
      name: ['Vijand', 'Enemy'], hp: 10, high: 165, looks: -1, attacks: ['ren', 'golf'],
      hello: [['Een gevecht!', 'A fight!']], lose: [['Verslagen!', 'Beaten!']], win: [['Verloren!', 'You lost!']],
    },
  };

  let isOn = false;
  let audio = null;
  let isQuiet = read('gevecht-stil', false) === true;
  function tone(from, to, seconds, volume = 0.08, type = 'square', wait = 0) {
    if (isQuiet) return;
    try {
      audio ??= new AudioContext();
      const at = audio.currentTime + wait;
      const [osc, gain] = [audio.createOscillator(), audio.createGain()];
      osc.type = type;
      osc.frequency.setValueAtTime(from, at);
      osc.frequency.exponentialRampToValueAtTime(to, at + seconds);
      gain.gain.setValueAtTime(volume, at);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
      osc.connect(gain).connect(audio.destination);
      osc.start(at);
      osc.stop(at + seconds);
    } catch { /* no sound here */ }
  }
  const SOUND = {
    jump: () => tone(260, 620, 0.16, 0.05),
    hit: () => { tone(320, 70, 0.16, 0.1); },
    good: () => { tone(660, 660, 0.08, 0.06); tone(990, 990, 0.14, 0.06, 'square', 0.08); },
    ouch: () => tone(200, 60, 0.3, 0.1, 'sawtooth'),
    pick: () => tone(520, 560, 0.05, 0.04),
    eat: () => [0, 0.09, 0.18].forEach((wait) => tone(300, 180, 0.06, 0.07, 'triangle', wait)),
    win: () => [523, 659, 784, 1047, 784, 1047].forEach((note, i) => tone(note, note, 0.16, 0.06, 'square', i * 0.12)),
    lose: () => [392, 330, 262, 196].forEach((note, i) => tone(note, note, 0.24, 0.06, 'triangle', i * 0.2)),
  };

  // The music, made for this site. A bar is 8 notes, as numbers of a piano (69 is the A of 440), and 0 is silence. low: one for every bar
  const TUNES = {
    dief: {
      beat: 152, low: [45, 45, 41, 40, 45, 45, 38, 40],
      high: [
        69, 0, 72, 69, 76, 0, 75, 76, 72, 0, 69, 0, 68, 69, 0, 0, 65, 0, 69, 65, 72, 0, 71, 72, 71, 0, 68, 0, 64, 68, 71, 0,
        81, 0, 76, 0, 72, 74, 76, 0, 74, 72, 71, 72, 69, 0, 0, 0, 77, 76, 74, 72, 74, 0, 69, 0, 68, 71, 74, 77, 76, 0, 0, 0,
      ],
    },
    toaf: {
      beat: 138, low: [38, 38, 38, 45, 46, 48, 38, 45],
      high: [
        74, 0, 0, 69, 77, 0, 76, 74, 73, 0, 0, 69, 76, 0, 0, 0, 74, 0, 77, 0, 81, 0, 80, 81, 82, 81, 79, 76, 73, 0, 0, 0,
        70, 74, 77, 74, 82, 0, 81, 0, 79, 0, 76, 72, 79, 0, 77, 0, 77, 76, 74, 73, 74, 0, 77, 0, 76, 73, 69, 73, 76, 0, 0, 0,
      ],
    },
  };
  function band({ beat, low, high }) {
    let at = 0; // when the next note is, on the clock of the sound
    let step = 0;
    let speed = 1;
    let out = null;
    let hiss = null;
    function note(number, seconds, volume, type) {
      const [osc, gain] = [audio.createOscillator(), audio.createGain()];
      osc.type = type;
      osc.frequency.value = 440 * 2 ** ((number - 69) / 12);
      gain.gain.setValueAtTime(volume, at);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
      osc.connect(gain).connect(out);
      osc.start(at);
      osc.stop(at + seconds);
    }
    function tick(volume) {
      const [source, gain, thin] = [audio.createBufferSource(), audio.createGain(), audio.createBiquadFilter()];
      source.buffer = hiss;
      thin.type = 'highpass';
      thin.frequency.value = 6000;
      gain.gain.setValueAtTime(volume, at);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
      source.connect(thin).connect(gain).connect(out);
      source.start(at);
      source.stop(at + 0.06);
    }
    function stop() {
      out?.gain.setTargetAtTime(0, audio.currentTime, 0.04);
      out = null;
    }
    return {
      stop,
      faster() { speed = 1.22; },
      get step() { return step; }, // for a test
      // Every frame: writes down what comes in the next moment
      play() {
        if (isQuiet) return stop();
        try {
          audio ??= new AudioContext();
          if (audio.state !== 'running') return void audio.resume();
          if (!out) {
            out = audio.createGain();
            out.connect(audio.destination);
            hiss = audio.createBuffer(1, Math.ceil(audio.sampleRate * 0.06), audio.sampleRate);
            const data = hiss.getChannelData(0);
            for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
            at = 0;
          }
          if (at < audio.currentTime) at = audio.currentTime + 0.05; // the start, or the tab was away
          const eighth = 30 / beat / speed;
          while (at < audio.currentTime + 0.2) {
            const root = low[Math.floor(step / 8) % low.length];
            const melody = high[step % high.length];
            note(root + (step % 2 ? 12 : 0), eighth * 0.9, 0.055, 'triangle');
            if (melody) note(melody, eighth * 1.5, 0.02, 'square');
            tick(step % 4 === 2 ? 0.03 : 0.012);
            at += eighth;
            step += 1;
          }
        } catch { /* no sound here */ }
      },
    };
  }

  const STYLE = `
.gevecht { position: fixed; inset: 0; z-index: 9000; overflow: hidden; background: #1d1336; touch-action: none; user-select: none; -webkit-user-select: none; animation: gevecht-in 0.45s steps(9); }
@keyframes gevecht-in { from { clip-path: circle(0); } to { clip-path: circle(100%); } }
.gevecht canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.gevecht p { margin: 0; }
.gevecht-tekst { position: absolute; top: max(14px, env(safe-area-inset-top)); left: 50%; box-sizing: border-box; width: max-content; max-width: min(640px, calc(100vw - 150px)); min-height: 52px; padding: 10px 18px 14px; border: 4px solid #1d1336; background: white; color: #1d1336; font: 600 clamp(17px, 2.4vw, 23px)/1.2 var(--pixel-font); text-align: center; translate: -50% 0; }
.gevecht-tekst:empty { display: none; }
.gevecht-menu { position: absolute; bottom: max(16px, env(safe-area-inset-bottom)); left: 50%; display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; width: min(980px, calc(100vw - 20px)); translate: -50% 0; }
.gevecht button { min-width: 64px; min-height: 56px; padding: 6px 14px 11px; border: 4px solid #1d1336; background: var(--purple); box-shadow: inset 0 -6px rgb(18 11 36 / 35%); color: white; font: 600 19px/1.1 var(--pixel-font); cursor: pointer; touch-action: none; }
.gevecht button small { display: block; color: #ffe27a; font-size: 14px; }
.gevecht button i { margin-right: 6px; font-style: normal; }
.gevecht button.is-on, .gevecht button:focus-visible { outline: 4px solid var(--yellow); }
.gevecht button:disabled { opacity: 0.45; }
.gevecht-knoppen { position: absolute; inset: auto 12px max(14px, env(safe-area-inset-bottom)); display: flex; justify-content: space-between; pointer-events: none; }
.gevecht-knoppen button { width: min(38vw, 190px); min-height: 84px; font-size: 22px; pointer-events: auto; }
.gevecht-knoppen kbd { display: block; color: #ffe27a; font: 600 14px/1.2 var(--pixel-font); }
.gevecht .gevecht-stil { position: absolute; top: max(14px, env(safe-area-inset-top)); right: 12px; min-width: 52px; min-height: 48px; padding: 4px; }
@media (max-height: 480px) {
  .gevecht-menu { flex-wrap: nowrap; bottom: 8px; }
  .gevecht-menu button { min-height: 48px; padding: 4px 10px 8px; font-size: 16px; }
  .gevecht-knoppen { bottom: 8px; }
  .gevecht-knoppen button { min-height: 60px; font-size: 19px; }
}
.gevecht [hidden] { display: none; }
`;

  function start({ kind, hero, partner = null, foe = null, place = 'straat', isFirst = false }) {
    if (isOn || !FOES[kind]) return Promise.resolve('fled');
    isOn = true;
    if (!document.getElementById('gevecht-style')) document.head.append(Object.assign(document.createElement('style'), { id: 'gevecht-style', textContent: STYLE }));
    const isOwn = kind === 'eigen';
    const type = isOwn ? { ...FOES.eigen, hp: foe.hp, high: foe.high || FOES.eigen.high, attacks: foe.attacks } : FOES[kind];
    if (isOwn) isQuiet = foe.isMuted;
    const tune = isOwn && foe.hasMusic ? null : band(TUNES[kind] || TUNES.dief); // a game can have its own music
    const kept = isOwn ? null : read(KEY, {});
    const saved = { xp: Number(kept?.xp) || 0, won: Number(kept?.won) || 0 };
    const levelOf = (xp) => XP.filter((much) => xp >= much).length;
    const level = levelOf(saved.xp);

    const el = document.createElement('div');
    el.className = 'gevecht';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', isDutch() ? 'Gevecht' : 'Fight');
    el.innerHTML = `<canvas></canvas><p class="gevecht-tekst" aria-live="polite"></p><button type="button" class="gevecht-stil"></button><div class="gevecht-menu" hidden></div>
      <div class="gevecht-knoppen" hidden><button type="button" data-do="duck">${both(['Bukken', 'Duck'])}<kbd>↓</kbd></button><button type="button" data-do="act"><span></span><kbd>${both(['spatie', 'space'])}</kbd></button></div>`;
    document.body.append(el);
    const canvas = el.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const words = el.querySelector('.gevecht-tekst');
    const menu = el.querySelector('.gevecht-menu');
    const pads = el.querySelector('.gevecht-knoppen');
    const quiet = el.querySelector('.gevecht-stil');
    const showQuiet = () => { quiet.textContent = isQuiet ? '🔇' : '🔊'; quiet.setAttribute('aria-label', isDutch() ? 'Geluid' : 'Sound'); };
    showQuiet();
    quiet.addEventListener('click', () => { isQuiet = !isQuiet; if (!isOwn) write('gevecht-stil', isQuiet); showQuiet(); });

    // ---------- the buttons ----------
    const held = { act: false, duck: false };
    const pressed = { act: false, duck: false }; // only in the frame after it went down
    const KEYS = { ' ': 'act', ArrowUp: 'act', w: 'act', Enter: 'act', e: 'act', ArrowDown: 'duck', s: 'duck' };
    function push(what, isDown) {
      if (isDown && !held[what]) pressed[what] = true;
      held[what] = isDown;
    }
    let choose = null; // the menu is open: (index) => done
    let marked = 0;
    function key(event) {
      const name = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      const isDown = event.type === 'keydown';
      if (name === 'Tab' || event.ctrlKey || event.metaKey || event.altKey) return;
      event.stopImmediatePropagation();
      if (event.target === quiet && (name === ' ' || name === 'Enter')) return;
      event.preventDefault();
      if (choose) {
        const list = [...menu.children];
        const way = { ArrowRight: 1, d: 1, ArrowDown: 1, s: 1, ArrowLeft: -1, a: -1, ArrowUp: -1, w: -1 }[name];
        if (isDown && way) { marked = (marked + way + list.length) % list.length; showMarked(); SOUND.pick(); }
        if (isDown && !event.repeat && [' ', 'Enter', 'e'].includes(name)) list[marked]?.click();
        if (!isDown) for (const what of Object.keys(held)) held[what] = false;
        return;
      }
      if (KEYS[name] && !event.repeat) push(KEYS[name], isDown);
    }
    for (const name of ['keydown', 'keyup']) window.addEventListener(name, key, true);
    for (const button of pads.children) {
      button.addEventListener('pointerdown', (event) => { event.preventDefault(); button.setPointerCapture(event.pointerId); push(button.dataset.do, true); });
      for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(end, () => push(button.dataset.do, false));
      button.addEventListener('contextmenu', (event) => event.preventDefault());
    }
    canvas.addEventListener('pointerdown', () => { if (!choose) push('act', true); });
    for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, () => push('act', false));
    const lost = () => { held.act = held.duck = false; };
    window.addEventListener('blur', lost);
    function showMarked() { [...menu.children].forEach((one, i) => one.classList.toggle('is-on', i === marked)); }
    const tell = (line = null) => { words.innerHTML = line ? both(line) : ''; };
    // act: what the big button does now. Null: no buttons
    const offer = (act, hasDuck = false) => {
      pads.hidden = !act;
      if (!act) return;
      pads.children[0].style.visibility = hasDuck ? '' : 'hidden';
      pads.children[1].firstChild.innerHTML = both(act);
    };

    // ---------- the stage ----------
    let width = 960; // of the world, 540 or more high
    let height = 540;
    let scale = 1;
    let floor = GROUND;
    function fit() {
      const dpr = Math.min(2, devicePixelRatio || 1);
      const [w, h] = [innerWidth, innerHeight];
      width = clamp((w / h) * 540, 600, 1250);
      scale = w / width;
      height = h / scale;
      floor = height > 640 ? height * 0.6 : Math.min(GROUND, height - 210);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    }
    fit();
    window.addEventListener('resize', fit);
    const picture = (src) => { const image = new Image(); image.src = src; return image; };
    const image = type.image && !foe ? picture(type.image) : null;
    const home = (i) => (heroes.length > 1 ? [width * 0.3, width * 0.15][i] : width * 0.24);
    const person = ({ parts, avatar, name }, i) => ({ parts, avatar, name, i, hp: 18 + level * 2, most: 18 + level * 2, x: 0, up: 0, fall: 0, dir: 1, pose: null, flash: 0, high: HIGH, isHero: true, isDown: false });
    const heroes = [];
    heroes.push(person(hero, 0));
    if (partner) heroes.push(person(partner, 1));
    const top = Math.round(type.hp * (1 + (level - 1) * 0.12) * (partner ? 1.4 : 1));
    const him = { ...(foe || {}), hp: top, most: top, x: 0, up: 0, dir: -1, pose: null, flash: 0, high: foe?.parts ? HIGH : type.high, wide: 1, tall: 1, turn: 0, alpha: 1, isHim: true };
    let energy = 8 + level;
    const energyMost = energy;
    const bag = { koek: 2, limonade: 1 };
    let time = 0;
    let shaking = 0;
    const pops = []; // numbers and words that fly up
    const extras = new Set(); // what an attack draws: (ctx) => ...
    function pop(words2, x, y, color = '#fff', size = 34) {
      const text = typeof words2 === 'object' ? t2(words2) : String(words2);
      const old = pops.findIndex((one) => one.text === text);
      if (old >= 0) pops.splice(old, 1);
      while (y > 40 && pops.some((one) => one.time < 0.7 && Math.abs(one.x - x) < 170 && Math.abs(one.y - y) < (one.size + size) / 2)) y -= 8;
      pops.push({ text, x, y, color, size, time: 0 });
    }
    const place2 = () => { for (const one of heroes) one.x = home(one.i); him.x = width * 0.76; };
    place2();

    const box = (x, y, w, h, fill, line = 4) => { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); if (line) { ctx.lineWidth = line; ctx.strokeStyle = '#1d1336'; ctx.strokeRect(x, y, w, h); } };
    const letters = (text, x, y, size, color, align = 'center') => {
      ctx.font = `600 ${size}px "Pixelify Sans", monospace`;
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      ctx.lineWidth = size / 5;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#1d1336';
      ctx.strokeText(text, x, y);
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
    };
    const biscuit = (x, y, r, turn = 0) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(turn);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = '#d9a05b';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#1d1336';
      ctx.stroke();
      ctx.fillStyle = '#6b3a1c';
      for (const [dx, dy] of [[-0.4, -0.3], [0.35, -0.4], [0.1, 0.35], [-0.35, 0.4], [0.5, 0.2]]) ctx.fillRect(dx * r - r * 0.12, dy * r - r * 0.12, r * 0.26, r * 0.26);
      ctx.restore();
    };
    function backdrop() {
      if (isOwn) { // the game itself, very vague
        const { view } = foe;
        const size = Math.max((width + 40) / view.width, (floor + 40) / view.height);
        ctx.drawImage(view, (width - view.width * size) / 2, floor - view.height * size, view.width * size, view.height * size);
        ctx.fillStyle = '#1d133670';
        ctx.fillRect(-20, -20, width + 40, floor + 20);
        ctx.fillStyle = foe.ground;
        ctx.fillRect(-20, floor, width + 40, height);
        ctx.fillStyle = '#1d1336';
        ctx.fillRect(-20, floor - 3, width + 40, 6);
        return;
      }
      const isBarn = place === 'schuur';
      const deel = document.documentElement.dataset.deel;
      const colors = isBarn ? ['#4a201b', '#7c342c'] : { dag: ['#4aa3e8', '#c4e6fa'], ochtend: ['#7fb0e6', '#fbd9b4'], schemer: ['#45306f', '#f2935f'], nacht: ['#0c0820', '#40306c'] }[deel] || ['#1a1140', '#6b4a90'];
      const sky = ctx.createLinearGradient(0, 0, 0, floor);
      colors.forEach((color, i) => sky.addColorStop(i, color));
      ctx.fillStyle = sky;
      ctx.fillRect(-20, -20, width + 40, height + 40);
      if (isBarn) {
        ctx.fillStyle = '#1d133650';
        for (let x = 0; x < width; x += 76) ctx.fillRect(x, -20, 5, floor);
        box(-10, floor - 120, width + 20, 26, '#a5643a');
        ctx.beginPath();
        ctx.moveTo(width * 0.4, floor);
        ctx.bezierCurveTo(width * 0.42, floor - 90, width * 0.6, floor - 90, width * 0.64, floor);
        ctx.fillStyle = '#e2b84a';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#1d1336';
        ctx.stroke();
      } else {
        for (let x = -30, i = 0; x < width; i += 1) { // houses far away
          const [wide, high] = [70 + ((i * 47) % 60), 90 + ((i * 83) % 110)];
          ctx.fillStyle = i % 2 ? '#3f2b68' : '#4a3479';
          ctx.fillRect(x, floor - high, wide, high);
          ctx.fillStyle = '#ffe27a99';
          for (let n = 0; n < 4; n += 1) if ((i * 7 + n * 5) % 3) ctx.fillRect(x + 14 + (n % 2) * 26, floor - high + 18 + Math.floor(n / 2) * 30, 9, 11);
          x += wide;
        }
      }
      ctx.fillStyle = isBarn ? '#c1964e' : '#5c5470';
      ctx.fillRect(-20, floor, width + 40, height);
      ctx.fillStyle = '#1d1336';
      ctx.fillRect(-20, floor - 3, width + 40, 6);
      ctx.fillStyle = '#1d133640';
      for (let y = floor + 38, row = 0; y < height + 20; y += 40, row += 1) {
        ctx.fillRect(-20, y, width + 40, 3);
        for (let x = (row % 2) * 70 - 40; x < width; x += 140) ctx.fillRect(x, y - 38, 3, 38);
      }
    }
    const feet = () => floor + 26;
    function drawPerson(one) {
      ctx.save();
      ctx.fillStyle = '#1d133655';
      ctx.beginPath();
      ctx.ellipse(one.x, feet(), 42 * clamp(1 - one.up / 400, 0.3, 1), 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.translate(one.x, feet() - one.up);
      if (one.flash > 0 && Math.floor(one.flash * 20) % 2) ctx.globalAlpha = 0.35;
      ctx.globalAlpha *= one.alpha ?? 1;
      ctx.scale(one.dir * (one.wide ?? 1), one.tall ?? 1);
      ctx.rotate(((one.turn || 0) * Math.PI) / 180);
      ctx.scale(ZOOM, ZOOM);
      ctx.translate(-Avatar.WIDTH / 2, -Avatar.HEIGHT);
      Avatar.paint(ctx, one.parts, one.pose || Avatar.move(one.avatar, 'idle', time / 2.6));
      ctx.restore();
    }
    function drawHim() {
      if (him.parts) return drawPerson(him);
      const wide = image?.naturalWidth ? (image.naturalWidth / image.naturalHeight) * him.high : him.high;
      ctx.save();
      ctx.fillStyle = '#1d133655';
      ctx.beginPath();
      ctx.ellipse(him.x, feet(), wide * 0.36 * clamp(1 - him.up / 500, 0.3, 1), 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.translate(him.x, feet() - him.up);
      if (him.flash > 0 && Math.floor(him.flash * 20) % 2) ctx.globalAlpha = 0.35;
      ctx.globalAlpha *= him.alpha;
      const breath = Math.sin(time * 3.4) * 0.018;
      ctx.scale(him.dir * type.looks * him.wide, him.tall + breath);
      ctx.rotate((him.turn * Math.PI) / 180);
      if (isOwn) foe.draw(ctx, him.high, time);
      else if (image.complete && image.naturalWidth) ctx.drawImage(image, -wide / 2, -him.high, wide, him.high);
      ctx.restore();
    }
    function bar(x, y, wide, part, color) {
      box(x, y, wide, 15, '#3a3148', 4);
      if (part > 0) { ctx.fillStyle = color; ctx.fillRect(x + 2, y + 2, (wide - 4) * clamp(part, 0, 1), 11); }
    }
    function draw() {
      ctx.save();
      if (shaking > 0) ctx.translate(Math.sin(time * 90) * shaking * 14, Math.cos(time * 77) * shaking * 10);
      backdrop();
      drawHim();
      for (const one of [...heroes].reverse()) drawPerson(one);
      for (const extra of extras) extra();
      for (const one of pops) {
        ctx.globalAlpha = clamp((1.1 - one.time) * 3, 0, 1);
        letters(one.text, one.x, one.y - 46 * Math.min(1, one.time * 3), one.size, one.color);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      // How they are doing
      const under = feet() + 24;
      heroes.forEach((one) => {
        const x = home(one.i);
        const wide = Math.min(150, width * (heroes.length > 1 ? 0.13 : 0.2));
        bar(x - wide / 2, under, wide, one.hp / one.most, one.hp / one.most > 0.35 ? '#7fd36a' : '#e0604a');
        letters(`❤ ${one.hp}`, x, under + 30, 20, '#fff');
        if (!one.i) letters(isOwn ? `⚡ ${energy}` : `⚡ ${energy}   Lv ${level}`, x, under + 54, 17, '#ffe27a');
      });
      const x = width * 0.76;
      const wide = Math.min(190, width * 0.26);
      bar(x - wide / 2, under, wide, him.hp / him.most, '#e0604a');
      letters(isOwn ? `❤ ${him.hp}` : foe ? t2(['De dief', 'The thief']) : t2(type.name), x, under + 30, 20, '#fff');
    }

    // ---------- for the acts ----------
    function* during(seconds, step) {
      for (let past = 0; past < seconds;) { past += yield; step?.(Math.min(1, past / seconds), past); }
    }
    const walkPose = (one, at) => { one.pose = one.parts ? Avatar.move(one.avatar, 'walk', at) : null; };
    function* walkTo(one, x, seconds) {
      const from = one.x;
      if (one.isHero) one.dir = Math.sign(x - from) || 1;
      yield* during(seconds, (t) => {
        one.x = mix(from, x, t);
        walkPose(one, t * seconds * 2.4);
        if (!one.parts) one.up = Math.abs(Math.sin(t * seconds * 11)) * 10;
      });
      if (one.isHero) one.dir = 1;
      one.up = 0;
      one.pose = null;
    }
    // A jump in a bow: also used for bouncing
    function* arc(one, x, up, high, seconds, step) {
      const [fromX, fromUp] = [one.x, one.up];
      yield* during(seconds, (t, past) => {
        one.x = mix(fromX, x, t);
        one.up = mix(fromUp, up, t) + high * 4 * t * (1 - t);
        if (one.parts) one.pose = Avatar.move(one.avatar, 'jump', t);
        step?.(t, past);
      });
      if (!up) one.pose = null;
    }
    function strike(much) {
      him.hp = Math.max(0, him.hp - much);
      him.flash = 0.45;
      shaking = 0.35;
      pop(`-${much}`, him.x + 20, feet() - him.up - him.high - 10, '#ffe27a', 30 + Math.min(20, much * 2));
      SOUND.hit();
    }
    const power = (much) => Math.max(1, Math.round(much * (1 + (level - 1) * 0.1)));
    // The ring that closes: press when it is as big as the other one
    function ring(x, y, part, isGood) {
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#1d1336';
      ctx.beginPath();
      ctx.arc(x, y, 30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#fff';
      ctx.stroke();
      ctx.lineWidth = isGood ? 9 : 5;
      ctx.strokeStyle = isGood ? '#7fd36a' : '#ffe27a';
      ctx.beginPath();
      ctx.arc(x, y, mix(105, 28, clamp(part, 0, 1)), 0, Math.PI * 2);
      ctx.stroke();
    }

    // ---------- what you can do ----------
    const MOVES = {
      spring: {
        icon: '🦘', name: ['Springen', 'Jump'],
        * go(me) {
          tell(['Druk als de ring klein is!', 'Press when the ring is small!']);
          offer(['Nu!', 'Now!']);
          yield* walkTo(me, him.x - 210, 0.5);
          let count = 0;
          let seconds = 0.8;
          const window_ = 0.2;
          const head = () => him.high * 0.92;
          while (count < 4) {
            let hit = null; // when he pressed, in seconds before he is there
            let part = 0;
            const long = seconds;
            const show = () => ring(him.x, feet() - him.high, part, (1 - part) * long < window_);
            extras.add(show);
            pressed.act = false;
            SOUND.jump();
            yield* arc(me, him.x, head(), count ? 90 : 120, long, (t) => {
              part = t;
              if (pressed.act && hit === null) hit = (1 - t) * long;
            });
            extras.delete(show);
            const isGood = hit !== null && hit <= window_;
            count += 1;
            strike(power(isGood ? 2 + count : 2));
            him.tall = 0.75;
            yield* during(0.06, () => {});
            him.tall = 1;
            if (isGood) { SOUND.good(); pop([['GOED!', 'GOOD!'], ['SUPER!', 'SUPER!'], ['WAUW!', 'WOW!'], ['VIER KEER?!', 'FOUR TIMES?!']][count - 1], him.x, feet() - him.high - 80, '#7fd36a', 32); } else if (hit !== null) pop(['Te vroeg!', 'Too early!'], him.x, feet() - him.high - 80, '#fff', 24);
            if (!isGood || him.hp <= 0) break;
            seconds = Math.max(0.52, seconds - 0.09);
          }
          offer(null);
          yield* arc(me, him.x - 220, 0, 70, 0.45);
          yield* walkTo(me, home(me.i), 0.5);
        },
      },
      brood: {
        icon: '🥖', name: ['Stokbrood', 'Baguette'],
        * go(me) {
          tell(['Houd de knop ingedrukt, en laat los in het groen!', 'Hold the button, and let go in the green!']);
          offer(['Houd vast', 'Hold']);
          yield* walkTo(me, him.x - 130, 0.6);
          let swing = -70;
          let charge = 0;
          let state = 'wait';
          const loaf = () => {
            ctx.save();
            ctx.translate(me.x + 26, feet() - me.up - HIGH * 0.52);
            ctx.rotate((swing * Math.PI) / 180);
            ctx.beginPath();
            ctx.roundRect(0, -11, 104, 22, 11);
            ctx.fillStyle = '#d9a05b';
            ctx.fill();
            ctx.lineWidth = 4;
            ctx.strokeStyle = '#1d1336';
            ctx.stroke();
            ctx.lineWidth = 3;
            ctx.strokeStyle = '#8a4f26';
            for (const x of [26, 48, 70]) { ctx.beginPath(); ctx.moveTo(x, -7); ctx.lineTo(x + 9, 7); ctx.stroke(); }
            ctx.restore();
          };
          const meter = () => {
            const [x, y] = [me.x - 70, feet() - HIGH - 56];
            box(x, y, 150, 22, '#3a3148');
            ctx.fillStyle = '#7fd36a';
            ctx.fillRect(x + 150 * 0.72, y + 2, 150 * 0.2, 18);
            ctx.fillStyle = '#ffe27a';
            ctx.fillRect(x + 2, y + 6, Math.min(1, charge) * 146, 10);
          };
          extras.add(loaf);
          extras.add(meter);
          held.act = false;
          for (let past = 0; state !== 'done' && past < 6;) {
            const dt = yield;
            past += dt;
            if (state === 'wait') {
              me.pose = { rightArm: -110, leftArm: -80 };
              if (held.act) state = 'hold';
            } else {
              charge += dt / 1.05;
              swing = -70 - charge * 90;
              me.pose = { rightArm: -140 - charge * 20, leftArm: -120, body: -10 * charge, x: charge > 0.6 ? Math.sin(time * 50) * 2 : 0 };
              if (!held.act || charge > 1.15) state = 'done';
            }
          }
          const isGood = charge >= 0.7 && charge <= 0.94;
          const isLong = charge > 0.94;
          extras.delete(meter);
          offer(null);
          const back = swing;
          yield* during(0.16, (t) => { swing = mix(back, 40, t); me.pose = { rightArm: -70, leftArm: -50, body: 18 * t }; });
          strike(power(isGood ? 9 : isLong ? 2 : 2 + Math.round(charge * 4)));
          if (isGood) { SOUND.good(); pop(['KNAPPERIG!', 'CRUNCHY!'], him.x, feet() - him.high - 80, '#7fd36a', 32); } else pop(isLong ? ['Te lang. Nu is het beschuit.', 'Too long. Now it is toast.'] : ['Kruimels.', 'Crumbs.'], him.x, feet() - him.high - 80, '#fff', 22);
          const from = him.x;
          yield* during(0.35, (t) => { him.x = from + Math.sin(t * Math.PI) * (isGood ? 46 : 14); });
          extras.delete(loaf);
          yield* walkTo(me, home(me.i), 0.6);
        },
      },
      regen: {
        icon: '🍪', name: ['Koekjesregen', 'Biscuit rain'], cost: 4,
        * go(me) {
          energy -= 4;
          tell(['Druk bij elk koekje dat in de ring is!', 'Press for every biscuit that is in the ring!']);
          offer(['Gooi!', 'Throw!']);
          const all = Array.from({ length: 6 }, (_, i) => ({ at: 0.9 + i * 0.52 + (i > 2 ? (i - 2) * -0.07 : 0), isHit: null }));
          let past = 0;
          const [x, y] = [me.x + 90, feet() - HIGH * 0.75];
          const show = () => {
            ctx.lineWidth = 7;
            ctx.strokeStyle = '#1d1336';
            ctx.beginPath();
            ctx.arc(x, y, 30, 0, Math.PI * 2);
            ctx.stroke();
            ctx.lineWidth = 3;
            ctx.strokeStyle = '#ffe27a';
            ctx.stroke();
            for (const one of all) {
              const far = one.at - past;
              if (one.isHit === null && far < 0.9) biscuit(x, y - far * 300, 20, past * 3);
              if (one.isHit) { const t = clamp((past - one.isHit) / 0.28, 0, 1); if (t < 1) biscuit(mix(x, him.x, t), mix(y, feet() - him.high * 0.6, t) - 60 * 4 * t * (1 - t), 20, t * 9); else if (!one.isDone) { one.isDone = true; strike(power(2)); } }
            }
          };
          extras.add(show);
          pressed.act = false;
          let good = 0;
          while (past < all.at(-1).at + 0.6) {
            past += yield;
            me.pose = { rightArm: -100 + Math.sin(time * 9) * 12, leftArm: 20 };
            if (pressed.act) {
              const one = all.find((other) => other.isHit === null && Math.abs(other.at - past) < 0.15);
              if (one) { one.isHit = past; good += 1; me.pose = { rightArm: -60, body: 12 }; SOUND.good(); } else pop(['Mis!', 'Miss!'], x, y - 50, '#fff', 22);
            }
          }
          extras.delete(show);
          offer(null);
          me.pose = null;
          if (good === all.length) { me.hp = Math.min(me.most, me.hp + 4); pop(['ALLE ZES! +4 ❤', 'ALL SIX! +4 ❤'], me.x, feet() - HIGH - 40, '#7fd36a', 28); }
          yield* during(0.4);
        },
      },
      eten: {
        icon: '🎒', name: ['Eten', 'Food'],
        * go(me) {
          const what = yield* ask([
            { id: 'koek', icon: '🍪', name: ['Koek: +10 ❤', 'Biscuit: +10 ❤'], small: `× ${bag.koek}`, isOff: !bag.koek },
            { id: 'limonade', icon: '🥤', name: ['Limonade: +6 ⚡', 'Lemonade: +6 ⚡'], small: `× ${bag.limonade}`, isOff: !bag.limonade },
            { id: null, icon: '↩️', name: ['Terug', 'Back'] },
          ]);
          if (!what) return false;
          bag[what] -= 1;
          tell();
          yield* during(0.9, () => { me.pose = { rightArm: -140 + Math.sin(time * 22) * 12, head: 8 }; });
          SOUND.eat();
          if (what === 'koek') me.hp = Math.min(me.most, me.hp + 10);
          else energy = Math.min(energyMost, energy + 6);
          pop(what === 'koek' ? '+10 ❤' : '+6 ⚡', me.x, feet() - HIGH - 40, '#7fd36a');
          me.pose = null;
          yield* during(0.5);
          return true;
        },
      },
      weg: { icon: '🏃', name: ['Wegrennen', 'Run away'] },
    };

    function* ask(list) {
      const extra = heroes.length > 1 && marked >= list.length;
      if (extra) marked = 0;
      let done;
      menu.innerHTML = list.map(({ icon, name, small, isOff }) => `<button type="button"${isOff ? ' disabled' : ''}><i>${icon}</i>${both(name)}${small ? `<small>${small}</small>` : ''}</button>`).join('');
      [...menu.children].forEach((button, i) => button.addEventListener('click', () => { if (!list[i].isOff) { done = list[i].id; choose = null; } }));
      marked = Math.min(marked, list.length - 1);
      menu.hidden = false;
      offer(null);
      choose = true;
      showMarked();
      while (choose) yield;
      menu.hidden = true;
      held.act = pressed.act = held.duck = pressed.duck = false;
      SOUND.pick();
      return done;
    }

    // ---------- what the other one can do ----------
    let isDodging = null; // who is moved by the buttons now
    const DUCK = 0.62; // so high is he then
    function dodge(dt) { // every frame, in the turn of the other one
      const me = isDodging;
      if (!me) return;
      if (pressed.act && me.up === 0 && !me.isDucked) { me.fall = 760; SOUND.jump(); }
      if (me.fall || me.up > 0) {
        me.fall -= 2300 * dt;
        me.up = Math.max(0, me.up + me.fall * dt);
        if (!me.up) me.fall = 0;
        me.pose = Avatar.move(me.avatar, 'jump', clamp(0.5 - me.fall / 1520, 0, 1));
        me.isDucked = false;
      } else {
        me.isDucked = held.duck;
        me.pose = me.isDucked ? Avatar.move(me.avatar, 'crouch', time) : null;
      }
    }
    const isOver = (me, high) => me.up > high; // he jumps over it
    const isUnder = (me) => me.isDucked && !me.up;
    let isBitten = false; // he was hit in this turn
    function hurt(me, much, words2 = null) {
      isBitten = true;
      me.hp = Math.max(0, me.hp - much);
      me.flash = 0.6;
      shaking = 0.5;
      pop(`-${much}`, me.x, feet() - HIGH - 30, '#ff8f7a', 34);
      if (words2) pop(words2, me.x, feet() - HIGH - 80, '#fff', 22);
      SOUND.ouch();
    }
    const missed = (me) => { pop(pick([['Ontweken!', 'Dodged!'], ['Mis!', 'Missed!'], ['Te langzaam!', 'Too slow!']]), me.x, feet() - HIGH - 50, '#7fd36a', 26); SOUND.good(); };
    const fast = () => (him.hp < him.most / 2 ? 1.22 : 1) * (1 + (level - 1) * 0.02);
    const LOW = { hint: ['Laag! Spring!', 'Low! Jump!'] };
    const TOP = { hint: ['Hoog! Buk!', 'High! Duck!'] };
    // Something flies to him. isHigh: duck. draw(x, y)
    function* shoot(me, { isHigh, speed, much, show, from = him.x - 60, words: line }) {
      const thing = { x: from, y: feet() - (isHigh ? HIGH * 0.88 : 22) };
      const paint = () => show(thing.x, thing.y);
      extras.add(paint);
      let isDone = false;
      while (thing.x > -80) {
        thing.x -= speed * (yield);
        if (!isDone && Math.abs(thing.x - me.x) < 30) {
          if (isHigh ? !isUnder(me) : !isOver(me, 34)) { hurt(me, much, line); isDone = true; break; }
        }
        if (!isDone && thing.x < me.x - 40) { isDone = true; missed(me); }
      }
      extras.delete(paint);
    }
    const ATTACKS = {
      // He runs at you. Come down on his head and it hurts him
      * ren(me) {
        tell(['Hij rent! Spring op zijn hoofd!', 'He is running! Jump on his head!']);
        const from = him.x;
        yield* during(0.8, () => { him.x = from + Math.sin(time * 40) * 3; him.turn = -6; });
        if (Math.random() < 0.4) { // or not yet
          yield* during(0.4, (t) => { him.x = mix(from, from - 110, t); });
          yield* during(pick([0.35, 0.7]), () => {});
        }
        const speed = 560 * fast();
        let isDone = false;
        while (him.x > -120) {
          const dt = yield;
          him.x -= speed * dt;
          him.up = Math.abs(Math.sin(time * 14)) * 8;
          if (isDone || Math.abs(him.x - me.x) > 52) continue;
          if (me.up > 45 && me.fall < 0 && me.up < him.high * 0.95) { // on his head
            isDone = true;
            me.fall = 560;
            strike(power(4));
            pop(['BOINK!', 'BOINK!'], him.x, feet() - him.high - 60, '#7fd36a', 34);
            him.tall = 0.6;
          } else if (me.up < him.high * 0.5) { isDone = true; hurt(me, 5); }
        }
        if (!isDone) missed(me);
        him.tall = 1;
        him.turn = 0;
        yield* back(from);
      },
      // Low or high, you see it on his arms
      * gooi(me) {
        const things = [
          ['een blik verf', '#e0532b', (x, y) => { box(x - 15, y - 18, 30, 34, '#e0532b'); box(x - 10, y - 8, 20, 12, '#fff', 0); }],
          ['een koek', '#d9a05b', (x, y) => biscuit(x, y - 4, 19, time * 9)],
          ['een sok', '#8fd6b4', (x, y) => { box(x - 9, y - 20, 18, 26, '#8fd6b4'); box(x - 22, y - 2, 31, 14, '#8fd6b4'); }],
        ];
        for (let n = 0; n < (him.hp < him.most / 2 ? 3 : 2); n += 1) {
          const isHigh = Math.random() < 0.5;
          tell((isHigh ? TOP : LOW).hint);
          const show = pick(things)[2];
          const paint = () => show(him.x - 40, feet() - (isHigh ? him.high + 26 : 24));
          extras.add(paint);
          yield* during(0.75 / fast(), () => { him.turn = isHigh ? 8 : -12; him.tall = isHigh ? 1.06 : 0.86; });
          extras.delete(paint);
          him.turn = 0;
          him.tall = 1;
          yield* shoot(me, { isHigh, speed: 560 * fast(), much: 4, show });
          yield* during(0.2, () => {});
        }
      },
      // He walks up very quietly, and then grabs
      * pik(me) {
        tell(['Hij sluipt... Wacht op het uitroepteken!', 'He sneaks... Wait for the exclamation mark!']);
        const from = him.x;
        yield* during(1.1, (t) => { him.x = mix(from, me.x + 135, t); him.up = Math.abs(Math.sin(time * 8)) * 7; him.tall = 0.9; });
        him.up = 0;
        yield* during(pick([0.4, 0.8, 1.3]), () => {});
        pop('!', him.x, feet() - him.high - 26, '#ffe27a', 56);
        tone(900, 900, 0.09, 0.06);
        yield* during(0.34 / fast(), () => { him.turn = 10; });
        let isDone = false;
        yield* during(0.3, (t) => {
          him.x = mix(me.x + 135, me.x + 20, Math.sin(t * Math.PI));
          if (t < 0.35 || t > 0.65 || isDone || isOver(me, 40)) return;
          isDone = true;
          const loot = Object.keys(bag).find((one) => bag[one]);
          if (loot) bag[loot] -= 1;
          hurt(me, 3, loot === 'koek' ? ['Je koek!', 'Your biscuit!'] : loot ? ['Je limonade!', 'Your lemonade!'] : null);
        });
        him.turn = 0;
        him.tall = 1;
        if (!isDone) missed(me);
        yield* back(from);
      },
      // Waves of shadow over the ground, and not always at the same time
      * golf(me) {
        tell(LOW.hint);
        const from = him.high;
        const waves = Array.from({ length: him.hp < him.most / 2 ? 4 : 3 }, (_, i) => i);
        const list = [];
        const wave = (x, y) => {
          ctx.beginPath();
          ctx.moveTo(x + 60, y + 24);
          ctx.quadraticCurveTo(x + 34, y - 30, x - 26, y - 26);
          ctx.quadraticCurveTo(x - 4, y - 8, x - 22, y + 24);
          ctx.closePath();
          ctx.fillStyle = isOwn ? foe.color : '#3a1d6b';
          ctx.fill();
          ctx.lineWidth = 4;
          ctx.strokeStyle = isOwn ? '#fff' : '#b98cff';
          ctx.stroke();
        };
        for (const i of waves) {
          yield* arc(him, him.x, 0, 90, 0.42);
          shaking = 0.3;
          tone(110, 50, 0.25, 0.1, 'sawtooth');
          list.push(shoot(me, { isHigh: false, speed: (470 + (i % 2) * 90) * fast(), much: 4, show: wave }));
          list.at(-1).next();
          const wait = pick([0.35, 0.55, 0.8]);
          for (let past = 0; past < wait;) { const dt = yield; past += dt; run(dt); }
        }
        function run(dt) { for (const one of [...list]) if (one.next(dt).done) list.splice(list.indexOf(one), 1); }
        while (list.length) run(yield);
        him.high = from;
      },
      // He sinks into the ground, and comes up under you
      * schaduw(me) {
        tell(['Hij is een schaduw! Spring als die trilt!', 'He is a shadow! Jump when it shakes!']);
        const from = him.x;
        yield* during(0.4, (t) => { him.tall = mix(1, 0.04, t); him.wide = mix(1, 1.4, t); });
        him.alpha = 0;
        const spot = { x: from, shake: 0 };
        const paint = () => {
          ctx.beginPath();
          ctx.ellipse(spot.x + Math.sin(time * 60) * spot.shake, feet(), 58, 13, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#1b0b33';
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#b98cff';
          ctx.stroke();
          ctx.fillStyle = '#fff';
          for (const side of [-1, 1]) ctx.fillRect(spot.x + side * 14 - 5 + Math.sin(time * 60) * spot.shake, feet() - 5, 10, 8);
        };
        extras.add(paint);
        for (let n = 0; n < (him.hp < him.most / 2 ? 3 : 2); n += 1) {
          const start_ = spot.x;
          const goal = me.x;
          yield* during(0.75 / fast(), (t) => { spot.x = mix(start_, goal, t * t * (3 - 2 * t)); });
          yield* during(pick([0.15, 0.5, 0.9]), () => {});
          tone(700, 900, 0.12, 0.06);
          yield* during(0.36 / fast(), () => { spot.shake = 7; });
          spot.shake = 0;
          him.x = spot.x;
          him.alpha = 1;
          him.wide = 0.7;
          let isDone = false;
          yield* during(0.28, (t) => {
            him.tall = Math.max(0.04, Math.sin(t * Math.PI) * 0.45);
            if (!isDone && t > 0.15 && t < 0.8 && !isOver(me, 36)) { isDone = true; hurt(me, 4); }
          });
          him.alpha = 0;
          if (!isDone) missed(me);
          if (me.hp <= 0) break;
          const away = me.x + pick([200, 300]);
          const at = spot.x;
          yield* during(0.4, (t) => { spot.x = mix(at, away, t); });
        }
        const at = spot.x;
        yield* during(0.5, (t) => { spot.x = mix(at, from, t); });
        extras.delete(paint);
        Object.assign(him, { x: from, alpha: 1 });
        yield* during(0.3, (t) => { him.tall = mix(0.04, 1, t); him.wide = mix(1.4, 1, t); });
      },
      // Over the ground with his cape wide, at the height of your head
      * cape(me) {
        tell(TOP.hint);
        const from = him.x;
        yield* arc(him, from, 175, 40, 0.5);
        yield* during(pick([0.3, 0.7]), () => { him.up = 175 + Math.sin(time * 6) * 8; him.turn = 12; });
        const speed = 660 * fast();
        let isDone = false;
        him.turn = 62;
        him.up = HIGH * 0.78;
        while (him.x > -160) {
          const dt = yield;
          him.x -= speed * dt;
          if (isDone || Math.abs(him.x - me.x) > 60) continue;
          if (!isUnder(me)) { isDone = true; hurt(me, isOwn ? 5 : 6, isOwn ? null : ['Cape in je gezicht!', 'Cape in your face!']); }
        }
        if (!isDone) missed(me);
        Object.assign(him, { turn: 0, up: 0 });
        yield* back(from);
      },
    };
    function* back(x) { // he comes in again on the right
      if (him.x < width * 0.5) him.x = width + 120;
      const from = him.x;
      yield* during(0.55, (t) => { him.x = mix(from, x, t); him.up = Math.abs(Math.sin(time * 11)) * 8; });
      him.up = 0;
    }

    // ---------- the fight ----------
    const alive = () => heroes.filter((one) => one.hp > 0);
    function lieDown(one) { one.isDown = true; one.turn = -88; one.up = 6; }
    function* fight() {
      tell(pick(type.hello));
      yield* during(0.4);
      if (isFirst) {
        yield* during(0.6);
        strike(power(4));
        pop(['Van boven! Dat telt ook!', 'From above! That counts too!'], him.x, feet() - him.high - 80, '#7fd36a', 26);
      }
      yield* during(1.7);
      let isHalf = false;
      let last = null;
      while (true) {
        for (const me of heroes) {
          if (me.hp <= 0) continue;
          let isTurn = true;
          while (isTurn) {
            tell(heroes.length > 1 ? [`${me.name}: wat doe je?`, `${me.name}: what will you do?`] : ['Wat doe je?', 'What will you do?']);
            const list = Object.entries(MOVES).map(([id, { icon, name, cost }]) => ({ id, icon, name, small: cost ? `⚡ ${cost}` : '', isOff: cost > energy || (id === 'eten' && !bag.koek && !bag.limonade) }));
            const id = yield* ask(list);
            if (id === 'weg') {
              tell(['Dag! Ik moet ineens ergens heen!', 'Bye! I suddenly have to be somewhere!']);
              yield* walkTo(me, -120, 0.8);
              return 'fled';
            }
            const turn = MOVES[id].go(me);
            isTurn = (yield* turn) === false;
          }
          tell();
          if (him.hp <= 0) return 'won';
          yield* during(0.35);
        }
        if (type.half && !isHalf && him.hp <= him.most / 2) {
          isHalf = true;
          tune?.faster();
          tell(type.half);
          yield* during(2.4, () => { him.turn = Math.sin(time * 18) * 4; });
          him.turn = 0;
        }
        const me = pick(alive());
        const what = pick(type.attacks.filter((one) => one !== last || type.attacks.length === 1));
        last = what;
        isDodging = me;
        isBitten = false;
        offer(['Springen', 'Jump'], true);
        const arrow = () => letters('▼', me.x, feet() - me.up - HIGH - 22 + Math.sin(time * 7) * 5, 26, '#ffe27a');
        if (heroes.length > 1) extras.add(arrow);
        yield* during(0.45);
        yield* ATTACKS[what](me);
        while (me.up > 0) yield;
        extras.delete(arrow);
        isDodging = null;
        me.pose = null;
        me.isDucked = false;
        if (!isBitten) energy = Math.min(energyMost, energy + 1);
        offer(null);
        for (const one of heroes) if (one.hp <= 0 && !one.isDown) lieDown(one);
        tell();
        if (him.hp <= 0) return 'won';
        if (!alive().length) return 'lost';
        yield* during(0.4);
      }
    }
    let isDecided = false;
    function* flow() {
      const end = yield* fight();
      isDecided = true;
      tune?.stop();
      offer(null);
      if (end === 'fled') return end;
      if (end === 'won') {
        tell(pick(type.lose));
        yield* during(0.6, (t) => { him.turn = 84 * t * (him.parts ? -1 : 1); him.up = Math.sin(t * Math.PI) * 60; });
        him.up = 0;
        SOUND.win();
        if (isOwn) { yield* during(1.1); return end; }
        const xp = saved.xp + type.xp;
        write(KEY, { xp, won: saved.won + 1 });
        yield* during(1.8, () => { for (const one of alive()) { one.pose = { rightArm: 150 + Math.sin(time * 12) * 16, leftArm: -150 - Math.sin(time * 12) * 16 }; one.up = Math.abs(Math.sin(time * 8)) * 16; } });
        for (const one of heroes) one.up = one.isDown ? one.up : 0;
        const now = levelOf(xp);
        tell(now > level ? [`GEWONNEN! Je bent nu level ${now}: meer ❤, meer ⚡, hardere klappen.`, `YOU WON! You are level ${now} now: more ❤, more ⚡, harder hits.`] : XP[now] ? [`GEWONNEN! Nog ${XP[now] - xp} punten tot level ${now + 1}.`, `YOU WON! ${XP[now] - xp} more points to level ${now + 1}.`] : ['GEWONNEN! Je bent al zo sterk als maar kan.', 'YOU WON! You cannot get any stronger.']);
      } else {
        SOUND.lose();
        tell(pick(type.win));
        yield* during(isOwn ? 1.6 : 2.2);
        if (isOwn) return end;
        tell(['Je bent moe. Even zitten, en dan nog een keer.', 'You are tired. Sit down for a bit, and then try again.']);
      }
      yield* ask([{ id: 'ok', icon: end === 'won' ? '🏆' : '😮‍💨', name: end === 'won' ? ['Verder', 'Continue'] : ['Oké', 'Okay'] }]);
      return end;
    }

    return new Promise((done) => {
      const run = flow();
      let last = performance.now();
      let isOver_ = false;
      function finish(end) {
        isOver_ = true;
        tune?.stop();
        for (const name of ['keydown', 'keyup']) window.removeEventListener(name, key, true);
        window.removeEventListener('blur', lost);
        window.removeEventListener('resize', fit);
        el.remove();
        isOn = false;
        if (isOwn) isQuiet = read('gevecht-stil', false) === true;
        else if (end === 'won') {
          unlock(kind === 'toaf' ? 'schaduwbaas' : 'vechtersbaas');
          window.Miebux?.earn('straat', type.pay, document.querySelector('.player-panel') || undefined);
        }
        done(end);
      }
      function frame(now) {
        if (isOver_) return;
        requestAnimationFrame(frame);
        const dt = Math.min(0.04, Math.max(0, (now - last) / 1000));
        last = now;
        time += dt;
        if (!isDecided) tune?.play();
        shaking = Math.max(0, shaking - dt * 1.6);
        him.flash = Math.max(0, him.flash - dt);
        for (const one of heroes) one.flash = Math.max(0, one.flash - dt);
        for (const one of [...pops]) { one.time += dt; if (one.time > 1.1) pops.splice(pops.indexOf(one), 1); }
        dodge(dt);
        const { done: isDone, value } = run.next(dt);
        pressed.act = pressed.duck = false;
        if (isDone) return finish(value);
        draw();
      }
      requestAnimationFrame(frame);
      // For a test: what goes on now
      window.Gevecht.now = { heroes, him, bag, pressed, held, push, tune, get energy() { return energy; }, get isMenu() { return Boolean(choose); } };
    });
  }

  return { start, FOES, get isOn() { return isOn; } };
})();
