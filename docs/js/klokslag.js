// Every five minutes everybody on the homepage sees the same act, at the same moment, by the same two people. No server: every
// browser works out from the clock which one it is. So nothing in here may depend on the visitor, only on the time.
// js/voorbijgangers.js loads this. In the console: mieles.klokslag() says when the next one is, mieles.klokslag('nu') plays one.
window.Klokslag = function ({ walkers, add, width, isCalm, isStage, isReady, kinds, cast, dress, start }) {
  const EVERY = 5 * 60000;
  const LEAD = 8000; // so long before it they come walking in, and then they meet in the middle on every screen
  const PATIENCE = 6000;
  const { both, toast, unlock } = window.Eggs;

  // Chance that is the same for everybody (mulberry32)
  function dice(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), a | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Avatar.random() and the others use Math.random. Only for this one moment it is ours
  function seeded(seed, action) {
    const old = Math.random;
    Math.random = dice(seed);
    try {
      return action();
    } finally {
      Math.random = old;
    }
  }

  // Which act belongs to this number, and who plays it. All of them come by before one comes back
  function plan(slot) {
    const round = Math.floor(slot / kinds.length);
    const order = seeded(round * 7919 + 17, () => kinds.map((kind) => [Math.random(), kind]).sort((a, b) => a[0] - b[0]));
    const [, kind] = order[slot % kinds.length];
    return { kind, avatars: seeded(slot, () => cast(kind).map(dress)) };
  }

  let isBusy = false;
  async function perform(slot, at) {
    const middle = width() / 2;
    const { left, right } = window.Wereld?.view() || { left: 0, right: width() };
    if (isBusy || isCalm || isStage() || document.hidden || middle < left || middle > right) return false; // he looks at something else
    isBusy = true;
    const { kind, avatars } = plan(slot);
    let guests = [];
    try {
      guests = await Promise.all(avatars.map((avatar, i) => add({ avatar: { ...avatar, nature: 'vrolijk' }, lines: [['Hoi.', 'Hi.']], isKlok: true }, i ? width() + 80 : -80)));
      const long = Math.max(2, (at - Date.now()) / 1000);
      guests.forEach((w, i) => Object.assign(w, { dir: i ? -1 : 1, visits: false, speed: (middle + 10) / long }));
      const isHere = () => guests.every((w) => walkers.includes(w));
      while (Date.now() < at) await new Promise((next) => { setTimeout(next, 50); });
      while (isHere() && !guests.every(isReady) && Date.now() < at + PATIENCE) await new Promise((next) => { setTimeout(next, 100); });
      if (!isHere() || !guests.every(isReady) || isStage()) return false;
      if (window.Eggs.read('klokslag', null) !== true) { // once is enough to know it
        window.Eggs.write('klokslag', true);
        toast('🔔', both(['Klokslag!', 'On the dot!']), both(['Wat hier nu gebeurt, ziet iedereen op de site tegelijk. Elke vijf minuten iets anders.', 'What happens here now, everybody on the site sees at the same time. Something else every five minutes.']));
      }
      start(guests[0], guests[1], kind);
      return true;
    } catch {
      return false; // the pictures did not come
    } finally {
      for (const w of guests) Object.assign(w, { isSure: false, speed: 62 });
      isBusy = false;
    }
  }

  const next = () => Math.ceil((Date.now() + 1) / EVERY);
  let done = 0;
  setInterval(() => {
    const slot = next();
    const wait = slot * EVERY - Date.now();
    if (wait > LEAD || slot === done) return;
    done = slot;
    if (wait > 3000) perform(slot, slot * EVERY); // else he was away, or just came in
  }, 500);

  window.mieles.klokslag = (which) => {
    unlock('console');
    const slot = next();
    if (which === 'nu') { perform(slot, Date.now() + 4000); return '🔔'; }
    const seconds = Math.round((slot * EVERY - Date.now()) / 1000);
    return `🔔 ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')} → ${plan(slot).kind}`;
  };
  return { plan };
};
