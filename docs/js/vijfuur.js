// Is het al vijf uur? (Is It Five Yet?): you are Monday, the clock in the office. You only tick when nobody is looking at you.
//
// Everybody on the floor looks at a point on the wall, and the light between their eyes and that point is what they see. Is the
// clock in that light, then the time stands still and they sigh. The meter full of sighs: everybody goes home sick, game over.
// Five o'clock: the next Monday, with somebody new and a present that you choose to be liked (GIFTS).
// The longer nobody sees you, the faster you tick. And time flies when you are having fun: next to something nice (FUN) it goes
// much faster, but the others want to see that too.
//
// Somebody new: a line in PEOPLE, how he looks around in LOOKS, his face in drawPerson. Something that happens: a line in EVENTS.
// The world has about the same number of units on every screen (AREA), in the shape of the screen.

(function () {
  const $ = (id) => document.getElementById(id);
  const both = ([nl, en]) => `<span lang="nl">${nl}</span><span lang="en">${en}</span>`;
  const say = ([nl, en]) => (document.documentElement.lang === 'en' ? en : nl);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const between = (low, high) => low + Math.random() * (high - low);
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const shuffle = (list) => list.map((one) => [Math.random(), one]).sort((a, b) => a[0] - b[0]).map(([, one]) => one);
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- settings ----------
  const AREA = 960 * 540;
  const MORNING = 9 * 60;
  const FIVE = 17 * 60;
  const RADIUS = 30; // of the clock
  const SPOT = 46; // how big the point is that somebody looks at
  const TICK = 7.6; // minutes of the office in one second
  const FLOW = 13; // seconds unseen until you tick twice as fast
  const NICE = 2.6; // how much faster next to something nice
  const NICE_AREA = 84;
  const HIDING = 44; // this close to the middle of the plant nobody sees you
  const SIGH = 27; // the meter is 100. This is one second with one person who sees you
  const FIRST_SIGH = 4; // and this at the moment that you are seen
  const GENTLE = [0.65, 0.85]; // the first Mondays the sighs count for less, after that for more every week
  const CALM_DOWN = 1.1; // a second, when nobody sees you
  const WEEKEND = 35; // what a weekend takes off the meter
  const HARDER = 0.09; // everybody looks around this much faster every week
  const KEY_SPEED = 430;
  const TOP_SPEED = 900;
  const DRAG = 1.35; // a finger moves less than the clock

  // name, and what you have to know about him
  const PEOPLE = {
    receptie: { name: ['Receptie', 'Reception'], text: ['Kijkt rustig heen en weer.', 'Looks calmly back and forth.'] },
    boekhouding: { name: ['De boekhouder', 'The accountant'], text: ['Kijkt af en toe op. Let op de stippellijn.', 'Looks up now and then. Mind the dotted line.'] },
    stagiair: { name: ['De stagiair', 'The intern'], text: ['Alles wat beweegt, dat ziet hij.', 'If it moves, he sees it.'] },
    it: { name: ['IT', 'IT'], text: ['Eén oog per beeldscherm.', 'One eye for each screen.'] },
    jij: { name: ['Jij', 'You'], text: ['Ja, jij kijkt ook steeds op de klok.', 'Yes, you keep looking at the clock too.'] },
    thuiswerker: { name: ['De thuiswerker', 'Working from home'], text: ['Je beeld hapert.', 'Your video is freezing.'] },
    baas: { name: ['De baas', 'The boss'], text: ['Is naar je op zoek. Langzaam, met grote ogen.', 'Is looking for you. Slowly, with big eyes.'] },
    hond: { name: ['De kantoorhond', 'The office dog'], text: ['Vindt je WEL leuk! Laat hem kijken.', 'DOES like you! Let him look.'] },
  };
  const FIRST = ['receptie', 'boekhouding'];
  const LATER = ['stagiair', 'it', 'jij', 'thuiswerker'];
  const BOSS_DAY = 5;

  const GIFTS = {
    taart: { most: 2, name: ['Appeltaart', 'Apple pie'], text: ['Leuke dingen duren langer', 'Nice things last longer'] },
    was: { most: 2, name: ['Op 90 gewassen', 'Washed too hot'], text: ['Je bent een maatje kleiner', 'You are a size smaller'] },
    kapper: { most: 2, name: ['Kappersbon', 'Haircut voucher'], text: ['Iedereen een pony: ze zien minder', 'A fringe for all: they see less'] },
    cafe: { most: 3, name: ['Cafeïnevrije koffie', 'Decaf'], text: ['Iedereen kijkt trager. Vertel het niemand', 'All eyes are slower. Tell nobody'] },
    broodjes: { most: 9, name: ['Worstenbroodjes', 'Sausage rolls'], text: ['Alle zuchten zijn vergeten', 'All sighs are forgotten'] },
    zomertijd: { most: 2, name: ['De zomertijd', 'Summer time'], text: ['Elke maandag begint een uur later', 'Every Monday starts an hour later'] },
    koekjes: { most: 2, name: ['Hondenkoekjes', 'Dog biscuits'], text: ['De hond blijft veel langer wakker', 'The dog stays awake much longer'] },
    mop: { most: 3, name: ['Een mop', 'A joke'], text: ['Om de eerste blik van de dag lachen ze', 'They laugh about the first look of the day'] },
    plant: { most: 2, name: ['Kantoorplant', 'Office plant'], text: ['Je kunt erachter staan, tot hij kaal is', 'You can hide behind it, until it is bare'] },
  };

  const FUN = {
    taart: ['Er is taart!', 'There is cake!'],
    eenden: ['Eendjes op de vensterbank!', 'Ducklings on the window sill!'],
    printer: ['De printer doet het in één keer!', 'The printer works first time!'],
    ballon: ['Er vliegt een ballon door kantoor!', 'A balloon is floating through the office!'],
    kat: ['Een filmpje van een kat!', 'A video of a cat!'],
  };

  // day: from which Monday. Every event is in the bag once (or as often as `times`), and when it is empty a new bag comes
  const EVENTS = {
    fun: { day: 1, times: 3 },
    coffee: { day: 1, times: 2 },
    question: { day: 1, times: 1 },
    meeting: { day: 2, times: 1 },
    friday: { day: 2, times: 1 },
    drill: { day: 3, times: 1 },
    winter: { day: 3, times: 1, once: true },
    love: { day: 4, times: 1, once: true },
  };

  const JOKES = [
    ['Iedereen klapt! Voor vrijdag, blijkt later.', 'Everybody claps! For Friday, it turns out.'],
    ['Iemand zei gedag. Tegen de plant, maar jij stond ernaast.', 'Somebody said goodbye. To the plant, but you were next to it.'],
    ['Je buurman zondag ging weer te laat naar bed. De muren zijn dun.', 'Your neighbour Sunday went to bed too late again. The walls are thin.'],
    ['Dinsdag doet precies hetzelfde. Over dinsdag klaagt niemand.', 'Tuesday does exactly the same. Nobody complains about Tuesday.'],
    ['De koffie is klaar. Iedereen is weg.', 'The coffee is ready. Everybody has left.'],
    ['Vrijdag deed niets en kreeg een liedje.', 'Friday did nothing and got a song.'],
    ['Woensdag vraagt of je je mail al hebt gezien.', 'Wednesday asks if you have seen the email yet.'],
    ['Je kreeg een kaart: "Tot nooit!" Met een hartje.', 'You got a card: "See you never!" With a heart.'],
  ];
  const VERDICTS = [
    [1, 'Het was pas de eerste. Er komen er nog tweeënvijftig.', 'It was only the first one. There are fifty-two more.'],
    [2, 'Niemand heeft je gemist. Dat is voor jou een compliment.', 'Nobody missed you. For you that is a compliment.'],
    [3, '"Het viel mee," zei iemand. Je hebt het ingelijst.', '"It was not that bad," somebody said. You framed it.'],
    [5, 'Vrijdag vraagt om tips.', 'Friday asks you for advice.'],
    [7, 'Er is een petitie voor een tweede maandag per week.', 'There is a petition for a second Monday every week.'],
  ];
  const HOPES = [
    ['Doe alsof ik er niet ben!', 'Pretend I am not here!'],
    ['Al bijna dinsdag, hè?', 'Almost Tuesday, right?'],
    ['Leuk weekend gehad?', 'Had a nice weekend?'],
    ['Nieuwe strik. Voor jullie.', 'New bow tie. For you.'],
  ];
  const CAUGHT = [
    ['Eh... hoi!', 'Er... hi!'],
    ['Niet kijken!', 'Do not look!'],
    ['Ik doe mijn best!', 'I am trying!'],
    ['Taart?', 'Cake?'],
  ];

  // ---------- the world ----------
  let W = 960;
  let H = 540;
  let scale = 1;
  let dots = 1;
  let ceiling = 60; // below the bar with the time
  let desk = 60;
  let game = null;
  let isMuted = false;
  try { isMuted = localStorage.getItem('vijfuur-stil') === '1'; } catch { /* no storage */ }

  const screen = () => $('game').dataset.screen;
  const radius = (g) => RADIUS * 0.82 ** (g.gifts.was || 0);
  const has = (g, kind) => g.people.some((p) => p.kind === kind);

  function bounds(g) {
    const r = radius(g) + 4;
    const low = H - desk - 112 * peopleSize(g) - r;
    if (!g.isDemo) return { left: r, right: W - r, top: ceiling + r + 8, bottom: low };
    return W > H ? { left: W * 0.6, right: W - r, top: r + 20, bottom: low } : { left: r, right: W - r, top: H * 0.56, bottom: low };
  }
  const peopleSize = (g) => Math.min(1, W / g.people.length / 84);

  // Spread everybody over the width again
  function seat(g) {
    const size = peopleSize(g);
    g.people.forEach((p, i) => {
      p.x = (W * (i + 0.5)) / g.people.length;
      p.size = size;
      p.eyeY = H - desk + 8 - 60 * size;
    });
  }

  function person(kind) {
    return { kind, x: 0, eyeY: 0, size: 1, look: { x: W / 2, y: H / 2 }, second: { x: W / 2, y: H / 2 }, goal: null, state: 'rest', timer: between(0.4, 1.6), phase: Math.random() * 9, on: 0, wants: false, interest: 0, sigh: 0, blink: between(1, 5), hidden: 0 };
  }

  function newGame(isDemo = false) {
    const g = {
      isDemo, day: isDemo ? 3 : 1, time: MORNING, best: 0, sighs: 0, flow: 0, speed: 1, seen: 0, seenBy: [], gifts: {}, people: [], pool: shuffle(LATER), happened: {}, bag: [],
      clock: { x: W / 2, y: H * 0.4, vx: 0, vy: 0 }, goal: { x: W / 2, y: H * 0.4 }, clockTime: 0, grace: 0, lookedAt: 0, tick: 0,
      spot: null, coffee: null, friday: null, crowd: null, plant: null, meeting: 0, drill: 0, sip: 0, love: 0, laugh: 0, jokes: 0, party: 0, clean: 0, isClean: true,
      bits: [], bubbles: [], stats: { sighs: 0, longest: 0, unseen: 0, coffee: 0, fun: 0 }, hint: 0, moved: 0, news: '', newsTime: 0,
    };
    for (const kind of isDemo ? ['receptie', 'boekhouding', 'hond', 'it'] : FIRST) g.people.push(person(kind));
    newDay(g);
    return g;
  }

  function newDay(g) {
    g.time = MORNING + 60 * (g.gifts.zomertijd || 0);
    Object.assign(g, { spot: null, coffee: null, friday: null, crowd: null, meeting: 0, drill: 0, sip: 0, love: 0, laugh: 0, flow: 0, unseen: 0, party: 0, isClean: true, grace: g.day === 1 && !g.isDemo ? 3 : 1.8, nextEvent: 5, jokes: g.gifts.mop || 0, bubbles: [] });
    for (const p of g.people) Object.assign(p, { state: 'rest', timer: between(0.5, 2), on: 0, hidden: 0, wants: false });
    seat(g);
    const area = bounds(g);
    g.goal = { x: (area.left + area.right) / 2, y: (area.top + area.bottom) / 2 };
    if (g.gifts.plant) g.plant = { x: between(area.left + 60, area.right - 60), y: between(area.top + 50, area.bottom - 10), leaves: 5 * g.gifts.plant, most: 5 * g.gifts.plant };
    g.newest = g.day === 1 ? FIRST : g.newest || [];
    if (!g.isDemo) for (const p of g.people) p.intro = g.newest.includes(p.kind) ? 5 : 0;
  }

  // Who comes in on this Monday
  function hire(g) {
    const fresh = [];
    if (g.day === 2) fresh.push('hond');
    if (g.day === BOSS_DAY) fresh.push('baas');
    else if (g.pool.length) fresh.push(g.pool.pop());
    for (const kind of fresh) g.people.splice(Math.floor(Math.random() * (g.people.length + 1)), 0, person(kind));
    g.newest = fresh;
    return fresh;
  }

  // ---------- what everybody looks at ----------
  function wall(g) { // a place on the wall, more often a place that matters
    const area = bounds(g);
    if (g.spot && Math.random() < 0.4) return { x: g.spot.x, y: g.spot.y };
    if (g.coffee && Math.random() < 0.25) return { x: g.coffee.x, y: g.coffee.y };
    if (Math.random() < 0.45) return { x: g.clock.x + between(-70, 70), y: g.clock.y + between(-50, 50) };
    return { x: between(area.left, area.right), y: between(area.top, area.bottom) };
  }
  function move(point, goal, distance) {
    const dx = goal.x - point.x;
    const dy = goal.y - point.y;
    const far = Math.hypot(dx, dy);
    if (far <= distance) return Object.assign(point, { x: goal.x, y: goal.y }) && true;
    point.x += (dx / far) * distance;
    point.y += (dy / far) * distance;
    return false;
  }
  // rest, then a dotted line to the next place (warn), and then look
  function glance(p, g, dt, pace, choose, [rest, warn, look]) {
    p.timer -= dt * pace;
    p.wants = p.state === 'look';
    if (p.timer > 0) return;
    if (p.state === 'rest') {
      p.goal = choose();
      p.state = 'warn';
      p.timer = warn;
    } else if (p.state === 'warn') {
      Object.assign(p.look, p.goal);
      p.state = 'look';
      p.timer = look;
    } else {
      p.state = 'rest';
      p.timer = rest * between(0.7, 1.3);
    }
  }
  const LOOKS = {
    receptie(p, g, dt, pace) {
      const area = bounds(g);
      p.wants = true;
      p.phase += dt * pace * 0.62;
      const middle = (area.left + area.right) / 2;
      move(p.look, { x: middle + Math.sin(p.phase) * (area.right - area.left) * 0.48, y: area.top + (area.bottom - area.top) * (0.42 + 0.36 * Math.sin(p.phase * 0.43)) }, dt * 420);
    },
    boekhouding(p, g, dt, pace) {
      glance(p, g, dt, pace, () => wall(g), [1.5, 1, 1.7]);
    },
    jij(p, g, dt, pace) {
      glance(p, g, dt, pace, () => ({ x: g.clock.x, y: g.clock.y }), [2.4, 1.1, 1.3]);
    },
    stagiair(p, g, dt, pace) {
      const speed = Math.hypot(g.clock.vx, g.clock.vy);
      p.interest = clamp(p.interest + dt * (speed > 70 ? 1.6 : -0.75), 0, 1.5);
      p.wants = true;
      if (p.interest > 0.45) p.goal = { x: g.clock.x, y: g.clock.y };
      else if (!p.goal || move({ ...p.look }, p.goal, 1)) p.goal = wall(g);
      move(p.look, p.goal, dt * pace * (p.interest > 0.45 ? 165 : 60));
    },
    it(p, g, dt, pace) {
      p.wants = true;
      p.goal ||= wall(g);
      p.goal2 ||= wall(g);
      if (move(p.look, p.goal, dt * pace * 95)) p.goal = wall(g);
      if (move(p.second, p.goal2, dt * pace * 75)) p.goal2 = wall(g);
    },
    thuiswerker(p, g, dt, pace) { // stands still, and then he is suddenly somewhere else
      p.wants = true;
      p.timer -= dt * pace;
      p.goal ||= wall(g);
      if (p.timer > 0) return;
      Object.assign(p.look, p.goal);
      p.goal = wall(g);
      p.timer = 2.4;
    },
    baas(p, g, dt, pace) {
      p.wants = true;
      move(p.look, g.clock, dt * pace * 58);
    },
    hond(p, g, dt) {
      p.timer -= dt;
      p.wants = p.state === 'look';
      if (p.wants) move(p.look, g.clock, dt * 110);
      if (p.timer > 0) return;
      p.state = p.wants ? 'rest' : 'look';
      p.timer = p.wants ? 6.5 : 4 + 4 * (g.gifts.koekjes || 0);
      if (!p.wants) p.look = wall(g);
    },
  };

  const spotSize = (g, p) => SPOT * (p.kind === 'baas' ? 1.4 : p.kind === 'it' ? 0.74 : 1) * 0.85 ** (g.gifts.kapper || 0) * (g.meeting > 0 ? 0.6 : 1);
  function beams(g, p) {
    const size = spotSize(g, p);
    if (p.kind !== 'it') return [{ x: p.x, y: p.eyeY, to: p.look, size }];
    return [{ x: p.x - 11 * p.size, y: p.eyeY, to: p.look, size }, { x: p.x + 11 * p.size, y: p.eyeY, to: p.second, size }];
  }
  // How far a place is from the edge of the light. Below 0: in it
  function gap({ x, y, to, size }, place) {
    const dx = to.x - x;
    const dy = to.y - y;
    const along = clamp(((place.x - x) * dx + (place.y - y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    return Math.hypot(place.x - x - dx * along, place.y - y - dy * along) - (6 + (size - 6) * along);
  }
  const isFriend = (g, p) => p.kind === 'hond' || g.love > 0;

  function lookAround(g, dt) {
    const pace = (1 + HARDER * (g.day - 1)) * 0.86 ** (g.gifts.cafe || 0) * (g.meeting > 0 ? 0.55 : 1);
    for (const p of g.people) {
      p.sigh = Math.max(0, p.sigh - dt);
      p.intro = Math.max(0, (p.intro || 0) - dt);
      p.blink = p.blink < -0.12 ? between(1.5, 6) : p.blink - dt;
      p.hidden = clamp(p.hidden + dt * (g.drill > 0 ? 1.6 : -1.6), 0, 1);
      const isBusy = g.grace > 0 || g.drill > 0 || g.sip > 0 || g.laugh > 0 || g.party > 0;
      if (g.friday && p.kind !== 'hond') {
        p.wants = true;
        p.isAway = true;
        move(p.look, { x: g.friday.x, y: g.friday.y - 40 }, dt * 620);
        move(p.second, { x: g.friday.x, y: g.friday.y - 40 }, dt * 620);
      } else if (g.crowd && g.crowd.wait <= 0 && p.kind !== 'hond') {
        p.wants = true;
        p.isAway = true;
        move(p.look, g.crowd, dt * 1100);
        move(p.second, g.crowd, dt * 1100);
      } else {
        if (p.isAway) Object.assign(p, { isAway: false, state: 'rest', timer: between(0.6, 1.8), goal: null, goal2: null });
        LOOKS[p.kind](p, g, dt, pace);
      }
      const isOn = p.wants && !isBusy;
      p.on = clamp(p.on + dt * (isOn ? 5 : -7), 0, 1);
    }
  }

  // ---------- things that happen ----------
  function tell(g, text, seconds = 3.5) {
    if (g.isDemo) return;
    g.news = text;
    g.newsTime = seconds;
    $('news').innerHTML = both(text);
  }
  function bubble(g, x, y, text, seconds = 1.8) {
    if (g.isDemo) return;
    g.bubbles.push({ x, y, text, time: seconds, most: seconds });
    if (g.bubbles.length > 4) g.bubbles.shift();
  }
  function place(g) { // not on top of the clock, or of something else
    const area = bounds(g);
    let best;
    for (let i = 0; i < 8; i += 1) {
      const one = { x: between(area.left + 30, area.right - 30), y: between(area.top + 24, area.bottom - 14) };
      const other = g.spot || g.coffee;
      const isTaken = other && Math.hypot(one.x - other.x, one.y - other.y) < 150;
      const far = Math.hypot(one.x - g.clock.x, one.y - g.clock.y) + (isTaken ? 9999 : 0);
      if (!best || Math.abs(far - 260) < Math.abs(best.far - 260)) best = { ...one, far };
    }
    return best;
  }
  const HAPPEN = {
    fun(g) {
      const kind = pick(Object.keys(FUN).filter((one) => one !== g.lastFun));
      g.lastFun = kind;
      g.spot = { ...place(g), kind, time: 6 + 3 * (g.gifts.taart || 0), age: 0 };
      tell(g, FUN[kind]);
      play.fun();
    },
    coffee(g) {
      g.coffee = { ...place(g), full: 0, wait: between(0.6, 2), time: 6 };
      tell(g, ['De koffie is bijna klaar...', 'The coffee is almost ready...']);
    },
    question(g) {
      const asker = pick(g.people.filter((p) => p.kind !== 'hond'));
      g.crowd = { x: g.clock.x, y: g.clock.y, wait: 1.5, time: 1.7 };
      bubble(g, asker.x, asker.eyeY - 60 * asker.size, ['Is het al vijf uur?', 'Is it five yet?'], 2.2);
      tell(g, ['Iedereen kijkt zo naar deze plek. Wegwezen!', 'Everybody is about to look at this spot. Get out!'], 3);
      play.warn();
    },
    meeting(g) {
      g.meeting = 7;
      tell(g, ['Vergadering. Dit had een mailtje kunnen zijn.', 'A meeting. This could have been an email.'], 6);
      play.low();
    },
    friday(g) {
      const side = Math.random() < 0.5 ? 1 : -1;
      const area = bounds(g);
      g.friday = { x: side > 0 ? -70 : W + 70, y: clamp(area.bottom - 20, area.top + 60, H), side, said: false };
      tell(g, ['Vrijdag komt binnen! Iedereen kijkt.', 'Friday walks in! Everybody looks.'], 5);
      play.clap(1.6);
    },
    drill(g) {
      g.drill = 5.5;
      tell(g, ['Brandoefening! Iedereen naar buiten. Jij ook, maar jij bent een klok.', 'Fire drill! Everybody out. You too, but you are a clock.'], 5);
      play.bell(3);
    },
    winter(g) {
      if (g.time < MORNING + 150) return false;
      g.time -= 60;
      tell(g, ['Verrassing: wintertijd! Het is weer een uur vroeger.', 'Surprise: winter time! It is an hour earlier again.'], 5);
      for (const p of g.people) sighFrom(g, p);
      play.low();
      return true;
    },
    love(g) {
      g.love = 6;
      const fan = pick(g.people.filter((p) => p.kind !== 'hond'));
      bubble(g, fan.x, fan.eyeY - 60 * fan.size, ['Ik vind maandag eigenlijk best leuk.', 'I actually quite like Monday.'], 5);
      tell(g, ['Wacht. Ze vinden je LEUK? Snel, laat je zien!', 'Wait. They LIKE you? Quick, let them see you!'], 6);
      play.fun();
    },
  };
  const isQuiet = (g) => !g.friday && !g.crowd && !g.drill && !g.love && !g.meeting;

  function happen(g, dt) {
    g.nextEvent -= dt;
    if (g.nextEvent <= 0 && isQuiet(g)) {
      if (!g.bag.length) g.bag = shuffle(Object.entries(EVENTS).filter(([id, e]) => g.day >= e.day && !(e.once && g.happened[id])).flatMap(([id, e]) => Array(e.times).fill(id)));
      let id = g.bag.pop();
      if (!g.isDemo && g.day === 1 && !g.happened.fun) id = 'fun'; // the first thing you see is something nice
      if ((id === 'fun' && g.spot) || (id === 'coffee' && g.coffee)) g.nextEvent = 0.5;
      else if (g.isDemo && id !== 'fun') g.nextEvent = 1;
      else {
        if (HAPPEN[id](g) !== false) g.happened[id] = true;
        g.nextEvent = between(5, 8);
      }
    }
    for (const name of ['meeting', 'drill', 'sip', 'love', 'laugh', 'grace']) g[name] = Math.max(0, g[name] - dt);

    if (g.spot) {
      g.spot.age += dt;
      g.spot.time -= dt;
      if (g.spot.time <= 0) g.spot = null;
    }
    if (g.coffee) coffee(g, g.coffee, dt);
    if (g.crowd) {
      if (g.crowd.wait > 0) g.crowd.wait -= dt;
      else g.crowd.time -= dt;
      if (g.crowd.time <= 0) {
        if (Math.hypot(g.crowd.x - g.clock.x, g.crowd.y - g.clock.y) > 110) bubble(g, g.crowd.x, g.crowd.y, ['Waar is die klok nou?', 'Where did that clock go?']);
        g.crowd = null;
      }
    }
    if (g.friday) {
      const f = g.friday;
      f.x += f.side * dt * Math.max(105, W / 8.5);
      if (!f.said && (f.x - W / 2) * f.side > -60) {
        f.said = true;
        bubble(g, f.x, f.y - 84, pick([['Maandag! Je ziet er moe uit.', 'Monday! You look tired.'], ['Ik ben er even. Ik ga zo weer.', 'Just dropping by. Leaving soon.'], ['Niet klappen, joh. Nou, vooruit.', 'Please, no applause. Oh, go on.']]), 2.4);
      }
      if (f.x < -90 || f.x > W + 90) {
        g.friday = null;
        bubble(g, g.clock.x, g.clock.y, ['Hij doet NIKS!', 'He does NOTHING!'], 2);
      }
    }
  }

  function coffee(g, c, dt) {
    if (c.full < 0.99) c.full = Math.min(0.99, c.full + dt / 3.2);
    else if (c.wait > 0) c.wait -= dt; // 99%, as always
    else {
      if (c.full < 1) {
        c.full = 1;
        tell(g, ['De koffie is klaar! Pak hem!', 'The coffee is ready! Grab it!']);
        play.fun();
      }
      c.time -= dt;
    }
    if (c.time <= 0) g.coffee = null;
    if (Math.hypot(c.x - g.clock.x, c.y - g.clock.y) > 34 + radius(g)) return;
    if (c.full < 1) {
      if (!c.said) bubble(g, c.x, c.y - 30, ['Nog niet!', 'Not yet!'], 1);
      c.said = true;
      return;
    }
    g.coffee = null;
    g.sip = 2.8;
    g.sighs = Math.max(0, g.sighs - 14);
    g.stats.coffee += 1;
    tell(g, ['Koffie voor iedereen! Even kijkt er niemand.', 'Coffee for everybody! For a moment nobody looks.']);
    play.coffee();
    burst(g, c.x, c.y, ['#ffffff', '#c98d5a', '#fff3d6'], 14);
  }

  function burst(g, x, y, colors, count) {
    for (let i = 0; i < (isCalm ? count / 3 : count); i += 1) {
      const turn = Math.random() * Math.PI * 2;
      const speed = between(60, 260);
      g.bits.push({ x, y, vx: Math.cos(turn) * speed, vy: Math.sin(turn) * speed - 90, color: pick(colors), time: between(0.6, 1.3), size: between(4, 9), turn });
    }
  }
  function sighFrom(g, p) {
    p.sigh = 1.1;
    if (g.isDemo) return;
    g.bubbles.push({ x: p.x, y: p.eyeY - 46 * p.size, text: pick([['*zucht*', '*sigh*'], ['Pffff', 'Pffff'], ['Pas zo laat?', 'Is that all?'], ['Nou zeg', 'Oh dear'], ['Maandag...', 'Monday...']]), time: 1.1, most: 1.1, isSigh: true });
    if (g.bubbles.length > 6) g.bubbles.shift();
  }

  // ---------- one step in time ----------
  function moveClock(g, dt) {
    const area = bounds(g);
    g.goal.x = clamp(g.goal.x, area.left, area.right);
    g.goal.y = clamp(g.goal.y, area.top, area.bottom);
    const { clock, goal } = g;
    const far = Math.hypot(goal.x - clock.x, goal.y - clock.y);
    const step = Math.min(far, Math.min(TOP_SPEED, far * 22) * dt);
    const vx = far > 0.01 ? ((goal.x - clock.x) / far) * step : 0;
    const vy = far > 0.01 ? ((goal.y - clock.y) / far) * step : 0;
    clock.x += vx;
    clock.y += vy;
    const smooth = Math.min(1, dt * 14);
    clock.vx += (vx / dt - clock.vx) * smooth;
    clock.vy += (vy / dt - clock.vy) * smooth;
    g.moved += step;
  }

  function update(g, dt) {
    g.clockTime += dt;
    for (const bit of g.bits) {
      bit.time -= dt;
      bit.x += bit.vx * dt;
      bit.y += bit.vy * dt;
      bit.vy += 420 * dt;
    }
    g.bits = g.bits.filter((bit) => bit.time > 0);
    for (const one of g.bubbles) one.time -= dt;
    g.bubbles = g.bubbles.filter((one) => one.time > 0);
    if (g.newsTime > 0 && (g.newsTime -= dt) <= 0) $('news').textContent = '';
    moveClock(g, dt);
    if (g.party > 0) {
      lookAround(g, dt);
      g.party -= dt;
      if (Math.random() < dt * 5) burst(g, between(0, W), between(ceiling, H * 0.5), ['#ff8a3c', '#ffd84d', '#8fe0c0', '#ff9ec4', '#ffffff'], 10);
      if (g.party <= 0) weekend(g);
      return;
    }
    happen(g, dt);
    lookAround(g, dt);

    // Who sees the clock?
    const place = g.clock;
    const size = radius(g) * 0.42; // not right away with the edge: a bit in the light is allowed
    let isPetted = false;
    g.isHidden = false;
    if (g.plant && g.plant.leaves > 0 && Math.hypot(g.plant.x - place.x, g.plant.y - place.y) < HIDING) {
      g.isHidden = true;
      g.plant.leaves -= dt;
      if (Math.random() < dt * 3) g.bits.push({ x: g.plant.x + between(-30, 30), y: g.plant.y, vx: between(-30, 30), vy: 0, color: '#4fae6b', time: 0.9, size: 9, turn: 1 });
    }
    const before = g.seenBy;
    g.seenBy = [];
    g.near = 999;
    if (!g.isHidden) {
      for (const p of g.people) {
        if (p.on < 0.6) continue;
        const far = Math.min(...beams(g, p).map((beam) => gap(beam, place))) - size;
        if (isFriend(g, p)) isPetted ||= far < size;
        else {
          g.near = Math.min(g.near, far);
          if (far < 0) g.seenBy.push(p);
        }
      }
    }
    if (g.seenBy.length && g.jokes > 0) { // the joke: this one does not count
      g.jokes -= 1;
      g.laugh = 2.4;
      g.seenBy = [];
      bubble(g, place.x, place.y, ['Komt een klok bij de dokter...', 'A clock walks into a bar...'], 2.4);
      tell(g, ['Ha ha ha! Goeie, maandag.', 'Ha ha ha! Good one, Monday.']);
      play.clap(1);
    }
    const isSeen = g.seenBy.length > 0;
    for (const p of g.seenBy) if (!before.includes(p) || p.sigh <= 0) {
      if (!before.includes(p)) g.sighs += FIRST_SIGH;
      g.stats.sighs += 1;
      if (g.day === 1 && g.stats.sighs === 1) tell(g, ['Gezien! De tijd staat stil en ze zuchten. Is de balk vol, dan is het afgelopen.', 'Seen! Time stands still, and they sigh. When the bar is full, it is over.'], 6);
      g.isClean = false;
      g.clean = 0;
      sighFrom(g, p);
      play.sigh();
    }
    if (isSeen) {
      if (!g.seen && Math.random() < 0.5) bubble(g, place.x, place.y, pick(CAUGHT), 1.1);
      g.seen += dt;
      g.unseen = 0;
      g.flow = Math.max(0, g.flow - dt * 4);
      g.sighs += SIGH * dt * (1 + 0.5 * (g.seenBy.length - 1)) * (GENTLE[g.day - 1] || 1 + 0.05 * (g.day - 3));
      g.speed = 0;
    } else {
      g.seen = 0;
      g.unseen += dt;
      g.stats.longest = Math.max(g.stats.longest, g.unseen);
      g.flow = Math.min(1, g.flow + dt / FLOW);
      g.sighs = Math.max(0, g.sighs - dt * (CALM_DOWN + (isPetted ? (g.love > 0 ? 20 : 11) : 0)));
      const { spot, friday } = g;
      const isNice = (spot && Math.hypot(spot.x - place.x, spot.y - place.y) < NICE_AREA + 6) || (friday && Math.hypot(friday.x - place.x, friday.y - 40 - place.y) < NICE_AREA + 40);
      if (isNice && spot) g.stats.fun += dt;
      g.isNice = isNice;
      g.speed = (1 + g.flow) * (isNice ? NICE : 1) * (g.meeting > 0 ? 0.5 : 1) * (g.love > 0 && isPetted ? 2 : 1);
      if (g.unseen > 9 && Math.random() < dt * 0.05) bubble(g, place.x, place.y, pick(HOPES), 1.8);
    }
    g.isPetted = isPetted;
    if (isPetted && Math.random() < dt * 5) g.bits.push({ x: place.x + between(-20, 20), y: place.y - 20, vx: between(-20, 20), vy: -110, color: 'heart', time: 0.9, size: 9, turn: 0 });
    if (g.isDemo) g.sighs = 0;

    g.time += TICK * g.speed * dt;
    g.tick += TICK * g.speed * dt;
    if (g.tick > 6) {
      g.tick %= 6;
      g.isTock = !g.isTock;
      if (!g.isDemo) play.tick(g.isTock, g.speed);
    }
    g.best = Math.max(g.best, (g.day - 1) * (FIVE - MORNING) + Math.min(FIVE, g.time) - MORNING);
    if (g.time >= FIVE) {
      if (g.isDemo) { g.time = MORNING; return; }
      g.time = FIVE;
      Object.assign(g, { party: 2.8, spot: null, coffee: null, friday: null, crowd: null, meeting: 0, drill: 0, sip: 0, love: 0, laugh: 0, seenBy: [], speed: 0 });
      for (const p of g.people) p.intro = 0;
      if (g.isClean) {
        g.clean += 1;
        window.Eggs?.unlock('vijfuur');
      }
      tell(g, g.isClean ? ['Een maandag zonder één zucht! Iemand past het bord aan.', 'A Monday without a single sigh! Somebody changes the whiteboard.'] : ['VIJF UUR!', 'FIVE O\'CLOCK!'], 3);
      play.bell(1.2);
      play.clap(2.6);
    } else if (g.sighs >= 100) finish(g);
  }

  // ---------- between the Mondays ----------
  function weekend(g) {
    g.sighs = Math.max(0, g.sighs - WEEKEND);
    const isLeft = ([id, gift]) => (g.gifts[id] || 0) < gift.most && !(id === 'koekjes' && !has(g, 'hond')) && !(id === 'broodjes' && g.sighs < 15);
    const offers = shuffle(Object.entries(GIFTS).filter(isLeft)).slice(0, 3);
    g.jokesTold = g.jokesTold?.length ? g.jokesTold : shuffle(JOKES);
    $('joke').innerHTML = both(g.day === 1 ? JOKES[0] : g.jokesTold.pop());
    $('gifts').replaceChildren(...offers.map(([id, gift]) => {
      const button = document.createElement('button');
      const picture = Object.assign(document.createElement('canvas'), { width: 168, height: 168 });
      const pen = picture.getContext('2d');
      pen.scale(2, 2);
      pen.translate(42, 42);
      drawGift(pen, id);
      button.append(picture);
      button.insertAdjacentHTML('beforeend', `<strong>${both(gift.name)}</strong><span>${both(gift.text)}</span>`);
      button.dataset.gift = id;
      button.addEventListener('click', () => choose(g, id));
      return button;
    }));
    g.weekendSince = performance.now();
    go('weekend');
    setTimeout(() => screen() === 'weekend' && $('gifts').firstElementChild.focus({ preventScroll: true }), 350);
  }
  function choose(g, id) {
    if (screen() !== 'weekend' || performance.now() - g.weekendSince < 300) return; // a finger that was still moving the clock
    g.gifts[id] = (g.gifts[id] || 0) + 1;
    if (id === 'broodjes') g.sighs = 0;
    g.day += 1;
    hire(g);
    newDay(g);
    const texts = g.newest.length ? null : ['Niemand nieuw vandaag. De rest is wel wakkerder.', 'Nobody new today. The others are more awake, though.'];
    if (texts) tell(g, texts);
    else $('news').textContent = '';
    play.fun();
    go('play');
  }

  // ---------- records ----------
  function saved() {
    try {
      const { best, rounds } = JSON.parse(localStorage.getItem('vijfuur')) || {};
      return { best: Number.isFinite(best) && best > 0 ? best : 0, rounds: Number.isFinite(rounds) && rounds > 0 ? rounds : 0 };
    } catch {
      return { best: 0, rounds: 0 };
    }
  }
  const hours = (minutes) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(Math.floor(minutes % 60)).padStart(2, '0')}`;
  // 500 minutes of work is the second Monday, 09:20
  const when = (minutes) => {
    const day = Math.floor(minutes / (FIVE - MORNING));
    const time = hours(MORNING + (minutes % (FIVE - MORNING)));
    return [`maandag <b>${day + 1}</b>, <b>${time}</b>`, `Monday <b>${day + 1}</b>, <b>${time}</b>`];
  };

  function finish(g) {
    const old = saved();
    const minutes = Math.floor(g.best);
    const isRecord = minutes > old.best;
    try { localStorage.setItem('vijfuur', JSON.stringify({ best: Math.max(old.best, minutes), rounds: old.rounds + 1 })); } catch { /* not saved */ }
    const [nl, en] = when(minutes);
    $('score').innerHTML = both([`Je kwam tot ${nl}${isRecord ? '. Een record!' : ''}`, `You got to ${en}${isRecord ? '. A record!' : ''}`]);
    $('verdict').innerHTML = both(VERDICTS.findLast(([day]) => g.day >= day).slice(1));
    const rows = [
      [['Keer gezucht', 'Sighs'], g.stats.sighs],
      [['Langst ongezien', 'Longest unseen'], `${Math.round(g.stats.longest)} s`],
      [['Koffie uitgedeeld', 'Coffees served'], g.stats.coffee],
    ];
    if (!isRecord) rows.push([['Record', 'Record'], when(old.best).map((text) => text.replace(/<\/?b>/g, ''))]);
    $('stats').innerHTML = rows.map(([name, value]) => `<dt>${both(name)}</dt><dd>${Array.isArray(value) ? both(value) : value}</dd>`).join('');
    play.over();
    held.clear();
    for (const p of g.people) p.on = p.kind === 'hond' ? 1 : 0;
    Object.assign(g, { seenBy: [], bits: [], bubbles: [], spot: null, coffee: null, friday: null, crowd: null, speed: 0, goal: W > H ? { x: W * 0.13, y: H } : { x: W / 2, y: H } });
    go('over');
    setTimeout(() => screen() === 'over' && $('again').focus({ preventScroll: true }), 700);
  }

  // ---------- screens ----------
  function go(to) {
    $('game').dataset.screen = to;
    if (to === 'play') document.activeElement?.blur();
    if (to !== 'title') return;
    const { best } = saved();
    $('record').innerHTML = best ? both(when(best).map((text, i) => `${['Record: ', 'Record: '][i]}${text}`)) : '';
  }
  function start() {
    resize();
    game = newGame();
    $('news').textContent = '';
    go('play');
  }
  function pause() {
    if (screen() !== 'play') return;
    held.clear();
    drag = null;
    go('paused');
    $('continue').focus({ preventScroll: true });
  }
  function resume() {
    game.grace = Math.max(game.grace, 0.8);
    go('play');
  }

  // ---------- steering ----------
  const held = new Set();
  let drag = null;
  let isWarm = false; // no sound before the first press
  const DIRECTIONS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };

  function steer(g, dt) {
    let x = 0;
    let y = 0;
    for (const code of held) {
      x += DIRECTIONS[code][0];
      y += DIRECTIONS[code][1];
    }
    if (!x && !y) return;
    const far = Math.hypot(x, y);
    g.goal.x = g.clock.x + (x / far) * KEY_SPEED * Math.max(dt, 1 / 22);
    g.goal.y = g.clock.y + (y / far) * KEY_SPEED * Math.max(dt, 1 / 22);
  }

  addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const at = screen();
    if (event.code === 'KeyM' && !event.repeat) return toggleSound();
    if ((event.code === 'Escape' || event.code === 'KeyP') && !event.repeat) return at === 'play' ? pause() : at === 'paused' ? resume() : undefined;
    const direction = DIRECTIONS[event.code];
    if (!direction) return;
    if (at === 'play') {
      held.add(event.code);
      event.preventDefault();
      return;
    }
    // On the other screens the arrows go along the buttons
    const buttons = [...document.querySelectorAll('.screen :is(button, a)')].filter((one) => one.offsetParent);
    if (!buttons.length) return;
    event.preventDefault();
    const now = buttons.indexOf(document.activeElement);
    buttons[(now + (direction[0] + direction[1] > 0 ? 1 : buttons.length - 1) + (now < 0 && direction[0] + direction[1] < 0 ? 1 : 0)) % buttons.length].focus();
  });
  addEventListener('keyup', (event) => {
    if (held.delete(event.code) && !held.size && screen() === 'play') Object.assign(game.goal, { x: game.clock.x, y: game.clock.y });
  });

  const scene = $('scene');
  scene.addEventListener('pointerdown', (event) => {
    if (screen() !== 'play') return;
    event.preventDefault();
    if (event.pointerType === 'mouse') return follow(event);
    if (!drag) drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  // The mouse is where the clock goes. A finger moves it from wherever it is, so your hand is not in the way
  function follow(event) {
    game.goal = { x: event.clientX / scale, y: event.clientY / scale };
  }
  addEventListener('pointermove', (event) => {
    if (screen() !== 'play') return;
    if (event.pointerType === 'mouse') return follow(event);
    if (drag?.id !== event.pointerId) return;
    game.goal.x += ((event.clientX - drag.x) / scale) * DRAG;
    game.goal.y += ((event.clientY - drag.y) / scale) * DRAG;
    const area = bounds(game);
    game.goal.x = clamp(game.goal.x, area.left, area.right);
    game.goal.y = clamp(game.goal.y, area.top, area.bottom);
    Object.assign(drag, { x: event.clientX, y: event.clientY });
  });
  for (const name of ['pointerup', 'pointercancel']) addEventListener(name, (event) => { if (drag?.id === event.pointerId) drag = null; });
  scene.addEventListener('contextmenu', (event) => event.preventDefault());

  $('start').addEventListener('click', start);
  $('again').addEventListener('click', start);
  $('continue').addEventListener('click', resume);
  $('pause').addEventListener('click', pause);
  $('sound').addEventListener('click', toggleSound);
  document.addEventListener('visibilitychange', () => document.hidden && pause());
  addEventListener('blur', pause);

  // ---------- sound ----------
  let audio = null;
  for (const name of ['pointerup', 'keydown', 'click']) {
    addEventListener(name, () => {
      isWarm = true;
      try {
        audio ||= new (window.AudioContext || window.webkitAudioContext)();
        if (audio.state === 'suspended') audio.resume();
      } catch { /* no sound */ }
    }, true);
  }
  function toggleSound() {
    isMuted = !isMuted;
    try { localStorage.setItem('vijfuur-stil', isMuted ? '1' : '0'); } catch { /* no storage */ }
    $('sound').setAttribute('aria-pressed', !isMuted);
  }
  $('sound').setAttribute('aria-pressed', !isMuted);

  const canPlay = () => isWarm && !isMuted && audio?.state === 'running' && !game?.isSilent;
  function tone(from, to, seconds, volume, type = 'triangle', wait = 0) {
    if (!canPlay()) return;
    const at = audio.currentTime + wait;
    const wave = audio.createOscillator();
    const loud = audio.createGain();
    wave.type = type;
    wave.frequency.setValueAtTime(from, at);
    wave.frequency.exponentialRampToValueAtTime(to, at + seconds);
    loud.gain.setValueAtTime(volume, at);
    loud.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    wave.connect(loud).connect(audio.destination);
    wave.start(at);
    wave.stop(at + seconds);
  }
  let rustle = null;
  function hiss(from, to, seconds, volume, wait = 0) {
    if (!canPlay()) return;
    if (!rustle) {
      rustle = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
      const data = rustle.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    }
    const at = audio.currentTime + wait;
    const noise = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const loud = audio.createGain();
    noise.buffer = rustle;
    noise.loop = true;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + seconds);
    loud.gain.setValueAtTime(0.0001, at);
    loud.gain.exponentialRampToValueAtTime(volume, at + seconds * 0.25);
    loud.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    noise.connect(filter).connect(loud).connect(audio.destination);
    noise.start(at, Math.random() * 0.5);
    noise.stop(at + seconds);
  }
  const play = {
    tick: (isTock, speed) => tone(isTock ? 820 : 1100, isTock ? 700 : 950, 0.035, 0.05 + Math.min(0.04, speed * 0.008), 'square'),
    sigh: () => hiss(between(900, 1300), 260, 0.75, 0.16),
    fun: () => [523, 659, 784].forEach((note, i) => tone(note, note, 0.16, 0.09, 'triangle', i * 0.08)),
    warn: () => [440, 440].forEach((note, i) => tone(note, note * 0.9, 0.14, 0.1, 'triangle', i * 0.18)),
    low: () => tone(220, 130, 0.6, 0.12),
    coffee: () => { hiss(500, 1400, 0.5, 0.1); tone(300, 760, 0.35, 0.08, 'sine', 0.15); },
    bell: (seconds) => { for (let i = 0; i < seconds * 14; i += 1) tone(i % 2 ? 1320 : 1180, i % 2 ? 1310 : 1170, 0.09, 0.05, 'triangle', i / 14); },
    clap: (seconds) => { for (let i = 0; i < seconds * 22; i += 1) hiss(between(1100, 2200), 900, 0.05, 0.09, Math.random() * seconds); },
    over: () => [392, 370, 349, 262].forEach((note, i) => tone(note, note * 0.97, i === 3 ? 0.9 : 0.28, 0.1, 'triangle', i * 0.27)),
  };

  // ---------- drawing ----------
  const ctx = scene.getContext('2d');
  const DARK = '#14242e';
  let parts = null; // the avatar of the visitor, he works here too
  Avatar.layers(Avatar.load()).then((layers) => { parts = layers; }).catch(() => {});

  function resize() {
    const w = scene.clientWidth || innerWidth;
    const h = scene.clientHeight || innerHeight;
    dots = Math.min(2, devicePixelRatio || 1);
    scale = Math.sqrt((w * h) / AREA);
    const old = { W, H };
    W = w / scale;
    H = h / scale;
    scene.width = Math.round(w * dots);
    scene.height = Math.round(h * dots);
    ceiling = $('hud').offsetHeight / scale;
    desk = $('news').offsetHeight / scale + 16;
    if (!game || (old.W === W && old.H === H)) return;
    // Turned the phone: everything goes along
    for (const one of [game.clock, game.goal, game.spot, game.coffee, game.plant, game.friday, game.crowd, ...game.people.flatMap((p) => [p.look, p.second, p.goal, p.goal2])]) {
      if (!one) continue;
      one.x *= W / old.W;
      one.y *= H / old.H;
    }
    seat(game);
  }

  function shape(c, fill, line = 3) {
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (!line) return;
    c.lineWidth = line;
    c.strokeStyle = DARK;
    c.stroke();
  }
  function round(c, x, y, r, fill, line) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    shape(c, fill, line);
  }
  function oval(c, x, y, rx, ry, fill, line, turn = 0) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
    shape(c, fill, line);
  }
  function box(c, x, y, w, h, r, fill, line) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    shape(c, fill, line);
  }
  function path(c, points, fill, line, isOpen) {
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    if (!isOpen) c.closePath();
    shape(c, fill, line);
  }
  function heart(c, x, y, s, fill, line = 0) {
    c.beginPath();
    c.moveTo(x, y + s);
    c.bezierCurveTo(x - s * 2, y - s * 0.4, x - s * 0.9, y - s * 1.6, x, y - s * 0.5);
    c.bezierCurveTo(x + s * 0.9, y - s * 1.6, x + s * 2, y - s * 0.4, x, y + s);
    shape(c, fill, line);
  }
  // From one colour to another, both '#rrggbb'
  function blend(from, to, part) {
    const read = (color, i) => parseInt(color.slice(i, i + 2), 16);
    return `rgb(${[1, 3, 5].map((i) => Math.round(read(from, i) + (read(to, i) - read(from, i)) * part)).join(' ')})`;
  }
  // The day starts grey and blue, and gets warmer the closer it is to five
  function dayColor(part, colors) {
    const at = clamp(part, 0, 1) * (colors.length - 1);
    const i = Math.min(colors.length - 2, Math.floor(at));
    return blend(colors[i], colors[i + 1], at - i);
  }

  function drawRoom(g) {
    const part = (g.time - MORNING) / (FIVE - MORNING);
    const c = ctx;
    c.fillStyle = dayColor(part, ['#2b4c5e', '#35616b', '#4d6a66', '#8a5446']);
    c.fillRect(0, 0, W, H);
    const floor = H - desk;
    // Wallpaper
    c.fillStyle = 'rgb(255 255 255 / 3.5%)';
    for (let x = 0; x < W; x += 72) c.fillRect(x, 0, 36, floor);

    // The window. In the morning it rains, of course
    const s = clamp(Math.min(W / 640, (floor - ceiling) / 420), 0.6, 1);
    const wide = 190 * s;
    const high = 150 * s;
    const left = W > H ? W * 0.1 : W * 0.09;
    const top = W > H ? ceiling + 34 * s : ceiling + 60;
    box(c, left - 8, top - 8, wide + 16, high + 16, 4, '#d9ccb0', 3);
    c.save();
    c.beginPath();
    c.rect(left, top, wide, high);
    c.clip();
    c.fillStyle = dayColor(part, ['#7f97a5', '#9cc4d6', '#a9d8e6', '#ffb25e']);
    c.fillRect(left, top, wide, high);
    if (part > 0.3) round(c, left + wide * (part * 1.1 - 0.18), top + high * (0.12 + part * 0.62), 20 * s, part > 0.75 ? '#fff0b8' : '#ffe27a', 0);
    c.fillStyle = dayColor(part, ['#5f7886', '#6f9a9c', '#6ea08a', '#9c5a4c']);
    [0.5, 0.75, 0.4, 0.62, 0.35].forEach((tall, i) => c.fillRect(left + (i * wide) / 5, top + high * (1 - tall * 0.6), wide / 5 - 3, high));
    if (part < 0.3) {
      c.strokeStyle = 'rgb(220 235 245 / 60%)';
      c.lineWidth = 1.6;
      for (let i = 0; i < 16; i += 1) {
        const y = ((i * 47 + (isCalm ? 0 : g.clockTime * 190)) % (high + 20)) - 14;
        c.beginPath();
        c.moveTo(left + ((i * 83) % wide), top + y);
        c.lineTo(left + ((i * 83) % wide) - 3, top + y + 12);
        c.stroke();
      }
    }
    c.restore();
    c.fillStyle = '#d9ccb0';
    c.fillRect(left + wide / 2 - 3, top, 6, high);
    box(c, left - 16, top + high + 6, wide + 32, 12, 3, '#efe3c8', 3);

    // The whiteboard
    const bw = 200 * s;
    const bh = 118 * s;
    const bx = W > H ? W * 0.9 - bw : W * 0.92 - bw;
    const by = W > H ? ceiling + 44 * s : top + high + 90;
    box(c, bx, by, bw, bh, 5, '#dfe7e6', 4);
    c.fillStyle = '#37576a';
    c.textAlign = 'center';
    c.font = `600 ${17 * s}px "Pixelify Sans", monospace`;
    c.fillText(say(['Dagen sinds', 'Days since the']), bx + bw / 2, by + 28 * s);
    c.fillText(say(['de laatste zucht:', 'last sigh:']), bx + bw / 2, by + 48 * s);
    c.fillStyle = '#c9503c';
    c.font = `700 ${46 * s}px "Trebuchet MS", Verdana, sans-serif`;
    c.fillText(g.clean, bx + bw / 2, by + 98 * s);

    // Where the clock belongs
    const nx = W > H ? W / 2 : W * 0.24;
    const ny = W > H ? ceiling + 72 : by + bh / 2;
    round(c, nx, ny, 36, 'rgb(255 255 255 / 7%)', 0);
    round(c, nx, ny - 26, 3.5, '#d9ccb0', 2);
  }

  function beamPath({ x, y, to, size }) {
    const turn = Math.atan2(to.y - y, to.x - x);
    const side = turn + Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(side) * 6, y + Math.sin(side) * 6);
    ctx.lineTo(to.x + Math.cos(side) * size, to.y + Math.sin(side) * size);
    ctx.arc(to.x, to.y, size, side, side - Math.PI, true);
    ctx.lineTo(x - Math.cos(side) * 6, y - Math.sin(side) * 6);
    ctx.closePath();
  }
  function drawBeams(g) {
    for (const p of g.people) {
      const isSeeing = g.seenBy.includes(p);
      const color = isFriend(g, p) ? '255 150 190' : isSeeing ? '255 120 80' : '255 244 190';
      for (const beam of p.on > 0.02 ? beams(g, p) : []) {
        beamPath(beam);
        const light = ctx.createLinearGradient(beam.x, beam.y, beam.to.x, beam.to.y);
        light.addColorStop(0, `rgb(${color} / ${0.66 * p.on})`);
        light.addColorStop(1, `rgb(${color} / ${0.36 * p.on})`);
        ctx.fillStyle = light;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = `rgb(${color} / ${0.85 * p.on})`;
        ctx.stroke();
        if (p.kind === 'hond') heart(ctx, beam.to.x, beam.to.y, 11, `rgb(255 90 140 / ${0.7 * p.on})`);
      }
      // Where he is going to look
      const isWarning = !p.isAway && !g.grace && !g.drill && !g.sip && !g.laugh && !g.party && !g.love && ((p.state === 'warn' && p.kind !== 'hond') || (p.kind === 'thuiswerker' && p.timer < 1));
      if (isWarning && p.goal) dotted(p.x, p.eyeY, p.goal, spotSize(g, p), '#fff4be');
    }
    if (g.crowd?.wait > 0) {
      const { crowd } = g;
      dotted(null, null, crowd, SPOT * (1 + crowd.wait * 0.7), '#ff8a5c');
      ctx.fillStyle = '#ff8a5c';
      ctx.textAlign = 'center';
      ctx.font = '700 40px "Trebuchet MS", Verdana, sans-serif';
      if (Math.hypot(crowd.x - g.clock.x, crowd.y - g.clock.y) > 50) ctx.fillText('!', crowd.x, crowd.y + 14);
    }
  }
  function dotted(x, y, to, size, color) {
    ctx.save();
    ctx.setLineDash([7, 8]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = color;
    if (x !== null) {
      const far = Math.hypot(to.x - x, to.y - y) || 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(to.x - ((to.x - x) / far) * size, to.y - ((to.y - y) / far) * size);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(to.x, to.y, size, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // ---------- the things ----------
  const THINGS = {
    taart(c) {
      box(c, -26, -4, 52, 24, 5, '#f6d7a4', 3);
      box(c, -26, -12, 52, 14, 6, '#ff9ec4', 3);
      box(c, -34, 19, 68, 7, 3, '#ffffff', 3);
      for (const x of [-14, 0, 14]) {
        box(c, x - 2.5, -25, 5, 13, 1, '#8fd3ff', 2);
        oval(c, x, -30, 3, 5, '#ffd84d', 0);
      }
    },
    eenden(c, t) {
      [-22, 2, 25].forEach((x, i) => {
        const y = isCalm ? 6 : 6 - Math.abs(Math.sin(t * 6 + i)) * 6;
        oval(c, x, y + 4, 12, 9, '#ffd84d', 2.5);
        round(c, x + 7, y - 8, 7.5, '#ffd84d', 2.5);
        path(c, [[x + 13, y - 10], [x + 21, y - 6], [x + 13, y - 4]], '#ff8a3c', 2);
        round(c, x + 9, y - 10, 1.6, DARK, 0);
      });
      box(c, -40, 20, 80, 8, 2, '#efe3c8', 3);
    },
    printer(c, t) {
      const y = isCalm ? 6 : ((t * 26) % 30) - 6;
      box(c, -14, -28, 28, 24, 2, '#ffffff', 2.5);
      box(c, -30, -10, 60, 30, 5, '#a9bcc6', 3);
      box(c, -16, 8, 32, 14 + y * 0.5, 2, '#ffffff', 2.5);
      round(c, 21, -2, 3.5, '#5fe08a', 0);
      heart(c, 0, -17, 5, '#ff6b8f');
    },
    ballon(c, t) {
      const x = isCalm ? 0 : Math.sin(t * 2) * 5;
      c.beginPath();
      c.moveTo(x, 14);
      c.quadraticCurveTo(x - 9, 26, 3, 38);
      shape(c, null, 2.5);
      oval(c, x, -8, 20, 24, '#ff6b57', 3);
      oval(c, x - 7, -16, 4, 7, 'rgb(255 255 255 / 60%)', 0, 0.4);
      path(c, [[x - 5, 19], [x + 5, 19], [x, 13]], '#ff6b57', 2.5);
    },
    kat(c, t) {
      box(c, -34, -26, 68, 44, 5, '#14242e', 3);
      box(c, -29, -21, 58, 34, 2, '#8fe0c0', 0);
      const y = isCalm ? 0 : Math.abs(Math.sin(t * 7)) * -6;
      path(c, [[-11, y - 3], [-11, y - 15], [-3, y - 8], [3, y - 8], [11, y - 15], [11, y - 3]], '#ff9f4a', 2.5);
      oval(c, 0, y + 2, 13, 10, '#ff9f4a', 2.5);
      round(c, -5, y, 1.8, DARK, 0);
      round(c, 5, y, 1.8, DARK, 0);
      oval(c, 0, y + 5, 3, 2, '#ff6b8f', 0);
      box(c, -10, 18, 20, 9, 2, '#a9bcc6', 3);
    },
  };

  function mug(c, color, text) {
    c.beginPath();
    c.arc(17, 2, 9, -1.4, 1.4);
    c.lineWidth = 9;
    c.strokeStyle = DARK;
    c.stroke();
    c.lineWidth = 4;
    c.strokeStyle = color;
    c.stroke();
    box(c, -17, -15, 34, 36, [3, 3, 9, 9], color, 3);
    oval(c, 0, -14, 16, 5, '#7a4a2b', 3);
    if (!text) return;
    c.fillStyle = DARK;
    c.textAlign = 'center';
    c.font = '600 12px "Pixelify Sans", monospace';
    c.fillText(text, 0, 8);
  }

  function drawPlant(c, part) {
    path(c, [[-17, 22], [17, 22], [12, 48], [-12, 48]], '#d97a4a', 3);
    const count = 13;
    for (let i = 0; i < count; i += 1) {
      const turn = -Math.PI / 2 + ((i * 7) % count - (count - 1) / 2) * 0.27;
      const far = 30 + (i % 3) * 11;
      c.beginPath();
      c.moveTo(0, 24);
      c.lineTo(Math.cos(turn) * far, 16 + Math.sin(turn) * far);
      shape(c, null, 3);
      if (i / count < part) oval(c, Math.cos(turn) * far, 12 + Math.sin(turn) * far, 21, 10, i % 2 ? '#4fae6b' : '#3c9159', 2.5, turn);
    }
  }

  function drawGift(c, id) {
    c.save();
    if (id === 'taart') {
      path(c, [[-30, 14], [26, -16], [32, 14]], '#e9b266', 3);
      path(c, [[-30, 14], [32, 14], [32, 26], [-30, 26]], '#c98343', 3);
      [[8, 6], [20, -4], [22, 8], [-6, 10]].forEach(([x, y]) => round(c, x, y, 4, '#fff0b8', 2));
    } else if (id === 'was') {
      box(c, -29, -32, 58, 64, 6, '#ffffff', 3);
      round(c, 0, 5, 20, '#8fc1d8', 3);
      round(c, 0, 5, 11, '#fff3d6', 2.5);
      path(c, [[0, -2], [0, 5], [5, 8]], null, 2.5, true);
      round(c, -19, -23, 4, '#ff8a3c', 2);
    } else if (id === 'kapper') {
      c.lineCap = 'round';
      path(c, [[-10, 8], [18, -30]], null, 8, true);
      path(c, [[10, 8], [-18, -30]], null, 8, true);
      round(c, -13, 18, 11, '#ff8a3c', 3);
      round(c, 13, 18, 11, '#ff8a3c', 3);
      round(c, -13, 18, 4.5, '#fff3d6', 2.5);
      round(c, 13, 18, 4.5, '#fff3d6', 2.5);
    } else if (id === 'cafe') {
      c.scale(1.35, 1.35);
      mug(c, '#8fe0c0', 'Zzz');
    } else if (id === 'broodjes') {
      for (const [x, y] of [[-6, -15], [6, 13]]) {
        c.save();
        c.translate(x, y);
        c.rotate(-0.25);
        box(c, -33, -9, 66, 18, 9, '#c9583f', 3);
        box(c, -25, -13, 50, 26, 11, '#e9a851', 3);
        for (const line of [-12, 0, 12]) path(c, [[line - 4, -7], [line + 4, 7]], null, 2.5, true);
        c.restore();
      }
    } else if (id === 'zomertijd') {
      for (let i = 0; i < 8; i += 1) {
        c.save();
        c.rotate((i * Math.PI) / 4);
        path(c, [[-7, -23], [7, -23], [0, -37]], '#ff8a3c', 2.5);
        c.restore();
      }
      round(c, 0, 0, 22, '#ffd84d', 3);
      path(c, [[0, -13], [0, 0], [9, 6]], null, 3.5, true);
    } else if (id === 'koekjes') {
      c.rotate(-0.4);
      box(c, -22, -8, 44, 16, 4, '#e0a35c', 3);
      for (const [x, y] of [[-24, -8], [-24, 8], [24, -8], [24, 8]]) round(c, x, y, 9, '#e0a35c', 3);
      box(c, -22, -6, 44, 12, 2, '#e0a35c', 0);
    } else if (id === 'mop') {
      box(c, -36, -26, 72, 42, 12, '#ffffff', 3);
      path(c, [[-14, 14], [2, 14], [-16, 32]], '#ffffff', 3);
      box(c, -13, 9, 14, 7, 0, '#ffffff', 0);
      c.fillStyle = '#d9502f';
      c.textAlign = 'center';
      c.font = '700 24px "Pixelify Sans", monospace';
      c.fillText('HA HA', 0, 3);
    } else {
      c.scale(0.58, 0.58);
      c.translate(0, 4);
      drawPlant(c, 1);
    }
    c.restore();
  }

  function drawThings(g) {
    const c = ctx;
    const { spot, coffee: cup } = g;
    if (spot) {
      c.save();
      c.translate(spot.x, spot.y);
      const grow = Math.min(1, spot.age * 5, spot.time * 4);
      c.beginPath();
      c.arc(0, 0, NICE_AREA * grow, 0, Math.PI * 2);
      c.fillStyle = 'rgb(143 224 192 / 22%)';
      c.fill();
      c.setLineDash([12, 9]);
      c.lineDashOffset = isCalm ? 0 : -g.clockTime * 30;
      c.lineWidth = 3;
      c.strokeStyle = '#8fe0c0';
      c.stroke();
      c.setLineDash([]);
      c.scale(grow * 1.15, grow * 1.15);
      THINGS[spot.kind](c, g.clockTime);
      c.restore();
    }
    if (cup) {
      c.save();
      c.translate(cup.x, cup.y + (cup.full === 1 && !isCalm ? Math.sin(g.clockTime * 7) * 4 : 0));
      c.beginPath();
      c.arc(0, 0, 38, 0, Math.PI * 2);
      c.fillStyle = cup.full === 1 ? 'rgb(255 216 77 / 45%)' : 'rgb(20 36 46 / 45%)';
      c.fill();
      c.beginPath();
      c.arc(0, 0, 38, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cup.full);
      c.lineWidth = 6;
      c.strokeStyle = cup.full === 1 ? '#ffd84d' : '#c98d5a';
      c.stroke();
      mug(c, '#fff3d6');
      c.fillStyle = DARK;
      c.textAlign = 'center';
      c.font = '700 13px "Trebuchet MS", Verdana, sans-serif';
      c.fillText(`${Math.floor(cup.full * 100)}%`, 0, 9);
      c.restore();
    }
  }

  // Friday: a page of a calendar in a shirt with flowers. Does nothing, gets everything
  function drawFriday(g, f) {
    const c = ctx;
    const step = isCalm ? 0 : Math.sin(g.clockTime * 9);
    c.save();
    c.translate(f.x, f.y);
    c.beginPath();
    c.arc(0, -40, NICE_AREA + 30, 0, Math.PI * 2);
    c.fillStyle = 'rgb(143 224 192 / 20%)';
    c.fill();
    c.translate(0, -Math.abs(step) * 5);
    c.rotate(step * 0.05);
    c.lineCap = 'round';
    path(c, [[-10, 10], [-10 - step * 11, 42]], null, 9, true);
    path(c, [[10, 10], [10 + step * 11, 42]], null, 9, true);
    path(c, [[-24, -16], [-40, -2 + step * 5]], null, 8, true);
    path(c, [[24, -16], [42, -34]], null, 8, true);
    box(c, 36, -56, 14, 20, 3, '#ffd84d', 2.5); // his drink, at work
    path(c, [[44, -56], [50, -68]], null, 2.5, true);
    box(c, -26, -22, 52, 36, 8, '#ff7f9f', 3);
    for (const [x, y] of [[-15, -9], [2, 3], [16, -10], [-10, 7]]) {
      for (let i = 0; i < 5; i += 1) round(c, x + Math.cos(i * 1.26) * 4, y + Math.sin(i * 1.26) * 4, 2.6, '#fff3d6', 0);
    }
    box(c, -30, -84, 60, 62, 5, '#ffffff', 3);
    box(c, -30, -84, 60, 19, [5, 5, 0, 0], '#ff6b57', 3);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.font = '600 15px "Pixelify Sans", monospace';
    c.fillText(say(['VRIJDAG', 'FRIDAY']), 0, -70);
    box(c, -22, -57, 19, 12, 4, DARK, 0);
    box(c, 3, -57, 19, 12, 4, DARK, 0);
    path(c, [[-22, -54], [22, -54]], null, 3, true);
    c.beginPath();
    c.arc(0, -40, 10, 0.2, Math.PI - 0.2);
    shape(c, null, 3);
    c.restore();
  }

  function drawClock(g) {
    const c = ctx;
    const { clock } = g;
    const r = radius(g) / RADIUS;
    const isSeen = g.seenBy.length > 0;
    const isOver = screen() === 'over';
    const isFlying = g.speed >= 1.9;
    c.save();
    c.translate(clock.x, clock.y);
    c.scale(r, r);
    if (g.speed > 2.4 && !isCalm) { // whoosh
      c.lineWidth = 3;
      c.lineCap = 'round';
      c.strokeStyle = 'rgb(143 224 192 / 80%)';
      for (let i = 0; i < 3; i += 1) {
        const turn = g.clockTime * 9 + (i * Math.PI * 2) / 3;
        c.beginPath();
        c.arc(0, 0, 44 + i * 3, turn, turn + 0.9);
        c.stroke();
      }
    }
    if (isFlying && !isOver) { // time flies
      const flap = isCalm ? 0 : Math.sin(g.clockTime * 20) * 0.35;
      for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        c.rotate(-0.35 + flap);
        for (const [y, far] of [[8, 46], [0, 54], [-8, 58]]) oval(c, far - 12, y, 16, 6.5, '#ffffff', 2.5, -0.2);
        c.restore();
      }
    }
    c.rotate(isOver ? 0.5 : clamp(clock.vx / 1800, -0.35, 0.35) + (isSeen && !isCalm ? Math.sin(g.clockTime * 45) * 0.06 : 0));
    // Feet, bells and the bow tie that nobody asked for
    path(c, [[-15, 22], [-21, 36]], null, 6, true);
    path(c, [[15, 22], [21, 36]], null, 6, true);
    for (const side of [-1, 1]) {
      c.save();
      c.rotate(side * 0.62);
      c.beginPath();
      c.arc(0, -29, 11.5, Math.PI, 0);
      c.closePath();
      shape(c, '#ff8a3c', 3);
      c.restore();
    }
    box(c, -3, -39, 6, 10, 2, '#fff3d6', 2.5);
    round(c, 0, 0, 30, '#5c9fd0', 3.5);
    round(c, 0, 0, 23, isSeen ? '#ffe3d2' : '#fff9ea', 2.5);
    c.lineWidth = 2;
    for (let i = 0; i < 12; i += 1) {
      const turn = (i * Math.PI) / 6;
      c.beginPath();
      c.moveTo(Math.cos(turn) * 19.5, Math.sin(turn) * 19.5);
      c.lineTo(Math.cos(turn) * 22, Math.sin(turn) * 22);
      c.stroke();
    }
    // The face: always hopeful, also with bags under the eyes
    const lookX = clamp(clock.vx / 160, -2, 2);
    const lookY = clamp(clock.vy / 160, -1.6, 1.6);
    for (const side of [-1, 1]) {
      c.beginPath();
      c.arc(side * 9, -2, 6.6, 0.3, Math.PI - 0.3);
      c.lineWidth = 2;
      c.strokeStyle = '#a78fb5';
      c.stroke();
      if (isOver) path(c, [[side * 9 - 4, -4], [side * 9 + 4, -4]], null, 2.5, true);
      else {
        round(c, side * 9, -5, isSeen ? 6.4 : 5.4, '#ffffff', 2);
        round(c, side * 9 + (isSeen ? 0 : lookX), -5 + (isSeen ? 0 : lookY), isSeen ? 1.7 : 2.7, DARK, 0);
      }
    }
    c.beginPath();
    if (isOver) c.arc(0, 17, 6, Math.PI + 0.4, -0.4);
    else if (isSeen) c.roundRect(-8, 8, 16, 6, 2); // a smile that is not real
    else c.arc(0, 7, 8, 0.15, Math.PI - 0.15);
    shape(c, isSeen && !isOver ? '#ffffff' : null, 2.5);
    // The hands turn around the nose
    const hand = (turn, far, wide, color) => {
      c.beginPath();
      c.moveTo(0, 2);
      c.lineTo(Math.sin(turn) * far, 2 - Math.cos(turn) * far);
      c.lineCap = 'round';
      c.lineWidth = wide;
      c.strokeStyle = color;
      c.stroke();
    };
    hand((g.time / 720) * Math.PI * 2, 11, 4, DARK);
    hand((g.time / 60) * Math.PI * 2, 18, 2.8, '#d9502f');
    round(c, 0, 2, 3.4, '#ff8a3c', 2);
    path(c, [[0, 29], [-12, 22], [-12, 36]], '#e0453b', 2.5);
    path(c, [[0, 29], [12, 22], [12, 36]], '#e0453b', 2.5);
    round(c, 0, 29, 3.6, '#ffd84d', 2);
    if (isSeen && !isOver) { // sweat
      oval(c, 31, -22 + ((g.clockTime * 22) % 14), 3, 5, '#8fd3ff', 2);
      oval(c, -32, -16 + ((g.clockTime * 26) % 14), 2.6, 4.4, '#8fd3ff', 2);
    }
    c.restore();
  }

  // ---------- the people ----------
  const SHIRTS = { receptie: '#d65f7b', boekhouding: '#8a7bb5', stagiair: '#6fbf73', it: '#3f4a5c', thuiswerker: '#e0a355', baas: '#2d3c52', jij: '#ff8a3c' };
  const SKINS = { receptie: '#f3c9a5', boekhouding: '#efb896', stagiair: '#f6d3b3', it: '#b9805a', thuiswerker: '#8d5a3b', baas: '#e9ab86' };

  function eyes(g, p, y, wide, r) {
    const c = ctx;
    const isShut = p.blink < 0 || g.sip > 0 || g.laugh > 0 || (p.kind === 'hond' && p.on < 0.1 && !g.party);
    const isDown = p.on < 0.1 && p.state !== 'warn' && !g.party;
    [[-1, p.look], [1, p.kind === 'it' ? p.second : p.look]].forEach(([side, to]) => {
      const x = side * wide;
      if (isShut) {
        c.beginPath();
        c.arc(x, y + 3, r * 0.75, Math.PI + 0.3, -0.3);
        shape(c, null, 3);
        return;
      }
      const goal = p.state === 'warn' && p.goal && !p.isAway ? p.goal : to;
      const turn = isDown ? Math.PI / 2 : Math.atan2(goal.y - p.eyeY, goal.x - p.x);
      round(c, x, y, r, '#ffffff', 2.5);
      if (isFriend(g, p) && p.on > 0.3) heart(c, x, y, r * 0.55, '#ff4f86');
      else round(c, x + Math.cos(turn) * r * 0.45, y + Math.sin(turn) * r * 0.45, r * 0.46, DARK, 0);
      if (isDown || g.meeting > 0) { // half closed
        c.beginPath();
        c.arc(x, y, r, Math.PI, 0);
        c.closePath();
        shape(c, SKINS[p.kind] || '#c98d5a', 2.5);
      }
    });
  }
  function fringe(g, color) {
    if (!g.gifts.kapper) return;
    const low = g.gifts.kapper > 1 ? -57 : -63;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(-26.5, -83.5, 53, 60, 22);
    ctx.clip();
    path(ctx, [[-29, -88], [29, -88], [29, low - 3], [17, low], [12, low - 5], [5, low], [0, low - 5], [-7, low], [-12, low - 5], [-18, low], [-29, low - 3]], color, 3);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(-3, -61.5, 22, Math.PI, -Math.PI / 2);
    ctx.arc(3, -61.5, 22, -Math.PI / 2, 0);
    shape(ctx, null, 3);
  }
  function mouth(g, p, y) {
    const c = ctx;
    c.beginPath();
    if (g.party > 0 || g.laugh > 0) {
      c.arc(0, y - 3, 9, 0, Math.PI);
      c.closePath();
      shape(c, '#a83244', 2.5);
    } else if (p.sigh > 0) oval(c, 0, y, 5, 7, '#7a2c3a', 2.5);
    else {
      if (g.friday || isFriend(g, p) || g.sip > 0) c.arc(0, y - 4, 7, 0.3, Math.PI - 0.3);
      else c.arc(0, y + 5, 7, Math.PI + 0.5, -0.5);
      shape(c, null, 2.8);
    }
  }

  function drawPerson(g, p) {
    const c = ctx;
    const { kind } = p;
    const slump = p.sigh > 0 ? Math.sin((p.sigh / 1.1) * Math.PI) * 6 : 0;
    const jump = g.party > 0 && !isCalm ? Math.abs(Math.sin(g.clockTime * 9 + p.phase)) * 26 : 0;
    c.save();
    c.translate(p.x, H - desk + 8 + (slump - jump + p.hidden * 130) * p.size);
    c.scale(p.size, p.size);
    if (kind === 'jij' && parts) {
      if (jump || g.party > 0) c.translate(0, -8);
      c.save();
      c.translate(-63 * 0.95, -115);
      c.scale(0.95, 0.95);
      Avatar.paint(c, parts, g.party > 0 ? { rightArm: 150, leftArm: -150 } : { head: p.on > 0.1 ? clamp((p.look.x - p.x) / 40, -9, 9) : 7 });
      c.restore();
      c.restore();
      return;
    }
    if (kind === 'hond') {
      drawDog(g, p);
      c.restore();
      return;
    }
    const skin = SKINS[kind] || '#f3c9a5';
    const shirt = SHIRTS[kind];
    if (kind === 'thuiswerker') { // he is on a laptop
      box(c, -38, -98, 76, 82, 7, '#d3dbe0', 3);
      box(c, -32, -92, 64, 70, 3, '#9ac3b4', 2);
      box(c, -7, -16, 14, 10, 0, '#a9bcc6', 3);
      c.save();
      c.beginPath();
      c.rect(-32, -92, 64, 70);
      c.clip();
      c.translate(0, 2);
      if (p.timer < 0.25 || p.timer > 2.25) c.translate(isCalm ? 0 : 4, 0);
    } else if (g.party > 0) { // hands up
      c.lineCap = 'round';
      for (const side of [-1, 1]) {
        path(c, [[side * 24, -14], [side * 38, -62]], null, 15, true);
        c.lineWidth = 9;
        c.strokeStyle = shirt;
        c.stroke();
        round(c, side * 39, -67, 7, skin, 3);
      }
    }
    box(c, -31, -28, 62, 60, [22, 22, 0, 0], shirt, 3);
    if (kind === 'baas') {
      path(c, [[-11, -28], [0, -12], [11, -28]], '#ffffff', 2.5);
      path(c, [[-4, -21], [4, -21], [6, 4], [-6, 4]], '#d9502f', 2.5);
    } else if (kind === 'stagiair') {
      path(c, [[-12, -27], [0, 0], [12, -27]], null, 2.5, true);
      box(c, -8, -4, 16, 14, 2, '#ffffff', 2.5);
    } else if (kind === 'it') {
      path(c, [[-6, -26], [-6, -8]], null, 2.5, true);
      path(c, [[6, -26], [6, -8]], null, 2.5, true);
    }
    // Hair behind the head
    if (kind === 'receptie') {
      round(c, 0, -91, 13, '#b5452f', 3);
      box(c, -29, -82, 58, 48, 20, '#b5452f', 3);
    }
    if (kind === 'thuiswerker') round(c, 0, -66, 31, '#2a2230', 3);
    round(c, -25, -54, 6, skin, 3);
    round(c, 25, -54, 6, skin, 3);
    box(c, -25, -82, 50, 58, [22, 22, 19, 19], skin, 3);
    if (kind === 'receptie') {
      path(c, [[-25, -62], [-23, -76], [-10, -84], [10, -84], [23, -76], [25, -62], [14, -73], [-4, -76]], '#b5452f', 3);
      c.beginPath();
      c.arc(0, -58, 28, Math.PI + 0.2, -0.2);
      c.lineWidth = 3.5;
      c.strokeStyle = DARK;
      c.stroke();
      box(c, -32, -62, 9, 17, 4, '#3f4a5c', 2.5);
      path(c, [[-28, -46], [-22, -33], [-10, -32]], null, 2.5, true);
    } else if (kind === 'boekhouding') {
      for (const side of [-1, 1]) oval(c, side * 25, -65, 6, 10, '#c4c9cc', 2.5);
    } else if (kind === 'stagiair') {
      path(c, [[-27, -62], [-30, -80], [-20, -80], [-19, -94], [-8, -85], [2, -98], [8, -85], [21, -92], [20, -79], [30, -78], [26, -62], [13, -73], [-12, -72]], '#e8943a', 3);
      for (const x of [-15, -11, 11, 15]) round(c, x, -44, 1.4, '#d08a5e', 0);
    } else if (kind === 'it') {
      box(c, -25, -52, 50, 30, [4, 4, 20, 20], '#3a2a22', 3);
      path(c, [[-26, -62], [-26, -80], [26, -80], [26, -62], [18, -72], [-18, -72]], '#3a2a22', 3);
    } else if (kind === 'thuiswerker') path(c, [[-24, -66], [-18, -82], [18, -82], [24, -66], [8, -74], [-8, -74]], '#2a2230', 2);
    else if (kind === 'baas') path(c, [[-27, -60], [-28, -84], [-8, -98], [24, -92], [28, -62], [20, -76], [-18, -74]], '#54423a', 3);

    eyes(g, p, -57, 10.5, kind === 'baas' ? 10 : 8.5);
    fringe(g, { receptie: '#b5452f', boekhouding: '#c4c9cc', stagiair: '#e8943a', it: '#3a2a22', thuiswerker: '#2a2230', baas: '#54423a' }[kind]);
    if (kind === 'boekhouding') {
      box(c, -21, -67, 19, 19, 6, null, 2.8);
      box(c, 2, -67, 19, 19, 6, null, 2.8);
      path(c, [[-2, -59], [2, -59]], null, 2.8, true);
      path(c, [[0, -43], [-15, -36], [0, -38], [15, -36]], '#c4c9cc', 2.5);
    } else if (kind === 'baas') {
      const y = p.on > 0.5 ? -70 : -67;
      path(c, [[-20, y - 3], [-4, y + 2]], null, 4.5, true);
      path(c, [[20, y - 3], [4, y + 2]], null, 4.5, true);
    }
    if (kind === 'it') oval(c, 0, -36, 9, 5, '#d99a86', 0);
    mouth(g, p, kind === 'boekhouding' ? -31 : -36);
    if (kind === 'thuiswerker') c.restore();
    if (g.sip > 0) {
      c.save();
      c.translate(0, -28);
      c.scale(0.8, 0.8);
      mug(c, kind === 'baas' ? '#ffd84d' : '#fff3d6', kind === 'baas' ? say(['BAAS', 'BOSS']) : '');
      c.restore();
    }
    c.restore();
  }

  function drawDog(g, p) {
    const c = ctx;
    const isAwake = p.on > 0.1 || g.party > 0;
    const wag = isAwake && !isCalm ? Math.sin(g.clockTime * 22) * 0.4 : 0;
    c.save();
    c.translate(24, -8);
    c.rotate(0.6 + wag);
    box(c, -5, -40, 11, 42, 6, '#c98d5a', 3);
    c.restore();
    box(c, -26, -30, 52, 60, [22, 22, 0, 0], '#c98d5a', 3);
    c.translate(0, isAwake ? 0 : 12);
    box(c, -27, -80, 54, 50, [22, 22, 20, 20], '#d9a06a', 3);
    for (const side of [-1, 1]) oval(c, side * 29, -58 + wag * side * 4, 9, 20, '#8f5c38', 3, side * -0.25);
    oval(c, 0, -42, 16, 12, '#f6e3c8', 3);
    eyes(g, p, -61, 11, 8);
    oval(c, 0, -49, 6.5, 4.5, DARK, 0);
    if (isAwake) {
      box(c, -5, -39, 10, 14, [0, 0, 5, 5], '#ff7f9f', 2.5);
      path(c, [[-9, -40], [9, -40]], null, 2.5, true);
    } else if (!isCalm || g.clockTime % 2 < 2) {
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.font = '700 17px "Trebuchet MS", Verdana, sans-serif';
      c.fillText('z', 28, -84 - ((g.clockTime * 9) % 14));
      c.fillText('Z', 40, -96 - ((g.clockTime * 9) % 14));
    }
  }

  function drawDesk(g) {
    const c = ctx;
    const top = H - desk;
    c.fillStyle = '#6b4a3c';
    c.fillRect(0, top + 12, W, desk);
    box(c, -10, top, W + 20, 14, 0, '#a8765a', 3);
    // Something on the desk between everybody
    const count = g.people.length;
    for (let i = 1; i < count; i += 1) {
      const x = (W * i) / count;
      c.save();
      c.translate(x, top + 2);
      c.scale(p1(g), p1(g));
      if (i % 3 === 1) {
        c.translate(0, -15);
        c.scale(0.7, 0.7);
        mug(c, ['#8fe0c0', '#ffd84d', '#ff9ec4'][i % 3]);
      } else if (i % 3 === 2) {
        for (let n = 0; n < 4; n += 1) box(c, -14 + (n % 2) * 3, -5 - n * 5, 27, 5, 1, '#fff9ea', 2);
      } else {
        box(c, -9, -16, 18, 17, 2, '#d97a4a', 2.5);
        for (const turn of [-0.7, 0, 0.7]) oval(c, Math.sin(turn) * 11, -25, 4, 10, '#4fae6b', 2, turn);
      }
      c.restore();
    }
  }
  const p1 = (g) => g.people[0].size;

  // ---------- text in the scene ----------
  function lines(text, most) {
    const list = [''];
    for (const word of text.split(' ')) {
      const longer = `${list.at(-1)} ${word}`.trim();
      if (list.at(-1) && ctx.measureText(longer).width > most) list.push(word);
      else list[list.length - 1] = longer;
    }
    return list;
  }
  function balloon(x, y, text, { title = '', size = 17, most = 190, alpha = 1, isSigh = false } = {}) {
    const c = ctx;
    c.save();
    c.globalAlpha = alpha;
    c.font = `600 ${size}px "Pixelify Sans", monospace`;
    const list = lines(text, most);
    const all = title ? [title, ...list] : list;
    const w = Math.max(...all.map((line) => c.measureText(line).width)) + 22;
    const h = all.length * size * 1.15 + 14;
    const left = clamp(x - w / 2, 5, W - w - 5);
    const top = clamp(y - h - 12, ceiling + 4, H);
    if (isSigh) box(c, left, top, w, h, h / 2, '#dcecf3', 2.5);
    else {
      const tip = clamp(x, left + 14, left + w - 14);
      path(c, [[tip - 8, top + h - 3], [tip + 8, top + h - 3], [clamp(x, tip - 10, tip + 10), top + h + 11]], '#ffffff', 3);
      box(c, left, top, w, h, 9, '#ffffff', 3);
      path(c, [[tip - 6, top + h - 3], [tip + 6, top + h - 3], [tip, top + h + 2]], '#ffffff', 0);
    }
    c.textAlign = 'center';
    all.forEach((line, i) => {
      c.fillStyle = title && !i ? '#c9461f' : DARK;
      c.fillText(line, left + w / 2, top + 7 + size * 0.9 + i * size * 1.15);
    });
    c.restore();
  }
  function drawTexts(g) {
    // Two balloons of new people next to each other: each on its own height
    let level = 0;
    let before = -999;
    for (const p of g.people) {
      if (!(p.intro > 0)) continue;
      const most = Math.min(200, W * 0.42);
      level = p.x - before < most + 40 ? level + 1 : 0;
      before = p.x;
      balloon(p.x, p.eyeY - 44 * p.size - level * 86, say(PEOPLE[p.kind].text), { title: say(PEOPLE[p.kind].name), most, alpha: Math.min(1, p.intro * 3) });
    }
    for (const one of g.bubbles) {
      const age = one.most - one.time;
      balloon(one.x, one.y - (one.isSigh ? age * 34 : 36), say(one.text), { alpha: Math.min(1, one.time * 4), isSigh: one.isSigh, size: one.isSigh ? 16 : 17 });
    }
    // Until you have moved: what your finger does
    if (!g.isDemo && g.day === 1 && g.moved < 260 && screen() === 'play') {
      const x = g.clock.x + (isCalm ? 0 : Math.sin(g.clockTime * 2.6) * 60);
      ctx.save();
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#ffffff';
      for (const side of [-1, 1]) path(ctx, [[g.clock.x + side * 52, g.clock.y - 9], [g.clock.x + side * 62, g.clock.y], [g.clock.x + side * 52, g.clock.y + 9]], '#ffffff', 2.5);
      round(ctx, x, g.clock.y + 58, 10, 'rgb(255 255 255 / 85%)', 3);
      ctx.restore();
    }
  }

  function draw(g) {
    ctx.setTransform(scale * dots, 0, 0, scale * dots, 0, 0);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'butt';
    drawRoom(g);
    if (g.plant && !g.isHidden) at(g.plant.x, g.plant.y, () => drawPlant(ctx, g.plant.leaves / g.plant.most));
    drawThings(g);
    drawBeams(g);
    if (g.friday) drawFriday(g, g.friday);
    drawClock(g);
    if (g.plant && g.isHidden) at(g.plant.x, g.plant.y, () => { ctx.globalAlpha = 0.88; drawPlant(ctx, g.plant.leaves / g.plant.most); });
    for (const p of g.people) drawPerson(g, p);
    drawDesk(g);
    for (const bit of g.bits) {
      if (bit.color === 'heart') heart(ctx, bit.x, bit.y, 8, `rgb(255 90 140 / ${Math.min(1, bit.time * 2)})`);
      else at(bit.x, bit.y, () => {
        ctx.rotate(bit.turn + bit.time * 4);
        ctx.fillStyle = bit.color;
        ctx.fillRect(-bit.size / 2, -bit.size / 3, bit.size, bit.size * 0.66);
      });
    }
    if (screen() !== 'over') drawTexts(g);
    else if (W > H && Math.hypot(g.goal.x - g.clock.x, g.goal.y - g.clock.y) < 6) balloon(g.clock.x, g.clock.y - 36, say(['Tot volgende week?', 'See you next week?']));
  }
  function at(x, y, paint) {
    ctx.save();
    ctx.translate(x, y);
    paint();
    ctx.restore();
  }

  // Only what changed goes to the page
  const shown = {};
  function put(id, value) {
    if (shown[id] === value) return;
    shown[id] = value;
    $(id).textContent = value;
  }
  function showBar(g) {
    put('day', g.day);
    put('time', hours(g.time));
    put('speed', g.speed ? `×${g.speed.toFixed(1)}` : g.party > 0 ? '' : '×0');
    $('sighs').style.transform = `scaleX(${clamp(g.sighs / 100, 0, 1).toFixed(3)})`;
    $('sighs').classList.toggle('is-high', g.sighs > 68);
    $('speed').classList.toggle('is-fast', g.speed >= 1.9);
    $('speed').classList.toggle('is-still', g.speed === 0);
  }

  // ---------- the clock that plays by itself: on the title screen, and in a test ----------
  // It looks `ahead` for the place with the most room. A sloppy player looks at it less often (`every` seconds)
  function autopilot(g, dt, every = 0.1, sloppy = 0) {
    g.pilot = (g.pilot || 0) - dt;
    if (g.pilot > 0) return;
    g.pilot = every;
    const area = bounds(g);
    const lights = g.people.flatMap((p) => {
      if (isFriend(g, p)) return [];
      const list = p.on > 0.1 || p.wants ? beams(g, p) : [];
      if (p.goal && (p.state === 'warn' || (p.kind === 'thuiswerker' && p.timer < 1))) list.push({ x: p.x, y: p.eyeY, to: p.goal, size: spotSize(g, p) });
      return list;
    });
    if (g.crowd) for (const p of g.people) lights.push({ x: p.x, y: p.eyeY, to: g.crowd, size: SPOT });
    const nice = g.coffee?.full === 1 ? g.coffee : g.spot;
    let best = null;
    const tries = [{ x: g.clock.x, y: g.clock.y }];
    for (let i = 0; i < 16; i += 1) for (const far of [50, 110, 200]) tries.push({ x: g.clock.x + Math.cos(i * 0.393) * far, y: g.clock.y + Math.sin(i * 0.393) * far });
    for (const one of tries) {
      one.x = clamp(one.x, area.left, area.right);
      one.y = clamp(one.y, area.top, area.bottom);
      const room = Math.min(70, ...lights.map((light) => gap(light, one) - radius(g) * 0.42));
      const travel = Math.hypot(one.x - g.clock.x, one.y - g.clock.y);
      const pull = nice ? Math.min(25, Math.hypot(one.x - nice.x, one.y - nice.y) / 12) : 0;
      const score = (room < 0 ? -80 + room : room) - travel * 0.06 - pull + Math.random() * sloppy;
      if (!best || score > best.score) best = { ...one, score };
    }
    g.goal = { x: best.x, y: best.y };
  }

  // ---------- go ----------
  let last = 0;
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    const to = screen();
    if (to === 'title') autopilot(game, dt, 0.12, 4);
    if (to === 'play') steer(game, dt);
    if (to === 'title' || to === 'play') update(game, dt);
    if (to === 'weekend' || to === 'over') game.clockTime += dt;
    if (to === 'over') {
      moveClock(game, dt / 5);
      for (const p of game.people) {
        if (p.kind === 'hond') Object.assign(p.look, { x: game.clock.x, y: game.clock.y });
        else p.hidden = Math.min(1, p.hidden + dt);
      }
    }
    draw(game);
    if (to === 'play') showBar(game);
    requestAnimationFrame(frame);
  }
  addEventListener('resize', resize);
  resize();
  game = newGame(true);
  go('title');
  requestAnimationFrame(frame);

  if (location.hostname === 'localhost') {
    window.vijfuurTest = { get game() { return game; }, update, autopilot, newGame, start, choose, happen: (id) => HAPPEN[id](game), hire, newDay, bounds, seat, draw: () => draw(game), set: (g) => { game = g; }, person, GIFTS };
  }
})();
