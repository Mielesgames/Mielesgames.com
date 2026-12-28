// The drawings in chalk that Bart makes on the wall (sketch() in js/vrienden.js) are real for player 1: E at the door and he goes in
// (after a bump), E at the ladder and he climbs to the roof. The others have something to say. js/speler.js asks near().
// Two rooms for js/binnen.js: 'krijt' (behind the door) and 'dak' (the roof). Both are secret on the map of js/kaart.js.
//
// Another drawing: a line in LINES, with the kind of CHALK in js/vrienden.js. In the console: mieles.bart('ladder').
window.Krijt = (function () {
  const list = []; // { kind, x, high, el, isGone }
  const LINES = {
    amogus: [['Verdacht. Hij zegt niks.', 'Suspicious. It is not saying a word.'], ['Ik was in de keuken. Vraag maar na.', 'I was in the kitchen. Ask anybody.']],
    koekje: [['*hap* Krijt. Het smaakt naar krijt.', '*bite* Chalk. It tastes of chalk.'], ['Toch nog een hapje. Nee. Nog steeds krijt.', 'One more bite. No. Still chalk.']],
    kat: [['De kat spint. Dat klinkt als een schoolbord.', 'The cat is purring. It sounds like a blackboard.'], ['Nu heb ik witte haren op mijn mouw. Getekende.', 'Now there are white hairs on my sleeve. Drawn ones.']],
  };
  const times = new Map();
  const api = {
    list,
    add(one) { list.push(one); return one; },
    drop(one) { one.isGone = true; const at = list.indexOf(one); if (at >= 0) list.splice(at, 1); },
    near: (x) => list.filter((one) => Math.abs(one.x - x) < 62).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0],
    line(one) {
      const n = times.get(one.kind) || 0;
      times.set(one.kind, n + 1);
      return LINES[one.kind]?.[n % LINES[one.kind].length] || ['Mooi getekend.', 'Nicely drawn.'];
    },
  };
  if (!window.Binnen) return api;

  // ---------- the rooms ----------
  const { unlock, read, write } = window.Eggs;
  const svg = (box, inner, style = 'stroke="#1d1336" stroke-width="4"') => `<svg viewBox="0 0 ${box}" aria-hidden="true"><g ${style} stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>`;
  const chalk = (box, inner) => svg(box, inner, 'fill="none" stroke="#fdfbf2" stroke-width="5"');
  // The drawings are Claude's: TEKENLIJST.md
  const ART = {
    krijtdeur: chalk('100 160', '<path d="M8 158L10 6L92 4L93 158Z"/><path d="M22 22L78 20L77 66L23 68ZM23 86L77 84L78 142L22 143Z"/><circle cx="82" cy="92" r="5"/>'),
    krijtman: chalk('90 170', '<circle cx="45" cy="30" r="24"/><path d="M36 26v5M54 26v5M34 38q11 11 22 0M45 54v62M45 72L14 96M45 72l32-16M45 116l-20 50M45 116l22 48"/>'),
    krijthuis: chalk('200 190', '<path d="M22 88L24 184L178 186L176 86"/><path d="M8 92L98 10L194 90Z"/><path d="M84 184L86 122L120 121L121 185M40 110l28-1 1 28-28 1zM54 110v27M40 124h28"/><path d="M140 40L141 16L160 17V56"/><path d="M150 8q10-12 0-20q-10-10 2-20" stroke-width="3"/>'),
    krijtboom: chalk('150 200', '<path d="M64 194Q70 150 62 118M88 194Q82 150 92 118"/><path d="M40 120C6 116 4 74 34 68C30 28 78 6 98 34C134 28 148 72 122 88C132 116 96 130 76 118C66 128 50 128 40 120Z"/><circle cx="58" cy="70" r="6"/><circle cx="92" cy="60" r="6"/><circle cx="82" cy="96" r="6"/>'),
    krijtzon: chalk('150 150', '<circle cx="75" cy="75" r="32"/><path d="M75 30V8M75 142v-22M30 75H8M142 75h-22M43 43L28 28M122 122l-15-15M107 43l15-15M28 122l15-15M64 70v5M86 70v5M62 84q13 12 26 0"/>'),
    wisser: svg('120 70', '<path fill="#8a5a33" d="M8 8h104v26H8z"/><path fill="#e9e3f7" d="M12 34h96v26H12z"/><path fill="none" stroke-width="3" d="M24 60v-8M40 60v-8M56 60v-8M72 60v-8M88 60v-8"/>'),
    krijtje: svg('90 40', '<path fill="#fdfbf2" d="M8 14l62-6 12 8-10 10-62 6z"/><path fill="none" stroke-width="3" d="M70 8l2 18"/>'),
    dakladder: svg('90 110', '<path fill="none" stroke-width="14" d="M18 108V6M72 108V6M18 34h54M18 66h54M18 98h54"/><path fill="none" stroke="#fdfbf2" stroke-width="6" d="M18 108V6M72 108V6M18 34h54M18 66h54M18 98h54"/>'),
    daktoren: svg('220 270', '<path fill="#6a4fa3" d="M22 60h176v206H22z"/><path fill="#55408a" d="M22 60h30v206H22zM168 60h30v206h-30z"/><path fill="#ad7500" d="M4 26h212v40H4z"/><path fill="#480000" stroke="none" d="M28 28h34v16H28zM94 28h34v16H94zM160 28h34v16h-34z"/><path fill="#120b24" d="M64 146h92v74H64z"/><path fill="#f4daaa" d="M88 170h44v34H88z"/><path fill="#5b3a24" d="M84 162h52v14H84z"/><path fill="none" d="M96 190h10M116 190h10"/><path fill="#5fb8e8" d="M64 204h92v40H64z"/><path fill="#fff" d="M64 200h92v12H64z"/>'),
    verrekijker: svg('130 150', '<path fill="none" stroke-width="12" d="M66 72L34 144M66 72l32 72M66 72v66"/><path fill="none" stroke="#8b93a8" stroke-width="5" d="M66 72L34 144M66 72l32 72M66 72v66"/><path fill="#5b7fc0" d="M14 62L86 26l12 24-72 36z"/><path fill="#f4c95d" d="M84 20l18-9 20 38-18 10zM10 60l12-6 14 28-12 6z"/>'),
    antenne: svg('130 200', '<path fill="none" stroke-width="12" d="M65 196V24M20 52h90M32 82h66M10 22h110"/><path fill="none" stroke="#b9c0d4" stroke-width="5" d="M65 196V24M20 52h90M32 82h66M10 22h110"/><path fill="#6a4fa3" d="M44 176h42v20H44z"/>'),
    dakkist: svg('130 100', '<path fill="#a9683a" d="M10 44h110v50H10z"/><path fill="#8a5a33" d="M10 44C10 4 120 4 120 44z"/><path fill="#f4c95d" d="M54 36h22v24H54zM10 44h110" /><circle cx="65" cy="48" r="4" fill="#1d1336"/>'),
    duif: svg('110 90', '<path fill="#c9a36a" d="M8 66h94l-14 20H22z"/><path fill="none" stroke-width="3" d="M20 72l70 8M30 82l60-12"/><path fill="#8b93a8" d="M28 64c0-26 22-30 40-26 2-20 26-20 26-2l10 6-12 4c0 14-10 20-22 20z"/><circle cx="82" cy="32" r="3" fill="#1d1336"/><path fill="#6c748c" d="M34 60c4-14 18-16 32-12-4 10-18 16-32 12z"/>'),
  };
  api.MAN = ART.krijtman; // js/krijt-echt.js: sometimes he goes out
  const PRIZE = 'dakkist';
  let wiped = 0;
  let isByShip = false;
  const DOES = {
    // The eraser: one thing at a time, and in the end himself
    wis(one, room) {
      const drawn = room.things.filter((other) => other.isChalk && !other.isAway);
      if (drawn.length) {
        drawn[drawn.length - 1].hide();
        wiped += 1;
        room.say(room.me, [['*veeg* Oeps.', '*wipe* Oops.'], ['*veeg* Dat luchtte op.', '*wipe* That felt good.'], ['*veeg* Bart gaat dit merken.', '*wipe* Bart is going to notice this.'], ['*veeg* Nu is er alleen nog een vloer.', '*wipe* Now there is only a floor left.']][(wiped - 1) % 4], 2);
        return true;
      }
      room.say(room.me, ['Alles is weg. Behalve... o nee. De vloer.', 'Everything is gone. Except... oh no. The floor.'], 1.8);
      setTimeout(() => { if (room.el.isConnected) room.leave(); }, 1700);
      return true;
    },
    teken(one, room) {
      const gone = room.things.filter((other) => other.isChalk && other.isAway);
      if (gone.length) {
        gone[0].show();
        room.say(room.me, ['*kras kras* Zo goed als nieuw. Ongeveer.', '*scratch scratch* As good as new. More or less.'], 2);
      } else room.say(room.me, ['Er staat al van alles. Ik teken er een punt bij. Klaar.', 'There is plenty here. I will add a dot. Done.'], 2.2);
      return true;
    },
    zon(one, room) {
      const isDark = room.el.classList.toggle('is-dark');
      room.say(room.me, isDark ? ['Zon uit. Dat kan hier dus.', 'Sun off. You can do that here.'] : ['Zon aan!', 'Sun on!'], 1.6);
      return true;
    },
    gluur(one, room) {
      const count = document.querySelectorAll('.walker').length;
      const all = [[`Ik zie ${count} mensen op straat. Eentje is mijn schaduw.`, `I can see ${count} people on the street. One of them is my shadow.`], ['Ver weg: een eiland met een kokosnoot. Hij kijkt terug.', 'Far away: an island with a coconut. It is looking back.'], ['Ik zie de achterkant van mijn eigen hoofd. Goede kijker.', 'I can see the back of my own head. Good telescope.'], ['Een wc-hokje. Bezet.', 'A toilet cubicle. Occupied.']];
      one.looks = (one.looks || 0) + 1;
      room.say(room.me, all[(one.looks - 1) % all.length], 2.8);
      return true;
    },
    dakkist(one, room) {
      if (read(PRIZE, false) === true) {
        room.say(room.me, ['Leeg. Er ligt een briefje: "Was van mij. Groetjes, Bart."', 'Empty. There is a note: "Was mine. Greetings, Bart."'], 2.6);
        return true;
      }
      write(PRIZE, true);
      window.Miebux?.earn('straat', 15, one.el);
      room.say(room.me, ['Een kist met Miebux! En een half broodje. Ik neem de Miebux.', 'A chest with Miebux! And half a sandwich. I will take the Miebux.'], 3);
      return true;
    },
  };
  const drawn = (art, at, wide, name, lines, more = {}) => ({ art, at, wide, name, lines, does: 'shake', isChalk: true, ...more });
  const ROOMS = {
    krijt: {
      name: ['In de tekening', 'Inside the drawing'],
      isLocked: true, // nobody else comes in
      hello: ['Hij ging toch open. Alles is hier van krijt.', 'It opened after all. Everything in here is made of chalk.'],
      exit: { art: 'krijtdeur', wide: 100, name: ['Terug naar de muur', 'Back to the wall'], to: () => null },
      start() { wiped = 0; unlock('krijt'); },
      things: [
        drawn('krijthuis', 0.22, 210, ['Huis', 'House'], [['Ik wil naar binnen, maar de deur is een streep.', 'I want to go in, but the door is a line.'], ['Er brandt licht. Getekend licht.', 'The light is on. Drawn light.']]),
        drawn('krijtman', 0.42, 88, ['Het poppetje', 'The stick figure'], [['"Hallo. Ik heb geen achterkant."', '"Hello. I do not have a back."'], ['"Doe je de groeten aan Bart? Hij vergat mijn vingers."', '"Say hi to Bart. He forgot my fingers."'], ['"Pas op voor de regen."', '"Beware of the rain."']]),
        drawn('krijtboom', 0.57, 150, ['Boom', 'Tree'], [['De appels zijn rondjes. Ze smaken naar rondjes.', 'The apples are circles. They taste of circles.'], ['Hij ruikt naar school.', 'It smells of school.']]),
        drawn('krijtzon', 0.7, 130, ['De zon', 'The sun'], [['...', '...']], { does: 'zon', up: 210 }),
        { art: 'krijtje', at: 0.83, wide: 64, name: ['Tekenen', 'Draw'], does: 'teken', lines: [['...', '...']] },
        { art: 'wisser', at: 0.98, wide: 100, name: ['Uitvegen', 'Wipe'], does: 'wis', lines: [['...', '...']] },
      ],
    },
    dak: {
      name: ['Op het dak', 'On the roof'],
      isLocked: true,
      isOutside: true,
      hello: () => (isByShip ? ['Eindelijk thu... dit is een DAK.', 'Home at la... this is a ROOF.'] : ['Wat een uitzicht. En die ladder was van KRIJT.', 'What a view. And that ladder was made of CHALK.']),
      exit: { art: 'dakladder', wide: 90, name: ['Naar beneden', 'Down'], to: () => null },
      start(api, isFromStreet) { isByShip = !isFromStreet; unlock('dak'); },
      things: [
        { art: 'boot', at: 0.7, wide: 460, up: -14, isBehind: true, when: () => Boolean(window.Zee?.isOn('dak')) }, // js/zee.js
        { art: 'verrekijker', at: 0.17, wide: 120, name: ['Verrekijker', 'Telescope'], does: 'gluur', lines: [['...', '...']] },
        { art: 'daktoren', at: 0.42, wide: 220, name: ['De baas van deze site', 'The boss of this site'], does: 'shake', lines: [['Zzz... nog één game... dan ga ik slapen...', 'Zzz... one more game... then I will go to sleep...'], ['Zzz... wie loopt er op mijn dak...', 'Zzz... who is walking on my roof...'], ['Zzz... geen bug... dat hoort zo...', 'Zzz... not a bug... it is supposed to do that...']] },
        { art: 'duif', at: 0.61, wide: 104, name: ['Duif', 'Pigeon'], does: 'shake', lines: [['"Roekoe. Dit is privé."', '"Coo. This is private."'], ['"Ik weet nog wat jij vorige week deed."', '"I remember what you did last week."'], ['"Roekoe. Ik heb al je post gelezen."', '"Coo. I read all your post."']] },
        { art: 'antenne', at: 0.77, wide: 120, name: ['Aan de antenne draaien', 'Turn the aerial'], does: 'shake', lines: [['Krrr... "en dan nu het weer: ja"... krrr...', 'Krrr... "and now the weather: yes"... krrr...'], ['Krrr... "Hier het Wormpjesjournaal"... krrr...', 'Krrr... "This is the Worm News"... krrr...'], ['Beneden roept iemand dat de tv het nu niet meer doet.', 'Somebody downstairs shouts that the television stopped working.']] },
        { art: 'dakkist', at: 0.97, wide: 116, name: ['Oude kist', 'Old chest'], does: 'dakkist', lines: [['...', '...']] },
      ],
    },
  };
  window.Binnen.add(ROOMS, ART, DOES);
  return api;
})();

