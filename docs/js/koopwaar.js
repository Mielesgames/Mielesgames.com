// What is for sale on /winkel, and who has it already. The hats and moves themselves are in js/avatar.js. The fitting room
// (js/avatar-editor.js) and the drawing tool (js/tekenen.js) use this too: what you did not buy is not there.
// What you earn with an achievement is never for sale. Who wears something already keeps it.
//
//   Koopwaar.GOODS                       [{id, kind, item, name, price, text}], kind: 'hat' or a kind of Avatar.MOVES
//   Koopwaar.isLocked('hat', 'kroon')    for sale, and not bought yet
//   Koopwaar.find('hat', 'kroon'), .buy(good), .picture('kroon')
//   Koopwaar.lend(avatar)                the same avatar, perhaps with something you bought: for the people on the street
window.Koopwaar = (() => {
  // [kind, item, price, [Dutch, English]]
  const LIST = [
    ['hat', 'feest', 60, ['Het elastiekje zit er niet bij. Dat is maar beter ook.', 'The elastic is not included. That is for the best.']],
    ['hat', 'vergiet', 80, ['Goed voor pasta. Slecht voor regen.', 'Good for pasta. Bad for rain.']],
    ['hat', 'kok', 100, ['Je kunt nog steeds niet koken, maar nu ziet niemand het.', 'You still cannot cook, but now nobody can tell.']],
    ['hat', 'propeller', 120, ['Vliegt niet. We hebben het geprobeerd. Van het dak.', 'Does not fly. We tried. From the roof.']],
    ['hat', 'stro', 150, ['Past goed bij de zee, vlees en grote dromen.', 'Goes well with the sea, meat and big dreams.']],
    ['hat', 'cowboy', 150, ['Paard niet inbegrepen. Vraag Boer Harm naar de trekker.', 'Horse not included. Ask Farmer Harm about the tractor.']],
    ['hat', 'hoog', 200, ['Er zat een konijn in. Dat wilde hier blijven.', 'There was a rabbit in it. It wanted to stay here.']],
    ['hat', 'piraat', 250, ['Voor wie een site met koekjes vindt en denkt: van mij.', 'For anybody who finds a site with cookies and thinks: mine.']],
    ['hat', 'wormpje', 300, ['Nog een wormpje. Deze doet niks. Hij is er gewoon.', 'One more worm. This one does nothing. It is just there.']],
    ['hat', 'kroon', 750, ['Je bent nergens de baas van. Maar het staat goed.', 'You are not in charge of anything. But it looks good.']],
    ['idle', 'hoelahoep', 100, ['De hoepel is onzichtbaar. Daarom valt hij ook nooit.', 'The hoop is invisible. That is why it never drops.']],
    ['idle', 'spierballen', 120, ['Links een spierbal. Rechts ook een. Dat waren ze.', 'A muscle on the left. One on the right. That was all of them.']],
    ['walk', 'waggelen', 120, ['Zo loopt een eend die te laat is.', 'This is how a duck walks when it is late.']],
    ['walk', 'robot', 150, ['Piep. Dit is een mens. Boep.', 'Beep. This is a human. Boop.']],
    ['jump', 'schroef', 120, ['Rechtsom is vast. Linksom is los.', 'Righty tighty. Lefty loosey.']],
    ['fly', 'luieren', 150, ['Vliegen, maar dan met je benen omhoog.', 'Flying, but with your feet up.']],
    ['swim', 'haai', 150, ['Iedereen gaat ineens uit het water. Vreemd.', 'Everybody is suddenly leaving the water. Strange.']],
    ['attack', 'windmolen', 150, ['Mikken is voor mensen met een plan.', 'Aiming is for people with a plan.']],
    ['win', 'worm', 150, ['Goedgekeurd door echte wormpjes.', 'Approved by real worms.']],
    ['win', 'breakdance', 200, ['Draait op je hoofd. Hoed op eigen risico.', 'Spins on your head. Wear a hat at your own risk.']],
    ['death', 'klif', 150, ['Zolang je niet naar beneden kijkt, gaat het goed.', 'As long as you do not look down, you are fine.']],
  ];
  const of = (kind, item) => (kind === 'hat' ? Avatar.HATS[item] : Avatar.MOVES[kind].find((move) => move.id === item));
  const GOODS = LIST.map(([kind, item, price, text]) => ({ id: `${kind === 'hat' ? 'hoed' : kind}-${item}`, kind, item, price, text, name: of(kind, item).name }));

  // js/eggs.js loads js/miebux.js a bit later than this
  function has(good) {
    if (window.Miebux) return window.Miebux.has(good.id);
    try {
      return Object.hasOwn(JSON.parse(localStorage.getItem('miebux'))?.bought || {}, good.id);
    } catch {
      return false;
    }
  }
  const find = (kind, item) => GOODS.find((good) => good.kind === kind && good.item === item);
  function isLocked(kind, item) {
    const good = find(kind, item);
    return Boolean(good) && !has(good);
  }
  const buy = (good) => Boolean(window.Miebux?.buy(good.id, good.price));

  // The people on the street use what the visitor bought too, not all of them and not everything
  const LEND = 0.35; // the chance of a hat, and of every kind of move
  function lend(avatar) {
    const mine = GOODS.filter(has);
    const out = { ...avatar, moves: { ...avatar.moves } };
    for (const kind of new Set(mine.map((good) => good.kind))) {
      if (Math.random() > LEND || (kind === 'hat' && out.hat)) continue;
      const some = mine.filter((good) => good.kind === kind);
      const { item } = some[Math.floor(Math.random() * some.length)];
      if (kind === 'hat') out.hat = item;
      else out.moves[kind] = item;
    }
    return out;
  }

  // A hat in a square of 96, whatever its size
  function picture(hat) {
    const big = document.createElement('canvas');
    big.width = big.height = 200;
    const ctx = big.getContext('2d', { willReadFrequently: true });
    ctx.translate(50, 60);
    Avatar.HATS[hat].draw(ctx);
    const { data } = ctx.getImageData(0, 0, 200, 200);
    let [left, top, right, bottom] = [200, 200, 0, 0];
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 20) continue;
      const [x, y] = [((i - 3) / 4) % 200, Math.floor((i - 3) / 800)];
      [left, top, right, bottom] = [Math.min(left, x), Math.min(top, y), Math.max(right, x + 1), Math.max(bottom, y + 1)];
    }
    const small = document.createElement('canvas');
    small.width = small.height = 96;
    const target = small.getContext('2d');
    const scale = Math.min(0.9, 90 / (right - left), 90 / (bottom - top));
    target.translate(48, 48);
    target.scale(scale, scale);
    target.translate(50 - (left + right) / 2, 60 - (top + bottom) / 2);
    Avatar.HATS[hat].draw(target); // again and not the big picture smaller: that stays sharp
    return small;
  }

  return { GOODS, find, has, isLocked, buy, lend, picture };
})();
