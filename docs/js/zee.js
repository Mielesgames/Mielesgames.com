// The sea: player 1 goes on board of the ship of js/wereld.js, turns the wheel and sails past three islands. These are rooms
// for js/binnen.js (see there what a thing can do), so another island is a line in ORDER and in ISLANDS. The wheel goes to the next
// one, unless you choose another course on the sea chart. From the harbour that can also be a round trip: right back home.
//
// There is a treasure. The letter on the palm island says where, the spade is on the ice island, and the mushroom island is
// in the fog until you have the letter. What you have is kept in this browser (key 'zee').
//
// Who switched off the lighthouse and comes home in the dark never ends up in the right place: ENDS. Sometimes he is back at the
// island that he came from, and otherwise the ship lies somewhere on land, until the light is on again or somebody sails it home.
// In the console: mieles.schip('dak') puts it there, and the next time in the dark it ends there too.
(function () {
  if (!window.Binnen) return;
  const { both, unlock, read, write } = window.Eggs;
  const KEY = 'zee';
  const SAIL = 7; // seconds from one island to the next
  const ORDER = ['haven', 'palm', 'ijs', 'paddo']; // and then back to the harbour
  const PLACES = {
    haven: { name: ['de haven', 'the harbour'], land: ['Thuis! Alles staat er nog.', 'Home! Everything is still there.'] },
    palm: { name: ['Kokoseiland', 'Coconut Island'], land: ['Land in zicht! Ik ruik kokos.', 'Land ahoy! I smell coconut.'] },
    ijs: { name: ['Glijeiland', 'Slippery Island'], land: ['Land in zicht! Het glimt.', 'Land ahoy! It is shiny.'] },
    paddo: { name: ['Springeiland', 'Bouncy Island'], land: ['Er komt een eiland uit de mist!', 'There is an island coming out of the fog!'] },
  };

  let found = read(KEY, []);
  if (!Array.isArray(found)) found = [];
  const has = (what) => found.includes(what);
  function find(what) {
    if (!has(what)) write(KEY, found = [...found, what]);
  }

  // Where the ship is, and where it is going
  const trip = { at: 'haven', to: null, time: 0, course: null }; // course: chosen on the sea chart
  // Where he can go, the next island first
  function courses() {
    const i = ORDER.indexOf(trip.at);
    return [...ORDER.slice(i + 1), ...ORDER.slice(0, i + 1)].filter((id) => (id !== 'paddo' || has('brief')) && (id !== trip.at || id === 'haven'));
  }
  const next = () => (courses().includes(trip.course) ? trip.course : courses()[0]);
  const isRound = () => trip.at === 'haven' && next() === 'haven';

  // ---------- the lighthouse is off ----------
  // on: what it lies on. side and beside: which land, and how far from the middle of that thing (in pixels of the PNG). sunk: how far
  // it sank in. isBack: behind what stands there. room: where the plank ends. out: the door where he comes back on the street
  const ENDS = {
    dak: {
      on: 'bakery', side: 'right', sunk: 9, tilt: -7, room: 'dak',
      lines: [['Er was water. Ik weet het zeker. Er was WATER.', 'There was water. I am sure of it. There was WATER.'], ['Hoe parkeer je een schip op een dak? Zo dus.', 'How do you park a ship on a roof? Like this.']],
    },
    barn: {
      on: 'barn', side: 'left', beside: 40, sunk: 999, tilt: 9, isBack: true, room: 'barn', out: 'barn',
      lines: [['Er zit een schip in de schuur. De kippen doen alsof het normaal is.', 'There is a ship in the barn. The chickens act as if this is normal.'], ['Sorry, Harm. Je wilde toch een raam?', 'Sorry, Harm. You did want a window, right?']],
    },
    wc: {
      on: 'wc', side: 'left', beside: 26, sunk: 6, tilt: 12, out: 'wc',
      lines: [['Ik stapte van een schip en kwam uit een WC.', 'I stepped off a ship and came out of a TOILET.'], ['Dit is niet de haven. Het ruikt er wel een beetje naar.', 'This is not the harbour. It does smell a bit like it.']],
    },
    wei: {
      on: 'tractor', side: 'left', beside: 34, sunk: 999, tilt: -10, isBack: true,
      lines: [['Gras. Een hek. Een trekker. Dit is geen haven.', 'Grass. A fence. A tractor. This is not a harbour.'], ['We zijn gewoon doorgevaren. Over het LAND.', 'We just kept sailing. Over LAND.']],
    },
  };
  const GAWK = [['Is dat een SCHIP?', 'Is that a SHIP?'], ['Dat mag daar niet liggen, hoor.', 'You cannot leave that there, you know.'], ['Heb jij je rijbewijs bij de kruimels gekocht?', 'Did you buy your licence with the crumbs?'], ['Iemand heeft de vuurtoren uitgezet. Ik noem geen namen.', 'Somebody switched off the lighthouse. I am not naming names.'], ['Is het vloed? Heb ik iets gemist?', 'Is it high tide? Did I miss something?']];
  let wreck = null; // a name in ENDS: that is where the ship lies now
  let asked = null; // the end that somebody asked for in the console
  let lastEnd = null;
  let wasLost = false; // back at the same island, never twice in a row
  let out = 'ship'; // the door where he comes out
  let isStunned = false; // people have not seen it yet
  const isLightOff = () => ['avond', 'nacht'].includes(window.Dagdeel?.part()) && !document.querySelector('.thing-lighthouse.is-on');
  const isBlind = () => trip.to === 'haven' && trip.isBlind;
  const ship = () => document.querySelector('.thing[data-art="ship"]');
  let berth = null; // its own place
  // Puts the ship somewhere. null: in the water, where it belongs
  function moor(kind) {
    const el = ship();
    if (!el) return;
    berth ??= { land: el.parentNode, before: el.nextSibling, at: el.style.getPropertyValue('--at'), up: el.style.getPropertyValue('--up') };
    wreck = kind;
    el.classList.toggle('is-gestrand', Boolean(kind));
    el.querySelector('.ship-bon')?.remove();
    if (!kind) {
      berth.land.insertBefore(el, berth.before);
      el.style.setProperty('--at', berth.at);
      el.style.setProperty('--up', berth.up);
      return;
    }
    const end = ENDS[kind];
    const under = document.querySelector(`.thing[data-art="${end.on}"]`);
    const land = document.querySelector(`.land-${end.side}`);
    const pixel = innerWidth > 700 ? 4 : 3;
    land.insertBefore(el, end.isBack ? land.firstChild : null);
    const at = Number(under.style.getPropertyValue('--at')) + (under.offsetWidth - el.offsetWidth) / 2 / pixel + (end.beside || 0);
    el.style.setProperty('--at', at.toFixed(1));
    el.style.setProperty('--up', Math.max(-3, Math.round(under.offsetHeight / pixel - end.sunk)));
    el.style.setProperty('--scheef', `${end.tilt}deg`);
    el.querySelector('button').insertAdjacentHTML('beforeend', `<span class="ship-bon" aria-hidden="true">${both(['Fout geparkeerd', 'Badly parked'])}</span>`);
  }
  // Home in the dark: where are we?
  function strand(api) {
    // First the ends that he has not seen yet
    const others = Object.keys(ENDS).filter((kind) => kind !== lastEnd);
    const seen = read('zee-gestrand', []);
    const fresh = others.filter((kind) => !seen.includes?.(kind));
    const kinds = fresh.length ? fresh : others;
    const isLost = !asked && !wasLost && trip.at !== 'haven' && Math.random() < 0.35;
    wasLost = isLost;
    Object.assign(trip, { at: isLost ? trip.at : 'haven', to: null, time: 0, isBlind: false });
    if (isLost) {
      head(api);
      const [nl, en] = PLACES[trip.at].name;
      return api.say(api.me, [`LAND! Eindelijk thuis! ...Wacht. Dit is ${nl}. Daar kwamen we vandaan.`, `LAND! Home at last! ...Wait. This is ${en}. That is where we came from.`], 4.5);
    }
    lastEnd = asked || kinds[Math.floor(Math.random() * kinds.length)];
    asked = null;
    if (!seen.includes?.(lastEnd)) write('zee-gestrand', [...(Array.isArray(seen) ? seen : []), lastEnd]);
    moor(lastEnd);
    out = ENDS[lastEnd].out || 'ship';
    trip.isFresh = isStunned = true; // the plank ends somewhere special, once
    head(api);
    api.el.classList.add('is-krak');
    setTimeout(() => api.el.classList.remove('is-krak'), 700);
    unlock('vuurtoren');
    api.say(api.me, ['KRRRAAAK! ...Dat klonk niet als een haven.', 'CRRRAAACK! ...That did not sound like a harbour.'], 3.4);
    api.lines.push(['Het is zo stil. Waar is het water?', 'It is so quiet. Where is the water?']);
  }
  const MUTTER = [
    [0.12, ['Waar is de vuurtoren? ...O ja. Die is uit.', 'Where is the lighthouse? ...Oh right. It is off.']],
    [0.42, ['Zzz... gewoon rechtdoor... of was het links...', 'Zzz... just straight on... or was it left...'], 'kapitein'],
    [0.7, ['Ik zie iets! Nee. Dat was mijn eigen hand.', 'I see something! No. That was my own hand.']],
  ];
  addEventListener('vuurtoren', ({ detail }) => {
    if (!detail || !wreck) return;
    setTimeout(() => {
      if (!wreck) return;
      moor(null);
      window.Wereld?.words(ship(), ['O, DAAR is de zee!', 'Oh, THERE is the sea!']);
    }, 1200);
  });
  // For js/speler.js: he walks off the ship. The door where he comes out, and what people say, once
  window.Zee = {
    get out() { return out; },
    gawk() { const lines = isStunned && wreck ? GAWK : null; isStunned = false; return lines; },
  };
  addEventListener('DOMContentLoaded', () => {
    if (window.mieles) window.mieles.schip = (kind) => {
      unlock('console');
      if (kind && !ENDS[kind]) return Object.keys(ENDS).join(', ');
      asked = kind || null;
      moor(asked);
      return kind ? '⛵🏠' : '⛵🌊';
    };
  });

  // ---------- drawings ----------
  const svg = (box, inside) => `<svg viewBox="0 0 ${box}" aria-hidden="true"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${inside}</g></svg>`;
  const palm = '<path fill="#a9683a" d="M88 236q-14-90 8-160h18q-16 80-2 160z"/><path fill="none" d="M88 200h22M86 166h20M88 132h20"/><g fill="#3f9b52"><path d="M104 76Q60 30 8 72q50-8 96 4zM104 76Q150 24 196 70q-48-6-92 6zM104 76Q70 60 34 120q40-34 70-44zM104 76q40-10 66 46-34-36-66-46zM104 76Q90 20 116 8q12 30-12 68z"/></g><g fill="#7a4a22"><circle cx="92" cy="86" r="9"/><circle cx="114" cy="90" r="9"/></g>';
  const mushroom = (cap) => svg('160 120', `<path fill="#fff3d6" d="M58 60h44l8 56H50z"/><path fill="${cap}" d="M6 66Q14 6 80 6t74 60q-74 18-148 0z"/><g fill="#fff" stroke="none"><circle cx="46" cy="40" r="10"/><circle cx="86" cy="26" r="9"/><circle cx="120" cy="46" r="11"/></g><path fill="none" stroke-width="5" d="M70 86v6M90 86v6"/><path fill="none" stroke-width="3" d="M74 100q6 5 12 0"/>`);
  const ART = {
    loopplank: svg('110 110', '<path fill="#a9683a" d="M4 96L96 60v16L12 108z"/><path fill="none" d="M34 86l4 12M62 74l4 12"/><path fill="none" stroke-width="6" d="M16 98V44M92 62V10"/><path fill="none" stroke="#e2b84a" stroke-width="5" d="M16 48Q60 56 92 14"/>'),
    boot: '<img src="/assets/Home/ship.png" alt="" draggable="false">',
    stuur: svg('120 150', '<path fill="#7a4a22" d="M46 90h28l8 56H38z"/><g class="zee-wiel"><path fill="none" stroke="#1d1336" stroke-width="12" d="M60 6v112M4 62h112M20 22l80 80M100 22l-80 80"/><path fill="none" stroke="#a9683a" stroke-width="5" d="M60 6v112M4 62h112M20 22l80 80M100 22l-80 80"/><circle cx="60" cy="62" r="34" fill="none" stroke-width="16"/><circle cx="60" cy="62" r="34" fill="none" stroke="#c98a4b" stroke-width="8"/><circle cx="60" cy="62" r="10" fill="#f4c95d"/></g>'),
    zeekaart: svg('110 130', '<path fill="#7a4a22" d="M49 76h12v50H49z"/><path fill="none" stroke-width="6" d="M34 126h42"/><path fill="#fff3d6" d="M6 12l32-6 34 8 32-8v68l-32 8-34-8-32 6z"/><path fill="none" stroke="#d9c79a" d="M38 8v64M72 16v62"/><g stroke-width="3"><path fill="#3f9b52" d="M16 26q10-8 16 2-2 10-12 8z"/><path fill="#cfe8fb" d="M48 30l8-12 8 14z"/><path fill="#d9484a" d="M78 40q8-14 18 0z"/></g><path fill="none" stroke="#5b7fe0" stroke-dasharray="5 7" d="M24 64q2-20 32-22t32 20"/><path fill="none" stroke="#d9484a" d="M82 58l10 10M92 58L82 68"/>'),
    mast: svg('300 420', '<path fill="#7a4a22" d="M142 20h16v396h-16z"/><path fill="#fff3d6" d="M30 60h240q22 90 0 180H30q22-90 0-180z"/><path fill="#d9484a" stroke="none" d="M71 62h38q14 88 0 176H71q14-88 0-176zM151 62h38q14 88 0 176h-38q14-88 0-176zM231 62h36q12 88 0 176h-36q14-88 0-176z"/><path fill="none" d="M30 60h240q22 90 0 180H30q22-90 0-180z"/><path fill="#7a4a22" d="M18 50h264v12H18zM18 238h264v12H18z"/>'),
    kanon: svg('150 90', '<path fill="#7a4a22" d="M16 56h78l12 20H8z"/><path fill="#3a3148" d="M22 24q-16 16 2 32l108 2V16z"/><path fill="#5c607a" d="M124 10h16v54h-16z"/><circle cx="34" cy="74" r="13" fill="#a9683a"/><circle cx="86" cy="74" r="13" fill="#a9683a"/>'),
    kapitein: svg('100 150', '<path fill="#a9683a" d="M14 56h72q12 44 0 90H14q-12-46 0-90z"/><path fill="none" stroke="#5c607a" stroke-width="7" d="M10 78h80M10 124h80"/><path fill="#1d1336" d="M8 52Q50 0 92 52q-42-12-84 0z"/><path fill="#f4c95d" stroke="none" d="M44 26h12v12H44z"/>'),
    palm: svg('204 240', palm),
    krab: svg('110 70', '<path fill="none" stroke-width="5" d="M28 52l-14 14M40 56l-8 12M82 52l14 14M70 56l8 12"/><path fill="#e0604a" d="M20 42q0-20 35-20t35 20-35 20-35-20z"/><path fill="#e0604a" d="M18 34Q0 26 6 6q8 10 14 2 6 14 4 24zM92 34q18-8 12-28-8 10-14 2-6 14-4 24z"/><path d="M44 24V12M66 24V12"/><circle cx="44" cy="10" r="5" fill="#fff"/><circle cx="66" cy="10" r="5" fill="#fff"/>'),
    fles: svg('90 50', '<path fill="#8fd6b4" d="M8 18q0-8 10-8h40l12 8h12v14H70l-12 8H18q-10 0-10-8z"/><path fill="#fff3d6" stroke-width="3" d="M20 18h30v14H20z"/><path fill="#a9683a" d="M80 16h8v18h-8z"/>'),
    zandkasteel: svg('140 110', '<path fill="#f3d79a" d="M4 106q66-18 132 0z"/><path fill="#f3d79a" d="M24 100V44h9v9h9v-9h9v9h9v-9h8v56zM74 100V62h9v8h9v-8h9v8h9v-8h8v38z"/><path fill="#b58a4a" d="M38 100V82q0-9 9-9t9 9v18z"/><path fill="none" d="M46 44V12"/><path fill="#d9484a" d="M46 12l24 8-24 9z"/><path fill="none" stroke="#b58a4a" d="M86 84h8M100 90h8M30 64h7"/>'),
    pinguin: svg('80 120', '<path fill="#2b2f4a" d="M40 6q28 0 30 54 0 48-30 48T10 60Q12 6 40 6z"/><path fill="#fff" d="M40 34q18 0 18 34 0 34-18 34T22 68q0-34 18-34z"/><path fill="#f4a02a" d="M32 36h16l-8 12zM20 106h16v8H16zM44 106h16l4 8H44z"/><circle cx="31" cy="26" r="4" fill="#fff"/><circle cx="49" cy="26" r="4" fill="#fff"/>'),
    iglo: svg('220 120', '<path fill="#e8f4ff" d="M6 116Q10 8 110 8t104 108z"/><path fill="none" stroke="#9cc4e4" d="M22 74h64M134 74h64M46 38h128M74 12v26M146 12v26M110 10v28M52 38v36M168 38v36"/><path fill="#1d1336" d="M78 116V88q0-26 32-26t32 26v28z"/>'),
    sneeuwpop: svg('110 160', '<circle cx="55" cy="118" r="38" fill="#fff"/><circle cx="55" cy="58" r="27" fill="#fff"/><path fill="none" stroke="#7a4a22" d="M20 104L2 84M90 104l18-22"/><path fill="#f4a02a" d="M55 58l26 6-26 5z"/><path fill="#3a3148" d="M28 32h54v8H28zM36 6h38v28H36z"/><path stroke-width="6" d="M45 52v1M65 52v1M55 106v1M55 124v1"/>'),
    schep: svg('70 150', '<path fill="none" stroke-width="13" d="M35 14v78"/><path fill="none" stroke="#a9683a" stroke-width="6" d="M35 14v78"/><path fill="#a9683a" d="M16 6h38v12H16z"/><path fill="#b9c4d8" d="M14 86h42v22q0 22-21 34-21-12-21-34z"/><path fill="#fff" d="M2 148q10-24 34-20 24-6 32 20z"/>'),
    paddorood: mushroom('#d9484a'),
    paddoblauw: mushroom('#5b7fe0'),
    slak: svg('120 80', '<path fill="#e8c983" d="M8 72q-4-14 10-14h60q14 0 16-26 14-6 14 10-2 30-24 30z"/><path fill="none" d="M96 32L90 14M106 32l6-18"/><circle cx="52" cy="40" r="28" fill="#c77dd6"/><path fill="none" d="M52 40q8-8 12 2t-10 12-20-8 6-26 26-6"/>'),
    kruis: svg('120 50', '<path fill="none" stroke-width="16" d="M24 12l72 28M96 12L24 40"/><path fill="none" stroke="#d9484a" stroke-width="9" d="M24 12l72 28M96 12L24 40"/>'),
    kist: svg('140 110', '<path fill="#a9683a" d="M10 50h120v54H10z"/><path fill="#c98a4b" d="M10 50Q12 10 40 10h60q28 0 30 40z"/><path fill="none" stroke="#f4c95d" stroke-width="7" d="M34 14v88M106 14v88"/><path fill="#f4c95d" d="M58 40h24v26H58z"/>'),
    miebux: '<img src="/assets/Icons/miebux.png" alt="" draggable="false">',
  };
  // What you see far away, and it comes closer
  const FAR = {
    haven: svg('200 160', '<path fill="#3f4663" d="M4 156q20-40 96-36t96 36z"/><path fill="#fff" d="M84 126l8-90h22l8 90z"/><path fill="#d9484a" d="M87 100l3-24h26l3 24zM88 36h30L103 14z"/><path fill="#ffe27a" d="M92 36h22v14H92z"/>'),
    palm: svg('200 160', '<path fill="#e8c983" d="M4 156q30-40 96-38t96 38z"/><path fill="#a9683a" d="M90 122q-8-40 4-70h12q-8 30 0 70z"/><path fill="#3f9b52" d="M100 54Q60 20 26 56q40-6 74-2zM100 54q40-36 74 0-40-6-74 0zM100 54q-30 0-46 36 24-24 46-36zM100 54q30 0 46 36-24-24-46-36z"/>'),
    ijs: svg('200 160', '<path fill="#cfe8fb" d="M4 156L50 70l24 28 34-80 38 76 18-20 32 82z"/><path fill="#fff" d="M91 58l17-40 19 38-12-6-8 10-8-8z"/>'),
    paddo: svg('200 160', '<path fill="#7fae5a" d="M4 156q30-36 96-34t96 34z"/><path fill="#fff3d6" d="M86 66h28l6 60H80z"/><path fill="#d9484a" d="M30 72q8-56 70-56t70 56q-70 16-140 0z"/><g fill="#fff" stroke="none"><circle cx="70" cy="46" r="8"/><circle cx="106" cy="34" r="8"/><circle cx="136" cy="54" r="8"/></g>'),
  };
  const VIS = svg('70 40', '<path fill="#7fb8e6" d="M6 20Q24 2 48 18L64 6v28L48 24Q24 40 6 20z"/><path fill="#fff" d="M26 14q6-14 22-12-6 8-8 14z"/><circle cx="16" cy="18" r="2"/>');

  // ---------- on board ----------
  const swimming = [];
  let letFish = 0;
  let caught = 0;
  function head(api) { // the sky, and what is at the horizon
    const where = trip.to || trip.at;
    api.el.dataset.lucht = where;
    api.el.classList.toggle('is-varend', Boolean(trip.to));
    const isDry = !trip.to && trip.at === 'haven' && Boolean(wreck);
    api.el.classList.toggle('is-blind', Boolean(isBlind()) || isDry);
    api.el.classList.toggle('is-droog', isDry); // no water
    api.el.querySelector('.zee-ver').innerHTML = isBlind() || isDry ? '' : FAR[where];
  }
  const plank = { art: 'loopplank', wide: 110, name: () => (trip.to ? ['Water', 'Water'] : trip.at === 'haven' && wreck ? ['Uitstappen. Waar dan ook', 'Get off. Wherever this is'] : ['Naar ' + PLACES[trip.at].name[0], 'To ' + PLACES[trip.at].name[1]]), to: (api) => {
    if (trip.to) return false;
    if (trip.at !== 'haven') return trip.at;
    if (!trip.isFresh) return null;
    if (!api) return ENDS[wreck].room || null; // js/bezoek.js only wants to know if the door is open
    trip.isFresh = false;
    api.lines.length = 0;
    api.lines.push(...ENDS[wreck].lines);
    return ENDS[wreck].room || null;
  }, no: ['Man overboord? Nee, dank je.', 'Man overboard? No, thank you.'] };
  function fly(dt, api) {
    for (const fish of [...swimming]) {
      fish.time += dt;
      fish.x -= 380 * dt;
      const up = fish.high * Math.sin(Math.min(Math.PI, fish.time * 1.05)) + 20;
      fish.el.style.transform = `translate(${fish.x.toFixed(1)}px, ${(-api.floor - up).toFixed(1)}px)`;
      const isCaught = Math.abs(fish.x - api.me.x) < 44 && Math.abs(up - api.me.lift - 110) < 100;
      const other = !isCaught && api.chickens.find((one) => Math.abs(fish.x - one.x) < 34 && Math.abs(up - 120) < 115);
      if (isCaught) {
        caught += 1;
        window.Miebux?.touch(fish.el, 'straat');
        api.say(api.me, [['Een vis in mijn gezicht!', 'A fish in my face!'], ['Hebbes! En weer terug, jij.', 'Got you! Back you go.'], [`Dat is vis nummer ${caught}.`, `That is fish number ${caught}.`]][Math.min(caught, 3) - 1], 1.6);
      } else if (other) {
        other.goal = other.x; // it has to think about this
        other.wait = 2;
        api.say(other, [['TOK! ...Vis?', 'BAWK! ...Fish?'], ['Tok. Mijn lunch komt aanvliegen.', 'Bawk. My lunch comes flying in.'], ['TOK! Wie gooit daar?!', 'BAWK! Who is throwing?!']][Math.floor(Math.random() * 3)], 1.8);
      }
      if (!isCaught && !other && fish.x > -60 && fish.time < 3.2) continue;
      fish.el.remove();
      swimming.splice(swimming.indexOf(fish), 1);
    }
  }
  const deck = {
    name: ['Aan boord', 'On board'],
    hello: () => (wreck && trip.at === 'haven' ? ['Weer aan boord. Ik mis alleen de zee.', 'Back on board. The only thing missing is the sea.'] : trip.at === 'haven' ? ['Een schip! Waar zit het stuur?', 'A ship! Where is the wheel?'] : ['Weer aan boord.', 'Back on board.']),
    isOutside: true,
    chickens: 1,
    exit: plank,
    things: [
      { art: 'mast', at: 0.48, wide: 270, isBehind: true },
      { art: 'kapitein', at: 0.24, wide: 90, name: ['De kapitein', 'The captain'], does: 'shake', lines: [['Zzz... links... nee, het andere links...', 'Zzz... left... no, the other left...'], ['Zzz... wie at mijn vlees op...', 'Zzz... who ate my meat...'], ['De kapitein slaapt in een ton. Ik stuur wel.', 'The captain is asleep in a barrel. I will steer.']] },
      { art: 'kanon', at: 0.57, wide: 140, name: ['Kanon', 'Cannon'], does: 'schiet', lines: [['BOEM! Confetti. Gelukkig.', 'BOOM! Confetti. Luckily.'], ['BOEM! Sorry, meeuw.', 'BOOM! Sorry, seagull.'], ['BOEM! De kapitein slaapt nog steeds.', 'BOOM! The captain is still asleep.']] },
      { art: 'zeekaart', at: 0.74, wide: 92, isFirst: true, name: () => (trip.to ? ['Zeekaart', 'Sea chart'] : ['Koers kiezen', 'Choose a course']), does: 'koers' },
      { art: 'stuur', at: 0.87, wide: 110, isFirst: true, name: () => (trip.to ? ['We varen al', 'We are sailing'] : isRound() ? ['Rondje varen', 'Round trip'] : ['Vaar naar ' + PLACES[next()].name[0], 'Sail to ' + PLACES[next()].name[1]]), does: 'vaar' },
    ],
    start(api, isFromStreet) {
      if (isFromStreet) {
        Object.assign(trip, { at: 'haven', to: null, time: 0, course: null, isBlind: false, isFresh: false });
        out = 'ship';
      }
      swimming.length = 0;
      head(api);
    },
    step(dt, api) {
      fly(dt, api); // also when the ship lies still: a fish in the air has to come down
      if (!trip.to) return;
      trip.time += dt;
      const part = Math.min(1, trip.time / (isBlind() ? SAIL * 1.4 : SAIL));
      if (isBlind() && MUTTER[trip.said] && part > MUTTER[trip.said][0]) {
        const [, line, art] = MUTTER[trip.said++];
        api.say(art ? { x: api.things.find((one) => one.art === art).x, lift: 0 } : api.me, line, 2.6);
      }
      api.el.style.setProperty('--vaart', part.toFixed(3));
      letFish -= dt;
      if (letFish <= 0 && part < 0.8) { // flying fish: jump to catch one
        letFish = 1.1 + Math.random();
        swimming.push({ el: api.add(VIS, 'zee-vis'), x: api.width + 40, time: 0, high: 190 + Math.random() * 130 });
      }
      if (part < 1) return;
      if (isBlind()) return strand(api);
      if (trip.to === 'haven' && wreck) moor(null); // somebody sailed it home
      Object.assign(trip, { at: trip.to, to: null, time: 0 });
      api.el.classList.remove('is-varend');
      api.say(api.me, PLACES[trip.at].land);
    },
  };

  const DOES = {
    koers(one, api) {
      if (trip.to) { api.say(api.me, ['We zijn hier. Of hier. Ergens in het blauw.', 'We are here. Or here. Somewhere in the blue.']); return true; }
      const all = courses();
      trip.course = all[(all.indexOf(next()) + 1) % all.length];
      const [nl, en] = PLACES[trip.course].name;
      api.say(api.me, isRound() ? ['Koers: een rondje, en dan terug naar de haven.', 'Course: around the bay, and back to the harbour.'] : [`Koers: ${nl}. Nu nog aan het stuur.`, `Course: ${en}. Now the wheel.`], 3);
      return true;
    },
    vaar(one, api) {
      if (trip.to) { api.say(api.me, ['Rechtdoor. Denk ik.', 'Straight on. I think.']); return true; }
      const isFog = trip.at === 'ijs' && !has('brief');
      const isFar = isFog && next() !== 'haven'; // he chose something else
      const wasDry = trip.at === 'haven' && wreck;
      const goesRound = isRound();
      Object.assign(trip, { to: next(), course: null, time: 0, said: 0, isFresh: false });
      trip.isBlind = trip.to === 'haven' && isLightOff();
      letFish = 1;
      head(api);
      api.el.style.setProperty('--vaart', 0);
      if (trip.isBlind) api.lines.length = 0;
      api.say(api.me, trip.isBlind && goesRound ? ['Een rondje in het donker. Wat kan er misgaan?', 'A little trip in the dark. What could go wrong?'] : trip.isBlind ? ['Naar huis! Wat is het donker. Ik zie geen land.', 'Going home! It is so dark. I cannot see any land.'] : wasDry ? ['Anker omhoog! Hoe we wegkomen? Niet over nadenken.', 'Anchor up! How do we get out of here? Do not think about it.'] : goesRound ? ['Anker omhoog! Een rondje, en dan naar huis.', 'Anchor up! Around the bay, and then home.'] : isFog && !isFar ? ['Daar in de mist ligt nog iets. Zonder kaart vind ik het niet.', 'There is something in the fog. I cannot find it without a map.'] : ['Anker omhoog! Koers: ' + PLACES[trip.to].name[0] + '.', 'Anchor up! Course: ' + PLACES[trip.to].name[1] + '.'], 3);
      return true;
    },
    schiet(one, api) {
      const el = document.createElement('div');
      el.className = 'zee-confetti';
      el.innerHTML = Array.from({ length: 14 }, (_, i) => `<i style="--x:${60 + Math.random() * 190}px;--y:${-40 - Math.random() * 150}px;--kleur:hsl(${i * 47} 80% 60%)"></i>`).join('');
      one.el.append(el);
      setTimeout(() => el.remove(), 1200);
    },
    ren(one, api) { // away from you, sideways of course
      one.x = api.me.x + (api.me.x > api.width / 2 ? -1 : 1) * (170 + Math.random() * 160);
      one.el.style.left = `${one.x}px`;
    },
    brief(one, api) {
      find('brief');
      api.lines.push(['"Graaf bij het rode kruis. Neem zelf een schep mee."', '"Dig at the red cross. Bring your own spade."'], ['Er staat een eiland op dat ik niet ken. In de mist.', 'It shows an island I do not know. In the fog.']);
      one.hide();
    },
    schep(one) {
      find('schep');
      one.hide();
    },
    graaf(one, api) {
      if (!has('schep')) { api.say(api.me, has('brief') ? ['Hier is het! Nu nog een schep. Waar ligt veel om te scheppen?', 'This is it! Now I need a spade. Where is there a lot to shovel?'] : ['Een kruis. Zonder schep blijft het een kruis.', 'A cross. Without a spade it stays a cross.'], 3.4); return true; }
      one.dug = (one.dug || 0) + 1;
      api.dig();
      if (one.dug < 3) { api.say(api.me, one.dug === 1 ? ['Scheppen. Scheppen.', 'Dig. Dig.'] : ['*TOK* Dat was geen kip.', '*KNOCK* That was not a chicken.'], 1.6); return true; }
      find('kist');
      one.hide();
      api.things.find((other) => other.art === 'kist').show();
      api.say(api.me, ['EEN SCHATKIST!', 'A TREASURE CHEST!']);
      return true;
    },
    kist(one, api) {
      if (one.number < 3) one.el.style.scale = String(0.8 ** (one.number + 1)); // smaller and smaller
      if (one.number === 3) unlock('zeebenen');
    },
  };

  const back = { art: 'loopplank', wide: 110, name: ['Terug aan boord', 'Back on board'], to: () => 'dek' };
  const boat = { art: 'boot', at: -0.13, wide: 400, up: 30, isBehind: true };
  const ISLANDS = {
    palm: {
      hello: ['Zand in mijn schoenen. Nu al.', 'Sand in my shoes. Already.'],
      things: [
        { art: 'palm', at: 0.3, wide: 210, name: ['Palmboom', 'Palm tree'], does: 'shake', lines: [['*bonk* Kokosnoot.', '*bonk* Coconut.'], ['*bonk* Nog een. Dank je, boom.', '*bonk* Another one. Thank you, tree.'], ['Deze boom mikt.', 'This tree is aiming.']] },
        { art: 'krab', at: 0.5, wide: 84, name: ['Krab', 'Crab'], does: 'ren', lines: [['Hé! Kom terug! Zijwaarts mag ook!', 'Hey! Come back! Sideways is fine!'], ['Hij knipte met zijn schaar. Dat was een nee.', 'It snapped its claw. That was a no.'], ['We zijn nu vrienden. Hij weet het nog niet.', 'We are friends now. It does not know yet.']] },
        { art: 'zandkasteel', at: 0.64, wide: 140, name: ['Zandkasteel', 'Sandcastle'], does: 'shake', lines: [['Een zandkasteel. Het had een zware nacht.', 'A sandcastle. It had a rough night.'], ['Te huur, zeezicht. Dak ontbreekt.', 'For rent, sea view. Roof missing.']] },
        { art: 'palm', at: 0.93, wide: 250, isBehind: true },
        { art: 'fles', at: 0.86, wide: 74, when: () => !has('brief'), name: ['Fles met een brief', 'Bottle with a letter'], does: 'brief', lines: [['Een brief! Aan "wie dit leest". Dat ben ik!', 'A letter! To "whoever reads this". That is me!']] },
        { art: 'miebux', at: 0.4, wide: 44, up: 300, isGrab: true },
        { art: 'miebux', at: 0.73, wide: 44, up: 300, isGrab: true },
      ],
    },
    ijs: {
      hello: ['Pas op, het is hier g-g-glaaaad.', 'Careful, it is s-s-slipperyyyy.'],
      isSlippery: true,
      things: [
        { art: 'pinguin', at: 0.24, wide: 74, name: ['Pinguïn', 'Penguin'], does: 'shake', lines: [['Hij heeft zich netjes aangekleed. Ik niet.', 'It dressed up. I did not.'], ['Noot noot? Nee. Hij kijkt alleen.', 'No noise at all. It just stares.'], ['Hij wijst naar de sneeuw. Of hij zwaait.', 'It points at the snow. Or it is waving.']] },
        { art: 'iglo', at: 0.48, wide: 230, name: ['Iglo', 'Igloo'], does: 'shake', lines: [['"Deur dicht, de kou moet binnen blijven."', '"Close the door, keep the cold in."'], ['"We hebben al ijs."', '"We already have ice."'], ['Klop klop. Er valt een stukje huis af.', 'Knock knock. A bit of the house falls off.']] },
        { art: 'sneeuwpop', at: 0.7, wide: 104, name: ['Sneeuwpop', 'Snowman'], does: 'shake', lines: [['Hij vraagt of het al zomer is. Ik zeg niks.', 'It asks if it is summer yet. I say nothing.'], ['Koele kikker. Nee. Koele pop.', 'A cool guy. Really.']] },
        { art: 'schep', at: 0.91, wide: 62, when: () => !has('schep'), name: ['Schep', 'Spade'], does: 'schep', lines: [['Een schep! Die leen ik even van de sneeuwpop.', 'A spade! I will borrow it from the snowman.']] },
        { art: 'miebux', at: 0.36, wide: 44, up: 300, isGrab: true },
        { art: 'miebux', at: 0.6, wide: 44, up: 320, isGrab: true },
      ],
    },
    paddo: {
      hello: ['Alles veert hier. Zelfs de slak.', 'Everything bounces here. Even the snail.'],
      things: [
        { art: 'paddorood', at: 0.27, wide: 170, bounce: 100, name: ['Paddenstoel', 'Mushroom'], lines: [['Niet eten. Wel springen.', 'Not for eating. For jumping.']] },
        { art: 'slak', at: 0.42, wide: 100, name: ['Slak', 'Snail'], does: 'shake', lines: [['Ze is onderweg naar de overkant. Sinds maart.', 'She is on her way across. Since March.'], ['Ik mocht haar inhalen. Heel sportief.', 'She let me overtake. Very sporting.']] },
        { art: 'paddoblauw', at: 0.6, wide: 190, bounce: 116, name: ['Paddenstoel', 'Mushroom'], lines: [['Deze lacht naar mij. Dan mag het.', 'This one smiles at me. Then it is allowed.']] },
        { art: 'kruis', at: 0.86, wide: 120, when: () => !has('kist'), name: ['Rood kruis', 'Red cross'], does: 'graaf' },
        { art: 'kist', at: 0.86, wide: 130, when: () => has('kist'), name: ['Schatkist', 'Treasure chest'], does: 'kist', lines: [['Hij zit vol met... een kleinere schatkist.', 'It is full of... a smaller treasure chest.'], ['En daarin zit...', 'And inside that...'], ['Dit meen je niet.', 'You are kidding.'], ['Een briefje! "De echte schat was het zeilen." Pff. Oké, het was leuk.', 'A note! "The real treasure was the sailing." Pff. Okay, it was fun.'], ['Nog steeds leeg. En nog steeds leuk.', 'Still empty. And still fun.']] },
        { art: 'miebux', at: 0.2, wide: 44, up: 440, isGrab: true },
        { art: 'miebux', at: 0.3, wide: 44, up: 480, isGrab: true },
        { art: 'miebux', at: 0.56, wide: 44, up: 460, isGrab: true },
        { art: 'miebux', at: 0.65, wide: 44, up: 500, isGrab: true },
      ],
    },
  };

  // Miebux lie around here, and not the coins of the street. They are rare: on one of the places, not at every visit, and when you
  // found it the island has no more until tomorrow
  const RARE = 0.4;
  const WORTH = 5;
  const today = () => new Date().toDateString();
  const paid = () => { const kept = window.Eggs.read('zee-miebux', {}); return kept?.day === today() && Array.isArray(kept.at) ? kept.at : []; };
  function rare(id, things) {
    let lucky = -1;
    const places = things.filter(({ art }) => art === 'miebux');
    return things.map((thing) => (thing.art !== 'miebux' ? thing : {
      ...thing,
      worth: WORTH,
      when() {
        const i = places.indexOf(thing);
        if (i === 0) lucky = paid().includes(id) || Math.random() >= RARE ? -1 : Math.floor(Math.random() * places.length);
        return i === lucky;
      },
      got() { window.Eggs.write('zee-miebux', { day: today(), at: [...paid(), id] }); },
    }));
  }

  const rooms = { dek: deck };
  for (const [id, island] of Object.entries(ISLANDS)) {
    const [nl, en] = PLACES[id].name;
    rooms[id] = { name: [nl, en], isOutside: true, exit: back, start(api) { api.el.dataset.lucht = id; Object.assign(trip, { at: id, to: null, time: 0 }); }, ...island, things: [boat, ...rare(id, island.things)] };
  }
  window.Binnen.add(rooms, ART, DOES);
  window.Binnen.extra('barn', { art: 'boot', at: 0.46, wide: 480, up: 20, isBehind: true, when: () => wreck === 'barn' });
  window.Zee.isOn = (kind) => wreck === kind;
})();
