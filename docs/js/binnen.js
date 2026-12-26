// Player 1 goes inside: the biscuit shop, the garage and the barn of js/wereld.js. A room that lies over the street, where he
// walks with the same keys. js/speler.js opens it, and calls step() every frame.
//
// To add something to a room: a line in things. at: where, 0 is left and 1 is right. wide: in pixels on a big screen. up: above
// the floor. bounce: you can jump on it, so many pixels high. does: what happens when you use it, or only lines.
// What hangs on the walls is in js/inrichting.js. isBehind: only to look at. isGrab: you get it when you touch it (worth: how many Miebux, got(): and then). when(): is it there? A name can be a function.
//
// Another file can bring more rooms with Binnen.add(rooms, art, does), as js/zee.js does. There a room can also have
//   exit         { art, wide, name, to() }: the way out on the left. to() gives another room, null for the street, false for no
//   isOutside    no wall, but the sky and the sea (data-lucht in css/straat.css)
//   isSlippery   you slide
//   start(api, isFromStreet) and step(seconds, api): for what happens there
window.Binnen = (function () {
  const { both } = window.Eggs;
  const SPEED = 260;
  const JUMP = 760;
  const FALL = 1900;
  const SIDE = 90; // room around the avatar, in avatar units
  const ART = {
    deur: '<svg viewBox="0 0 90 180" aria-hidden="true"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="#7a4a22" d="M6 176V8h78v168z"/><path fill="#9a622f" d="M16 20h58v60H16zM16 94h58v70H16z"/><circle cx="72" cy="90" r="5" fill="#f4c95d"/></g></svg>',
    oven: '<svg viewBox="0 0 170 180" aria-hidden="true"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="#8a8fa6" d="M8 20h154v156H8z"/><path fill="#5c607a" d="M8 20h154v28H8z"/><path fill="#1d1336" d="M26 66h118v66H26z"/><path fill="#e07a2f" d="M34 124q12-34 24-10 10-34 26-6 14-26 24 4 12-20 28 12z"/><path fill="none" d="M34 148h102"/><g fill="#f4c95d"><circle cx="34" cy="34" r="6"/><circle cx="58" cy="34" r="6"/><circle cx="136" cy="34" r="6"/></g></g></svg>',
    toonbank: '<svg viewBox="0 0 260 150" aria-hidden="true"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="#a9683a" d="M8 60h244v86H8z"/><path fill="#d9a05b" d="M0 44h260v18H0z"/><path fill="#7a4a22" d="M26 76h60v56H26zM102 76h60v56h-60zM178 76h56v56h-56z"/><path fill="#f4c95d" d="M196 40q0-20 18-20t18 20z"/><path d="M214 20v-6M190 42h48"/><path fill="#fff" d="M40 8h52v34H40z"/><path fill="none" stroke-width="3" d="M50 18h32M50 26h26M50 34h12"/></g></svg>',
    kruimels: '<svg viewBox="0 0 120 130" aria-hidden="true"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="#7a4a22" d="M18 70h84l-8 56h-10l-4-40H40l-4 40H26z"/><path fill="#fff" d="M8 58h104l-14 14H22z"/><g fill="#d9a05b"><circle cx="38" cy="48" r="10"/><circle cx="60" cy="42" r="12"/><circle cx="82" cy="49" r="9"/></g><path fill="#8a4f26" stroke="none" d="M56 38h5v5h-5zM36 45h4v4h-4zM80 46h4v4h-4z"/></g></svg>',
    schap: '<svg viewBox="0 0 240 90" aria-hidden="true"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="#7a4a22" d="M4 70h232v14H4z"/><g fill="#d9a05b"><ellipse cx="40" cy="60" rx="24" ry="8"/><ellipse cx="40" cy="48" rx="22" ry="8"/><ellipse cx="40" cy="36" rx="18" ry="8"/></g><path fill="#ff9bc4" d="M92 68q-6-34 26-34t26 34z"/><path fill="#fff" d="M176 26h40v42h-40z"/><path fill="#e0604a" d="M176 40h40v14h-40z"/></g></svg>',
    banden: '<svg viewBox="0 0 130 120" aria-hidden="true"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><g fill="#3a3148"><rect x="8" y="80" width="114" height="34" rx="15"/><rect x="14" y="47" width="102" height="34" rx="15"/><rect x="8" y="14" width="114" height="34" rx="15"/></g><path fill="none" stroke="#6b6080" d="M30 97h70M34 64h62M30 31h70"/></g></svg>',
    radio: '<svg viewBox="0 0 130 150" aria-hidden="true"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="#7a4a22" d="M10 88h110v12H10zM20 100h12v46H20zM98 100h12v46H98z"/><path fill="#e0532b" d="M18 36h94v52H18z"/><circle cx="42" cy="62" r="15" fill="#3a3148"/><path fill="#ffe27a" d="M66 46h36v12H66z"/><path fill="none" d="M100 36L116 6M70 74h30"/></g></svg>',
    gereedschap: '<svg viewBox="0 0 170 120" aria-hidden="true"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="#5b7fc0" d="M8 8h154v104H8z"/><g fill="#dfe3ee"><path d="M28 24h12v46H28zM20 20h28v12H20z"/><path d="M70 22h10v60H70z"/><path d="M104 20h34v14h-10v48h-12V34h-12z"/></g><path fill="none" stroke-dasharray="6 8" d="M24 94h122"/></g></svg>',
    hooi: '<svg viewBox="0 0 190 120" aria-hidden="true"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="#e2b84a" d="M6 116Q14 40 60 36 96-6 128 34q50 6 56 82z"/><path fill="none" stroke="#b58a2a" d="M40 60l26-10M76 34l20 16M110 62l28-14M52 92l30-8M118 96l34-10M92 78l10 18"/></g></svg>',
    nest: '<svg viewBox="0 0 130 80" aria-hidden="true"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><g fill="#fff3d6"><ellipse cx="44" cy="38" rx="15" ry="20"/><ellipse cx="68" cy="34" rx="16" ry="22"/><ellipse cx="90" cy="40" rx="14" ry="19"/></g><path fill="#c79436" d="M6 44q60 22 118 0-6 32-24 32H30Q12 76 6 44z"/><path fill="none" stroke="#8d6420" d="M24 60l22 6M60 62l24-2M92 64l14-6"/></g></svg>',
    knop: '<svg viewBox="0 0 50 70" aria-hidden="true"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="#dfe3ee" d="M6 6h38v58H6z"/><path fill="#f4c95d" d="M18 18h14v18H18z"/><path fill="none" d="M18 48h14"/></g></svg>',
    vork: '<svg viewBox="0 0 60 190" aria-hidden="true"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="none" stroke-width="8" d="M30 60v124"/><path fill="none" stroke="#b9b4c6" stroke-width="7" d="M10 8v36q0 16 20 16t20-16V8M30 8v50"/></g></svg>',
    auto: '<img src="/assets/Home/car.png" alt="" draggable="false"><img src="/assets/Home/car-open.png" alt="" draggable="false">',
  };
  const ROOMS = {
    bakery: {
      name: ['Koekjeswinkel van Super Gerit', 'Super Gerit\'s biscuit shop'],
      hello: ['Mmm. Het ruikt hier naar op.', 'Mmm. It smells of sold out in here.'],
      things: [
        { art: 'schap', at: 0.45, wide: 230, up: 190, name: ['Schap', 'Shelf'], lines: [['Alleen om naar te kijken. Staat erbij.', 'For looking only. It says so.'], ['De roze taart kijkt terug.', 'The pink cake is looking back.']] },
        { art: 'oven', at: 0.3, wide: 165, name: ['Oven', 'Oven'], does: 'shake', lines: [['Nog drie minuten. Al sinds dinsdag.', 'Three more minutes. Since Tuesday.'], ['Heet. Dat had ik kunnen weten.', 'Hot. I could have known.'], ['Er zit een koekje in. Het zwaait.', 'There is a biscuit in it. It is waving.']] },
        { art: 'toonbank', at: 0.62, wide: 260, name: ['Toonbank', 'Counter'], does: 'buy', lines: [['*ting*', '*ding*'], ['Er ligt een briefje: "Ben zo terug. Of niet. Gerit."', 'There is a note: "Back soon. Or not. Gerit."'], ['*ting ting ting*', '*ding ding ding*'], ['Achterop staat: "Ik hoorde je wel."', 'On the back it says: "I did hear you."']] },
        { art: 'kruimels', at: 0.88, wide: 115, name: ['Gratis kruimels', 'Free crumbs'], does: 'eat', lines: [['Kruimels zijn gratis!', 'Crumbs are free!'], ['Nog eentje. Voor onderweg.', 'One more. For the road.'], ['Dit was geen kruimel. Dit was een koekje.', 'That was not a crumb. That was a biscuit.'], ['Ik heb de winkel leeggegeten. Sorry, Gerit.', 'I ate the whole shop. Sorry, Gerit.']] },
      ],
    },
    garage: {
      name: ['Garage van Bart en Max', 'Garage of Bart and Max'],
      hello: ['Hallo? Er staat: "Lunchen. Morgen klaar."', 'Hello? It says: "Out for lunch. Ready tomorrow."'],
      things: [
        { art: 'gereedschap', at: 0.265, wide: 170, up: 170, name: ['Gereedschap', 'Tools'], lines: [['Een hamer. Voor software.', 'A hammer. For software.'], ['Een sleutel. Maat: ongeveer.', 'A spanner. Size: roughly.'], ['Hier hing iets. Nu hangt er een omtrek.', 'Something used to hang here. Now it is an outline.']] },
        { art: 'auto', at: 0.52, wide: 328, name: ['Motorkap', 'Bonnet'], does: 'open', lines: [['Er zit een motor in. Dat scheelt.', 'There is an engine in it. That helps.'], ['Ur ur ur. Pfff.', 'Ur ur ur. Pfff.'], ['Ik zie een boterham bij de accu.', 'I can see a sandwich next to the battery.']] },
        { art: 'banden', at: 0.79, wide: 130, bounce: 84, name: ['Banden', 'Tyres'], lines: [['Springen op banden mag niet. Dus.', 'No jumping on the tyres. So.']] },
        { art: 'radio', at: 0.94, wide: 110, name: ['Radio', 'Radio'], does: 'music', lines: [['♪ Ur ur ur, ur ur ♪', '♪ Ur ur ur, ur ur ♪'], ['♪ Morgen klaar, zeiden ze ♪', '♪ Ready tomorrow, they said ♪'], ['♪ krrrrrk ♪', '♪ krrrrrk ♪']] },
      ],
    },
    barn: {
      name: ['Schuur van Boer Harm', 'Farmer Harm\'s barn'],
      hello: ['Sst. Er wordt hier gebroed.', 'Shh. Somebody is hatching in here.'],
      chickens: 3,
      things: [
        { art: 'knop', at: 0.18, wide: 36, up: 120, name: ['Licht', 'Light'], does: 'dark', lines: [['Klik. Hoeveel ogen heeft deze schuur?', 'Click. How many eyes does this barn have?'], ['Klik. Gewoon kippen. Gelukkig.', 'Click. Only chickens. Luckily.']] },
        { art: 'vork', at: 0.36, wide: 54, name: ['Hooivork', 'Pitchfork'], does: 'shake', lines: [['Voor spaghetti van twee meter.', 'For spaghetti of two metres.'], ['Er hangt een naamkaartje aan. "Vork."', 'It has a name tag. "Fork."']] },
        { art: 'hooi', at: 0.62, wide: 200, bounce: 88, name: ['Hooi', 'Hay'], lines: [['Hier zit vast ergens een naald in.', 'There must be a needle in here somewhere.'], ['Gevonden! O nee. Hooi.', 'Found it! Oh no. Hay.']] },
        { art: 'nest', at: 0.9, wide: 130, name: ['Nest', 'Nest'], does: 'egg', lines: [['Het ene ei beweegt.', 'One of the eggs is moving.'], ['Ik leg er niks bij. Ik kan dat niet.', 'I am not adding one. I do not know how.'], ['TOK! Oké! Ik kijk al niet meer!', 'BAWK! Okay! I am not looking any more!']] },
      ],
    },
  };
  const MORE = {}; // DOES of other files: (thing, api). True when it says something itself
  const BAWK = [['Tok.', 'Bawk.'], ['Tok tok?', 'Bawk bawk?'], ['TOK!', 'BAWK!'], ['...Tok. Bezet.', '...Bawk. Occupied.']];

  const isRoom = (kind) => Boolean(ROOMS[kind]);

  // w: the player on the street. keys: what he presses now. lines: what he still wants to say. buy(): true when that did something
  // From one room you can go to another one, so this holds the one where he is now
  function enter(kind, given) {
    let now;
    const go = (to) => { const before = now; now = open(to, given, go); before.fade(); };
    now = open(kind, given, go, true);
    return { step: (dt) => now.step(dt), use: () => now.use(), steal: () => now.steal(), leave: () => now.quit(), remove: () => now.remove(), get isDone() { return now.isDone; } };
  }
  const value = (one) => (typeof one === 'function' ? one() : one);

  function open(kind, { w, frame, keys, lines, buy, visit, fingers }, go, isFromStreet = false) {
    visit?.(kind); // js/kaart.js
    const room = ROOMS[kind];
    const el = document.createElement('div');
    el.className = `binnen binnen-${kind}${room.isOutside ? ' is-buiten' : ''}`;
    el.innerHTML = `<div class="binnen-kamer">${room.isOutside ? '<div class="zee-ver"></div><div class="zee-water"></div>' : ''}<div class="binnen-inrichting"></div><div class="binnen-vloer"></div></div><h2>${both(room.name)}</h2>`;
    const place = el.firstChild;
    const add = (html, className) => {
      const one = document.createElement('div');
      one.className = className;
      one.innerHTML = html;
      place.append(one);
      return one;
    };
    frame.append(el);
    const isSmall = frame.clientWidth <= 700;
    // A room grows with a high screen, or he walks around at the bottom of a hall
    const zoom = isSmall ? 0.8 : room.isOutside ? 1 : Math.min(2, Math.max(1, frame.clientHeight / 740));
    const unit = zoom * 0.75; // pixels per avatar unit
    const power = Math.max(1, zoom); // for jumping
    const width = Math.max(frame.clientWidth, Math.round(1080 * zoom));
    place.style.width = `${width}px`;
    const hasPad = matchMedia('(pointer: coarse)').matches || frame.clientWidth <= 700; // the buttons are at the bottom then
    const FLOOR = hasPad ? 112 : Math.round(34 * power); // from the bottom of the screen to his feet
    place.querySelector('.binnen-vloer').style.height = `${FLOOR + 38}px`;
    el.style.setProperty('--grond', `${FLOOR + 38}px`);
    el.style.setProperty('--zoom', zoom);
    if (!room.isOutside) place.querySelector('.binnen-inrichting').innerHTML = window.Inrichting?.dress(kind, zoom, width) || '';
    const way = room.exit || { art: 'deur', wide: 86, name: ['Naar buiten', 'Outside'], to: () => null };
    const exit = { ...way, x: 64 * zoom, el: add(ART[way.art], 'binnen-ding'), isExit: true };
    const things = [exit, ...room.things.map((one) => ({ ...one, x: 130 * zoom + (width - 170 * zoom) * one.at, number: 0, el: add(ART[one.art], `binnen-ding binnen-${one.art}`) }))];
    for (const one of things) {
      one.el.style.width = `${one.wide * zoom}px`;
      one.el.style.left = `${one.x}px`;
      one.el.style.bottom = `${FLOOR + 10 + (one.up || 0) * zoom}px`;
      one.hide = () => { one.isAway = one.el.hidden = true; };
      one.show = () => { one.isAway = one.el.hidden = false; };
      if (one.when && !one.when()) one.hide();
      if (one.isBehind || one.isGrab) one.el.classList.add(one.isGrab ? 'binnen-pak' : 'binnen-achter');
      else one.el.addEventListener('click', () => { if (Math.abs(one.x - me.x) < 260 * power) touch(one); });
    }
    const hint = add('', 'binnen-hint');
    if (hasPad) hint.style.bottom = `${FLOOR - 28}px`;

    // ---------- who is there ----------
    const people = [];
    function person(parts, x, avatar) {
      const holder = add('<canvas></canvas>', 'binnen-mens');
      const canvas = holder.firstChild;
      const dpr = Math.min(2, devicePixelRatio || 1);
      const [wide, high] = [(Avatar.WIDTH + SIDE * 2) * unit, (Avatar.HEIGHT + SIDE) * unit];
      Object.assign(canvas, { width: wide * dpr, height: high * dpr });
      canvas.style.width = `${wide}px`;
      const one = { holder, ctx: canvas.getContext('2d'), scale: unit * dpr, parts, avatar, x, lift: 0, dir: 1, step: 0, pose: {}, time: 0 };
      people.push(one);
      return one;
    }
    function draw(one) {
      const { ctx } = one;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.scale(one.scale, one.scale);
      ctx.translate(SIDE + Avatar.WIDTH / 2, SIDE);
      ctx.scale(one.dir, 1);
      ctx.translate(-Avatar.WIDTH / 2, 0);
      Avatar.paint(ctx, one.parts, one.pose);
      one.holder.style.transform = `translate(${one.x.toFixed(1)}px, ${(-FLOOR - one.lift).toFixed(1)}px)`;
    }
    const me = person(w.parts, exit.x + 70 * zoom, w.person.avatar);
    const chickens = [];
    for (let i = 0; i < (room.chickens || 0); i++) {
      const avatar = Avatar.clean({ parts: Object.fromEntries(Object.keys(Avatar.PARTS).map((part) => [part, { item: 'Kip' }])) });
      Avatar.layers(avatar).then((parts) => {
        if (isDone) return;
        const one = person(parts, width * (0.35 + i * 0.22), avatar);
        Object.assign(one, { goal: one.x, wait: 1 + i });
        chickens.push(one);
      }).catch(() => {});
    }

    // ---------- talking ----------
    let bubble = null;
    let quiet = 0;
    function say(one, line, seconds = 2.6) {
      bubble?.el.remove();
      bubble = { one, el: add(`<p>${both(line)}</p>`, 'binnen-tekst') };
      quiet = seconds;
      follow();
    }
    function follow() {
      if (!bubble) return;
      const half = bubble.el.firstChild.offsetWidth / 2 + 8;
      const left = -camera;
      const x = Math.min(Math.max(bubble.one.x, left + half), left + frame.clientWidth - half);
      bubble.el.style.transform = `translate(${x}px, ${-FLOOR - bubble.one.lift - 262 * unit}px)`;
    }

    // ---------- using something ----------
    let isDone = false;
    let speed = 0;
    let camera = 0;
    let eating = 0;
    let digging = 0;
    let slide = 0; // how fast he goes sideways
    const DOES = {
      buy: () => buy(),
      eat() { eating = 0.9; },
      open(one) { one.el.classList.toggle('is-open'); },
      music(one) { one.el.classList.toggle('is-on'); },
      dark() { el.classList.toggle('is-dark'); },
      egg() { for (const one of chickens) Object.assign(one, { goal: me.x + (one.x < me.x ? -70 : 70), wait: 0 }); }, // they do not like that
    };
    function touch(one) {
      if (one.isExit) return leave();
      if (isDone) return;
      if (fingers?.putBack(kind, one, api)) return; // js/vingers.js: he took this
      window.Miebux?.touch(one.el, 'straat');
      one.el.classList.remove('is-shaking');
      void one.el.offsetWidth; // so it starts again
      one.el.classList.add('is-shaking');
      if ((MORE[one.does]?.(one, api) ?? DOES[one.does]?.(one)) === true) return; // it says something itself
      say(me, one.lines[one.number++ % one.lines.length]);
    }
    const near = () => things.filter((one) => !one.isAway && !one.isBehind && !one.isGrab && Math.abs(one.x - me.x) < Math.max(56, one.wide * 0.5) * zoom).sort((a, b) => Math.abs(a.x - me.x) - Math.abs(b.x - me.x))[0];
    function use() {
      const chicken = chickens.find((one) => Math.abs(one.x - me.x) < 60 * zoom);
      if (chicken) return say(chicken, BAWK[Math.floor(Math.random() * BAWK.length)], 1.6);
      const one = near();
      if (one) touch(one);
      else say(me, ['Hier is niks. Heel netjes.', 'Nothing here. Very tidy.'], 1.6);
    }
    function steal() {
      if (!isDone) fingers?.take(kind, near(), api);
    }
    function leave() {
      if (isDone) return;
      const to = exit.to();
      if (to === false) { // not now
        me.x = Math.max(me.x, 30);
        if (!bubble) say(me, value(exit.no));
        return;
      }
      if (to) go(to);
      else fade();
    }
    // Escape: outside right away, but not out of a cell
    function quit() {
      if (room.isLocked && exit.to() === false) leave();
      else fade();
    }
    function fade() {
      if (isDone) return;
      isDone = true;
      frame.classList.remove('has-buit');
      el.classList.add('is-gone');
      setTimeout(() => el.remove(), 260);
    }

    function step(dt) {
      quiet -= dt;
      if (quiet <= 0 && bubble) {
        bubble.el.remove();
        bubble = null;
      }
      if (!bubble && lines.length) say(me, lines.shift(), 2.6);
      const way = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      if (way) me.dir = way;
      slide += (way * SPEED * zoom - slide) * (room.isSlippery && !me.lift ? Math.min(1, dt * 1.7) : 1);
      if (me.x >= width - 40 && slide > 0) slide = 0;
      me.x = Math.min(width - 40, me.x + slide * dt);
      if (me.x < 26) return leave(); // through the door
      me.time += dt;
      eating = Math.max(0, eating - dt);
      digging = Math.max(0, digging - dt);
      for (const one of things) {
        const up = (one.up || 0) * zoom - me.lift;
        if (!one.isGrab || one.isAway || Math.abs(one.x - me.x) > 46 * zoom || up < -20 || up > 270 * unit) continue;
        if (one.worth) window.Miebux?.earn('straat', one.worth, one.el);
        else window.Miebux?.touch(one.el, 'straat');
        one.got?.();
        one.hide();
      }
      const soft = things.find((one) => one.bounce && Math.abs(one.x - me.x) < one.wide * 0.42 * zoom);
      const ground = 0;
      if (keys.jump && me.lift <= ground && !speed) speed = JUMP * power;
      if (speed || me.lift > 0) {
        speed -= FALL * power * dt;
        me.lift += speed * dt;
        if (soft && speed < 0 && me.lift < soft.bounce * zoom && me.lift > soft.bounce * zoom * 0.4) {
          speed = JUMP * 1.25 * power;
          soft.el.classList.remove('is-shaking');
          void soft.el.offsetWidth;
          soft.el.classList.add('is-shaking');
        }
        if (me.lift <= 0) me.lift = speed = 0;
        me.pose = Avatar.move(me.avatar, 'jump', Math.min(1, Math.max(0, 0.5 - speed / (JUMP * power) / 2)));
      } else if (way) {
        me.step += dt * SPEED * 0.05;
        me.pose = Avatar.move(me.avatar, 'walk', me.step / (Math.PI * 2));
      } else me.pose = digging ? { rightArm: -70 + Math.sin(me.time * 14) * 40, leftArm: -60 + Math.sin(me.time * 14) * 40, head: 14 } : eating ? { rightArm: -140 + Math.sin(me.time * 22) * 12, head: 8 + Math.sin(me.time * 22) * 4 } : Avatar.move(me.avatar, 'idle', me.time / 2.6);

      for (const one of chickens) {
        one.time += dt;
        one.wait -= dt;
        const far = one.goal - one.x;
        if (one.wait <= 0 && Math.abs(far) > 4) {
          one.dir = Math.sign(far);
          one.x += one.dir * 70 * zoom * dt;
          one.step += dt * 8;
          one.pose = Avatar.move(one.avatar, 'walk', one.step / (Math.PI * 2));
        } else {
          one.pose = Avatar.move(one.avatar, 'idle', one.time / 2.6);
          if (one.wait <= 0) Object.assign(one, { wait: 2 + Math.random() * 4, goal: width * (0.25 + Math.random() * 0.68) });
        }
      }
      for (const one of people) if (one.isGuest) one.pose = Avatar.move(one.avatar, 'idle', (one.time += dt) / 2.6);
      room.step?.(dt, api);
      if (isDone) return;
      for (const one of people) draw(one);

      const goal = Math.min(0, Math.max(frame.clientWidth - width, frame.clientWidth / 2 - me.x));
      camera += (goal - camera) * Math.min(1, dt * 7);
      place.style.transform = `translateX(${camera.toFixed(1)}px)`;
      follow();
      const here = me.lift ? null : near();
      const label = here ? both(value(here.name)) : '';
      const isLoot = Boolean(here && fingers?.canTake(kind, here));
      if (hint.label !== label || hint.isLoot !== isLoot) {
        hint.label = label;
        hint.innerHTML = here ? `<b>E</b> ${label}${isLoot ? ` <b>Q</b> ${both(['Pikken', 'Steal'])}` : ''}` : '';
        hint.isLoot = isLoot;
        frame.classList.toggle('has-buit', isLoot); // the hand on a phone
        hint.hidden = !here;
      }
      if (here) hint.style.transform = `translate(${Math.min(Math.max(here.x, 90), width - 90)}px, 0)`;
    }
    const api = { el, me, chickens, things, width, floor: FLOOR, lines, add, say, dig() { digging = 0.8; }, go,
      // Somebody else in the room, at place x
      guest: (look, x, dir = 1) => { const avatar = Avatar.clean(look); return Avatar.layers(avatar).then((parts) => {
        const one = person(parts, x, avatar);
        one.dir = dir;
        one.isGuest = true;
        place.insertBefore(one.holder, things[0].el); // behind the desk
        return one;
      }); } };
    fingers?.enter(kind, api);
    room.start?.(api, isFromStreet);
    say(me, value(room.hello));
    step(0);
    return { step, use, steal, fade, quit, remove: () => { isDone = true; frame.classList.remove('has-buit'); el.remove(); }, get isDone() { return isDone; } };
  }

  function add(rooms, art, does) {
    Object.assign(ROOMS, rooms);
    Object.assign(ART, art);
    Object.assign(MORE, does);
  }

  return { isRoom, enter, add };
})();
