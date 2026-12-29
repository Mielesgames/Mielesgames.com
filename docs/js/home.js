// The homepage: Sans on his bench, and the people who walk past. The game behind the glass is chosen in index.html.

// Sans sits or stands, and changes when you click him
const sans = document.querySelector('.sans');

sans.addEventListener('click', () => {
  const isStanding = sans.ariaPressed === 'true';
  sans.ariaPressed = isStanding ? 'false' : 'true';
});

// ---------- people who walk past ----------
// They are the avatars of the visitor (js/avatar.js), the whole sets from the fitting room, and random ones.
// Click on one and it says something.
(async function () {
  const home = document.querySelector('.home');
  const door = document.querySelector('.door');
  const STREET = 72; // height of the pavement, --street-height in css/home.css
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const both = ([nl, en]) => `<span lang="nl">${nl}</span><span lang="en">${en}</span>`;
  const between = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((v) => v[1]);

  // What they say: [Dutch, English]
  const LINES = [
    ['Ik loop hier gewoon.', 'I just walk here.'],
    ['Ik wilde betalen met een bak mie. Dat was niet wat ze bedoelden.', 'I tried to pay with a bowl of mie. That is noodles. Wrong mie.'],
    ['Mooi gebouw. Veel bakstenen.', 'Nice building. Lots of bricks.'],
    ['Is dit de rij?', 'Is this the queue?'],
    ['Druk vandaag. Drie mensen.', 'Busy today. Three people.'],
    ['Die op het bankje knippert nooit.', 'The one on the bench never blinks.'],
    ['Ik ga zo naar links. Of rechts.', 'I am about to go left. Or right.'],
    ['Heb jij ook geen knieën?', 'Do you have no knees either?'],
    ['Ik heb een horloge. Het is altijd nu.', 'I have a watch. It is always now.'],
    ['Niet klikken, ik ben aan het lopen.', 'Do not click, I am walking.'],
    ['Ik heb geen haast. Ik heb ook geen doel.', 'I am in no hurry. I also have no goal.'],
  ];
  const OWN_LINES = [
    ['Hé, jij hebt mij gemaakt!', 'Hey, you made me!'],
    ['Ik woon in je browser. Gezellig hoor.', 'I live in your browser. It is cosy.'],
    ['Niet je cookies wissen, alsjeblieft.', 'Please do not clear your browser data.'],
    ['Krijg ik ook eens andere schoenen?', 'Could I get other shoes some day?'],
  ];
  // Somebody who was put together wrong: see random() in js/avatar.js
  const ODD_LINES = [
    ['Ik ben in elkaar gezet zonder handleiding.', 'I was put together without the manual.'],
    ['Wie heeft mijn andere been?', 'Who has my other leg?'],
    ['Er waren onderdelen over. Dat ben ik.', 'There were spare parts. That is me.'],
    ['Niet lachen. Oké, een beetje.', 'Do not laugh. Okay, a little.'],
    ['Van links ben ik best knap.', 'From the left I am quite handsome.'],
    ['Eén arm zit in mijn zak. Welke zak? Geen idee.', 'One arm is in my pocket. Which pocket? No idea.'],
    ['Dit is geen bug. Zo ben ik.', 'This is not a bug. This is me.'],
  ];
  // Somebody with a hat that you bought in the shop: Koopwaar.lend()
  const HAT_LINES = [
    ['Mooie hoed, hè? Uit jouw kast.', 'Nice hat, right? It is from your wardrobe.'],
    ['Ik heb hem geleend. Je krijgt hem terug. Ooit.', 'I borrowed it. You will get it back. One day.'],
    ['Jij hebt deze hoed betaald. Ik draag hem alleen.', 'You paid for this hat. I just wear it.'],
    ['Zelfde hoed als jij. Eén van ons moet zich omkleden.', 'Same hat as yours. One of us has to change.'],
  ];
  const hatLines = (hat) => { const mine = window.Hoedjes?.lines(hat) || []; return mine.length && Math.random() < 0.75 ? mine : HAT_LINES; };
  const stranger = () => { const avatar = Koopwaar.lend(Avatar.random()); return { avatar, lines: window.Sans?.superLines(avatar) || (avatar.odd ? ODD_LINES : LINES) }; };
  const SET_LINES = {
    Kip: [['Tok.', 'Bawk.'], ['Tok tok. Tok? Tok!', 'Bawk bawk. Bawk? Bawk!'], ['Ik ben niet ontsnapt. Tok.', 'I did not escape. Bawk.']],
    Toaf: [['Ik ben geen huis.', 'I am not a house.'], ['Niet in de soep, alsjeblieft.', 'Not in the soup, please.'], ['Vochtig, hè? Heerlijk.', 'Damp, is it not? Lovely.']],
    Gehaktbal: [['Woensdag blijf ik altijd binnen.', 'I always stay in on Wednesdays.'], ['Heb jij een vork bij je? Nee? Mooi.', 'Do you have a fork on you? No? Good.'], ['Dat plantje is peterselie. Denk ik.', 'That little plant is parsley. I think.']],
    Doos: [['Deze kant boven.', 'This side up.'], ['Ik ben leeg vanbinnen. Letterlijk.', 'I am empty inside. Literally.'], ['Heb jij een kat? Dan loop ik door.', 'Do you have a cat? Then I will walk on.']],
    Crimineel: [['Deze zak? Wasgoed.', 'This bag? Laundry.'], ['Ik ben een eerlijke crimineel. Ik geef alles terug.', 'I am an honest criminal. I give everything back.'], ['Waarom loopt iedereen aan de overkant?', 'Why does everybody walk on the other side?'], ['Ik heb geen benen, dus ik kan niet weglopen. Logisch toch?', 'I have no legs, so I cannot run off. Makes sense, right?']],
    'Boer Harm': [['Moi.', 'Howdy.'], ['Heb jij mijn kip gezien? Die loopt hier ergens.', 'Have you seen my chicken? It is around here somewhere.'], ['Ik lijk op Gerit? Gerit lijkt op míj.', 'I look like Gerit? Gerit looks like ME.'], ['Mooi weertje voor de bieten.', 'Nice weather for the beets.'], ['Mijn trekker staat dubbel geparkeerd.', 'My tractor is double-parked.']],
  };

  // Everybody who can come by. Your own avatars are the first ones
  const own = Avatar.saved() ? Avatar.loadAll().list.map((avatar) => ({ avatar, name: avatar.name, lines: [...OWN_LINES, ...LINES] })) : [];
  const PARTS = Object.keys(Avatar.PARTS);
  // Sans already sits on the bench, and the Template set is only there to start with
  const sets = [...new Set(Avatar.ITEMS.map((item) => item.set))].filter((set) => !['Sans', 'Template'].includes(set) && PARTS.every((part) => Avatar.ITEMS.some((item) => item.set === set && item.part === part)));
  const residents = sets.map((set) => {
    const parts = Object.fromEntries(PARTS.map((part) => [part, { item: Avatar.ITEMS.find((item) => item.set === set && item.part === part).item }]));
    // The skin colour of the drawing itself
    const skin = Avatar.ITEMS.find((item) => item.set === set && item.part === 'head').skin;
    const { rarity = 1 } = Avatar.ITEMS.find((item) => item.set === set && item.part === 'head');
    return { rarity, plain: { skin, parts }, avatar: { skin, parts }, name: set === 'Super Gerit' ? set : '', lines: SET_LINES[set] || LINES }; // Gerit has his own acts in js/vrienden.js
  });
  // Only a head in the fitting room, but on the street they are somebody: js/setjes.js
  for (const head of ['Gehaktbal', 'Doos']) if (window.Setjes) residents.push({ plain: window.Setjes.avatar(head), avatar: Avatar.clean(window.Setjes.avatar(head)), name: '', lines: SET_LINES[head] });
  let queue = shuffle([...own, ...residents.filter((one) => one.name)]); // Super Gerit always comes by, also when you did not make him
  // The real avatars of the friends, for everybody: js/figuren.js. Your own drawing of somebody goes first, unless you are one of them
  window.Figuren?.load().then((ids) => {
    const { idOf, role, avatar, NAMES } = window.Figuren;
    for (const id of ids) {
      const mine = own.filter((person) => idOf(person.name) === id);
      if (role()) for (const person of mine) person.avatar = avatar(id);
      if (mine.length) continue;
      const person = { avatar: avatar(id), name: NAMES[id][0], lines: LINES };
      residents.push(person);
      queue.splice(Math.floor(Math.random() * (queue.length + 1)), 0, person);
    }
  });
  const coming = new Set(); // their images are still loading
  const look = (person) => JSON.stringify([person.name, person.avatar.parts]);
  const isHere = (person) => [...coming, ...walkers.map((w) => w.person)].some((one) => one === person || (person.name && look(one) === look(person)));
  function nextPerson() {
    // The chicken in a crown. Not Gerit and the friends: they are who they are
    if (queue.every(isHere)) for (const one of residents) if (one.plain && !one.name && !isHere(one)) one.avatar = Koopwaar.lend(one.plain);
    if (queue.every(isHere)) queue = shuffle([...own, ...residents.filter(({ rarity = 1 }) => Math.random() < rarity), ...Array.from({ length: 10 }, stranger)]);
    return queue.splice(queue.findIndex((person) => !isHere(person)), 1)[0]; // nobody walks here twice at the same time
  }

  const road = document.createElement('div');
  road.className = 'walkers';
  road.setAttribute('aria-hidden', 'true'); // only decoration
  home.append(road);
  // What they say is in a layer of its own, so nobody walks in front of a balloon
  const air = document.createElement('div');
  air.className = 'walkers walkers-words';
  air.setAttribute('aria-hidden', 'true');
  home.append(air);
  const talkers = new Set();
  function hush(w) {
    w.words?.remove();
    w.words = null;
    talkers.delete(w);
  }
  // The balloon goes where he goes
  function follow(w) {
    if (!w.words) return;
    if (!w.el.isConnected) return hush(w);
    const name = w.el.className.replace('walker', 'words');
    if (w.words.className !== name) w.words.className = name;
    for (const key of ['transform', 'opacity']) w.words.style[key] = w.el.style[key];
    w.words.style.setProperty('--small', w.scale || 1);
  }

  const JUMP = 0.8; // seconds
  // Room around the avatar for swinging arms and legs, in avatar units
  const SIDE = 140;
  const TOP = 100;
  const BOTTOM = 40;
  const size = () => (home.clientWidth > 700 ? 0.75 : 0.6); // pixels per avatar unit
  const doorX = () => door.offsetLeft + door.offsetWidth / 2 + door.offsetParent.offsetLeft;
  // The buildings where people go in and out: the arcade, and the ones of js/wereld.js. at: where the door is in the picture,
  // 0 is left. who: they come out of here most of the time. lines: what somebody else says who comes out
  const DOORS = [
    { at: 0.5, who: [], lines: [['Mijn record staat er nog. Op de laatste plek.', 'My record is still there. In last place.'], ['Nog één potje. Morgen.', 'One more game. Tomorrow.'], ['Het knopje bleef hangen. Echt waar.', 'The button got stuck. I swear.']] },
    { art: 'bakery', at: 0.77, who: ['Super Gerit'], lines: [['Ik had één koekje besteld. Het is al op.', 'I ordered one biscuit. It is gone already.'], ['Zes koekjes. Voor thuis. Vier koekjes.', 'Six biscuits. To take home. Four biscuits.'], ['Kruimels zijn gratis!', 'Crumbs are free!'], ['Ik kwam voor brood.', 'I came for bread.']] },
    { art: 'garage', at: 0.88, who: ['bart', 'max'], lines: [['Hij piept niet meer. Hij rijdt ook niet meer.', 'It does not squeak any more. It does not drive any more either.'], ['Ik kreeg een schroef mee. Waar was die van?', 'They gave me a screw. What was it from?'], ['Morgen klaar, zeiden ze.', 'Ready tomorrow, they said.'], ['Ik heb niet eens een auto.', 'I do not even have a car.']] },
    { art: 'barn', at: 0.5, who: ['Boer Harm', 'Kip'], lines: [['Er zit hooi in mijn sok.', 'There is hay in my sock.'], ['Ik mocht de kip niet wakker maken. Te laat.', 'I was not allowed to wake the chicken. Too late.'], ['Ik zocht de wc.', 'I was looking for the toilet.']] },
  ];
  for (const one of DOORS) one.el = one.art && document.querySelector(`.thing[data-art="${one.art}"]`);
  const placeOf = (one) => {
    if (!one.art) return doorX();
    if (!one.el) return NaN; // no world around the homepage
    const box = one.el.getBoundingClientRect();
    return box.left + box.width * one.at - home.getBoundingClientRect().left;
  };
  const livesIn = (person, one) => one.who.includes(person.avatar.parts.head?.item) || one.who.includes(window.Figuren?.idOf(person.name));
  const walkers = [];
  const isShut = (one) => Boolean(window.Dagdeel?.isShut(one.art)); // js/dagdeel.js: the biscuit shop at night
  // What you see of the street now. js/wereld.js scrolls it
  const view = () => window.Wereld?.view() || { left: 0, right: home.clientWidth };

  // from: 'left', 'right', 'door' (of the arcade), one of DOORS, or a place on the street in pixels
  async function add(person, from) {
    if (from === 'door') from = DOORS[0];
    const isOut = typeof from === 'object';
    if (isHere(person)) throw new Error('Already on the street');
    coming.add(person);
    const parts = await Avatar.layers(person.avatar).finally(() => coming.delete(person));
    const el = document.createElement('div');
    el.className = 'walker';
    el.innerHTML = '<canvas></canvas><i></i>';
    const canvas = el.firstChild;
    const scale = size();
    const dpr = Math.min(2, devicePixelRatio || 1);
    const width = (Avatar.WIDTH + SIDE * 2) * scale;
    const height = (Avatar.HEIGHT + TOP + BOTTOM) * scale;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    canvas.style.bottom = `${-BOTTOM * scale}px`;
    if (person.name) {
      const name = document.createElement('b');
      name.textContent = person.name;
      el.append(name);
    }
    const w = {
      el, parts, person, height, ctx: canvas.getContext('2d'), zoom: scale * dpr,
      x: from === 'left' ? view().left - 80 : from === 'right' ? view().right + 80 : isOut ? placeOf(from) : from,
      dir: from === 'left' ? 1 : from === 'right' ? -1 : pick([-1, 1]),
      lane: between(6, 30), // how far from the edge of the page
      deep: isOut ? 1 : 0, // 1: inside a building, 0: on the street
      going: isOut ? 'out' : 'walk',
      door: isOut ? from : null, // the building he was in
      visits: Math.random() < 0.4, // goes into a building on the way
      speed: between(46, 84) * (scale / 0.62) * Avatar.walkSpeed(person.avatar) * (window.Karakter?.speed(person) || 1), step: Math.random() * 6, wait: 0, wave: 0, jump: 0, talk: 0,
    };
    el.style.zIndex = 100 - Math.round(w.lane);
    el.querySelector('i').addEventListener('click', () => speak(w));
    walkers.push(w);
    sloper?.meet(w);
    show(w, 0);
    road.append(el);
    return w;
  }

  function say(w, line, seconds) {
    hush(w);
    const bubble = document.createElement('p');
    bubble.innerHTML = both(line);
    w.words = document.createElement('div');
    w.words.append(bubble);
    follow(w);
    // js/stunts.js has a stage in front of everything
    if (w.el.isConnected && w.el.parentElement !== road) w.el.parentElement.append(w.words);
    else air.append(w.words);
    talkers.add(w);
    // Not over the edge of the screen
    const half = bubble.offsetWidth / 2 + 8;
    const { left, right } = view();
    bubble.style.translate = `calc(-50% + ${Math.round(Math.max(left + half - w.x, 0) + Math.min(right - half - w.x, 0))}px) 0`;
    w.talk = seconds;
  }

  // Nobody is talking right next to him. For what they say to nobody
  const isQuiet = (w) => [...talkers].every((one) => one === w || Math.abs(one.x - w.x) > 280);

  function speak(w) {
    if (w.caught) return w.caught(); // js/introvert.js
    if (w.wake) return w.wake(); // js/slaap.js
    if (w.going !== 'walk' || w.act || w.lift > 0) return;
    const isUsual = !w.lines && (w.person.lines === LINES || own.includes(w.person));
    const lines = (isUsual && Math.random() < 0.5 && window.Karakter?.lines(w.person)) || (isUsual && w.person.avatar.hat && !own.includes(w.person) && Math.random() < 0.6 && hatLines(w.person.avatar.hat)) || (isUsual && Math.random() < 0.35 && window.Dagdeel?.lines()) || w.lines || w.person.lines;
    let line = pick(lines);
    while (line === w.line && lines.length > 1) line = pick(lines);
    w.isClicked = true;
    w.line = line;
    say(w, line, 2.6);
    w.wait = 2.6;
    w.jump = isCalm ? 0 : JUMP; // first a jump, then it waves
    w.wave = isCalm ? 0 : 1.1;
  }

  // An avatar with the name Mielesgames tries to break the building
  const sloper = window.Sloper?.({ home, road, door, street: STREET, walkers, own, add, say, size, isCalm });
  for (const person of [...own, ...residents.filter((one) => one.name)]) person.lines = sloper?.lines(person) || person.lines;

  // The way somebody walks does something: js/loopjes.js
  const loopjes = window.Loopjes?.({ walkers, add, say, pick, isCalm, isQuiet });

  function move(w, dt) {
    w.talk -= dt;
    if (w.jump > 0) w.jump = Math.max(0, w.jump - dt);
    else w.wave = Math.max(0, w.wave - dt);
    if (w.talk <= 0) hush(w);
    if (sloper?.move(w, dt)) return;
    loopjes?.move(w, dt);
    if (w.wait > 0) {
      w.wait -= dt;
      return;
    }
    const speed = w.speed * (w.boost || 1);
    w.step += dt * speed * 0.115;
    if (w.going === 'walk') {
      const before = w.x;
      w.x += w.dir * speed * dt;
      if (w.visits && DOORS.some((one) => one !== w.door && !isShut(one) && (placeOf(one) - before) * (placeOf(one) - w.x) <= 0)) {
        w.going = 'in';
        w.wait = 0.5;
      }
    } else {
      w.deep += (w.going === 'in' ? 1 : -1) * dt * 0.8;
      if (w.going === 'out' && w.deep <= 0) {
        w.deep = 0;
        w.going = 'walk';
        const isUsual = w.person.lines === LINES || own.includes(w.person); // a chicken only says bawk
        if (w.door && isUsual && !livesIn(w.person, w.door) && isQuiet(w) && Math.random() < 0.4) say(w, pick(w.door.lines), 2.8);
      }
    }
  }

  // The graphics driver can start again (the screen blinks), and then a canvas is empty and sometimes stays that way: a new one
  function revive(w) {
    w.lost = w.ctx.isContextLost?.() ? (w.lost || 0) + 1 : 0;
    if (w.lost < 60) return;
    const canvas = w.ctx.canvas.cloneNode();
    w.ctx.canvas.replaceWith(canvas);
    w.ctx = canvas.getContext('2d');
    w.lost = 0;
  }
  function show(w, time) {
    revive(w);
    const { ctx } = w;
    const isWalking = w.wait <= 0;
    const swing = isWalking && !isCalm ? Math.sin(w.step) * (w.going === 'walk' ? 25 : 12) : 0;
    let pose = { rightLeg: swing, leftLeg: -swing, rightArm: 4 - swing * 0.8, leftArm: -4 - swing * 0.8, head: isCalm ? 0 : Math.sin(isWalking ? w.step * 2 : time * 2) * 2.5 };
    // Everybody walks and jumps in the way that was chosen in the fitting room
    const air = 1 - w.jump / JUMP;
    if (w.jump > 0) pose = Avatar.move(w.person.avatar, 'jump', air);
    else if (isWalking && !isCalm && w.going === 'walk') pose = Avatar.move(w.walkAs ? { moves: { walk: w.walkAs } } : w.person.avatar, 'walk', w.step / (Math.PI * 2));
    else if (!isWalking && !isCalm) pose = Avatar.move(w.person.avatar, 'idle', time / 2.6);
    if (w.isShy && isWalking && w.jump <= 0) pose = { ...pose, head: 15, rightArm: pose.rightArm * 0.3, leftArm: pose.leftArm * 0.3 }; // looks at his shoes
    if (!isCalm && w.jump <= 0 && !w.pose) pose = window.Karakter?.hold(w.person, pose, time) || pose;
    if (w.wave > 0 && w.jump <= 0) pose.rightArm = 140 + Math.sin(time * 16) * 16;
    if (w.pose) pose = w.pose; // js/sloper.js
    ctx.canvas.style.transform = w.jump > 0 ? `translateY(${(-4 * 46 * air * (1 - air)).toFixed(1)}px)` : '';
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.scale(w.zoom, w.zoom);
    ctx.translate(SIDE + Avatar.WIDTH / 2, TOP);
    if (w.wall || typeof w.floor === 'number') { // a part of him is in the wall or in the floor
      const unit = size() * w.scale;
      const edge = w.wall ? (w.wall.x - w.x) / unit : 0;
      const ground = typeof w.floor === 'number' ? 256 + (w.lift - w.floor) / unit : 999;
      ctx.beginPath();
      ctx.rect(w.wall?.side < 0 ? edge : -999, -999, w.wall ? (w.wall.side < 0 ? 999 : 999 + edge) : 1998, Math.max(0, 999 + ground));
      ctx.save();
      ctx.clip();
    } else {
      ctx.save();
    }
    if (w.room) { // inside the arcade, seen through the door
      const unit = size() * w.scale;
      const height = (up) => 260 + (w.lane + w.lift - up) / unit;
      ctx.beginPath();
      ctx.rect((w.room.left - w.x) / unit, height(w.room.high), (w.room.right - w.room.left) / unit, (w.room.high - w.room.low) / unit);
      ctx.clip();
    }
    ctx.scale(w.going === 'walk' ? w.dir : 1, 1);
    ctx.translate(-Avatar.WIDTH / 2, 8);
    if (w.far) { // js/wielen.js: he sits on something, and the arm and leg on the other side are behind it
      w.far.setTransform(1, 0, 0, 1, 0, 0);
      w.far.clearRect(0, 0, w.far.canvas.width, w.far.canvas.height);
      w.far.setTransform(ctx.getTransform());
      Avatar.paint(w.far, w.parts.filter(({ part }) => part.startsWith('left')), pose);
    }
    Avatar.paint(ctx, w.far ? w.parts.filter(({ part }) => !part.startsWith('left')) : w.parts, pose);
    ctx.restore();
    if (w.poke?.length) { // these parts stick out of the wall
      ctx.save();
      ctx.scale(w.dir, 1);
      ctx.translate(-Avatar.WIDTH / 2, 8);
      Avatar.paint(ctx, w.parts.filter((layer) => w.poke.includes(layer.part)), pose);
      ctx.restore();
    }
    const deep = Math.min(1, Math.max(0, w.deep));
    const lift = w.lift || 0;
    const up = w.lane + (STREET - w.lane) * deep + lift;
    const isFast = !w.act && w.boost > 2.2 && isWalking;
    w.el.classList.toggle('is-fast', isFast);
    if (isFast) w.el.style.setProperty('--behind', `${-w.dir * 16}px`);
    w.el.classList.toggle('walker-high', lift > STREET || w.scale > 1.2 || w.floor === Infinity);
    w.el.style.transform = `translate(${w.x.toFixed(1)}px, ${(-up).toFixed(1)}px) scale(${(1 - deep * 0.14) * (w.scale || 1)})`;
    w.el.style.setProperty('--small', w.scale || 1);
    w.el.style.opacity = Math.min(1, (1 - deep) * 2.5) * (w.fade ?? 1); // fade: js/vrienden.js
    follow(w);
  }

  const most = () => (home.clientWidth > 700 ? Math.min(5, Math.max(3, Math.round(home.clientWidth / 400))) - (window.Dagdeel?.isNight() ? 1 : 0) : 2);
  function comeFrom(person) {
    const { left, right } = view();
    const near = DOORS.filter((one) => placeOf(one) > left + 20 && placeOf(one) < right - 20 && (!isShut(one) || livesIn(person, one)));
    const usual = near.find((one) => livesIn(person, one));
    return usual && Math.random() < 0.7 ? usual : pick(['left', 'right', 'left', 'right', ...near, ...near.filter((one) => one.art)]);
  }
  const free = () => between(home.clientWidth * 0.1, home.clientWidth * 0.6);

  try {
    // Somebody is there already when you arrive
    await add(nextPerson(), free());
    if (isCalm) return; // and stays there: no walking for people who do not want things to move
  } catch {
    return; // no images, nobody on the street
  }

  let isVisible = true;
  let isBusy = false;
  let next = 2.5;
  let last = 0;
  new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting;
    if (isVisible) requestAnimationFrame(frame);
  }, { rootMargin: '200px' }).observe(home.parentElement); // also when you look at the land next to it

  function leave(i) {
    walkers[i].el.remove();
    walkers.splice(i, 1);
  }

  function frame(now) {
    if (!isVisible || now === last) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    requestAnimationFrame(frame); // first, so one mistake in an act does not stop the whole street
    if (window.Vecht?.isOn) return; // js/gevecht.js: everybody waits
    for (let i = walkers.length - 1; i >= 0; i--) {
      const w = walkers[i];
      // Out of sight he stands still, and that costs nothing. Back in sight within two seconds: then he has walked on
      // meanwhile. After that he is gone. Somebody who is busy with something goes on, the others count on him
      if (!w.act) {
        const { left, right } = view();
        const ahead = w.x + (w.going === 'walk' && w.wait <= 0 ? w.dir * w.speed * (w.away || 0) : 0);
        if (ahead < left - 110 || ahead > right + 110) {
          w.away = (w.away || 0) + dt;
          if (w.away > 2) leave(i);
          continue;
        }
        for (; w.away > 0; w.away -= 0.05) if (!w.act) move(w, 0.05);
      }
      w.away = 0;
      move(w, dt);
      if (!w.act && w.going === 'in' && w.deep >= 1) leave(i);
      else if (!window.Hokje?.now?.isCovered) show(w, now / 1000);
    }
    for (const w of talkers) if (!w.el.isConnected) hush(w);
    next -= dt;
    const crowd = walkers.filter((w) => !w.isPlayer && !w.away).length;
    if (!crowd) next = Math.min(next, 0.6); // you just came here, and it is empty
    if (next < 0 && crowd < most() && !isBusy) {
      next = between(2, 5);
      isBusy = true;
      const person = nextPerson();
      add(person, comeFrom(person)).catch(() => {}).finally(() => { isBusy = false; });
    }
  }
})();
