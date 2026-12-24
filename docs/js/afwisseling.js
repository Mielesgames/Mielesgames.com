// So you do not see the same scene on the street of the homepage again and again. It remembers in this browser when each one
// was there, also for the next visit, and chooses one that you did not see for a while.
//
//   Afwisseling.choose(['veter', 'muntje'], { group: 'alleen', minutes: 10 })
//
// Everything was there not long ago? Then it gives null and nothing happens, or with must: the one of the longest ago.
window.Afwisseling = (function () {
  const KEY = 'mieles-scenes';
  let seen = {};
  try { seen = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* no storage: only for this visit */ }

  function choose(kinds, { group, minutes = 10, must = false }) {
    const now = Date.now();
    const age = (kind) => now - (seen[`${group} ${kind}`] || 0);
    let list = kinds.filter((kind) => age(kind) > minutes * 60000 || age(kind) < 0);
    if (!list.length && must) list = [kinds.reduce((a, b) => (age(a) > age(b) ? a : b))];
    if (!list.length) return null;
    // Never seen in this browser: those first. After that any of the half that is the longest ago
    const fresh = list.filter((kind) => !seen[`${group} ${kind}`]);
    if (fresh.length) list = fresh;
    list = list.map((kind) => [age(kind), Math.random(), kind]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, Math.ceil(list.length / 2));
    const kind = list[Math.floor(Math.random() * list.length)][2];
    seen[`${group} ${kind}`] = now;
    try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch { /* no storage */ }
    return kind;
  }

  // Did he ever see this one?
  const has = (group, kind) => Boolean(seen[`${group} ${kind}`]);

  return { choose, has };
})();
