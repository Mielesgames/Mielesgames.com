// Scenes for the street of the homepage that go with somebody's nature: cheerful, grumpy, shy, sleepy, cool, naughty or silly.
// See NATURES in js/avatar.js, and js/toneel.js for the script language. nature: only somebody like that starts this scene, the
// other one can be anybody. In the console: mieles.voorbij('gek-plas').
window.Toneel.add({
  art: {
    'kar-banaan': '<svg viewBox="0 0 60 50"><path fill="#ffdc4a" stroke="#1d1336" stroke-width="4" stroke-linejoin="round" d="M6 8c2 26 22 38 46 32l2-7C36 34 22 24 15 6z"/><path fill="#6b4a1c" stroke="#1d1336" stroke-width="3" d="M5 3h9v7H5z"/></svg>',
    'kar-plas': '<svg viewBox="0 0 120 26"><ellipse cx="60" cy="14" rx="56" ry="10" fill="#6fb8ee" stroke="#1d1336" stroke-width="4"/><path fill="none" stroke="#d5f0ff" stroke-width="3" stroke-linecap="round" d="M28 12h22M62 16h26"/></svg>',
    'kar-plas-pleister': '<svg viewBox="0 0 120 26"><ellipse cx="60" cy="14" rx="56" ry="10" fill="#6fb8ee" stroke="#1d1336" stroke-width="4"/><path fill="none" stroke="#d5f0ff" stroke-width="3" stroke-linecap="round" d="M22 12h14M84 16h14"/><path fill="#f2c79b" stroke="#1d1336" stroke-width="3" d="M42 8h36v11H42z"/><path fill="#fff" d="M54 9.500h12v8H54z"/></svg>',
    'kar-liniaal': '<svg viewBox="0 0 24 80"><path fill="#f6d27a" stroke="#1d1336" stroke-width="4" stroke-linejoin="round" d="M3 3h18v74H3z"/><path stroke="#1d1336" stroke-width="3" d="M4 14h8M4 24h5M4 34h8M4 44h5M4 54h8M4 64h5"/></svg>',
    'kar-steen': '<svg viewBox="0 0 70 48"><path fill="#9a96ab" stroke="#1d1336" stroke-width="4" stroke-linejoin="round" d="M5 44c0-20 10-38 30-38s30 18 30 38z"/><path fill="none" stroke="#c9c5d8" stroke-width="4" stroke-linecap="round" d="M22 20c4-5 8-6 14-6"/></svg>',
    'kar-steen-hoed': '<svg viewBox="0 0 70 80"><path fill="#9a96ab" stroke="#1d1336" stroke-width="4" stroke-linejoin="round" d="M5 76c0-20 10-38 30-38s30 18 30 38z"/><path fill="#e0418f" stroke="#1d1336" stroke-width="4" stroke-linejoin="round" d="M12 40h46v-7H12zM21 33V12h28v21z"/></svg>',
    'kar-paraplu': '<svg viewBox="0 0 110 100"><path fill="none" stroke="#1d1336" stroke-width="5" stroke-linecap="round" d="M55 40v46c0 10-14 10-14 0"/><path fill="#e0312b" stroke="#1d1336" stroke-width="4" stroke-linejoin="round" d="M5 48C8 2 102 2 105 48c-10-8-20-8-25 0-8-8-17-8-25 0-8-8-17-8-25 0-5-8-15-8-25 0z"/></svg>',
    'kar-koffie': '<svg viewBox="0 0 44 54"><path fill="#fff" stroke="#1d1336" stroke-width="4" stroke-linejoin="round" d="M6 12h32l-4 38H10z"/><path fill="#8a4f26" stroke="#1d1336" stroke-width="3" d="M4 5h36v9H4z"/><path fill="#c98a52" d="M9 24h26l-1 12H10z"/></svg>',
    'kar-bloem': '<svg viewBox="0 0 40 70"><path fill="none" stroke="#2f7d43" stroke-width="5" stroke-linecap="round" d="M20 30v36M20 52c8-2 12-6 13-12"/><g fill="#ff9bc4" stroke="#1d1336" stroke-width="3"><circle cx="20" cy="9" r="7"/><circle cx="31" cy="17" r="7"/><circle cx="27" cy="29" r="7"/><circle cx="13" cy="29" r="7"/><circle cx="9" cy="17" r="7"/></g><circle cx="20" cy="20" r="6" fill="#ffd34d" stroke="#1d1336" stroke-width="3"/></svg>',
    'kar-halter': '<svg viewBox="0 0 140 44"><path fill="none" stroke="#1d1336" stroke-width="10" d="M20 22h100"/><path fill="none" stroke="#b9b4c6" stroke-width="4" d="M20 22h100"/><g fill="#4a4163" stroke="#1d1336" stroke-width="4"><rect x="12" y="3" width="14" height="38" rx="4"/><rect x="30" y="8" width="10" height="28" rx="3"/><rect x="114" y="3" width="14" height="38" rx="4"/><rect x="100" y="8" width="10" height="28" rx="3"/></g></svg>',
    'kar-munt': '<svg viewBox="0 0 40 24"><ellipse cx="20" cy="13" rx="16" ry="8" fill="#f4c95d" stroke="#1d1336" stroke-width="4"/><path stroke="#a87414" stroke-width="3" d="M15 13h10"/></svg>',
  },
  scenes: {
    // ---------- silly ----------
    'gek-banaan': {
      nature: 'gekkie',
      play: [
        { prop: 'b', art: 'kar-banaan', size: 52, on: 'hand', who: 0 },
        { who: 0, pose: { rightArm: -158, head: -8 }, for: 0.5 },
        [0, 'Hallo? Met mij. ...Hallo?', 'Hello? It\'s me. ...Hello?', 2.2],
        { wait: 0.6 },
        [0, [['Je klinkt zo krom.', 'You sound a bit bent.'], ['Praat eens wat geler.', 'Could you speak up? In yellow?'], ['Ik heb hier maar één streepje. O nee, dat is een plekje.', 'I only have one bar here. Oh no, that is a spot.']], 2.4],
        { who: 0, pose: { rightArm: -85, head: 14 }, for: 0.5 },
        [0, 'Batterij is vol. Vol banaan.', 'The battery is full. Full of banana.', 2.2],
        { who: 0, do: 'win juichen', for: 0.8 },
        { prop: 'b', gone: true },
        [0, 'Opgehangen. En lekker.', 'Hung up. And tasty.', 1.8],
      ],
    },
    'gek-plas': {
      nature: 'gekkie',
      play: [
        { prop: 'p', art: 'kar-plas', size: 110, on: 'ground', dx: 95 },
        { who: 0, pose: { body: 16, head: 14 }, for: 0.5 },
        [0, 'O jee. Er is een wolk gevallen.', 'Oh dear. A cloud fell over.', 2.2],
        { who: 0, walk: 28 },
        { who: 0, pose: { body: 34, rightArm: -58, head: 10 }, for: 0.6 },
        [0, 'Stil maar. Ik heb een pleister.', 'Shh. I have a plaster.', 2],
        { prop: 'p', art: 'kar-plas-pleister' },
        { wait: 0.8 },
        { who: 0, rest: true },
        [0, [['Morgen kun je weer vliegen.', 'You can fly again tomorrow.'], ['Beterschap! Niet meer zo hoog!', 'Get well soon! Not so high next time!'], ['Zeg maar tegen je moeder dat ik het was.', 'Tell your mother it was me.']], 2.4],
      ],
    },
    'gek-koorts': {
      nature: 'gekkie',
      play: [
        [0, 'De stoep voelt warm.', 'The pavement feels warm.', 1.6, { pose: { body: 38, rightArm: -40, head: 10 } }],
        { prop: 'l', art: 'kar-liniaal', size: 22, on: 'ground', dx: 62 },
        { wait: 1 },
        [0, 'Dertig! Dat is hoge koorts!', 'Thirty! That is a high fever!', 2],
        { who: 0, rest: true },
        [0, [['O. Dat zijn centimeters.', 'Oh. Those are centimetres.'], ['Of het is een lange stoep. Dat kan ook.', 'Or it is a long pavement. That is possible too.']], 2],
        [0, 'Beterschap, grond. Blijf maar lekker liggen.', 'Get well soon, ground. You just stay in bed.', 2.6, { pose: { rightArm: -50, body: 22 } }],
      ],
    },
    'gek-steen': {
      nature: 'gekkie',
      play: [
        { prop: 's', art: 'kar-steen', size: 64, on: 'ground', dx: 92 },
        [0, 'Hoi! Woon jij hier?', 'Hi! Do you live here?', 1.7, { pose: { rightArm: -140 } }],
        { who: 0, rest: true },
        { wait: 1.2 },
        [0, 'Verlegen. Snap ik.', 'Shy. I get it.', 1.6],
        { wait: 0.4 },
        [0, 'Hier, een hoed. Dan ziet niemand dat je een steen bent.', 'Here, a hat. Then nobody sees you are a rock.', 2.8, { pose: { body: 30, rightArm: -60 } }],
        { prop: 's', art: 'kar-steen-hoed' },
        { who: 0, rest: true },
        { wait: 0.7 },
        [0, [['Hé! Waar is die steen gebleven?', 'Hey! Where did that rock go?'], ['O, dag meneer. Heeft u een steen gezien?', 'Oh, hello sir. Have you seen a rock?']], 2.4],
      ],
    },
    'gek-paraplu': {
      nature: 'gekkie',
      play: [
        { prop: 'u', art: 'kar-paraplu', size: 104, on: 'head', who: 0, up: -8 },
        [0, 'Kijk! Paraplu open, en het is droog!', 'Look! Umbrella open, and it is dry!', 2.3],
        { wait: 0.5 },
        [0, 'Hij werkt dus.', 'So it works.', 1.5],
        { prop: 'u', gone: true },
        { wait: 0.9 },
        [0, [['Nog steeds droog. Hij werkt ook dicht!', 'Still dry. It works closed too!'], ['Hij blijft het nog even doen. Handig.', 'It keeps working for a while. Handy.']], 2.4, { do: 'win juichen', for: 1.6 }],
      ],
    },
    'gek-links': {
      cast: 2,
      nature: 'gekkie',
      play: [
        [0, 'Pardon, waar is links?', 'Excuse me, where is left?', 1.8],
        [1, 'Eh. Daar.', 'Er. Over there.', 1.4, { pose: { rightArm: -90 } }],
        { who: 1, rest: true },
        [0, 'O. En als ik me omdraai?', 'Oh. And when I turn around?', 1.8],
        [1, 'Dan is het daar rechts.', 'Then that is right.', 1.7],
        { together: [{ who: 0, turn: true }, { wait: 0.7 }] },
        [0, 'WIE DEED DAT?', 'WHO DID THAT?', 1.6, { jump: 40, for: 0.6 }],
        { who: 0, turn: true },
        [1, [['Ik ga nu. Naar... weg.', 'I am going now. To... away.'], ['Jij woont hier al lang, hè?', 'You have been here for a while, right?']], 2],
      ],
    },
    'gek-laat': {
      cast: 2,
      nature: 'gekkie',
      play: [
        [0, 'Weet jij hoe laat het is?', 'Do you know what time it is?', 1.7],
        [1, 'Ja, het is nu {hour} uur.', 'Yes, it is about {hour} o\'clock.', 1.8],
        [0, 'Nee, dat was toen je begon te praten.', 'No, that was when you started talking.', 2.3],
        { wait: 0.6 },
        [0, 'En nu?', 'And now?', 1.2],
        [1, 'Nog steeds.', 'Still the same.', 1.4],
        [0, [['Wauw. Dan leef jij heel langzaam.', 'Wow. Then you live very slowly.'], ['Je horloge is wel erg geduldig.', 'Your watch is very patient.']], 2.4],
      ],
    },
    'gek-taal': {
      cast: 2,
      nature: 'gekkie',
      play: [
        [0, 'Psst. Praat jij Nederlands?', 'Psst. Do you speak English?', 1.8, { pose: { body: 14, rightArm: -120 } }],
        [1, '...Ja?', '...Yes?', 1.1],
        [0, 'Jammer. Ik ook. Ik zocht iemand die het niet kan.', 'Pity. Me too. I was looking for somebody who can\'t.', 2.7],
        [1, 'Waarom?', 'Why?', 1.1],
        [0, 'Dan kan ik eindelijk iets uitleggen.', 'Then I could finally explain something.', 2.3, { pose: { rightArm: -40, leftArm: 40 } }],
        { who: 0, rest: true },
      ],
    },

    // ---------- cheerful ----------
    'vro-compliment': {
      cast: 2,
      nature: 'vrolijk',
      play: [
        [0, [['Wat heb jij een goeie knieën vandaag!', 'Your knees look great today!'], ['Jij staat daar echt heel goed!', 'You are standing there really well!'], ['Mooie wenkbrauwen! Allebei!', 'Nice eyebrows! Both of them!']], 2.2, { do: 'win juichen', for: 1.4 }],
        [1, [['O! Dank je. Ik heb ze al lang.', 'Oh! Thanks. I have had them for ages.'], ['Dat zegt nooit iemand.', 'Nobody ever says that.'], ['Nu moet ik ook iets liefs zeggen. Leuke... lucht om je heen.', 'Now I have to be nice too. Lovely... air around you.']], 2.4],
        { who: 'both', jump: 36, for: 0.6 },
        [0, 'Fijne dag nog! En morgen ook!', 'Have a nice day! And tomorrow as well!', 2],
      ],
    },
    'vro-dansje': {
      nature: 'vrolijk',
      play: [
        [0, [['Dit liedje is goed!', 'I love this song!'], ['Hoor je dat? Ik ook niet!', 'Do you hear that? Me neither!']], 1.6],
        { who: 0, do: 'win floss', for: 2.6 },
        [0, [['Het zit in mijn hoofd. Gratis.', 'It is in my head. For free.'], ['En nu het refrein!', 'And now the chorus!']], 1.8, { jump: 50, for: 0.7 }],
      ],
    },
    'vro-vijf': {
      cast: 2,
      nature: 'vrolijk',
      play: [
        [0, 'High five!', 'High five!', 1.2, { pose: { rightArm: -135 } }],
        { who: 1, pose: { rightArm: -135 }, for: 0.4 },
        { who: 'both', walk: 6 },
        { shake: true },
        { who: 'both', rest: true },
        [1, 'Waarvoor was die?', 'What was that for?', 1.5],
        [0, [['Voor vandaag!', 'For today!'], ['Die had je nog tegoed!', 'You were owed one!'], ['Nergens voor! Dat zijn de beste!', 'For nothing! Those are the best ones!']], 1.8, { do: 'win juichen', for: 1.4 }],
      ],
    },

    // ---------- grumpy ----------
    'mop-morgen': {
      cast: 2,
      nature: 'mopperig',
      play: [
        [1, 'Goedendag!', 'Good day!', 1.3, { pose: { rightArm: -140 } }],
        { who: 1, rest: true },
        [0, 'Wat is er goed aan?', 'What is good about it?', 1.7, { pose: { head: 12, body: 6, leftArm: 30 } }],
        { prop: 'f', art: 'kar-bloem', size: 34, on: 'hand', who: 1 },
        { who: 1, pose: { rightArm: -80 }, for: 0.4 },
        [1, 'Nou, deze is voor jou.', 'Well, this is for you.', 1.7],
        { who: 0, pose: { rightArm: -70 }, for: 0.3 },
        { prop: 'f', to: { who: 0, on: 'hand' }, for: 0.5 },
        { who: 1, rest: true },
        { wait: 0.8 },
        [0, '...Dank je. Vertel het niemand.', '...Thank you. Do not tell anybody.', 2.2],
      ],
    },
    'mop-steen': {
      nature: 'mopperig',
      play: [
        { prop: 's', art: 'kar-steen', size: 46, on: 'ground', dx: 84 },
        [0, 'Moet die daar nou liggen?', 'Does that have to lie there?', 1.7, { pose: { body: 10, head: 12 } }],
        { who: 0, pose: { rightLeg: -48, body: -8 }, for: 0.35 },
        { shake: true },
        [0, 'AU! ...En hij beweegt ook nog niet.', 'OW! ...And it did not even move.', 2.2, { jump: 34, for: 0.6 }],
        [0, [['Sterke steen. Dat wel.', 'Strong rock. I will give it that.'], ['Goed. Jij je zin.', 'Fine. Have it your way.']], 1.8],
      ],
    },
    'mop-klacht': {
      nature: 'mopperig',
      play: [
        { who: 0, pose: { leftArm: 32, rightArm: -32, head: 10 }, for: 0.4 },
        [0, [['Vroeger was deze stoep langer.', 'This pavement used to be longer.'], ['Te veel lucht hier.', 'Too much air around here.'], ['Wie heeft al dat gebouw hier neergezet?', 'Who put all this building here?']], 2.1],
        [0, [['En stiller. En ik ook.', 'And quieter. So was I.'], ['Ik zeg niks. Ik mopper alleen.', 'I am not saying anything. I am only grumbling.'], ['Schrijf dat maar op.', 'You can write that down.']], 2.1, { pose: { rightArm: -110, body: 6 } }],
        { wait: 0.4 },
        [0, 'Zo. Dat lucht op.', 'There. That feels better.', 1.6, { do: 'win juichen', for: 1 }],
      ],
    },

    // ---------- sleepy ----------
    'slp-koffie': {
      nature: 'slaperig',
      play: [
        { prop: 'k', art: 'kar-koffie', size: 36, on: 'hand', who: 0 },
        { who: 0, pose: { rightArm: -75, head: 10 }, for: 0.5 },
        [0, 'Eerst koffie. Dan ogen open.', 'Coffee first. Then eyes open.', 1.9],
        { who: 0, pose: { rightArm: -158, head: -14 }, for: 0.6 },
        { wait: 1 },
        { who: 0, pose: { rightArm: -75, head: 16 }, for: 0.5 },
        [0, [['Leeg. Had ik hem al op?', 'Empty. Did I drink it already?'], ['Dit is een beker. Er zat nooit iets in.', 'This is a cup. There was never anything in it.']], 2.2],
        { prop: 'k', gone: true },
        [0, '*gaaap*', '*yaaawn*', 1.4, { pose: { leftArm: 150, rightArm: -150, body: -8 } }],
      ],
    },
    'slp-dag': {
      cast: 2,
      nature: 'slaperig',
      play: [
        [0, 'Is het al weekend?', 'Is it the weekend yet?', 1.7, { pose: { head: 14, body: 5 } }],
        [1, 'Dat ligt eraan. Welke bedoel je?', 'That depends. Which one do you mean?', 2],
        [0, 'De volgende. Of die daarna.', 'The next one. Or the one after.', 2],
        { wait: 0.7 },
        [0, 'Zzz... ja mam, ik sta op...', 'Zzz... yes mum, I am up...', 2, { pose: { head: 30, body: 10 } }],
        [1, 'Hallo?', 'Hello?', 1.1],
        [0, 'IK BEN WAKKER!', 'I AM AWAKE!', 1.5, { jump: 44, for: 0.6 }],
      ],
    },

    // ---------- cool ----------
    'sto-halter': {
      nature: 'stoer',
      play: [
        { prop: 'h', art: 'kar-halter', size: 124, on: 'ground', dx: 70 },
        [0, 'Honderd kilo. Makkie.', 'A hundred kilos. Easy.', 1.7, { pose: { leftArm: 40, rightArm: -40, body: -5 } }],
        { who: 0, pose: { body: 36, rightArm: -40, leftArm: -36 }, for: 0.5 },
        { who: 0, tremble: 1.6 },
        [0, 'Hnnnnng!', 'Hnnnnng!', 1.6],
        { who: 0, tremble: 0 },
        { who: 0, rest: true },
        { pick: [
          [[0, 'Hij wil niet. Dat respecteer ik.', 'It does not want to. I respect that.', 2.3]],
          [[0, 'Zo. Nu ligt hij precies goed.', 'There. Now it is in the right place.', 2.2]],
          [{ prop: 'h', to: { who: 0, on: 'head' }, for: 0.5 }, [0, 'O. Hij is van karton.', 'Oh. It is made of cardboard.', 2], [0, 'NIEMAND HEEFT DIT GEZIEN.', 'NOBODY SAW THIS.', 1.8]],
        ] },
      ],
    },
    'sto-knipoog': {
      cast: 2,
      nature: 'stoer',
      play: [
        [0, 'Hé. Zag je hoe ik aankwam lopen?', 'Hey. Did you see how I walked up?', 2, { pose: { leftArm: 36, body: -6 } }],
        [1, 'Eh. Met je benen?', 'Er. With your legs?', 1.7],
        [0, 'Precies. Zonder handen.', 'Exactly. No hands.', 1.7],
        [1, [['...Dat is eigenlijk best knap.', '...That is actually quite good.'], ['Ik doe dat elke dag.', 'I do that every day.']], 1.8],
        [0, 'Ik geef les. Dinsdagen.', 'I give lessons. Tuesdays.', 1.9, { pose: { rightArm: -90 } }],
      ],
    },

    // ---------- naughty ----------
    'ond-tik': {
      cast: 2,
      nature: 'ondeugend',
      play: [
        { together: [{ who: 1, turn: true }, { who: 0, walk: 18 }] },
        { who: 0, pose: { rightArm: -85 }, for: 0.3 },
        { together: [{ who: 1, jump: 26, for: 0.5 }, { who: 0, turn: true }, { who: 0, rest: true }] },
        { who: 1, turn: true },
        [1, 'Tikte jij mij aan?', 'Did you tap me?', 1.5],
        [0, [['Ik? Ik sta met mijn rug naar je toe.', 'Me? I have my back to you.'], ['♪ ♫ ♪', '♪ ♫ ♪'], ['Dat was de wind. Met een vinger.', 'That was the wind. With a finger.']], 2],
        [1, 'Hm.', 'Hm.', 1],
        { who: 0, turn: true },
        [0, 'Oké, ik was het. Tikkie, jij bent hem!', 'Okay, it was me. Tag, you are it!', 2.2, { jump: 40, for: 0.6 }],
      ],
    },
    'ond-munt': {
      cast: 2,
      nature: 'ondeugend',
      play: [
        { prop: 'm', art: 'kar-munt', size: 34, on: 'ground', who: 0, dx: 52 },
        [1, 'Hé, een muntje!', 'Hey, a coin!', 1.4],
        { who: 1, pose: { body: 40, rightArm: -55 }, for: 0.5 },
        { prop: 'm', to: { who: 0, dx: 14 }, for: 0.2 },
        [0, 'Hihi. Touwtje.', 'Hehe. It is on a string.', 1.7],
        { who: 1, rest: true },
        [1, 'HÉ!', 'HEY!', 1.1, { jump: 30, for: 0.5 }],
        { prop: 'm', to: { who: 1, on: 'hand' }, for: 0.5, arc: 70 },
        [0, 'Grapje. Hij is voor jou.', 'Just kidding. It is for you.', 1.9],
        [1, 'Het is chocolade! Nog beter!', 'It is chocolate! Even better!', 2],
      ],
    },
    'ond-niks': {
      nature: 'ondeugend',
      play: [
        { who: 0, pose: { body: 8, head: -10 }, for: 0.4 },
        [0, 'Niemand kijkt...', 'Nobody is looking...', 1.6],
        { who: 0, walk: 50, as: 'ninja', speed: 1.4 },
        { who: 0, turn: true },
        { wait: 0.5 },
        { who: 0, turn: true },
        [0, [['*zet één stoeptegel een millimeter scheef*', '*moves one paving stone by a millimetre*'], ['*drukt op een knop die er niet is*', '*presses a button that is not there*']], 2.4, { pose: { body: 34, rightArm: -50 } }],
        [0, 'Mwoehaha.', 'Mwahaha.', 1.4, { do: 'win juichen', for: 1 }],
      ],
    },
  },
});
