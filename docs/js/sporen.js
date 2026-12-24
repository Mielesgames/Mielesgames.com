// What somebody left on the street of the homepage: a chair, a ball, a drawing in chalk on the wall. It stays there for a
// while. Who comes into the street later has never seen it, and stops to have a look. That can be a minute later, by somebody
// who was not there yet, or at your next visit: things of js/toneel-*.js are kept in this browser for a day.
// js/toneel.js has the scenes for it (sees), js/voorbijgangers.js starts them.
window.Sporen = (function () {
  const KEY = 'sporen';
  const MOST = 3; // at the same time
  const LASTS = 170; // seconds
  const READY = 12; // seconds, so it does not look planned
  const PAUSE = 15; // seconds after somebody looked at it
  const TIMES = 4; // so many people look at it
  const DAY = 86400000;
  const list = [];

  const kept = () => window.Eggs.read(KEY, []).filter((one) => Date.now() - one.when < DAY && one.visits < 3);
  const forget = (id) => window.Eggs.write(KEY, kept().filter((one) => one.id !== id));

  // trace: { tag, name: [Dutch, English], x: place on the street, remove() }. isWall: it is on the wall, nobody can pick it up.
  // here: who is on the street now, they know it already. keep: what to remember for the next visit
  function leave(trace, here = [], keep = null) {
    Object.assign(trace, { known: new WeakSet(here), since: performance.now(), times: 0, id: trace.id || `${Date.now()}${Math.random()}` });
    list.push(trace);
    if (keep) window.Eggs.write(KEY, [...kept(), { ...keep, id: trace.id, when: Date.now(), visits: 0 }].slice(-2));
    const old = list.filter((one) => !one.isBusy);
    if (list.length > MOST && old.length) drop(old[0]);
    return trace;
  }
  function drop(trace) {
    const i = list.indexOf(trace);
    if (i < 0) return;
    list.splice(i, 1);
    trace.remove();
  }
  // Somebody took it. It is not there tomorrow either
  function take(trace) {
    forget(trace.id);
    drop(trace);
  }
  // The things of your last visit, one visit older
  function old() {
    const mine = kept().map((one) => ({ ...one, visits: one.visits + 1 }));
    window.Eggs.write(KEY, mine);
    return mine;
  }

  // Is there something in front of him that he does not know?
  function ahead(w) {
    const now = performance.now();
    for (const one of [...list]) if (!one.isBusy && !one.wants && now - one.since > LASTS * 1000) drop(one);
    return [...list].sort((a, b) => Boolean(b.wants) - Boolean(a.wants)).find((one) => {
      const far = (one.x - w.x) * w.dir;
      return !one.isBusy && !one.known.has(w) && one.times < TIMES && (one.wants || !(now - one.last < PAUSE * 1000)) && far > 40 && far < 190 && (one.wants || one.isOld || now - one.since > READY * 1000);
    });
  }

  return { list, leave, drop, take, old, ahead };
})();