// The games a visitor makes on /spel, kept in this browser (IndexedDB, because a big game does not fit well in localStorage).
//
//   await SpelBewaar.all()             [{ id, game, time }], the newest first
//   await SpelBewaar.get(id)
//   await SpelBewaar.put(id, game)
//   await SpelBewaar.remove(id)
//   SpelBewaar.things                  the same four, for the things of js/spel-spullen.js. They have their own database: the games stay as they are
//
// Everything that comes out has been through Blokken.read(), so an old game still works. They throw when the browser does not allow it.
window.SpelBewaar = (() => {
  function shelf(name) {
    let base = null;
    const open = () => (base ||= new Promise((resolve, reject) => {
      const ask = indexedDB.open(name, 1);
      ask.onupgradeneeded = () => ask.result.createObjectStore('games', { keyPath: 'id' });
      ask.onsuccess = () => resolve(ask.result);
      ask.onerror = () => { base = null; reject(ask.error); };
    }));
    async function run(mode, action) {
      const store = (await open()).transaction('games', mode);
      const ask = action(store.objectStore('games'));
      return new Promise((resolve, reject) => {
        store.oncomplete = () => resolve(ask.result);
        store.onerror = store.onabort = () => reject(store.error);
      });
    }
    const read = (one) => ({ ...one, game: Blokken.read(one.game) });
    // One that can not be read (made in a newer tab) stays where it is, and does not take the others with it
    const readable = (one) => { try { return [read(one)]; } catch { return []; } };
    return {
      all: async () => (await run('readonly', (store) => store.getAll())).flatMap(readable).sort((a, b) => b.time - a.time),
      get: async (id) => { const one = await run('readonly', (store) => store.get(id)); return one ? read(one) : null; },
      put: (id, game) => run('readwrite', (store) => store.put({ id, game, time: Date.now() })),
      remove: (id) => run('readwrite', (store) => store.delete(id)),
    };
  }
  return { ...shelf('mielesgames-spellen'), things: shelf('mielesgames-spullen') };
})();
