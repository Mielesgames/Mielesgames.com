// Player 1. Now and then somebody on the street of the homepage drops a play button that does not belong there (Pejoe with a
// bug, Mielesgames from the arcade, or anybody who trips over it). Press it and you walk down the street yourself, as your own
// avatar. js/sloper.js loads this and lends its tools. In the console: mieles.speel().
//
//   Arrow keys or A and D  walk        Space, up or W  jump
//   Up and down             climb a ladder
//   Down or S              duck, and slide when he is walking: js/bukken.js
//   E                      use what you stand in front of, go inside (js/binnen.js), talk to somebody, or pick up lost property
//   E next to a thief      a fight in turns: js/gevecht.js. So does landing on his head
//   E at a drawing in chalk on the wall: through the door, or up the ladder to the roof: js/krijt.js. That has the lava too
//   Q                      take something that is not yours: js/vingers.js
//   Escape                 stop
//
// On a touchscreen there are buttons. There are ten coins in the whole world of js/wereld.js. With all ten you can buy a
// biscuit at the bakery, with a key in it. That one fits door 99, and you come out of door 101.
// After that somebody giggles behind door 100: knock three times, js/honderd.js. The coins he has are kept in this browser (key
// 'muntjes'), until he buys the biscuit. With the key there are no coins any more.
window.Speler = function ({ home, road, door, walkers, add, say, size, begin, clamp, pick, shake }) {
  const { both, unlock, toast } = window.Eggs;
  const frame = document.querySelector('.world-frame');
  const SPEED = 260; // pixels per second
  const JUMP = 760;
  const FALL = 1900;
  // Where the coins are, from 0 (the left end of the world) to 1, and how high. Above 200 you have to jump
  const COINS = [[0.03, 60], [0.12, 250], [0.21, 60], [0.31, 270], [0.4, 60], [0.55, 270], [0.66, 60], [0.77, 250], [0.88, 60], [0.98, 270]];
  const HELLO = [
    ['Hoi. Wie bestuurt jou?', 'Hi. Who is controlling you?'],
    ['Jij loopt raar. Alsof iemand op knopjes drukt.', 'You walk funny. As if somebody is pressing buttons.'],
    ['Ik ben ook speler 1. Van mijn eigen leven.', 'I am player 1 too. Of my own life.'],
    ['Druk eens op springen. Nee, laat maar.', 'Try the jump button. No, never mind.'],
    ['Als jij mij aanklikt, voel ik dat.', 'When you click me, I can feel it.'],
    ['Muntjes? Hier? Waarvoor?', 'Coins? Here? What for?'],
  ];

  // ---------- fighting ----------
  // Who he can fight with now: { kind, x(), isOpen(), foe, partner, end('won', 'lost' or 'fled') }. js/boef.js and js/setjes.js put
  // somebody in this list, and take him out again. js/bezoek.js calls Vecht itself, inside
  const foes = window.Vijanden = window.Vijanden || [];
  const loadFight = () => new Promise((done, reject) => { if (window.Gevecht) done(); else document.head.append(Object.assign(document.createElement('script'), { src: '/js/gevecht.js', onload: done, onerror: reject })); });
  window.Vecht = async function (foe, { place = 'straat', isFirst = false } = {}) {
    if (window.Vecht.isOn || !player) return 'fled';
    window.Vecht.isOn = true;
    letGo();
    let end = 'fled';
    try {
      const { parts, person: { avatar, name } } = player;
      await loadFight();
      end = await window.Gevecht.start({ kind: foe.kind, hero: { parts, avatar, name }, partner: foe.partner || null, foe: foe.foe || null, place, isFirst });
    } catch { /* it did not load: then nobody fights */ }
    window.Vecht.isOn = false;
    letGo();
    map?.found('arena'); // js/arena.js: for more
    foe.end?.(end);
    if (place === 'straat' && end !== 'fled' && player) setTimeout(() => { if (player) window.Opkijken?.now?.see(end === 'won' ? 'gewonnen' : 'verloren', player); }, 900);
    return end;
  };
  const foeNear = (far = 130) => foes.find((one) => one.isOpen() && Math.abs(one.x() - player.x) < far);

  let egg = null; // the button on the street
  let player = null;
  let isStarting = false;
  let street = null; // the others, js/samen.js
  const keys = { left: false, right: false, jump: false, down: false };

  // boss: { parts, name, done } when you are somebody else for a while, js/dak.js
  function drop(x, up = 180, boss = null) {
    if (egg || player || isStarting) return false;
    const el = document.createElement('div');
    el.className = 'play-egg';
    el.innerHTML = `<button type="button"><span>${both(['Speel', 'Play'])}</span></button>`;
    const { left, right } = window.Wereld?.view() || { left: 0, right: home.clientWidth };
    const place = clamp(x, left + 60, right - 60);
    el.style.setProperty('--x', `${place}px`);
    el.style.setProperty('--from', `${-up}px`);
    road.append(el);
    egg = el;
    el.end = () => {
      clearTimeout(gone);
      el.remove();
      egg = null;
      boss?.done();
    };
    const gone = setTimeout(el.end, 25000);
    el.firstChild.addEventListener('click', () => {
      clearTimeout(gone);
      el.remove();
      egg = null;
      start(place, boss);
    });
    return true;
  }

  // ---------- playing ----------
  const KEYS = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'jump', w: 'jump', ' ': 'jump', ArrowDown: 'down', s: 'down', e: 'use', q: 'steal', Escape: 'stop' };
  function press(event) {
    const key = KEYS[event.key.length === 1 ? event.key.toLowerCase() : event.key];
    const isDown = event.type === 'keydown';
    if (key in keys && !isDown) keys[key] = false; // letting go always counts, or he walks on forever
    // The friends of js/stunts.js open a window too, but that one is not for the visitor
    if (window.Vecht.isOn) return;
    const isWindow = document.querySelector(':popover-open') && !document.querySelector('.stunt-stage');
    if (!key || event.ctrlKey || event.metaKey || event.altKey || isWindow || event.target.closest?.('input, textarea')) return;
    event.preventDefault(); // js/wereld.js does not scroll then
    if (key === 'stop') { if (isDown) (room ? room.leave() : stop()); } else if (key === 'use') { if (isDown && !event.repeat) use(); } else if (key === 'steal') { if (isDown && !event.repeat) steal(); } else keys[key] = isDown;
  }
  // ---------- ten coins, a biscuit, a key and a door ----------
  const KEY = 'mieles-sleutel';
  let hasKey = false;
  try { hasKey = localStorage.getItem(KEY) === '1'; } catch { /* no storage: then he has to buy it again */ }
  let isRich = false; // all ten coins in his pocket
  let trip = null; // through a door: { to, time }
  let climb = null; // up a ladder of chalk: { art, time, from, high }
  const bumped = new WeakSet(); // doors of chalk that he walked into
  const lines = []; // what he says after this, one by one
  // The buildings with a room behind the door. How far the door is in the picture, as in js/home.js
  const DOORS = { bakery: 0.77, garage: 0.88, barn: 0.5, ship: 0.5, wc: 0.5, 'door-100': 0.5 };
  const toilet = () => window.Hokje?.now; // js/hokje.js: no room of js/binnen.js, and somebody can be in there
  const ROOM = { ship: 'dek', 'door-100': 'honderd' }; // the rooms of js/zee.js and js/honderd.js. The others have the name of the building
  let room = null; // where he is inside: { art, deep, inside }
  const invited = new Set();
  const greeted = new WeakSet();
  const dared = new WeakSet(); // he said that he wants to fight with him
  const isShut = (art) => Boolean(window.Dagdeel?.isShut(art)); // js/dagdeel.js: not at night
  function doorAt(art) {
    const box = document.querySelector(`.thing[data-art="${art}"]`)?.getBoundingClientRect();
    return box ? box.left + box.width * DOORS[art] - road.getBoundingClientRect().left : Infinity;
  }
  const farTo = (art) => Math.abs(doorAt(art) - player.x);
  // The nearest one: the ship can lie on top of another building, js/zee.js
  const entrance = () => Object.keys(DOORS).filter((art) => !isShut(art) && (art !== 'door-100' || isFound) && (art === 'wc' ? toilet() : window.Binnen?.isRoom(ROOM[art] || art)) && farTo(art) < 60).sort((a, b) => farTo(a) - farTo(b))[0];
  function goIn(art) {
    letGo();
    if (art === 'wc' && !toilet().canEnter(player)) return;
    room = { art, deep: 0, inside: null, leave() { this.inside?.leave(); } };
  }
  const roomOf = (art, kind) => (kind === 'wc' ? toilet() : window.Binnen).enter(kind === 'wc' ? { w: player, frame, keys, visit: map?.found, fingers } : kind, { w: player, frame, keys, lines, buy: () => quest(art), visit: map?.found, fingers });
  // Right away to a place on the map of js/kaart.js. The door is where he comes out again
  async function travel(place) {
    if (isStarting || isCalm) return;
    if (!player && document.querySelector('.world.is-locked')) return window.Wereld.notice();
    const isStreet = place === 'straat';
    const isJail = ['bureau', 'cel', 'krijt', 'dak', 'arena'].includes(place); // no building on the street
    const art = isStreet || isJail ? null : place in DOORS ? place : place === 'honderd' ? 'door-100' : 'ship';
    const doorOf = () => doorAt(art);
    if (!player) {
      egg?.end();
      const { left, right } = window.Wereld.view();
      await start(!art ? (left + right) / 2 : doorOf());
      if (!player) return;
    }
    letGo();
    trip = climb = null;
    lines.length = 0;
    room?.inside?.remove();
    room = null;
    Object.assign(player, { deep: 0, scale: 1, lift: 0 });
    if (isStreet) return;
    if (isJail) return void lockUp(place);
    player.x = doorOf();
    if (isShut(art)) return void say(player, ['Gesloten. Om zeven uur gaat hij weer open.', 'Closed. It opens again at seven.'], 2.8);
    if (art === 'wc' && !toilet().canEnter(player)) return;
    room = { art, deep: 1, inside: roomOf(art, place), leave() { this.inside?.leave(); } };
  }
  // ---------- the police: js/vingers.js ----------
  function lockUp(kind) {
    letGo();
    lines.length = 0;
    room?.inside?.remove();
    Object.assign(player, { deep: 1, lift: 0 });
    room = { art: null, deep: 1, inside: roomOf(null, kind), leave() { this.inside?.leave(); } };
  }
  function arrest(isInside, cop) {
    if (!player || (isInside && !room)) return;
    const kind = fingers.sentence(true);
    if (cop) say(cop, ['Hebbes! Mee jij.', 'Got you! Come along.'], 1.6);
    say(player, ['Het was... om te lenen?', 'I was... borrowing it?'], 1.4);
    if (isInside && kind === 'bureau' && !room.art) return; // he is there already
    const caught = player;
    setTimeout(() => {
      if (player !== caught) return;
      lockUp(kind);
      unlock('betrapt');
    }, isInside ? 300 : 1300);
  }
  function steal() {
    if (!player) return;
    if (room) return void room.inside?.steal();
    if (fingers?.tear()) return;
    say(player, pick([['Buiten is alles al van iedereen.', 'Outside everything belongs to everybody.'], ['De straat past niet in mijn zak.', 'The street does not fit in my pocket.']]), 1.8);
  }

  // Every frame when he is not on the street. The others see him go through the door
  function inside(w, dt) {
    if (room.inside && !room.inside.isDone) return room.inside.step(dt);
    if (room.inside?.isOut) room.deep = 0;
    if (room.art === 'ship' && room.inside && window.Zee && !room.isPlaced) { // the ship is not always where it was
      room.isPlaced = true;
      w.x = doorAt(window.Zee.out);
      const gawk = window.Zee.gawk();
      if (gawk) {
        shake();
        const near = walkers.filter((one) => one !== w && !one.act && !one.isPlayer && Math.abs(one.x - w.x) < 700).slice(0, 2);
        near.forEach((one, i) => {
          Object.assign(one, { dir: Math.sign(w.x - one.x) || 1, wait: 3 + i });
          setTimeout(() => { if (walkers.includes(one) && !one.act) say(one, gawk[(i + Math.floor(Math.random() * 2) * 2) % gawk.length], 3); }, 500 + i * 1500);
        });
      }
    }
    if (room.inside?.kind === 'dak') { // the ladder is gone: down he comes
      const isByShip = room.art === 'ship';
      room = null;
      Object.assign(w, { deep: 0, lift: 330 * size() });
      lines.push(isByShip ? ['Een loopplank had geholpen.', 'A gangplank would have helped.'] : ['De ladder was weg. De zwaartekracht niet.', 'The ladder was gone. Gravity was not.']);
      window.Opkijken?.now?.see('dakval', w);
      return void fingers?.outside();
    }
    room.deep += (room.inside ? -1 : 1) * dt * 2.2;
    w.deep = clamp(room.deep, 0, 1);
    w.pose = Avatar.move(w.person.avatar, 'walk', room.deep * 2);
    if (!room.inside && room.deep >= 1) {
      const { art } = room;
      room.inside = roomOf(art, ROOM[art] || art);
    } else if (room.inside && room.deep <= 0) {
      w.deep = 0;
      if (room.art === 'krijt') window.Opkijken?.now?.see('muur', w);
      room = null;
      fingers?.outside();
    }
  }
  const middleOf = (art) => {
    const box = document.querySelector(`.thing[data-art="${art}"]`).getBoundingClientRect();
    return (box.left + box.right) / 2 - road.getBoundingClientRect().left;
  };
  // True: something happened, so the thing itself says nothing
  const { read, write, has } = window.Eggs;
  let isFound = read('deur100', false) === true; // the one behind door 100 opened it
  let knocks = 0;
  const COUNTER = [
    (n) => [`Eén koekje kost tien muntjes. Ik heb er ${n}. Ze liggen buiten op straat.`, `One biscuit costs ten coins. I have ${n}. They are outside, on the street.`],
    (n) => [`Nog ${10 - n} te gaan. Sommige muntjes hangen hoog: springen!`, `${10 - n} to go. Some coins hang high up: jump!`],
  ];
  let asked = 0;
  // Door 100: he knocks, and somebody in there answers
  const ANSWERS = [['Sssst! Ik ben er niet!', 'Shhhh! I am not here!'], ['Ben je al klaar met tellen? Je was bij 99!', 'Have you finished counting? You were at 99!']];
  function knock() {
    const el = document.querySelector('.thing[data-art="door-100"]');
    el.classList.remove('does-shake');
    void el.offsetWidth; // so it starts again
    el.classList.add('does-shake');
    if (knocks < ANSWERS.length) return window.Wereld.words(el, ANSWERS[knocks++]);
    isFound = true;
    write('deur100', true);
    player.talk = 0;
    say(player, ['HONDERD! Wie niet weg is, is gezien!', 'A HUNDRED! Ready or not, here I come!'], 1.6);
    const w = player;
    setTimeout(() => { if (player === w && !room) goIn('door-100'); }, 1500);
  }
  function quest(art) {
    if (art === 'door-100' && !isFound && has('deur99')) {
      knock();
      return true;
    }
    if (art === 'bakery' && room && !isRich && asked++ % 2 === 0) { // the counter says what it wants
      lines.push(hasKey ? ['Ik heb mijn koekje al gehad. Er zat een sleutel in. Van deur 99, helemaal rechts op straat.', 'I already had my biscuit. There was a key in it. For door 99, all the way on the right of the street.'] : COUNTER[(asked >> 1) % 2](COINS.length - coins.length));
      return true;
    }
    if (art === 'bakery' && isRich && !hasKey && !isShut(art)) {
      isRich = false;
      write('muntjes', []);
      hasKey = true;
      try { localStorage.setItem(KEY, '1'); } catch { /* no storage */ }
      lines.push(['Eén koekje, alstublieft. Tien muntjes?!', 'One biscuit, please. Ten coins?!'], ['*krak* AU. Er zit iets hards in.', '*crack* OW. There is something hard in it.'], ['Een sleutel! Er staat 99 op.', 'A key! It says 99.'], ['Rechts, voorbij de garage, stonden toch deuren met nummers?', 'Were there not doors with numbers on the right, past the garage?']);
      panel.querySelector('b').textContent = 0;
      showKey();
      return true;
    }
    if (hasKey && (art === 'door-99' || art === 'door-101')) {
      if (trip) return true;
      trip = { to: art === 'door-99' ? 'door-101' : 'door-99', time: 0 };
      return true;
    }
    return false;
  }
  function showBag(count) {
    if (!panel) return;
    let el = panel.querySelector('.player-bag');
    if (!count) return void el?.remove();
    if (!el) {
      el = document.createElement('p');
      el.className = 'player-bag';
      panel.querySelector('p').after(el);
    }
    el.innerHTML = `<b>${count}</b> ${both(['in mijn zakken, niet van mij', 'in my pockets, not mine'])}`;
  }
  function showKey() {
    if (!hasKey) return;
    panel.querySelector('.player-coins').hidden = true; // he does not need them any more
    panel.querySelector('p').insertAdjacentHTML('beforeend', `<span class="player-key" aria-hidden="true"></span> ${both(['Sleutel van deur 99', 'Key to door 99'])}`);
  }

  const letGo = () => Object.assign(keys, { left: false, right: false, jump: false, down: false });
  // Another program, another tab, or the edge of the window: the key goes up and nobody tells us. When it is still down it
  // repeats, and he walks on. The others have to know it now, because in a hidden tab there is no next frame
  function lost() {
    letGo();
    if (player) street?.halt();
  }
  const isTouch = matchMedia('(pointer: coarse)').matches;
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const map = isCalm ? null : window.Kaart?.({ travel, letGo });
  const fingers = isCalm ? null : window.Vingers?.({ walkers, add, say, size, begin, clamp, pick, keys, arrest, unlock, getPlayer: () => player, showBag });
  const resized = () => { if (!isTouch) letGo(); }; // on a phone the address bar does that all the time
  const hidden = () => { if (document.hidden) lost(); };
  let act = null;
  let guard;
  // Whatever happens on the street, the visitor keeps the controls
  function watch() {
    if (!player || player.act === act) return;
    if (!walkers.includes(player)) return stop();
    begin(player, act = playing(player));
  }

  const lostProperty = () => window.Verloren?.now; // js/verloren.js: he can take it to the box
  // The door of the arcade is another page, so not by accident: the first time he only asks
  let gateAt = -Infinity;
  function enterArcade() {
    if (performance.now() - gateAt > 5000) {
      gateAt = performance.now();
      player.talk = 0;
      return void say(player, isTouch ? ['De arcade in? Nog een keer E.', 'Into the arcade? E once more.'] : ['De arcade in? Druk nog een keer op E.', 'Into the arcade? Press E once more.'], 3);
    }
    try { sessionStorage.setItem('mieles-loopt', 'binnen'); } catch { /* no storage: then he stays outside */ }
    location.href = door.href; // js/speelhalspeler.js
  }
  door.addEventListener('click', (event) => {
    if (!player || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    if (!room) enterArcade();
  });
  // A drawing in chalk: js/krijt.js
  const drawn = () => (player.lift === 0 ? window.Krijt?.near(player.x) : null);
  function useChalk(art) {
    player.talk = 0;
    if (art.kind === 'ladder') {
      letGo();
      climb = { art, time: 0, from: player.x, high: 74 + art.high - player.lane - 150 * size() };
    } else if (art.kind === 'deur' && !bumped.has(art)) {
      bumped.add(art);
      shake();
      say(player, ['BONK. Au. Het is een muur. ...Of klemt hij? Nog een keer!', 'BONK. Ow. It is a wall. ...Or is it stuck? Once more!'], 3);
    } else if (art.kind === 'deur') goIn('krijt');
    else say(player, window.KrijtEcht?.now?.touch(art) || window.Krijt.line(art), 2.6);
  }
  function use() {
    if (!player || climb || lava?.isOut) return; // on the ladder, or flat on the ground
    if (room) return void room.inside?.use();
    const enemy = player.lift === 0 && foeNear();
    if (enemy) return void window.Vecht(enemy);
    if (lostProperty()?.use(player)) return;
    const chalk = drawn();
    if (chalk) return useChalk(chalk);
    const numbered = atNumber();
    if (numbered && quest(numbered)) return; // before anybody who happens to walk past
    const gate = door.getBoundingClientRect();
    const here = road.getBoundingClientRect().left + player.x;
    const isAtGate = here > gate.left && here < gate.right;
    const art = entrance();
    // Somebody to talk to is more fun than a door, but only once: on a busy street you would never get in
    const other = walkers.filter((one) => one !== player && Math.abs(one.x - player.x) < 110).sort((a, b) => Math.abs(a.x - player.x) - Math.abs(b.x - player.x))[0];
    if (other && !other.act && other.going === 'walk' && !((isAtGate || art) && greeted.has(other))) {
      greeted.add(other);
      other.dir = Math.sign(player.x - other.x) || 1;
      other.wait = 2.8;
      say(other, pick(HELLO), 2.8);
      window.Miebux?.touch(other.el.querySelector('i'), 'straat');
      return;
    }
    if (isAtGate) return enterArcade();
    if (art) return goIn(art);
    if (toilet()?.talk(player.x)) return; // somebody in the queue has a story
    const thing = window.Wereld?.near(player.x);
    const trace = !thing && window.Sporen?.list.find((one) => !one.isWall && Math.abs(one.x - player.x) < 60);
    if (trace) return void say(player, [`Hé, ${trace.name[0]}. Die laat ik maar staan.`, `Hey, ${trace.name[1]}. I had better leave that there.`], 2.2);
    if (thing) window.Miebux?.touch(thing, 'straat');
    if (thing && quest(thing.closest('.thing').dataset.art)) return;
    if (thing) thing.click();
    else say(player, pick([['Hier is niks.', 'There is nothing here.'], ['Ik druk op een knop die er niet is.', 'I am pressing a button that is not there.']]), 1.6);
  }

  // The score and the buttons for a touchscreen
  let panel;
  function showPanel() {
    panel = document.createElement('div');
    panel.className = 'player-panel';
    panel.innerHTML = `
      <p><span class="player-coins"><img src="/assets/Home/coin.png" alt="" width="24" height="24"> <b>0</b> / ${COINS.length}</span></p>
      <button type="button" class="player-stop">${both(['Stop', 'Stop'])}</button>
      <p class="player-help">${both(['Pijltjes: lopen. Spatie: springen. Omlaag: bukken. E: gebruiken.', 'Arrows: walk. Space: jump. Down: duck. E: use.'])}</p>
      <div class="player-pad">
        <button type="button" data-key="left" aria-label="←"></button><button type="button" data-key="right" aria-label="→"></button>
        <button type="button" data-key="use">E</button><button type="button" data-key="steal" aria-label="${document.documentElement.lang === 'en' ? 'Steal' : 'Pikken'}">✋</button><button type="button" data-key="down" aria-label="↓"></button><button type="button" data-key="jump" aria-label="↑"></button>
      </div>`;
    panel.querySelector('.player-stop').addEventListener('click', stop);
    for (const el of panel.querySelectorAll('[data-key]')) {
      const { key } = el.dataset;
      el.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        if (key === 'use') return use();
        if (key === 'steal') return steal();
        keys[key] = true;
        el.setPointerCapture(event.pointerId);
      });
      for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(end, () => { if (key in keys) keys[key] = false; });
      el.addEventListener('contextmenu', (event) => event.preventDefault());
    }
    frame.append(panel);
    showKey();
    showBag(fingers?.count() || 0);
  }

  // Not alone on the street: how many players there are, and what you can say to them
  function showPlayers(count) {
    panel.dataset.players = count;
    let el = panel.querySelector('.player-talk');
    if (!count) return el?.remove();
    if (!el) {
      el = document.createElement('div');
      el.className = 'player-talk';
      el.innerHTML = `<span></span>${street.LINES.map((line, i) => `<button type="button" data-line="${i}">${both(line)}</button>`).join('')}`;
      el.addEventListener('click', (event) => {
        const line = event.target.closest('[data-line]');
        if (line) street?.speak(Number(line.dataset.line));
      });
      panel.append(el);
    }
    el.querySelector('span').innerHTML = both(count === '1' ? ['Nog niemand anders', 'Nobody else yet'] : [`${count} spelers`, `${count} players`]);
    el.classList.toggle('is-alone', count === '1');
  }

  let coins = [];
  function layCoins() {
    const { left, right } = window.Wereld?.edges() || { left: 0, right: home.clientWidth };
    if (hasKey) return;
    const kept = read('muntjes', []);
    const got = Array.isArray(kept) ? kept : [];
    isRich = COINS.every((_, i) => got.includes(i));
    panel.querySelector('b').textContent = COINS.filter((_, i) => got.includes(i)).length;
    coins = COINS.map(([part, up], i) => {
      if (got.includes(i)) return null;
      const el = document.createElement('img');
      el.className = 'player-coin';
      el.src = '/assets/Home/coin.png';
      el.alt = '';
      const x = left + (right - left) * part;
      el.style.transform = `translate(${x}px, ${-up}px)`;
      road.append(el);
      return { el, x, up, i };
    }).filter(Boolean);
  }
  function collect(w) {
    for (const coin of [...coins]) {
      const feet = w.lane + w.lift;
      if (Math.abs(coin.x - w.x) > 44 || coin.up < feet - 10 || coin.up > feet + 200) continue;
      window.Miebux?.touch(coin.el, 'straat');
      coin.el.remove();
      coins.splice(coins.indexOf(coin), 1);
      const count = COINS.length - coins.length;
      panel.querySelector('b').textContent = count;
      write('muntjes', COINS.map((_, i) => i).filter((i) => !coins.some((one) => one.i === i)));
      if (count === 1) say(w, ['Een muntje! In de koekjeswinkel kost een koekje er tien.', 'A coin! At the biscuit shop a biscuit costs ten.'], 3);
      if (coins.length) continue;
      isRich = true;
      say(w, ['Alle tien! Nu naar de koekjeswinkel, rechts op straat. Naar de toonbank!', 'All ten! Now to the biscuit shop, on the right of the street. To the counter!'], 4);
      if (!unlock('muntjes')) toast('🪙', '10 / 10', both(['Er is nog steeds geen gleuf.', 'There is still no slot.']));
    }
  }

  // Somebody slides past
  const SWOOSH = [['HO! Bijna een strike!', 'WHOA! Nearly a strike!'], ['Is het hier glad?', 'Is it slippery here?'], ['Pas op je broek!', 'Mind your trousers!'], ['De stoep is geen glijbaan!', 'The pavement is not a slide!']];
  let swooshed = -Infinity;
  function swoosh(w) {
    if (performance.now() - swooshed < 5000) return;
    const other = walkers.find((one) => one !== w && !one.act && !one.away && !one.isPlayer && one.going === 'walk' && one.wait <= 0 && !(one.lift > 0) && Math.abs(one.x - w.x) < 50);
    if (!other) return;
    swooshed = performance.now();
    Object.assign(other, { jump: 0.8, wait: 1.8, dir: Math.sign(w.x - other.x) || 1 });
    say(other, pick(SWOOSH), 1.8);
  }

  // A wanted poster that he can tear off: on a phone the hand shows up
  let isAtPoster = false;
  function atPoster(poster) {
    if (Boolean(poster) !== isAtPoster) frame.classList.toggle('has-buit', isAtPoster = Boolean(poster));
    if (!poster || dared.has(poster) || player.talk > 0) return;
    dared.add(poster);
    const key = isTouch ? '✋' : 'Q';
    say(player, poster.isPlayer ? [`Dat ben IK! Druk op ${key}: eraf ermee.`, `That is ME! Press ${key}: off it comes.`] : [`Een opsporingsposter. Druk op ${key} om hem eraf te scheuren.`, `A wanted poster. Press ${key} to tear it off.`], 2.8);
  }
  // A door with a number that he can do something with now
  const atNumber = () => (hasKey ? ['door-99', 'door-101', ...(!isFound && has('deur99') ? ['door-100'] : [])] : []).find((art) => Math.abs(middleOf(art) - player.x) < 50);
  let hop = false; // the lava throws him up
  const FLOATS = { ufo: 95, propeller: 230 }; // how fast he comes down with this on his head
  const SPRING = 1.12; // and a propeller helps him up too
  const lava = window.Lava?.({ say, unlock, pick, jump: () => { hop = true; } });
  function* playing(w) {
    const low = window.Bukken();
    let speed = 0; // up
    let jump = 0; // seconds in the air
    let hasFloated = false;
    let time = 0;
    let camera = w.x;
    while (player === w) {
      const dt = yield;
      time += dt;
      const { left, right } = window.Wereld?.edges() || { left: 0, right: home.clientWidth };
      atPoster(!room && w.lift === 0 ? fingers?.posterAt(w) : null);
      if (room) {
        w.lift = speed = 0;
        low.stop();
        camera = w.x;
        inside(w, dt);
        lostProperty()?.carry(w, true);
        street?.move(false);
        continue;
      }
      if (lines.length && w.talk <= 0) say(w, lines.shift(), 2.4);
      const enemy = foeNear(speed < -200 && w.lift > 20 && w.lift < 130 ? 46 : 150);
      if (enemy && speed < -200 && w.lift > 20 && w.lift < 130 && Math.abs(enemy.x() - w.x) < 46) { // on his head
        w.lift = speed = 0;
        window.Vecht(enemy, { isFirst: true });
        continue;
      }
      if (enemy && w.lift === 0 && !dared.has(enemy)) {
        dared.add(enemy);
        say(w, enemy.kind === 'toaf' ? ['Shadow Toaf! Vechten? Druk op E!', 'Shadow Toaf! A fight? Press E!'] : ['Een dief! Ik houd hem tegen! Druk op E!', 'A thief! I will stop him! Press E!'], 2.4);
      }
      if (climb) {
        if (climb.art.isGone) { // wiped away, with him on it
          climb = null;
          lines.push(['HÉ! Daar stond ik op!', 'HEY! I was standing on that!']);
        } else {
          climb.time += dt;
          const t = Math.min(1, climb.time / 2);
          w.x += (climb.art.x - w.x) * Math.min(1, dt * 12);
          w.lift = climb.high * t;
          speed = 0;
          low.stop();
          w.pose = { rightArm: 160 + Math.sin(climb.time * 12) * 18, leftArm: -160 + Math.sin(climb.time * 12) * 18, rightLeg: Math.sin(climb.time * 12) * 20, leftLeg: -Math.sin(climb.time * 12) * 20 };
          if (t === 1) {
            climb = null;
            letGo();
            room = { art: 'dak', deep: 1, inside: roomOf('dak', 'dak'), leave() { this.inside?.leave(); } };
          }
          camera += (w.x - camera) * Math.min(1, dt * 7);
          window.Wereld?.look(camera);
          street?.move(false);
          continue;
        }
      }
      if (lava?.step(w, dt)) {
        speed = 0;
        low.stop();
        street?.move(false);
        continue;
      }
      if (hop) { speed = JUMP * 0.75; jump = 0; hop = false; }
      const chalk = w.talk <= 0 && !trip && drawn();
      if (chalk && !dared.has(chalk)) {
        dared.add(chalk);
        say(w, chalk.kind === 'ladder' ? ['Een ladder! Naar het dak? Druk op E.', 'A ladder! To the roof? Press E.'] : chalk.kind === 'deur' ? ['Een deur. Van krijt. Druk op E.', 'A door. Made of chalk. Press E.'] : ['Krijt! Druk op E.', 'Chalk! Press E.'], 2.4);
      }
      const numbered = w.lift === 0 && w.talk <= 0 && !trip && atNumber();
      if (numbered && !invited.has(numbered)) {
        invited.add(numbered);
        say(w, numbered === 'door-100' ? ['Ik hoor gegiechel. Aankloppen? Druk op E.', 'I hear giggling. Shall I knock? Press E.'] : ['Mijn sleutel past hier! Druk op E.', 'My key fits here! Press E.'], 2.6);
      }
      const art = w.lift === 0 && w.talk <= 0 && entrance();
      if (art && !invited.has(art) && !(art === 'wc' && toilet()?.isFull)) {
        invited.add(art);
        say(w, art === 'ship' ? ['Aan boord? Druk op E.', 'Go on board? Press E.'] : art === 'wc' ? ['Een wc-hokje. Moet ik? Druk op E.', 'A toilet cubicle. Do I have to go? Press E.'] : ['Naar binnen? Druk op E.', 'Go inside? Press E.'], 2.4);
      }
      if (trip) { // smaller, somewhere else, and big again
        const before = trip.time;
        trip.time += dt;
        if (before < 0.4 && trip.time >= 0.4) {
          w.x = middleOf(trip.to);
        }
        w.lift = 0;
        speed = 0;
        low.stop();
        w.scale = Math.max(0.05, Math.abs(1 - trip.time / 0.4));
        w.pose = { rightArm: 150, leftArm: -150, spin: trip.time * 900 };
        if (trip.time >= 0.8) {
          w.scale = 1;
          lines.push(trip.to === 'door-101' ? ['Deur 99 gaat naar... deur 101. Logisch.', 'Door 99 goes to... door 101. Makes sense.'] : ['En terug. Honderd slaan we over.', 'And back. We skip a hundred.']);
          trip = null;
          unlock('deur99');
          if (!isFound) lines.push(['Wacht. Hoorde ik gegiechel? Achter deur 100?', 'Wait. Did I hear giggling? Behind door 100?'], ['Eens aankloppen. Een paar keer.', 'Let me knock. A few times.']);
        }
        camera += (w.x - camera) * Math.min(1, dt * 7);
        window.Wereld?.look(camera);
        street?.move(false);
        continue;
      }
      const way = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      const pace = low.step(dt, { down: keys.down, way, can: w.lift === 0 && !keys.jump });
      if (way && !low.isSliding) w.dir = way;
      if (low.isSliding) swoosh(w);
      w.x = clamp(w.x + pace * SPEED * dt, left + 40, right - 40);
      if (keys.jump && w.lift === 0) {
        speed = JUMP * (w.person.avatar.hat === 'propeller' ? SPRING : 1);
        jump = 0;
      }
      if (speed || w.lift > 0) {
        speed -= FALL * dt;
        const float = FLOATS[w.person.avatar.hat];
        const isFloating = keys.jump && Boolean(float) && speed < -float; // keep the button down
        if (isFloating) speed = -float;
        jump += dt;
        w.lift = Math.max(0, w.lift + speed * dt);
        if (w.lift === 0) speed = 0;
        w.pose = Avatar.move(w.person.avatar, 'jump', Math.min(1, jump / ((2 * JUMP) / FALL)));
        if (isFloating) {
          w.pose = { rightArm: 118 + Math.sin(time * 7) * 14, leftArm: -118 + Math.sin(time * 6) * 14, rightLeg: Math.sin(time * 5) * 22, leftLeg: -Math.sin(time * 5) * 22, body: Math.sin(time * 3) * 7 };
          if (!hasFloated) lines.push(w.person.avatar.hat === 'ufo' ? ['Ik... zweef? Goede hoed.', 'I am... floating? Good hat.'] : ['Ik vlieg niet. Ik val met stijl.', 'I am not flying. I am falling with style.']);
          hasFloated = true;
        }
      } else if (low.amount) {
        w.pose = low.pose(w.person.avatar);
      } else if (way) {
        w.step += dt * SPEED * 0.05;
        w.pose = Avatar.move(w.person.avatar, 'walk', w.step / (Math.PI * 2));
      } else {
        w.pose = Avatar.move(w.person.avatar, 'idle', time / 2.6);
      }
      w.low = low.amount;
      lostProperty()?.carry(w);
      collect(w);
      street?.move(pace !== 0, low.code);
      const count = String(street?.isOpen() ? street.count() + 1 : '');
      if (panel.dataset.players !== count) showPlayers(count);
      camera += (w.x - camera) * Math.min(1, dt * 7);
      window.Wereld?.look(camera);
    }
    w.lift = 0;
    w.low = 0;
    w.deep = 0;
    w.scale = 1;
    w.isPlayer = false; // from here he walks on by himself
  }

  let role = null; // who he is, when that is not you
  async function start(x, boss = null) {
    isStarting = true;
    try {
      const nl = document.documentElement.lang !== 'en';
      const avatar = boss ? Avatar.clean({}) : Avatar.saved() ? Avatar.load() : Avatar.random();
      const w = await add({ avatar, name: nl ? 'Jij' : 'You', lines: [['Hé, ik loop weer zelf.', 'Hey, I can walk by myself again.'], ['Wie drukte er op die knop?', 'Who pressed that button?']] }, x);
      role = boss;
      if (boss) {
        w.parts = boss.parts;
        w.el.querySelector('b').textContent = boss.name;
      }
      player = w;
      w.isPlayer = true;
      w.el.classList.add('is-player');
      begin(w, act = playing(w));
      guard = setInterval(watch, 400);
      showPanel();
      window.Wereld?.follow(true);
      layCoins();
      letGo();
      street = window.Samen?.join({ me: w, home, walkers, add, say, size, begin }) || null;
      for (const kind of ['keydown', 'keyup']) window.addEventListener(kind, press, true);
      window.addEventListener('blur', lost);
      window.addEventListener('resize', resized);
      document.addEventListener('visibilitychange', hidden);
      say(w, boss ? ['Ik ben de baas. Voor even.', 'I am the boss. For a while.'] : ['Wacht. Ik kan mezelf besturen?', 'Wait. I can control myself?'], 2.6);
      unlock('speler');
      if (hasKey && !has('deur99')) lines.push(['Ik heb nog een sleutel op zak. Er staat 99 op.', 'I still have a key in my pocket. It says 99.'], ['Deur 99 staat helemaal rechts op straat.', 'Door 99 is all the way on the right of the street.']);
      if (!boss) map?.found('straat');
    } catch {
      boss?.done();
      player = null; // no images, no player
    } finally {
      isStarting = false;
    }
  }
  function stop() {
    if (!player) return;
    lostProperty()?.letGo(player);
    say(player, ['Ik neem het weer over.', 'I will take it from here.'], 2);
    player.el.classList.remove('is-player');
    if (role) { // back to the roof when he is out of sight
      const [boss, w] = [role, player];
      role = null;
      const timer = setInterval(() => {
        if (walkers.includes(w)) return;
        clearInterval(timer);
        boss.done();
      }, 1000);
    }
    player = null;
    window.Wereld?.follow(false);
    for (const kind of ['keydown', 'keyup']) window.removeEventListener(kind, press, true);
    window.removeEventListener('blur', lost);
    window.removeEventListener('resize', resized);
    document.removeEventListener('visibilitychange', hidden);
    clearInterval(guard);
    for (const { el } of coins) el.remove();
    coins = [];
    isRich = false;
    trip = climb = null;
    lava?.clear();
    fingers?.stop();
    room?.inside?.remove();
    room = null;
    isAtPoster = false;
    frame.classList.remove('has-buit');
    invited.clear();
    lines.length = 0;
    panel.remove();
    street?.leave();
    street = null;
  }

  // He comes out of the arcade
  try {
    if (sessionStorage.getItem('mieles-loopt') === 'buiten') {
      sessionStorage.removeItem('mieles-loopt');
      const box = door.getBoundingClientRect();
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setTimeout(() => start((box.left + box.right) / 2 - road.getBoundingClientRect().left), 0);
    }
  } catch {
    // No storage
  }

  window.mieles.speel = () => {
    unlock('console');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return '🧘';
    const { left, right } = window.Wereld?.view() || { left: 0, right: home.clientWidth };
    if (!drop((left + right) / 2)) return '⏳';
    shake();
    return '▶️';
  };

  return { drop, isPlaying: () => Boolean(player || isStarting), isFree: () => !egg && !player && !isStarting };
};
