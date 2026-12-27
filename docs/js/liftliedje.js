// Einde van het Liedje (Hold That Tune): Wim runs a lift in a building with three floors. He made the lift music himself, but
// the ride is so short that nobody ever heard the end of it. Help him: never arrive.
//
// How it works. The lift is at `pos` (0, 1 or 2 is a floor) and drives with `v`, that follows the `lever` (-1 to 1). The music
// goes on by the distance you ride, so you play it yourself: fast is fast, still is silence. Riding into floor 0 or 2, or into
// floor 1 when somebody called, is a stop: the line of music starts again, unless you stop in its first two bars. Turning
// around while somebody looks at the numbers gets noticed. Everything that goes wrong lets the silence rise in the lift, and so
// does time. When it reaches the ceiling, everybody takes the stairs. A stop lets some silence out, so sometimes you need one.
// A tune has five lines. After the end the lift goes to the third floor, that does not exist, and there is an encore.
//
// A new passenger: a line in TYPES, how they look in LOOKS, and what they do in ride().

(function () {
  const $ = (id) => document.getElementById(id);
  const isEnglish = () => document.documentElement.lang === 'en';
  const say = ([nl, en]) => (isEnglish() ? en : nl);
  const both = ([nl, en]) => `<span lang="nl">${nl}</span><span lang="en">${en}</span>`;
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const rand = (low, high) => low + Math.random() * (high - low);
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- settings ----------
  const SPEED = 0.36; // floors per second, with the lever all the way
  const GRIP = 3; // how fast the lift follows the lever
  const BEATS = 1.95; // of music per second at full speed
  const BAR = 3; // beats. A waltz: three floors, three beats
  const LINE = 24; // beats: eight bars
  const LINES = 5; // in a tune
  const SAFE = 6; // the first beats of a line, where a stop costs nothing
  const STILL = 0.16; // slower than this is not music
  const MOST = 5; // passengers
  const BOWL = 3; // times you can spill before the soup is gone
  const TALKS = 3; // most sentences Wim has ready
  // How much silence (1 is up to the ceiling)
  const RISE = { base: 0.013, person: 0.0042, ride: 0.0005, still: 0.075, fish: 0.007 }; // per second
  const HURT = { caught: 0.16, more: 0.03, soup: 0.07 };
  const RELIEF = { stop: 0.12, ride: 0.02, most: 0.5, clean: 0.15, line: 0.16, turn: 0.03, talk: 0.05 };
  const GENTLE = { rounds: 3, seconds: 45, part: 0.55 }; // in the first rounds the silence rises slower at the start
  const HARDER = 150; // seconds in which the silence starts to rise twice as fast

  const INK = '#2a1a1f';
  const PAPER = '#fbefd2';
  const BRASS = '#f0b94a';
  const FONT = 'system-ui, "Segoe UI", Roboto, sans-serif';
  const PIXEL = '"Pixelify Sans", monospace';

  // from: in which line they come in. often: how much chance. look: seconds between two looks, long: how long they look
  const TYPES = {
    office: { from: 0, often: 3, look: [3, 6], long: [0.9, 1.7] },
    chatter: { from: 0, often: 2, look: [3.5, 7], long: [0.7, 1.3], intro: ['Mevrouw praat graag. Dat houdt de stilte laag.', 'Madam likes to talk. That keeps the silence down.'] },
    starer: { from: 1, often: 2, look: [1.6, 3], long: [1.4, 2.4], intro: ['Meneer hier kijkt alleen maar naar de cijfers.', 'This gentleman does nothing but look at the numbers.'] },
    soup: { from: 1, often: 2, look: [3, 6], long: [0.9, 1.6], intro: ['Soep aan boord. Keer rustig: sleep, of gebruik de pijltjes.', 'Soup on board. Turn gently: drag, or use the arrows.'] },
    fish: { from: 1, often: 1.5, look: [3, 6], long: [0.9, 1.6], intro: ['Makreel. Hard rijden, dat ventileert.', 'Mackerel. Go fast, for the fresh air.'] },
    child: { from: 1, often: 1.5, look: [4, 7], long: [0.6, 1.1], intro: ['Dit kind springt. In een lift. Natuurlijk.', 'This child jumps. In a lift. Of course.'] },
    dog: { from: 1, often: 1.5, look: [4, 7], long: [0.8, 1.4], intro: ['Een hondje! Nu kijkt bijna niemand naar de cijfers.', 'A little dog! Now hardly anybody looks at the numbers.'] },
    sleeper: { from: 2, often: 1, look: null, intro: ['Meneer slaapt. De ideale passagier.', 'This gentleman is asleep. The ideal passenger.'] },
    mover: { from: 2, often: 1.5, look: [3.5, 6], long: [0.8, 1.5], intro: ['Samen 479 kilo. De lift keert nu langzamer.', 'That makes 479 kilos. The lift turns more slowly now.'] },
    maestro: { from: 2, often: 0.6, look: [4, 7], long: [0.6, 1], intro: ['Een dirigent! Mijn muziek gaat vanzelf sneller.', 'A conductor! My music goes faster all by itself.'] },
    boss: { from: 3, often: 1.2, look: [4, 6], long: [2.4, 3.4], intro: ['De directeur. Hij kijkt niet vaak, maar wel lang.', 'The director. He does not look often, but he looks long.'] },
  };

  // Every round is another day of the week. type: who comes more often
  const DAYS = [
    { name: ['Zondag, hondjesdag', 'Sunday, dog day'], type: 'dog' },
    { name: ['Maandag, niemand praat', 'Monday, nobody talks'], type: 'sleeper' },
    { name: ['Dinsdag, visdag', 'Tuesday, fish day'], type: 'fish' },
    { name: ['Woensdag, schoolvrij', 'Wednesday, no school'], type: 'child' },
    { name: ['Donderdag, soepdag', 'Thursday, soup day'], type: 'soup' },
    { name: ['Vrijdag, praatjesdag', 'Friday, chatty day'], type: 'chatter' },
    { name: ['Zaterdag, verhuisdag', 'Saturday, moving day'], type: 'mover' },
  ];

  const TUNES = [
    ['Wals voor een natte paraplu', 'Waltz for a wet umbrella'],
    ['Stilte in F, met kuchje', 'Silence in F, with a little cough'],
    ['Serenade voor 480 kilo', 'Serenade for 480 kilos'],
    ['Mevrouw De Wit stapt uit', 'Mrs. White Steps Out'],
    ['Tussen 1 en 2 in', 'Somewhere Between 1 and 2'],
    ['De deur gaat vanzelf', 'The Door Does It Itself'],
    ['Ballade van de derde knop', 'Ballad of the third button'],
    ['Nocturne voor tl-buis', 'Nocturne for fluorescent light'],
    ['Pas op het opstapje', 'Mind the Little Step'],
  ];

  const WORDS = {
    caughtUp: [['We gingen toch omhoog?', 'Weren\'t we going up?'], ['Dat cijfer hebben we al gehad.', 'We already had that number.'], ['Telt deze lift nou terug?', 'Is this lift counting backwards?'], ['Ik moest naar 2. Al een tijdje.', 'I need floor 2. Have done for a while.']],
    caughtDown: [['We gingen toch naar beneden?', 'Weren\'t we going down?'], ['Hé, dat cijfer ken ik.', 'Hey, I know that number.'], ['Zijn we iets vergeten?', 'Did we forget something?'], ['Ik wil naar buiten. Ooit.', 'I would like to go outside. One day.']],
    talk: [['Weertje, hè?', 'Some weather, eh?'], ['U heeft nieuwe schoenen. Of juist niet.', 'You have new shoes. Or you don\'t.'], ['Mijn zus heeft ook een knie.', 'My sister has a knee as well.'], ['Zo. Zo zo.', 'Well. Well, well.'], ['Druk? Of valt het mee?', 'Busy? Or not too bad?'], ['Vroeger had deze lift een tapijtje.', 'This lift used to have a little rug.'], ['Lekker gegeten? Ik ruik ui.', 'Nice lunch? I smell onion.'], ['Drie verdiepingen. Je moet er maar opkomen.', 'Three floors. Somebody had to think of it.'], ['Kijk eens, een muur.', 'Look at that, a wall.']],
    bye: [['Was dit de tweede?', 'Was this the second floor?'], ['Mijn koffie is koud. Mooie rit.', 'My coffee is cold. Lovely ride.'], ['Tot morgen, Wim.', 'See you tomorrow, Wim.'], ['Het was gezellig stil.', 'What a pleasant silence.'], ['Ik was hier net ook al.', 'I was just here a minute ago.'], ['Hoe laat is het? Welke dag?', 'What time is it? What day?']],
    reset: [['Ding. En daar gaat mijn refrein.', 'Ding. There goes my chorus.'], ['Altijd bij het mooiste stukje.', 'Always at the best part.'], ['Deze regel dus opnieuw. Geeft niets.', 'That line again, then. No matter.'], ['Veertig jaar gaat dit al zo.', 'Forty years, and always this.']],
    clean: [['Precies op tijd gestopt. Keurig.', 'Stopped right on time. Very neat.'], ['Zo hoort een lift te stoppen.', 'That is how a lift should stop.']],
    spill: [['Mijn soep!', 'My soup!'], ['Er zit nu lift in mijn soep.', 'There is lift in my soup now.'], ['Het was tomaat. Uw tapijt ook.', 'It was tomato. So is your carpet.']],
    empty: ['De soep is op. De vloer is vol.', 'No soup left. Plenty of floor.'],
    given: [['Laat maar, ik neem de trap.', 'Never mind, I will take the stairs.'], ['Eén trapje. Ik red het wel.', 'One flight. I will manage.']],
    silent: [['...', '...'], ['Ahum.', 'Ahem.'], ['Tja.', 'So.'], ['Mooie knopjes.', 'Nice buttons.']],
    lines: [['Regel 1 is uit! Nu mag je even stoppen.', 'Line 1 is done! Now is a good time to stop.'], ['Regel 2. Verder kwam ik in 1994 ook niet.', 'Line 2. I never got further than this in 1994.'], ['Over de helft. Niet huilen, Wim.', 'Past halfway. Do not cry, Wim.'], ['De laatste regel. Niemand ademen.', 'The last line. Nobody breathe.']],
    unseen: { 1: ['Niemand merkte iets.', 'Nobody noticed a thing.'], 5: ['Vijf keer gekeerd, nul vragen.', 'Five turns, zero questions.'], 10: ['Tien! Ze denken dat het gebouw hoger is.', 'Ten! They think the building is taller.'], 20: ['Twintig! Dit komt in mijn memoires.', 'Twenty! This goes into my memoirs.'] },
    end: ['Dus zó gaat het einde...', 'So that is how it ends...'],
    full: ['Weet je wat? Ik neem de trap.', 'You know what? I will take the stairs.'],
    idle: ['Tik, en we gaan weer.', 'Tap, and off we go.'],
    call: ['Er wacht iemand op 1. Daar stoppen we nu ook.', 'Somebody waits on floor 1. We will stop there now, too.'],
  };

  const VERDICTS = [
    [0, 'Dat was meer een intro. Wim knikt beleefd.', 'That was more of an intro. Wim nods politely.'],
    [8, 'Iemand neuriet op de trap de eerste regel.', 'Somebody is humming the first line on the stairs.'],
    [16, 'De stilte was ongemakkelijk, maar wel op de maat.', 'The silence was awkward, but it did keep time.'],
    [24, 'Wim heeft zijn zus gebeld. Over de helft!', 'Wim called his sister. Past halfway!'],
    [32, 'Bijna. Wim heeft het woord "bijna" laten inlijsten.', 'Nearly. Wim had the word "nearly" framed.'],
    [40, 'Iemand kent nu het einde. Na veertig jaar.', 'Somebody knows the end now. After forty years.'],
    [64, 'De derde verdieping staat voortaan op de folder.', 'The third floor is in the brochure from now on.'],
    [80, 'Er is een plaat van. Hij duurt drie verdiepingen.', 'There is a record of it. It lasts three floors.'],
  ];

  // The first ride explains the game, one thing at a time, and the lift waits until you did it. until: when the lift has gone far
  // enough and stops for the next step. show: what gets a ring around it (rings()). Also with the button on the title screen
  const LESSON = [
    { text: ['Dit is Wims liedje. Het speelt alleen als de lift <b>rijdt</b>.', 'This is Wim\'s tune. It only plays while the lift <b>moves</b>.'], button: ['Rijden', 'Go'], show: 'staff', act: () => { g.lever = 1; } },
    { until: () => g.pos > 1.5 },
    { text: ['Kom je aan, dan begint de regel <b>opnieuw</b>. Keer dus op tijd om!', 'If you arrive, the line <b>starts again</b>. So turn back in time!'], button: ['Keer om', 'Turn back'], show: 'cabin', act: () => { g.lever = -1; } },
    { until: () => { if (g.pos < 1.05) Object.assign(g.people[0], { look: 'look', lookTime: 1e9 }); return g.pos < 0.85; } },
    { text: ['Maar nu kijkt er iemand naar de <b>cijfers</b>. Keer je nu, dan word je betrapt.', 'But now somebody looks at the <b>numbers</b>. Turn now, and you get caught.'], button: ['Even wachten', 'Wait a moment'], show: 'dial', act: () => { g.people[0].lookTime = 0.4; } },
    { until: () => { if (g.people[0].look === 'away') g.people[0].lookTime = 1e9; return g.people[0].look === 'away' && g.pos < 0.5; } },
    { text: ['Niemand kijkt meer. <b>Nu</b> kan het!', 'Nobody is looking any more. <b>Now</b> you can!'], button: ['Keer om', 'Turn back'], show: 'cabin', act: () => { g.lever = 1; } },
    { until: () => { g.silence = 0.5; return g.pos > 0.8; } },
    { text: ['Die mist is de <b>stilte</b>. Hij stijgt vanzelf, en sneller als je betrapt wordt. Bij het plafond is het afgelopen.', 'That fog is the <b>silence</b>. It rises by itself, and faster when you get caught. At the ceiling it is over.'], button: ['Snap ik', 'Got it'], show: 'cabin', act: () => {} },
    { text: ['Te veel stilte? Kom dan aan terwijl de muziek in het <b>groene stukje</b> is. Dat kost niets, en de mist zakt.', 'Too much silence? Then arrive while the music is in the <b>green part</b>. That costs nothing, and the fog goes down.'], button: ['Snap ik', 'Got it'], show: 'green', act: () => {} },
    { text: ['Haal alle <b>vijf regels</b>, dan hoort eindelijk iemand het einde.', 'Finish all <b>five lines</b>, and somebody finally hears the end.'], button: ['Beginnen!', 'Start!'], show: 'staff', act: () => endLesson() },
  ];
  // Only in the first rounds, each of them once, at the moment that it helps
  const HINTS = [
    { text: ['Zit je klem? Maak een praatje: dan kijkt iedereen naar Wim en kun je keren.', 'Stuck? Make small talk: everybody looks at Wim, and you can turn.'], when: () => g.talks > 0 && lookers().length > 0 && ahead() < 0.45, isUp: true },
    { text: ['Veel stilte! Kom aan terwijl de muziek in het groene stukje is, dan zakt hij.', 'So much silence! Arrive while the music is in the green part to let it out.'], when: () => g.silence > 0.45 },
    { text: ['Slepen of ↑ ↓ is langzamer rijden. Zo rek je tijd als er iemand kijkt.', 'Drag or ↑ ↓ to go slower. That buys you time while somebody looks.'], when: () => g.time > 14 },
  ];

  // ---------- what is kept ----------
  let memory = {};
  function saved() {
    try {
      const data = JSON.parse(localStorage.getItem('liftliedje'));
      if (data && typeof data === 'object') memory = data;
    } catch {
      // Broken or not allowed: go on with what this page knows
    }
    const number = (value) => (Number.isFinite(value) && value > 0 ? Math.floor(value) : 0);
    const days = Array.isArray(memory.days) ? [...new Set(memory.days)].filter((day) => DAYS[day]) : []; // on which days you heard the end
    return { best: number(memory.best), heard: number(memory.heard), rounds: number(memory.rounds), days, isMuted: memory.isMuted === true, isTaught: memory.isTaught === true };
  }
  function save(changes) {
    memory = { ...saved(), ...changes };
    try {
      localStorage.setItem('liftliedje', JSON.stringify(memory));
    } catch {
      // Only for this page then
    }
  }

  // ---------- the music ----------
  const SCALE = [0, 2, 4, 5, 7, 9, 11];
  const pitch = (degree) => 60 + 12 * Math.floor(degree / 7) + SCALE[((degree % 7) + 7) % 7]; // 0 is the C below the staff
  const RHYTHMS = [[1, 1, 1], [2, 1], [1, 2], [1.5, 0.5, 1], [0.5, 0.5, 1, 1], [1, 0.5, 0.5, 1], [2, 0.5, 0.5]];
  const CHORDS = { a: [0, 5, 1, 4, 0, 5, 4, 0], b: [3, 3, 0, 0, 1, 1, 4, 4], c: [0, 5, 1, 4, 3, 4, 0, 0] };

  // Every tune is new: lines A A' B A A'', with a real ending
  function compose(old) {
    const name = pick(TUNES.filter((one) => one !== old?.name));
    const melody = (chords, from) => {
      const rhythm = [pick(RHYTHMS), pick(RHYTHMS), pick(RHYTHMS)];
      const notes = [];
      let last = from;
      chords.forEach((chord, bar) => {
        const lengths = bar === 7 ? [3] : rhythm[bar % 4 === 3 ? 1 : bar % 4];
        let at = bar * BAR;
        lengths.forEach((long, i) => {
          if (i === 0) { // the first note is of the chord, close to the one before
            const goal = last + pick([-2, -1, 1, 2]);
            const tones = [-7, 0, 7].flatMap((octave) => [0, 2, 4].map((step) => chord + step + octave + 7));
            last = tones.filter((tone) => tone >= 3 && tone <= 11).sort((x, y) => Math.abs(x - goal) - Math.abs(y - goal))[0];
          } else last = clamp(last + pick([-1, -1, 1, 1, 2, -2]), 2, 11);
          notes.push({ at, long, degree: last });
          at += long;
        });
      });
      return notes;
    };
    const a = melody(CHORDS.a, 7);
    const ending = (notes, degree) => [...notes.filter((note) => note.at < 21), { at: 21, long: 3, degree }];
    const tail = melody(CHORDS.c, 8);
    const finish = [...a.filter((note) => note.at < 12), ...tail.filter((note) => note.at >= 12 && note.at < 21), { at: 21, long: 3, degree: 7 }];
    const lines = [[a, 'a'], [ending(a, 9), 'a'], [melody(CHORDS.b, 10), 'b'], [a, 'a'], [finish, 'c']];
    return { name, key: pick([-3, -1, 0, 2]), lines: lines.map(([notes, chords]) => ({ notes, chords: CHORDS[chords] })) };
  }

  let sound;
  let isMuted = saved().isMuted;
  function wake() {
    if (sound || !window.AudioContext) {
      sound?.resume();
      return;
    }
    sound = new AudioContext();
    sound.out = sound.createGain();
    sound.out.gain.value = isMuted ? 0 : 0.5;
    sound.out.connect(sound.destination);
  }
  function tone(from, to, long, loud, type = 'sine', after = 0) {
    if (!sound || g.isDemo || isMuted || document.hidden) return;
    const start = sound.currentTime + after;
    const wire = sound.createOscillator();
    const gain = sound.createGain();
    wire.type = type;
    wire.frequency.setValueAtTime(from, start);
    if (to !== from) wire.frequency.exponentialRampToValueAtTime(to, start + long);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(loud, start + Math.min(0.012, long / 3));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + long);
    wire.connect(gain).connect(sound.out);
    wire.start(start);
    wire.stop(start + long + 0.02);
  }
  const hertz = (midi) => 440 * 2 ** ((midi - 69) / 12);
  // Going down it sounds an octave lower, so you hear where you are going
  function note(degree, long) {
    const f = hertz(pitch(degree) + g.tune.key + (g.v < 0 ? 0 : 12));
    const last = clamp((long / BEATS / Math.max(0.35, Math.abs(g.v))) * 1.3, 0.3, 2);
    tone(f, f, last, 0.2);
    tone(f * 4, f * 4, last * 0.25, 0.035);
  }
  function accompany(beat, chord) {
    const root = pitch(chord) + g.tune.key;
    if (beat % BAR === 0) tone(hertz(root - 12), hertz(root - 12), 0.6, 0.2, 'triangle');
    else for (const step of [2, 4]) tone(hertz(pitch(chord + step) + g.tune.key), hertz(pitch(chord + step) + g.tune.key), 0.22, 0.045, 'triangle');
  }
  const SOUND = {
    ding: () => { tone(1319, 1319, 0.7, 0.2); tone(1047, 1047, 0.9, 0.18, 'sine', 0.22); },
    reset: () => { for (let i = 0; i < 3; i++) tone(330 - i * 50, 300 - i * 55, 0.28, 0.11, 'triangle', 0.35 + i * 0.22); },
    caught: () => { tone(300, 420, 0.13, 0.16, 'triangle'); tone(420, 640, 0.2, 0.16, 'triangle', 0.13); },
    unseen: () => tone(1568, 2093, 0.12, 0.07),
    spill: () => { for (let i = 0; i < 4; i++) tone(700 - i * 90, 240, 0.12, 0.1, 'sine', i * 0.06); },
    call: () => { tone(880, 880, 0.18, 0.13); tone(880, 880, 0.18, 0.13, 'sine', 0.24); },
    talk: () => { for (let i = 0; i < 5; i++) tone(rand(150, 210), rand(130, 200), 0.09, 0.14, 'triangle', i * 0.1); },
    thump: () => tone(120, 50, 0.16, 0.3, 'triangle'),
    cricket: () => { for (let i = 0; i < 3; i++) tone(4200, 4200, 0.035, 0.03, 'sine', i * 0.07); },
    line: () => [72, 76, 79, 84].forEach((midi, i) => tone(hertz(midi + g.tune.key), hertz(midi + g.tune.key), 0.35, 0.1, 'sine', i * 0.07)),
    end: () => [48, 60, 64, 67, 72, 76, 79, 84].forEach((midi, i) => tone(hertz(midi + g.tune.key), hertz(midi + g.tune.key), 3, 0.13, 'sine', i * 0.13)),
    lost: () => [392, 370, 349, 196].forEach((f, i) => tone(f, f * 0.97, i === 3 ? 0.9 : 0.3, 0.13, 'triangle', i * 0.32)),
  };

  // ---------- the round ----------
  let g; // everything of this round
  let lastDay = -1;
  function reset(isDemo, isLesson = false) {
    const isFirst = !isDemo && saved().rounds === 0;
    const { days } = saved();
    const open = DAYS.map((_, i) => i).filter((i) => !days.includes(i));
    let day = isFirst ? 5 : pick(open.length && Math.random() < 0.5 ? open : [...DAYS.keys()]);
    if (day === lastDay) day = (day + 1) % DAYS.length;
    lastDay = day;
    g = {
      isDemo, isGentle: saved().rounds < GENTLE.rounds, day, tune: compose(), phase: 'ride', phaseTime: 0, time: 0, isStarted: false,
      pos: 0, v: 0, lever: 0, from: 0, direction: 0, hasLeft: false, push: 0, ride: 0, still: 0, sinceTurn: 9,
      line: 0, beat: 0, silence: 0, shown: 0, bars: 0, heard: 0,
      people: [], waiting: [[], [], []], walking: [], met: new Set(), call: 0, nextCall: rand(5, 10),
      talks: 2, talkTime: 0, isTired: 0, turns: 0, unseen: 0, streak: 0, longest: 0, caught: 0, stops: 0, spills: 0,
      hints: new Set(), hint: null, hintTime: 0, resets: 0, lesson: isLesson ? { step: 0, time: 0 } : null, bubble: null, bits: [], chirp: 0, idle: 0,
    };
    g.people.push(person('office'));
    if (isLesson) g.people[0].lookTime = 1e9; // looks when the lesson says so
    else if (isDemo) g.people.push(person('soup'), person('starer'));
    else if (!isFirst) { // whoever belongs to this day is there already
      const { type } = DAYS[day];
      g.people.push(person(type));
      g.met.add(type);
      bubble('wim', TYPES[type].intro, 4);
    }
    for (const floor of [0, 2]) g.waiting[floor].push(person(newType(), floor));
    g.people.forEach((one, i) => { one.x = slot(i, g.people.length); });
  }

  const SKINS = ['#f3c6a0', '#e0a074', '#b97548', '#8a5232', '#f7d7bd'];
  const SHIRTS = ['#3f7fae', '#5c9a57', '#c65f48', '#8b5aa0', '#d08a2e', '#3d5a80'];
  const HAIRS = ['#4a2c22', '#1f1a1d', '#c98a3a', '#8c8c94', '#9c4a2a'];
  function person(type, floor = null) {
    return { type, floor, x: 0, skin: pick(SKINS), shirt: pick(SHIRTS), hair: pick(HAIRS), step: Math.random() * 9, look: 'away', lookTime: TYPES[type].look ? rand(1.5, 4) : 1e9, trips: 0, spilled: 0, jump: rand(3, 6), hop: 0 };
  }
  function newType() {
    const here = new Set([...g.people, ...g.waiting.flat()].map((one) => one.type));
    const day = DAYS[g.day].type;
    const list = Object.entries(TYPES).filter(([type, one]) => (one.from <= g.line || type === day) && (type === 'office' || !here.has(type)));
    let left = Math.random() * list.reduce((sum, [type, one]) => sum + one.often * (type === day ? 4 : 1), 0);
    return list.find(([type, one]) => (left -= one.often * (type === day ? 4 : 1)) <= 0)?.[0] || 'office';
  }
  const has = (type) => g.people.some((one) => one.type === type);
  const crowd = () => Math.min(MOST, 1 + Math.floor(g.line * 0.8 + 0.4)); // how many people belong in the lift now
  const lookers = () => (g.talkTime > 0 ? [] : g.people.filter((one) => one.look === 'look'));

  function bubble(who, text, long = 2.6) {
    if (g.isDemo && who !== 'wim') return;
    g.bubble = { who, text, left: long };
  }
  function burst(x, y, count, colours, sign) { // x and y in floors, from the feet of the lift
    for (let i = 0; i < (isCalm ? Math.ceil(count / 4) : count); i++) g.bits.push({ x, y, vx: rand(-0.7, 0.7), vy: rand(0.4, 1.5), left: rand(0.6, 1.3), colour: pick(colours), sign });
  }
  const raise = (amount) => {
    if (g.lesson) return;
    const part = amount > 0 && g.isGentle && g.time < GENTLE.seconds ? GENTLE.part : 1;
    g.silence = clamp(g.silence + amount * part, 0, g.isDemo ? 0.45 : 1);
  };

  function phase(name) {
    g.phase = name;
    g.phaseTime = 0;
  }

  // Every way to steer ends here
  function turnAround() {
    if (g.lesson) { nextStep(); return; }
    if (g.phase === 'finale' || g.phase === 'lost') return;
    if (g.pos <= 0.03) g.lever = 1;
    else if (g.pos >= 1.97) g.lever = -1;
    else if (Math.abs(g.lever) < 0.1) g.lever = -(g.direction || -1);
    else g.lever = g.lever > 0 ? -1 : 1;
  }
  function talk() {
    if (g.lesson) { nextStep(); return; }
    if (g.talks < 1 || g.talkTime > 0 || g.phase !== 'ride') return;
    g.talks -= 1;
    g.talkTime = 2.5;
    raise(-RELIEF.talk);
    bubble('wim', pick(WORDS.talk), 2.5);
    SOUND.talk();
    showHud();
  }

  function turned(direction) {
    g.turns += 1;
    const seen = lookers();
    if (seen.length) {
      g.caught += 1;
      g.streak = 0;
      g.isTired = 1;
      raise(HURT.caught + HURT.more * (seen.length - 1));
      bubble(pick(seen), pick(direction > 0 ? WORDS.caughtDown : WORDS.caughtUp));
      for (const one of seen) one.puzzled = 1.6;
      SOUND.caught();
    } else if (g.sinceTurn > 1) {
      g.unseen += 1;
      g.streak += 1;
      g.longest = Math.max(g.longest, g.streak);
      raise(-RELIEF.turn);
      burst(0, 0.72, 5, [BRASS, '#8fd3a8'], '♪');
      SOUND.unseen();
      if (WORDS.unseen[g.streak]) bubble('wim', WORDS.unseen[g.streak], 2.2);
      else if (g.isDemo) bubble('wim', ['Niemand kijkt. Keren!', 'Nobody is looking. Turn!'], 1.4);
    }
    g.sinceTurn = 0;
  }

  function arrive(floor) {
    const isClean = g.beat <= SAFE;
    Object.assign(g, { pos: floor, v: 0, lever: 0, direction: 0, hasLeft: false, from: floor });
    g.stops += 1;
    SOUND.ding();
    raise(-Math.min(RELIEF.most, RELIEF.stop + g.ride * RELIEF.ride) - (isClean ? RELIEF.clean : 0));
    if (!isClean) {
      SOUND.reset();
      g.resets += 1;
      g.dropped = { beat: g.beat, left: 1 };
      g.beat = 0;
      bubble('wim', pick(WORDS.reset));
    } else if (g.line > 0 && g.phase !== 'finale') bubble('wim', pick(WORDS.clean), 2);
    if (floor === 1) { g.call = 0; g.nextCall = rand(13, 22); }
    phase('doors');
    // Who has been in here the longest gets out
    const out = [...g.people].sort((a, b) => b.trips - a.trips).slice(0, g.people.length > 2 ? 2 : 1);
    if (isClean && g.line > 0) bubble(out[0], pick(WORDS.bye));
    g.ride = 0;
    for (const one of out) {
      g.people.splice(g.people.indexOf(one), 1);
      Object.assign(one, { floor, look: 'away', isLeaving: true });
      g.walking.push(one);
    }
    for (const one of g.people) one.trips += 1;
  }

  function board() {
    const floor = Math.round(g.pos);
    const line = g.waiting[floor].splice(0);
    while (g.people.length + line.length < crowd()) line.push(Object.assign(person(newType(), floor), { x: -view.cabin / 2 - 0.6 - line.length * 0.3 }));
    for (const one of line) {
      if (g.people.length >= MOST) { g.waiting[floor].push(one); continue; }
      one.floor = null;
      g.people.push(one);
      if (TYPES[one.type].intro && !g.met.has(one.type)) {
        g.met.add(one.type);
        bubble('wim', TYPES[one.type].intro, 3.6);
      }
    }
  }

  function endOfLine() {
    g.line += 1;
    g.beat -= LINE;
    raise(-RELIEF.line);
    g.talks = Math.min(TALKS, g.talks + 1);
    if (g.line % LINES === 0) {
      g.heard += 1;
      g.beat = 0;
      phase('finale');
      Object.assign(g, { finaleFrom: g.pos, lever: 0, v: 0, call: 0 });
      for (const one of [...g.people, ...g.waiting.flat()]) one.look = 'away';
      for (const one of g.waiting[1].splice(0)) g.walking.push(Object.assign(one, { isLeaving: true }));
      if (!g.isDemo) {
        save({ heard: saved().heard + 1, days: [...new Set([...saved().days, g.day])] });
        window.Eggs?.unlock('liftliedje');
      }
      SOUND.end();
      return;
    }
    SOUND.line();
    burst(0, 0.8, 14, [BRASS, '#e2574c', '#8fd3a8'], '♪');
    if (g.line < LINES) bubble('wim', WORDS.lines[g.line - 1], 3);
  }

  function ride(dt) {
    if (!g.isStarted && Math.abs(g.lever) > 0) g.isStarted = true;
    const before = g.v;
    const grip = has('mover') ? GRIP * 0.62 : GRIP;
    const force = (g.lever - g.v) * grip;
    g.v += force * Math.min(dt, 0.1);
    if (Math.abs(g.v) < 0.01 && !g.lever) g.v = 0;
    g.push += (force - g.push) * Math.min(1, dt * 10);
    g.pos = clamp(g.pos + g.v * SPEED * dt, 0, 2);
    g.sinceTurn += dt;
    if (g.isStarted) g.ride += dt;
    if (Math.abs(g.pos - g.from) > 0.05) g.hasLeft = true;

    // Turning is going through zero, and really the other way
    const direction = Math.sign(g.v);
    if (g.direction && direction && direction !== g.direction && Math.abs(g.v) > 0.02) turned(direction);
    if (direction && (Math.abs(g.v) > 0.12 || direction === -g.direction)) g.direction = direction;

    const cook = g.people.find((one) => one.type === 'soup');
    if (cook && cook.spilled < BOWL && Math.abs(force) > 1.15 * GRIP && Math.abs(before) > 0.3 && !(g.wet > 0)) {
      cook.spilled += 1;
      g.wet = 1.4;
      g.spills += 1;
      raise(HURT.soup);
      bubble(cook, cook.spilled === BOWL ? WORDS.empty : pick(WORDS.spill), 2);
      burst(cook.x, 0.36, 14, ['#e2574c', '#f08a4a'], '');
      SOUND.spill();
    }
    g.wet = Math.max(0, (g.wet || 0) - dt);

    // The music
    const speed = Math.abs(g.v);
    if (speed > STILL) {
      g.still = 0;
      const step = dt * speed * BEATS * (has('maestro') ? 1.35 : 1);
      const line = g.tune.lines[g.line % LINES];
      for (const one of line.notes) if (one.at >= g.beat && one.at < g.beat + step) note(one.degree, one.long);
      const next = Math.ceil(g.beat);
      if (next < g.beat + step && next < LINE) accompany(next, line.chords[Math.floor(next / BAR)]);
      g.beat += step;
      if (g.beat >= LINE) endOfLine();
      const bars = g.line * 8 + Math.floor(g.beat / BAR);
      if (bars > g.bars) { g.bars = bars; showHud(); }
      if (g.phase !== 'ride') return;
    } else if (g.isStarted) g.still += dt;

    // The silence
    if (g.isStarted) {
      let rise = RISE.base + RISE.person * g.people.length + RISE.ride * g.ride;
      if (has('fish') && speed < 0.75) rise += RISE.fish;
      if (has('chatter')) rise *= 0.75;
      if (DAYS[g.day].type === 'sleeper') rise *= 1.1; // Monday
      if (g.still > 0.45) rise += RISE.still;
      raise(rise * (1 + g.time / HARDER) * dt);
      if (g.still > 1.2 && (g.chirp -= dt) <= 0) {
        g.chirp = 1.6;
        SOUND.cricket();
        if (!g.bubble && g.people.length) bubble(pick(g.people), pick(WORDS.silent), 1.3);
      }
    }
    g.idle = g.lever === 0 && g.isStarted ? g.idle + dt : 0;
    if (g.idle > 2.5 && !g.bubble) bubble('wim', WORDS.idle, 1.5);
    if (g.silence >= 1) {
      phase('lost');
      Object.assign(g, { lever: 0, v: 0 });
      bubble(pick(g.people), WORDS.full, 3);
      SOUND.lost();
      return;
    }

    // Floors
    if (g.hasLeft) {
      if (g.pos <= 0 || g.pos >= 2) arrive(Math.round(g.pos));
      else if (g.call > 0 && Math.abs(g.pos - 1) < 0.02 + Math.abs(g.v) * SPEED * dt) arrive(1);
    }
  }

  function calls(dt) {
    if (g.call > 0) {
      g.call -= dt;
      if (g.call > 0) return;
      const [one] = g.waiting[1].splice(0);
      if (one) {
        bubble(one, pick(WORDS.given), 2);
        g.walking.push(Object.assign(one, { isLeaving: true }));
      }
      g.nextCall = rand(12, 20);
    } else if (g.line > 0 && (g.nextCall -= dt) <= 0 && Math.abs(g.pos - 1) > 0.3) {
      g.call = 13;
      g.waiting[1].push(Object.assign(person(newType(), 1), { x: -view.cabin / 2 - 0.9 }));
      SOUND.call();
      if (!g.isCalled) { g.isCalled = true; bubble('wim', WORDS.call, 3); }
    }
  }

  // Where people look: away, then 'warn' (the head goes up), then 'look'
  function looks(dt) {
    g.talkTime = Math.max(0, g.talkTime - dt);
    const pace = (has('dog') ? 0.6 : 1) * (1 + Math.min(0.5, g.line * 0.05));
    for (const one of g.people) {
      one.puzzled = Math.max(0, (one.puzzled || 0) - dt);
      const type = TYPES[one.type];
      if (!type.look) continue;
      if (g.talkTime > 0) { // everybody looks at Wim
        one.look = 'away';
        one.lookTime = Math.max(one.lookTime, 0.5);
        continue;
      }
      one.lookTime -= dt * (one.look === 'away' ? pace : 1);
      if (one.lookTime > 0) continue;
      if (one.look === 'away') {
        one.look = 'warn';
        one.lookTime = 0.6;
        // Looking up is catching, like a yawn. So there are moments when nobody does
        for (const other of g.people) if (other !== one && other.look === 'away' && TYPES[other.type].look && Math.random() < 0.5) other.lookTime = Math.min(other.lookTime, rand(0, 0.35));
      } else if (one.look === 'warn') {
        one.look = 'look';
        one.lookTime = rand(...type.long);
      } else {
        one.look = 'away';
        one.lookTime = rand(...type.look);
      }
    }
  }

  function jumps(dt) {
    for (const one of g.people) {
      if (one.type !== 'child') continue;
      one.jump -= dt;
      if (one.jump > 0) continue;
      one.jump = rand(4.5, 8);
      one.hop = 0.55;
    }
    for (const one of g.people) {
      if (!(one.hop > 0)) continue;
      one.hop -= dt;
      if (one.hop <= 0) {
        g.v -= 0.4 * (g.phase === 'ride' ? 1 : 0);
        SOUND.thump();
      }
    }
  }

  // People walk to their place. x is in floors, from the middle of the lift
  const slot = (i, count) => {
    const room = view.cabin - 0.34; // Wim stands on the right
    return -view.cabin / 2 + 0.05 + (room * (i + 0.5)) / count;
  };
  function walk(dt) {
    const go = (one, goal, speed) => {
      const away = goal - one.x;
      const step = Math.min(Math.abs(away), speed * dt);
      one.x += Math.sign(away) * step;
      one.isWalking = Math.abs(away) > 0.01;
      if (one.isWalking) one.step += dt * 9;
    };
    g.people.forEach((one, i) => go(one, slot(i, g.people.length), 1.1));
    g.waiting.forEach((list, floor) => {
      list.forEach((one, i) => go(one, -view.cabin / 2 - Math.min(0.3, view.landing * 0.55) - i * 0.3, 0.9));
      if (floor !== 1 && !list.length && !(g.phase === 'doors' && Math.round(g.pos) === floor)) list.push(Object.assign(person(newType(), floor), { x: -view.cabin / 2 - view.landing - 0.3 }));
    });
    for (const one of g.walking) go(one, -view.cabin / 2 - view.landing - 0.5, 0.75);
    g.walking = g.walking.filter((one) => one.isWalking);
  }

  function finale(dt) {
    const t = g.phaseTime;
    const smooth = (x) => { const c = clamp(x, 0, 1); return c * c * (3 - 2 * c); };
    g.pos = t < 6.4 ? g.finaleFrom + (3 - g.finaleFrom) * smooth(t / 3.4) : 3 - smooth((t - 6.4) / 1.6);
    g.silence = Math.max(0, g.silence - dt * 0.6);
    if (t > 3 && !g.hasCried) {
      g.hasCried = true;
      bubble('wim', WORDS.end, 3.2);
      burst(0, 0.9, 40, [BRASS, '#e2574c', '#8fd3a8', PAPER], '♪');
    }
    if (t < 8) return;
    // The encore: a new tune, and it gets harder
    g.hasCried = false;
    g.tune = compose(g.tune);
    g.talks = TALKS;
    arrive(2);
    bubble('wim', ['Ze willen een toegift! Ik heb er nog een.', 'They want an encore! I have another one.'], 3);
  }

  // How far it still is to where the lift stops
  function ahead() {
    if (!g.direction) return 9;
    const isCall = g.call > 0;
    return g.direction > 0 ? (isCall && g.pos < 1 ? 1 : 2) - g.pos : g.pos - (isCall && g.pos > 1 ? 1 : 0);
  }

  // The first ride. True: the lift stands still, until you do what it says
  function lesson(dt) {
    g.lesson.time += dt;
    const step = LESSON[g.lesson.step];
    if (step.until?.()) { g.lesson.step += 1; g.lesson.time = 0; }
    return !LESSON[g.lesson.step].until;
  }
  function nextStep() {
    const step = LESSON[g.lesson.step];
    if (step.until || g.lesson.time < 0.4) return; // not by accident
    g.lesson.step += 1;
    g.lesson.time = 0;
    step.act();
    showLesson();
  }
  function endLesson() {
    save({ isTaught: true });
    begin();
  }
  function showLesson() {
    const step = g.lesson && LESSON[g.lesson.step];
    const isShown = Boolean(step?.text);
    if (showLesson.last === step) return;
    showLesson.last = step;
    $('lesson').hidden = !isShown;
    if (!isShown) return;
    $('lesson-text').innerHTML = both(step.text);
    $('lesson-next').innerHTML = both(step.button);
  }

  function update(dt) {
    const isWaiting = g.lesson && lesson(dt);
    showLesson();
    if (isWaiting) {
      walk(dt);
      g.shown += (g.silence - g.shown) * Math.min(1, dt * 6);
      return;
    }
    g.phaseTime += dt;
    if (g.isStarted && g.phase !== 'finale') g.time += dt;
    if (g.phase === 'ride') {
      if (!g.lesson) calls(dt);
      looks(dt);
      jumps(dt);
      ride(dt);
    } else if (g.phase === 'doors') {
      g.push *= 1 - Math.min(1, dt * 6);
      if (g.phaseTime > 0.5 && !g.hasBoarded) { g.hasBoarded = true; board(); }
      if (g.phaseTime > 1.8) { g.hasBoarded = false; phase('ride'); showHud(); }
    } else if (g.phase === 'finale') finale(dt);
    else if (g.phase === 'lost' && g.phaseTime > 2.8) finish();
    walk(dt);
    g.shown += (g.silence - g.shown) * Math.min(1, dt * 6);
    g.isTired = Math.max(0, g.isTired - dt * 2);
    if (g.dropped && (g.dropped.left -= dt) <= 0) g.dropped = null;
    if (g.bubble && (g.bubble.left -= dt) <= 0) g.bubble = null;
    for (const bit of g.bits) {
      bit.left -= dt;
      bit.x += bit.vx * dt;
      bit.y += bit.vy * dt;
      bit.vy -= 1.8 * dt;
    }
    g.bits = g.bits.filter((bit) => bit.left > 0);
    hints(dt);
  }

  function hints(dt) {
    if (g.isGentle && !g.isDemo && !g.lesson && g.phase === 'ride') {
      g.hintTime -= dt;
      if (g.hintTime <= 0) {
        g.hint = HINTS.find((one) => !g.hints.has(one) && one.when()) || null;
        if (g.hint) { g.hints.add(g.hint); g.hintTime = 6; }
      }
    } else if (g.phase !== 'ride') g.hint = null;
    if (hints.last === g.hint) return;
    hints.last = g.hint;
    $('hint').innerHTML = g.hint ? both(g.hint.text) : '';
    $('hint').classList.toggle('is-up', Boolean(g.hint?.isUp)); // this one is about the button, so do not cover it
  }

  // Somebody who can play: for the title screen, and for tests. late: how many seconds it is behind with what it sees
  const seenBefore = [];
  function autopilot(late = 0) {
    if (g.phase !== 'ride') return;
    seenBefore.push({ at: g.time, isFree: !g.people.some((one) => one.look !== 'away') || g.talkTime > 0.3 });
    while (seenBefore.length > 1 && (seenBefore[0].at > g.time || seenBefore[1].at <= g.time - late)) seenBefore.shift();
    const { isFree } = seenBefore[0];
    if (!g.lever) { turnAround(); return; }
    const direction = Math.sign(g.lever);
    const isCall = g.call > 0;
    const top = isCall && g.pos < 1 ? 1 : 2;
    const low = isCall && g.pos > 1 ? 1 : 0;
    const room = direction > 0 ? top - g.pos : g.pos - low;
    if ((g.silence > 0.45 && g.beat < SAFE - 1 && room < 0.7) || g.silence > 0.85) { g.lever = direction; return; } // time for a stop
    const isSoup = has('soup') && late < 0.3;
    if (room < 0.09 + late * 0.2 || (room < 0.75 && isFree && g.sinceTurn > 1.2)) {
      if (!isFree && g.talks > 0) talk();
      g.lever = isSoup && Math.abs(g.v) > 0.3 ? -direction * 0.1 : -direction;
    } else g.lever = room < 0.5 && !isFree ? direction * 0.4 : direction;
  }

  // ---------- the screen ----------
  const canvas = $('scene');
  const ctx = canvas.getContext('2d');
  let view = { cabin: 1.9, landing: 1 };
  let house; // the painted building

  function measure() {
    const w = innerWidth;
    const h = innerHeight;
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const isTall = h > w;
    const staff = isTall ? { x: 8, y: 62, w: w - 16, h: clamp(h * 0.105, 66, 100) } : { x: 12, y: 8, w: w - 136, h: clamp(h * 0.16, 62, 112) };
    const top = staff.y + staff.h + 8;
    const bottom = h - (isTall ? 92 : 12);
    const floor = (bottom - top) / 3;
    const wide = isTall ? Math.min(floor * 1.9, w - 72 - 74) : Math.min(floor * 2.05, w * 0.4);
    const middle = isTall ? 72 + wide / 2 : w / 2 + Math.min(40, w * 0.03);
    const lever = { x: isTall ? w - 34 : Math.min(w - 60, middle + wide / 2 + 110), y: top + floor * 1.5, h: Math.min(floor * 1.7, 330) };
    view = { w, h, dpr, isTall, staff, top, bottom, floor, wide, middle, lever, cabin: wide / floor, landing: (middle - wide / 2) / floor };
    const game = $('game');
    game.classList.toggle('is-tall', isTall);
    game.style.setProperty('--side', `${Math.round(middle - wide / 2 - (isTall ? 0 : 24))}px`);
    game.style.setProperty('--under', `${Math.round(top)}px`);
    paintHouse();
  }
  const ground = (pos) => view.bottom - 6 - pos * view.floor;

  function box(c, x, y, w, h, r, fill, line = 3) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (line) { c.lineWidth = line; c.strokeStyle = INK; c.stroke(); }
  }

  // Everything that does not move: the rooms, the shaft and the roof. It is higher than the screen, for the third floor
  function paintHouse() {
    const { w, h, dpr, floor, middle, wide } = view;
    const extra = floor * 1.5;
    house = document.createElement('canvas');
    house.width = canvas.width;
    house.height = Math.round((h + extra) * dpr);
    house.extra = extra;
    const c = house.getContext('2d');
    c.scale(dpr, dpr);
    c.translate(0, extra);
    const sky = c.createLinearGradient(0, -extra, 0, h);
    sky.addColorStop(0, '#171b44');
    sky.addColorStop(0.35, '#7a4a78');
    sky.addColorStop(0.6, '#f29a6a');
    c.fillStyle = sky;
    c.fillRect(0, -extra, w, h + extra);
    for (let i = 0; i < 70; i++) {
      c.fillStyle = '#fff6d6';
      c.globalAlpha = 0.4 + ((i * 7) % 10) / 20;
      c.fillRect((i * 197.3) % w, -extra + ((i * 61.7) % (extra * 0.8)), i % 9 ? 2 : 4, i % 9 ? 2 : 4);
    }
    c.globalAlpha = 1;
    const left = middle - wide / 2 - 14;
    const right = middle + wide / 2 + 14;
    const walls = [['#d9785a', '#cf6c4f', '#8f3b33'], ['#3f9484', '#378877', '#1f5b52'], ['#e3b04f', '#dba542', '#9c6420']];
    const unit = floor / 100;
    walls.forEach(([wall, stripe, low], i) => {
      const y = ground(i);
      const top = y - floor;
      c.fillStyle = wall;
      c.fillRect(0, top, w, floor);
      c.fillStyle = stripe;
      for (let x = (left % (22 * unit)) - 22 * unit; x < w; x += 22 * unit) c.fillRect(x, top, 10 * unit, floor);
      c.fillStyle = low;
      c.fillRect(0, y - 26 * unit, w, 26 * unit);
      c.fillStyle = INK;
      c.fillRect(0, y - 27.5 * unit, w, 2.5 * unit);
      c.save();
      if (view.isTall) decorate(c, i, left - 36 * unit, y, unit * 0.9, true);
      else {
        for (let x = left - 95 * unit, n = 0; x > -40 * unit; x -= 95 * unit, n++) decorate(c, i + n * 3, x, y, unit);
        for (let x = right + 118 * unit, n = 1; x < w + 40 * unit; x += 95 * unit, n++) decorate(c, i + n * 4, x, y, unit);
      }
      c.restore();
      // The floor, and its number next to the lift
      c.fillStyle = INK;
      c.fillRect(0, y, w, 7);
      c.fillStyle = BRASS;
      c.fillRect(0, y + 2, w, 2);
      const size = Math.min(20 * unit, left * 0.36);
      const plate = left - Math.max(17 * unit, size * 0.72 + 3);
      c.beginPath();
      c.arc(plate, top + 20 * unit, size * 0.72, 0, Math.PI * 2);
      c.fillStyle = PAPER;
      c.fill();
      c.lineWidth = 2.5;
      c.strokeStyle = INK;
      c.stroke();
      c.fillStyle = INK;
      c.font = `800 ${size}px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(String(i), plate, top + 20.5 * unit);
    });
    // The roof
    const roof = ground(3);
    c.fillStyle = INK;
    c.fillRect(0, roof - 9, w, 12);
    c.fillStyle = BRASS;
    c.fillRect(0, roof - 6, w, 3);
    c.fillStyle = '#4a2c3a';
    for (const [x, wide2, high] of [[w * 0.06, 26, 34], [w * 0.9, 34, 24]]) box(c, x, roof - 9 - high * unit, wide2 * unit, high * unit, 2, '#5b3646', 3);
    // The shaft
    const shaft = c.createLinearGradient(left, 0, right, 0);
    shaft.addColorStop(0, '#1b1420');
    shaft.addColorStop(0.5, '#3a2c3f');
    shaft.addColorStop(1, '#1b1420');
    c.fillStyle = shaft;
    c.fillRect(left, ground(3) - 9, right - left, ground(0) - ground(3) + 16);
    c.fillStyle = '#ffffff12';
    for (let y = ground(3); y < ground(0); y += floor / 8) c.fillRect(left, y, right - left, 2);
    c.fillStyle = INK;
    for (const x of [left - 3, right - 3]) c.fillRect(x, ground(3) - 9, 6, ground(0) - ground(3) + 16);
    c.fillStyle = '#241824';
    c.fillRect(0, ground(0) + 7, w, h);
  }
  function decorate(c, kind, x, y, u, isSmall) {
    c.lineJoin = 'round';
    const b = (dx, dy, bw, bh, r, fill) => box(c, x + dx * u, y - dy * u, bw * u, bh * u, r * u, fill, 2.4);
    if (isSmall) kind = [0, 6, 0][kind];
    switch (kind % 7) {
      case 0: // a plant that heard everything
        c.strokeStyle = INK;
        for (const [turn, colour] of [[-0.8, '#4f9a55'], [0.8, '#4f9a55'], [-0.35, '#67b56a'], [0.4, '#67b56a'], [0, '#7cc97a']]) {
          c.save();
          c.translate(x, y - 18 * u);
          c.rotate(turn);
          c.beginPath();
          c.ellipse(0, -18 * u, 5 * u, 18 * u, 0, 0, Math.PI * 2);
          c.fillStyle = colour;
          c.fill();
          c.lineWidth = 2;
          c.stroke();
          c.restore();
        }
        b(-9, 20, 18, 20, 3, '#c65f48');
        break;
      case 1: // drawers
        b(-15, 52, 30, 52, 2, '#8fa3ad');
        for (let i = 0; i < 3; i++) { b(-12, 49 - i * 16, 24, 13, 1, '#b9c7cd'); b(-4, 44 - i * 16, 8, 3, 1, INK); }
        break;
      case 2: { // a window with the evening
        b(-22, 84, 44, 46, 3, '#2b2a5c');
        c.fillStyle = '#f29a6a';
        c.fillRect(x - 20 * u, y - 58 * u, 40 * u, 18 * u);
        c.fillStyle = '#fff6d6';
        c.beginPath();
        c.arc(x + 9 * u, y - 72 * u, 5 * u, 0, Math.PI * 2);
        c.fill();
        b(-1, 84, 2, 46, 0, PAPER);
        break;
      }
      case 3: // a sofa nobody sits on
        b(-26, 34, 52, 24, 6, '#7a2636');
        b(-30, 24, 60, 18, 5, '#94354a');
        break;
      case 4: // the clock
        c.beginPath();
        c.arc(x, y - 64 * u, 13 * u, 0, Math.PI * 2);
        c.fillStyle = PAPER;
        c.fill();
        c.lineWidth = 3;
        c.strokeStyle = INK;
        c.stroke();
        c.beginPath();
        c.moveTo(x, y - 73 * u);
        c.lineTo(x, y - 64 * u);
        c.lineTo(x + 6 * u, y - 60 * u);
        c.stroke();
        break;
      case 5: // a painting of a lift
        b(-20, 86, 40, 46, 2, '#8a5a2b');
        b(-16, 82, 32, 38, 1, '#c9dfe0');
        b(-9, 72, 18, 28, 1, '#7a2636');
        b(-1, 72, 2, 28, 0, INK);
        break;
      default: // an umbrella stand
        c.strokeStyle = INK;
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(x - 3 * u, y - 10 * u);
        c.lineTo(x + 3 * u, y - 44 * u);
        c.arc(x + 7 * u, y - 44 * u, 4 * u, Math.PI, 0);
        c.stroke();
        b(-8, 22, 16, 22, 2, '#3f7fae');
    }
  }

  // ---------- people: 100 high, with the feet at 0,0 ----------
  const shape = (draw, fill, line = 2.6) => {
    ctx.beginPath();
    draw();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (line) { ctx.lineWidth = line; ctx.strokeStyle = INK; ctx.stroke(); }
  };
  const circle = (x, y, r, fill, line) => shape(() => ctx.arc(x, y, r, 0, Math.PI * 2), fill, line);
  const block = (x, y, w, h, r, fill, line) => shape(() => ctx.roundRect(x, y, w, h, r), fill, line);
  const path = (points, fill, line) => shape(() => { points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); }, fill, line);
  const limb = (x, y, x2, y2, colour) => {
    for (const [wide, fill] of [[9, INK], [5, colour]]) {
      ctx.lineCap = 'round';
      ctx.lineWidth = wide;
      ctx.strokeStyle = fill;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo((x + x2) / 2 + (x2 > x ? 3 : -3), (y + y2) / 2 + 3, x2, y2);
      ctx.stroke();
    }
  };

  // body: colour of the clothes. hat: on the head (0,0 is the middle of the head). hold: in the hands
  const LOOKS = {
    office: { hat: (one) => hair(one), hold: () => { limb(-13, -52, -3, -44, null); block(-6, -52, 9, 14, 2, '#3a3350'); block(-4, -50, 5, 9, 1, '#a7dbe8', 0); } },
    chatter: { body: '#d1568a', hat: (one) => { circle(0, -19, 8, one.hair); hair(one); }, hold: () => block(9, -38, 16, 13, 4, '#7a2636') },
    starer: { body: '#4d5566', hat: () => { block(-19, -14, 38, 5, 2.5, '#2f2b38'); shape(() => ctx.arc(0, -13, 13, Math.PI, 0), '#2f2b38'); }, face: () => { for (const x of [-7, 7]) circle(x, -1, 7.5, null, 2); }, hold: () => { block(9, -30, 20, 14, 2, '#8a5a2b'); block(15, -33, 8, 4, 2, null); } },
    soup: { body: '#f7f3ea', hat: () => { for (const [x, y] of [[-8, -20], [8, -20], [0, -24]]) circle(x, y, 8, '#fffdf6'); block(-12, -19, 24, 8, 2, '#fffdf6'); ctx.fillStyle = '#fffdf6'; ctx.fillRect(-9, -24, 18, 9); }, hold: soup },
    fish: { body: '#efc52f', hat: () => { shape(() => { ctx.arc(0, -7, 16, Math.PI, 0); ctx.lineTo(24, -4); ctx.lineTo(-20, -4); ctx.closePath(); }, '#efc52f'); }, hold: fish },
    child: { size: 0.66, body: '#4a9fd8', hat: () => { shape(() => ctx.arc(0, -5, 17, Math.PI, 0), '#e2574c'); block(0, -8, 25, 5, 2.5, '#b93d35'); }, hold: () => { ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(15, -44); ctx.lineTo(22, -64); ctx.stroke(); circle(23, -69, 8, '#f08ab8', 2); circle(23, -69, 3.5, '#fff', 0); } },
    dog: { body: '#5c9a57', hat: (one) => hair(one, true), hold: dog },
    sleeper: { body: '#7f8fc9', hat: () => { path([[-17, -8], [17, -8], [24, -30], [31, -12]], '#a9b6e6'); block(-18, -11, 36, 6, 3, '#fff'); circle(31, -10, 4.5, '#fff', 2); } },
    mover: { body: '#c65f48', hat: () => { shape(() => ctx.arc(0, -6, 17, Math.PI, 0), '#d9c9a0'); block(-20, -9, 40, 4, 2, '#d9c9a0'); }, hold: () => { block(-19, -56, 38, 32, 2, '#c99a5e'); ctx.fillStyle = '#a87a42'; ctx.fillRect(-3, -55, 6, 30); ctx.fillStyle = INK; ctx.font = `800 9px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(say(['VEREN', 'FEATHERS']).slice(0, 8), 0, -34, 34); } },
    maestro: { body: '#22202c', hat: () => { for (const [x, y] of [[-17, -4], [17, -4], [-13, -14], [13, -14], [0, -17]]) circle(x, y, 7, '#f2f0ea', 2); }, hold: () => { path([[0, -56], [-6, -60], [-6, -52]], '#fff', 1.5); path([[0, -56], [6, -60], [6, -52]], '#fff', 1.5); const beat = Math.sin(g.beat * Math.PI) * 12; limb(13, -52, 22, -62 + beat * 0.4, '#22202c'); ctx.lineWidth = 2.4; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(22, -62 + beat * 0.4); ctx.lineTo(33 + beat * 0.2, -80 + beat); ctx.stroke(); } },
    boss: { body: '#5a4a7a', hat: () => { block(-13, -40, 26, 28, 2, '#2c2536'); block(-20, -15, 40, 5, 2, '#2c2536'); ctx.fillStyle = '#e2574c'; ctx.fillRect(-12, -21, 24, 5); }, face: () => { path([[0, 7], [-13, 12], [-4, 4], [4, 4], [13, 12]], '#6b5648', 2); circle(7, -1, 7.5, null, 2); } },
  };
  function hair(one, isLong) {
    shape(() => { ctx.arc(0, -3, 18, Math.PI * 1.02, -0.02); ctx.quadraticCurveTo(4, -14, -17, -2); ctx.closePath(); }, one.hair);
    if (isLong) for (const x of [-20, 13]) block(x, -6, 7, 22, 3.5, one.hair);
  }
  function soup(one) { // the soup shows how hard you pull
    const lean = clamp(g.push * 2.2, -7, 7) * (g.wet > 0 ? 0.3 : 1);
    const isEmpty = one.spilled >= BOWL;
    if (!isEmpty) path([[-14, -52 - lean], [14, -52 + lean], [12, -43], [-12, -43]], '#e2574c', 2);
    shape(() => { ctx.arc(0, -49, 15, 0, Math.PI); ctx.closePath(); }, '#8fd0dc');
    if (g.wet > 0 || isEmpty) return;
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#ffffffaa';
    for (const x of [-5, 5]) { ctx.beginPath(); ctx.moveTo(x, -60); ctx.quadraticCurveTo(x + Math.sin(clock * 3 + x) * 4, -65, x, -70); ctx.stroke(); }
  }
  function fish() {
    ctx.save();
    ctx.translate(6, -40);
    ctx.rotate(-0.3);
    path([[14, 0], [25, -8], [25, 8]], '#7fa9bd', 2);
    shape(() => ctx.ellipse(0, 0, 18, 8, 0, 0, Math.PI * 2), '#a5cbd8', 2.4);
    circle(-10, -2, 2.6, '#fff', 1.4);
    ctx.restore();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#6da544';
    for (const x of [-14, 2, 18]) {
      const up = ((clock * 0.5 + x * 0.07) % 1) * 14;
      ctx.beginPath();
      ctx.moveTo(x, -54 - up);
      ctx.bezierCurveTo(x + 6, -58 - up, x - 6, -62 - up, x, -67 - up);
      ctx.stroke();
    }
  }
  function dog() {
    const wag = isCalm ? 0 : Math.sin(clock * 12) * 5;
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#e2574c';
    ctx.beginPath();
    ctx.moveTo(13, -40);
    ctx.quadraticCurveTo(22, -20, 25, -18);
    ctx.stroke();
    limb(15, -10, 10 - wag * 0.3, -19 + wag * 0.3, '#c98a3a');
    block(12, -14, 20, 11, 5, '#c98a3a');
    for (const x of [14, 26]) block(x, -6, 5, 7, 1.5, '#c98a3a', 2);
    circle(33, -19, 8, '#c98a3a');
    shape(() => ctx.ellipse(28, -20, 3.4, 7, 0.3, 0, Math.PI * 2), '#8a5a2b', 2);
    circle(35, -21, 1.7, INK, 0);
    circle(40, -18, 2, INK, 0);
  }

  let clock = 0; // seconds, for things that only move for the eye
  // eyes: where the eyes go, x and y from -1 to 1
  function drawPerson(one, x, y, size) {
    const look = LOOKS[one.type];
    const isAsleep = one.type === 'sleeper' && !one.isWalking;
    const s = (size / 100) * (look.size || 1);
    const inLift = one.floor === null;
    const isTalking = inLift && g.talkTime > 0;
    const swing = one.isWalking ? Math.sin(one.step) : 0;
    const squash = inLift && !isCalm ? clamp(g.push * 0.012, -0.05, 0.05) : 0;
    const hop = one.hop > 0 ? Math.max(0, Math.sin((one.hop / 0.55) * Math.PI)) * 16 : 0;
    const body = look.body || one.shirt;
    ctx.save();
    ctx.translate(x, y - hop * s);
    ctx.scale(s * (1 + squash), s * (1 - squash));
    ctx.lineJoin = 'round';
    for (const side of [-1, 1]) {
      block(side * 7 - 4.5 + swing * side * 3, -24, 9, 22, 2, '#3b3346');
      block(side * 7 - 5 + side * 1.5 + swing * side * 3, -6, 12, 6, 3, '#231b22');
    }
    limb(-13, -52, -18, -31, body);
    limb(13, -52, 18, -31, body);
    block(-15, -62, 30, 42, 9, body);
    if (look.hold) look.hold(one);

    // The head goes up before they really look
    const up = inLift && !isTalking ? { away: 0, warn: 0.55, look: 1 }[one.look] : 0;
    one.up = (one.up ?? 0) + (up - (one.up ?? 0)) * 0.22;
    const toDial = inLift ? clamp(-one.x * 1.6, -1, 1) : 0.7;
    const eyes = isTalking ? { x: 1, y: -0.1 } : one.up > 0.3 ? { x: toDial * one.up, y: -one.up } : inLift && has('dog') && one.type !== 'dog' ? { x: Math.sign(dogX() - one.x), y: 0.9 } : { x: inLift ? Math.sin(one.step + clock * 0.4) * 0.6 : 0.9, y: inLift ? 0.75 : 0 };
    ctx.translate(toDial * one.up * 2, -78 - one.up * 2.5);
    ctx.rotate(isAsleep ? 0.3 + Math.sin(clock * 1.5) * 0.04 : -toDial * one.up * 0.12);
    circle(0, 0, 17.5, one.skin);
    if (isAsleep) {
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = INK;
      for (const ex of [-7, 7]) { ctx.beginPath(); ctx.arc(ex, -2, 4, 0.2, Math.PI - 0.2); ctx.stroke(); }
    } else {
      for (const ex of [-7, 7]) {
        circle(ex, -1.5, 6, '#fff', 2);
        circle(ex + eyes.x * 2.8, -1.5 + eyes.y * 2.9, 2.7, INK, 0);
      }
      if (one.puzzled > 0 || one.look === 'look') { ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-12, -11); ctx.lineTo(-4, -13); ctx.moveTo(4, -12); ctx.lineTo(12, -10); ctx.stroke(); }
    }
    look.face?.(one);
    if (one.type !== 'boss') {
      const isOpen = one.puzzled > 0 || one.hop > 0 || (one.type === 'chatter' && inLift && Math.sin(clock * 11) > 0);
      const isGlad = g.phase === 'finale' && inLift;
      ctx.lineWidth = 2.2;
      if (isOpen) shape(() => ctx.ellipse(0, 9, 3.4, 3.8, 0, 0, Math.PI * 2), '#7a2636', 2);
      else { ctx.beginPath(); if (isGlad) ctx.arc(0, 5, 6, 0.3, Math.PI - 0.3); else { ctx.moveTo(-4, 9); ctx.lineTo(4, 9 + g.silence * 2); } ctx.stroke(); }
    }
    look.hat?.(one);
    if (inLift && g.silence > 0.65 && !isAsleep) shape(() => { ctx.moveTo(16, -14); ctx.quadraticCurveTo(22, -5, 16, -4); ctx.quadraticCurveTo(10, -5, 16, -14); }, '#9fdcf2', 1.8);
    ctx.fillStyle = PAPER;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.textAlign = 'center';
    ctx.font = `800 20px ${FONT}`;
    const sign = one.puzzled > 0 ? '?' : isAsleep && Math.sin(clock * 1.5) > 0 ? 'z' : one.type === 'chatter' && inLift && g.phase === 'ride' ? 'bla' : '';
    if (sign === 'bla') ctx.font = `800 11px ${FONT}`;
    if (sign) { ctx.strokeText(sign, 21, -20); ctx.fillText(sign, 21, -20); }
    ctx.restore();
  }
  const dogX = () => g.people.find((one) => one.type === 'dog').x + 0.2;

  function drawWim(x, y, size, handX, handY) {
    const s = size / 100;
    const isCrying = g.phase === 'finale' && g.phaseTime > 3 && g.phaseTime < 7;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.lineJoin = 'round';
    for (const side of [-1, 1]) {
      block(side * 6 - 4.5, -26, 9, 24, 2, '#5b1a28');
      block(side * 6 - 6, -6, 12, 6, 3, '#231b22');
    }
    limb(-12, -52, -16, -34, '#94233b');
    block(-14, -64, 28, 42, 7, '#94233b');
    ctx.fillStyle = BRASS;
    for (let i = 0; i < 3; i++) for (const bx of [-5, 5]) { ctx.beginPath(); ctx.arc(bx, -55 + i * 9, 2, 0, Math.PI * 2); ctx.fill(); }
    limb(12, -54, (handX - x) / s, (handY - y) / s, '#94233b');
    circle((handX - x) / s, (handY - y) / s, 4.5, '#fff', 2);
    ctx.translate(0, -80);
    circle(0, 0, 16.5, '#f0bd98');
    for (const side of [-1, 1]) circle(side * 15, 0, 4, '#e8e4dc', 2);
    const nervous = lookers().length ? -1 : 0;
    for (const ex of [-6, 6]) {
      if (isCrying) { ctx.lineWidth = 2.4; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(ex, 0, 4, Math.PI + 0.2, -0.2); ctx.stroke(); circle(ex, 5 + ((clock * 16) % 14), 2.4, '#9fdcf2', 1.5); } else {
        circle(ex, -1, 5, '#fff', 2);
        circle(ex + (nervous || Math.sin(clock * 0.7)) * 2.2, -1 + (nervous ? -1 : 0.5), 2.4, INK, 0);
      }
    }
    shape(() => { ctx.moveTo(0, 5); ctx.quadraticCurveTo(-7, 3, -13, 9); ctx.quadraticCurveTo(-5, 13, 0, 8); ctx.quadraticCurveTo(5, 13, 13, 9); ctx.quadraticCurveTo(7, 3, 0, 5); }, '#f2f0ea', 2);
    block(-15, -25, 30, 13, 3, '#94233b');
    ctx.fillStyle = BRASS;
    ctx.fillRect(-13, -15, 26, 3);
    block(-17, -13, 34, 5, 2.5, '#2c1a22');
    ctx.restore();
  }

  function eye(x, y, r, isOpen, colour) {
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1.8, r * 0.2);
    ctx.strokeStyle = colour;
    ctx.beginPath();
    if (isOpen) {
      ctx.moveTo(x - r, y);
      ctx.quadraticCurveTo(x, y - r * 1.2, x + r, y);
      ctx.quadraticCurveTo(x, y + r * 1.2, x - r, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, r * 0.32, 0, Math.PI * 2);
      ctx.fillStyle = colour;
      ctx.fill();
    } else {
      ctx.moveTo(x - r, y - r * 0.1);
      ctx.quadraticCurveTo(x, y + r * 0.9, x + r, y - r * 0.1);
      for (const [a, b] of [[-0.5, -0.8], [0, 0], [0.5, 0.8]]) { ctx.moveTo(x + a * r, y + r * (0.42 - Math.abs(a) * 0.25)); ctx.lineTo(x + b * r * 0.9, y + r * (0.85 - Math.abs(a) * 0.4)); }
      ctx.stroke();
    }
  }
  // 0: nobody looks, 1: somebody is about to, 2: somebody looks
  function danger() {
    if (g.phase !== 'ride' || g.talkTime > 0) return 0;
    return g.people.some((one) => one.look === 'look') ? 2 : g.people.some((one) => one.look === 'warn') ? 1 : 0;
  }
  const LIGHTS = ['#5fbf7f', '#f0a030', '#e2443a'];

  function drawCabin() {
    const { middle, wide, floor } = view;
    const y = ground(g.pos);
    const high = floor * 0.93;
    const u = floor / 100;
    const left = middle - wide / 2;
    const shake = isCalm ? 0 : Math.sin(clock * 60) * g.isTired * 2.5;
    ctx.save();
    ctx.translate(shake, 0);
    // The cables, and the weight that goes the other way
    ctx.fillStyle = '#8c7f8a';
    for (const x of [-6, 4]) ctx.fillRect(middle + x, ground(4.6), 2, y - high - ground(4.6));
    // The room
    box(ctx, left, y - high, wide, high + 6, 7 * u, '#7c3a2c', 3.5);
    box(ctx, left + 4 * u, y - high + 5 * u, wide - 8 * u, high - 5 * u, 4 * u, '#f7dfae', 2.5);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(left + 4 * u, y - high + 5 * u, wide - 8 * u, high - 5 * u, 4 * u);
    ctx.clip();
    const panel = wide / 5;
    ctx.fillStyle = '#edcd92';
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.roundRect(left + panel * i + 5 * u, y - high + 26 * u, panel - 8 * u, high - 60 * u, 3 * u); ctx.fill(); }
    ctx.fillStyle = '#b5623f';
    ctx.fillRect(left, y - 30 * u, wide, 30 * u);
    ctx.fillStyle = '#7a2636';
    ctx.fillRect(left, y - 4 * u, wide, 8 * u);
    ctx.fillStyle = BRASS;
    ctx.fillRect(left, y - 33 * u, wide, 3 * u);
    const glow = ctx.createRadialGradient(middle, y - high, 0, middle, y - high, high);
    glow.addColorStop(0, '#fffbe0cc');
    glow.addColorStop(1, '#fffbe000');
    ctx.fillStyle = glow;
    ctx.fillRect(left, y - high, wide, high);
    ctx.restore();

    // The dial with the numbers, above everybody
    const level = danger();
    const dial = { x: middle, y: y - high + 13 * u, w: Math.min(74 * u, wide * 0.44), h: 17 * u };
    box(ctx, dial.x - dial.w / 2 - 3.5 * u, dial.y - dial.h / 2 - 3.5 * u, dial.w + 7 * u, dial.h + 7 * u, 8 * u, LIGHTS[level], 2.5);
    box(ctx, dial.x - dial.w / 2, dial.y - dial.h / 2, dial.w, dial.h, 5 * u, '#241824', 2);
    const at = (pos) => dial.x + (pos - 1) * dial.w * 0.35;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${12.5 * u}px ${FONT}`;
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = Math.abs(g.pos - i) < 0.25 ? '#ffe08a' : i === 1 && g.call > 0 ? '#ff8a70' : '#8c7a80';
      ctx.fillText(String(i), at(i), dial.y + u * 0.5);
    }
    ctx.fillStyle = '#ff6a55';
    ctx.beginPath();
    const needle = at(Math.min(g.pos, 2.35));
    ctx.moveTo(needle, dial.y + dial.h * 0.2);
    ctx.lineTo(needle - 3.2 * u, dial.y + dial.h * 0.5);
    ctx.lineTo(needle + 3.2 * u, dial.y + dial.h * 0.5);
    ctx.fill();
    ctx.textBaseline = 'alphabetic';

    // The passengers, with a line from their eyes to the numbers
    const size = floor * 0.61;
    const place = (one) => middle + one.x * floor;
    const inside = [...g.people].sort((a, b) => (a.type === 'child') - (b.type === 'child'));
    for (const one of inside) drawPerson(one, place(one), y, size);
    const lever = { x: left + wide - 8 * u, y: y - 40 * u - g.lever * 11 * u };
    box(ctx, lever.x - 3 * u, y - 60 * u, 6 * u, 40 * u, 3 * u, '#8a5a2b', 2);
    drawWim(left + wide - 24 * u, y, size * 1.02, lever.x, lever.y);
    if (level === 2) {
      ctx.setLineDash([5, 5]);
      ctx.lineDashOffset = isCalm ? 0 : -clock * 24;
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = LIGHTS[2];
      for (const one of lookers()) {
        ctx.beginPath();
        ctx.moveTo(place(one), y - size * (one.type === 'child' ? 0.6 : 0.88));
        ctx.lineTo(dial.x + clamp(place(one) - dial.x, -dial.w * 0.3, dial.w * 0.3), dial.y + dial.h / 2 + 3 * u);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    drawSilence(left + 4 * u, y, wide - 8 * u, high - 5 * u, u);
    // The gate on the left: open at a floor
    const open = g.phase === 'doors' ? clamp(Math.min(g.phaseTime / 0.3, (1.8 - g.phaseTime) / 0.3), 0, 1) : 0;
    const gate = (high - 6 * u) * (1 - open * 0.92);
    box(ctx, left - 2 * u, y - high + 5 * u, 7 * u, gate, 2 * u, BRASS, 2.5);
    ctx.restore();
  }

  // The silence is a fog that fills the lift
  function drawSilence(x, y, w, h, u) {
    const high = g.shown * h;
    if (high < 2) return;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y - h, w, h + 2, 4 * u);
    ctx.clip();
    const top = y - high;
    const steps = 9;
    ctx.beginPath();
    ctx.moveTo(x, y + 4);
    ctx.lineTo(x, top);
    for (let i = 0; i < steps; i++) {
      const lift = (3 + Math.sin(i * 2.1 + (isCalm ? 0 : clock * 1.3)) * 2) * u;
      ctx.quadraticCurveTo(x + (w * (i + 0.5)) / steps, top - lift * 2, x + (w * (i + 1)) / steps, top);
    }
    ctx.lineTo(x + w, y + 4);
    ctx.closePath();
    ctx.fillStyle = 'rgb(118 128 166 / 0.6)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#e6e9f7';
    ctx.stroke();
    ctx.fillStyle = '#e6e9f7';
    for (let i = 0; i < 5; i++) { // three dots, now and then
      const dy = ((i * 0.37 + (isCalm ? 0 : clock * 0.05)) % 1) * (high - 8 * u);
      const dx = x + w * (0.12 + ((i * 0.41) % 0.8));
      if (high > 16 * u) for (let n = 0; n < 3; n++) { ctx.beginPath(); ctx.arc(dx + n * 6 * u, y - 5 * u - dy, 1.7 * u, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
  }

  function drawStaff() {
    let { x, y, w, h } = view.staff;
    if ($('game').dataset.screen === 'title') { // next to the words
      const from = view.middle - view.wide / 2 + 4;
      w -= from - x;
      x = from;
    }
    const isEnd = g.phase === 'finale';
    const number = isEnd ? LINES - 1 : g.line % LINES;
    const beatNow = isEnd ? LINE : g.beat;
    const line = g.tune.lines[number];
    box(ctx, x, y, w, h, 8, PAPER, 3);
    const pad = h * 0.1;
    const head = clamp(h * 0.19, 13, 18);
    ctx.fillStyle = INK;
    ctx.textBaseline = 'alphabetic';
    ctx.font = `700 ${head * 0.92}px ${FONT}`;
    ctx.textAlign = 'right';
    const dots = '●'.repeat(isEnd ? LINES : number) + '○'.repeat(isEnd ? 0 : LINES - number);
    const count = `${dots}  ${say(isEnd ? ['EINDE', 'THE END'] : [`regel ${number + 1} van ${LINES}`, `line ${number + 1} of ${LINES}`])}`;
    ctx.fillText(count, x + w - 10, y + head + 3);
    const room = w - 30 - ctx.measureText(count).width;
    ctx.textAlign = 'left';
    ctx.font = `italic 600 ${head * 0.92}px Georgia, serif`;
    ctx.fillText(say(g.tune.name) + (g.line - (isEnd ? 1 : 0) >= LINES ? say([' (toegift)', ' (encore)']) : ''), x + 10, y + head + 3, room);
    // Five lines, with E at the bottom
    const top = y + head + 10 + pad;
    const gap = (h - (top - y) - pad * 1.5) / 4.5;
    const from = x + 12;
    const long = w - 26;
    const at = (beat) => from + (beat / LINE) * long;
    ctx.fillStyle = '#5fbf7f55'; // here a stop is free
    ctx.fillRect(at(0), top - 3, at(SAFE) - at(0), gap * 4 + 6);
    ctx.fillStyle = '#c9b48a';
    for (let i = 0; i < 5; i++) ctx.fillRect(from, top + i * gap - 0.75, long, 1.5);
    ctx.fillStyle = '#8f7a58';
    for (let bar = 1; bar < 8; bar++) ctx.fillRect(at(bar * BAR) - 0.75, top, 1.5, gap * 4);
    ctx.fillStyle = INK;
    ctx.fillRect(at(LINE) - 5, top, 1.5, gap * 4);
    ctx.fillRect(at(LINE) - 1, top, number === LINES - 1 ? 5 : 2, gap * 4);
    const fade = g.dropped?.left || 0;
    for (const note of line.notes) {
      const nx = at(note.at) + long / LINE * 0.34;
      const isPlayed = note.at < beatNow;
      const fall = g.dropped && note.at < g.dropped.beat && !isCalm ? (1 - fade) ** 2 * h : 0;
      const jump = isPlayed && beatNow - note.at < 0.7 && !isCalm ? Math.sin(((beatNow - note.at) / 0.7) * Math.PI) * gap * 0.8 : 0;
      const ny = top + gap * 4 - (note.degree - 2) * gap * 0.5 - jump;
      const r = Math.min(gap * 0.62, long / LINE * 0.42);
      ctx.fillStyle = ctx.strokeStyle = fall ? '#e2443a' : isPlayed ? '#c2362f' : INK;
      ctx.globalAlpha = fall ? fade : 1;
      ctx.lineWidth = 1.8;
      const isUp = note.degree < 6;
      if (note.long < 3) { ctx.beginPath(); ctx.moveTo(nx + (isUp ? r : -r), ny + fall); ctx.lineTo(nx + (isUp ? r : -r), ny + fall + (isUp ? -1 : 1) * gap * 2.3); ctx.stroke(); }
      ctx.beginPath();
      ctx.ellipse(nx, ny + fall, r * 1.15, r * 0.85, -0.35, 0, Math.PI * 2);
      if (note.long >= 2) { ctx.lineWidth = 2.2; ctx.stroke(); } else ctx.fill();
      ctx.globalAlpha = 1;
    }
    // Where you are
    const now = at(clamp(beatNow, 0, LINE));
    ctx.fillStyle = '#c2362f';
    ctx.fillRect(now - 1.5, top - 6, 3, gap * 4 + 12);
    path([[now - 6, top - 10], [now + 6, top - 10], [now, top - 2]], '#c2362f', 0);
  }

  function drawLever() {
    const { x, y, h } = view.lever;
    const level = danger();
    const wide = 30;
    box(ctx, x - wide / 2, y - h / 2, wide, h, 15, '#5b2a30', 3);
    box(ctx, x - 4, y - h / 2 + 22, 8, h - 44, 4, '#241824', 0);
    for (const side of [-1, 1]) {
      const isOn = Math.sign(g.lever) === -side;
      path([[x, y + side * (h / 2 - 6)], [x - 7, y + side * (h / 2 - 16)], [x + 7, y + side * (h / 2 - 16)]], isOn ? '#ffe08a' : '#a8705a', 0);
    }
    ctx.fillStyle = BRASS;
    ctx.fillRect(x - 9, y - 1, 18, 2);
    const knob = y - g.lever * (h / 2 - 40);
    const isIdle = g.phase === 'ride' && g.lever === 0;
    const beat = isIdle && !isCalm ? Math.sin(clock * 5) * 2 : 0;
    circle(x, knob, 25 + beat, INK, 0);
    circle(x, knob, 21.5 + beat, LIGHTS[level], 0);
    if (g.talkTime > 0) { ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(x, knob, 21, -Math.PI / 2, -Math.PI / 2 + (g.talkTime / 2.5) * Math.PI * 2); ctx.stroke(); }
    eye(x, knob, 13, level > 0, INK);
  }

  // In the first rounds the lift says itself when to turn
  function drawAdvice() {
    if (!g.isGentle || g.isDemo || g.lesson || g.phase !== 'ride' || !g.lever || g.talkTime > 0 || ahead() > 0.55) return;
    const isStop = g.silence > 0.45 && g.beat < SAFE - 1;
    const words = isStop ? ['Stop maar even', 'Good time to stop'] : danger() === 2 ? ['Wacht...', 'Wait...'] : ['Keer om!', 'Turn back!'];
    const { floor, middle, wide } = view;
    const y = g.direction > 0 ? ground(g.pos) + floor * 0.26 : ground(g.pos) - floor * 1.02;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `700 ${clamp(floor * 0.19, 22, 44)}px ${PIXEL}`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 8;
    ctx.strokeStyle = INK;
    ctx.fillStyle = isStop ? BRASS : LIGHTS[danger() === 2 ? 2 : 0];
    ctx.strokeText(say(words), middle, y, wide);
    ctx.fillText(say(words), middle, y, wide);
  }

  // A ring around what the lesson is about
  function drawRing() {
    const step = g.lesson && LESSON[g.lesson.step];
    if (!step?.show) return;
    const { staff, middle, wide, floor } = view;
    const y = ground(g.pos);
    const u = floor / 100;
    const dial = Math.min(74 * u, wide * 0.44);
    const [rx, ry, rw, rh] = {
      staff: [staff.x, staff.y, staff.w, staff.h],
      green: [staff.x + 6, staff.y + staff.h * 0.28, ((staff.w - 26) * SAFE) / LINE + 12, staff.h * 0.7],
      cabin: [middle - wide / 2 - 6, y - floor * 0.95, wide + 12, floor * 0.95 + 10],
      dial: [middle - dial / 2 - 6 * u, y - floor * 0.93 + 0.5 * u, dial + 12 * u, 26 * u],
    }[step.show];
    const grow = isCalm ? 2 : 2 + Math.sin(clock * 6) * 3;
    for (const [width, colour] of [[10, INK], [5, '#fff']]) {
      ctx.lineWidth = width;
      ctx.strokeStyle = colour;
      ctx.beginPath();
      ctx.roundRect(rx - grow, ry - grow, rw + grow * 2, rh + grow * 2, 10);
      ctx.stroke();
    }
  }

  function drawBubble() {
    if (!g.bubble) return;
    const { who, text, left } = g.bubble;
    const { w, floor, middle, wide, staff } = view;
    const isInside = who === 'wim' || g.people.includes(who);
    const pos = isInside ? g.pos : who.floor ?? g.pos;
    const x = who === 'wim' ? middle + wide / 2 - floor * 0.24 : middle + who.x * floor;
    const camera = Math.max(0, g.pos - 2) * floor;
    const feet = ground(pos) + camera;
    const size = clamp(floor * 0.095, 14, 19);
    ctx.font = `700 ${size}px ${FONT}`;
    ctx.textBaseline = 'alphabetic';
    const most = Math.min(w - 60, 300);
    const lines = [''];
    for (const word of say(text).split(' ')) {
      const longer = `${lines[lines.length - 1]} ${word}`.trim();
      if (ctx.measureText(longer).width > most) lines.push(word);
      else lines[lines.length - 1] = longer;
    }
    const bw = Math.max(...lines.map((one) => ctx.measureText(one).width)) + 24;
    const bh = lines.length * size * 1.25 + 14;
    const roof = feet - floor * 0.93;
    const isAbove = roof - bh - 12 > staff.y + staff.h - 4;
    const by = isAbove ? roof - bh - 12 : feet + 20;
    const bx = clamp(x - bw / 2, 6, w - bw - 6 - (view.isTall ? 0 : 0));
    const tail = clamp(x, bx + 18, bx + bw - 18);
    ctx.globalAlpha = clamp(left * 5, 0, 1);
    box(ctx, bx, by, bw, bh, 11, '#fffdf4', 3);
    const edge = isAbove ? by + bh : by;
    const sign = isAbove ? 1 : -1;
    path([[tail - 8, edge - sign * 2], [tail + 8, edge - sign * 2], [tail, edge + sign * 11]], '#fffdf4', 3);
    ctx.fillStyle = '#fffdf4';
    ctx.fillRect(tail - 6.5, edge - 3.5, 13, 4.5);
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    lines.forEach((one, i) => ctx.fillText(one, bx + bw / 2, by + 8 + size * (0.95 + i * 1.25)));
    ctx.globalAlpha = 1;
  }

  function draw() {
    const isTitle = $('game').dataset.screen === 'title';
    const { w, h, dpr, floor, middle } = view;
    const camera = Math.max(0, g.pos - 2) * floor;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(house, 0, Math.round((camera - house.extra) * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, camera * dpr);
    if (g.call > 0) { // the lamp of floor 1
      const left = middle - view.wide / 2 - 14;
      const r = Math.min(floor * 0.2, left * 0.36) * 0.72 + 4;
      const x = left - Math.max(floor * 0.17, r - 1);
      ctx.lineWidth = 5;
      ctx.strokeStyle = Math.sin(clock * 5) > 0 || isCalm ? '#ff5a45' : '#ffb09f';
      ctx.beginPath();
      ctx.arc(x, ground(1) - floor * 0.8, r, -Math.PI / 2, -Math.PI / 2 + (g.call / 13) * Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ff5a45';
      ctx.fillRect(middle - view.wide / 2 - 14, ground(1) - 1, view.wide + 28, 5);
    }
    ctx.fillStyle = BRASS;
    for (const pos of [0, 2]) for (let x = middle - view.wide / 2 - 10; x < middle + view.wide / 2 + 8; x += 16) ctx.fillRect(x, ground(pos) + 7, 8, 3);
    if (!isTitle || view.isTall) for (const one of [...g.waiting.flat(), ...g.walking]) drawPerson(one, middle + one.x * floor, ground(one.floor), floor * 0.61);
    drawCabin();
    for (const bit of g.bits) {
      const x = middle + bit.x * floor;
      const y = ground(g.pos) - bit.y * floor;
      ctx.globalAlpha = clamp(bit.left * 3, 0, 1);
      ctx.fillStyle = bit.colour;
      if (bit.sign) { ctx.font = `800 ${floor * 0.13}px ${FONT}`; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.strokeText(bit.sign, x, y); ctx.fillText(bit.sign, x, y); } else ctx.fillRect(x - 3, y - 3, 6, 6);
    }
    ctx.globalAlpha = 1;
    if (camera > 0) {
      ctx.textAlign = 'center';
      ctx.font = `700 ${clamp(view.wide * 0.098, 20, 42)}px ${PIXEL}`;
      ctx.lineWidth = 8;
      ctx.strokeStyle = INK;
      ctx.fillStyle = BRASS;
      ctx.globalAlpha = clamp((g.pos - 2.6) * 4, 0, 1);
      const words = say(['De derde verdieping!', 'The third floor!']);
      ctx.strokeText(words, middle, ground(1.35));
      ctx.fillText(words, middle, ground(1.35));
      ctx.globalAlpha = 1;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // On the title screen of a phone the words are where the sheet music is
    if (!isTitle || !view.isTall) drawStaff();
    if (!isTitle) drawLever();
    drawAdvice();
    drawBubble();
    if (!isTitle) drawRing();
  }

  // ---------- words and buttons ----------
  function showHud() {
    if (g.isDemo) return;
    $('day').innerHTML = both(DAYS[g.day].name);
    $('bars').textContent = g.bars;
    $('talks').innerHTML = Array.from({ length: TALKS }, (_, i) => `<b class="${i < g.talks ? 'is-full' : ''}"></b>`).join('');
    $('talk').disabled = g.talks < 1;
  }
  function go(screen) {
    $('game').dataset.screen = screen;
    if (screen !== 'title') return;
    const { best, days } = saved();
    $('record').innerHTML = best ? both([`Record: ${best} maten. Einde gehoord: ${days.length} van de 7 dagen`, `Record: ${best} bars. Heard the end: ${days.length} of 7 days`]) : both(['Einde gehoord: nog nooit', 'Heard the end: never']);
  }
  function begin(isLesson = false) {
    keys.clear();
    reset(false, isLesson);
    measure();
    showHud();
    showLesson();
    $('talk').hidden = isLesson;
    go('play');
  }
  function start() {
    wake();
    begin(!saved().isTaught);
  }
  function finish() {
    const { best, rounds } = saved();
    const isRecord = g.bars > best;
    save({ best: Math.max(best, g.bars), rounds: rounds + 1 });
    $('over-title').innerHTML = both(g.heard ? ['Het hele liedje!', 'The whole tune!'] : ['Iedereen neemt de trap', 'Everybody takes the stairs']);
    $('verdict').innerHTML = both(VERDICTS.findLast(([bars]) => g.bars >= bars).slice(1));
    $('score').textContent = g.bars;
    // What would have helped the most
    const line = (g.line % LINES) + 1;
    const tip = g.caught > 2 ? ['Tip: is het oog open en rood? Wacht dan met keren.', 'Tip: is the eye open and red? Then wait before you turn.']
      : g.resets > 1 ? ['Tip: je kwam vaak aan. Keer eerder om, dan loopt de regel door.', 'Tip: you arrived a lot. Turn back sooner, so the line goes on.']
        : ['Tip: kom af en toe aan in het groene stukje. Dan zakt de stilte.', 'Tip: arrive in the green part now and then. That lets the silence out.'];
    $('tip').innerHTML = both(g.heard ? tip : [`De stilte raakte het plafond in regel ${line} van ${LINES}. ${tip[0]}`, `The silence reached the ceiling in line ${line} of ${LINES}. ${tip[1]}`]);
    const unit = g.bars === 1 ? ['maat', 'bar'] : ['maten', 'bars'];
    $('score-unit').innerHTML = both(isRecord ? [`${unit[0]}, een record!`, `${unit[1]}, a record!`] : [`${unit[0]} (record: ${best})`, `${unit[1]} (record: ${best})`]);
    const rows = [
      [['Ongemerkt gekeerd', 'Unnoticed turns'], g.unseen],
      [['Langste reeks', 'Longest streak'], g.longest],
      [['Betrapt', 'Caught'], g.caught],
      [g.spills ? ['Soep gemorst', 'Soup spilled'] : ['Keer gestopt', 'Stops'], g.spills || g.stops],
    ];
    $('stats').innerHTML = rows.map(([name, value]) => `<dt>${both(name)}</dt><dd>${value}</dd>`).join('');
    go('over');
    // Not right away, because you are probably still pressing
    setTimeout(() => $('game').dataset.screen === 'over' && $('again').focus({ preventScroll: true }), 700);
  }
  function pause() {
    if ($('game').dataset.screen !== 'play') return;
    keys.clear();
    drag = null;
    go('paused');
    $('continue').focus({ preventScroll: true });
  }
  function resume() {
    wake();
    last = performance.now();
    go('play');
    document.activeElement?.blur();
  }
  function mute() {
    isMuted = !isMuted;
    save({ isMuted });
    wake();
    if (sound) sound.out.gain.value = isMuted ? 0 : 0.5;
    $('sound').setAttribute('aria-pressed', String(isMuted));
  }
  const isPlaying = () => $('game').dataset.screen === 'play';

  // A tap turns the lift around, a drag moves the lever
  let drag = null;
  canvas.addEventListener('pointerdown', (event) => {
    if (!isPlaying() || drag || event.button > 0) return;
    wake();
    try { canvas.setPointerCapture(event.pointerId); } catch { /* a pointer that is gone already */ }
    const isLever = Math.abs(event.clientX - view.lever.x) < 34 && Math.abs(event.clientY - view.lever.y) < view.lever.h / 2 + 10;
    drag = { id: event.pointerId, y: event.clientY, lever: g.lever, isLever, isMoved: false, at: performance.now() };
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!drag || drag.id !== event.pointerId || !isPlaying() || g.lesson || g.phase === 'finale' || g.phase === 'lost') return;
    const moved = drag.y - event.clientY;
    if (!drag.isMoved && Math.abs(moved) < 9) return;
    if (!drag.isMoved) Object.assign(drag, { isMoved: true, y: event.clientY, lever: g.lever });
    const reach = view.lever.h / 2 - 40;
    const lever = drag.isLever ? (view.lever.y - event.clientY) / reach : drag.lever + (drag.y - event.clientY) / Math.min(90, reach);
    g.lever = Math.abs(lever) < 0.08 ? 0 : clamp(lever, -1, 1);
  });
  canvas.addEventListener('pointerup', (event) => {
    if (drag?.id !== event.pointerId) return;
    if (!drag.isMoved && isPlaying()) turnAround();
    drag = null;
  });
  canvas.addEventListener('pointercancel', () => { drag = null; });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  const keys = new Set();
  const UP = ['ArrowUp', 'KeyW'];
  const DOWN = ['ArrowDown', 'KeyS'];
  addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.code === 'Escape' || event.code === 'KeyP') {
      if (event.repeat) return;
      if (isPlaying()) pause();
      else if ($('game').dataset.screen === 'paused') resume();
      return;
    }
    if (event.code === 'KeyM' && !event.repeat) { mute(); return; }
    if (!isPlaying() || event.target.closest?.('button, a')) return;
    if ([...UP, ...DOWN, 'Space', 'Enter'].includes(event.code)) event.preventDefault();
    keys.add(event.code);
    if (event.repeat) return;
    wake();
    if (event.code === 'Space' || (g.lesson && [...UP, ...DOWN].includes(event.code))) turnAround();
    if (event.code === 'Enter') talk();
  });
  addEventListener('keyup', (event) => keys.delete(event.code));
  addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => document.hidden && pause());
  addEventListener('resize', measure);
  function steer(dt) {
    const push = UP.some((key) => keys.has(key)) - DOWN.some((key) => keys.has(key));
    if (push && !g.lesson && g.phase !== 'finale' && g.phase !== 'lost') g.lever = clamp(g.lever + push * dt * 2.6, -1, 1);
  }

  $('start').addEventListener('click', start);
  $('again').addEventListener('click', start);
  $('teach').addEventListener('click', () => { wake(); begin(true); });
  $('lesson-next').addEventListener('click', () => { wake(); if (g.lesson) nextStep(); $('lesson-next').blur(); });
  $('lesson-skip').addEventListener('click', endLesson);
  $('continue').addEventListener('click', resume);
  $('pause').addEventListener('click', pause);
  $('sound').addEventListener('click', () => { mute(); $('sound').blur(); });
  $('talk').addEventListener('click', () => { talk(); $('talk').blur(); });
  $('sound').setAttribute('aria-pressed', String(isMuted));

  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    const { screen } = $('game').dataset;
    if (screen !== 'paused') clock += dt;
    if (screen === 'play') { steer(dt); update(dt); }
    if (screen === 'title') { autopilot(0.1); update(dt); }
    $('game').classList.toggle('is-finale', g.phase === 'finale');
    draw();
  }

  reset(true);
  measure();
  go('title');
  requestAnimationFrame(frame);

  if (location.hostname === 'localhost') {
    window.liftliedjeTest = {
      get g() { return g; }, get view() { return view; }, autopilot, update, person, start, slot, draw, arrive, endOfLine, bubble, steer,
    };
  }
})();
