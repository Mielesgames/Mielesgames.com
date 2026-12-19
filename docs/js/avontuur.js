// The adventure in the console: mieles.start(). You play it by typing words like kijk, noord and pak.
// Every word is a getter on window, so typing it is enough, without brackets. They only exist after
// mieles.start(), and a word that the page or the browser already uses is left alone.

window.Avontuur = (function () {
  const BIG = 'font: 600 16px monospace; color: #c4cd26; background: #372759; padding: 4px 8px;';
  const TEXT = 'font: 13px/1.5 monospace; color: inherit;';
  let t = (pair) => pair[0];
  let unlock = () => {};
  let room, bag, flags, steps;

  const ROOMS = {
    hal: {
      name: ['De hal', 'The hall'],
      text: () => t([
        'Je staat in de hal van een arcade. Het is stil, want alles is in de console en die heeft geen geluid.\nIn het noorden staan de kasten. In het oosten is een kantoor. In het westen hoor je: tok.',
        'You are in the hall of an arcade. It is quiet, because this is the console and it has no sound.\nTo the north are the machines. To the east is an office. From the west you hear: bawk.',
      ]),
      exits: { noord: 'kasten', oost: 'kantoor', west: 'berging' },
    },
    kasten: {
      name: ['De kasten', 'The machines'],
      text: () => t([
        'Een rij speelkasten. Er hangt een briefje op de laatste: "KAPOT. Gooi er een MUNT in, dan zien we wel."\nDe hal is in het zuiden.',
        'A row of arcade machines. There is a note on the last one: "BROKEN. Put in a COIN and we will see."\nThe hall is to the south.',
      ]),
      exits: { zuid: 'hal' },
    },
    kantoor: {
      name: ['Het kantoor', 'The office'],
      text: () => t([
        `Een bureau met drie beeldschermen. Op alle drie staat dezelfde foutmelding.${flags.cookie ? '' : '\nNaast het toetsenbord ligt een KOEKJE. Het is een cookie van deze site, want andere hebben we niet.'}\nDe hal is in het westen.`,
        `A desk with three screens. All three show the same error.${flags.cookie ? '' : '\nNext to the keyboard is a COOKIE. It is the only cookie of this site.'}\nThe hall is to the west.`,
      ]),
      exits: { west: 'hal' },
      item: () => (flags.cookie ? null : 'koekje'),
    },
    berging: {
      name: ['De berging', 'The storage room'],
      text: () => (flags.fed
        ? t([`De kip slaapt op een stapel oude handleidingen.${flags.coin ? '' : ' De MUNT ligt er gewoon naast.'}\nDe hal is in het oosten.`, `The chicken sleeps on a pile of old manuals.${flags.coin ? '' : ' The COIN is right next to it.'}\nThe hall is to the east.`])
        : t(['Tussen de dozen zit een kip. Hij zit op een munt en kijkt alsof hij dat expres doet.\nHij heeft honger. Dat zie je aan alles.\nDe hal is in het oosten.', 'Between the boxes sits a chicken. It sits on a coin, and it looks like it does that on purpose.\nIt is hungry. You can tell.\nThe hall is to the east.'])),
      exits: { oost: 'hal' },
      item: () => (flags.fed && !flags.coin ? 'munt' : null),
    },
  };

  const NAMES = { koekje: ['koekje', 'cookie'], munt: ['munt', 'coin'] };
  // Our own words: [Dutch, English]
  const WORDS = {
    kijk: ['kijk', 'look'], noord: ['noord', 'north'], oost: ['oost', 'east'], zuid: ['zuid', 'south'], west: ['west', 'west'],
    pak: ['pak', 'take'], geef: ['geef', 'give'], gebruik: ['gebruik', 'use'], tas: ['tas', 'bag'],
  };

  const say = (text) => console.log(`%c${text}`, TEXT);
  const words = () => Object.values(WORDS).map((pair) => t(pair)).join(' · ');

  function look() {
    console.log(`%c ${t(ROOMS[room].name)} %c\n${ROOMS[room].text()}`, BIG, TEXT);
  }

  function go(way) {
    const next = ROOMS[room].exits[way];
    if (!next) return say(t(['Daar is een muur. Hij geeft niet mee.', 'There is a wall. It does not give way.']));
    room = next;
    look();
  }

  const ACTIONS = {
    kijk: look,
    noord: () => go('noord'),
    oost: () => go('oost'),
    zuid: () => go('zuid'),
    west: () => go('west'),
    tas() {
      say(bag.length ? `${t(['In je tas: ', 'In your bag: '])}${bag.map((item) => t(NAMES[item])).join(', ')}.` : t(['Je tas is leeg. Er zit wel een gat in, maar dat telt niet.', 'Your bag is empty. There is a hole in it, but that does not count.']));
    },
    pak() {
      const item = ROOMS[room].item?.();
      if (room === 'berging' && !flags.fed) return say(t(['Je wilt de munt pakken. De kip wil dat niet. De kip wint.', 'You reach for the coin. The chicken disagrees. The chicken wins.']));
      if (!item) return say(t(['Hier valt niks te pakken. Je pakt je hoofd vast.', 'There is nothing to take here. You hold your head instead.']));
      flags[item === 'munt' ? 'coin' : 'cookie'] = true;
      bag.push(item);
      say(item === 'munt'
        ? t(['Je pakt de MUNT. Hij is nog warm.', 'You take the COIN. It is still warm.'])
        : t(['Je pakt het KOEKJE en accepteert daarmee alle cookies.', 'You take the COOKIE, and with that you accept all cookies.']));
    },
    geef() {
      if (room !== 'berging') return say(t(['Er is hier niemand om iets aan te geven.', 'There is nobody here to give something to.']));
      if (flags.fed) return say(t(['De kip slaapt. Niet storen.', 'The chicken is asleep. Do not disturb.']));
      if (!bag.includes('koekje')) return say(t(['Je hebt niks waar een kip blij van wordt.', 'You have nothing that makes a chicken happy.']));
      bag = bag.filter((item) => item !== 'koekje');
      flags.fed = true;
      say(t(['De kip eet het koekje in één hap op, zegt "tok" en valt in slaap. Naast de munt.', 'The chicken eats the cookie in one bite, says "bawk" and falls asleep. Next to the coin.']));
    },
    gebruik() {
      if (!bag.length) return say(t(['Je gebruikt je fantasie. Er gebeurt niks.', 'You use your imagination. Nothing happens.']));
      if (room === 'berging' && bag.includes('koekje')) return ACTIONS.geef();
      if (room !== 'kasten' || !bag.includes('munt')) return say(t(['Dat werkt hier niet. Het is dus net echte software.', 'That does not work here. So it is just like real software.']));
      win();
    },
  };

  function win() {
    bag = [];
    console.log(`%c ${t(['KASTJE WERKT!', 'IT WORKS!'])} %c\n${t([
      `Je gooit de munt erin. De kast bromt, piept en start op. Op het scherm staat:\n\n    GEFELICITEERD, SPELER 1\n    Je hebt de kast gemaakt door er geld in te gooien.\n    Dat heet onderhoud.\n\nKlaar in ${steps} stappen. Het kan in 9. Nog een keer? mieles.start()`,
      `You put in the coin. The machine hums, beeps and starts. The screen says:\n\n    CONGRATULATIONS, PLAYER 1\n    You fixed the machine by throwing money at it.\n    That is called maintenance.\n\nDone in ${steps} steps. It can be done in 9. Again? mieles.start()`,
    ])}`, BIG, TEXT);
    unlock('avontuur');
    room = 'hal';
    flags = {};
  }

  // Typing a word in the console reads window.word. The console also reads it for its preview while you
  // type, so a word only counts when it is asked for after a little while
  let lastWord = '';
  let lastTime = 0;
  function play(action) {
    if (action === lastWord && performance.now() - lastTime < 60) return;
    lastWord = action;
    lastTime = performance.now();
    steps++;
    ACTIONS[action]();
  }

  return {
    ACTIONS,
    start(unlockEgg, translate) {
      unlock = unlockEgg;
      t = translate;
      room = 'hal';
      bag = [];
      flags = {};
      steps = 0;
      for (const action in WORDS) {
        for (const word of new Set([...WORDS[action], ...WORDS[action].map((w) => w.toUpperCase())])) {
          if (word in window) continue;
          Object.defineProperty(window, word, { configurable: true, get() { play(action); return undefined; } });
        }
      }
      console.log(`%c ${t(['HET AVONTUUR VAN DE KAPOTTE KAST', 'THE ADVENTURE OF THE BROKEN MACHINE'])} %c\n${t(['Typ een woord en druk op Enter. Deze woorden ken ik:', 'Type a word and press Enter. These are the words I know:'])}\n\n    ${words()}\n`, BIG, TEXT);
      look();
    },
  };
})();
