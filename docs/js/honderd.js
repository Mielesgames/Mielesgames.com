// Behind door 100: somebody who thinks that the game of hide-and-seek is still going on. Find him, and he wants to do it again.
// A room for js/binnen.js. js/speler.js opens the door, after door 99 and three knocks. How often he was found is kept in this
// browser (key 'verstopt').
//
// Another hiding place: a line in things with does: 'zoek', and a drawing in ART.
(function () {
  if (!window.Binnen) return;
  const { unlock, read, write } = window.Eggs;
  const KEY = 'verstopt';
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const svg = (box, inner) => `<svg viewBox="0 0 ${box}" aria-hidden="true"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>`;
  // The drawings are Claude's: TEKENLIJST.md
  const ART = {
    kledingkast: svg('170 230', '<path fill="#7a4a22" d="M8 14h154v196H8zM18 210h16v14H18zM136 210h16v14h-16z"/><path fill="#a9683a" d="M20 28h62v170H20zM88 28h62v170H88z"/><path fill="none" stroke="#7a4a22" d="M32 42h38v60H32zM100 42h38v60h-38zM32 116h38v68H32zM100 116h38v68h-38z"/><circle cx="76" cy="112" r="5" fill="#f4c95d"/><circle cx="94" cy="112" r="5" fill="#f4c95d"/><path fill="#7a4a22" d="M2 6h166v12H2z"/>'),
    speelkist: svg('190 130', '<path fill="#5b7fc0" d="M10 50h170v74H10z"/><path fill="#7ea2e0" d="M4 26h182v28H4z"/><path fill="#f4c95d" d="M82 44h26v28H82z"/><path fill="none" d="M95 54v8"/><path fill="#ff9bc4" d="M30 82l6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2zM154 82l6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2z"/>'),
    kamerplant: svg('150 220', '<g fill="#3f9b52"><path d="M74 150Q10 140 6 82q54 0 68 68zM76 150q64-10 68-68-54 0-68 68zM74 140Q34 80 58 20q40 40 16 120zM78 140q48-40 50-108-52 28-50 108z"/></g><path fill="none" stroke="#2c6e3a" d="M74 146Q44 120 22 94M78 146q28-24 50-52M74 134Q70 80 62 42"/><path fill="#c4602a" d="M38 156h74l-10 58H48z"/><path fill="#e8823a" d="M32 146h86v16H32z"/>'),
    doos100: svg('150 120', '<path fill="#c98f55" d="M12 38h126v76H12z"/><path fill="#e0ab70" d="M12 38L2 12h58l10 26zM138 38l10-26H90L80 38z"/><path fill="#a9723c" d="M66 38h18v34H66z"/><path fill="none" d="M96 98v-16M89 88l7-7 7 7M116 98v-16M109 88l7-7 7 7"/>'),
    opnieuw: svg('110 130', '<path fill="#7a4a22" d="M50 74h10v52H50z"/><path fill="#fff3d6" d="M6 8h98v68H6z"/><path fill="none" stroke="#e0312b" stroke-width="7" d="M76 34a25 20 0 1 0 4 16"/><path fill="#e0312b" d="M66 38l20-4-4-18z"/>'),
  };
  const WRONG = [['Hier niet. Wel een sok.', 'Not here. A sock, though.'], ['Leeg. Verdacht leeg.', 'Empty. Suspiciously empty.'], ['Nee. Alleen stof. Dag, stof.', 'No. Only dust. Hello, dust.'], ['Hier zou ik zitten. Dus hij niet.', 'This is where I would hide. So he did not.']];
  const GIGGLES = [['Hihi.', 'Hee hee.'], ['*proest*', '*snort*'], ['Ssst, ik! Niet lachen!', 'Shh, me! No laughing!'], ['Hij ziet me nooit. Hihi.', 'He will never see me. Hee hee.'], ['Koud. Heel koud.', 'Cold. Very cold.']];
  const FIRST = [
    [1, ['GEVONDEN! Eindelijk! Ik zit hier al zeven jaar!', 'You FOUND me! Finally! I have been here for seven years!']],
    [0, ['Zeven jaar? Wie moest je dan zoeken?', 'Seven years? Who was looking for you?']],
    [1, ['Iemand die tot honderd zou tellen. Bij 99 hield hij op.', 'Somebody who was counting to a hundred. He stopped at 99.']],
    [1, ['Jij maakte het af. Nu ben JIJ mijn beste vriend. Nog een keer?', 'You finished it. Now YOU are my best friend. Again?']],
  ];
  const AGAIN = [[['O! Dat was mijn beste plek!', 'Oh! That was my best spot!'], ['Je keek stiekem. Ja toch?', 'You were peeking. Right?'], ['Ik ademde te hard. Ik wist het.', 'I was breathing too loudly. I knew it.'], ['Weer! Heb jij soms een neus voor mij?', 'Again! Can you smell me or something?']]];

  const look = window.Avatar?.random();
  let hider = null; // the person of js/binnen.js
  let place = null; // the thing he sits in, null: he stands there
  let cheers = 0; // seconds that he jumps
  let giggle = 3;
  let hides = 0; // seconds that player 1 still counts
  let talk = []; // what they still say: [0 is player 1, 1 is the other, the line]
  const show = (isIt) => { if (hider) hider.holder.style.visibility = isIt ? '' : 'hidden'; };
  const spots = (api) => api.things.filter((one) => one.does === 'zoek');
  function hide(api) {
    place = pick(spots(api).filter((one) => one !== place && one.art !== hider?.was));
    giggle = 3 + Math.random() * 3;
    show(false);
  }
  const DOES = {
    zoek(one, api) {
      if (hides > 0) return true;
      if (!place) {
        api.say(hider || api.me, ['Daar zit ik niet meer. Ik sta HIER.', 'I am not in there any more. I am right HERE.'], 2);
        return true;
      }
      if (one !== place) {
        api.say(api.me, pick(WRONG), 1.8);
        return true;
      }
      place = null;
      const count = (Number(read(KEY, 0)) || 0) + 1;
      write(KEY, count);
      if (hider) Object.assign(hider, { x: Math.min(api.width - 60, one.x + 70 * api.zoom), dir: api.me.x < one.x + 70 * api.zoom ? -1 : 1, was: one.art });
      show(true);
      cheers = 2.4;
      talk = count === 1 ? [...FIRST] : [[1, pick(AGAIN[0])], [1, [`Dat is al ${count} keer gevonden. Nog een keer?`, `That makes ${count} times now. Again?`]]];
      if (count === 1) window.Miebux?.earn('straat', 10, one.el);
      unlock('deur100');
      api.things.find((other) => other.art === 'opnieuw').show();
      return true;
    },
    opnieuw(one, api) {
      if (hides > 0 || place) return true;
      one.hide();
      talk = [];
      hides = 2.6;
      api.el.classList.add('is-dark');
      api.say(api.me, ['97... 98... 99... HONDERD! Ik kom!', '97... 98... 99... A HUNDRED! Here I come!'], 2.6);
      return true;
    },
  };
  const ROOMS = {
    honderd: {
      name: ['Achter deur 100', 'Behind door 100'],
      isLocked: true, // nobody else comes in
      hello: ['Hallo? Ik hoor gegiechel. Waar zit je?', 'Hello? I hear giggling. Where are you?'],
      things: [
        { art: 'kledingkast', at: 0.2, wide: 165, name: ['In de kast kijken', 'Look in the wardrobe'], does: 'zoek', lines: [['...', '...']] },
        { art: 'kamerplant', at: 0.42, wide: 130, name: ['Achter de plant kijken', 'Look behind the plant'], does: 'zoek', lines: [['...', '...']] },
        { art: 'opnieuw', at: 0.56, wide: 90, name: ['Nog een keer', 'Again'], does: 'opnieuw', when: () => false, lines: [['...', '...']] },
        { art: 'speelkist', at: 0.72, wide: 180, name: ['In de kist kijken', 'Look in the chest'], does: 'zoek', lines: [['...', '...']] },
        { art: 'doos100', at: 0.93, wide: 140, name: ['In de doos kijken', 'Look in the box'], does: 'zoek', lines: [['...', '...']] },
      ],
      start(api) {
        hider = place = null;
        cheers = hides = 0;
        talk = [];
        hide(api);
        api.guest(look, api.width / 2, -1).then((one) => { hider = one; show(!place && hides <= 0); }).catch(() => {});
      },
      step(dt, api) {
        if (hides > 0 && (hides -= dt) <= 0) {
          hide(api);
          api.el.classList.remove('is-dark');
        }
        if (place && (giggle -= dt) <= 0 && api.isQuiet()) {
          giggle = 4 + Math.random() * 3;
          place.el.classList.remove('is-shaking');
          void place.el.offsetWidth; // so it starts again
          place.el.classList.add('is-shaking');
          api.say({ x: place.x, lift: 0 }, pick(GIGGLES), 1.6);
        }
        if (talk.length && api.isQuiet()) {
          const [who, line] = talk.shift();
          api.say(who && hider ? hider : api.me, line, 2.8);
        }
        if (!hider) return;
        cheers = Math.max(0, cheers - dt);
        hider.lift = Math.abs(Math.sin(cheers * 7)) * 34 * api.zoom;
        if (cheers) hider.pose = { rightArm: 150 + Math.sin(cheers * 18) * 14, leftArm: -150 - Math.sin(cheers * 18) * 14 };
      },
    },
  };
  window.Binnen.add(ROOMS, ART, DOES);

  const walls = window.Inrichting;
  walls?.add('honderd', [
    { kind: 'turf', at: 0.31, up: 250, wide: 210, html: walls.svg('210 90', `<path fill="none" stroke="#fff3d6" d="${[8, 78, 148].map((x) => `M${x} 14v54M${x + 13} 14v54M${x + 26} 14v54M${x + 39} 14v54M${x - 6} 60l58-36`).join('')}"/>`) },
    { at: 0.56, up: 290, wide: 100, html: walls.clock },
    { at: 0.83, up: 262, wide: 84, html: walls.ART.lijst },
    walls.lamp(0.42), walls.lamp(0.74),
  ]);
})();
