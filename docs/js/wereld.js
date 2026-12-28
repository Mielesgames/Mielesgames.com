// The world around the homepage: scroll to the left for the farm and the harbour, to the right for the bakery, the garage
// and the doors. The .home in the middle is exactly as wide as the screen, and the street of js/home.js counts from its
// left edge. So a place in the land on the left is negative, and in the land on the right it is more than the width of .home.
//
//   Wereld.view()        what you see now: { left, right }, places on the street
//   Wereld.edges()       the ends of the world, the same way
//   Wereld.look(x)       brings a place to the middle of the screen. look(x, true) goes there smoothly
//   Wereld.follow(true)  the camera follows player 1: no dragging, no wheel, no arrows
//   Wereld.lock(true)    nobody scrolls now, js/stunts.js needs the middle. It says so too, with Wereld.notice()
//
// To add something: a line in LANDS, with a PNG in assets/Home (1 pixel there is 4 on the screen, 3 on a phone).
window.Wereld = (function () {
  const { both, unlock } = window.Eggs;
  const frame = document.querySelector('.world-frame');
  const world = document.querySelector('.world');
  const track = document.querySelector('.world-track');
  const home = document.querySelector('.home');
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // at: how far from the homepage it begins, in pixels of the PNG. up: above the street. lines: what you hear after a click. tree: its name in js/bomen.js
  const LANDS = {
    left: [
      { art: 'tree', at: 6, tree: 'Els', name: ['Boom', 'Tree'], does: 'shake' },
      { art: 'barn', at: 48, name: ['Schuur van Boer Harm', 'Farmer Harm\'s barn'], does: 'kip', lines: [['Tok.', 'Bawk.'], ['Tok tok TOK.', 'Bawk bawk BAWK.'], ['Er is hier geen kip. Tok.', 'There is no chicken in here. Bawk.'], ['Dicht. Wij broeden.', 'Closed. We are hatching.']] },
      { art: 'tractor', at: 146, name: ['Trekker', 'Tractor'], does: 'shake', lines: [['Prrt. Prrt prrt.', 'Prrt. Prrt prrt.'], ['Dubbel geparkeerd, maar met liefde.', 'Double-parked, but with love.'], ['Handen af. Groetjes, Harm.', 'Hands off. Regards, Harm.']] },
      { art: 'fence', at: 200, wide: 72 },
      // js/hokje.js
      { art: 'wc', at: 200, name: ['Wc-hokje', 'Toilet cubicle'], does: 'shake', lines: [['Eerst kloppen, alstublieft.', 'Please knock first.'], ['Het hartje is het raam.', 'The heart is the window.'], ['Vrij! Er is zelfs papier.', 'Free! There is even paper.']] },
      { art: 'tree', at: 236, tree: 'Eikelien', name: ['Boom', 'Tree'], does: 'shake' },
      { art: 'lighthouse', at: 282, name: ['Vuurtoren', 'Lighthouse'], does: 'light', lines: [['Klik.', 'Click.']] },
      { art: 'ship', at: 316, up: -2, name: ['Schip', 'Ship'], does: 'rock', lines: [['Land in zicht! O nee. Een website.', 'Land ahoy! Oh no. A website.'], ['Wie heeft al het vlees opgegeten?', 'Who ate all the meat?'], ['De kapitein slaapt op de boeg. Alweer.', 'The captain is asleep at the bow. Again.'], ['We zijn verdwaald. De navigator is boos.', 'We are lost. The navigator is angry.'], ['Speler 1 mag aan boord. De rest zwemt.', 'Player 1 can come aboard. Everybody else swims.']] },
      { art: 'sea', at: 308, wide: 144, front: true },
    ],
    right: [
      { art: 'tree', at: 4, tree: 'Berk-Jan', name: ['Boom', 'Tree'], does: 'shake' },
      { art: 'bakery', isEnglishToo: true, at: 46, name: ['Koekjeswinkel van Super Gerit', 'Super Gerit\'s biscuit shop'], does: 'shake', lines: [['Uitverkocht. Door mij.', 'Sold out. By me.'], ['Eén koekje per klant. Ik ben de klant.', 'One biscuit per customer. I am the customer.'], ['Bellen met je elleboog, graag.', 'Please ring with your elbow.'], ['Vandaag: koekjes. Morgen: kruimels.', 'Today: biscuits. Tomorrow: crumbs.']] },
      { art: 'garage', at: 146, name: ['Garage van Bart en Max', 'Garage of Bart and Max'], lines: [['Kan elk geluid laten verdwijnen. Ook de radio.', 'Can make any noise go away. The radio too.'], ['Er zijn schroeven over. Dat is gratis.', 'There are spare screws. Those are free.'], ['Morgen klaar. Dat zeiden we gisteren ook.', 'Ready tomorrow. We said that yesterday too.']] },
      { art: 'car', at: 158, up: -3, name: ['Auto', 'Car'], does: 'shake', lines: [['Ur ur ur ur ur.', 'Ur ur ur ur ur.'], ['Ur. Ur... pfff.', 'Ur. Ur... pfff.'], ['Toet!', 'Honk!']] },
      { art: 'tree', at: 250, tree: 'Linde', name: ['Boom', 'Tree'], does: 'shake' },
      { art: 'door-99', at: 296, name: ['Deur 99', 'Door 99'], does: 'shake', lines: [['Op slot. Zoek de sleutel.', 'Locked. Find the key.'], ['Nog steeds op slot. Er zitten koekkruimels in het slot.', 'Still locked. There are biscuit crumbs in the lock.']] },
      { art: 'door-100', at: 328, name: ['Deur 100', 'Door 100'], does: 'shake', lines: [['Dit was de laatste. Dachten we.', 'This was the last one. We thought.'], ['Iemand houdt hem dicht. Van binnen.', 'Somebody is holding it shut. From the inside.']] },
      { art: 'door-101', at: 360, name: ['Deur 101', 'Door 101'], does: 'shake', lines: [['Klop klop.', 'Knock knock.'], ['Geen idee waar deze heen gaat. Er zit geen muur achter.', 'No idea where this one goes. There is no wall behind it.']] },
      { art: 'end', at: 394, name: ['Terug naar het midden', 'Back to the middle'], does: 'back', lines: [['Einde van het internet. Omkeren a.u.b.', 'End of the internet. Please turn around.']] },
    ],
  };
  const LAND = 452; // how wide a land is, in pixels of the PNG

  const pixel = () => (innerWidth > 700 ? 4 : 3);
  const middle = () => home.offsetLeft - world.offsetLeft;
  const view = () => ({ left: world.scrollLeft - middle(), right: world.scrollLeft - middle() + world.clientWidth });
  const edges = () => ({ left: -LAND * pixel(), right: home.clientWidth + LAND * pixel() });

  // ---------- what stands there ----------
  const said = new Map();
  let isLightMine = false;
  const SHUT = [['Gesloten. De koekjes slapen.', 'Closed. The biscuits are asleep.'], ['Om zeven uur weer open. Of als Gerit wakker is.', 'Open again at seven. Or when Gerit is awake.'], ['Er ligt een kruimel onder de deur. Die is voor de nacht.', 'There is a crumb under the door. That one is for the night.']];
  function words(el, line) {
    el.querySelector('p')?.remove();
    const text = document.createElement('p');
    text.innerHTML = both(line);
    el.append(text);
    clearTimeout(el.timer);
    el.timer = setTimeout(() => text.remove(), 2600);
  }
  function speak(thing, el) {
    const number = said.get(thing) ?? 0;
    said.set(thing, number + 1);
    dispatchEvent(new CustomEvent('ding', { detail: el })); // js/opkijken.js
    const lines = window.Dagdeel?.isShut(thing.art) ? SHUT : thing.lines;
    words(el, thing.tree ? window.Bomen.line(thing.tree) : lines[number % lines.length]);
    const does = thing.does;
    if (does === 'back') setTimeout(center, 900);
    if (does === 'light') {
      isLightMine = true;
      const isOn = el.classList.toggle('is-on');
      dispatchEvent(new CustomEvent('vuurtoren', { detail: isOn })); // js/zee.js
    }
    if (does !== 'light' && does) {
      el.classList.remove(`does-${does}`);
      void el.offsetWidth; // so it starts again
      el.classList.add(`does-${does}`);
    }
  }

  for (const side of ['left', 'right']) {
    const land = document.createElement('div');
    land.className = `land land-${side}`;
    for (const thing of LANDS[side]) {
      const el = document.createElement('div');
      el.className = `thing thing-${thing.art}${thing.front ? ' thing-front' : ''}`;
      el.dataset.art = thing.art;
      el.style.setProperty('--at', thing.at);
      el.style.setProperty('--up', thing.up || 0);
      if (thing.wide) { // repeats
        el.style.width = `calc(${thing.wide} * var(--pixel))`;
      } else {
        const image = (name, lang = '') => `<img${lang} src="/assets/Home/${name}.png" alt="" draggable="false">`;
        const picture = thing.isEnglishToo ? image(thing.art, ' lang="nl"') + image(`${thing.art}-en`, ' lang="en"') : image(thing.art); // text in the picture
        el.innerHTML = thing.name ? `<button type="button"><span class="thing-name">${both(thing.name)}</span>${picture}</button>` : picture;
        el.querySelector('button')?.addEventListener('click', () => speak(thing, el));
      }
      if (thing.art === 'bakery') el.querySelector('button').insertAdjacentHTML('beforeend', `<span class="thing-shut" aria-hidden="true">${both(['Dicht', 'Closed'])}</span>`);
      if (thing.tree) window.Bomen.dress(thing.tree, el);
      land.append(el);
    }
    if (side === 'left') track.prepend(land);
    else track.append(land);
  }

  // Opening hours: js/dagdeel.js. The lighthouse goes on by itself when it is dark, until you touched the switch
  function hours() {
    if (!isLightMine) track.querySelector('.thing-lighthouse').classList.toggle('is-on', ['avond', 'nacht'].includes(window.Dagdeel?.part()));
    for (const el of track.querySelectorAll('.thing')) el.classList.toggle('is-shut', Boolean(window.Dagdeel?.isShut(el.dataset.art)));
  }
  hours();
  addEventListener('dagdeel', hours);

  // ---------- scrolling ----------
  let isLocked = false;
  let isFollowing = false; // the camera is with player 1
  const seen = new Set(); // the ends of the world

  function center(isDirect) {
    world.scrollTo({ left: middle(), behavior: isDirect === true || isCalm ? 'instant' : 'smooth' });
  }
  // Why the camera moves by itself, or why you cannot scroll. Goes away after a few seconds
  let note = null;
  let noteTimer;
  function notice(line = ['Verborgen event! Je kunt zo weer verder kijken.', 'Hidden event! You can look around again in a moment.']) {
    if (!note) {
      note = document.createElement('p');
      note.className = 'world-notice';
      note.setAttribute('role', 'status');
      frame.append(note);
    }
    note.innerHTML = both(line);
    void note.offsetWidth; // the first time it fades in as well
    note.classList.add('is-on');
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => note.classList.remove('is-on'), 5000);
  }
  function look(x, isSmooth) {
    world.scrollTo({ left: middle() + x - world.clientWidth / 2, behavior: isSmooth && !isCalm ? 'smooth' : 'instant' });
  }

  function button(side, name) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = `world-arrow world-${side}`;
    el.innerHTML = `<span class="thing-name">${both(name)}</span>`;
    el.addEventListener('click', () => world.scrollBy({ left: (side === 'left' ? -0.7 : 0.7) * world.clientWidth, behavior: isCalm ? 'instant' : 'smooth' }));
    frame.append(el);
    return el;
  }
  const arrows = { left: button('left', ['Naar links', 'To the left']), right: button('right', ['Naar rechts', 'To the right']) };

  function update() {
    const most = world.scrollWidth - world.clientWidth;
    const place = world.scrollLeft;
    arrows.left.disabled = place < 4;
    arrows.right.disabled = place > most - 4;
    world.style.setProperty('--sky', `${Math.round(place - middle())}px`);
    // The city far away moves slower
    if (!isCalm) world.style.setProperty('--pan', `${((middle() - place) * 0.3).toFixed(1)}px`);
    if (place < 4) seen.add('left');
    if (place > most - 4) seen.add('right');
    if (seen.size === 2) unlock('wereldreis');
  }
  world.addEventListener('scroll', update, { passive: true });

  // Another size of the screen: keep looking at the same place
  let last = 0;
  let kept = 0;
  let isFirst = true;
  new ResizeObserver(() => {
    if (isFirst) center(true);
    else if (last !== home.clientWidth) world.scrollLeft = middle() + Math.max(edges().left, Math.min(edges().right - home.clientWidth, kept));
    isFirst = false;
    last = home.clientWidth;
    update();
  }).observe(home);
  world.addEventListener('scroll', () => { kept = view().left; }, { passive: true });
  center(true); // before you see anything
  update();

  // The wheel scrolls the page. When there is nothing to scroll there it goes sideways
  world.addEventListener('wheel', (event) => {
    if (isLocked && !event.ctrlKey) notice(); // he wants to look somewhere else
    if (event.ctrlKey || isLocked || isFollowing) return;
    const page = document.documentElement;
    if (event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return; // the browser does this one itself
    if (page.scrollHeight > page.clientHeight + 1) return;
    event.preventDefault();
    world.scrollLeft += event.deltaY * (event.deltaMode === 1 ? 32 : 1);
  }, { passive: false });

  // Dragging with the mouse. A finger does it by itself
  let drag = null;
  world.addEventListener('pointerdown', (event) => {
    drag = event.pointerType === 'mouse' && event.button === 0 && !isLocked && !isFollowing ? { x: event.clientX, scroll: world.scrollLeft, isMoved: false } : null;
  });
  world.addEventListener('pointermove', (event) => {
    if (!drag || event.buttons !== 1) return;
    if (!drag.isMoved) {
      if (Math.abs(event.clientX - drag.x) < 6) return;
      drag.isMoved = true;
      world.setPointerCapture(event.pointerId);
      world.classList.add('is-dragging');
    }
    world.scrollLeft = drag.scroll + drag.x - event.clientX;
  });
  world.addEventListener('lostpointercapture', () => world.classList.remove('is-dragging'));
  world.addEventListener('dragstart', (event) => event.preventDefault());
  // A click at the end of dragging is not a click
  world.addEventListener('click', (event) => {
    if (!drag?.isMoved || event.detail === 0) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);

  document.addEventListener('keydown', (event) => {
    const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (way && isLocked) notice();
    if (!way || isLocked || isFollowing || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.target.closest?.('input, textarea, select') || document.querySelector(':popover-open')) return;
    event.preventDefault();
    world.scrollBy({ left: way * (event.repeat ? 60 : 160), behavior: isCalm || event.repeat ? 'instant' : 'smooth' });
  });

  return {
    view,
    edges,
    look,
    words, // a thing says something
    center,
    notice,
    isCentered: () => Math.abs(world.scrollLeft - middle()) < 40,
    // js/speler.js: nobody drags or scrolls while he walks
    follow(on) {
      isFollowing = on;
      if (on) drag = null;
      world.classList.remove('is-dragging');
      world.classList.toggle('is-following', on);
    },
    lock(on) {
      isLocked = on;
      if (on) notice();
      else note?.classList.remove('is-on');
      world.classList.toggle('is-locked', on);
      for (const el of Object.values(arrows)) el.hidden = on;
    },
    // What js/speler.js can use when he stands in front of it
    near(x) {
      const here = home.getBoundingClientRect().left + x;
      const el = [...world.querySelectorAll('.thing:has(button)')].reverse().find((one) => { const box = one.getBoundingClientRect(); return here > box.left && here < box.right; });
      return el?.querySelector('button') || null;
    },
  };
})();
