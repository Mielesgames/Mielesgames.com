// Somebody emptied a bucket on the street of the homepage and calls it a sea (js/toneel-pip.js). Who runs through it can slip, and now
// and then somebody who just walks does too. Is the one with the bucket still there, then he hears about it.
// js/voorbijgangers.js loads this and lends its tools. What is slippery: things with isWet, see js/toneel.js.
// A thief who slips with an officer behind him is caught: slip() in js/boef.js. In the console: mieles.uitglijden()
window.Uitglijden = function ({ walkers, add, say, put, size, begin, during, idle, shake, clamp, slipThief, isCalm, isStage }) {
  const RUNNING = 170; // pixels in a second, on a big screen
  const FAST = 0.75; // the chance, once for everybody
  const SLOW = 0.14;
  const fresh = (lines, group) => lines[window.Afwisseling.choose(lines.map((_, i) => String(i)), { group: `glij ${group}`, must: true })];
  const lasts = ([nl, en]) => clamp(1.2 + Math.max(nl.length, en.length) * 0.045, 1.6, 3.6);
  const ANGRY = [
    ['WIE zet er nou een ZEE op de stoep?!', 'WHO puts a SEA on the pavement?!'],
    ['JIJ! Met je emmer! Mijn hele broek is nat!', 'YOU! With your bucket! My trousers are soaked!'],
    ['Heb JIJ dit hier neergegooid?!', 'Did YOU pour this out here?!'],
  ];
  const EXCUSE = [
    ['Er was geen vloed voorspeld.', 'High tide was not in the forecast.'],
    ['Zwemmen doe je met je armen, hoor.', 'You are supposed to use your arms, you know.'],
    ['Pas op mijn bootje!', 'Mind my little boat!'],
    ['Je mocht er pas in na het eten.', 'You should have waited an hour after eating.'],
  ];
  const LAST = [
    ['Ik ga een klacht indienen. Bij Neptunus.', 'I am filing a complaint. With the harbour master.'],
    ['Volgende keer een BORDJE, ja?', 'Next time, a SIGN, yes?'],
    ['Er zit een vis in mijn schoen. Die houd ik.', 'There is a fish in my shoe. I am keeping it.'],
  ];
  const ALONE = [
    ['Wie dit was, die krijgt van mij een natte sok.', 'Whoever did this gets a wet sock from me.'],
    ['Niemand gezien? Mooi. Dan was het zwemmen.', 'Nobody saw that? Good. Then I went swimming.'],
    ['Wie laat hier nou een ZEE slingeren?', 'Who leaves a SEA lying around here?'],
  ];
  const HURRY = [ // somebody who has to run on
    ['WIENS PLAS IS DIT?! Later! Ik heb haast!', 'WHOSE PUDDLE IS THIS?! Later! I am in a hurry!'],
    ['AU! Wie dit deed, krijgt een BON!', 'OUCH! Whoever did this gets a TICKET!'],
  ];
  const seen = new WeakMap(); // where he was
  const known = new WeakMap(); // per puddle: who had his chance
  const wet = () => (window.Sporen?.list || []).filter(({ tag }) => window.Toneel?.things[tag]?.isWet);
  const isFree = (w) => !w.act && !w.away && !w.isPlayer && w.going === 'walk' && w.wait <= 0 && !(w.lift > 0);

  // On his back, and up again
  function* tumble(w, speed) {
    w.talk = 0;
    yield* during(0.42, (t) => {
      w.x += w.dir * Math.min(speed, 320) * 0.016 * (1 - t);
      w.pose = { body: -84 * t, y: -24 * t, rightArm: 170 * t, leftArm: -150 * t, rightLeg: -70 * Math.sin(t * Math.PI), leftLeg: -40 * Math.sin(t * Math.PI) };
    });
    shake();
    const splash = put(window.Eggs.both(['*PLONS*', '*SPLASH*']), 'friend-words');
    splash.style.transform = `translate(${w.x}px, ${-(w.lane + 95 * size())}px)`;
    setTimeout(() => splash.remove(), 1100);
    yield* during(1, () => { w.pose = { body: -84, y: -24, rightArm: 170, leftArm: -150 }; });
    yield* during(0.4, (t) => { w.pose = { body: -84 * (1 - t), y: -24 * (1 - t) }; });
  }
  const tells = function* (w, line, pose = {}) {
    say(w, line, lasts(line));
    yield* during(lasts(line) + 0.1, (t, time) => { w.pose = { ...Avatar.move(w.person.avatar, 'idle', time / 2.6), ...(typeof pose === 'function' ? pose(time) : pose) }; });
  };
  const furious = (time) => ({ rightArm: 140 + Math.sin(time * 18) * 24, body: 8, x: Math.sin(time * 40) * 2 });

  function* slipped(w, speed, trace) {
    const { dir } = w;
    yield* tumble(w, speed);
    const { by } = trace;
    if (!by || by === w || !walkers.includes(by) || !isFree(by) || by.isShy || Math.abs(by.x - w.x) > 900) {
      yield* tells(w, fresh(ALONE, 'alleen'), { head: 14 });
      return;
    }
    const talk = { isOver: false };
    const old = by.dir;
    begin(by, (function* () { // he looks innocent
      for (let time = 0; !talk.isOver && time < 20; time += yield) {
        by.dir = Math.sign(w.x - by.x) || old;
        by.pose = Avatar.move(by.person.avatar, 'idle', time / 2.6);
      }
      by.dir = old;
    })());
    try {
      w.dir = Math.sign(by.x - w.x) || dir;
      yield* tells(w, fresh(ANGRY, 'boos'), furious);
      w.talk = 0;
      const excuse = fresh(EXCUSE, 'smoes');
      say(by, excuse, lasts(excuse));
      yield* idle(w, lasts(excuse) + 0.1);
      by.talk = 0;
      yield* tells(w, fresh(LAST, 'eind'), { rightArm: -90, body: 6 });
    } finally {
      talk.isOver = true;
      w.dir = dir;
    }
  }
  // In the middle of something, like a chase: after the fall that goes on
  function* over(w, act, speed) {
    try {
      const { dir } = w;
      yield* tumble(w, speed);
      w.dir = dir;
      const line = fresh(HURRY, 'haast');
      say(w, line, lasts(line));
      yield* act;
    } finally { act.return(); }
  }

  let forced = null;
  if (!isCalm) setInterval(() => {
    const now = performance.now();
    const puddles = wet();
    for (const w of [...walkers]) {
      const old = seen.get(w);
      seen.set(w, { x: w.x, at: now });
      if (!old || !puddles.length || now - old.at > 400) continue;
      const speed = Math.abs(w.x - old.x) / Math.max(0.02, (now - old.at) / 1000);
      const trace = puddles.find(({ x }) => Math.abs(x - w.x) < 45 * size() || (x - w.x) * (x - old.x) < 0);
      if (!trace || speed < 20 || speed > 1200 || w === trace.by || w.isPlayer || w.isShy || w.play || w.away || w.lift > 0 || w.deep > 0 || w.fade < 1 || w.going !== 'walk') continue;
      if (!known.has(trace)) known.set(trace, new WeakSet());
      const isFast = speed > RUNNING * (size() / 0.75);
      if (known.get(trace).has(w) || (!isFast && w.act)) continue;
      known.get(trace).add(w);
      if (w !== forced && Math.random() > (isFast ? FAST : SLOW)) continue;
      if (w.caught || w.sprite) { slipThief?.(w); continue; }
      if (w.friends || w.el.querySelector('.rit') || isStage()) continue;
      if (w.act) w.act = over(w, w.act, speed);
      else begin(w, slipped(w, speed, trace));
    }
  }, 50);

  window.mieles.uitglijden = () => {
    window.Eggs.unlock('console');
    if (isCalm) return '🧘';
    window.Wereld?.center();
    const { left, right } = window.Wereld?.view() || { left: 0, right: innerWidth };
    add({ avatar: Avatar.random(), lines: [['Mooie zee, hè?', 'Nice sea, right?']], isPlain: true }, left + (right - left) * 0.72).then((by) => {
      by.visits = false;
      by.wait = 6;
      window.Toneel.found('pip-plas', left + (right - left) * 0.5);
      const trace = window.Sporen.list.at(-1);
      trace.by = by;
      return add({ avatar: Avatar.random(), lines: [['Ik ben laat!', 'I am late!']], isPlain: true }, left + (right - left) * 0.25).then((w) => {
        Object.assign(w, { visits: false, dir: 1 });
        trace.known.add(w).add(by);
        forced = w;
      });
    }).catch(() => {});
    return '💦';
  };
};
