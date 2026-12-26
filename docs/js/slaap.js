// At night (js/dagdeel.js) the people on the street of the homepage are tired. Many of them shuffle, and some fall asleep: standing
// up, on the pavement, or while they walk on. Click on somebody who sleeps and he wakes up. js/voorbijgangers.js loads this and
// lends its tools. In the console: mieles.slaap('vallen'), at any time of the day.
window.Slaap = function ({ walkers, add, say, begin, during, idle, tell, put, pick, size, clamp, width, isCalm, isStage, canStop }) {
  const TIRED = 0.55; // of everybody at night: he shuffles
  const NAP = 0.35; // and he falls asleep on the way
  // The blanket is Claude's: TEKENLIJST.md
  const BLANKET = '<svg viewBox="0 0 150 62" aria-hidden="true"><g stroke="#120b24" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="#7d4ccb" d="M6 58C4 30 14 12 34 8c26-6 60-6 84 0 20 5 28 24 26 50-12-6-20 3-34 0s-22 3-36 0-22 3-36 0-20 4-32 0z"/><path fill="none" stroke="#c4cd26" d="M22 20c28-8 78-8 106 0M14 38c34-8 88-8 122 0"/></g></svg>';
  const fresh = (lines, group) => lines[window.Afwisseling?.choose(lines.map((_, i) => i), { group: `slaap ${group}`, must: true }) ?? 0];
  const WAKES = [['IK SLIEP NIET!', 'I WAS NOT SLEEPING!'], ['Is het al maandag?', 'Is it Monday yet?'], ['Hè? Wat? Waar is mijn kussen?', 'Huh? What? Where is my pillow?'], ['Ik droomde dat ik op een website woonde.', 'I dreamt that I lived on a website.'], ['Eh. Ik keek even van dichtbij naar de stoep.', 'Er. I was having a close look at the pavement.']];
  const SLEEPY = [['Heel even mijn ogen dicht.', 'Just closing my eyes for a second.'], ['Ik ben helemaal niet m...', 'I am not tired at a...'], ['De stoep ziet er zacht uit.', 'The pavement looks soft.'], ['Welterusten, website.', 'Good night, website.']];

  // z, z, Z
  function snore(w, ahead, up) {
    const el = put('z', 'slaap-z');
    const [x, y] = [w.x + w.dir * ahead * size(), w.lane + up * size()];
    el.animate([
      { transform: `translate(${x}px, ${-y}px) scale(0.6)`, opacity: 0 },
      { offset: 0.2, transform: `translate(${x + 8}px, ${-y - 14}px) scale(0.8)`, opacity: 1 },
      { transform: `translate(${x + 26}px, ${-y - 84}px) scale(1.5)`, opacity: 0 },
    ], { duration: 2200 }).onfinish = () => el.remove();
  }
  // Until he has slept enough, or until you click on him. draw: how he sleeps
  function* sleep(w, seconds, ahead, up, draw) {
    let isAwake = false;
    let next = 0;
    w.wake = () => { isAwake = true; };
    try {
      for (let time = 0; time < seconds && !isAwake; time += yield) {
        if (time > next) { next += 0.8; snore(w, ahead, up); }
        draw(time);
      }
    } finally {
      w.wake = null;
    }
  }
  function* wakes(w) {
    w.talk = 0;
    say(w, fresh(WAKES, 'wakker'), 2.4);
    yield* during(0.4, (t) => { w.pose = { rightArm: 150, leftArm: -150 }; w.lift = Math.sin(t * Math.PI) * 40 * size(); });
    w.lift = 0;
    yield* idle(w, 2.1);
  }
  // Somebody who comes past is quiet, or very kind
  function friend(w, onBlanket) {
    let isDone = false;
    return () => {
      if (isDone) return;
      const other = walkers.find((one) => one !== w && !one.act && !one.away && !one.isPlayer && one.going === 'walk' && one.wait <= 0 && Math.abs(one.x - w.x) < 170);
      if (!other) return;
      isDone = true;
      const isKind = onBlanket && Math.random() < 0.65;
      begin(other, (function* () {
        const { dir } = other;
        other.dir = Math.sign(w.x - other.x) || 1;
        if (isKind) {
          yield* during(0.8, (t) => { other.pose = { body: 26 * Math.sin((t * Math.PI) / 2), rightArm: -70, leftArm: -60 }; });
          onBlanket();
        }
        yield* tell(other, isKind ? fresh([['Zo. Lekker warm.', 'There. Nice and warm.'], ['Slaap lekker, vreemde meneer. Of mevrouw. Of doos.', 'Sleep tight, strange sir. Or madam. Or box.']], 'deken') : fresh([['Sst. Hij slaapt.', 'Shh. He is asleep.'], ['Gelijk heeft hij.', 'He has a point.'], ['Is daar nog plek?', 'Is there room for one more?']], 'sst'), 2);
        other.dir = dir;
      })());
    };
  }

  const KINDS = {
    // Down he goes, slowly
    * vallen(w) {
      yield* during(1.6, (t, time) => { w.pose = { body: Math.sin(time * 2.4) * 7, head: 16 * t, rightArm: 6, leftArm: -6 }; });
      say(w, fresh(SLEEPY, 'moe'), 1.8);
      yield* during(1.9, (t, time) => { w.pose = { body: Math.sin(time * 2.4) * 9, head: 18, rightArm: 6, leftArm: -6 }; });
      yield* during(0.9, (t) => { w.pose = { body: 88 * t * t, y: -30 * t * t, head: 14, rightArm: -30 * t, leftArm: -20 * t }; });
      let blanket = null;
      const visit = friend(w, () => {
        if (!w.wake) return;
        blanket = put(BLANKET, 'set-prop');
        blanket.style.width = `${150 * size()}px`;
        blanket.style.transform = `translate(${w.x + w.dir * 88 * size()}px, ${-w.lane + 3}px) translate(-50%, 0)`;
      });
      try {
        yield* sleep(w, 13, 190, 70, (time) => {
          if (time > 1.5) visit();
          w.pose = { body: 88, y: -30, head: 14 + Math.sin(time * 2) * 3, rightArm: -30, leftArm: -20, wide: 1, high: 1 + Math.sin(time * 2) * 0.012 };
        });
      } finally {
        blanket?.remove();
      }
      yield* during(0.25, (t) => { w.pose = { body: 88 * (1 - t), y: -30 * (1 - t) }; });
      yield* wakes(w);
    },
    // Further and further, and then just in time
    * staand(w) {
      yield* tell(w, fresh(SLEEPY, 'moe'), 1.6);
      yield* sleep(w, 9, 26, 215, (time) => {
        const t = (time % 3) / 3;
        w.pose = { body: t < 0.9 ? 34 * t * t : 34 * 0.81 * (1 - (t - 0.9) * 10), head: 20 * Math.min(1, t * 2), rightArm: 4, leftArm: -4 };
      });
      yield* wakes(w);
    },
    // His legs know the way
    * wandelen(w) {
      say(w, fresh([['Zzz... koekje... zzz...', 'Zzz... biscuit... zzz...'], ['Zzz... nee mam... nog één potje...', 'Zzz... no mum... one more game...'], ['Zzz... puntkomma... zzz...', 'Zzz... semicolon... zzz...']], 'droom'), 3);
      const from = w.x;
      yield* sleep(w, 7, 26, 220, (time) => {
        w.x = clamp(from + w.dir * 40 * time * (size() / 0.75), 50, width() - 50);
        w.pose = { ...Avatar.move(w.person.avatar, 'walk', time * 0.7), rightArm: -86 + Math.sin(time * 3) * 5, leftArm: -92 - Math.sin(time * 3) * 5, head: 12 };
      });
      yield* wakes(w);
      yield* tell(w, ['Waar ben ik? O. Nog steeds hier.', 'Where am I? Oh. Still here.'], 2);
    },
  };

  function* napping(w, kind) {
    const { dir } = w;
    yield* KINDS[kind](w);
    w.lift = 0;
    w.dir = dir;
  }

  window.mieles.slaap = (kind) => {
    window.Eggs.unlock('console');
    if (!Object.hasOwn(KINDS, kind || '')) return Object.keys(KINDS).join(', ');
    if (isCalm) return '🧘';
    window.Wereld?.center();
    add({ avatar: Avatar.random(), lines: [['Hoi.', 'Hi.']], role: 'slaap', isPlain: true }, width() / 2).then((w) => begin(w, napping(w, kind))).catch(() => {});
    return '😴';
  };

  return {
    // Somebody new. True: he will fall asleep, so nothing else happens to him
    meet(w) {
      const isSleepy = window.Karakter?.of(w.person) === 'slaperig'; // also by day, js/karakter.js
      if (isCalm || (!window.Dagdeel?.isNight() && !(isSleepy && Math.random() < 0.3)) || w.person.role || w.person.isPlain || w.person.isAsked || w.person.isShy || w.person.quirk) return false;
      if (isSleepy || Math.random() < TIRED) { // js/loopjes.js: walks like that for a while
        w.walkAs = 'zombie';
        w.walkTime = 1e6;
      }
      if (Math.random() > (isSleepy ? 0.7 : NAP)) return false;
      w.nap = width() * (0.2 + Math.random() * 0.6);
      return true;
    },
    // Every frame. True: he sleeps now
    move(w) {
      if (!w.nap || Math.abs(w.x - w.nap) > 12) return false;
      w.nap = null;
      if (isStage() || !canStop(w)) return false;
      begin(w, napping(w, fresh(Object.keys(KINDS), 'soort')));
      return true;
    },
  };
};
