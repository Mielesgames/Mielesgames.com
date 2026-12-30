// Player 1 can take things that are not his. Q (or the hand on a phone) next to something with loot, in a room of js/binnen.js.
// Nobody gets rich of it: there are no Miebux for it, and it always ends at the police station (js/speler.js lends its tools).
//
//   E at the empty place           puts it back. That is an achievement
//   seen? then an officer comes in (js/bezoek.js), or waits outside, and he runs. Faster than him: he gives up
//   somebody in the room who looks your way always sees it
//   got away                       his own wanted poster on the street, with what he took, and an achievement
//                                  and as long as he keeps it he is wanted: every officer who sees him runs after him
//   Q at a wanted poster outside   he tears it off. His own? Then nobody knows his face any more. But an officer can see it
//   caught                         the police station ('bureau'): hand in everything, and you can go
//   caught with a lot              the cell ('cel'): wait, look behind the poster, or go to sleep: then it is over sooner
//
// Both places are secret on the map of js/kaart.js until he was there. To add loot: a line in LOOT, with the room and the thing.
// What is in his pockets is kept in this browser (key 'zakken').
window.Vingers = function ({ walkers, add, say, size, begin, clamp, pick, keys, arrest, getPlayer, showBag, unlock }) {
  const { read, write } = window.Eggs;
  const KEY = 'zakken';
  const MUCH = 4; // so many things in his pockets: the cell
  const LOOT = {
    'bakery schap': ['taart', ['de roze taart', 'the pink cake'], ['Hij past precies onder mijn jas. Bijna.', 'It fits right under my coat. Nearly.']],
    'bakery oven': ['koekje', ['een heet koekje', 'a hot biscuit'], ['Heet! Heet! Heet! Van mij!', 'Hot! Hot! Hot! Mine!']],
    'garage gereedschap': ['hamer', ['de hamer', 'the hammer'], ['Nu hangt er nog een omtrek.', 'Now there is one more outline.']],
    'garage radio': ['radio', ['de radio', 'the radio'], ['Hij speelt door. In mijn broek.', 'It keeps playing. In my trousers.']],
    'garage banden': ['band', ['een autoband', 'a tyre'], ['Ik loop heel gewoon. Met een band.', 'I am walking very normally. With a tyre.']],
    'barn nest': ['ei', ['een ei', 'an egg'], ['Voorzichtig. Het tikt terug.', 'Careful. It is tapping back.']],
    'barn vork': ['vork', ['de hooivork', 'the pitchfork'], ['In mijn mouw. Ik kan mijn arm niet meer buigen.', 'Up my sleeve. I cannot bend my arm any more.']],
    'straat poster': ['poster', ['een opsporingsposter', 'a wanted poster'], ['Voor boven mijn bank.', 'For above my sofa.']], // on the street: tear()
    'bureau donuts': ['donut', ['de donut van de agent', 'the donut of the officer'], ['Dit was een slecht idee.', 'This was a bad idea.']],
  };
  const ART = {
    balie: '<svg viewBox="0 0 280 140" aria-hidden="true"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="#2f4a8a" d="M10 44h260v92H10z"/><path fill="#5b7fc0" d="M0 28h280v18H0z"/><path fill="#f4c95d" d="M140 62l8 17 18 2-13 13 3 18-16-9-16 9 3-18-13-13 18-2z"/><path fill="#fff" d="M36 8h50v20H36z"/><path fill="#3a3148" d="M206 4h34v24h-34z"/><path fill="none" d="M46 16h30"/></g></svg>',
    bak: '<svg viewBox="0 0 120 100" aria-hidden="true"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="#a9683a" d="M8 34h104l-8 62H16z"/><path fill="#d9a05b" d="M2 22h116v14H2z"/><path fill="none" d="M34 52h52M38 68h44"/><path fill="#ff9bc4" d="M30 22c0-14 18-18 22-6M66 22V6h14v16"/></g></svg>',
    donuts: '<svg viewBox="0 0 120 130" aria-hidden="true"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="#7a4a22" d="M20 66h80v10H20zM28 76h10v50H28zM82 76h10v50H82z"/><path fill="#fff3d6" d="M14 48h92v18H14z"/><g fill="#ff9bc4"><circle cx="38" cy="36" r="16"/><circle cx="76" cy="36" r="16"/></g><g fill="#fff3d6"><circle cx="38" cy="36" r="5"/><circle cx="76" cy="36" r="5"/></g></g></svg>',
    celdeur: '<svg viewBox="0 0 110 190" aria-hidden="true"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="#1d1336" d="M6 6h98v180H6z"/><path fill="none" stroke="#1d1336" stroke-width="13" d="M22 8v176M44 8v176M66 8v176M88 8v176M8 62h94"/><path fill="none" stroke="#8a8fa6" stroke-width="7" d="M22 8v176M44 8v176M66 8v176M88 8v176M8 62h94"/><path fill="#5c607a" d="M74 88h26v28H74z"/><circle cx="87" cy="100" r="4" fill="#f4c95d"/></g></svg>',
    bed: '<svg viewBox="0 0 220 90" aria-hidden="true"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="#5c607a" d="M8 40h204v12H8zM14 52h10v34H14zM196 52h10v34h-10z"/><path fill="#fff" d="M14 22h48v18H14z"/><path fill="#8aa0c8" d="M62 26h146v14H62z"/><path fill="none" stroke-width="3" d="M90 27v12M126 27v12M162 27v12"/></g></svg>',
    affiche: '<svg viewBox="0 0 130 170" aria-hidden="true"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="#fff3d6" d="M4 4h122v162H4z"/><path fill="#6fd0ff" stroke="none" d="M14 14h102v96H14z"/><path fill="#3f9b52" d="M14 110c18-44 40-44 54-10 12-24 32-26 48 10z"/><circle cx="92" cy="36" r="13" fill="#ffd34d"/><path fill="none" d="M24 128h82M24 144h56"/></g></svg>',
    gat: '<svg viewBox="0 0 130 170" aria-hidden="true"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="#1d1336" d="M24 60c4-34 34-46 60-34 30 12 34 60 20 92-14 30-60 30-76 4-10-18-8-40-4-62z"/><path fill="none" stroke="#8a8fa6" d="M20 48l-12-10M108 36l12-12M112 124l12 10M22 128l-14 12"/></g></svg>',
    lepel: '<svg viewBox="0 0 80 40" aria-hidden="true"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="none" stroke-width="12" d="M34 22h40"/><path fill="none" stroke="#cfd6e6" stroke-width="5" d="M34 22h40"/><ellipse cx="20" cy="22" rx="17" ry="11" fill="#cfd6e6"/></g></svg>',
    kruk: '<svg viewBox="0 0 90 70" aria-hidden="true"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="#7a4a22" d="M18 18h12l-6 48H12zM60 18h12l6 48H66z"/><path fill="#9a622f" d="M18 42h54v9H18z"/><path fill="#d9a05b" d="M6 6h78v14H6z"/></g></svg>',
    emmer: '<svg viewBox="0 0 80 90" aria-hidden="true"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="none" d="M10 24C14-4 66-4 70 24"/><path fill="#8a8fa6" d="M8 24h64l-8 62H16z"/><path fill="#5c607a" d="M8 24h64l-2 10H10z"/></g></svg>',
  };

  let bag = read(KEY, []);
  if (!Array.isArray(bag)) bag = [];
  bag = bag.filter((id) => Object.values(LOOT).some(([one]) => one === id));
  const keep = () => { write(KEY, bag); showBag(bag.length); };
  const spotOf = (id) => Object.keys(LOOT).find((spot) => LOOT[spot][0] === id);
  const nameOf = (id) => LOOT[spotOf(id)][1];
  const isGone = (kind, art) => bag.includes(LOOT[`${kind} ${art}`]?.[0]);
  let isHunted = false; // somebody saw it
  const WANTED = 'voortvluchtig';
  let isKnown = read(WANTED, false) === true && bag.length > 0; // every officer knows his face
  let again = 20; // seconds until the next one comes for him
  let isWanted = false; // he got away inside: the poster hangs there when he comes out
  let chase = 0; // the number of the officer who runs now

  // ---------- taking and putting back ----------
  const mark = (kind, one) => one.el.classList.toggle('is-gepikt', isGone(kind, one.art));
  // Every time he comes into a room
  function enter(kind, api) {
    for (const one of api.things) if (LOOT[`${kind} ${one.art}`]) mark(kind, one);
  }
  const canTake = (kind, one) => Boolean(one && LOOT[`${kind} ${one.art}`]) && !isGone(kind, one.art);
  function take(kind, one, api) {
    if (!one) return void api.say(api.me, ['Hier valt niks te pikken. Nou ja, de sfeer.', 'Nothing to steal here. Except the mood.'], 1.8);
    if (!canTake(kind, one)) return void api.say(api.me, isGone(kind, one.art) ? ['Leeg. Wie doet zoiets? O ja.', 'Empty. Who does that? Oh, right.'] : ['Dat past niet in mijn zak. Ik heb het geprobeerd.', 'That does not fit in my pocket. I tried.'], 2);
    const [id, name, line] = LOOT[`${kind} ${one.art}`];
    bag.push(id);
    keep();
    mark(kind, one);
    api.lines.length = 0;
    api.say(api.me, [`*pakt ${name[0]}*`, `*takes ${name[1]}*`], 1.6);
    api.lines.push(line);
    if (kind === 'bureau') {
      api.lines.push(['"Ik zit HIER," zegt de agent.', '"I am sitting RIGHT HERE," says the officer.']);
      setTimeout(() => arrest(true), 4200);
      return;
    }
    const witness = api.guests?.witness();
    if (witness) {
      isHunted = true;
      api.lines.length = 0;
      setTimeout(() => api.guests.shout(witness), 700);
    } else if (isKnown || Math.random() < 0.4 + bag.length * 0.2) {
      isHunted = true;
      api.lines.push(pick([['Buiten roept iemand: "HOUD DE DIEF!"', 'Somebody outside shouts: "STOP THIEF!"'], ['Ik hoor een fluitje. Dat is geen ketel.', 'I hear a whistle. That is not a kettle.']]));
    }
  }
  // E at the empty place. True: it says something itself
  function putBack(kind, one, api) {
    if (!isGone(kind, one.art)) return false;
    const [id, name] = LOOT[`${kind} ${one.art}`];
    bag = bag.filter((other) => other !== id);
    keep();
    mark(kind, one);
    if (!bag.length) { isHunted = isWanted = false; know(false); window.Opsporing?.clear?.(); }
    api.say(api.me, [`Teruggelegd: ${name[0]}. Dat voelt beter.`, `Put back: ${name[1]}. That feels better.`], 2.4);
    unlock('teruggebracht');
    return true;
  }

  // ---------- outside ----------
  // He comes out of the door: when somebody saw it, there is an officer
  const joined = () => { const names = bag.map(nameOf); return [0, 1].map((i) => names.map((one) => one[i]).join(', ').replace(/, ([^,]*)$/, ` ${['en', 'and'][i]} $1`)); };
  function escaped(isIn = false) {
    unlock('voortvluchtig');
    know(true);
    if (!isIn) return void hang();
    isWanted = true;
  }
  function know(isIt) {
    isKnown = isIt;
    write(WANTED, isIt);
    again = 25 + Math.random() * 25;
  }
  // An officer who walks by sees him, or a new one comes. In a room: js/bezoek.js lets him in
  setInterval(() => {
    const w = getPlayer();
    if (!isKnown || !w || document.hidden || isHunted || isRunning) return;
    again -= 1;
    if (w.deep > 0.5) {
      if (again <= 0) { isHunted = true; again = 40; }
      return;
    }
    const cop = again < 15 && walkers.find((one) => one.isCop && !one.isPlayer && one.going === 'walk' && (!one.act || one.isPatrol) && Math.abs(one.x - w.x) < 480);
    if (cop) {
      cop.act?.return();
      cop.isPatrol = false;
      begin(cop, running(cop, ++chase, pick(KNOWN)));
    } else if (again <= 0) send(w, pick(KNOWN));
  }, 1000);
  const KNOWN = [['HÉ! Jij bent van de poster!', 'HEY! You are from the poster!'], ['Dat gezicht ken ik! STAAN BLIJVEN!', 'I know that face! STOP!'], ['Gevonden! Zakken leeg, jij!', 'Found you! Empty your pockets!']];
  let isRunning = false;
  let hunter = null; // the officer who runs
  let news = null;
  window.Vingers.news = () => (news?.thief && news.thief === getPlayer() && !(news.thief.deep > 0) ? news : null);
  function hang() {
    const w = getPlayer();
    if (!w || !bag.length) return;
    const [nl, en] = joined();
    window.Opsporing?.(w.x + 150 * (w.dir || 1), w.person.avatar, [`Pikte ${nl} en was sneller dan de politie`, `Took ${en} and was faster than the police`]);
  }
  // A wanted poster comes off the wall, like the thief does it: js/boef.js
  const EVIDENCE = [['HÉ! DAT IS BEWIJS!', 'HEY! THAT IS EVIDENCE!'], ['Die poster is van de politie! STAAN BLIJVEN!', 'That poster belongs to the police! STOP!']];
  const posterAt = (w) => window.Opsporing?.near(w.x);
  function tear() {
    const w = getPlayer();
    const poster = w && !(w.lift > 0) && posterAt(w);
    if (!poster) return false;
    window.Opsporing.tear(w);
    if (!bag.includes('poster')) bag.push('poster');
    keep();
    w.talk = 0;
    if (poster.isPlayer) know(false);
    say(w, poster.isPlayer ? pick([['*RATS* Nu weet niemand meer hoe ik eruitzie.', '*RIP* Now nobody knows what I look like any more.'], ['*RATS* Mijn goede kant. Die gaat mee.', '*RIP* My good side. That one comes with me.']]) : pick([['*RATS* Voor boven mijn bank.', '*RIP* For above my sofa.'], ['*RATS* Hij hing scheef. Ik help.', '*RIP* It was crooked. I am helping.']]), 2.6);
    if (isRunning) return true;
    const cop = walkers.find((one) => one.isCop && !one.isPlayer && one.going === 'walk' && (!one.act || one.isPatrol) && Math.abs(one.x - w.x) < 600);
    if (cop) {
      cop.act?.return();
      cop.isPatrol = false;
      begin(cop, running(cop, ++chase, pick(EVIDENCE)));
    } else if (Math.random() < 0.4) send(w, pick(EVIDENCE));
    return true;
  }
  function outside() {
    const w = getPlayer();
    if (isWanted) {
      isWanted = false;
      hang();
      if (w) say(w, ['Hé. Die poster hing er net nog niet. Wacht. DAT BEN IK!', 'Hey. That poster was not there before. Wait. THAT IS ME!'], 3.2);
    }
    if (!isHunted || !w || !bag.length) return;
    isHunted = false;
    send(w);
  }
  function send(w, line) {
    again = 30; // in case nobody can come
    const mine = ++chase;
    const { left, right } = window.Wereld?.view() || { left: 0, right: innerWidth };
    const from = w.x - left > right - w.x ? left + 30 : right - 30;
    add({ avatar: { ...Avatar.random(), hat: 'politie' }, lines: [['Doorlopen. Niets te zien.', 'Move along. Nothing to see.']], role: 'cop', isPlain: true }, from).then((cop) => begin(cop, running(cop, mine, line))).catch(() => {});
  }
  function* running(cop, mine, line = ['STAAN BLIJVEN! ZAKKEN LEEG!', 'STOP! EMPTY YOUR POCKETS!']) {
    isRunning = true;
    hunter = cop;
    // For the vlogger, like a robbery of js/boef.js
    const id = bag.at(-1);
    const mineNews = news = { thief: getPlayer(), cop, loot: { name: id ? nameOf(id) : ['iets', 'something'] }, state: 'run' };
    try { yield* hunt(cop, mine, line); } finally {
      const w = getPlayer();
      mineNews.state = w && Math.abs(w.x - cop.x) < 60 ? 'down' : 'gone';
      if (news === mineNews) news = null;
      if (mine === chase) isRunning = false;
    }
  }
  function* hunt(cop, mine, line) {
    say(cop, line, 2);
    const speed = 205; // the player does 260
    let jump = 0;
    for (let time = 0; time < 16; ) {
      const dt = yield;
      time += dt;
      const w = getPlayer();
      if (!w || mine !== chase || !walkers.includes(w)) break;
      if (!bag.length) return say(cop, ['Alles terug? Mooi. Dan ga ik lunchen.', 'All of it back? Good. Then I am off to lunch.'], 2.4);
      const far = w.x - cop.x;
      cop.dir = Math.sign(far) || cop.dir;
      if (w.deep > 0.5) { // he went inside. The officer waits at the door
        cop.pose = { ...Avatar.move(cop.person.avatar, 'idle', time / 2.6), leftArm: 40, rightArm: -40 };
        if (Math.floor(time * 2) % 7 === 0 && cop.talk <= -2) say(cop, ['Ik wacht hier wel. Ik heb een broodje.', 'I will wait here. I have a sandwich.'], 2);
        continue;
      }
      if (Math.abs(far) < 44 && w.lift < 110) return arrest(false, cop);
      if (Math.abs(far) > 8) cop.x += cop.dir * speed * dt;
      cop.step += dt * speed * 0.05;
      jump = Math.abs(far) < 100 && w.lift > 60 ? 1 : 0;
      cop.pose = { ...Avatar.move(cop.person.avatar, 'walk', cop.step / (Math.PI * 2)), rightArm: jump ? 160 : -100, body: 10 };
    }
    say(cop, pick([['Pfff... ik stond... voor een brug.', 'Phew... the bridge... was open.'], ['Goed. Jij wint. Maar ik onthoud je schoenen.', 'Fine. You win. But I will remember your shoes.'], ['Hij is sneller dan mijn formulieren.', 'He is faster than my forms.']]), 2.6);
    for (let time = 0; time < 2.6; time += yield) cop.pose = { body: 34, head: 14, rightArm: -20, leftArm: 20, high: 0.97 + Math.sin(time * 7) * 0.02 };
    const w = getPlayer();
    if (w && mine === chase && bag.length) escaped();
    if (w && !(w.deep > 0) && w.talk <= 0) say(w, ['Ontsnapt! Waarom voelt dit dan niet leuk?', 'Got away! Then why does this not feel nice?'], 2.4);
  }

  // ---------- the police station and the cell ----------
  const WAIT = 30; // seconds in the cell
  let left = 0; // how long he still has to
  let dug = 0;
  let hasSpoon = false;
  let officer = null;
  // An officer who is too short for his desk asks for the stool
  let lifts = 0; // how many pixels he has to go up. 0: he is tall enough
  let stool = ''; // '': it stands there, 'held': player 1 has it, 'down': he stands on it
  let held = null; // its picture, above the player
  let isAsked = false;
  const ASK = [['Hallo? Ik zie alleen bureau. Pakt u dat krukje even?', 'Hello? All I see is desk. Could you get me that stool?'], ['Ja, lach maar. Mag ik dat krukje? Alstublieft?', 'Yes, very funny. Can I have that stool? Please?'], ['Ik ben de korte arm der wet. Krukje, graag.', 'I am the short arm of the law. The stool, please.']];
  // How high the top of his cap is, in avatar units: the first row with something on it
  function highOf(parts) {
    const [canvas, up] = [document.createElement('canvas'), 80];
    Object.assign(canvas, { width: Avatar.WIDTH + 120, height: Avatar.HEIGHT + up });
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.translate(60, up);
    Avatar.paint(ctx, parts, {});
    try {
      const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      for (let i = 3; i < data.length; i += 4) if (data[i] > 60) return canvas.height - Math.floor(i / 4 / canvas.width);
    } catch { /* then he is tall enough */ }
    return Avatar.HEIGHT;
  }
  function measure(api, one) {
    const seen = highOf(one.parts) * 0.75 - 122; // how much of him is above the desk, on a big screen
    lifts = seen < 62 ? Math.min(90, 92 - seen) * api.zoom : 0;
    if (!lifts) return;
    api.things.find((other) => other.art === 'kruk').show();
    const ask = () => {
      if (officer !== one || stool || isAsked || !api.el.isConnected) return;
      if (!api.isQuiet()) return void setTimeout(ask, 700);
      isAsked = true;
      api.say(one, pick(ASK), 3.4);
    };
    setTimeout(ask, bag.length ? 5800 : 2800);
  }
  const isIn = () => left > 0;
  // An officer in the room. He is a person like everybody else, with the cap of js/avatar.js
  const staff = (api, x, dir = -1) => {
    officer = held = null;
    lifts = 0;
    stool = '';
    isAsked = false;
    api.guest({ ...Avatar.random(), hat: 'politie', nature: 'vrolijk' }, x, dir).then((one) => { officer = one; measure(api, one); }).catch(() => {});
  };
  const tellHim = (api, line, seconds) => api.say(officer || api.me, line, seconds);
  // Everything out of his pockets
  function empty() {
    const names = joined();
    bag = [];
    isHunted = isWanted = isRunning = false;
    know(false);
    window.Opsporing?.clear?.();
    keep();
    return names;
  }
  const DOES = {
    kruk(one, api) {
      stool = 'held';
      one.hide();
      held = api.add(ART.kruk, 'binnen-ding binnen-achter');
      held.style.width = `${84 * api.zoom}px`;
      api.say(api.me, ['Er staat iets op: "Eigendom van de korte arm der wet."', 'It says: "Property of the short arm of the law."'], 2.8);
      return true;
    },
    inleveren(one, api) {
      if (stool === 'held') {
        stool = 'down';
        held?.remove();
        held = null;
        tellHim(api, pick([['Aha! Er is een kamer! Dank u. Dit blijft tussen ons.', 'Aha! There is a room! Thank you. This stays between us.'], ['Zo. Nu ben ik weer de lange arm der wet.', 'There. Now I am the long arm of the law again.'], ['Wat bent u groot. O nee. Wat ben IK groot.', 'You are so tall. Oh no. I am so tall.']]), 3);
        return true;
      }
      if (lifts && !stool && !isAsked) {
        isAsked = true;
        tellHim(api, pick(ASK), 3.4);
        return true;
      }
      if (!bag.length) {
        tellHim(api, pick([['Zakken leeg? Goed zo. Koffie?', 'Empty pockets? Good. Coffee?'], ['U wilt iets aangeven? Doe maar: het zout.', 'You want to hand something over? The salt, please.'], ['Ik zoek nog een inbreker. Hij lijkt op iemand die op een inbreker lijkt.', 'I am still looking for a burglar. He looks like somebody who looks like a burglar.']]), 2.6);
        return true;
      }
      const [nl, en] = empty();
      tellHim(api, lifts && !stool ? [`Op de tast dan: ${nl}. Dat gaat allemaal terug.`, `By touch, then: ${en}. All of that goes back.`] : [`Eens kijken: ${nl}. Dat gaat allemaal terug.`, `Let me see: ${en}. All of that goes back.`], 3.4);
      api.lines.push(['Sorry. Mijn vingers deden het.', 'Sorry. My fingers did it.'], ['Ik mag gaan! Ik ga eerlijk leven. Vanaf nu. Of straks.', 'I can go! I will be honest. From now on. Or later.']);
      return true;
    },
    slaap(one, api) {
      if (asleep) return wake(api);
      const zzz = api.add('Zzz', 'cel-zzz');
      zzz.style.left = `${one.x - 150 * api.zoom}px`;
      zzz.style.bottom = `${api.floor + 128 * api.zoom}px`;
      asleep = { bed: one, zzz, time: 0, next: 3.2, dream: 0 };
      Object.assign(api.me, { isHeld: true, dir: -1 });
      api.el.classList.add('is-slapen');
      api.say(api.me, isIn() ? ['Goed dan. Ik aanvaard mijn lot.', 'Fine. I accept my fate.'] : ['Ik mag weg. Maar het ligt net zo lekker.', 'I can go. But I just got comfortable.'], 2.6);
      return true;
    },
    schuif(one, api) { // the spoon
      hasSpoon = true;
      one.hide();
      api.say(api.me, ['Een lepel onder het bed. Dat kan geen toeval zijn.', 'A spoon under the bed. That cannot be a coincidence.'], 2.4);
      return true;
    },
    graafje(one, api) {
      if (!hasSpoon) { api.say(api.me, ['Een mooi uitzicht. Er waait wind achter de poster vandaan...', 'A nice view. There is a draught from behind the poster...'], 2.6); return true; }
      dug += 1;
      api.dig();
      if (dug < 4) {
        api.say(api.me, [['Schep.', 'Scoop.'], ['Schep. Nog driehonderd jaar.', 'Scoop. Three hundred years to go.'], ['Hé! De muur is van karton!', 'Hey! The wall is made of cardboard!']][dug - 1], 1.6);
        return true;
      }
      if (dug === 4) {
        one.hide();
        api.things.find((other) => other.art === 'gat').show();
        api.say(api.me, ['EEN TUNNEL! Zo. Heel rustig.', 'A TUNNEL! There. Very calm.'], 2);
      }
      return true;
    },
    kruip(one, api) {
      left = 0;
      unlock('lepel');
      api.lines.push(['Kippen? Ik ben er. Waar ik ook ben.', 'Chickens? I made it. Wherever this is.']);
      api.go('barn');
      return true;
    },
  };
  // Sleeping in the cell. The time goes four times as fast then
  const DREAMS = [['Zzz... tien koekjes... allemaal eerlijk betaald...', 'Zzz... ten biscuits... all of them paid for...'], ['Zzz... nee agent... dat is mijn eigen hooivork...', 'Zzz... no officer... that is my own pitchfork...'], ['Zzz... de lepel... nee... laat maar...', 'Zzz... the spoon... no... never mind...'], ['Zzz... kom maar, kip... we zijn vrij...', 'Zzz... come on, chicken... we are free...']];
  let asleep = null; // { bed, zzz, time, next, dream }
  function wake(api, line = hasSpoon ? ['Ik lag net lekker.', 'I was so comfortable.'] : ['Au. Er prikt iets. Er glimt iets onder het bed.', 'Ow. Something is poking me. Something shiny, under the bed.']) {
    asleep.zzz.remove();
    asleep = null;
    Object.assign(api.me, { isHeld: false, lift: 0 });
    api.el.classList.remove('is-slapen');
    api.say(api.me, line, 3);
    return true;
  }
  function sleep(dt, api) {
    asleep.time += dt;
    if (asleep.time > 0.6 && (keys.left || keys.right || keys.jump || keys.down)) return void wake(api);
    if (asleep.time > asleep.next) {
      api.say(api.me, DREAMS[asleep.dream++ % DREAMS.length], 2.8);
      asleep.next = asleep.time + 3.4;
    }
    Object.assign(api.me, { x: asleep.bed.x, lift: 9 * api.zoom, pose: { spin: 90, rightArm: 6, leftArm: -4, rightLeg: 2, leftLeg: -3, head: Math.sin(asleep.time * 1.6) * 3, y: 0 } });
  }
  const ROOMS = {
    bureau: {
      name: ['Politiebureau', 'Police station'],
      isLocked: true,
      hello: () => (bag.length ? ['Oeps.', 'Oops.'] : ['Ik kom vrijwillig. Alleen kijken.', 'I came by myself. Just looking.']),
      exit: { art: 'deur', wide: 86, name: ['Naar buiten', 'Outside'], to: () => (bag.length || stool === 'held' ? false : null), no: () => (stool === 'held' ? ['Nee. Een krukje van de politie pikken, dat gaat zelfs mij te ver.', 'No. Stealing a stool from the police is too much, even for me.'] : ['Eerst mijn zakken leegmaken. Bij de balie.', 'First I have to empty my pockets. At the desk.']) },
      things: [
        { art: 'bak', at: 0.2, wide: 116, name: ['Gevonden voorwerpen', 'Lost property'], does: 'shake', lines: [['Eén sok, een half gebit en een kaasstengel.', 'One sock, half a set of teeth and a cheese straw.'], ['Hier ligt mijn waardigheid.', 'Here is my dignity.']] },
        { art: 'balie', at: 0.48, wide: 280, name: () => (stool === 'held' ? ['Krukje neerzetten', 'Put the stool down'] : bag.length ? ['Alles teruggeven', 'Give everything back'] : ['Balie', 'Desk']), does: 'inleveren', lines: [['...', '...']] },
        { art: 'kruk', at: 0.31, wide: 84, name: ['Krukje', 'Stool'], does: 'kruk', when: () => false, lines: [['...', '...']] }, // only for a short officer: measure()
        { art: 'donuts', at: 0.74, wide: 116, name: ['Donuts van de agent', 'The officer\'s donuts'], does: 'shake', lines: [['Er zit een briefje op: "GETELD."', 'There is a note: "COUNTED."'], ['Ze ruiken naar bewijs.', 'They smell of evidence.']] },
        { art: 'celdeur', at: 0.94, wide: 106, name: ['De cel', 'The cell'], does: 'shake', lines: [['Op slot. Van deze kant is dat fijn.', 'Locked. From this side that is nice.'], ['Bezoekuur is afgeschaft. Niemand kwam.', 'Visiting hours were cancelled. Nobody came.']] },
      ],
      start(api) {
        staff(api, api.width * 0.52);
        if (bag.length) setTimeout(() => { if (officer && bag.length) api.say(officer, ['Zo. Alles op de balie, graag. Ook de kruimels.', 'Right. Everything on the desk, please. The crumbs too.'], 3); }, 2600);
      },
      step(dt, api) {
        const { me } = api;
        if (held) {
          held.style.left = `${me.x}px`;
          held.style.bottom = `${api.floor + me.lift + 190 * api.zoom}px`;
          me.pose = { ...me.pose, rightArm: 164, leftArm: -164 };
        }
        if (officer && stool === 'down') officer.lift += (lifts - officer.lift) * Math.min(1, dt * 6);
      },
    },
    cel: {
      name: ['De cel', 'The cell'],
      isLocked: true,
      hello: () => (isIn() ? ['Dit is kleiner dan op de foto\'s.', 'This is smaller than in the pictures.'] : ['Ik ben hier vrijwillig. Dat zeggen ze allemaal.', 'I am here by choice. They all say that.']),
      exit: { art: 'celdeur', wide: 106, name: () => (isIn() ? [`Op slot. Nog ${Math.ceil(left)} tellen`, `Locked. ${Math.ceil(left)} seconds to go`] : ['De deur is open', 'The door is open']), to: () => (isIn() ? false : null), no: () => [`Op slot. Nog ${Math.ceil(left)} tellen. Ik tel ze allemaal.`, `Locked. ${Math.ceil(left)} seconds to go. I count them all.`] },
      things: [
        { art: 'emmer', at: 0.2, wide: 74, name: ['Emmer', 'Bucket'], does: 'shake', lines: [['Ik ga er niet naar vragen.', 'I am not going to ask.'], ['Dit is een hoed. Dat heb ik besloten.', 'This is a hat. I have decided.']] },
        { art: 'bed', at: 0.48, wide: 230, name: () => (asleep ? ['Opstaan', 'Get up'] : isIn() ? ['Slapen, en je lot aanvaarden', 'Sleep, and accept your fate'] : ['Nog even slapen', 'Sleep a bit more']), does: 'slaap', isFirst: true, lines: [['Hard. Net als het leven.', 'Hard. Like life.'], ['Er ligt iets onder dat glimt.', 'Something shiny is lying under it.']] },
        { art: 'lepel', at: 0.63, wide: 60, name: ['Iets dat glimt', 'Something shiny'], does: 'schuif', when: () => !hasSpoon, lines: [['...', '...']] },
        { art: 'affiche', at: 0.86, wide: 122, up: 24, name: ['Poster van een strand', 'Poster of a beach'], does: 'graafje', when: () => dug < 4, lines: [['...', '...']] },
        { art: 'gat', at: 0.86, wide: 122, up: 24, name: ['Tunnel', 'Tunnel'], does: 'kruip', when: () => dug >= 4, lines: [['...', '...']] },
      ],
      start() { asleep = null; },
      step(dt, api) {
        if (asleep) sleep(dt, api);
        if (!isIn()) return;
        left = Math.max(0, left - dt * (asleep ? 4 : 1));
        if (left) return;
        if (asleep) {
          unlock('lot');
          return void wake(api, ['*klik* "Wakker worden! U mag gaan. ...Wilt u ontbijt?"', '*click* "Wake up! You can go. ...Would you like breakfast?"']);
        }
        api.say(api.me, ['*klik* "Je mag gaan. En niet meer pikken!"', '*click* "You can go. And no more stealing!"'], 3.4);
      },
    },
  };
  window.Binnen.add(ROOMS, ART, DOES);

  // The walls: js/inrichting.js
  const walls = window.Inrichting;
  walls?.add('bureau', [
    { kind: 'raam', at: 0.1, up: 230, wide: 160, high: 176, html: walls.window },
    { kind: 'bord', at: 0.48, up: 330, wide: 270, html: () => `<h3><span lang="nl">Gezocht</span><span lang="en">Wanted</span></h3><p><b><span lang="nl">Inbreker</span><span lang="en">Burglar</span></b><b>3 🍪</b></p>${isKnown ? '<p><b><span lang="nl">Jij</span><span lang="en">You</span></b><b>9 🍪</b></p>' : ''}<p><b><span lang="nl">Mijn pen</span><span lang="en">My pen</span></b><b>5 🍪</b></p>` },
    { at: 0.73, up: 330, wide: 100, html: walls.clock },
    walls.tube(0.27), walls.tube(0.86),
  ]);
  walls?.add('cel', [
    { kind: 'raam', at: 0.34, up: 270, wide: 150, high: 165, html: () => `${walls.window()}<i class="kamer-tralies"></i>` },
    { kind: 'turf', at: 0.6, up: 240, wide: 170, html: walls.svg('170 90', '<path fill="none" stroke="#e9e3f7" d="M12 16v50M24 16v50M36 16v50M48 16v50M4 58L58 24M84 16v50M96 16v50M108 16v50M120 16v50M76 58l54-34M148 16v50"/>') },
    walls.lamp(0.72),
  ]);

  return {
    LOOT, tear, posterAt, enter, canTake, take, putBack, outside,
    count: () => bag.length,
    loot: () => bag.map((id) => [id, nameOf(id)]), // js/hokje.js: it is on the floor there
    isHunted: () => isHunted,
    lose() { isHunted = false; escaped(true); }, // the officer in the room gave up
    catch: () => arrest(true),
    // For the queue of js/hokje.js. hold: nobody runs after him for now, and who did. wake: they do again. pursue: this officer does
    hold() {
      const was = { isHunted: isHunted || isRunning, hunter: isRunning && walkers.includes(hunter) ? hunter : null };
      chase += 1;
      isRunning = isHunted = false;
      again = 90;
      return was;
    },
    wake() { isHunted = true; },
    pursue: (cop) => running(cop, ++chase),
    // Where he goes when they have him
    sentence(isCaught) {
      chase += 1;
      if (isCaught && bag.length >= MUCH) {
        empty();
        left = WAIT;
        dug = 0;
        hasSpoon = false;
        return 'cel';
      }
      return 'bureau';
    },
    stop() { chase += 1; isRunning = false; },
  };
};
