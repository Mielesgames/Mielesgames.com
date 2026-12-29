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
    ['hat', 'krant', 30, ['Het nieuws van gisteren. Op je hoofd is het weer vers.', 'Yesterday\'s news. On your head it is fresh again.']],
    ['hat', 'feest', 60, ['Het elastiekje zit er niet bij. Dat is maar beter ook.', 'The elastic is not included. That is for the best.']],
    ['hat', 'muts', 70, ['De pompon denkt mee. Hij heeft ook geen idee.', 'The bobble helps you think. It has no idea either.']],
    ['hat', 'vergiet', 80, ['Goed voor pasta. Slecht voor regen.', 'Good for pasta. Bad for rain.']],
    ['hat', 'baret', 90, ['Ineens heb je een mening over schilderijen.', 'Suddenly you have opinions about paintings.']],
    ['hat', 'pannenkoek', 90, ['Met boter en stroop. Je kussen gaat dit merken.', 'With butter and syrup. Your pillow will notice.']],
    ['hat', 'lampenkap', 100, ['Voor wie een helder idee heeft. Of er een zoekt.', 'For anybody with a bright idea. Or looking for one.']],
    ['hat', 'pylon', 110, ['Iedereen loopt netjes om je heen.', 'Everybody walks around you very politely.']],
    ['hat', 'antennes', 110, ['Ontvangt drie zenders en één koelkast.', 'Picks up three channels and one fridge.']],
    ['hat', 'kok', 100, ['Je kunt nog steeds niet koken, maar nu ziet niemand het.', 'You still cannot cook, but now nobody can tell.']],
    ['hat', 'propeller', 120, ['Vliegt niet. We hebben het geprobeerd. Van het dak. Je valt wel langzamer.', 'Does not fly. We tried. From the roof. You do fall more slowly.']],
    ['hat', 'cactus', 130, ['Eén keer per maand water geven. Nooit knuffelen.', 'Water once a month. Never hug.']],
    ['hat', 'helm', 130, ['Hier wordt gewerkt. Door wie, dat zoeken we uit.', 'Work in progress. We are finding out by whom.']],
    ['hat', 'koekje', 140, ['Gerit kijkt ernaar. Gerit kijkt er heel lang naar.', 'Gerit is looking at it. Gerit has been looking for a long time.']],
    ['hat', 'stro', 150, ['Past goed bij de zee, vlees en grote dromen.', 'Goes well with the sea, meat and big dreams.']],
    ['hat', 'cowboy', 150, ['Paard niet inbegrepen. Vraag Boer Harm naar de trekker.', 'Horse not included. Ask Farmer Harm about the tractor.']],
    ['hat', 'badeend', 180, ['Kwak. Luister naar de eend. De eend heeft gelijk.', 'Quack. Listen to the duck. The duck is right.']],
    ['hat', 'hoog', 200, ['Er zat een konijn in. Dat wilde hier blijven.', 'There was a rabbit in it. It wanted to stay here.']],
    ['hat', 'viking', 220, ['Met de hoorns kun je ook sokken drogen.', 'You can dry socks on the horns as well.']],
    ['hat', 'nest', 240, ['De vogel betaalt huur. In wormpjes. Soms is hij even weg.', 'The bird pays rent. In worms. Sometimes it is out for a bit.']],
    ['hat', 'piraat', 250, ['Voor wie een site met koekjes vindt en denkt: van mij.', 'For anybody who finds a site with cookies and thinks: mine.']],
    ['hat', 'wormpje', 300, ['Nog een wormpje. Deze heeft al een eigen huis.', 'One more worm. This one already owns a house.']],
    ['hat', 'vissenkom', 350, ['Hij heet Bob. Niet schudden, hij is net gevoerd.', 'His name is Bob. Do not shake, he was just fed.']],
    ['hat', 'ufo', 600, ['Hij wilde je meenemen, maar je was te zwaar.', 'It wanted to take you along, but you were too heavy.']],
    ['hat', 'vuurtoren', 700, ['Gaat vanzelf aan als het donker wordt. Schepen vinden jou nu altijd. Ook in de supermarkt.', 'Turns itself on when it gets dark. Ships will always find you now. In the supermarket too.']],
    ['hat', 'kroon', 750, ['Je bent nergens de baas van. Maar je glinstert wel.', 'You are not in charge of anything. But you do sparkle.']],
    ['idle', 'hoelahoep', 100, ['De hoepel is onzichtbaar. Daarom valt hij ook nooit.', 'The hoop is invisible. That is why it never drops.']],
    ['idle', 'spierballen', 120, ['Links een spierbal. Rechts ook een. Dat waren ze.', 'A muscle on the left. One on the right. That was all of them.']],
    ['idle', 'jongleren', 130, ['Met drie onzichtbare ballen. Of vier. Wie zal het zeggen.', 'With three invisible balls. Or four. Who can tell.']],
    ['idle', 'yoga', 120, ['Vind je rust. Verlies je evenwicht.', 'Find your calm. Lose your balance.']],
    ['idle', 'standbeeld', 160, ['Beweegt nooit. Behalve als zijn neus jeukt.', 'Never moves. Except when its nose itches.']],
    ['walk', 'waggelen', 120, ['Zo loopt een eend die te laat is.', 'This is how a duck walks when it is late.']],
    ['walk', 'sluipen', 130, ['Niemand ziet je. Iedereen ziet je sluipen.', 'Nobody sees you. Everybody sees you sneaking.']],
    ['walk', 'krab', 140, ['Knip knip. Uit de weg.', 'Snip snap. Out of the way.']],
    ['walk', 'robot', 150, ['Piep. Dit is een mens. Boep.', 'Beep. This is a human. Boop.']],
    ['walk', 'paard', 200, ['Hier is het paard dat bij de cowboyhoed hoorde.', 'Here is the horse that belonged to the cowboy hat.']],
    ['jump', 'kikker', 100, ['Kwaak. Hoger gaat het er niet van.', 'Ribbit. It does not make you jump higher.']],
    ['jump', 'schroef', 120, ['Rechtsom is vast. Linksom is los.', 'Righty tighty. Lefty loosey.']],
    ['jump', 'ballet', 150, ['Je broek hield het. Net.', 'Your trousers survived. Barely.']],
    ['fly', 'luieren', 150, ['Vliegen, maar dan met je benen omhoog.', 'Flying, but with your feet up.']],
    ['fly', 'kwal', 140, ['Geen botten, geen haast.', 'No bones, no hurry.']],
    ['swim', 'zeester', 120, ['Zwemt nergens heen. Dat is het hele idee.', 'Swims nowhere. That is the whole idea.']],
    ['swim', 'haai', 150, ['Iedereen gaat ineens uit het water. Vreemd.', 'Everybody is suddenly leaving the water. Strange.']],
    ['attack', 'windmolen', 150, ['Mikken is voor mensen met een plan.', 'Aiming is for people with a plan.']],
    ['attack', 'heupstoot', 130, ['Pardon. Mocht ik er even langs?', 'Excuse me. Could I just squeeze past?']],
    ['attack', 'karate', 180, ['De plank was al doormidden. Vertel het niet verder.', 'The plank was already broken. Do not tell anybody.']],
    ['win', 'kippendans', 120, ['Goedgekeurd door de kip van Boer Harm. Met tegenzin.', 'Approved by Farmer Harm\'s chicken. Reluctantly.']],
    ['win', 'buiging', 130, ['Voor een publiek van minstens één.', 'For an audience of at least one.']],
    ['win', 'worm', 150, ['Goedgekeurd door echte wormpjes.', 'Approved by real worms.']],
    ['win', 'breakdance', 200, ['Draait op je hoofd. Hoed op eigen risico.', 'Spins on your head. Wear a hat at your own risk.']],
    ['death', 'klif', 150, ['Zolang je niet naar beneden kijkt, gaat het goed.', 'As long as you do not look down, you are fine.']],
    ['death', 'smelten', 140, ['Je had in de schaduw moeten staan.', 'You should have stood in the shade.']],
    ['death', 'uitgetold', 160, ['Rondje, rondje, rondje, stoep.', 'Round, round, round, pavement.']],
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
    const small = document.createElement('canvas');
    small.width = small.height = 96;
    if (Avatar.HATS[hat].file) Avatar.hatReady(hat).then(() => fit(hat, small)); // a drawing has to load first
    else fit(hat, small);
    return small;
  }
  function fit(hat, small) {
    const big = document.createElement('canvas');
    big.width = big.height = 200;
    const ctx = big.getContext('2d', { willReadFrequently: true });
    ctx.translate(50, 60);
    Avatar.drawHat(ctx, hat);
    const { data } = ctx.getImageData(0, 0, 200, 200);
    let [left, top, right, bottom] = [200, 200, 0, 0];
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 20) continue;
      const [x, y] = [((i - 3) / 4) % 200, Math.floor((i - 3) / 800)];
      [left, top, right, bottom] = [Math.min(left, x), Math.min(top, y), Math.max(right, x + 1), Math.max(bottom, y + 1)];
    }
    const target = small.getContext('2d');
    const scale = Math.min(0.9, 90 / (right - left), 90 / (bottom - top));
    target.translate(48, 48);
    target.scale(scale, scale);
    target.translate(50 - (left + right) / 2, 60 - (top + bottom) / 2);
    Avatar.drawHat(target, hat); // again and not the big picture smaller: that stays sharp
  }

  return { GOODS, find, has, isLocked, buy, lend, picture };
})();
