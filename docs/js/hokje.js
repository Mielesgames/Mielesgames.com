// The toilet cubicle next to the farm on the homepage. Now and then somebody who walks past goes in, and comes out as soon as
// somebody knocks. Player 1 (js/speler.js) can go in too, and stay as long as he likes: more and more people knock, and the queue
// outside grows. When he comes out you see that queue. js/voorbijgangers.js loads this and lends its tools.
// In the console: mieles.wc(), and mieles.wc('stank') for when it smells too bad in there (condemn).
//
// To add something: what they shout at player 1 is in SHOUTS (after so many seconds), what comes in from outside is in POST,
// and what the people in the queue say when he comes out is in WAITED. A line with an id at the end is true: what is outside then
// is in js/hokje-echt.js.
window.Hokje = function ({ walkers, road, add, say, begin, during, idle, walkTo, put, pick, size, clamp, mix, pose, dressed, isCalm, isStage }) {
  const { both, unlock } = window.Eggs;
  const el = document.querySelector('.thing[data-art="wc"]');
  if (!el || !window.Wereld) return null;
  const CHANCE = 0.4; // that somebody who walks past has to go
  const PAUSE = 40000; // milliseconds between two of them
  const MANY = 10; // people in the queue for the achievement
  const most = () => (innerWidth > 700 ? 20 : 12); // everybody in the queue is a real walker
  const picture = el.querySelector('img');
  const LOOKS = { vrij: 'wc', bezet: 'wc-bezet', open: 'wc-open' };
  for (const name of Object.values(LOOKS)) new Image().src = `/assets/Home/${name}.png`;
  let foul = null; // it smells too bad in there: { el, left (seconds) }, see condemn()
  const look = (kind) => { picture.src = `/assets/Home/${LOOKS[foul && kind === 'vrij' ? 'open' : kind]}.png`; };
  const doorX = () => { const box = el.getBoundingClientRect(); return (box.left + box.right) / 2 - road.getBoundingClientRect().left; };
  const lasts = ([nl, en]) => clamp((document.documentElement.lang === 'en' ? en : nl).length * 0.065, 1.5, 3.6);
  const smooth = (t) => t * t * (3 - 2 * t);
  const fresh = (lines, group) => lines[window.Afwisseling?.choose(lines.map((_, i) => i), { group: `wc ${group}`, must: true }) ?? 0];

  // ---------- what they say: [Dutch, English] ----------
  const NEED = [['Eindelijk. Een wc-hokje.', 'Finally. A toilet cubicle.'], ['Heel even. Echt waar.', 'Just a moment. Really.'], ['Ik had die derde limonade niet moeten nemen.', 'I should not have had that third lemonade.'], ['Zit er een hartje in de deur? Dan is het goed.', 'Is there a heart in the door? Then it is good.']];
  const KNOCKS = [['Klop klop. Is daar iemand?', 'Knock knock. Is anybody in there?'], ['Duurt het nog lang?', 'Will you be long?'], ['Ik wil niet zeuren. Maar ik ga nu zeuren.', 'I do not want to complain. But here I go.'], ['Hallo? Ik kan niet eeuwig wiebelen!', 'Hello? I cannot wobble forever!'], ['Ik tel tot tien. Heel snel.', 'I am counting to ten. Very fast.']];
  const COMING = [['Ja ja! Ik kom al!', 'Yes, yes! I am coming!'], ['Bijna klaar! Handen wassen!', 'Nearly done! Washing my hands!'], ['Sorry! Ik las de achterkant van de shampoo!', 'Sorry! I was reading the back of the shampoo!'], ['Bezet! Maar niet lang meer!', 'Occupied! But not for long!']];
  const BYES = [['Alsjeblieft. Hij is nog warm.', 'There you go. It is still warm.'], ['Het papier is bijna op. Succes.', 'There is hardly any paper left. Good luck.'], ['Zo. Ik ben een nieuw mens.', 'There. I am a new person.'], ['Twee minuten. Netjes, toch?', 'Two minutes. Quite decent, right?']];
  const RELIEF = [['Dat was het wachten waard.', 'That was worth the wait.'], ['Ik kan weer lachen.', 'I can laugh again.'], ['Volgende!', 'Next!'], ['Zo. Waar was ik ook alweer naar onderweg?', 'There. Where was I going again?']];
  const CAMP = [['Ik zet de tent maar op. Dit duurt nog wel even.', 'I will just put up the tent. This will take a while.'], ['Hamer? Haring? Mooi. Welterusten.', 'Hammer? Peg? Good. Good night.'], ['Ik heb ontbijt geboekt voor morgen.', 'I booked breakfast for tomorrow.'], ['Dit is nu camping De Lange Rij.', 'This is Long Queue Campsite now.']];
  const FIRST = [['Hé! Achteraan aansluiten!', 'Hey! Back of the queue!'], ['Jij? Nog een keer? Nee.', 'You? Again? No.'], ['Eerst wij. Daarna misschien.', 'Us first. After that, perhaps.']];
  const MINE = [['Klop klop! Ik moet ook!', 'Knock knock! I have to go too!'], ['Hallo? Er staat hier een speler!', 'Hello? There is a player out here!']];
  // At player 1: [from how many seconds, the lines]. {n} is how many people there are in the queue
  const SHOUTS = [
    [0, [['Klop klop.', 'Knock knock.'], ['Is daar iemand?', 'Is anybody in there?'], ['O, bezet. Ik wacht wel even.', 'Oh, occupied. I will wait a moment.'], ['Neem rustig de tijd hoor.', 'Take your time.']]],
    [14, [['Duurt het nog lang?', 'Will you be long?'], ['Ik zei "rustig de tijd". Dat was beleefdheid.', 'I said "take your time". I was being polite.'], ['We staan hier al met {n}!', 'There are {n} of us now!'], ['Ik hoor geen papier. Ik hoor lezen.', 'I hear no paper. I hear reading.'], ['Leef je nog?', 'Are you still alive?']]],
    [32, [['MENSEN MOETEN HIER OOK!', 'OTHER PEOPLE HAVE TO GO TOO!'], ['Ik doe het wiebeldansje al!', 'I am doing the wobble dance already!'], ['Er staat iemand op één been. Al vijf minuten!', 'Somebody is standing on one leg. For five minutes now!', 'eenbeen'], ['{n} mensen! Eén wc! Reken maar uit!', '{n} people! One toilet! Do the maths!'], ['Wie heeft er haringen? Voor de TENT!', 'Who has pegs? For the TENT!', 'tent'], ['Wat DOE je daar? Een verbouwing?', 'What are you DOING in there? Building work?'], ['Achteraan is het al bijna de volgende provincie!', 'The end of the queue is nearly in the next province!', 'provincie']]],
    [58, [['Er worden hier nummertjes uitgedeeld!', 'They are handing out numbers here!', 'nummers'], ['Iemand verkoopt broodjes aan de rij!', 'Somebody is selling sandwiches to the queue!', 'broodjes'], ['Twee mensen in de rij zijn vrienden geworden!', 'Two people in the queue became friends!', 'vrienden'], ['Achteraan zetten ze een tent op!', 'They are putting up a tent at the back!', 'tent'], ['Ik ben vergeten waarom ik hier sta!', 'I forgot why I am standing here!', 'vergeten'], ['Mijn baard is gegroeid! Ik had geen baard!', 'My beard has grown! I did not have a beard!', 'baard']]],
    [95, [['Wij vieren nu een verjaardag! In de rij!', 'We are having a birthday now! In the queue!', 'jarig'], ['De rij heeft een burgemeester gekozen!', 'The queue has elected a mayor!', 'burgemeester'], ['Er is een lied over jou! Het heeft {n} coupletten!', 'There is a song about you! It has {n} verses!', 'lied'], ['Mijn kleinkinderen nemen straks mijn plek over!', 'My grandchildren will take my place soon!', 'kleinkind'], ['Kom er NOOIT meer uit! Het is hier zo gezellig!', 'NEVER come out! It is so cosy here!', 'gezellig']]],
  ];
  const ANSWERS = [['Dat WETEN we!', 'We KNOW!'], ['Dat zei je net ook al!', 'You said that before!'], ['Ja, dat is precies het probleem!', 'Yes, that is exactly the problem!'], ['Het hele dorp weet dat inmiddels!', 'The whole village knows by now!'], ['Zet het dan op een T-shirt!', 'Put it on a T-shirt, then!']];
  // What he reads there
  const READS = [['Een tijdschrift uit 1998. "Komt het internet eraan?"', 'A magazine from 1998. "Is the internet coming?"'], ['Een kruiswoordpuzzel. Alles is al ingevuld met "wc".', 'A crossword. Somebody filled in "loo" everywhere.'], ['Op de muur staat: "Tomsom was hier. De deur ook."', 'On the wall it says: "Tomsom was here. So was the door."'], ['De achterkant van de shampoo. Spannend einde.', 'The back of the shampoo. Exciting ending.'], ['"Deze wc is voor klanten." Klanten van wat?', '"This toilet is for customers." Customers of what?'], ['Hoofdstuk 12. Nu kan ik echt niet weg.', 'Chapter 12. I really cannot leave now.']];
  // [from how many seconds, the text, the boxes to tick]. A box: [what it says, what they shout when you hand it back, what
  // somebody in the queue says about it when you come out, seconds of silence, an id of js/hokje-echt.js]
  const POST = [
    [24, ['✉️ "Leef je nog?"', '✉️ "Are you alive?"'], [
      [['ja', 'yes'], ['Hij leeft! Dan kan hij er ook UIT!', 'Alive! Then you can come OUT too!'], ['Op het briefje stond dat je leefde. Ik was blij. Heel even.', 'The note said you were alive. I was happy. Very briefly.'], 3, 'leeft'],
      [['nee', 'no'], ['Er staat "nee". In een heel levend handschrift!', 'It says "no". In very lively handwriting!'], ['Jij had "nee" aangekruist! Ik heb een toespraak geschreven!', 'You ticked "no"! I wrote a speech!'], 5, 'toespraak'],
      [['vraag het later', 'ask me later'], ['LATER? Het IS al later!', 'LATER? It IS later!'], ['Is het nu later? Ik vraag het nu.', 'Is it later now? I am asking now.'], 4, 'later'],
    ]],
    [46, ['✉️ "Bent u klaar?"', '✉️ "Are you done?"'], [
      [['ja', 'yes'], ['Hij is klaar! ...Waarom gaat de deur niet open?', 'All done! ...Why is the door not opening?'], ['"Ja", stond er. JA. Ik heb het ingelijst.', '"Yes", it said. YES. I had it framed.'], 3, 'lijst'],
      [['bijna', 'nearly'], ['Bijna! Hij zegt bijna! Stil allemaal!', 'Nearly! It says nearly! Quiet, everybody!'], ['Hoe lang is "bijna" bij jou thuis?', 'How long is "nearly" where you come from?'], 10],
      [['ik woon hier', 'I live here'], ['Hij WOONT hier! Wie heeft er een taart?', 'It is a HOUSE! Who has a cake?'], ['Welkom in de buurt. Ik ben je buurman. Van de rij.', 'Welcome to the street. I am your neighbour. From the queue.'], 4, 'bewoner'],
    ]],
    [68, ['🥪 Een boterham door het hartje. Met een briefje: "Smaakt het?"', '🥪 A sandwich through the heart. With a note: "Do you like it?"'], [
      [['heerlijk', 'delicious'], ['Hij vindt hem lekker! Niet voeren, dan blijft hij!', 'It is a hit! Stop the feeding, or that door never opens!'], ['Die boterham was mijn lunch. Graag gedaan.', 'That sandwich was my lunch. You are welcome.'], 4, 'voeren'],
      [['meer kaas', 'more cheese'], ['Meer kaas?! Het is geen RESTAURANT!', 'More cheese?! This is not a RESTAURANT!'], ['Ik heb de kaas gehaald. Drie dorpen verder.', 'I fetched the cheese. Three villages away.'], 4, 'kaas'],
      [['ik ben allergisch voor wachten', 'I am allergic to waiting'], ['WIJ OOK!', 'SO ARE WE!'], ['Allergisch voor wachten. JIJ. Ik heb er een gedicht over.', 'Allergic to waiting. YOU. I wrote a poem about it.'], 3, 'gedicht'],
    ]],
    [90, ['🎟️ Nummertje 412. "Wilt u ruilen?"', '🎟️ Number 412. "Would you like to swap?"'], [
      [['ja, met nummer 1', 'yes, for number 1'], ['Nummer 1 zit al BINNEN! Dat ben JIJ!', 'Number 1 is already INSIDE! That is YOU!'], ['Ik heb nummer 412. Van jou gekregen. Bedankt.', 'I have number 412. A present from you. Thanks.'], 4, 'n412'],
      [['nee, ik spaar ze', 'no, I collect them'], ['Hij spaart ze! Heeft iemand 413?', 'It is a collection! Does anybody have 413?'], ['Ik heb 413 voor je bewaard. Voor je verzameling.', 'I kept 413 for you. For your collection.'], 4, 'n413'],
    ]],
    [115, ['🏠 De gemeente: "Dit hokje is nu uw adres. Akkoord?"', '🏠 The council: "This cubicle is now your address. Agreed?"'], [
      [['akkoord', 'agreed'], ['Getekend! De straat heet nu Hoge Nood!', 'Signed! The street is called Urgent Need now!'], ['De krant is voor jou. Die komt hier nu elke dag.', 'The newspaper is for you. It comes here every day now.'], 4, 'adres'],
      [['alleen met een tuin', 'only with a garden'], ['Er staat een boom! TEL DIE MAAR!', 'There is a tree! THAT COUNTS!'], ['Ik heb je tuin vast geharkt.', 'I raked your garden already.'], 4, 'tuin'],
      [['ik wil een groter hokje', 'I want a bigger cubicle'], ['Wij willen gewoon EEN hokje!', 'We just want A cubicle!'], ['De verbouwing begint maandag. Ik doe de badkamer.', 'The building work starts on Monday. I am doing the bathroom.'], 4, 'verbouwing'],
    ]],
  ];
  // Player 1 with stolen things in his pockets (js/vingers.js): the first one in the queue is an officer
  const COP = [['POLITIE! DOE OPEN! ...Of bent u nog bezig?', 'POLICE! OPEN UP! ...Or are you not finished yet?'], ['Kom eruit met uw handen omhoog! Eerst wassen!', 'Come out with your hands up! Wash them first!'], ['U bent omsingeld! Door mensen die ook moeten!', 'You are surrounded! By people who have to go too!'], ['Alles wat u zegt kan tegen u gebruikt worden! Ook "bezet"!', 'Anything you say can be used against you! "Occupied" too!'], ['Ik sta hier namens de wet! En namens mijn blaas!', 'I am here for the law! And for my bladder!'], ['Achteruit, mensen! Ik ben vooraan! Dit is een politierij!', 'Stand back, people! I am first! This is a police queue!']];
  const COP_POST = [24, ['👮 Politie: "Hebt u iets gestolen?"', '👮 Police: "Did you steal anything?"'], [
    [['ja', 'yes'], ['Hij bekent! Op wc-papier! Dat telt!', 'A confession! On toilet paper! That counts!'], ['Ik mocht getuige zijn. Ik heb een pet gekregen.', 'They made me a witness. I got a cap.'], 4, 'getuige'],
    [['nee', 'no'], ['"Nee," schrijft de dief. Met een gestolen pen!', '"No," writes the thief. With a stolen pen!'], ['Jij had "nee" aangekruist. De hele rij lachte.', 'You ticked "no". The whole queue laughed.'], 4, 'lachen'],
    [['alleen uw tijd', 'only your time'], ['Dat staat óók in het wetboek!', 'That is in the law book TOO!'], ['De agent heeft gehuild om jouw briefje. Van het lachen. Denk ik.', 'Your note made the officer cry. With laughter. I think.'], 6],
  ]];
  const COP_FILM = [['Rustig, mensen. Ik heb hem bijna. Al een kwartier.', 'Easy, people. I nearly have him. For fifteen minutes now.'], ['Ik was hier als eerste. Dat staat in mijn rapport.', 'I was here first. It is in my report.']];
  const CAUGHT = [['U bent GEARRESTEERD! Zodra ik geweest ben. Wacht hier.', 'You are UNDER ARREST! As soon as I have been. Wait here.'], ['Hebbes! Eh... houd dit even vast: uzelf. Ik moet eerst.', 'Got you! Er... hold this for me: yourself. I have to go first.']];
  const RUN = [['De agent zit op de wc. RENNEN!', 'The officer is on the toilet. RUN!'], ['Wacht hier, zei hij. Dat ga ik dus niet doen.', 'Wait here, he said. I am not going to do that.']];
  const AGAIN = [['Zo. Waar waren we? O ja: STAAN BLIJVEN!', 'There. Where were we? Oh yes: STOP!'], ['Handen gewassen. En nu JIJ!', 'Hands washed. And now YOU!']];

  // It smells so bad that nobody is allowed in for a while
  const FOUL = [['Eh... ik zou de deur even open laten.', 'Er... I would leave the door open for a bit.'], ['Het lag aan de kaas. Echt.', 'It was the cheese. Really.'], ['Zo troffen ze het ook al aan. Zeg ik altijd.', 'It was like that already. That is what I always say.']];
  const SMELL = [['Oef. Mijn wenkbrauwen krullen.', 'Oof. My eyebrows are curling.'], ['Dat is geen lucht. Dat is een muur.', 'That is not a smell. That is a wall.'], ['Hoeveel mensen waren dit? Eén?!', 'How many people was this? One?!'], ['Ik proef het. Waarom proef ik het?', 'I can taste it. Why can I taste it?']];
  const SAFE = [['Het is weer veilig. Denk ik.', 'It is safe again. I think.'], ['De verf zit er nog op. Naar binnen!', 'The paint is still on. In we go!'], ['Diep ademhalen. En nu niet meer.', 'Deep breath. And now no more.']];

  // The queue, when he comes out. The first ones are for a short queue
  const WAITED = [['Was dat nou zo moeilijk?', 'Was that so difficult?'], ['Ik ben hier jarig geweest.', 'I had my birthday here.'], ['Ik wiebel niet. Ik dans.', 'I am not wobbling. I am dancing.'], ['Beweegt er iets? BEWEEGT ER IETS?', 'Is something moving? IS SOMETHING MOVING?'], ['Ik houd deze plek voor mijn moeder.', 'I am keeping this spot for my mum.'], ['Wie heeft er nog een broodje?', 'Who has another sandwich?'], ['Ik ken nu iedereen hier bij naam.', 'I know everybody here by name now.'], ['Ik dacht dat dit de bushalte was.', 'I thought this was the bus stop.']];
  const LAST = [['Waar is deze rij eigenlijk voor?', 'What is this queue for, anyway?'], ['Is dit de rij voor de koekjes?', 'Is this the queue for the biscuits?'], ['Ik zag een rij. Dan ga ik staan.', 'I saw a queue. So I joined it.']];
  const SORRY = [
    [0, [['Zo. Hij is vrij, hoor.', 'There. It is all yours.'], ['O. Hallo.', 'Oh. Hello.']]],
    [4, [['Eh... stonden jullie hier al lang?', 'Er... have you been here long?'], ['Hoofdstuk drie was heel spannend.', 'Chapter three was very exciting.']]],
    [9, [['Wauw. Zijn die allemaal voor mij?', 'Wow. Are they all here for me?'], ['Ik zou nog even wachten met naar binnen gaan.', 'I would give it a minute before you go in.'], ['Goed nieuws: het papier is nog niet op. Bijna.', 'Good news: there is still some paper. Hardly.']]],
  ];

  // ---------- what you hear. Only after a click or a key: a browser does not allow it before that ----------
  let audio;
  function hear(play) {
    if (!navigator.userActivation?.hasBeenActive || document.hidden) return;
    try {
      audio = audio || new AudioContext();
      audio.resume?.();
      play(audio.currentTime);
    } catch { /* then you only see it */ }
  }
  const knockSound = (times = 2) => hear((now) => {
    for (let i = 0; i < times; i++) {
      const [tone, out] = [audio.createOscillator(), audio.createGain()];
      const at = now + i * 0.16;
      tone.type = 'triangle';
      tone.frequency.setValueAtTime(190, at);
      tone.frequency.exponentialRampToValueAtTime(70, at + 0.08);
      out.gain.setValueAtTime(0.14, at);
      out.gain.exponentialRampToValueAtTime(0.001, at + 0.1);
      tone.connect(out).connect(audio.destination);
      tone.start(at);
      tone.stop(at + 0.12);
    }
  });
  const flushSound = () => hear((now) => {
    const noise = audio.createBuffer(1, audio.sampleRate * 1.6, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const [source, soft, out] = [audio.createBufferSource(), audio.createBiquadFilter(), audio.createGain()];
    source.buffer = noise;
    soft.type = 'bandpass';
    soft.frequency.setValueAtTime(900, now);
    soft.frequency.exponentialRampToValueAtTime(260, now + 1.5);
    out.gain.setValueAtTime(0.001, now);
    out.gain.linearRampToValueAtTime(0.09, now + 0.2);
    out.gain.linearRampToValueAtTime(0, now + 1.55);
    source.connect(soft).connect(out).connect(audio.destination);
    source.start(now);
  });
  function knock(times) {
    el.classList.remove('does-shake');
    void el.offsetWidth; // so it starts again
    el.classList.add('does-shake');
    knockSound(times);
  }

  // ---------- who is in there ----------
  let user = null; // { w, isPlayer, isCalled }
  let waiter = null; // somebody who knocks for an ordinary visitor
  let last = -Infinity;
  const isBusy = () => {
    if (user && !(walkers.includes(user.w) && user.w.act && (!user.isPlayer || user.w.isPlayer))) free(); // he is gone, by whatever happened
    return Boolean(user);
  };
  function free() {
    if (user) user.w.el.style.visibility = '';
    user = null;
    look('vrij');
  }
  // Declared unfit: the door stays open until the smell is gone. left: seconds, Infinity while player 1 still looks at his queue
  function condemn(left = 10 + Math.random() * 6) {
    if (foul) return;
    const [box, ground] = [el.getBoundingClientRect(), road.getBoundingClientRect()];
    const unit = size() / 0.75;
    const cloud = put(`<b>${both(['Onbewoonbaar verklaard', 'Unfit for humans'])}<em></em></b><svg viewBox="0 0 160 200" aria-hidden="true"><g fill="none" stroke="#5c8f2f" stroke-width="13" stroke-linecap="round"><path d="M40 190q-24-26 0-52t0-52"/><path d="M82 196q-26-30 0-60t0-60"/><path d="M124 190q-24-26 0-52t0-52"/></g><g fill="none" stroke="#b6e05a" stroke-width="6" stroke-linecap="round"><path d="M40 190q-24-26 0-52t0-52"/><path d="M82 196q-26-30 0-60t0-60"/><path d="M124 190q-24-26 0-52t0-52"/></g><g fill="#120b24"><circle cx="22" cy="84" r="4"/><circle cx="104" cy="52" r="4"/><circle cx="142" cy="104" r="4"/></g></svg>`, 'hokje-ding is-voor hokje-stank');
    cloud.style.cssText = `width:${190 * unit}px;transform:translate(calc(${doorX()}px - 50%), ${box.bottom - ground.bottom}px);--hoog:${box.height}px`;
    foul = { el: cloud, left };
    look('vrij');
    const count = () => { cloud.querySelector('em').textContent = foul.left < 999 ? `${Math.ceil(foul.left)}` : '???'; };
    count();
    const timer = setInterval(() => {
      foul.left -= 1;
      if (foul.left > 0) return count();
      clearInterval(timer);
      foul = null;
      cloud.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500 }).onfinish = () => cloud.remove();
      if (!user) look('vrij');
    }, 1000);
  }
  function take(w, isPlayer = false) { user = { w, isPlayer, isCalled: false }; }
  const speak = function* (w, line, seconds = lasts(line)) {
    w.talk = 0;
    say(w, line, seconds);
    yield* idle(w, seconds + 0.1);
  };
  // In at the door, and out again
  function* enters(w) {
    look('open');
    yield* during(0.55, (t, time) => { w.deep = t; w.pose = Avatar.move(w.person.avatar, 'walk', time * 1.6); });
    w.el.style.visibility = 'hidden';
    look('bezet');
  }
  function* leaves(w) {
    flushSound();
    look('open');
    w.el.style.visibility = '';
    yield* during(0.55, (t, time) => { w.deep = 1 - t; w.pose = Avatar.move(w.person.avatar, 'walk', time * 1.6); });
    w.deep = 0;
  }

  // Somebody who walks past. He does not stay long, and he comes out as soon as somebody complains
  function* visit(w) {
    const { dir } = w;
    take(w);
    const mine = user;
    last = performance.now();
    try {
      yield* walkTo(w, doorX());
      yield* speak(w, fresh(NEED, 'nood'));
      yield* enters(w);
      let isAsked = false;
      for (let time = 0; time < 13 && !mine.isCalled; time += yield) {
        if (isAsked || time < 2.5) continue;
        isAsked = true;
        next();
      }
      if (mine.isCalled) yield* during(0.5, () => {});
      window.Wereld.words(el, fresh(COMING, 'kom'));
      yield* during(1.9, () => {});
      yield* leaves(w);
      if (Math.random() < 0.25) condemn();
      free();
      w.dir = dir;
      yield* speak(w, foul ? fresh(FOUL, 'stank') : fresh(BYES, 'doei'));
    } finally {
      w.deep = 0;
      w.el.style.visibility = '';
      w.dir = dir;
      if (user === mine) free();
      last = performance.now();
    }
  }
  // The next one: somebody who is near, or somebody new
  function next() {
    if (waiter || isStage()) return;
    const x = doorX();
    const near = walkers.find((one) => isAble(one) && Math.abs(one.x - x) < 600);
    if (near) return void begin(near, knocks(near));
    add({ avatar: Avatar.random(), lines: [['Niet nu. Ik moet.', 'Not now. I have to go.']], isPlain: true }, pick(['left', 'right'])).then((one) => begin(one, knocks(one))).catch(() => {});
  }
  function* knocks(w) {
    waiter = w;
    const { dir } = w;
    try {
      yield* walkTo(w, doorX() + 78 * (size() / 0.75), w.speed * 1.9);
      w.dir = -1;
      for (let i = 0; i < 3 && user && !user.isPlayer; i++) {
        yield* during(1.1, (t, time) => { w.pose = HABITS.wiebel(w, time); });
        if (!user || user.isPlayer) break;
        knock(2 + i);
        const line = fresh(KNOCKS, 'klop');
        say(w, line, lasts(line));
        if (i) user.isCalled = true; // he hears it
        yield* during(lasts(line) + 0.2, (t, time) => { w.pose = { ...HABITS.wiebel(w, time), rightArm: time < 0.7 ? -95 + Math.sin(time * 28) * 14 : 4 }; });
      }
      for (let time = 0; isBusy() && !user.isPlayer && time < 8; time += yield) w.pose = HABITS.wiebel(w, time);
      if (isBusy()) return;
      if (foul) {
        const line = fresh(SMELL, 'ruikt');
        say(w, line, lasts(line));
        for (let time = 0; foul; time += yield) w.pose = HABITS.neus(w, time);
        if (isBusy()) return;
        yield* speak(w, fresh(SAFE, 'veilig'));
      }
      if (isBusy()) return;
      yield* quick(w);
    } finally {
      if (waiter === w) waiter = null;
      w.dir = dir;
    }
  }
  // In and out. seconds: how long he is in there
  function* quick(w, seconds = 1.3 + Math.random() * 1.4) {
    take(w);
    const mine = user;
    try {
      yield* walkTo(w, doorX(), w.speed * 2.2);
      yield* enters(w);
      yield* during(seconds, () => {});
      yield* leaves(w);
      if (Math.random() < 0.05) condemn();
    } finally {
      w.deep = 0;
      w.el.style.visibility = '';
      if (user === mine) free();
      last = performance.now();
    }
  }

  // ---------- the queue for player 1 ----------
  let line = []; // from the door on
  let isOver = true; // he came out
  let isCovered = false; // player 1 is in there, so nobody sees the street
  let props = [];
  let coming = 0;
  const gap = () => 74 * (size() / 0.75);
  const WIDE = 2.2; // so much more room for somebody with a tent
  const spot = (i) => {
    let x = i;
    for (let n = 0; n <= i && n < line.length; n++) if (line[n].isCamper) x += (WIDE - 1) * (n < i ? 1 : 0.5);
    for (let n = 0; n < i && n < line.length; n++) if (line[n].isKid) x -= 0.3;
    return Math.min(doorX() + 100 * (size() / 0.75) + x * gap(), window.Wereld.edges().right - 60);
  };
  const real = window.HokjeEcht({ put, size, pick, clamp, doorX, spot, wide: () => el.getBoundingClientRect().width / (size() / 0.75) });
  const HABITS = {
    eenbeen: (w, time) => ({ rightLeg: -64 + Math.sin(time * 3) * 5, leftLeg: 0, rightArm: 78 + Math.sin(time * 5) * 12, leftArm: -78 + Math.sin(time * 5) * 12, body: Math.sin(time * 2.3) * 6 }),
    dienblad: (w, time) => ({ rightArm: -62 + Math.sin(time * 2) * 2, leftArm: -56 + Math.sin(time * 2) * 2, head: Math.sin(time * 1.7) * 5 }),
    leest: (w, time) => ({ rightArm: -66, leftArm: -58, head: 12 + Math.sin(time * 2) * 3 }),
    vriend: (w, time) => ({ rightArm: -78 + Math.sin(time * 6) * 9, leftArm: 8, head: Math.sin(time * 3) * 7, body: Math.sin(time * 3) * 3 }),
    baard: (w, time) => ({ rightArm: -34 + Math.sin(time * 3) * 12, leftArm: -8, head: Math.sin(time * 1.5) * 4 }), // he strokes it
    zwaait: (w, time) => ({ rightArm: -150 + Math.sin(time * 7) * 14, leftArm: -8, head: Math.sin(time * 2) * 5 }),
    zingt: (w, time) => ({ rightArm: -40 - Math.sin(time * 3) * 26, leftArm: 40 + Math.sin(time * 3) * 26, head: -10 + Math.sin(time * 6) * 4, body: Math.sin(time * 3) * 7 }),
    lacht: (w, time) => ({ body: 16 + Math.abs(Math.sin(time * 9)) * 7, head: -8 + Math.sin(time * 18) * 4, rightArm: -36, leftArm: -30, y: -Math.abs(Math.sin(time * 9)) * 4 }),
    wiebel: (w, time) => ({ rightLeg: 13 + Math.sin(time * 9) * 5, leftLeg: -13 - Math.sin(time * 9) * 5, rightArm: 14, leftArm: -14, y: -Math.abs(Math.sin(time * 9)) * 6, body: Math.sin(time * 4.5) * 4 }),
    ongeduldig: (w, time) => pose('idle', 'ongeduldig', time / 1.6),
    horloge: (w, time) => ({ rightArm: -112 + Math.sin(time * 7) * 4, leftArm: 4, head: 14, rightLeg: Math.max(0, Math.sin(time * 9)) * -12 }),
    kijkt: (w, time) => ({ body: 9 + Math.sin(time * 1.3) * 7, head: -8, rightArm: 8, leftArm: -12 }),
    bellen: (w, time) => ({ ...pose('idle', 'telefoon', time / 2.6), rightArm: -150, head: 6 + Math.sin(time * 3) * 4 }),
    slaapt: (w, time) => ({ head: 24 + Math.sin(time * 1.6) * 3, body: 5 + Math.sin(time * 1.6) * 3, rightArm: 3, leftArm: -3 }),
    neus: (w, time) => ({ rightArm: -146 + Math.sin(time * 5) * 3, leftArm: -50 + Math.sin(time * 14) * 24, body: -9 + Math.sin(time * 2) * 3, head: -8, rightLeg: -6, leftLeg: 8 }), // holds his nose, and waves it away
    feest: (w, time) => pose('win', 'floss', time * 1.5),
    hamer: (w, time) => ({ body: 30, head: 10, rightLeg: -30, leftLeg: 14, leftArm: -46, rightArm: -96 + Math.abs(Math.sin(time * 11)) * 62 }),
    kampeert: (w, time) => ({ sink: 0.8, rightLeg: -84, leftLeg: -80, rightArm: -34, leftArm: -28, head: 8 + Math.sin(time * 1.5) * 5 }), // in front of his tent
  };
  function stranger(i) {
    if (i === 5 || i === 13) return { avatar: dressed(i === 5 ? 'Kip' : 'Doos'), line: i === 5 ? ['Tok tok TOK.', 'Bawk bawk BAWK.'] : ['Ik ben een doos. Ik moet nooit. Maar toch.', 'I am a box. I never have to go. But still.'] };
    return { avatar: Koopwaar.lend(Avatar.random()) };
  }
  // The officer: the one who was after him already, or a new one. Always at the front
  function police(fingers, thief, hunter) {
    const goes = (c) => {
      if (isOver) return; // he left just now
      c.act?.return();
      Object.assign(c, { isPatrol: false, habit: 'wiebel', own: pick(COP_FILM), officer: { fingers, thief }, tent: null, isCamper: false });
      line.unshift(c);
      begin(c, queues(c));
    };
    if (hunter) return goes(hunter);
    coming = 1;
    add({ avatar: { ...Avatar.random(), hat: 'politie' }, lines: [['Doorlopen. Niets te ruiken.', 'Move along. Nothing to smell.']], role: 'cop', isPlain: true }, spot(0)).then(goes).catch(() => {}).finally(() => { coming = 0; });
  }
  function join() {
    if (coming || line.length >= most() || isStage()) return;
    coming = 1;
    const i = line.length;
    const { avatar, line: own } = stranger(i);
    add({ avatar, lines: [['Ik sta hier voor de wc. Denk ik.', 'I am queueing for the toilet. I think.']], isPlain: true }, spot(i)).then((w) => {
      if (isOver) return; // he left just now, so this one walks on
      Object.assign(w, { habit: pick(['wiebel', 'wiebel', 'ongeduldig', 'horloge', 'kijkt', 'bellen']), own });
      line.push(w);
      begin(w, queues(w));
    }).catch(() => {}).finally(() => { coming = 0; });
  }
  // His grandchild takes his place soon, so it stands behind him
  function family() {
    const elder = line.slice(2, -2).find((w) => !w.isCamper && !w.officer);
    if (!elder || isStage()) return;
    const { avatar } = elder.person;
    add({ avatar: { ...avatar }, lines: [['Ik houd de plek vast. Dat zit in de familie.', 'I am keeping the spot. It runs in the family.']], isPlain: true }, elder.x + 30).then((w) => {
      const place = line.indexOf(elder);
      if (isOver || place < 0) return;
      Object.assign(w, { scale: 0.55, isKid: true, role: true, habit: 'wiebel', own: ['Straks is het mijn beurt. Over twintig jaar.', 'Soon it is my turn. In twenty years.'], story: ['Opa zegt dat het hier vroeger allemaal wc was.', 'Grandpa says this used to be all toilets.'] });
      Object.assign(elder, { role: true, own: ['Dit is mijn kleinkind. Die erft mijn plek.', 'This is my grandchild. My spot is the inheritance.'] });
      line.splice(place + 1, 0, w);
      begin(w, queues(w));
    }).catch(() => {});
  }
  function* queues(w) {
    try {
      for (let time = Math.random() * 5; ; ) {
        const dt = yield;
        time += dt;
        w.beard?.step(dt);
        if (w.isKid) w.scale = 0.55;
        if (w.held) real.carry(w);
        const place = line.indexOf(w);
        if (place < 0) return;
        const to = spot(place);
        if (Math.abs(to - w.x) > 5) { // everybody moves up
          if (isOver && w.tent) pack(w); // never a tent without its owner
          w.dir = Math.sign(to - w.x);
          w.x += w.dir * Math.min(Math.abs(to - w.x), 150 * dt);
          w.step += dt * 15;
          w.pose = Avatar.move(w.person.avatar, 'walk', w.step / (Math.PI * 2));
          continue;
        }
        w.dir = w.face && line[place + w.face]?.face === -w.face ? w.face : -1; // two friends look at each other
        if (w.hammers > 0) w.hammers -= dt;
        w.pose = (HABITS[w.hammers > 0 ? 'hamer' : w.tent ? 'kampeert' : foul && isOver && place < 4 ? 'neus' : w.cheer ? 'feest' : w.habit])(w, time);
        if (w.jumps > 0) { // EINDELIJK!
          w.jumps -= dt;
          w.lift = Math.abs(Math.sin(w.jumps * 9)) * 34 * size();
          w.pose = { rightArm: 150 + Math.sin(time * 18) * 14, leftArm: -150 - Math.sin(time * 18) * 14 };
        } else w.lift = 0;
        if (!isOver) continue;
        // What he had no time for in the scene
        if (w.tells && !(w.talk > 0) && (w.tellIn -= dt) < 0 && !line.some((one) => one !== w && one.talk > 0 && Math.abs(one.x - w.x) < 300)) {
          say(w, w.tells, lasts(w.tells));
          w.tells = null;
        }
        if (w.isCamper && (w.packs -= dt) < 0) { pack(w); continue; } // the queue moves: the tent goes back into the bag
        // Nobody gives up after all that waiting: they all go in, one by one. Only where you do not look at all it goes faster
        const { left, right } = window.Wereld.view();
        const isAway = (x) => x < left - 120 || x > right + 120;
        w.unseen = isAway(w.x) && isAway(doorX()) ? (w.unseen || 0) + dt : 0;
        if (w.unseen > 3) return;
        if (!place && foul) {
          if (!w.smells) {
            const smell = fresh(SMELL, 'ruikt');
            w.smells = true;
            w.tells = null;
            say(w, smell, lasts(smell));
          }
          continue;
        }
        if (!place && !isBusy()) {
          if (w.smells) say(w, fresh(SAFE, 'veilig'), 1.6);
          line.shift();
          w.lift = 0;
          real.drop(w);
          if (w.officer) { // his time to run
            const { fingers, thief } = w.officer;
            w.officer = null;
            if (walkers.includes(thief) && !(thief.deep > 0)) say(thief, pick(RUN), 2.6);
            yield* quick(w, 3.4);
            yield* speak(w, pick(AGAIN), 1.5);
            return void (yield* fingers.pursue(w));
          }
          yield* quick(w, line.length > 6 ? 0.7 : 1 + Math.random());
          w.dir = -1;
          if (w.isKid) { // that is how long it took
            yield* during(0.8, (t) => { w.scale = mix(0.55, 1, t); });
            yield* speak(w, ['Zo. Nu ben ik volwassen.', 'There. Now I am grown up.']);
          } else if (Math.random() < 0.3) yield* speak(w, fresh(RELIEF, 'opgelucht'));
          w.dir = -1;
          return;
        }
      }
    } finally {
      w.lift = 0;
      pack(w);
      real.drop(w);
      const place = line.indexOf(w);
      if (place >= 0) line.splice(place, 1);
      if (!line.length) clear();
    }
  }
  function clear() {
    for (const one of props) one.remove();
    props = [];
    real.clear();
  }
  // What they built while they were waiting. The drawings are Claude's: TEKENLIJST.md
  const TENTS = [['#e8823a', '#c4602a'], ['#4fa3d9', '#2f7bb0'], ['#5fb85a', '#3f8f45'], ['#d95f8a', '#b03f69'], ['#9a78d9', '#7552b5']];
  const tentOf = ([light, dark]) => `<svg viewBox="0 0 220 130" aria-hidden="true"><g stroke="#120b24" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"><path fill="${light}" d="M14 122L92 14l114 108z"/><path fill="${dark}" d="M92 14l34 108h80z"/><path fill="#3a2450" d="M58 122l34-74 22 74z"/><path fill="#ffd966" d="M92 48l-14 74H58z"/><path fill="none" d="M92 14V4M14 122l-10 4M206 122l10 4"/></g></svg>`;
  let pitched = 0;
  const tents = new Set(); // who has one now
  const sweep = () => { for (const w of tents) if (!line.includes(w) || !walkers.includes(w) || !w.act) pack(w); }; // somebody took him out of the queue
  // Somebody in the queue puts up his tent, behind him
  function pitch(w, isNow = false) {
    if (w.tent) return;
    const unit = size() / 0.75;
    tents.add(w);
    w.tent = put(tentOf(TENTS[pitched++ % TENTS.length]), 'hokje-ding');
    w.tent.style.cssText = `width:${176 * unit}px;transform:translate(${w.x - 74 * unit}px, ${-w.lane - 6}px)`;
    if (!isNow) return;
    w.hammers = 1.1;
    w.tent.firstChild.animate([{ scale: '1 0' }, { scale: '1 0.5', offset: 0.45 }, { scale: '1 0.4', offset: 0.55 }, { scale: '1 1.12', offset: 0.85 }, { scale: '1 1' }], { duration: 1000 });
    knockSound(3);
  }
  function pack(w) {
    w.isCamper = false;
    const { tent } = w;
    w.tent = null;
    tents.delete(w);
    if (tent) tent.firstChild.animate([{ scale: '1 1' }, { scale: '1.1 0.1' }, { scale: '0 0' }], { duration: 350 }).onfinish = () => tent.remove();
  }
  // One more who sees that this will take a while. Not the first two, and not next to another tent
  function camps() {
    const able = line.filter((w, i) => i > 1 && !w.isCamper && !line[i - 1].isCamper && !line[i + 1]?.isCamper);
    if (!able.length || line.filter((w) => w.isCamper).length >= (innerWidth > 700 ? 6 : 3)) return;
    Object.assign(pick(able), { isCamper: true, packs: 0.6 + Math.random() * 3 });
  }
  // down: how far it is to the street, for the poles that it hangs on
  const flags = (n, down) => `<svg viewBox="0 0 ${n * 40} 60" aria-hidden="true">${Array.from({ length: Math.max(2, Math.round(n / 5) + 1) }, (_, i) => i).map((i, _, { length }) => Math.round((i * n) / (length - 1)) * 40).map((x) => `<path fill="none" stroke="#120b24" stroke-width="13" stroke-linecap="round" d="M${x} 0V${down}"/><path fill="none" stroke="#a9683a" stroke-width="6" stroke-linecap="round" d="M${x} 0V${down}"/><circle cx="${x}" cy="-3" r="8" fill="#ffd966" stroke="#120b24" stroke-width="4"/>`).join('')}<path fill="none" stroke="#120b24" stroke-width="4" d="M0 6${Array.from({ length: n }, () => 'q20 26 40 0').join('')}"/>${Array.from({ length: n * 2 }, (_, i) => `<path stroke="#120b24" stroke-width="3" stroke-linejoin="round" fill="${['#e0312b', '#ffd966', '#4fc36b', '#6fb1ff'][i % 4]}" d="M${i * 20 + 3} ${i % 2 ? 17 : 15}h14l-7 20z"/>`).join('')}</svg>`;
  function build(seconds) {
    clear();
    if (!line.length) return;
    const unit = size() / 0.75;
    line.forEach((w, i) => { w.x = spot(i); }); // everybody is where he belongs, also who was still walking up
    real.build(line, seconds);
    line.forEach((w, i) => { w.x = spot(i); }); // somebody more with a tent, perhaps
    // Some tents are there already. The others go up while you watch
    line.filter((w) => w.isCamper).forEach((w, i) => { if (i % 2) pitch(w); });
    if (seconds > 95) {
      const from = spot(0) - 40 * unit;
      const wide = spot(Math.min(line.length, 8) - 1) - from + 40 * unit;
      const n = Math.max(4, Math.round(wide / 40));
      const party = put(flags(n, 60 + (225 * unit * n * 40) / wide), 'hokje-ding');
      party.style.cssText = `width:${wide}px;transform:translate(${from}px, ${-250 * unit}px)`;
      props.push(party);
      for (const w of line) if (!w.isCamper && Math.random() < 0.6) w.cheer = true;
    }
  }

  // ---------- player 1 inside ----------
  // The drawings are Claude's: TEKENLIJST.md. The room is 480 by 480
  const HEART = 'M360 196c-34-24-42-40-34-54 8-13 26-11 34 4 8-15 26-17 34-4 8 14 0 30-34 54z';
  const ROOM = `<svg viewBox="0 0 480 480" aria-hidden="true">
    <path fill="#8a5a33" d="M0 0h480v440H0z"/>
    <path stroke="#6f4527" stroke-width="4" d="M60 0v440M120 0v440M180 0v440M240 0v440M470 0v440"/>
    <path fill="#5f6480" d="M0 440h480v40H0z"/><path stroke="#4a4f68" stroke-width="4" d="M0 460h480M70 440v20M170 440v20M270 440v20M370 440v20M120 460v20M220 460v20M320 460v20M420 460v20"/>
    <g stroke="#120b24" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
      <path fill="none" d="M120 0v26"/><path fill="#ffd966" d="M102 26h36l10 22H92z"/>
      <path fill="#fff3d6" d="M196 96h52v66h-52z"/><path fill="none" stroke-width="3" d="M205 112h34M205 124h28M205 136h34M205 148h18"/>
      <path fill="#dfe6f2" d="M34 236h52v96H34z"/><path fill="#ffffff" d="M28 222h64v18H28z"/><path fill="none" d="M50 254h16"/>
      <path fill="#ffffff" d="M70 330h128c0 40-20 58-44 62l8 48H92l6-52C80 380 70 360 70 330z"/><path fill="#c3cde0" d="M66 320h138v14H66z"/>
      <path fill="#fffdf5" class="hokje-rol" d="M212 262h30v32h-30z"/><path fill="none" d="M204 262h46"/>
    </g>
    <path class="hokje-buiten" d="M279 92h162v348H279z"/>
    <g class="hokje-voeten"></g>
    <g class="hokje-deur">
      <path fill="#c08a4e" fill-rule="evenodd" stroke="#120b24" stroke-width="6" d="M276 88h168v322H276z ${HEART}"/>
      <path stroke="#9c6a3d" stroke-width="4" d="M318 92v314M402 92v314M360 200v206M360 92v44"/>
      <path fill="#9c6a3d" stroke="#120b24" stroke-width="4" d="M282 230h156v18H282zM282 366h156v18H282z"/>
      <path fill="none" stroke="#120b24" stroke-width="6" d="${HEART}"/>
      <path fill="#e0312b" stroke="#120b24" stroke-width="5" d="M288 290h46v22h-46z"/><path fill="#fff3d6" d="M308 294h22v14h-22z"/>
    </g>
    <g class="hokje-oog" stroke="#120b24" stroke-width="4"><circle cx="346" cy="156" r="11" fill="#fff"/><circle cx="374" cy="156" r="11" fill="#fff"/><circle cx="343" cy="158" r="3"/><circle cx="371" cy="158" r="3"/></g>
    <g class="hokje-buit" stroke="#120b24" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"></g>
  </svg>`;
  const BAR = 74; // pixels for the buttons below

  // Is he allowed to go in? Somebody in there hears that he knocks
  function canEnter(w) {
    if (isStage()) return false;
    const one = line[0] || (waiter && walkers.includes(waiter) ? waiter : null);
    if (isBusy() && !user.isPlayer) {
      knock(3);
      say(w, pick(MINE), 1.8);
      user.isCalled = true;
      return false;
    }
    if (one) {
      one.talk = 0;
      say(one, pick(FIRST), 2);
      return false;
    }
    if (foul) {
      say(w, pick(SMELL), 2.4);
      return false;
    }
    take(w, true);
    look('open');
    return true;
  }

  function enter({ w, frame, keys, visit: found, fingers }) {
    if (!user) take(w, true);
    look('bezet');
    found?.('wc');
    isOver = false;
    isCovered = true;
    real.start();
    let phase = 'in';
    const wasHunted = fingers?.count() ? fingers.hold() : null; // null: he has nothing that is not his
    if (wasHunted) police(fingers, w, wasHunted.hunter);
    const hasCop = () => Boolean(line[0]?.officer);
    const notes = wasHunted ? [COP_POST, ...POST.slice(1)] : POST;
    let time = 0;
    let nextOne = 3.2;
    let nextKnock = 5.5;
    let nextTent = 38;
    let shouted = 0;
    let quiet = 0; // seconds that you can read what they shout
    let mine = 0;
    let post = 0;
    let note = null; // { boxes, ticked, asks, isBack } the note that he can fill in
    let filledIn = null; // the last box he handed back
    let back = 0; // seconds until they have read it
    let stays = 0;
    let sheets = 214;
    let film = null;
    let bars = null;
    const said = new Set();
    const was = {};

    const box = document.createElement('div');
    box.className = 'hokje';
    const button = (does, key, name) => `<button type="button" tabindex="-1" data-does="${does}"><kbd>${key}</kbd> ${both(name)}</button>`;
    box.innerHTML = `<div class="hokje-stage">${ROOM}<canvas></canvas>
        <p class="hokje-klok"></p><p class="hokje-roept" hidden></p><p class="hokje-ik" hidden></p><p class="hokje-post" hidden></p></div>
      <div class="hokje-knoppen">${button('lees', '←', ['Lezen', 'Read'])}${button('papier', '→', ['Papier', 'Paper'])}${button('bezet', both(['Spatie', 'Space']), ['"Bezet!"', '"Occupied!"'])}${button('uit', 'E', ['Naar buiten', 'Go outside'])}</div>`;
    frame.append(box);
    const stage = box.querySelector('.hokje-stage');
    const canvas = box.querySelector('canvas');
    const [clock, outside, me, card] = ['klok', 'roept', 'ik', 'post'].map((name) => box.querySelector(`.hokje-${name}`));
    const feet = box.querySelector('.hokje-voeten');
    const door = box.querySelector('.hokje-deur');
    const eyes = box.querySelector('.hokje-oog');
    // Everything he stole stands around him. The officer can see it through the heart
    const loot = fingers?.loot() || [];
    box.querySelector('.hokje-buit').innerHTML = loot.map(([id]) => `<g data-buit="${id}">${window.HokjeBuit[id] || ''}</g>`).join('');
    const seen = loot.map(([, [nl, en]]) => [`Ik zie ${nl}! Door het hartje!`, `I can see ${en}! Through the heart!`]);
    const cries = seen.length ? [COP[0], pick(seen), ...COP.slice(1), ...seen] : COP;
    box.addEventListener('pointerdown', (event) => {
      const does = event.target.closest('[data-does]')?.dataset.does;
      const box = event.target.closest('[data-tick]');
      event.preventDefault();
      if (box) tick(Number(box.dataset.tick));
      if (does) DOES[does]();
    });
    let side = 0;
    function fit() {
      const now = Math.max(200, Math.min(frame.clientWidth, frame.clientHeight - BAR));
      if (now === side) return;
      side = now;
      stage.style.width = stage.style.height = `${side}px`;
      stage.style.setProperty('--u', `${side / 480}px`);
      canvas.width = canvas.height = Math.round(side * Math.min(2, devicePixelRatio || 1));
    }
    const write = (p, text) => { p.innerHTML = both(text); p.hidden = false; };
    function think(text, seconds = lasts(text)) { write(me, text); mine = seconds; }
    // A note under the door: tick a box, and push it back
    function show([, asks, boxes]) {
      note = { boxes, ticked: -1, isBack: false };
      card.innerHTML = `${both(asks)}${boxes.map(([name], i) => `<button type="button" tabindex="-1" data-tick="${i}"><i></i>${both(name)}<kbd>${i + 1}</kbd></button>`).join('')}<button type="button" tabindex="-1" class="hokje-terug" data-does="terug" disabled>${both(['Terugschuiven', 'Push it back'])}<kbd>Enter</kbd></button>`;
      card.hidden = false;
      card.getAnimations().forEach((one) => one.cancel());
      card.animate([{ translate: '0 30%', opacity: 0, scale: '1 0.2' }, { translate: '0 0', opacity: 1, scale: '1 1' }], { duration: 260 });
    }
    function tick(i) {
      if (!note?.boxes[i] || note.isBack) return;
      note.ticked = i;
      card.querySelectorAll('[data-tick]').forEach((one, n) => one.classList.toggle('is-ticked', n === i));
      card.querySelector('.hokje-terug').disabled = false;
    }
    function fill(event) {
      if (!note || note.isBack || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const number = /^(?:Digit|Numpad)([1-9])$/.exec(event.code)?.[1];
      if (number) tick(number - 1);
      else if (event.key === 'Enter') DOES.terug();
      else return;
      event.preventDefault();
      event.stopPropagation();
    }
    document.addEventListener('keydown', fill, true);
    if (loot.length) think(loot.length > 1 ? ['Zo. Even alles netjes uitstallen.', 'There. Let me lay it all out nicely.'] : ['Zo. Dat mag hier even staan.', 'There. That can stand here for a bit.'], 3);
    const DOES = {
      terug() {
        if (!note || note.isBack || note.ticked < 0) return;
        note.isBack = true;
        filledIn = note.boxes[note.ticked];
        if (filledIn[4]) real.happens(filledIn[4], filledIn[2]);
        back = 1.1;
        quiet = 0;
        outside.hidden = true;
        nextKnock = Math.max(nextKnock, time + 2 + filledIn[3]); // they have to read it first
        card.animate([{ translate: '0 0', scale: '1 1', opacity: 1 }, { translate: '0 40%', scale: '0.9 0.12', opacity: 1, offset: 0.7 }, { translate: '30% 45%', scale: '0.6 0.05', opacity: 0 }], { duration: 450, fill: 'forwards' });
      },
      lees() { think(fresh(READS, 'lees')); },
      papier() {
        sheets = Math.max(0, sheets - 1 - Math.floor(Math.random() * 9));
        think(sheets > 150 ? [`Ik tel de velletjes. Nog ${sheets}.`, `I am counting the sheets. ${sheets} left.`] : sheets ? [`Nog ${sheets}. Tellen kost ook papier.`, `${sheets} left. Counting costs paper too.`] : ['Het papier is op. Nu moet ik hier blijven.', 'No more paper. Now I have to stay here.']);
        box.querySelector('.hokje-rol').style.transform = `scaleX(${0.3 + 0.7 * (sheets / 214)})`;
      },
      bezet() {
        think(['BEZET!', 'OCCUPIED!'], 1.5);
        if (!line.length) return void (nextKnock = Math.max(nextKnock, time + 2));
        stays += 1;
        nextKnock = time + 3.2; // now they are silent. For a moment
        write(outside, ANSWERS[(stays - 1) % ANSWERS.length]);
        quiet = 2.4;
      },
      uit: () => leave(),
    };

    function bang() {
      const times = time > 40 ? 3 + Math.floor(Math.random() * 3) : 2;
      knockSound(times);
      door.animate([{ transform: 'none' }, { transform: 'translate(3px, 0)' }, { transform: 'translate(-3px, 1px)' }, { transform: 'translate(2px, 0)' }, { transform: 'none' }], { duration: 90, iterations: times });
      const word = document.createElement('b');
      word.className = 'hokje-klop';
      word.innerHTML = both(times > 2 ? ['KLOP KLOP KLOP', 'KNOCK KNOCK KNOCK'] : ['klop klop', 'knock knock']);
      word.style.setProperty('--x', 345 + Math.random() * 35);
      word.style.setProperty('--y', 215 + Math.random() * 130);
      word.style.setProperty('--turn', `${Math.random() * 24 - 12}deg`);
      stage.append(word);
      setTimeout(() => word.remove(), 900);
      if (quiet > 0) return;
      shouted += 1;
      const isCop = hasCop() && shouted % 2 === 1; // every other time it is the officer
      const list = isCop ? cries : SHOUTS.filter(([from]) => time >= from).at(-1)[1];
      const text = list.find((one) => !said.has(one)) || pick(list);
      said.add(text);
      if (text[2]) {
        if (text[2] === 'kleinkind' && !real.knows('kleinkind')) family();
        real.happens(text[2]);
      }
      const filled = text.slice(0, 2).map((one) => (isCop ? '👮 ' : '') + one.replace('{n}', line.length));
      write(outside, filled);
      quiet = lasts(filled);
    }
    function sit(dt) {
      fit();
      time += dt;
      if (time > nextOne) { nextOne = time + 3.4 + Math.random() * 2; join(); }
      if (time > nextTent) { nextTent = time + 8; camps(); }
      if (time > nextKnock && line.length) {
        bang();
        nextKnock = time + (0.7 + 5.6 * Math.exp(-time / 30)) * (0.75 + Math.random() * 0.5);
      }
      if ((quiet -= dt) <= 0) outside.hidden = true;
      if ((mine -= dt) <= 0) me.hidden = true;
      if (back > 0 && (back -= dt) <= 0) {
        card.hidden = true;
        note = null;
        write(outside, filledIn[1]);
        quiet = lasts(filledIn[1]) + 0.6;
      }
      if (notes[post] && time > notes[post][0] && back <= 0 && line.length) { show(notes[post]); post += 1; } // it stays until the next one
      const seconds = Math.floor(time);
      if (clock.seconds !== seconds) {
        clock.seconds = seconds;
        const shown = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
        write(clock, [`Bezet: ${shown}`, `Occupied: ${shown}`]);
        // Their feet, under the door
        const n = Math.min(4, line.length);
        feet.innerHTML = Array.from({ length: n }, (_, i) => { const x = 296 + i * 38 + (seconds + i) % 2 * 3; return `<path fill="${['#3a3148', '#5b3a24', '#1d3a6b', '#6b1d2e'][i]}" stroke="#120b24" stroke-width="3" d="M${x} 438v-12h9v5h7v7zM${x + 15} 438v-12h9v5h7v7z"/>`; }).join('');
        eyes.classList.toggle('is-on', time > 40 && seconds % 13 < 3);
      }
      for (const [key, does] of [['left', 'lees'], ['right', 'papier'], ['jump', 'bezet']]) {
        if (keys[key] && !was[key]) DOES[does]();
        was[key] = keys[key];
      }
      const ctx = canvas.getContext('2d');
      const unit = canvas.width / 480;
      ctx.setTransform(unit, 0, 0, unit, 0, 0);
      ctx.clearRect(0, 0, 480, 480);
      ctx.translate(134 - 65 * 1.02, 326 - 160 * 1.02);
      ctx.scale(1.02, 1.02);
      const reads = mine > 0 && !me.textContent.includes('!');
      Avatar.paint(ctx, w.parts, { rightLeg: -80 + Math.sin(time * 3) * 4, leftLeg: -72 - Math.sin(time * 3) * 4, rightArm: reads ? -74 : -26, leftArm: reads ? -66 : -20, head: reads ? 12 : quiet > 0 ? -5 : Math.sin(time * 1.4) * 3, body: 2 });
    }

    // ---------- the cutscene ----------
    function leave() {
      if (phase !== 'in') return void (phase = 'klaar');
      phase = 'film';
      document.removeEventListener('keydown', fill, true);
      isCovered = false;
      flushSound();
      box.classList.add('is-gone');
      setTimeout(() => box.remove(), 250);
      build(time);
      film = scene();
      film.next();
    }
    function* scene() {
      const view = window.Wereld;
      const people = [...line];
      const count = people.length;
      const from = doorX();
      if (time > 12 && Math.random() < Math.min(0.75, 0.2 + time / 160)) condemn(Infinity); // the clock starts after this scene
      w.x = from;
      w.dir = 1;
      view.look(from);
      look('open');
      yield* during(0.6, (t, at) => { w.deep = 1 - t; w.pose = Avatar.move(w.person.avatar, 'walk', at * 1.6); });
      w.deep = 0;
      look('vrij');
      if (!count) return;
      bars = document.createElement('div');
      bars.className = 'hokje-film';
      bars.innerHTML = `<p><b>${both(['Ondertussen, buiten...', 'Meanwhile, outside...'])}</b> ${both([`Tijd: ${clock.querySelector('[lang="nl"]').textContent.replace('Bezet: ', '')}. Wachtenden: ${count}.`, `Time: ${clock.querySelector('[lang="en"]').textContent.replace('Occupied: ', '')}. People waiting: ${count}.`])}</p>`;
      frame.append(bars);
      const stare = (at) => { w.pose = { ...Avatar.move(w.person.avatar, 'idle', at / 2.6), head: -4 }; };
      yield* during(0.7, (t, at) => stare(at));
      const talks = [...WAITED].sort(() => Math.random() - 0.5);
      const to = spot(count - 1);
      let passed = 0;
      const camper = people.find((one) => one.isCamper && !one.tent); // he explains it
      if (camper) camper.own = fresh(CAMP, 'tent');
      const reader = people.slice(1, -2).find((one) => !one.own) || (count < 3 ? null : people[1]);
      if (filledIn && reader && !people.some((one) => one.own === filledIn[2])) reader.own = filledIn[2]; // he has read what player 1 ticked
      // Not everybody at the same time: who has no room for his story tells it later
      const tellers = [];
      const answers = notes.flatMap(([, , boxes]) => boxes.map((one) => one[2]));
      const weight = (one) => (answers.includes(one.own) ? 0 : one.beard ? 1 : one.role ? 2 : 3);
      for (const one of people.filter((w) => w.own && !w.officer).sort((a, b) => weight(a) - weight(b))) {
        const at = people.indexOf(one);
        if (at < count - 2 && tellers.every((other) => Math.abs(other - at) > 3)) tellers.push(at);
        else Object.assign(one, { tells: one.own, tellIn: 2 + Math.random() * 9, own: null });
      }
      yield* during(clamp((to - from) / 300, 1.3, 7.5) + tellers.length * 0.9, (t, at) => {
        stare(at);
        const x = mix(from, to, smooth(t));
        view.look(x);
        for (const one of people) if (one.beard && one.x < x + 40) one.beard.show();
        for (const one of people) if (one.isCamper && !one.tent && one.x < x + 40) pitch(one, true);
        for (; passed < count - 2 && people[passed].x < x + 60; passed++) {
          if (passed % 4 !== 1 && !people[passed].own) continue;
          if (people[passed].own) for (const one of people.slice(Math.max(0, passed - 3), passed)) one.talk = 0;
          if (people[passed].own || !people.slice(Math.max(0, passed - 3), passed).some((one) => one.own)) say(people[passed], people[passed].own || talks.pop(), people[passed].own ? 2.7 : 1.9);
        }
      });
      for (const one of people) one.talk = 0;
      if (count > 2) say(people.at(-1), fresh(LAST, 'laatste'), 1.9);
      yield* during(count > 2 ? 2 : 0.5, (t, at) => stare(at));
      yield* during(clamp(count * 0.08, 0.4, 0.9), (t) => view.look(mix(to, from, smooth(t))));
      const cop = people[0].officer ? people[0] : null;
      const sorry = cop ? ['O. Goedemiddag, agent.', 'Oh. Good afternoon, officer.'] : foul ? FOUL[0] : pick(SORRY.filter(([least]) => count >= least).at(-1)[1]);
      say(w, sorry, lasts(sorry));
      yield* during(lasts(sorry) + 0.1, (t, at) => { w.pose = { ...Avatar.move(w.person.avatar, 'idle', at / 2.6), rightArm: -150 + Math.sin(at * 9) * 8, head: 8 }; });
      for (const one of people) one.jumps = 1.6;
      people[0].talk = 0;
      const first = cop ? pick(CAUGHT) : foul ? ['EINDELIJ... wat is DAT voor lucht?!', 'FINALL... what is that SMELL?!'] : ['EINDELIJK!', 'FINALLY!'];
      say(people[0], first, cop ? 3 : foul ? 2.4 : 1.6);
      yield* during(cop ? 2.9 : foul ? 2.3 : 1.5, (t, at) => stare(at));
    }
    let isDone = false;
    function finish() {
      if (isDone) return;
      isDone = true;
      isCovered = false;
      const isLong = line.length >= MANY && phase !== 'weg';
      isOver = true;
      if (foul) foul.left = Math.min(foul.left, 9 + Math.random() * 6);
      if (wasHunted) { fingers.hold(); if (!hasCop() && wasHunted.isHunted) fingers.wake(); } // no second officer when this one is after him
      document.removeEventListener('keydown', fill, true);
      box.remove();
      bars?.remove();
      Object.assign(w, { deep: 0, lift: 0 });
      if (user?.w === w) free();
      last = performance.now();
      if (isLong) unlock('bezet');
    }
    return {
      isOut: true, // js/speler.js: he stands outside already when it is done
      step(dt) {
        if (phase === 'in') return void sit(dt);
        if (phase === 'film' && keys.jump && !was.jump) phase = 'klaar';
        was.jump = keys.jump;
        if (phase === 'film' && !film.next(dt).done) return;
        window.Wereld.look(doorX());
        finish();
      },
      use: leave,
      steal() { if (phase === 'in') think(['De bril zit vastgeschroefd. Aan mij, bijna.', 'The seat is bolted down. Nearly to me.']); },
      leave,
      remove() { phase = 'weg'; finish(); },
      get isDone() { return isDone; },
    };
  }

  const isAble = (w) => !w.act && !w.away && !w.isPlayer && !w.isShy && !w.isSure && !w.isCop && !w.sprite && !w.plot && !w.person.role && !w.person.isAsked && !w.person.isKlok && w.going === 'walk' && w.wait <= 0 && !(w.lift > 0);
  // Somebody in there hears a click on the door
  el.addEventListener('click', (event) => {
    if (!isBusy() || user.isPlayer || user.w.el.style.visibility !== 'hidden') return;
    event.stopPropagation();
    knock(2);
    user.isCalled = true;
  }, true);

  window.mieles.wc = (kind) => {
    unlock('console');
    if (isCalm) return '🧘';
    if (kind === 'stank' && !foul && !isBusy()) {
      window.Wereld.look(doorX(), true);
      condemn();
      return '🤢';
    }
    if (foul || isBusy() || line.length || waiter || isStage()) return '⏳';
    window.Wereld.look(doorX(), true);
    add({ avatar: Avatar.random(), lines: [['Niet nu. Ik moet.', 'Not now. I have to go.']], isPlain: true }, doorX() + 260).then((w) => begin(w, visit(w))).catch(() => {});
    return '🚽';
  };

  return window.Hokje.now = {
    canEnter,
    enter,
    // E next to somebody in the queue
    talk(x) {
      const w = line.filter((one) => !one.officer && Math.abs(one.x - x) < 60).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
      if (!w || !isOver) return false;
      if (w.talk > 0) return true;
      const text = w.isAsked || !w.story ? fresh(WAITED, 'praat') : w.story;
      w.isAsked = true;
      w.tells = null;
      say(w, text, lasts(text) + 0.4);
      return true;
    },
    get isFull() { return Boolean(foul || line.length); },
    get isCovered() { return isCovered; }, // js/home.js does not have to draw them then
    // Every frame, for somebody who walks and does nothing special. True: he goes in
    move(w) {
      if (tents.size) sweep();
      if (isCalm || w.x > 0) return false; // it is in the land on the left
      const x = doorX();
      const before = w.wcAt;
      w.wcAt = w.x;
      if (before === undefined || (before - x) * (w.x - x) > 0 || before === w.x) return false;
      if (performance.now() - last < PAUSE || isStage() || !isAble(w) || line.length || waiter || foul || isBusy() || Math.random() > CHANCE) return false;
      begin(w, visit(w));
      return true;
    },
  };
};
