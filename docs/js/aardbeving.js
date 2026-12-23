// The street feels it when you change the size of the window. How you do it makes the difference: slowly makes it narrow or
// low, fast is an earthquake, and back and forth a big one. The bottom edge up with enough speed launches everybody. Maximising, zooming, the developer tools and turning a phone
// each have their own words. js/vrienden.js loads this and lends its tools. In the console: mieles.aardbeving(7) and mieles.lanceer(2000).
window.Aardbeving = function ({ home, building, road, walkers, say, begin, during, snap, shake, isInside, isSeen, isCalm, isTaken, idOf, clamp, pick, width, pose }) {
  const { toast, both, unlock } = window.Eggs;
  const FEEL = 4.5; // from here it is an earthquake
  const FALL = 6.3; // from here they fall over
  const LAUNCH = 900; // pixels per second: from here the street throws them up
  const GRAVITY = 2200;
  const LINES = {
    air: [['AAAAAH!', 'AAAAAH!'], ['Ik kan vliegen!', 'I can fly!'], ['WIEEEE!', 'WHEEEE!']],
    landed: [['Nog een keer!', 'Again!'], ['Ik zag het dak van bovenaf.', 'I saw the roof from above.'], ['Wie duwde de straat omhoog?!', 'Who pushed the street up?!'], ['Mijn maag hangt daar nog.', 'My stomach is still up there.']],
    small: [['Voelde jij dat ook?', 'Did you feel that too?'], ['Wie zit er aan het raam?', 'Who is touching the window?'], ['Er rammelde iets.', 'Something rattled.']],
    big: [['Blijf van die rand af!', 'Leave that edge alone!'], ['Ligt alles nog op zijn plek?', 'Is everything still in its place?'], ['Mijn knieën trillen nog.', 'My knees are still shaking.'], ['Dat was een naschok. Hoop ik.', 'That was an aftershock. I hope.']],
    narrower: [['Het wordt krap hier!', 'It is getting tight in here!'], ['Hé, niet duwen!', 'Hey, no pushing!'], ['De straat was eerst breder.', 'The street used to be wider.']],
    wider: [['Ah. Ruimte.', 'Ah. Space.'], ['Er is een stuk straat bij!', 'There is more street now!']],
    lower: [['Het plafond komt naar beneden!', 'The ceiling is coming down!'], ['Bukken!', 'Duck!']],
    higher: [['Wat een lucht ineens.', 'So much sky all of a sudden.'], ['Ik kan weer rechtop staan.', 'I can stand up straight again.']],
    bigger: [['Waar komt al die ruimte vandaan?!', 'Where did all this space come from?!'], ['Oh. Er was nog veel meer.', 'Oh. There was a lot more.']],
    smaller: [['Waar is de rest van de straat?!', 'Where is the rest of the street?!'], ['Daarnet paste ik hier nog.', 'I still fitted in here just now.']],
    zoomIn: [['Word ik nou groter?', 'Am I getting bigger?'], ['Kom je even dichterbij kijken?', 'Taking a closer look?']],
    zoomOut: [['Word ik nou kleiner?', 'Am I getting smaller?'], ['Hallo? Ben je er nog?', 'Hello? Are you still there?']],
    tools: [['Kijkt er iemand in de console?', 'Is somebody looking in the console?'], ['Doe alsof je code bent.', 'Pretend to be code.']],
    toolsShut: [['Hij heeft niks gezien.', 'Nothing was seen.'], ['Oké, normaal doen kan weer.', 'Okay, we can act normal again.']],
    turn: [['Wie draait de wereld om?!', 'Who is turning the world?!'], ['Waarschuw even als je draait.', 'Warn me before you turn.']],
  };
  // What the friends say after an earthquake
  const FRIENDS = {
    mieles: [['Ik was het niet. Deze keer.', 'It was not me. This time.']],
    bart: [['Mijn gebouw staat nog. Natuurlijk.', 'My building still stands. Of course.']],
    max: [['Was dat een monster?', 'Was that a monster?']],
    pejoe: [['Wie roept er steeds resize aan?', 'Who keeps calling resize?']],
    tomsom: [['Alle deuren zijn opengegaan!', 'All the doors went open!']],
    gerit: [['Mijn koekje viel bijna.', 'My biscuit almost fell.']],
  };

  const quake = { isOn: false, now: 0, peak: 0, push: 0, count: 0 };
  let lastToast = -Infinity;
  let lastWord = -Infinity;
  const free = () => walkers.filter((w) => !w.act && !w.isPlayer && w.going === 'walk' && isInside(w) && isSeen(w) && !isTaken(w));

  // ---------- the bottom edge goes up, and so do they ----------
  const flying = new Map(); // who is in the air: { up, best, time }
  const mine = new WeakMap(); // an act from here may be interrupted by a launch
  function start(w, act) {
    mine.set(w, act);
    begin(w, act);
  }
  function* flight(w, air, number) {
    const spin = number % 2 ? 1 : -1;
    let top = 0;
    let turn = 0;
    if (!number) say(w, pick(LINES.air), 1.5);
    try {
      do {
        const dt = yield;
        air.time += dt;
        w.lift = Math.max(0, w.lift + air.up * dt - (GRAVITY * dt * dt) / 2);
        air.up -= GRAVITY * dt;
        top = Math.max(top, w.lift);
        turn += spin * dt * Math.min(620, air.best * 0.3);
        w.pose = { body: turn, rightArm: 130 + Math.sin(air.time * 22) * 30, leftArm: -130 + Math.sin(air.time * 19) * 30, rightLeg: Math.sin(air.time * 15) * 34, leftLeg: -Math.sin(air.time * 15) * 34 };
      } while (w.lift > 0);
    } finally {
      flying.delete(w);
    }
    if (!number) shake();
    if (top > innerHeight) unlock('lancering');
    if (!number && !quake.isOn && performance.now() - lastToast > 20000) {
      lastToast = performance.now();
      const metres = Math.max(1, Math.round(top / 90)); // a person is about 1.7 metres
      toast('🚀', both(['Gelanceerd!', 'Launched!']), both([`Hoogste punt: ${metres} meter. Straat: weer beneden.`, `Highest point: ${metres} metres. Street: down again.`]));
    }
    if (top > 250) { // that was too high to land on his feet
      yield* during(0.7 + number * 0.2, () => { w.pose = pose('death', 'omvallen', 1); });
      yield* during(0.6, (t) => { w.pose = pose('death', 'omvallen', 1 - t); });
    } else yield* during(0.25, (t) => { w.pose = { high: 1 - 0.25 * Math.sin(t * Math.PI), rightArm: 40, leftArm: -40 }; });
    if (number) return;
    say(w, pick(LINES.landed), 2.3);
    yield* during(2.3, (t, time) => { w.pose = Avatar.move(w.person.avatar, 'idle', time / 2.6); });
  }
  // Somebody who is busy goes up with everything around him, and just goes on with it
  let toss = { best: 0, begun: -Infinity, all: [] };
  function tossRest(up) {
    const now = performance.now();
    const isUp = now < toss.begun + (toss.best * 2000) / GRAVITY;
    if (isUp && (now - toss.begun > 300 || up <= toss.best)) return;
    const begun = isUp ? toss.begun : now;
    const things = isUp ? toss.things : [...road.children].filter((el) => !el.matches('.quake-dust') && ![...flying.keys()].some((w) => w.el === el));
    for (const one of toss.all) one.cancel();
    const seconds = (up * 2) / GRAVITY;
    const steps = Array.from({ length: 25 }, (_, i) => {
      const t = (seconds * i) / 24;
      return { translate: `0 ${(-(up * t - (GRAVITY * t * t) / 2)).toFixed(1)}px` };
    });
    const all = things.map((el) => el.animate(steps, { duration: seconds * 1000, composite: 'add' })); // on top of its own place
    for (const one of all) one.currentTime = now - begun;
    toss = { best: up, begun, things, all };
    if (all[0]) all[0].onfinish = () => {
      shake();
      if ((up * up) / (2 * GRAVITY) > innerHeight && things.some((el) => el.matches('.walker'))) unlock('lancering');
    };
  }
  function launch(speed) {
    const up = Math.min(2700, speed);
    for (const air of flying.values()) { // the street still pushes
      if (air.time > 0.3 || up <= air.best) continue;
      air.up += up - air.best;
      air.best = up;
    }
    const down = walkers.filter((w) => w.act && mine.get(w) === w.act && !flying.has(w));
    for (const w of [...free(), ...down]) {
      const air = { up, best: up, time: 0 };
      start(w, flight(w, air, flying.size));
      flying.set(w, air);
    }
    tossRest(up);
  }
  window.mieles.lanceer = (speed = 1800) => {
    unlock('console');
    if (isCalm) return '🧘';
    launch(clamp(Number(speed) || 1800, LAUNCH, 2700));
    return '🚀';
  };

  // ---------- the earthquake ----------
  function* shaken(w, number) {
    let down = 0;
    for (let time = 0, dt = 0; quake.isOn && time < 20; dt = yield, time += dt) {
      if (quake.peak >= FALL && time > number * 0.12) down = Math.min(1, down + dt / 0.5);
      w.x = clamp(w.x + quake.push * (quake.now - 2) * 22 * dt, 45, width() - 45);
      const wild = quake.now * 0.9;
      const trembling = { x: snap(time, 0.05, number) * wild * 0.6, head: snap(time, 0.07, number + 1) * wild * 1.6 };
      w.pose = down ? { ...pose('death', 'omvallen', down), x: trembling.x } : {
        ...trembling, body: Math.sin(time * 9 + number) * wild * 1.4, rightArm: 70 + Math.sin(time * 15) * 28, leftArm: -70 + Math.sin(time * 13) * 28,
        rightLeg: Math.sin(time * 11) * wild * 2, leftLeg: -Math.sin(time * 11) * wild * 2,
      };
    }
    const { peak } = quake;
    if (down) {
      yield* during(0.5 + number * 0.25, () => { w.pose = pose('death', 'omvallen', down); });
      yield* during(0.7, (t) => { w.pose = pose('death', 'omvallen', down * (1 - t)); });
    }
    if (number > 1) return; // two of them have something to say, one after the other
    if (number) yield* during(1.6, (t, time) => { w.pose = Avatar.move(w.person.avatar, 'idle', time / 2.6); });
    say(w, pick((Math.random() < 0.7 && FRIENDS[idOf(w.person)]) || (peak >= FALL ? LINES.big : LINES.small)), 2.3);
    yield* during(2.3, (t, time) => { w.pose = Avatar.move(w.person.avatar, 'idle', time / 2.6); });
  }

  function dust() {
    for (let i = 0; i < 9; i++) {
      const el = document.createElement('div');
      el.className = 'quake-dust';
      el.style.cssText = `left: ${building.offsetLeft + Math.random() * building.offsetWidth}px; --high: ${-building.offsetHeight}px; --size: ${6 + Math.random() * 10}px; animation-delay: ${Math.random() * 0.5}s`;
      el.addEventListener('animationend', () => el.remove());
      road.append(el);
    }
  }

  function rumble(strength, push) {
    if (!quake.isOn) Object.assign(quake, { isOn: true, peak: 0, count: 0 });
    const before = quake.peak;
    Object.assign(quake, { now: strength, push, peak: Math.max(quake.peak, strength) });
    if (before < FALL && quake.peak >= FALL) dust();
    home.style.setProperty('--quake', (strength - 3).toFixed(1));
    home.classList.add('is-quaking');
    for (const w of free()) start(w, shaken(w, quake.count++));
  }

  function stop() {
    if (!quake.isOn) return;
    quake.isOn = false;
    home.classList.remove('is-quaking');
    const { peak } = quake;
    if (peak >= 7) { // js/sloper.js: a friend puts it right, or it does that itself
      const el = pick([...home.querySelectorAll('.sign, .case')].filter((one) => !one.classList.contains('crooked') && !one.classList.contains('held')));
      el?.classList.add('crooked');
      setTimeout(() => el?.classList.remove('crooked'), 40000);
    }
    if (peak >= 8) unlock('aardbeving');
    if (performance.now() - lastToast < 20000) return;
    lastToast = performance.now();
    const number = peak.toFixed(1);
    toast('🌋', both(['Aardbeving!', 'Earthquake!']), both([`${number.replace('.', ',')} op de schaal van Richter. Oorzaak: jij.`, `${number} on the Richter scale. Cause: you.`]));
  }

  // ---------- everything that is not an earthquake ----------
  const POSES = {
    narrower: (time) => ({ rightArm: 84, leftArm: -84, body: Math.sin(time * 12) * 2, wide: 0.86 }), // he holds back the edges
    wider: (time) => ({ rightArm: 120 + Math.sin(time * 4) * 10, leftArm: -120 - Math.sin(time * 4) * 10, head: -6 }),
    lower: (time) => ({ high: 0.74, rightArm: 158, leftArm: -158, head: 8 + Math.sin(time * 16) * 3 }),
    higher: () => ({ head: -18, rightArm: 6, leftArm: -6 }),
    bigger: (time) => ({ head: Math.sin(time * 5) * 14, rightArm: 60, leftArm: -60 }),
    smaller: (time) => ({ head: Math.sin(time * 5) * 14, rightArm: 20, leftArm: -20 }),
    zoomIn: () => ({ rightArm: -84, head: 8 }), // looks at his own hand
    zoomOut: () => ({ rightArm: -84, head: 8 }),
    tools: () => ({ head: 0 }), // very still
    toolsShut: (time) => ({ head: Math.sin(time * 4) * 8, rightArm: 6, leftArm: -6 }),
    turn: (time) => ({ body: Math.sin(time * 7) * 16 * Math.max(0, 1 - time / 1.8), rightArm: 80, leftArm: -80 }),
  };
  function* noticing(w, kind, number) {
    if (!number) say(w, pick(LINES[kind]), 2.4);
    yield* during(2.4, (t, time) => { w.pose = POSES[kind](time + number * 0.3); });
  }
  function notice(kind) {
    if (performance.now() - lastWord < 4000) return;
    const all = free();
    if (!all.length) return;
    lastWord = performance.now();
    if (['bigger', 'smaller', 'turn'].includes(kind)) shake();
    all.forEach((w, i) => start(w, noticing(w, kind, i)));
  }

  window.mieles.aardbeving = (strength = 6.4) => {
    unlock('console');
    if (isCalm) return '🧘';
    const most = clamp(Number(strength) || 6.4, FEEL, 9.9);
    const start = performance.now();
    const timer = setInterval(() => {
      const time = (performance.now() - start) / 1000;
      if (time < 2) return rumble(most, Math.sign(Math.sin(time * 6)));
      clearInterval(timer);
      return stop();
    }, 80);
    return '🌋';
  };
  if (isCalm) return;

  // ---------- how the window changes ----------
  const measure = () => ({ w: innerWidth, h: innerHeight, outerW: outerWidth, outerH: outerHeight, ratio: devicePixelRatio, left: screenX, top: screenY, at: performance.now() });
  let last = measure();
  let drag = null; // from the first change until it is quiet for a moment
  let timer;

  function finish() {
    const { start, count, path, isLaunched } = drag;
    drag = null;
    if (quake.isOn) return stop();
    if (isLaunched) return null;
    const wide = last.w - start.w;
    const high = last.h - start.h;
    const most = Math.abs(wide) > Math.abs(high) ? wide : high;
    if (last.ratio !== start.ratio) return notice(last.ratio > start.ratio ? 'zoomIn' : 'zoomOut');
    // The page has another size, the window has not
    if (Math.abs(last.outerW - start.outerW) < 5 && Math.abs(last.outerH - start.outerH) < 5) return Math.abs(most) > 120 && notice(most < 0 ? 'tools' : 'toolsShut');
    if (count < 3 && path > 200) return notice(most > 0 ? 'bigger' : 'smaller');
    if (Math.abs(most) < 80) return null;
    return notice(most === wide ? (wide < 0 ? 'narrower' : 'wider') : (high < 0 ? 'lower' : 'higher'));
  }

  // On a phone the size changes all the time, because of the address bar and the keyboard. There only turning it counts
  if (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) {
    screen.orientation?.addEventListener('change', () => setTimeout(notice, 500, 'turn'));
    return;
  }

  addEventListener('resize', () => {
    const now = measure();
    drag ||= { start: last, count: 0, path: 0, turns: 0, swing: { w: 0, h: 0 }, steps: [] };
    const change = { w: now.w - last.w, h: now.h - last.h };
    const size = Math.hypot(change.w, change.h);
    const up = now.top === last.top ? Math.max(0, -change.h) : 0; // with the top edge the street stays where it is
    // The right edge takes along who stands there
    if (change.w < 0) for (const w of walkers) if (!w.act && w.going === 'walk' && w.x > width() - 45 && w.x < last.w) w.x = width() - 45;
    last = now;
    drag.count += 1;
    drag.path += size;
    drag.steps = [...drag.steps.filter((step) => now.at - step.at < 250), { at: now.at, size, up }];
    for (const side of ['w', 'h']) { // the other way, and not just a trembling hand
      const swing = drag.swing[side];
      if (swing * change[side] < 0) {
        if (Math.abs(swing) > 25) drag.turns += 1;
        drag.swing[side] = change[side];
      } else drag.swing[side] += change[side];
    }
    clearTimeout(timer);
    timer = setTimeout(finish, 400);

    const { start } = drag;
    const isWindow = now.ratio === start.ratio && (now.outerW !== start.outerW || now.outerH !== start.outerH || drag.turns > 0);
    if (!isWindow || drag.count < 3 || drag.path < 200) return;
    const rise = drag.steps.reduce((sum, step) => sum + (now.at - step.at < 100 ? step.up : 0), 0) / 0.1;
    if (rise > LAUNCH) {
      drag.isLaunched = true;
      launch(rise);
    }
    if (drag.isLaunched && drag.turns < 2) return; // only up is not an earthquake
    const speed = drag.steps.reduce((sum, step) => sum + step.size, 0) / 0.25;
    const strength = Math.min(9.9, 1.2 + 2.6 * Math.log10(1 + speed / 40) + Math.min(3, drag.turns * 0.5));
    if (strength < FEEL && !quake.isOn) return;
    rumble(Math.max(FEEL, strength), Math.sign(change.w) * (now.left !== start.left ? -1 : 1)); // the edge that moves takes them along
  });
};
