// The shop on /winkel. What is for sale is in js/koopwaar.js. You see everything on your own avatar before you buy it, and what
// you buy you can put on right away: that changes the avatar you are wearing now, just like the fitting room does.
// /winkel#hoed-kroon opens the shop with that one chosen.
(function () {
  const $ = (id) => document.getElementById(id);
  const both = ([nl, en]) => `<span lang="nl">${nl}</span><span lang="en">${en}</span>`;
  const { GOODS } = Koopwaar;
  const { TIMES, FEET } = Bewegen;
  const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MARGIN = 80; // the same as in js/avatar-editor.js: .stage-avatar in avatar.css counts on it
  const canvas = $('shop-avatar');
  const SCALE = 3;
  canvas.width = (Avatar.WIDTH + MARGIN * 2) * SCALE;
  canvas.height = (Avatar.HEIGHT + MARGIN * 2) * SCALE;

  let avatar = Avatar.load(); // the one he is wearing
  let chosen = GOODS.find(({ id }) => id === location.hash.slice(1)) || GOODS[0];
  let start = 0;
  const coin = '<img src="/assets/Icons/miebux.png" alt="Miebux" width="16" height="16">';
  const isWorn = ({ kind, item }) => (kind === 'hat' ? avatar.hat === item : avatar.moves[kind] === item);

  // The avatar with this on
  function wearing({ kind, item }) {
    const one = structuredClone(avatar);
    if (kind === 'hat') one.hat = item;
    else one.moves[kind] = item;
    return one;
  }

  // ---------- the shelves ----------
  const buttons = new Map();
  function fill() {
    for (const good of GOODS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.good = good.id;
      let picture;
      if (good.kind === 'hat') picture = Koopwaar.picture(good.item);
      else {
        picture = document.createElement('canvas');
        picture.width = picture.height = 144;
      }
      const name = document.createElement('span');
      name.innerHTML = both(good.name);
      const price = document.createElement('small');
      price.className = 'price';
      button.append(picture, name);
      if (good.kind !== 'hat') {
        const kind = document.createElement('small');
        kind.innerHTML = both(Bewegen.KINDS[good.kind]);
        button.append(kind);
      }
      button.append(price);
      button.addEventListener('click', () => {
        choose(good);
        history.replaceState(null, '', `#${good.id}`);
      });
      buttons.set(good, button);
      $(good.kind === 'hat' ? 'shop-hats' : 'shop-moves').append(button);
    }
  }

  function choose(good) {
    chosen = good;
    start = performance.now();
    tell('');
    show();
  }

  // ---------- the one you chose, and the button ----------
  function show() {
    const money = window.Miebux?.balance() ?? 0;
    for (const [good, button] of buttons) {
      button.setAttribute('aria-pressed', good === chosen);
      const isMine = Koopwaar.has(good);
      button.classList.toggle('is-mine', isMine);
      button.querySelector('.price').innerHTML = isWorn(good) ? both(['Heb je aan', 'Wearing it']) : isMine ? both(['Van jou', 'Yours']) : `${coin} ${good.price}`;
    }
    $('shop-name').innerHTML = both(chosen.name);
    $('shop-text').innerHTML = both(chosen.text);
    const go = $('shop-go');
    const less = chosen.price - money;
    go.disabled = false;
    go.classList.toggle('gold', Koopwaar.has(chosen) || isWorn(chosen));
    if (isWorn(chosen)) go.innerHTML = chosen.kind === 'hat' ? both(['Afzetten', 'Take it off']) : both(['Weer gewoon', 'Back to normal']);
    else if (Koopwaar.has(chosen)) go.innerHTML = chosen.kind === 'hat' ? both(['Opzetten', 'Put it on']) : both(['Gebruiken', 'Use it']);
    else {
      go.disabled = less > 0;
      go.innerHTML = less > 0 ? both([`Nog ${less} te weinig`, `${less} short`]) : `${both(['Kopen', 'Buy'])} ${coin} ${chosen.price}`;
    }
    $('shop-money').innerHTML = `${coin} ${money}`;
    $('shop-earn').hidden = less <= 0 || Koopwaar.has(chosen);
  }
  const tell = (html, isBad = false) => {
    $('shop-status').innerHTML = html;
    $('shop-status').classList.toggle('bad', isBad);
  };

  $('shop-go').addEventListener('click', () => {
    if (!isWorn(chosen) && !Koopwaar.has(chosen)) {
      if (!Koopwaar.buy(chosen)) return show();
      window.Eggs?.unlock('klant');
      if (!isStill) {
        canvas.classList.remove('hop');
        void canvas.offsetWidth;
        canvas.classList.add('hop');
      }
      tell(both(chosen.kind === 'hat' ? ['Gekocht! Hij ligt ook in het pashokje.', 'Bought! It is in the fitting room too.'] : ['Gekocht! Hij staat ook in het pashokje.', 'Bought! It is in the fitting room too.']));
      return show();
    }
    const all = Avatar.loadAll(); // it can be changed in another tab
    avatar = all.list[all.active];
    const isOff = isWorn(chosen);
    if (chosen.kind === 'hat') {
      if (isOff) delete avatar.hat;
      else avatar.hat = chosen.item;
    } else avatar.moves[chosen.kind] = isOff ? Avatar.MOVES[chosen.kind][0].id : chosen.item;
    if (!Avatar.saveAll(all)) tell(both(['Kon je avatar niet bewaren in deze browser (privémodus?).', 'Could not save your avatar in this browser (private mode?).']), true);
    else tell(isOff ? both(['Gedaan. Hij blijft van jou.', 'Done. It is still yours.']) : both(['Staat je goed.', 'Looks good on you.']));
    show();
  });

  // ---------- everything moves ----------
  let isSeen = true;
  new IntersectionObserver(([entry]) => { isSeen = entry.isIntersecting; }).observe($('shop-moves'));
  let last = 0;
  let isBusy = false;
  async function frame(time) {
    requestAnimationFrame(frame);
    if (isBusy || time - last < 33) return;
    last = time;
    isBusy = true;
    try {
      const kind = chosen.kind === 'hat' ? 'idle' : chosen.kind;
      const [length, rest] = TIMES[kind];
      const seconds = isStill ? length * 0.3 : Math.max(0, time - start) / 1000;
      const at = Avatar.LOOPS.includes(kind) ? seconds : seconds % (length + rest);
      const one = wearing(chosen);
      Avatar.lamp(chosen.item === 'vuurtoren' ? isStill || seconds % 7 < 4 : null); // you want to see what you buy, on and off
      const zoom = chosen.kind === 'hat' ? (one.moves.idle === 'rustig' ? 1 : 0.74) : kind === 'walk' ? 0.8 : kind === 'idle' || kind === 'jump' ? 0.66 : 0.55;
      Bewegen.paint(canvas, await Avatar.layers(one), Bewegen.pose(one, kind, at), SCALE, zoom, canvas.width / 2, (MARGIN + FEET) * SCALE);
      if (!isSeen) return;
      const parts = await Avatar.layers(avatar);
      for (const [good, button] of buttons) {
        if (good.kind === 'hat') continue;
        const [long, wait] = TIMES[good.kind];
        const now = isStill ? long * 0.3 : (time / 1000) % (Avatar.LOOPS.includes(good.kind) ? long * 2 : long + wait);
        Bewegen.paint(button.firstChild, parts, Bewegen.pose(wearing(good), good.kind, now), good.kind === 'jump' || good.kind === 'attack' ? 0.38 : 0.43, 1, 72, 134);
      }
    } finally {
      isBusy = false;
    }
  }

  addEventListener('miebux', show);
  addEventListener('storage', (event) => {
    if (event.key !== Avatar.KEY && event.key !== Avatar.KEY_ALL) return;
    avatar = Avatar.load();
    show();
  });
  addEventListener('hashchange', () => {
    const good = GOODS.find(({ id }) => id === location.hash.slice(1));
    if (good) choose(good);
  });

  fill();
  show();
  requestAnimationFrame(frame);
})();