// The floor is lava (js/flimflam.js), for player 1 too: who stands still loses a heart. js/speler.js calls step() every frame.
// True: he lies on the ground, so he cannot walk.
window.Lava = function ({ say, unlock, pick, jump }) {
  const MOST = 3;
  const OUCH = [['AU! HEET!', 'OW! HOT!'], ['MIJN SCHOENEN!', 'MY SHOES!'], ['Dat was mijn beste teen!', 'That was my best toe!']];
  let hearts = MOST;
  let heat = 0;
  let out = 0;
  let isOn = false;
  let healing = 0;
  let el = null;
  function show(w) {
    if (!el) {
      el = document.createElement('span');
      el.className = 'player-harten';
      w.el.append(el);
    }
    el.innerHTML = Array.from({ length: MOST }, (_, i) => `<i${i < hearts ? '' : ' class="is-leeg"'}></i>`).join('');
  }
  function clear() { el?.remove(); el = null; }
  return {
    get isOut() { return out > 0; },
    clear() { clear(); hearts = MOST; out = heat = 0; isOn = false; },
    step(w, dt) {
      const floor = document.querySelector('.utg-lava');
      if (floor && !isOn && !out) {
        isOn = true;
        hearts = MOST;
        heat = -0.7; // he may notice it first
        w.talk = 0;
        say(w, ['LAVA! Blijf springen!', 'LAVA! Keep jumping!'], 1.6);
        show(w);
      }
      if (!floor && isOn) {
        isOn = false;
        healing = 2.5;
        if (!out) {
          w.talk = 0;
          say(w, hearts === MOST ? ['Niet geraakt! Ik ben de vloer de baas!', 'Not a scratch! The floor never had a chance!'] : ['Overleefd. Mijn sokken niet.', 'I survived. My socks did not.'], 2.4);
          unlock('lava');
        }
      }
      if (out > 0) {
        out -= dt;
        w.lift = 0;
        w.pose = Avatar.MOVES.death.find((one) => one.id === 'pannenkoek').pose(Math.min(1, (2.6 - out) / 0.7));
        if (out <= 0) {
          out = 0;
          hearts = MOST;
          healing = 2;
          show(w);
          say(w, ['Ik ben er weer. Iets krokanter.', 'I am back. A little crispier.'], 2.2);
        }
        return true;
      }
      if (healing > 0 && (healing -= dt) <= 0 && !isOn) clear();
      if (!isOn || !floor || w.lift > 0) {
        heat = Math.min(heat, 0);
        return false;
      }
      heat += dt;
      if (heat < 0.22) return false;
      heat = 0;
      hearts -= 1;
      show(w);
      w.el.classList.remove('is-geraakt');
      void w.el.offsetWidth; // so it starts again
      w.el.classList.add('is-geraakt');
      w.talk = 0;
      if (hearts > 0) {
        say(w, pick(OUCH), 1.1);
        jump(); // it throws him up
      } else {
        out = 2.6;
        say(w, ['*pssshhh*', '*pssshhh*'], 2);
      }
      return hearts <= 0;
    },
  };
};
