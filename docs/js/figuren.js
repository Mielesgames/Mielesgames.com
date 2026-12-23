// The real avatars of Mielesgames and friends on the homepage. Somebody with an account can be one of them: the owner chooses
// who, on /vrienden, and that friend has to say yes. The server (server/src/leden.js) gives only an avatar for every figure,
// never a name or an account. js/home.js, js/vrienden.js and js/sloper.js use them, js/profiel.js and js/vriendenlijst.js too.
window.Figuren = (function () {
  const local = location.hostname === 'localhost' && new URLSearchParams(location.search).get('server'); // for a test
  const SERVER = local || 'https://mielesgames.mielesgames.workers.dev';
  const KEY = 'mieles-rol';
  // The first name is the one above his head
  const NAMES = {
    mieles: ['Mielesgames'],
    bart: ['Bartjebro', 'McGibble'],
    max: ['Melvin', 'Max', 'MineMax176', 'Sir Maxalot'],
    pejoe: ['Pejoe'],
    tomsom: ['Tomsom999'],
  };
  const known = new Map();

  return {
    SERVER,
    NAMES,
    idOf: (name) => Object.keys(NAMES).find((id) => NAMES[id].some((one) => one.toLowerCase() === (name || '').trim().toLowerCase())),
    avatar: (id) => known.get(id) || null,
    // Which figure you are yourself, in this browser
    role() {
      try { return localStorage.getItem(KEY); } catch { return null; }
    },
    setRole(id) {
      try { if (id) localStorage.setItem(KEY, id); else localStorage.removeItem(KEY); } catch { /* no storage */ }
    },
    // Without the server everybody just looks the way he always did
    async load() {
      try {
        const answer = await fetch(`${SERVER}/figuren`);
        const { figuren } = await answer.json();
        for (const id of Object.keys(NAMES)) if (figuren[id]) known.set(id, Avatar.clean(figuren[id]));
      } catch {
        // Offline
      }
      return [...known.keys()];
    },
  };
})();
