// Now and then somebody on the street of the homepage has hay fever. He is fine, until he comes near a geranium that somebody
// left there (js/toneel-truus.js) or walks past a tree (js/wereld.js). js/voorbijgangers.js loads this and lends its tools.
// In the console: mieles.hooikoorts('geranium') or mieles.hooikoorts('boom').
window.Hooikoorts = function ({ road, walkers, add, say, size, begin, during, idle, walkTo, snap, shake, put, clamp, mix, pick, width, pose, tell, isCalm, isStage }) {
  const { unlock } = window.Eggs;
  const CHANCE = 0.03;
  const NEAR_PLANT = 0.12; // there is a geranium now: that attracts them, of course
  const PLANT = 'truus-geranium';
  const LEAF = '<svg viewBox="0 0 24 20" aria-hidden="true"><path fill="#3f8a5c" stroke="#12301f" stroke-width="3" stroke-linejoin="round" d="M2 17C2 6 12 2 22 3c0 10-8 16-20 14z"/></svg>';
  const PETAL = '<svg viewBox="0 0 24 20" aria-hidden="true"><ellipse cx="12" cy="10" rx="10" ry="7" fill="#ff7d8f" stroke="#1d1336" stroke-width="3"/></svg>';

  const plants = () => (window.Sporen?.list || []).filter((one) => one.tag === PLANT);
  const placeOf = (el) => {
    const box = el.getBoundingClientRect();
    return (box.left + box.right) / 2 - road.getBoundingClientRect().left;
  };
  const trees = () => [...document.querySelectorAll('.thing-tree')];
  // What he is about to walk past
  function trouble(w) {
    const isAhead = (x) => (x - w.x) * w.dir > 30 && (x - w.x) * w.dir < 130;
    const plant = plants().find((one) => !one.isBusy && !one.wants && !w.sneezed.has(one) && isAhead(one.x));
    if (plant) return { it: plant, x: plant.x, el: plant.prop?.el, plant };
    const tree = trees().find((one) => !w.sneezed.has(one) && isAhead(placeOf(one)));
    return tree && { it: tree, x: placeOf(tree), el: tree };
  }

  // What comes off it. A tree has more
  function falls({ x, el, plant }) {
    const picture = el?.querySelector('svg, img');
    picture?.animate([0, 7, -6, 4, -2, 0].map((turn) => ({ transform: `rotate(${turn}deg)`, transformOrigin: '50% 100%' })), 700);
    const high = picture?.getBoundingClientRect().height || 90;
    for (let i = 0; i < (plant ? 4 : 9); i++) {
      const leaf = put(plant ? PETAL : LEAF, 'set-prop');
      leaf.style.width = `${plant ? 11 : 16}px`;
      const from = x + (Math.random() - 0.5) * (plant ? 40 : 110);
      const up = high * (0.55 + Math.random() * 0.4);
      const steps = Array.from({ length: 7 }, (_, k) => ({ transform: `translate(${from + (k % 2 ? 16 : -16) + (k * (i % 3 - 1)) * 5}px, ${-10 - up * (1 - k / 6)}px) rotate(${(k % 2 ? 50 : -50) + i * 40}deg)`, easing: 'ease-in-out' }));
      leaf.animate([...steps, { ...steps.at(-1), opacity: 0 }], { duration: 2200 + Math.random() * 1600, fill: 'both' }).finished.catch(() => {}).then(() => leaf.remove());
    }
  }

  // Ah... aah... and then. big: from 1. He goes backwards, and so does what he sneezes at
  function* sneeze(w, thing, big = 1) {
    say(w, ['Ha... haa...', 'Ah... aah...'], 1.1);
    yield* during(1.1, (t, time) => { w.pose = { head: 26 * t, body: 12 * t, rightArm: -150 * t, x: snap(time, 0.05) * 2 * t }; });
    say(w, big > 1 ? ['HATSJOEOEOE!', 'ACHOOOOOO!'] : ['HATSJOE!', 'ACHOO!'], 1.2);
    falls(thing);
    if (big > 1) shake();
    const from = w.x;
    const to = from - w.dir * 34 * big;
    yield* during(0.4, (t) => {
      w.x = mix(from, to, 1 - (1 - t) ** 2);
      w.lift = 16 * big * 4 * t * (1 - t);
      w.pose = { head: -24, body: -26 * (1 - t), rightArm: -120, leftArm: 50 * (1 - t) };
    });
    w.lift = 0;
    yield* idle(w, 0.5);
  }
  // Somebody who heard it
  function* bless(w) {
    const other = walkers.find((one) => one !== w && !one.act && !one.away && !one.isPlayer && one.going === 'walk' && one.wait <= 0 && Math.abs(one.x - w.x) < 420);
    if (!other) return;
    other.dir = Math.sign(w.x - other.x) || 1;
    other.wait = 2.2;
    say(other, pick([['Gezondheid!', 'Bless you!'], ['Proost! O nee. Gezondheid!', 'Cheers! Oh no. Bless you!'], ['Ik voelde wind.', 'I felt a breeze.']]), 2);
    yield* idle(w, 2);
    if (Math.random() < 0.6) yield* tell(w, ['Dang je.', 'Thag you.'], 1.3);
  }
  // Holds his breath, and gets away from it
  function* flee(w, { x }) {
    const from = w.x;
    const to = x + w.dir * 150;
    yield* during(Math.abs(to - from) / 260, (t, time) => {
      w.x = mix(from, to, t);
      w.pose = { ...Avatar.move(w.person.avatar, 'walk', time * 2.6), rightArm: -150, head: 10 };
    });
  }

  const PLANTS = [
    function* (w, thing) {
      yield* tell(w, ['Waarom jeuken mijn ogen?', 'Why are my eyes itching?'], 1.7);
      yield* sneeze(w, thing);
      yield* bless(w);
      yield* tell(w, ['Een geranium. Natuurlijk.', 'A geranium. Of course.'], 1.8);
      yield* sneeze(w, thing, 2);
      yield* tell(w, pick([['Mooi ding. Blijf daar.', 'Pretty thing. Stay there.'], ['Het ligt niet aan jou. Jawel. Het ligt wel aan jou.', 'It is not you. No, wait. It is you.']]), 2.2);
      yield* flee(w, thing);
      yield* tell(w, ['Pfff. Lucht!', 'Phew. Air!'], 1.4);
    },
    function* (w, thing) {
      yield* tell(w, ['Niet niezen. Niet niezen.', 'Do not sneeze. Do not sneeze.'], 1.6);
      yield* during(2.2, (t, time) => { w.pose = { rightArm: -150, leftArm: 150, head: 8, x: snap(time, 0.04) * (1 + t * 4) }; });
      yield* tell(w, ['Ha! Gelukt!', 'Ha! I did it!'], 1.3);
      yield* idle(w, 0.6);
      yield* sneeze(w, thing, 3);
      yield* during(1.3, (t) => { w.pose = pose('death', 'pannenkoek', Math.min(1, t * 2.6)); });
      yield* bless(w);
      yield* tell(w, pick([['Eén nul voor de plant.', 'One nil to the plant.'], ['Er zit een blaadje in mijn neus.', 'There is a petal in my nose.']]), 1.9);
      yield* flee(w, thing);
    },
  ];
  const TREES = [
    function* (w, thing) {
      yield* tell(w, ['O nee. Een boom.', 'Oh no. A tree.'], 1.4);
      yield* sneeze(w, thing);
      yield* sneeze(w, thing, 2);
      yield* bless(w);
      yield* tell(w, pick([['Wie zet er nou een boom BUITEN?', 'Who puts a tree OUTSIDE?'], ['Hij is van pixels. Hoe dan?', 'It is made of pixels. How?'], ['Ik wou dat het herfst was.', 'I wish it was autumn.']]), 2.1);
      yield* flee(w, thing);
    },
    function* (w, thing) {
      yield* tell(w, ['Snel erlangs. Adem inhouden.', 'Quickly past it. Hold your breath.'], 1.8);
      yield* walkTo(w, thing.x - w.dir * 40);
      yield* sneeze(w, thing, 3);
      yield* tell(w, ['Nu is hij kaler. Eigen schuld.', 'Now it has fewer leaves. Its own fault.'], 2.1);
      yield* bless(w);
      yield* flee(w, thing);
      yield* tell(w, ['Geen boom gezien. Nooit geweest.', 'Saw no tree. Never been there.'], 1.9);
    },
  ];
  const turns = { plant: Math.floor(Math.random() * 2), tree: Math.floor(Math.random() * 2) }; // another one every time

  function* suffer(w, thing) {
    const { dir } = w;
    if (thing.plant) thing.plant.isBusy = true; // nobody waters it now
    try {
      const kind = thing.plant ? 'plant' : 'tree';
      turns[kind] += 1;
      yield* (thing.plant ? PLANTS : TREES)[turns[kind] % 2](w, thing);
    } finally {
      if (thing.plant) Object.assign(thing.plant, { isBusy: false, last: performance.now() });
      w.lift = 0;
      w.dir = dir;
    }
  }

  window.mieles.hooikoorts = (kind = 'geranium') => {
    unlock('console');
    if (!['geranium', 'boom'].includes(kind)) return 'geranium, boom';
    if (isCalm) return '🧘';
    if (kind === 'geranium') {
      window.Wereld?.center();
      if (!plants().length) window.Toneel?.found?.(PLANT, width() * 0.5);
    } else window.Wereld?.look(width() + 120, true);
    setTimeout(() => add({ avatar: Avatar.random(), lines: [['*snif*', '*sniff*']], hasHayFever: true }, 'left').catch(() => {}), 1100); // the camera is there then
    return '🤧';
  };

  return {
    // True: he has it, and does nothing else special
    meet(w) {
      if (!w.person.hasHayFever && (isCalm || Math.random() > (plants().length ? NEAR_PLANT : CHANCE))) return false;
      Object.assign(w, { sneezed: new Set(), visits: false });
      return true;
    },
    // For somebody who walks and has nothing to do. True: there he goes
    move(w) {
      if (!w.sneezed || isStage()) return false;
      for (const plant of plants()) plant.known.add(w); // no quiet scene with it from js/toneel-truus.js for him
      const thing = trouble(w);
      if (!thing) return false;
      w.sneezed.add(thing.it);
      begin(w, suffer(w, thing));
      return true;
    },
  };
};
