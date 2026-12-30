// Things to use again in another game: a tree, an enemy, or a whole trap with its wires. As a file that is a .mgasset
// (js/spel-bestand.js), and in this browser they are the group "My things" in the editor (SpelBewaar.things).
//
// A thing is a very small game: only the blocks, the wires between them, and the pictures and sounds they use. So Blokken.read()
// makes it safe, and an old one keeps working just like an old game.
//
//   SpelSpullen.make(game, ids, name)   cuts these blocks out of a game, gives a thing
//   SpelSpullen.around(game, ids)       these blocks and everything that is tied to them with a wire
//   SpelSpullen.fit(game, thing)        { blocks, wires, pics, songs }: the thing with numbers that are free in this game, and the
//                                       pictures and sounds of the game with those of the thing. Throws 'pic' or 'song' when it is full
//   SpelSpullen.size(thing), SpelSpullen.id(thing)
window.SpelSpullen = (() => {
  const used = (blocks, kind) => { const all = new Set(); for (const b of blocks) Blokken.mapKind(b, kind, (value) => { all.add(value); return value; }); return all; }; // also in the steps of a film
  const hasRoute = (b) => b.act === 'path' || b.type === 'racer';
  const size = ({ blocks }) => ({ w: Math.max(...blocks.map((b) => b.x + b.w)), h: Math.max(...blocks.map((b) => b.y + b.h)) });

  function around(game, ids) {
    const all = new Set(ids);
    for (let before = -1; before !== all.size;) {
      before = all.size;
      for (const [from, to] of game.wires) if (all.has(from) || all.has(to)) all.add(from).add(to);
      for (const one of used(game.blocks.filter((b) => all.has(b.id)), 'who')) if (one > 0) all.add(one); // who plays in a film
    }
    return all;
  }

  function make(game, ids, name) {
    const mine = game.blocks.filter((b) => ids.has(b.id));
    const routes = new Set(mine.filter(hasRoute).map((b) => b.route)); // who walks a route takes it along
    const blocks = game.blocks.filter((b) => b.type !== 'start' && (ids.has(b.id) || (b.type === 'path' && routes.has(b.route))));
    if (!blocks.length) return null;
    const [left, top] = [Math.min(...blocks.map((b) => b.x)), Math.min(...blocks.map((b) => b.y))];
    const [pics, songs] = [used(blocks, 'pic'), used(blocks, 'song')];
    const moved = blocks.map((b) => Blokken.shift(b, -left, -top));
    return Blokken.clean({ name, control: game.control, ...size({ blocks: moved }), blocks: moved, wires: game.wires, pics: game.pics.filter((one) => pics.has(one.id)), songs: game.songs.filter((one) => songs.has(one.id)) });
  }

  const bare = (one) => JSON.stringify({ ...one, id: 0 });
  function fit(game, thing) {
    // The same picture is not put in twice
    const join = (kind, old, extra, most) => {
      const wanted = used(thing.blocks, kind);
      const all = [...old];
      const names = new Map();
      for (const one of extra.filter(({ id }) => wanted.has(id))) {
        let same = all.find((other) => bare(other) === bare(one));
        if (!same) {
          if (all.length >= most || (one.wide && all.filter(({ wide }) => wide).length >= Plaatjes.MAX.wide)) throw new Error(kind);
          same = { ...one, id: Math.max(0, ...all.map(({ id }) => id)) + 1 };
          all.push(same);
        }
        names.set(one.id, same.id);
      }
      return { all, names };
    };
    const pics = join('pic', game.pics, thing.pics, Plaatjes.MAX.pics);
    const songs = join('song', game.songs, thing.songs, Muziek.MAX.songs);
    // A route or a pair of portals that is there already gets another number, or an enemy would walk to the other side of the game
    const free = (key, isMine) => {
      const taken = new Set(game.blocks.filter(isMine).map((b) => b[key]));
      const own = new Set(thing.blocks.filter(isMine).map((b) => b[key]));
      const names = new Map();
      for (const one of own) {
        const next = !taken.has(one) ? one : [1, 2, 3, 4, 5, 6, 7, 8, 9].find((n) => !taken.has(n) && !own.has(n)) ?? one;
        taken.add(next);
        names.set(one, next);
      }
      return names;
    };
    const routes = free('route', (b) => b.type === 'path');
    const pairs = free('pair', (b) => b.type === 'portal');
    const blocks = thing.blocks.map((b) => {
      const rename = (names) => (value) => (value > 0 ? names.get(value) ?? 0 : value);
      const next = Blokken.mapKind(Blokken.mapKind(b, 'pic', rename(pics.names)), 'song', rename(songs.names));
      if ('route' in b) next.route = routes.get(b.route) ?? b.route;
      if (b.type === 'portal') next.pair = pairs.get(b.pair);
      return next;
    });
    return { blocks, wires: thing.wires, pics: pics.all, songs: songs.all };
  }

  // The same thing has the same id, so opening a file twice does not give two of them
  const id = ({ blocks, wires, pics, songs }) => AvatarBestand.checksum(new TextEncoder().encode(JSON.stringify([blocks, wires, pics, songs]))).toString(36);

  return { make, around, fit, size, id };
})();
