// A fight in turns for player 1, with the thief of the street or with Shadow Toaf. It is all about timing: press at the right moment
// and a hit does more, and in the turn of the other one you can jump over what he does, or duck under it. js/speler.js loads this
// the first time somebody fights (window.Vecht), and the street stands still meanwhile (js/home.js). An enemy in a game that somebody
// made can fight like this too: js/spel.js, kind 'eigen'.
//
//   Gevecht.start({ kind: 'dief' | 'toaf', hero: { parts, avatar, name }, partner, foe, place: 'straat' | 'schuur', isFirst })
//     gives a promise of 'won', 'lost' or 'fled'. partner: somebody who helps. foe: { parts, avatar } when the thief is not the
//     burglar himself. isFirst: he jumped on him, so the other one starts with less
//   kind 'arena': waves of enemies, js/arena.js. WAVES says who comes, and PRESENTS what you can choose after a wave
//   kind 'eigen': foe: { hp, attacks, color, high, draw(ctx, high, time), view, ground, arena, isMuted, hasMusic, flee }. flee: 'no' when
//     he cannot run away, 'hurt' when it costs a life. draw: his feet are at 0,0 and he looks to
//     the left. view: a picture for the background. arena(time): a drawing of 16 by 9 over it, with the ground at two thirds.
//     This gives no level, no Miebux and no achievement. More of foe: group (1 to 3 at once), punch (how hard), called, hello and bye
//     (what he is called and says, [Dutch, English], as plain text), after (the lines when you won) and hasDown (draw does the falling).
//     draw also gets a state ('idle', 'hit', 'hurt' or 'down') and how long that is going on. hero and partner can have such a draw too.
//     mine: { level, hp, most, energy, energyMost, bag, isGrown } of the player. Afterwards hp, energy and bag are how he came out
//
// To add something: a line in FOES, with its attacks in ATTACKS. An attack is a generator: dt = yield is one frame. hurt(hero, much)
// when it hits, and isOver(hero) and isUnder(hero) tell if he is out of the way. What he can do himself is in MOVES.
// Whoever has a high level meets stronger ones: more hearts, harder hits, more attacks (extra: from which rank), and a burglar who
// calls somebody (calls). Your level is kept in this browser (key 'gevecht').
//
// There can be more enemies at once: foes. him is the one that it is about now: you hit him, or he attacks.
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
  const XP = [0, 4, 12, 24, 40, 60, 85, 115, 150, 190, 235, 285, 340, 400, 465, 535, 610, 690, 775, 865]; // so much for every level

  const FOES = {
    dief: {
      name: ['De inbreker', 'The burglar'], hp: 22, xp: 4, pay: 5, image: '/assets/Home/inbreker.png', high: 170, looks: -1,
      attacks: ['ren', 'gooi', 'pik'], extra: [[3, 'boemerang']], calls: 'hulpje',
      hello: [['Ha! Jij krijgt mij nooit. Ik heb een ZAK.', 'Ha! You will never get me. I have a BAG.'], ['Kunnen we dit niet uitpraten? Nee? Oké.', 'Can we not talk about this? No? Okay.']],
      lose: [['Au! Oké! Ik geef het op! Mijn zak ook!', 'Ouch! Okay! I give up! My bag too!']],
      win: [['HA! En nu ren ik weg. Heel langzaam. Zodat je het ziet.', 'HA! And now I run away. Very slowly. So you can see it.']],
    },
    toaf: {
      name: ['Shadow Toaf', 'Shadow Toaf'], hp: 38, xp: 10, pay: 12, image: '/assets/Home/shadow-toaf.png', high: 205, looks: -1,
      attacks: ['golf', 'schaduw', 'cape'], extra: [[4, 'kloon'], [7, 'boemerang']],
      hello: [['Eindelijk. Iemand die niet Toaf is.', 'At last. Somebody who is not Toaf.'], ['Mijn cape en ik hebben de hele dag geoefend.', 'My cape and I have been practising all day.']],
      half: ['GENOEG! Nu ga ik SNELLER! Even mijn cape rechttrekken.', 'ENOUGH! Now I go FASTER! Let me fix my cape first.'],
      lose: [['Nee! Mijn cape! ...Donderdag weer?', 'No! My cape! ...Same time on Thursday?']],
      win: [['MWAHAHA! O. Gaat het? Wil je water?', 'MWAHAHA! Oh. Are you all right? Do you want some water?']],
    },
    hulpje: {
      name: ['Het hulpje', 'The helper'], hp: 11, xp: 2, pay: 2, image: '/assets/Home/inbreker.png', high: 118, looks: -1, attacks: ['ren', 'gooi'], extra: [[6, 'pik']],
      hello: [['Ik loop stage!', 'I am an intern!']], lose: [['Ik ga dit aan mijn stagebegeleider vertellen!', 'I will tell my supervisor about this!']], win: [['Krijg ik nu een voldoende?', 'Do I pass now?']],
    },
    kip: {
      name: ['Boze kip', 'Angry chicken'], hp: 12, xp: 2, pay: 2, look: { set: 'Kip' }, high: HIGH, looks: -1, attacks: ['ren', 'gooi'], throws: 'ei', extra: [[6, 'cape']],
      hello: [['TOK.', 'BAWK.']], lose: [['tok...', 'bawk...']], win: [['TOK TOK TOK!', 'BAWK BAWK BAWK!']],
    },
    flimflam: {
      name: ['MrFlimFlam', 'MrFlimFlam'], hp: 26, xp: 6, pay: 5, look: { set: 'Boer Harm', head: 'Template', hat: 'cowboy' }, high: HIGH, looks: -1, attacks: ['golf', 'ren', 'gooi'], color: '#e8622b', extra: [[5, 'boemerang']],
      hello: [['Ik heb een KNOP voor jou.', 'I have a BUTTON for you.']], lose: [['Wie drukte er op verliezen?!', 'Who pressed the losing button?!']], win: [['En dat was nog niet eens de goede knop!', 'And that was not even the right button!']],
    },
    eigen: {
      name: ['Vijand', 'Enemy'], hp: 10, xp: 0, high: 165, looks: -1, attacks: ['ren', 'golf'],
      hello: [['Een gevecht!', 'A fight!']], lose: [['Verslagen!', 'Beaten!']], win: [['Verloren!', 'You lost!']],
    },
  };

  // Who comes in the arena. After the last line it goes on with two of ANY, and every fifth wave Shadow Toaf
  const WAVES = [['dief'], ['kip', 'kip'], ['dief', 'hulpje'], ['flimflam'], ['toaf'], ['kip', 'hulpje'], ['flimflam', 'kip'], ['dief', 'kip'], ['flimflam', 'hulpje'], ['toaf', 'hulpje']];
  const ANY = ['dief', 'kip', 'hulpje', 'flimflam'];
  const PRESENTS = {
    hart: { icon: '❤️', name: ['+6 ❤ erbij, voor altijd', '+6 ❤ on top'] },
    bliksem: { icon: '⚡', name: ['+4 ⚡ erbij', '+4 ⚡ on top'] },
    kracht: { icon: '💪', name: ['Hardere klappen', 'Harder hits'] },
    eten: { icon: '🎒', name: ['Een koek en limonade', 'A biscuit and lemonade'] },
    kussen: { icon: '🛏️', name: ['Kussen: de eerste klap per golf telt niet', 'Pillow: the first hit of a wave does not count'], isOnce: true },
    pleister: { icon: '🩹', name: ['Helemaal beter', 'All better'] },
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

  function start({ kind, hero, partner = null, foe = null, place = 'straat', isFirst = false, mine = null }) {
    if (isOn || (!FOES[kind] && kind !== 'arena')) return Promise.resolve('fled');
    isOn = true;
    if (!document.getElementById('gevecht-style')) document.head.append(Object.assign(document.createElement('style'), { id: 'gevecht-style', textContent: STYLE }));
    const isOwn = kind === 'eigen';
    const isArena = kind === 'arena';
    const safe = (text) => String(text).replace(/[&<>"']/g, (one) => `&#${one.charCodeAt(0)};`); // somebody made this text, and tell() and ask() make HTML
    const lineOf = (words, other) => ([].concat(words || '').some((text) => text.trim()) ? [[].concat(words)[0] || words[1], [].concat(words).at(-1) || words[0]] : other); // [Dutch, English], also when there is one
    const safeLine = (words) => words && lineOf(words, null)?.map(safe);
    const type = isOwn ? { ...FOES.eigen, hp: foe.hp, high: foe.high || FOES.eigen.high, attacks: foe.attacks, name: lineOf(foe.called, FOES.eigen.name), hello: [safeLine(foe.hello) || FOES.eigen.hello[0]], lose: [safeLine(foe.bye) || FOES.eigen.lose[0]] } : FOES[isArena ? WAVES[0][0] : kind];
    if (isOwn) isQuiet = foe.isMuted;
    let tune = isOwn && foe.hasMusic ? null : band(TUNES[kind] || TUNES.dief); // a game can have its own music
    const kept = isOwn ? null : read(KEY, {});
    const saved = { xp: Number(kept?.xp) || 0, won: Number(kept?.won) || 0 };
    const levelOf = (xp) => XP.filter((much) => xp >= much).length;
    const level = levelOf(saved.xp);
    const strong = mine?.level || level; // of the player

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
    const home = (i) => (heroes.length > 1 ? [width * 0.3, width * 0.15][i] : width * 0.24);
    const person = ({ parts, avatar, name, draw: own }, i) => ({ parts, avatar, name, own, i, hp: (!i && mine?.hp) || mine?.most || 18 + level * 2, most: mine?.most || 18 + level * 2, x: 0, up: 0, fall: 0, dir: 1, pose: null, flash: 0, high: HIGH, isHero: true, isDown: false });
    const heroes = [];
    heroes.push(person(hero, 0));
    if (partner) heroes.push(person(partner, 1));
    // Somebody of the fitting room: { parts, avatar } when the pictures are there
    const people = {};
    function dress(id) {
      const { look } = FOES[id];
      if (!look || people[id]) return;
      people[id] = {};
      const parts = Object.fromEntries(Object.keys(Avatar.PARTS).map((part) => [part, { item: part === 'head' && look.head ? look.head : look.set }]));
      const avatar = Avatar.clean({ hat: look.hat, parts });
      Avatar.layers(avatar).then((layers) => { people[id] = { parts: layers, avatar }; }).catch(() => {});
    }
    if (isArena) for (const id of ANY) dress(id);
    let wave = 1; // in the arena
    const rank = () => level + (isArena ? Math.floor((wave - 1) / 2) : 0);
    const bite = () => (isOwn ? foe.punch || 1 : (1 + (level - 1) * 0.07) * (isArena ? 0.95 + wave * 0.05 : 1)); // how hard they hit
    // One enemy. strong: so many times as strong. seat: 0 in front, 1 at the back
    function make(id, strong = 1, seat = 0) {
      const it = id === kind || !FOES[id] ? type : FOES[id];
      const mine = id === kind && foe ? foe : people[id]?.parts ? people[id] : null; // its own looks
      const most = Math.round(it.hp * (1 + (level - 1) * 0.12) * (partner && !isOwn ? 1.4 : 1) * strong);
      return {
        ...(mine || {}), id, type: it, seat, hp: most, most, x: 0, up: 0, dir: -1, pose: null, flash: 0, high: mine?.parts ? HIGH : it.high, looks: it.looks, wide: 1, tall: 1, turn: 0, alpha: 1, isHim: true,
        image: it.image && !mine ? picture(it.image) : null, name: id === 'dief' && mine ? ['De dief', 'The thief'] : it.name,
        attacks: isOwn ? it.attacks : [...it.attacks, ...(it.extra || []).filter(([from]) => rank() >= from).map(([, what]) => what)],
        last: null, isHalf: false, willCall: Boolean(it.calls) && !isOwn && rank() >= 3 && Math.random() < (rank() >= 6 ? 0.8 : 0.5),
      };
    }
    let foes = Array.from({ length: isOwn ? foe.group || 1 : 1 }, (_, i) => make(isArena ? WAVES[0][0] : kind, isArena ? 0.8 : 1, i));
    if (foes.length > 1) foes.forEach((one, i) => { one.name = one.name.map((text) => `${text} ${i + 1}`); one.high *= foes.length > 2 ? 0.8 : 0.9; });
    let him = foes[0];
    const seatX = (one) => width * ([[0.76], [0.68, 0.9], [0.6, 0.76, 0.92]][foes.length - 1]?.[foes.indexOf(one)] ?? 0.76);
    let boost = 1; // presents of the arena
    let hasPillow = false;
    let isSoft = false; // the pillow is still there in this wave
    let energy = mine?.energy ?? 8 + level;
    let energyMost = mine?.energyMost ?? energy;
    const bag = { koek: 2, limonade: 1, ...mine?.bag };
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
    const place2 = () => { for (const one of heroes) one.x = home(one.i); for (const one of foes) one.x = seatX(one); };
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
    // A dark hall with people on the stands who jump
    function arenaBack() {
      ctx.fillStyle = '#241640';
      ctx.fillRect(-20, -20, width + 40, floor + 20);
      const colors = ['#8a4f6b', '#4f7a5c', '#4a6396', '#94804a', '#6f4a8a', '#94604a'];
      for (let row = 0; row < 3; row += 1) {
        const y = floor - 170 + row * 52;
        for (let i = 0; i * 46 < width + 40; i += 1) {
          const jump = Math.max(0, Math.sin(time * (3 + ((i * 7 + row) % 4)) + i * 2.1)) * (shaking > 0 ? 16 : 5);
          ctx.fillStyle = colors[(i * 5 + row * 2) % colors.length];
          ctx.beginPath();
          ctx.arc(i * 46 + (row % 2) * 23, y - jump, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(i * 46 + (row % 2) * 23 - 16, y + 15 - jump, 32, 34);
        }
        ctx.fillStyle = ['#33205a', '#3c276a', '#462f7a'][row];
        ctx.fillRect(-20, y + 32, width + 40, 24);
      }
      for (const x of [0.25, 0.75]) { // two lamps
        const light = ctx.createLinearGradient(0, 0, 0, floor);
        light.addColorStop(0, '#fff3b055');
        light.addColorStop(1, '#fff3b000');
        ctx.fillStyle = light;
        ctx.beginPath();
        ctx.moveTo(width * x - 20, -20);
        ctx.lineTo(width * x + 20, -20);
        ctx.lineTo(width * x + 170, floor);
        ctx.lineTo(width * x - 170, floor);
        ctx.fill();
      }
      ctx.fillStyle = '#c1964e';
      ctx.fillRect(-20, floor, width + 40, height);
      ctx.fillStyle = '#1d1336';
      ctx.fillRect(-20, floor - 3, width + 40, 6);
      ctx.fillStyle = '#1d133622';
      for (let i = 0; i < 40; i += 1) ctx.fillRect((i * 173) % width, floor + 14 + ((i * 67) % 200), 14, 4);
    }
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
        if (foe.arena) { // so big that it fills the screen, with its ground under their feet
          const high = Math.max(((width + 40) * 9) / 16, ((floor + 20) * 3) / 2, (height - floor + 20) * 3);
          const wide = (high * 16) / 9;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(foe.arena(time), (width - wide) / 2, floor - (high * 2) / 3, wide, high);
          ctx.imageSmoothingEnabled = true;
        }
        return;
      }
      if (isArena || place === 'arena') return arenaBack();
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
    // For a drawing of your own: what somebody does now
    function stateOf(one) {
      const hurt = time - (one.hurtAt ?? -9);
      return one.hp <= 0 && hurt > 0.35 ? 'down' : hurt < 0.6 ? 'hurt' : one.acting ? 'hit' : 'idle';
    }
    const act = (one) => { one.acting = true; one.since = time; };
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
      if (one.own) {
        if (one.isDucked) ctx.scale(1.15, 0.6);
        one.own(ctx, HIGH, time, one.state || 'idle', time - (one.since || 0));
        return ctx.restore();
      }
      ctx.scale(ZOOM, ZOOM);
      ctx.translate(-Avatar.WIDTH / 2, -Avatar.HEIGHT);
      if (one.parts) Avatar.paint(ctx, one.parts, one.pose || Avatar.move(one.avatar, 'idle', time / 2.6));
      else box(Avatar.WIDTH / 2 - 30, 40, 60, Avatar.HEIGHT - 40, '#c4cd26');
      ctx.restore();
    }
    function drawHim(him) {
      if (him.parts) return drawPerson(him);
      const { image } = him;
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
      ctx.scale(him.dir * him.looks * him.wide, him.tall + breath);
      ctx.rotate((him.turn * Math.PI) / 180);
      if (isOwn) foe.draw(ctx, him.high, time, him.state || 'idle', time - (him.since || 0));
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
      for (const one of [...foes].reverse()) drawHim(one);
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
        if (!one.i) letters(isOwn && !mine?.isGrown ? `⚡ ${energy}` : `⚡ ${energy}   Lv ${strong}`, x, under + 54, 17, '#ffe27a');
      });
      for (const one of foes) {
        if (one.hp <= 0 && foes.length > 1) continue;
        const x = seatX(one);
        const wide = Math.min(190, width * [0.26, 0.18, 0.13][foes.length - 1]);
        bar(x - wide / 2, under, wide, one.hp / one.most, '#e0604a');
        letters(isOwn ? `❤ ${one.hp}` : t2(one.name), x, under + 30, foes.length > 1 ? 17 : 20, '#fff');
        if (isOwn && type.name !== FOES.eigen.name) { const text = t2(one.name); letters(text.length > 18 ? `${text.slice(0, 17)}…` : text, x, under + 54, foes.length > 2 ? 14 : 17, '#fff'); }
      }
      if (isArena) letters(t2([`Golf ${wave}`, `Wave ${wave}`]), 16, 34, 26, '#ffe27a', 'left');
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
      him.hurtAt = him.since = time;
      shaking = 0.35;
      pop(`-${much}`, him.x + 20, feet() - him.up - him.high - 10, '#ffe27a', 30 + Math.min(20, much * 2));
      SOUND.hit();
    }
    const power = (much) => Math.max(1, Math.round(much * (1 + (strong - 1) * 0.1) * boost));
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
            act(me);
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
          act(me);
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
              if (one) { one.isHit = past; good += 1; act(me); me.pose = { rightArm: -60, body: 12 }; SOUND.good(); } else pop(['Mis!', 'Miss!'], x, y - 50, '#fff', 22);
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
    function hurt(me, base, words2 = null) {
      isBitten = true;
      if (isSoft) {
        isSoft = false;
        pop(['*POF* Kussen!', '*POOF* Pillow!'], me.x, feet() - HIGH - 50, '#7fd36a', 30);
        return;
      }
      const much = Math.round(base * bite());
      me.hp = Math.max(0, me.hp - much);
      me.flash = 0.6;
      me.hurtAt = me.since = time;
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
        const things = him.type.throws === 'ei' ? [['een ei', '#fff3d6', (x, y) => { ctx.beginPath(); ctx.ellipse(x, y - 4, 14, 19, time * 7, 0, Math.PI * 2); ctx.fillStyle = '#fff3d6'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#1d1336'; ctx.stroke(); }]] : [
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
          ctx.fillStyle = isOwn ? foe.color : him.type.color || '#3a1d6b';
          ctx.fill();
          ctx.lineWidth = 4;
          ctx.strokeStyle = isOwn ? '#fff' : him.type.color ? '#ffe27a' : '#b98cff';
          ctx.stroke();
        };
        for (const i of waves) {
          const jump = arc(him, him.x, 0, 90, 0.42);
          for (let isUp = !jump.next().done; isUp;) { const dt = yield; isUp = !jump.next(dt).done; run(dt); } // the waves that are there go on meanwhile
          shaking = 0.3;
          tone(110, 50, 0.25, 0.1, 'sawtooth');
          list.push(shoot(me, { isHigh: false, speed: (470 + (i % 2) * 90) * fast(), much: 4, show: wave }));
          list.at(-1).next();
          const wait = pick([0.5, 0.7, 0.95]); // less, and you cannot land in between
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
      // Once past you, and then back again at the other height
      * boemerang(me) {
        const show = (x, y) => {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(time * 16);
          ctx.beginPath();
          ctx.moveTo(-22, -16);
          ctx.quadraticCurveTo(24, -22, 18, 24);
          ctx.lineTo(6, 22);
          ctx.quadraticCurveTo(8, -6, -22, -4);
          ctx.closePath();
          ctx.fillStyle = '#f4c95d';
          ctx.fill();
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#1d1336';
          ctx.stroke();
          ctx.restore();
        };
        const isHigh = Math.random() < 0.5;
        tell((isHigh ? TOP : LOW).hint);
        yield* during(0.7 / fast(), () => { him.turn = isHigh ? 8 : -12; });
        him.turn = 0;
        yield* shoot(me, { isHigh, speed: 540 * fast(), much: 4, show });
        if (me.hp <= 0) return;
        const isHighBack = !isHigh;
        tell(isHighBack ? ['Hij komt TERUG! Hoog! Buk!', 'It comes BACK! High! Duck!'] : ['Hij komt TERUG! Laag! Spring!', 'It comes BACK! Low! Jump!']);
        const thing = { x: -30, y: feet() - (isHighBack ? HIGH * 0.88 : 22) };
        const paint = () => show(thing.x, thing.y);
        yield* during(0.7 / fast());
        extras.add(paint);
        let isDone = false;
        while (thing.x < him.x - 20) {
          thing.x += 480 * fast() * (yield);
          if (!isDone && Math.abs(thing.x - me.x) < 30 && (isHighBack ? !isUnder(me) : !isOver(me, 34))) { isDone = true; hurt(me, 4, ['Van achteren!', 'From behind!']); }
          if (!isDone && thing.x > me.x + 40) { isDone = true; missed(me); }
        }
        extras.delete(paint);
      },
      // Three shadows of himself, one by one: over the ground or through the air
      * kloon(me) {
        tell(['Hij is met z\'n DRIEËN?! Kijk goed: laag of hoog?', 'There are THREE of him?! Look closely: low or high?']);
        const { image } = him;
        yield* during(0.8, (t) => { him.alpha = 1 - t * 0.6; him.wide = 1 + Math.sin(t * 40) * 0.1; });
        him.wide = 1;
        const list = [];
        const run = (dt) => { for (const one of [...list]) if (one.next(dt).done) list.splice(list.indexOf(one), 1); };
        for (let n = 0; n < (him.hp < him.most / 2 ? 4 : 3); n += 1) {
          const isHigh = Math.random() < 0.5;
          const show = (x, y) => {
            ctx.save();
            ctx.globalAlpha = 0.85;
            ctx.translate(x, isHigh ? y : feet());
            if (isHigh) ctx.rotate(-1.1); else ctx.scale(1.15, 0.42);
            const wide = image?.naturalWidth ? (image.naturalWidth / image.naturalHeight) * 130 : 90;
            if (image?.naturalWidth) ctx.drawImage(image, -wide / 2, isHigh ? -65 : -130, wide, 130);
            else { ctx.fillStyle = '#1b0b33'; ctx.fillRect(-45, isHigh ? -30 : -100, 90, isHigh ? 60 : 100); }
            ctx.restore();
          };
          tell((isHigh ? TOP : LOW).hint);
          list.push(shoot(me, { isHigh, speed: 440 * fast(), much: 4, show }));
          list.at(-1).next();
          for (let past = 0; past < 0.95;) { const dt = yield; past += dt; run(dt); }
        }
        while (list.length) run(yield);
        yield* during(0.3, (t) => { him.alpha = 0.4 + t * 0.6; });
        him.alpha = 1;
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
    function* slide(seconds = 0.5) { // everybody to his place
      const from = foes.map((one) => one.x);
      yield* during(seconds, (t) => { foes.forEach((one, i) => { one.x = mix(from[i], seatX(one), t); one.up = Math.abs(Math.sin(time * 11)) * 8; }); });
      for (const one of foes) one.up = 0;
    }
    // Who is beaten falls over and is gone. The last one stays, for the end. True: nobody left
    function* bury() {
      for (const one of [...foes]) {
        if (one.hp > 0 || foes.length < 2) continue;
        him = one;
        tell(pick(one.type.lose));
        yield* during(0.9, (t) => { if (one.hasDown) { one.alpha = Math.min(1, (1 - t) * 3); return; } one.turn = 84 * Math.min(1, t * 1.6) * (one.parts ? -1 : 1); one.up = Math.sin(Math.min(1, t * 1.6) * Math.PI) * 60; one.alpha = Math.min(1, (1 - t) * 3); });
        foes.splice(foes.indexOf(one), 1);
        gained += one.type.xp;
        yield* slide(0.4);
      }
      if (!foes.includes(him)) him = foes[0];
      return foes.every((one) => one.hp <= 0);
    }
    let gained = 0; // points of the ones who fell before the last one
    // You, and then they, until it is over
    function* rounds() {
      while (true) {
        for (const me of heroes) {
          if (me.hp <= 0) continue;
          let isTurn = true;
          while (isTurn) {
            tell(heroes.length > 1 ? [`${safe(me.name)}: wat doe je?`, `${safe(me.name)}: what will you do?`] : ['Wat doe je?', 'What will you do?']);
            const list = Object.entries(MOVES).filter(([id]) => !(id === 'weg' && isOwn && foe.flee === 'no')).map(([id, { icon, name, cost }]) => ({ id, icon, name: id === 'weg' && isArena ? ['Stoppen', 'Stop'] : name, small: cost ? `⚡ ${cost}` : id === 'weg' && isOwn && foe.flee === 'hurt' ? '−1 ❤' : '', isOff: cost > energy || (id === 'eten' && !bag.koek && !bag.limonade) }));
            const id = yield* ask(list);
            if (id === 'weg') {
              tell(['Dag! Ik moet ineens ergens heen!', 'Bye! I suddenly have to be somewhere!']);
              yield* walkTo(me, -120, 0.8);
              return 'fled';
            }
            if (id !== 'eten' && foes.length > 1) {
              tell(['Wie?', 'Who?']);
              const chosen = marked;
              marked = 0;
              const show = () => { const one = foes[marked]; if (one) letters('▼', one.x, feet() - one.high - 24 + Math.sin(time * 7) * 5, 30, '#ffe27a'); };
              extras.add(show);
              const who = yield* ask([...foes.map((one, i) => ({ id: i, icon: ['1️⃣', '2️⃣', '3️⃣'][i], name: one.name.map(safe), small: `❤ ${one.hp}` })), { id: null, icon: '↩️', name: ['Terug', 'Back'] }]);
              extras.delete(show);
              marked = chosen;
              if (who === null) continue;
              him = foes[who];
            }
            const turn = MOVES[id].go(me);
            isTurn = (yield* turn) === false;
            me.acting = false;
          }
          tell();
          if (yield* bury()) return 'won';
          yield* during(0.35);
        }
        const boss = foes.find((one) => one.willCall && one.hp <= one.most / 2);
        if (boss && foes.length < 2) { // help!
          boss.willCall = false;
          him = boss;
          tell(['HULPJE! KOM! Ik betaal je in koekjes!', 'HELPER! COME! I pay in biscuits!']);
          yield* during(1.5, () => { boss.turn = Math.sin(time * 18) * 4; });
          boss.turn = 0;
          const other = make(boss.type.calls, isArena ? boss.most / (boss.type.hp * (1 + (level - 1) * 0.12)) : 1, 1);
          other.x = width + 120;
          foes.push(other);
          yield* slide(0.7);
          tell(pick(other.type.hello));
          yield* during(1.3);
        }
        for (const one of [...foes]) {
          if (one.hp <= 0) continue;
          him = one;
          if (one.type.half && !one.isHalf && one.hp <= one.most / 2) {
            one.isHalf = true;
            tune?.faster();
            tell(one.type.half);
            yield* during(2.4, () => { one.turn = Math.sin(time * 18) * 4; });
            one.turn = 0;
          }
          const me = pick(alive());
          const what = pick(one.attacks.filter((other) => other !== one.last || one.attacks.length === 1));
          one.last = what;
          isDodging = me;
          isBitten = false;
          offer(['Springen', 'Jump'], true);
          const arrow = () => letters('▼', me.x, feet() - me.up - HIGH - 22 + Math.sin(time * 7) * 5, 26, '#ffe27a');
          if (heroes.length > 1) extras.add(arrow);
          yield* during(0.45);
          act(one);
          yield* ATTACKS[what](me);
          one.acting = false;
          while (me.up > 0) yield;
          extras.delete(arrow);
          isDodging = null;
          me.pose = null;
          me.isDucked = false;
          if (!isBitten) energy = Math.min(energyMost, energy + 1);
          offer(null);
          for (const hero of heroes) if (hero.hp <= 0 && !hero.isDown) lieDown(hero);
          tell();
          if (!alive().length) return 'lost';
          yield* during(0.4);
        }
        if (yield* bury()) return 'won';
      }
    }
    // A new move that you did not see yet: he is proud of it
    function greeting() {
      const many = foes[0].attacks.length - type.attacks.length;
      if (kind !== 'toaf' || many <= read('toaf-zetten', 0)) return pick(type.hello);
      write('toaf-zetten', many);
      return ['Ik heb GEOEFEND. Ik ken een nieuwe zet. Kijk maar uit.', 'I have been PRACTISING. I know a new move. You had better watch out.'];
    }
    function* fight() {
      tell(greeting());
      yield* during(0.4);
      if (isFirst) {
        yield* during(0.6);
        strike(power(4));
        pop(['Van boven! Dat telt ook!', 'From above! That counts too!'], him.x, feet() - him.high - 80, '#7fd36a', 26);
      }
      yield* during(1.7);
      return yield* rounds();
    }
    // ---------- the arena ----------
    let xp = saved.xp;
    let pay = 0;
    let reached = 0; // waves that he won
    function* arena() {
      while (true) {
        const ids = WAVES[wave - 1] || (wave % 5 ? [pick(ANY), pick(ANY)] : ['toaf', pick(ANY)]);
        const isBoss = ids[0] === 'toaf';
        foes = ids.map((id, i) => make(id, 0.72 + wave * 0.08, i));
        if (foes.length > 1 && ids[0] === ids[1]) foes.forEach((one, i) => { one.name = one.name.map((text) => `${text} ${i + 1}`); });
        him = foes[0];
        for (const one of foes) one.x = width + 140 + one.seat * 120;
        isSoft = hasPillow;
        gained = 0;
        tune?.stop();
        tune = band(TUNES[isBoss ? 'toaf' : 'dief']);
        tell(isBoss ? [`Golf ${wave}: DE BAAS!`, `Wave ${wave}: THE BOSS!`] : [`Golf ${wave}!`, `Wave ${wave}!`]);
        yield* slide(0.8);
        yield* during(0.7);
        tell(pick(him.type.hello));
        yield* during(1.5);
        const end = yield* rounds();
        if (end !== 'won') return end;
        tune?.stop();
        tell(pick(him.type.lose));
        yield* during(0.7, (t) => { him.turn = 84 * t * (him.parts ? -1 : 1); him.up = Math.sin(t * Math.PI) * 60; });
        SOUND.win();
        reached = wave;
        pay += isBoss ? 6 : 2;
        xp += gained + him.type.xp;
        write(KEY, { xp, won: ++saved.won });
        const best = Number(read('arena', {})?.best) || 0;
        if (reached > best) write('arena', { best: reached });
        if (reached >= 5) unlock('arena');
        if (reached >= 10) unlock('arena10');
        yield* during(1.2, () => { for (const one of alive()) { one.pose = { rightArm: 150 + Math.sin(time * 12) * 16, leftArm: -150 - Math.sin(time * 12) * 16 }; one.up = Math.abs(Math.sin(time * 8)) * 16; } });
        for (const one of alive()) { one.up = 0; one.pose = null; one.hp = Math.min(one.most, one.hp + Math.round(one.most * 0.3)); }
        energy = Math.min(energyMost, energy + 3);
        tell([`Golf ${wave} gehaald! Kies een cadeautje.`, `Wave ${wave} done! Choose a present.`]);
        const can = Object.keys(PRESENTS).filter((id) => !(PRESENTS[id].isOnce && hasPillow) && (id !== 'pleister' || heroes[0].hp < heroes[0].most * 0.7));
        while (can.length > 3) can.splice(Math.floor(Math.random() * can.length), 1);
        marked = 0;
        const got = yield* ask(can.map((id) => ({ id, icon: PRESENTS[id].icon, name: PRESENTS[id].name })));
        if (got === 'hart') for (const one of heroes) { one.most += 6; one.hp += 6; }
        if (got === 'bliksem') { energyMost += 4; energy += 4; }
        if (got === 'kracht') boost += 0.2;
        if (got === 'eten') { bag.koek += 1; bag.limonade += 1; }
        if (got === 'kussen') hasPillow = true;
        if (got === 'pleister') for (const one of heroes) one.hp = one.most;
        SOUND.good();
        marked = 0;
        wave += 1;
      }
    }
    let isDecided = false;
    function* flow() {
      const end = yield* (isArena ? arena() : fight());
      isDecided = true;
      tune?.stop();
      offer(null);
      if (isArena) {
        SOUND.lose();
        const best = Number(read('arena', {})?.best) || 0;
        const now = levelOf(xp);
        const more = now > level ? [` Je bent nu level ${now}!`, ` You are level ${now} now!`] : ['', ''];
        tell(reached ? [`Je haalde golf ${reached}. Je record is ${best}.${more[0]}`, `You beat wave ${reached}. Your record is ${best}.${more[1]}`] : ['Nog geen golf gehaald. Zelfs de zee begon klein.', 'No wave beaten yet. Even the sea started small.']);
        yield* during(0.6);
        yield* ask([{ id: 'ok', icon: '👏', name: ['Klaar', 'Done'] }]);
        return end;
      }
      if (end === 'fled') return end;
      if (end === 'won') {
        tell(pick(type.lose));
        yield* during(him.hasDown ? 1 : 0.6, (t) => { if (him.hasDown) return; him.turn = 84 * t * (him.parts ? -1 : 1); him.up = Math.sin(t * Math.PI) * 60; });
        him.up = 0;
        SOUND.win();
        if (isOwn) {
          yield* during(foe.bye ? 1.7 : 1.1);
          for (const line of foe.after || []) { tell(line); SOUND.good(); yield* during(1.7); }
          return end;
        }
        xp = saved.xp + gained + him.type.xp;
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
        if (mine) Object.assign(mine, { hp: heroes[0].hp, energy, bag: { ...bag } });
        isOn = false;
        if (isOwn) isQuiet = read('gevecht-stil', false) === true;
        else if (isArena) { if (pay) window.Miebux?.earn('straat', pay, document.querySelector('.player-panel') || undefined); }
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
        for (const one of [...foes, ...heroes]) {
          one.flash = Math.max(0, one.flash - dt);
          const state = stateOf(one);
          if (state !== one.state) { one.state = state; if (state !== 'hurt') one.since = time; }
        }
        for (const one of [...pops]) { one.time += dt; if (one.time > 1.1) pops.splice(pops.indexOf(one), 1); }
        dodge(dt);
        const { done: isDone, value } = run.next(dt);
        pressed.act = pressed.duck = false;
        if (isDone) return finish(value);
        draw();
      }
      requestAnimationFrame(frame);
      // For a test: what goes on now
      window.Gevecht.now = { heroes, bag, pressed, held, push, get him() { return him; }, get foes() { return foes; }, get wave() { return wave; }, get tune() { return tune; }, get energy() { return energy; }, get isMenu() { return Boolean(choose); } };
    });
  }

  return { start, FOES, get level() { const xp = Number(read(KEY, {})?.xp) || 0; return XP.filter((much) => xp >= much).length; }, get isOn() { return isOn; } };
})();
