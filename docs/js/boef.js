// The thief and the police on the street of the homepage. Now and then somebody without the name of a friend tries to take
// something: a button of the site, the poster, a machine of the arcade, the sandwich of somebody else. He is not good at it.
// The police is there by chance too. An officer who is near comes running when there is an alarm or a shout, also when he walks
// by a moment later. Nobody there? Then a police car comes, later, and by then he may have hidden himself, or be gone.
// Who gets away often keeps it (KEEPS). The site has to keep working, so then there comes a new one.
//
// js/voorbijgangers.js loads this and lends its tools. A robbery is one object, job, that the thief (rob), the officer (chase,
// drive) and the victim (robbed) all look at. An act is a generator, see the top of js/sloper.js.
// The burglar (assets/Home/inbreker.png) and the map pin that shows where it is (speld.png) were drawn by the boss of this
// site: they are only turned and mirrored. Now and then an ordinary person with a mask tries it too.
// LOOT: what he can take. To add something: a function that gives a list of what is in sight now.
// A visitor with a police cap from the avatar editor is not police (fan): people do think so, and that is a problem for him.
// In the console: mieles.boef('knop', 'verstopt'), mieles.politie() and mieles.cosplayer().
window.Boef = function ({ building, road, walkers, say, size, begin, during, idle, snap, shake, isSeen, isCalm, clamp, mix, pick, width, put, pose, add, hasRoom, isStage, isOrdinary }) {
  const { unlock } = window.Eggs;
  const BURGLAR = [12, 0.3]; // every so many seconds, the chance that the burglar comes, when it is time for a robbery
  const THIEF = 0.03; // of the ordinary people
  const POLICE = 0.05;
  const FIRST = 20000; // milliseconds after you came
  const BETWEEN = 240000; // between two robberies
  const KEEPS = 0.65; // of the thieves who get away: the others drop it, or feel sorry
  const LATE = [8, 20]; // seconds until the car is there

  const fresh = (list, key) => list[window.Afwisseling.choose(list.map((one, i) => String(i)), { group: `boef ${key}`, must: true })];
  const view = () => window.Wereld?.view() || { left: 0, right: width() };
  const center = () => { const { left, right } = view(); return (left + right) / 2; };
  const inView = (x, edge = 60) => { const { left, right } = view(); return clamp(x, left + edge, Math.max(left + edge, right - edge)); };
  const isShown = ({ x }) => { const { left, right } = view(); return x > left && x < right; };
  const isFree = (w) => !w.act && !w.away && !w.isPlayer && w.going === 'walk' && w.wait <= 0 && !(w.lift > 0) && isSeen(w);
  // Where something of the page is, on the street
  const placeOf = (el) => {
    const box = el.getBoundingClientRect();
    const ground = road.getBoundingClientRect();
    return { x: (box.left + box.right) / 2 - ground.left, up: ground.bottom - box.bottom, wide: box.width, high: box.height };
  };

  let job = null; // the robbery of now
  let call = null; // a police car that is on its way: { at, job }
  let nextAt = FIRST;
  let nextLook = 0;
  let forced = null; // asked for in the console: { kind, end }

  // ---------- what they wear ----------
  // A layer on the head, so it moves with him in every pose
  const headOf = (w) => {
    const canvas = document.createElement('canvas');
    canvas.width = 130;
    canvas.height = 130;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    Avatar.paint(ctx, w.parts.filter((layer) => layer.part === 'head' && !layer.isWorn));
    const { data } = ctx.getImageData(0, 0, 130, 130);
    const rows = [];
    for (let y = 0; y < 130; y++) {
      let [from, to] = [130, 0];
      for (let x = 0; x < 130; x++) if (data[(y * 130 + x) * 4 + 3] > 90) [from, to] = [Math.min(from, x), x];
      if (to - from > 10) rows.push({ y, from, to });
    }
    if (!rows.length) return { top: 16, low: 82, from: 33, to: 95 };
    const upper = rows.slice(0, Math.ceil(rows.length * 0.6)); // without the neck
    const middle = (key) => upper.map((row) => row[key]).sort((a, b) => a - b)[Math.floor(upper.length / 2)];
    return { top: rows[0].y, low: rows.at(-1).y, from: middle('from'), to: middle('to') };
  };
  Avatar.hatReady('politie'); // it is a drawing
  const PICTURES = {
    cap: (ctx) => Avatar.drawHat(ctx, 'politie'), // visitors can wear it as well
    mask(ctx) { // the eyes at 50
      ctx.fillStyle = '#17131f';
      ctx.fill(new Path2D('M2 36c30-7 66-7 96 0v26c-14 6-34 6-44-4h-6c-10 10-32 10-46 4z'));
      ctx.fill(new Path2D('M4 40L-10 30l2 18-8 8 20-4z'));
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.ellipse(32, 48, 11, 9, 0, 0, 7);
      ctx.ellipse(72, 48, 11, 9, 0, 0, 7);
      ctx.fill();
      ctx.fillStyle = '#17131f';
      ctx.beginPath();
      ctx.arc(36, 49, 4.5, 0, 7);
      ctx.arc(76, 49, 4.5, 0, 7);
      ctx.fill();
    },
  };
  function wear(w, kind) {
    const head = w.parts.find((layer) => layer.part === 'head');
    if (!head) return;
    const { top, low, from, to } = headOf(w);
    const picture = document.createElement('canvas');
    picture.width = picture.height = 240;
    const ctx = picture.getContext('2d', { willReadFrequently: true });
    ctx.scale(2, 2);
    ctx.translate(10, 10);
    PICTURES[kind](ctx);
    const wide = clamp(to - from, 46, 100) * (kind === 'cap' ? 1.16 : 1.02);
    const y = kind === 'cap' ? top + (low - top) * 0.3 - wide * 0.6 : top + (low - top) * 0.47 - wide * 0.5;
    const layer = { ...head, isWorn: true, picture, x: (from + to) / 2 - wide * 0.6, y: y - wide * 0.1, size: wide * 1.2 };
    const at = w.parts.findLastIndex((one) => one.part === 'head') + 1;
    w.parts = [...w.parts.slice(0, at), layer, ...w.parts.slice(at)];
  }
  // The burglar is one drawing instead of parts. It has no legs, so it waddles. It looks to the left
  const tall = (w) => (w.sprite ? 158 : 238); // in avatar units
  function become(w) {
    w.sprite = Object.assign(document.createElement('img'), { src: '/assets/Home/inbreker.png', alt: '', className: 'thief-sprite' });
    w.sprite.style.height = `${tall(w) * size()}px`;
    w.el.append(w.sprite);
    w.el.classList.add('is-burglar');
  }
  function waddle(w) {
    const { body = 0, y = 0, x = 0, high = 1, rightLeg = 0 } = w.pose || (w.wait > 0 ? {} : { rightLeg: Math.sin(w.step) * 25 });
    const lift = w.jump > 0 ? 40 * Math.sin((w.jump / 0.8) * Math.PI) : 0;
    w.sprite.style.transform = `translate(-50%, 0) translate(${(x * w.dir * size()).toFixed(1)}px, ${((y - Math.abs(rightLeg) * 0.28) * size() - lift).toFixed(1)}px) rotate(${(body * w.dir + rightLeg * 0.22).toFixed(1)}deg) scale(${-w.dir}, ${high})`;
  }

  const undress = (w) => { w.parts = w.parts.filter((layer) => !layer.isWorn); };

  // ---------- drawings ----------
  const svg = (box, inner) => `<svg viewBox="${box}" aria-hidden="true"><g stroke="#120b24" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>`;
  const ART = {
    kast: svg('0 0 90 130', '<path fill="#7d4ccb" d="M12 6h62l8 34-8 28v56H10V68l6-22z"/><path fill="#ffdf8a" d="M16 10h54l3 16H17z"/><path fill="#7fe0c3" d="M20 34h50l-4 30H20z"/><path fill="#f4c95d" d="M12 70h62v12H12z"/><path fill="none" d="M28 70v-9"/><circle cx="28" cy="58" r="4" fill="#e0312b"/><circle cx="56" cy="74" r="3" fill="#e0312b"/><path fill="#120b24" d="M32 98h20v12H32z"/>'),
    koekjes: svg('0 0 90 70', '<g fill="#d9a05b"><ellipse cx="45" cy="60" rx="38" ry="9"/><ellipse cx="42" cy="46" rx="34" ry="9"/><ellipse cx="48" cy="32" rx="30" ry="9"/><ellipse cx="44" cy="18" rx="25" ry="9"/></g><g fill="#5a2f16" stroke="none"><circle cx="36" cy="15" r="3"/><circle cx="50" cy="19" r="3"/><circle cx="60" cy="31" r="3"/><circle cx="34" cy="47" r="3"/><circle cx="58" cy="60" r="3"/></g>'),
    band: svg('0 0 80 80', '<circle cx="40" cy="40" r="36" fill="#3a3148"/><circle cx="40" cy="40" r="18" fill="#b9b4c6"/><circle cx="40" cy="40" r="5" fill="#3a3148"/><path fill="none" stroke="#6b6080" d="M40 9v7M40 64v7M9 40h7M64 40h7M18 18l5 5M57 57l5 5M62 18l-5 5M23 57l-5 5"/>'),
    ei: svg('0 0 60 72', '<path fill="#fff3d6" d="M30 4c16 0 26 24 26 40a26 24 0 0 1-52 0C4 28 14 4 30 4z"/><path fill="none" stroke="#e8d2a0" d="M18 24c2-5 5-8 8-9"/>'),
    broodje: svg('0 0 90 56', '<path fill="#d9a05b" d="M8 24C8 8 24 4 45 4s37 4 37 20z"/><path fill="#6fbf4a" d="M4 24c8 8 14 0 22 6s12-2 20 2 12-4 20 0 12-2 20-6z"/><path fill="#e0604a" d="M8 32h74v7H8z"/><path fill="#d9a05b" d="M8 39h74c0 9-8 13-14 13H22C14 52 8 48 8 39z"/>'),
    telefoon: svg('0 0 40 66', '<rect x="4" y="4" width="32" height="58" rx="6" fill="#3a3148"/><path fill="#8fb7e8" d="M9 12h22v38H9z"/><circle cx="20" cy="56" r="1.5" fill="#fff"/>'),
    beer: svg('0 0 70 80', '<g fill="#b5763d"><circle cx="17" cy="14" r="10"/><circle cx="53" cy="14" r="10"/><ellipse cx="35" cy="58" rx="22" ry="19"/><circle cx="35" cy="27" r="22"/></g><ellipse cx="35" cy="34" rx="10" ry="7" fill="#f0d3a4"/><g fill="#120b24" stroke="none"><circle cx="26" cy="22" r="3"/><circle cx="44" cy="22" r="3"/><circle cx="35" cy="31" r="3"/></g>'),
    portemonnee: svg('0 0 74 56', '<rect x="4" y="8" width="66" height="44" rx="6" fill="#8a4f26"/><path fill="#a9683a" d="M4 22h66v-8a6 6 0 0 0-6-6H10a6 6 0 0 0-6 6z"/><path fill="#f4c95d" d="M50 26h20v12H50a6 6 0 0 1 0-12z"/>'),
    struik: svg('0 0 130 100', '<path fill="#8a4f26" d="M38 74h54l-8 24H46z"/><path fill="#3f8f45" d="M20 74C-2 66 4 40 22 42 14 18 44 6 56 20c10-18 40-14 40 8 24-4 38 22 16 36 4 10-10 14-18 10z"/><path fill="none" stroke="#7cc46a" d="M34 50l8-8M66 34l6-8M88 54l8-7M56 62l7-6"/>'),
    doos: svg('0 0 120 150', '<path fill="#c99a5e" d="M6 14h108v134H6z"/><path fill="#b08146" d="M6 14h108v16H6z"/><path fill="#e2c492" stroke="none" d="M52 16h16v28H52z"/><path fill="#120b24" d="M34 62h20v12H34zM68 62h20v12H68z"/><g fill="#fff" stroke="none"><circle cx="47" cy="68" r="4"/><circle cx="81" cy="68" r="4"/></g><path fill="none" d="M40 116h40M48 126h24"/>'),
  };

  // Not a new drawing: the car of the garage, painted white, with the stripes and the lights of the police
  let carPictures = null;
  async function paintCar() {
    if (carPictures) return carPictures;
    const image = new Image();
    image.src = '/assets/Home/car.png';
    await image.decode();
    const draw = (left, right) => {
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(image, 0, 0);
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const { data } = pixels;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 90) continue;
        const [x, y] = [(i / 4) % canvas.width, Math.floor(i / 4 / canvas.width)];
        const colour = (data[i] << 16) + (data[i + 1] << 8) + data[i + 2];
        let to = { 0xe08a3c: 0xf2f4fa, 0xc46f28: 0xc9d0e4, 0x8a4f26: 0x8f98b3 }[colour];
        if (colour === 0xe08a3c && y > 24 && y < 30 && x > 9) to = (x + y) % 12 < 5 ? 0x2f5fd0 : (x + y) % 12 < 8 ? 0xf2f4fa : 0xe0532b;
        if (to) [data[i], data[i + 1], data[i + 2]] = [to >> 16, (to >> 8) & 255, to & 255];
      }
      ctx.putImageData(pixels, 0, 0);
      for (const [x, y, wide, high, colour] of [[30, 5, 16, 5, '#120b24'], [31, 6, 6, 3, left], [39, 6, 6, 3, right], [37, 6, 2, 3, '#b9b4c6']]) {
        ctx.fillStyle = colour;
        ctx.fillRect(x, y, wide, high);
      }
      return canvas.toDataURL();
    };
    carPictures = [draw('#6fd0ff', '#1d3f9e'), draw('#1d3f9e', '#6fd0ff')];
    return carPictures;
  }

  // ---------- what he can take ----------
  // Gives: name, where he stands (x), art or html and how wide it is on his head, and:
  // take(): it is not there any more. back(): it is there again. home(): where it flies to when it comes back
  // how: 'up' he jumps to it, 'in' he goes into a building for it, 'low' it is on the street, 'person' from somebody
  const LINKS = [['de Youtube-knop', 'the Youtube button'], ['de Twitch-knop', 'the Twitch button'], ['de Twitter-knop', 'the Twitter button'], ['de Roblox-knop', 'the Roblox button']];
  const SHOPS = [
    { art: 'bakery', at: 0.77, name: ['de stapel koekjes', 'the pile of biscuits'], drawing: 'koekjes', wide: 100 },
    { art: 'garage', at: 0.88, name: ['het reservewiel', 'the spare tyre'], drawing: 'band', wide: 92 },
    { art: 'barn', at: 0.5, name: ['het ei', 'the egg'], drawing: 'ei', wide: 62 },
  ];
  const THINGS = [
    ['broodje', 'het broodje', 'the sandwich', 78, ['Mijn broodje! Ik had er nog niet eens in gebeten!', 'My sandwich! I had not even taken a bite!']],
    ['telefoon', 'de telefoon', 'the phone', 40, ['Mijn telefoon! Bel de politie! Met... o.', 'My phone! Call the police! With... oh.']],
    ['beer', 'de knuffelbeer', 'the teddy bear', 74, ['MIJN BEER! Eh. Die van mijn neefje.', 'MY BEAR! Er. My nephew\'s.']],
    ['portemonnee', 'de portemonnee', 'the wallet', 70, ['Mijn portemonnee! Daar zat een kortingsbon in!', 'My wallet! There was a coupon in it!']],
  ];
  // The thing on the page stays where it is, but it is gone for a while: you do not see it, and you can not click on it
  const ofPage = (el, more) => ({
    el,
    get x() { return placeOf(el).x; },
    take: () => { el.classList.add('is-stolen'); el.inert = true; },
    back: () => { el.classList.remove('is-stolen'); el.inert = false; },
    home: () => placeOf(el),
    ...more,
  });
  const LOOT = {
    knop: () => [...building.querySelectorAll('.windows li a')].map((el, i) => ofPage(el, { how: 'up', name: LINKS[i], html: `<div class="windows thief-button"><a href="${el.href}" tabindex="-1">${el.innerHTML}</a></div>`, wide: el.offsetWidth, isReal: true })),
    poster: () => [...building.querySelectorAll('.now-playing')].map((el) => ofPage(el, { how: 'up', name: ['de poster', 'the poster'], html: `<div class="thief-poster">${[...el.querySelectorAll('img')].map((one) => one.outerHTML.replace('loading="lazy"', '')).join('')}</div>`, wide: 190 * size() })),
    speelhal: () => [...building.querySelectorAll('.door')].map((el) => ofPage(el, { how: 'in', name: ['de speelkast', 'the arcade machine'], html: ART.kast, wide: 104 * size(), take() {}, back() {}, home: () => ({ ...placeOf(el), up: 80 }) })),
    winkel: () => SHOPS.flatMap(({ art, at, name, drawing, wide }) => {
      const el = document.querySelector(`.thing[data-art="${art}"]`);
      if (!el) return [];
      const door = () => { const place = placeOf(el); return { ...place, x: place.x + place.wide * (at - 0.5), up: 80 }; };
      return [{ el, how: 'in', name, html: ART[drawing], wide: wide * size(), get x() { return door().x; }, take() {}, back() {}, home: door }];
    }),
    straat: () => (window.Sporen?.list || []).filter((one) => !one.isWall && !one.isBusy && !one.wants && one.prop?.el && window.Toneel.art[one.prop.art]).map((one) => ({
      how: 'low', name: ['dat ding', 'that thing'], x: one.x, html: window.Toneel.art[one.prop.art], wide: (one.prop.size || 60) * size(),
      take() { one.isBusy = true; one.prop.el.style.visibility = 'hidden'; },
      back() { one.isBusy = false; one.prop.el.style.visibility = ''; },
      home: () => ({ x: one.x, up: 14 }),
    })),
    persoon: (w) => walkers.filter((one) => one !== w && isFree(one) && isOrdinary(one) && !one.isShy && !one.plot && Math.abs(one.x - w.x) > 70).map((victim) => {
      const [art, nl, en, wide, shout] = fresh(THINGS, 'spullen');
      return { how: 'person', victim, name: [nl, en], shout, html: ART[art], wide: wide * size(), get x() { return victim.x - victim.dir * 62 * size() / 0.75; }, take() {}, back() {}, home: () => ({ x: victim.x + victim.dir * 24, up: victim.lane + 110 * size() }) };
    }),
  };
  // Not something to look for: only when he is there at the right moment
  const EXTRA = {
    deken: () => window.Sans?.loot?.() || [],
    // The head on the roof is not a logo
    logo: () => {
      const head = window.Wakker?.head;
      return head?.isConnected ? [{ how: 'roof', name: ['het logo', 'the logo'], get x() { return placeOf(head).x + head.offsetWidth / 2 + 46 * size(); }, take() {}, back() {}, home: () => placeOf(head) }] : [];
    },
  };
  // How often he goes on when something does not work. The one is more stubborn than the other
  const fails = (j, chance) => (j.end ? j.end === 'los' || (j.end === 'koppig' && j.tries > 1) : Math.random() < chance);
  // Something else to try, also at the shops that you do not see now
  function another(w, j) {
    const { left, right } = window.Wereld?.edges() || view();
    const list = [...Object.values(LOOT), ...(Math.random() < 0.2 ? [EXTRA.logo] : [])].flatMap((all) => all(w))
      .filter(({ x, name }) => !j.tried.has(name[0]) && x > left + 50 && x < right - 50 && Math.abs(x - w.x) < 2600);
    const inside = list.filter(({ how }) => how === 'in');
    return list.length ? pick(inside.length && Math.random() < 0.5 ? inside : list) : null;
  }
  const isNear = ({ x }) => { const { left, right } = view(); return x > left + 50 && x < right - 50; };
  function find(w, kind) {
    if (!kind && Math.random() < 0.1) kind = 'logo';
    const kinds = Object.fromEntries((kind ? [kind] : Object.keys(LOOT)).map((one) => [one, (LOOT[one] || EXTRA[one])(w).filter(isNear)]).filter(([, list]) => list.length));
    const chosen = Object.keys(kinds).length && window.Afwisseling.choose(Object.keys(kinds), { group: 'boef', must: true });
    return chosen ? pick(kinds[chosen]) : null;
  }

  // ---------- what they say. {it}: what was taken ----------
  const LOCKED = [
    ['Op slot. Wie doet er nou een slot op een deur?', 'Locked. Who puts a lock on a door?'],
    ['Er staat duwen. Ik trok.', 'It says push. I was pulling.'],
    ['Dicht. Ik kom terug tijdens openingstijden.', 'Closed. I will come back during opening hours.'],
  ];
  const NEXT = [ // he does not give up
    ['Volgende poging. Iets zonder schroeven.', 'Next attempt. Something without screws.'],
    ['Een echte dief geeft niet op.', 'A real thief does not give up.'],
    ['Opnieuw. Dit was de generale repetitie.', 'Again. That was the dress rehearsal.'],
    ['Plan B. Het alfabet is nog lang.', 'Plan B. Plenty of alphabet left.'],
    ['Daarginds is vast iets te halen.', 'There must be something over there.'],
  ];
  const QUIT = [
    ['Ik stop ermee. Ik ga breien.', 'I quit. I am taking up knitting.'],
    ['Vandaag is niet mijn dag. Gisteren ook niet.', 'Today is not my day. Nor was yesterday.'],
    ['Stelen is hard werken. Dan kan ik net zo goed werken.', 'Stealing is hard work. I might as well get a job.'],
  ];
  const BOLT = [ // out of his hiding place
    ['Gevonden is niet gepakt!', 'Found is not caught!'],
    ['Kijk! Achter je! Een nog grotere dief!', 'Look! Behind you! An even bigger thief!'],
    ['Tikkie, jij bent hem!', 'Tag, you are it!'],
    ['Ik heb nog iets op het vuur staan!', 'I left something on the stove!'],
  ];
  const PLANS = [
    ['Niemand kijkt. Behalve jij. Jij telt niet.', 'Nobody is looking. Except you. You do not count.'],
    ['Gewoon doen. Gewone mensen lopen ook. Toch?', 'Act normal. Normal people walk too. Right?'],
    ['Het perfecte plan. Stap één: niet struikelen.', 'The perfect plan. Step one: do not trip.'],
    ['Met dit masker herkent niemand mij.', 'Nobody will recognise me with this mask.'],
    ['Ik leen het. Zonder te vragen. En zonder terug te geven.', 'I am borrowing it. Without asking. And without giving it back.'],
    ['Vandaag begin ik voor mezelf. In de misdaad.', 'Today I start my own business. In crime.'],
  ];
  const GOT = [
    ['Hebbes. Dit past nooit door mijn brievenbus.', 'Got it. This will never fit through my letterbox.'],
    ['Zo. En nu heel gewoon weglopen.', 'There. And now walk away very normally.'],
    ['Makkelijk. Te makkelijk.', 'Easy. Too easy.'],
    ['Zwaarder dan in het filmpje.', 'Heavier than in the video.'],
  ];
  const STUCK = [
    ['Vastgeschroefd. Wie doet zoiets?', 'Screwed on. Who does that?'],
    ['Hij zit vast aan de website.', 'It is attached to the website.'],
    ['Ik kwam alleen kijken of hij goed vastzat. Dat zit hij.', 'I was only checking if it was firmly attached. It is.'],
  ];
  const ALARM = [
    ['Wie zet er nou een alarm op {it}?', 'Who puts an alarm on {it}?'],
    ['Dat ben ik niet. Dat is de magnetron.', 'That is not me. That is the microwave.'],
    ['RENNEN!', 'RUN!'],
  ];
  const WITNESS = [
    ['Hé! Dat is niet van jou!', 'Hey! That is not yours!'],
    ['Moet ik iets doen? Ik heb thee opstaan.', 'Should I do something? I have the kettle on.'],
    ['Ik heb alles gezien. Behalve wie, wat en waar.', 'I saw everything. Except who, what and where.'],
    ['Dat masker staat hem goed.', 'That mask suits him.'],
  ];
  // Who sees him pass with it: [what he does, Dutch, English]
  const GASPS = [
    ['wijst', 'DAAR! Met {it}!', 'THERE! With {it}!'],
    ['wijst', 'HOUD DE DIEF! Iemand. Niet ik.', 'STOP THIEF! Somebody. Not me.'],
    ['wijst', 'Hé! Is {it} wel van jou?', 'Hey! Is {it} really yours?'],
    ['schrikt', 'Mijn oma gaat dit NOOIT geloven.', 'My grandma will NEVER believe this.'],
    ['schrikt', 'Een DIEF! Een echte! Met masker en al!', 'A THIEF! A real one! Mask and everything!'],
    ['schrikt', 'Ik loop hier één keer langs!', 'The one time I walk past here!'],
    ['kijkt', 'Zag jij dat ook? Zeg dat je dat ook zag.', 'Did you see that too? Say you saw it too.'],
    ['kijkt', 'Zoiets doe je toch niet. Overdag ook niet.', 'You do not do that. At any time of day.'],
  ];
  const STOP = [
    ['STAAN BLIJVEN! POLITIE!', 'STOP! POLICE!'],
    ['HÉ! JIJ DAAR! MET {it}!', 'HEY! YOU THERE! WITH {it}!'],
    ['IN NAAM VAN DE STOEP: STOP!', 'IN THE NAME OF THE PAVEMENT: STOP!'],
  ];
  const HIDDEN = [
    ['Ik ben er niet.', 'I am not here.'],
    ['Niet kijken. Je verraadt me.', 'Do not look. You will give me away.'],
    ['Mijn neus jeukt. Natuurlijk jeukt mijn neus.', 'My nose itches. Of course my nose itches.'],
    ['Hoelang duurt zoiets normaal?', 'How long does this normally take?'],
  ];
  const HIDES = {
    struik: [['Dit is een heel verdachte plant.', 'This is a very suspicious plant.'], ['Ik ben een plant.', 'I am a plant.'], ['Planten praten niet.', 'Plants do not talk.'], ['...Ritsel.', '...Rustle.']],
    doos: [['Deze doos heeft ogen.', 'This box has eyes.'], ['Dat zijn stickers.', 'Those are stickers.'], ['Ze knipperen.', 'They are blinking.'], ['Dure stickers.', 'Expensive stickers.']],
    standbeeld: [['Mooi beeld. Staat dat hier al lang?', 'Nice statue. Has it been here long?'], ['Sinds 1874.', 'Since 1874.'], ['Dank u. Handen omhoog.', 'Thank you. Hands up.'], ['Een beeld kan dat niet.', 'A statue cannot do that.']],
  };
  const MISSED = [
    ['Hier is niemand. Alleen iets met een masker op.', 'Nobody here. Only something with a mask on.'],
    ['Geen spoor. Wel een mooie doos of plant of zoiets.', 'Not a trace. Nice box or plant or something, though.'],
    ['Zaak gesloten. Ik had trouwens trek.', 'Case closed. I was hungry anyway.'],
  ];
  const ARREST = [
    [[0, 'Je hebt het recht om te zwijgen.', 'You have the right to remain silent.'], [1, 'Mooi. Ik had net een heel verhaal bedacht.', 'Good. I had just thought of a whole story.'], [0, 'O. Vertel?', 'Oh. Go on?'], [1, 'Ik was {it} aan het uitlaten.', 'I was taking {it} for a walk.']],
    [[0, 'Naam?', 'Name?'], [1, 'Niet De Dief.', 'Not The Thief.'], [0, 'Voornaam: Niet?', 'First name: Not?'], [1, 'Verdorie.', 'Darn.']],
    [[0, 'Is dit van jou?', 'Is this yours?'], [1, 'Al bijna een minuut.', 'For almost a minute now.'], [0, 'En daarvoor?', 'And before that?'], [1, 'Dat zijn wel heel veel vragen.', 'That is a lot of questions.']],
    [[0, 'Waarom steel jij {it}?', 'Why did you steal {it}?'], [1, 'Hij keek zo eenzaam.', 'It looked so lonely.'], [0, 'En nu?', 'And now?'], [1, 'Nu zijn we samen eenzaam.', 'Now we are lonely together.']],
    [[0, 'Handen omhoog!', 'Hands up!'], [1, 'Die waren al omhoog. Ik draag iets.', 'They were up already. I am carrying something.'], [0, 'Goed voorbereid. Dat scheelt.', 'Well prepared. That saves time.']],
  ];
  const SORRY = [
    [[1, 'Sorry. Het voelde meteen al niet goed.', 'Sorry. It felt wrong right away.'], [0, 'Dat is je geweten. Die mag je houden.', 'That is your conscience. That one you may keep.']],
    [[1, 'Sorry. Echt.', 'Sorry. Really.'], [0, 'Volgende keer vragen. "Mag ik {it}?" Het antwoord is nee.', 'Next time, ask. "May I have {it}?" The answer is no.']],
    [[1, 'Moet ik naar de gevangenis?', 'Do I have to go to prison?'], [0, 'Die is nog niet getekend. Je gaat de stoep vegen.', 'That has not been drawn yet. You will sweep the pavement.'], [1, 'Hoe breed is de stoep?', 'How wide is the pavement?'], [0, 'Je scherm.', 'Your screen.']],
    [[1, 'Ik maak het goed. Ik trakteer iedereen op koekjes.', 'I will make up for it. Biscuits for everybody, on me.'], [0, 'Betaalde koekjes?', 'Paid biscuits?'], [1, '...Betaalde koekjes.', '...Paid biscuits.']],
  ];
  const DROPPED = [
    ['Weg is hij. Maar hij liet {it} vallen.', 'He is gone. But he dropped {it}.'],
    ['Pfff... Pfff... Ik heb hem. Bijna. Ik heb {it}.', 'Phew... phew... I got him. Almost. I got {it}.'],
  ];
  const LATE_LINES = [
    [['Politie! Waar is hij?', 'Police! Where is he?'], ['Al weg? Ik stond voor een brug.', 'Gone already? The bridge was open.'], ['Hij zat trouwens bij ons op de achterbank. Hij dacht dat het een taxi was.', 'He was in our back seat, by the way. He thought it was a taxi.']],
    [['Niemand beweegt!', 'Nobody move!'], ['O. Er is ook niemand meer.', 'Oh. There is nobody left either.'], ['Maar {it} lag op de hoek. Met een briefje: sorry.', 'But {it} was on the corner. With a note: sorry.']],
    [['Ik kwam zo snel als ik kon! Er was een rotonde. Een leuke.', 'I came as fast as I could! There was a roundabout. A fun one.'], ['Hij stond te wachten op een stoplicht. Er is daar geen stoplicht.', 'He was waiting at a traffic light. There is no traffic light there.']],
  ];
  // He really has it. The officer has a new one with him
  const KEPT = [
    [['Weg. Met {it} en al.', 'Gone. With {it} and everything.'], ['Gelukkig heb ik een reserve. Dit gebeurt vaker.', 'Luckily I have a spare one. This happens a lot.']],
    [['Die zien we nooit meer terug. {it} ook niet.', 'We will never see him again. Or {it}.'], ['Hier is een nieuwe. Niet tegen de baas zeggen.', 'Here is a new one. Do not tell the boss.']],
    [['Hij heeft gewonnen. Dat komt in mijn rapport. In kleine letters.', 'He won. That goes in my report. In small print.'], ['Zo. Vers uit de doos.', 'There. Fresh from the box.']],
  ];
  const MINE = [
    [['Dit wordt mijn mooiste vitrine.', 'This will be my finest display case.'], ['Een vitrine heb ik nog niet. Die steel ik morgen.', 'I do not have a display case yet. I will steal that tomorrow.']],
    [['Van mij. Helemaal van mij. Waar laat ik het?', 'Mine. All mine. Where do I put it?']],
    [['Misdaad loont. Ongeveer drie euro.', 'Crime pays. About three euros.']],
  ];
  const SOLVED = [
    [['Politie! Wat is er aan de hand?', 'Police! What is going on?'], ['Al opgelost? En ik had de zwaailichten al aan.', 'Solved already? And I already had the lights on.']],
    [['Waar is de dief?', 'Where is the thief?'], ['Al gevangen? Door wie? Door die muis daar?', 'Caught already? By whom? By that mouse over there?'], ['Netjes, collega.', 'Nicely done, colleague.']],
  ];
  const CONSCIENCE = [
    [['Niemand heeft iets gemerkt.', 'Nobody noticed a thing.'], ['Ik wel.', 'I did.'], ['Ik zet het terug.', 'I am putting it back.']],
    [['Het is gelukt. Waarom ben ik dan niet blij?', 'It worked. Then why am I not happy?'], ['Terug ermee.', 'Back it goes.']],
    [['En wat moet ik nu met {it}?', 'And what do I do with {it} now?'], ['Ik heb hier niet over nagedacht.', 'I did not think this through.'], ['Terug dan maar.', 'Back then, I suppose.']],
  ];
  const TRIPPED = [
    ['AU! Wie klikte daar?', 'OUCH! Who clicked there?'],
    ['Dat was die muis! Ik zag het!', 'It was that mouse! I saw it!'],
    ['Een pijltje. Verslagen door een pijltje.', 'A pointer. Defeated by a pointer.'],
  ];
  const WET = [ // through a puddle: js/uitglijden.js
    ['WIE zet hier nou een ZEE neer?!', 'WHO puts a SEA here?!'],
    ['Glad! GLAD! Dit was sabotage!', 'Slippery! SLIPPERY! This was sabotage!'],
    ['Ik was bijna vrij! En nu ben ik nat!', 'I was nearly free! And now I am wet!'],
  ];
  const TIRED = [
    ['Pauze! Even... pauze. Rennen is... niks voor mij.', 'Break! Just... a break. Running is... not for me.'],
    ['Ik geef me over. Mijn... conditie ook.', 'I surrender. So does... my stamina.'],
    ['Hoe... ver... is die stoep nog?', 'How... much... pavement is left?'],
  ];
  const THANKS = [['O, dank je wel! Het zijn er nog evenveel.', 'Oh, thank you! None are missing.'], ['Mijn held. Met pet.', 'My hero. With a cap.'], ['Je bent terug! Ik heb je gemist. Eén minuut.', 'You are back! I missed you. For one minute.']];
  const COP_LINES = [
    ['Doorlopen. Of blijven staan. Allebei mag.', 'Move along. Or stand still. Both are allowed.'],
    ['Alles rustig hier. Verdacht rustig.', 'All quiet here. Suspiciously quiet.'],
    ['Heeft u iets verdachts gezien? Een masker, bijvoorbeeld?', 'Have you seen anything suspicious? A mask, for example?'],
    ['Ik ben in dienst. Klik gerust, maar beleefd.', 'I am on duty. Click if you like, but politely.'],
    ['Stelen mag niet. Dat is het hele wetboek hier.', 'No stealing. That is the entire law here.'],
  ];

  // Not police. Only the cap
  const FAN_LINES = [
    ['Ik ben maar een burger met een politiehoedje op.', 'I am just a civilian with a police cap on.'],
    ['Nee, ik ben niet van de politie. Dit is cosplay.', 'No, I am not with the police. This is cosplay.'],
    ['Mijn boeien zijn van plastic. Mijn moed ook.', 'My handcuffs are plastic. So is my courage.'],
    ['Mensen vragen mij de hele dag de weg. Ik zeg steeds: rechtdoor.', 'People ask me for directions all day. I just say: straight on.'],
    ['De pet is echt. De rest van mij niet.', 'The cap is real. The rest of me is not.'],
  ];
  const APPEAL = [['AGENT! DOE IETS!', 'OFFICER! DO SOMETHING!'], ['Gelukkig, er staat al politie!', 'Luckily the police is already here!']];
  const RELIEF = [['POLITIE?! O. Dat is een feesthoedje.', 'POLICE?! Oh. That is a party hat.'], ['Niet schieten, ag... Wacht. Cosplay?', 'Do not shoot, off... Wait. Cosplay?']];
  const MISTAKEN = [
    [['Wie, ik? Ik ben maar een burger met een politiehoedje op!', 'Who, me? I am just a civilian with a police cap on!'], ['Ik kan wel heel streng kijken.', 'I can look very strict, though.']],
    [['Nee nee. Dit is cosplay.', 'No no. This is cosplay.'], ['Ik bel de echte wel even.', 'I will call the real ones.']],
    [['Halt! In naam van de... feestwinkel?', 'Halt! In the name of the... party shop?'], ['Hij luistert niet. Terecht.', 'He is not listening. Fair enough.']],
  ];
  const CHEER = [['Zo doet een echte dat dus!', 'So that is how a real one does it!'], ['Zet hem op, collega! Eh, meneer. Mevrouw. Agent!', 'Go, colleague! Er, sir. Madam. Officer!']];
  const MEETING = [ // 0 is the officer, 1 has the cap
    [[0, 'Collega! Welk bureau?', 'Colleague! Which station?'], [1, 'Eh... slaapkamer.', 'Er... bedroom.'], [0, 'Ken ik niet. Goede koffie?', 'Do not know it. Good coffee?']],
    [[0, 'Mooie pet. Waar is de rest van het uniform?', 'Nice cap. Where is the rest of the uniform?'], [1, 'Dit is cosplay. Ik spaar nog voor de broek.', 'This is cosplay. I am still saving up for the trousers.'], [0, 'Ik ook.', 'Me too.']],
    [[1, 'Een echte! Mag ik met u op de foto?', 'A real one! May I take a picture with you?'], [0, 'Dat mag. Wie van ons is de echte?', 'You may. Which of us is the real one?'], [1, 'U. Denk ik.', 'You. I think.'], [0, 'Gelukkig.', 'Good.']],
  ];
  const ALONE = [
    [['Portofoon aan Centrale. Over.', 'Radio to Control. Over.'], ['Dit is een banaan. Over.', 'This is a banana. Over.']],
    [['Nee mevrouw, ik ben geen agent. Nee, ook geen postbode.', 'No madam, I am not an officer. No, not a postman either.'], ['Ik ben gewoon Cosplayer Eerste Klasse.', 'I am simply a Cosplayer First Class.']],
    [['Alles rustig. Dat komt door mijn pet.', 'All quiet. That is because of my cap.'], ['Zie je wel? Hij werkt.', 'See? It works.']],
  ];
  const isFan = (w) => !w.isCop && !w.isPlayer && !w.sprite && !w.isShy && w.person.avatar.hat === 'politie';

  const BURGLAR_LINES = [
    ['Deze zak? Wasgoed.', 'This bag? Laundry.'],
    ['Ik ben glazenwasser. Van de binnenkant.', 'I am a window cleaner. The inside.'],
    ['Dit masker is tegen de zon. Ook als die er niet is.', 'This mask is for the sun. Even when there is none.'],
    ['Ik heb geen benen, dus ik kan niet weglopen. Logisch toch?', 'I have no legs, so I cannot run off. Makes sense, right?'],
    ['Heb jij iets waar je niet op let?', 'Do you have anything you are not watching?'],
  ];

  // ---------- moving ----------
  const holds = (w) => job?.holder === w;
  const hands = (w, shape) => (holds(w) ? { ...shape, rightArm: 166, leftArm: -166 } : shape);
  const standing = (w, time) => hands(w, Avatar.move(w.person.avatar, 'idle', time / 2.6));
  const sneaking = (time) => ({ body: 14, head: 8, rightArm: -60 + Math.sin(time * 6) * 8, leftArm: -46 - Math.sin(time * 6) * 8, rightLeg: Math.sin(time * 6) * 30, leftLeg: -Math.sin(time * 6) * 30, y: -Math.abs(Math.sin(time * 6)) * 7 });
  const lying = (t = 1) => pose('death', 'omvallen', t);
  function stride(w, speed, dt) {
    w.x += w.dir * speed * dt;
    w.step += dt * speed * 0.115;
    w.pose = hands(w, Avatar.move(w.person.avatar, 'walk', w.step / (Math.PI * 2)));
  }
  // isOver: stops when that is true
  function* go(w, x, speed = 120, isOver = () => false) {
    const goal = typeof x === 'function' ? x : () => x;
    const most = 12 + (Math.abs(goal() - w.x) / speed) * 1.5; // a wide screen takes longer
    for (let time = 0; time < most && !isOver() && Math.abs(goal() - w.x) > 3; ) {
      w.dir = Math.sign(goal() - w.x);
      const dt = yield;
      time += dt;
      stride(w, Math.min(speed, Math.abs(goal() - w.x) / Math.max(dt, 0.001)), dt);
    }
  }
  const stay = (w, seconds) => during(seconds, (t, time) => { w.pose = standing(w, time); });
  const fill = (line, j) => line.map((text, i) => {
    const it = j.loot.name[i];
    const isLoud = text === text.toUpperCase().replace('{IT}', '{it}');
    return text.replace('{it}', isLoud ? it.toUpperCase() : it);
  });
  const lasts = ([nl, en]) => clamp(1.2 + Math.max(nl.length, en.length) * 0.045, 1.6, 3.8);
  function speak(w, line, j, seconds) {
    if (!w) return 0;
    const text = fill(line, j);
    const time = seconds || lasts(text);
    for (const one of walkers) if (one !== w && one.scene === w.scene && one.act) one.talk = 0; // one of them talks
    say(w, text, time);
    return time + 0.1;
  }
  function* tells(w, lines, j) {
    for (const line of lines) yield* stay(w, speak(w, line, j));
  }
  // Lines for two: [0 is the officer, 1 the thief, Dutch, English]
  function* script(c, w, lines, j) {
    for (const [who, nl, en] of lines) yield* stay(c, speak(who ? w : c, [nl, en], j));
  }

  // What was taken, on the head of who has it. at: how high instead, in pixels
  function hang(j) {
    const { prop, holder: w } = j;
    if (!prop || !w) return;
    const unit = size() * (w.scale || 1);
    const { body = 0, y = 0, x = 0 } = w.pose || {};
    const lean = body * Math.PI / 180;
    const high = w.sprite ? 46 : 150;
    const px = high * Math.sin(lean) + x;
    const up = j.at ? j.at * (w.sprite ? 0.75 : 1) : (100 + high * Math.cos(lean) - y) * unit;
    j.where = [w.x + w.dir * px * unit, w.lane + (w.lift || 0) + (w.deep || 0) * (72 - w.lane) + up];
    show(j, ...j.where, clamp(body, -60, 90) * w.dir * 0.6);
    prop.style.opacity = Math.min(1, (1 - clamp(w.deep || 0, 0, 1)) * 2.5) * (w.fade ?? 1);
  }
  // The size and the turn come last in the transform: with the scale and rotate of CSS the place shrinks and turns too
  const show = (j, x, up, turn = 0, scale = 1) => { j.prop.style.transform = `translate(${x.toFixed(1)}px, ${(-up).toFixed(1)}px) translate(-50%, 0) rotate(${turn.toFixed(1)}deg) scale(${scale.toFixed(3)})`; };
  // Everybody who can hold it moves like this
  function* carrying(j, act) {
    let dt = 0;
    while (!act.next(dt).done) {
      hang(j);
      point(j);
      dt = yield;
    }
  }
  function grabbed(w, j) {
    j.prop = put(j.loot.html, 'set-prop thief-loot');
    j.prop.style.width = `${j.loot.wide}px`;
    j.loot.take();
    j.holder = w;
    hang(j);
  }
  // It is there again, whatever happened
  function restore(j) {
    if (j.isBack) return;
    j.isBack = true;
    j.holder = null;
    unpin(j);
    j.prop?.remove();
    j.loot.back();
  }
  // Into his pocket, also when it can not fit in there. It is in its place again a while later, when nobody looks at that
  function* pocket(w, j) {
    const { prop, loot } = j;
    const [fromX, fromUp] = j.where;
    const unit = size() * (w.scale || 1);
    j.holder = null;
    unpin(j);
    yield* during(0.8, (t) => {
      const part = t * t * (3 - 2 * t);
      show(j, mix(fromX, w.x + w.dir * 8 * unit, part), mix(fromUp, w.lane + 88 * unit, part), 0, mix(1, 0.08, part));
      w.pose = { rightArm: mix(166, 12, part), leftArm: mix(-166, -12, part) };
    });
    prop.remove();
    j.isBack = true; // for the others this is over
    const since = performance.now();
    const look = setInterval(() => {
      const past = performance.now() - since;
      if (past < 8000) return;
      const { x, wide = 0, high = 0, up = 0 } = loot.home();
      const { left, right } = window.Wereld?.view() || view();
      const isSeen = x + wide / 2 > left && x - wide / 2 < right && !document.hidden;
      if (isSeen && past < 40000) return;
      clearInterval(look);
      loot.back();
      if (isSeen && loot.how === 'up') arrive(loot.el, x, up + high, ['WEER TERUG!', 'BACK AGAIN!']);
    }, 500);
  }
  const finish = (j) => {
    restore(j);
    if (job !== j) return;
    job = null;
    nextAt = performance.now() + BETWEEN;
  };
  const THROW = 260; // no further than this, on a big screen
  // Back to where it belongs, by the thief or the officer
  function* giveBack(w, j) {
    const { loot } = j;
    if (j.isBack || !j.prop) return;
    if (loot.victim && !loot.victim.isRobbed) { // he did not wait
      yield* tells(w, [['Van wie was dit? Dan bewaar ik het even.', 'Whose was this? I will keep it safe then.']], j);
      return yield* pocket(w, j);
    }
    const near = loot.how === 'person' || loot.how === 'low' ? 70 : 0;
    // Somebody can walk on, also out of sight: then all the way to him
    const beside = () => { const { x } = loot.home(); return x - Math.sign(x - w.x) * near; };
    yield* go(w, loot.victim ? beside : inView(beside(), 50), 130);
    const { x } = loot.home();
    if (Math.abs(x - w.x) > THROW * size() / 0.75) { // too far to throw
      yield* tells(w, [['Dat is te ver. Ik breng het straks wel even.', 'That is too far. I will bring it later.']], j);
      return yield* pocket(w, j);
    }
    w.dir = Math.sign(x - w.x) || w.dir;
    const [fromX, fromUp] = j.where;
    unpin(j);
    j.holder = null;
    yield* during(0.7, (t, time) => {
      const to = loot.home();
      show(j, mix(fromX, to.x, t), mix(fromUp, to.up, t) + 60 * 4 * t * (1 - t), Math.sin(t * Math.PI) * 14);
      w.pose = { rightArm: mix(166, 40, t), leftArm: mix(-166, -40, t), y: -Math.sin(Math.min(1, time * 3) * Math.PI) * 8 };
    });
    restore(j);
    if (loot.how === 'up') shake();
    if (loot.victim) loot.victim.isHappy = true;
  }

  // ---------- the map pin ----------
  // It drops out of the sky to where the alarm is. And it knows where the thief is
  function pin(j) {
    if (j.pin) return;
    const el = put('<img src="/assets/Home/speld.png" alt="">', 'thief-pin');
    el.style.width = `${62 * size() / 0.75}px`;
    const { x, up, high = 0 } = j.loot.home();
    j.pin = { el, x, up: up + 700, on: { x, up: j.loot.how === 'in' ? 74 + 150 * size() : up + high * 0.6 }, last: performance.now() };
    point(j);
  }
  function point(j) {
    if (!j.pin) return;
    const { pin } = j;
    const now = performance.now();
    const speed = 1 - Math.exp(-(now - pin.last) / 130);
    pin.last = now;
    const w = pin.isOnThief && j.thief;
    const goal = w ? { x: w.x, up: Math.min(w.lane + (w.lift || 0) + (j.prop && j.holder === w ? (j.where[1] - w.lane) + j.prop.offsetHeight : tall(w) * size()) + 10, building.offsetHeight) } : pin.on;
    pin.x = mix(pin.x, goal.x, speed);
    pin.up = mix(pin.up, goal.up, speed);
    pin.el.style.transform = `translate(${pin.x.toFixed(1)}px, ${(-pin.up - Math.abs(Math.sin(now / 260)) * 9).toFixed(1)}px) translate(-49%, 0)`;
  }
  function unpin(j) {
    if (!j.pin) return;
    const { el } = j.pin;
    j.pin = null;
    el.style.opacity = 0;
    setTimeout(() => el.remove(), 500);
  }

  // ---------- the alarm ----------
  function alarm(j) {
    const { loot } = j;
    if (!loot.el) return;
    const place = loot.home();
    const el = put(`<span class="thief-lamp"></span><span class="friend-words">${window.Eggs.both(fresh([['WIEEE-OE-WIEEE', 'WEEE-OO-WEEE'], ['TRRRRING!', 'BRRRRING!'], ['ALARM! ALARM!', 'ALARM! ALARM!']], 'toon'))}</span>`, 'thief-alarm');
    // The lamp hangs on the building. Is that out of sight, then you only hear it, from the edge of the screen
    const high = loot.how === 'in' ? 250 * size() + 40 : place.up + place.high + 6;
    el.style.transform = `translate(${place.x}px, ${-(loot.el.matches('.thing') ? Math.min(high, place.high - 6) : high)}px)`;
    const { left, right } = window.Wereld?.view() || { left: 0, right: home.clientWidth };
    const words = el.lastChild;
    if (place.x < left) words.prepend('◀ ');
    if (place.x > right) words.append(' ▶');
    words.style.left = `${Math.min(Math.max(place.x + 48, left + 12), right - words.offsetWidth - 12) - place.x}px`;
    setTimeout(() => el.remove(), 7000);
  }
  function witness(j, lines, fan) {
    const one = walkers.find((w) => w !== fan && isFree(w) && isOrdinary(w) && !w.isShy && w.talk <= 0 && Math.abs(w.x - (j.thief?.x || 0)) > 180);
    if (one) say(one, fresh(lines, lines === APPEAL ? 'hulp' : 'getuige'), 2.8);
  }

  // The thief, as long as everybody can see that he has something that is not his
  const inSight = () => {
    const j = job;
    return j?.thief && j.prop && j.isNoticed && !j.isBack && !j.isTripped && j.holder === j.thief && !['hidden', 'gone', 'down', 'sorry'].includes(j.state) ? j : null;
  };
  // Nobody just walks on when he comes by with it. Once for everybody
  function* gasps(w, j) {
    const [how, ...line] = fresh(GASPS, 'schrik van');
    const dir = w.dir;
    const isLoud = walkers.every((one) => one === w || one.talk <= 0 || Math.abs(one.x - w.x) > 260);
    const text = fill(line, j);
    if (isLoud) say(w, text, lasts(text));
    yield* during(isLoud ? lasts(text) + 0.2 : 1.6, (t, time) => {
      if (j.thief) w.dir = Math.sign(j.thief.x - w.x) || w.dir; // his eyes go with him
      const hop = time < 0.3 ? -Math.sin((time / 0.3) * Math.PI) * 26 : 0;
      w.pose = {
        wijst: { rightArm: -96 + Math.sin(time * 16) * 7, leftArm: 12, body: 5, y: hop },
        schrikt: { rightArm: 152 + snap(time, 0.08) * 6, leftArm: -152 + snap(time, 0.08, 1) * 6, body: -7, head: -6, y: hop },
        kijkt: { ...Avatar.move(w.person.avatar, 'idle', time / 2.6), body: 8, head: -5, y: hop },
      }[how];
    });
    w.dir = dir;
  }
  function gasp(w) {
    const j = inSight();
    if (!j || w === j.thief || w === j.loot.victim || w.isCop || w.sprite || w.isShy || isFan(w) || w.person.isAsked || !isFree(w) || Math.abs(w.x - j.thief.x) > 300) return false;
    j.saw ??= new Set();
    if (j.saw.has(w)) return false;
    j.saw.add(w);
    begin(w, gasps(w, j));
    return true;
  }

  // ---------- who was robbed ----------
  function* robbed(v, j) {
    const { dir } = v;
    const { loot } = j;
    v.isRobbed = true;
    v.isHappy = false;
    try {
      // He does not see it coming
      for (let time = 0; !j.isTaken && !j.over && j.loot === loot && time < 25; time += yield) v.pose = { ...Avatar.move(v.person.avatar, 'idle', time / 2.6), rightArm: -58, head: 14 };
      if (j.loot !== loot) return; // he tries something else
      if (j.isTaken && j.isNoticed) {
        yield* stay(v, 0.5);
        v.dir *= -1;
        speak(v, ['POLITIE! HOUD DE DIEF!', 'POLICE! STOP THIEF!'], j, 2.2);
        yield* during(2.2, (t, time) => { v.pose = { rightArm: 150 + snap(time, 0.08) * 16, leftArm: -150 + snap(time, 0.08, 1) * 16, y: -Math.abs(Math.sin(time * 9)) * 12 }; });
        yield* stay(v, speak(v, j.loot.shout, j));
      }
      for (let time = 0; !v.isHappy && !j.isBack && time < 75; time += yield) v.pose = standing(v, time);
      if (v.isHappy) {
        yield* during(0.5, () => { v.pose = { rightArm: -60, leftArm: -50 }; });
        yield* stay(v, speak(v, j.isNoticed ? fresh(THANKS, 'dank') : ['Hé, die lag achter me? Bedankt!', 'Hey, was that behind me? Thanks!'], j));
      }
    } finally {
      v.isRobbed = false;
      v.dir = dir;
    }
  }

  // ---------- the thief ----------
  function* rob(w, j) {
    const { dir } = w;
    const { loot } = j;
    if (!w.sprite && w.person.avatar.parts.head.item !== 'Crimineel') wear(w, 'mask');
    w.caught = () => { // you clicked on him
      if (!j.isTaken || j.isTripped || j.isBack || ['down', 'gone'].includes(j.state)) return;
      j.isTripped = true;
      unlock('burgerarrest');
    };
    // Player 1 can fight with him: js/speler.js. He wins: the same as a click
    const foe = {
      kind: 'dief', x: () => w.x, foe: w.sprite ? null : { parts: w.parts, avatar: w.person.avatar },
      isOpen: () => Boolean(w.caught) && !foe.isDone && j.isTaken && !j.isTripped && !j.isBack && !['down', 'gone', 'hidden'].includes(j.state) && !(w.deep > 0) && !(w.lift > 60),
      end(how) {
        if (how === 'won') return w.caught?.();
        foe.isDone = how === 'lost';
        if (how === 'lost') speak(w, ['Ha! Tot nooit!', 'Ha! See you never!'], j, 1.6);
      },
    };
    window.Vijanden?.push(foe);
    try {
      yield* carrying(j, crime(w, j));
    } finally {
      undress(w);
      if (j.hide) j.hide.remove();
      w.el.classList.remove('is-boxed', 'is-statue');
      if (window.Vijanden?.includes(foe)) window.Vijanden.splice(window.Vijanden.indexOf(foe), 1);
      Object.assign(w, { caught: null, deep: 0, lift: 0 });
      j.thief = null;
      j.over = true;
      if (j.state !== 'gone') w.dir = dir;
      if (!j.cop && !j.isAway) (j.isKeeper && j.state === 'gone' && j.prop ? renew : finish)(j);
    }
  }

  function* crime(w, j) {
    const { end } = j;
    // Very normal
    for (const way of [1, -1, 1]) {
      w.dir *= way;
      yield* during(0.45, () => { w.pose = { head: -6, rightArm: 6, leftArm: -6 }; });
    }
    yield* stay(w, speak(w, fresh(PLANS, 'plan'), j));
    while (true) {
      yield* attempt(w, j);
      if (j.isTaken || j.state === 'gone') break;
      j.tried.add(j.loot.name[0]);
      j.tries -= 1;
      const next = j.tries > 0 && another(w, j);
      if (!next) return void (yield* tells(w, [fresh(QUIT, 'opgeven')], j));
      j.loot.back();
      j.loot = next;
      next.hold?.();
      yield* tells(w, [fresh(NEXT, 'volgende')], j);
    }
    if (!j.isTaken) return;
    const { loot } = j;
    if (!j.isNoticed) return yield* regret(w, j);

    if (!loot.victim) alarm(j);
    pin(j);
    const cop = patrolling();
    const fan = walkers.find((one) => one !== w && isFan(one) && isFree(one));
    witness(j, fan && !cop ? APPEAL : WITNESS, fan);
    if (fan) begin(fan, mistaken(fan, cop));
    if (cop) {
      cop.act?.return(); // whatever he was doing
      j.cop = cop;
      setTimeout(() => { if (j.pin) j.pin.isOnThief = true; }, 1600);
      begin(cop, chase(cop, j));
    } else {
      call = { at: performance.now() + mix(...LATE, Math.random()) * 1000 * (end ? 0.6 : 1), job: j };
      j.isAway = true; // the police has it from here
    }
    yield* stay(w, speak(w, fan && !cop ? fresh(RELIEF, 'opgelucht') : fresh(ALARM, 'schrik'), j, fan && !cop ? 2.4 : 1.7));
    if (cop) yield* flee(w, j);
    else if (end ? ['verstopt', 'ontkomt', 'gemist'].includes(end) : Math.random() < 0.4) yield* hide(w, j);
    else yield* vanish(w, j);
  }

  function* attempt(w, j) {
    const { loot } = j;
    if (loot.victim) {
      if (loot.victim.act || !walkers.includes(loot.victim)) return void (yield* tells(w, [['Hij loopt weg. Dan niet.', 'There goes my victim. Never mind.']], j));
      begin(loot.victim, robbed(loot.victim, j));
    }
    let time = 0;
    const sneak = go(w, () => loot.x, Math.max(78, Math.abs(loot.x - w.x) / 14));
    while (true) {
      const dt = yield;
      time += dt;
      if (sneak.next(dt).done) break;
      w.pose = sneaking(time);
    }
    if (Math.abs(loot.x - w.x) > 40) return void (yield* tells(w, [['Te ver lopen. Ik steel wel iets dichterbij.', 'Too far to walk. I will steal something closer.']], j)); // never through a wall
    if (loot.victim) w.dir = loot.victim.dir;
    yield* TAKE[loot.how](w, j);
  }

  // Pull at something. The css may have centred it with translate too, so on top of that
  function puller(el) {
    const [x, y = '0px'] = getComputedStyle(el).translate.replace('none', '0px').split(' ');
    return (right, down) => { el.style.translate = `calc(${x} + ${right}px) calc(${y} + ${down}px)`; };
  }
  const TAKE = {
    * up(w, j) {
      const { loot } = j;
      const high = () => Math.max(10, loot.home().up + 6 - w.lane - tall(w) * size());
      yield* during(0.55, (t) => {
        w.lift = high() * Math.sin(t * Math.PI / 2);
        w.pose = { rightArm: 170, leftArm: -170, rightLeg: 24 * t, leftLeg: -24 * t };
      });
      const { el } = loot;
      const pull = puller(el);
      yield* during(1.9, (t, time) => {
        w.lift = high();
        w.pose = { rightArm: 172, leftArm: -172, rightLeg: Math.sin(time * 11) * 34, leftLeg: -Math.sin(time * 11) * 34, x: snap(time, 0.07) * 4 };
        pull(snap(time, 0.07) * 3 * t, 3 * t);
      });
      el.style.translate = '';
      const isStuck = fails(j, 0.3);
      const from = w.lift;
      if (!isStuck) taken(w, j);
      yield* during(0.4, (t) => {
        w.lift = from * (1 - t * t);
        w.pose = isStuck ? lying(t) : hands(w, { rightLeg: 14, leftLeg: -14 });
      });
      w.lift = 0;
      shake();
      if (isStuck) {
        yield* during(0.8, () => { w.pose = lying(); });
        yield* tells(w, [fresh(STUCK, 'vast')], j);
      } else yield* boast(w, j);
    },
    * in(w, j) { // the building can move meanwhile, when the window gets another size
      if (fails(j, 0.3)) {
        yield* during(1.6, (t, time) => { w.pose = { rightArm: -86, body: 8, x: snap(time, 0.06) * 4 }; });
        return void (yield* tells(w, [fresh(LOCKED, 'dicht')], j));
      }
      yield* during(0.9, (t) => {
        w.x = j.loot.x;
        w.deep = t;
        w.pose = Avatar.move(w.person.avatar, 'walk', t * 2);
      });
      const words = put(window.Eggs.both(fresh([['RAMMEL RAMMEL', 'RATTLE RATTLE'], ['Oeps.', 'Oops.'], ['KRAAAK', 'CREEEAK']], 'binnen')), 'friend-words');
      try {
        words.style.transform = `translate(${w.x}px, -${190 * size() + 40}px)`;
        yield* during(1.5, () => { w.x = j.loot.x; });
      } finally {
        words.remove();
      }
      taken(w, j);
      yield* during(0.9, (t) => {
        w.x = j.loot.x;
        w.deep = 1 - t;
        w.pose = hands(w, Avatar.move(w.person.avatar, 'walk', t * 2));
      });
      w.deep = 0;
      yield* boast(w, j);
    },
    // On the roof lies a logo. It sleeps
    * roof(w, j) {
      const { head, canvas, wake } = window.Wakker;
      const high = () => placeOf(head).up - w.lane;
      const jump = (from, to, seconds) => during(seconds, (t) => {
        w.x = j.loot.x;
        w.lift = mix(from(), to(), t) + 70 * size() * 4 * t * (1 - t);
        w.pose = { rightArm: 160, leftArm: -160, rightLeg: 30 * Math.sin(t * 9), leftLeg: -30 * Math.sin(t * 9) };
      });
      const half = () => high() * 0.45;
      const up = (time) => { w.x = j.loot.x; w.lift = high(); return time; };
      yield* jump(() => 0, half, 0.6);
      yield* jump(half, high, 0.6);
      w.dir = -1;
      const talk = function* (line) {
        const seconds = speak(w, line, j);
        yield* during(seconds, (t, time) => { up(); w.pose = standing(w, time); });
      };
      const pull = puller(canvas);
      try {
        yield* talk(fresh([['Een gouden logo. Met een kroon!', 'A golden logo. With a crown!'], ['Dit logo is vast veel waard.', 'This logo must be worth a lot.']], 'logo'));
        yield* during(2.2, (t, time) => {
          up();
          w.pose = { body: -10 + snap(time, 0.08) * 6, rightArm: -84, leftArm: -78 };
          pull(snap(time, 0.06) * 5, -Math.abs(snap(time, 0.1, 1)) * 5);
        });
        canvas.style.translate = '';
        yield* talk(['Hij zit vast. Snurkt dit logo?', 'It is stuck. Is this logo snoring?']);
        w.talk = 0;
        wake(pick([['Dat is geen logo. Dat ben IK.', 'That is not a logo. That is ME.'], ['Wie trekt er aan mijn kroon?!', 'Who is pulling my crown?!']]));
        yield* during(1.5, (t, time) => { up(); w.pose = { rightArm: 140 + snap(time, 0.06) * 8, leftArm: -140, head: -12, y: -Math.abs(Math.sin(time * 14)) * 6 }; });
      } finally {
        canvas.style.translate = '';
      }
      // And there he goes
      shake();
      j.state = 'gone';
      speak(w, fresh([['WAAAAAH!', 'WAAAAAH!'], ['Ik heb SPIJIJIJT!', 'I am SORRYYYY!']], 'vlucht'), j, 1.4);
      const [x, y] = [w.x, w.lift];
      const far = view().right + 260 - x;
      yield* during(1.7, (t) => {
        w.x = x + far * t;
        w.lift = y + 620 * t - 300 * t * t;
        w.pose = { body: 1500 * t, rightArm: 150, leftArm: -150, rightLeg: 40, leftLeg: -40 };
      });
      w.lift = 0;
      w.x = view().right + 260;
      w.dir = 1;
      wake(fresh([['En nu weer slapen.', 'And now back to sleep.'], ['Pakketje onderweg.', 'Parcel on its way.'], ['Afstand: heel ver. Nieuw record.', 'Distance: very far. New record.']], 'worp'));
    },
    * low(w, j) {
      yield* during(0.7, (t) => { w.pose = { body: 44 * t, rightArm: -60 * t, leftArm: -50 * t }; });
      taken(w, j);
      yield* boast(w, j);
    },
    * person(w, j) {
      if (fails(j, 0.25)) {
        const { victim } = j.loot;
        yield* during(0.8, () => { w.pose = { body: 10, rightArm: -86, head: 6 }; });
        victim.dir = Math.sign(w.x - victim.x) || 1;
        yield* tells(victim, [['Kan ik u helpen?', 'Can I help you?']], j);
        return void (yield* tells(w, [fresh([['Eh. Er zat een spin. Hij is weg.', 'Er. There was a spider. It is gone.'], ['Ik eh... meet zakken. 14 centimeter. Fijne dag.', 'I er... measure pockets. 14 centimetres. Have a nice day.'], ['Sorry, ik dacht dat dit mijn hand was.', 'Sorry, I thought this was my hand.']], 'betrapt')], j));
      }
      yield* during(1.1, (t, time) => { w.pose = { body: 10, rightArm: -86 + Math.sin(time * 8) * 6, leftArm: -20, head: 6 }; });
      taken(w, j);
      yield* stay(w, 0.5);
    },
  };
  // Not for long when the police is looking
  function* boast(w, j) {
    const act = stay(w, speak(w, fresh(GOT, 'hebbes'), j));
    for (let time = 0, dt = 0; !act.next(dt).done && !(j.isNoticed && time > 0.8 && patrolling()); time += dt) dt = yield;
  }
  function taken(w, j) {
    j.isNoticed = j.end ? j.end !== 'spijt' : Boolean(patrolling()) || Math.random() < 0.94;
    grabbed(w, j);
    j.isTaken = true;
  }

  // Nobody saw it, only he did himself
  function* regret(w, j) {
    const { left, right } = view();
    yield* go(w, w.x < (left + right) / 2 ? inView(w.x + 230) : inView(w.x - 230), 95, () => j.isTripped);
    if (j.isTripped) return yield* fallen(w, j);
    yield* tells(w, fresh(CONSCIENCE, 'geweten'), j);
    yield* giveBack(w, j);
    yield* tells(w, [fresh([['Zo. Dat voelt beter dan stelen.', 'There. That feels better than stealing.'], ['Misdaad is niks voor mij. Ik word bakker.', 'Crime is not for me. I will become a baker.'], ['Niemand heeft wat gezien? Mooi. Ook dit niet.', 'Nobody saw a thing? Good. Not this either.']], 'klaar')], j);
  }

  // Over the officer
  function* leap(w, j, way) {
    w.dir = way;
    const from = w.x;
    yield* during(0.9, (t) => {
      w.x = mix(from, inView(from + way * 300 * size()), t);
      w.lift = 230 * size() * 4 * t * (1 - t);
      w.pose = hands(w, { rightLeg: 40 * Math.sin(t * 9), leftLeg: -40 * Math.sin(t * 9) });
    });
    w.lift = 0;
  }
  // To the edge of the screen. Is the officer in the way, then he does not just run past him. edge: how far from it he stops
  function* dash(w, j, way, edge, speed) {
    const isBlocked = () => { const ahead = (j.cop.x - w.x) * way; return ahead > 0 && ahead < 110 * size() / 0.75; };
    for (let turn = 0; turn < 3 && !j.isTripped; turn++) {
      yield* go(w, () => (way > 0 ? view().right - edge : view().left + edge), speed, () => j.isTripped || (turn < 2 && isBlocked()));
      if (j.isTripped || turn === 2 || !isBlocked()) return;
      yield* leap(w, j, way);
    }
  }
  // Down the street, with the officer behind him. He does not turn round at the edge: he is caught on the way, or he is gone
  function* flee(w, j) {
    const { cop } = j;
    const isCaught = j.end ? !['ontsnapt', 'houdt'].includes(j.end) : Math.random() < 0.6;
    const speed = 235 * size() / 0.75;
    let way = w.x < cop.x ? -1 : 1;
    const room = () => (way > 0 ? view().right - w.x : w.x - view().left);
    if (Math.abs(w.x - cop.x) < 40 || room() < Math.min(420, width() * 0.35)) way = w.x < center() ? 1 : -1; // over the officer, when there is more street on that side
    if (!j.isTripped && !isCaught) {
      yield* dash(w, j, way, 150, speed);
      if (!j.isTripped) {
        if (!j.isKeeper) yield* loose(w, j);
        return yield* away(w, j, way, speed * 1.15);
      }
    }
    if (!j.isTripped) yield* dash(w, j, way, Math.max(110, room() * (0.2 + Math.random() * 0.25)), speed);
    if (!j.isTripped) {
      const how = window.Afwisseling.choose(['duik', 'struikel', 'moe'], { group: 'boef gepakt', must: true });
      if (how === 'duik') { // the officer jumps on him
        j.isSlow = true;
        yield* go(w, () => (way > 0 ? view().right - 60 : view().left + 60), speed * 0.55, () => j.isTripped || j.isTackled);
        for (let time = 0; !j.isTripped && !j.isTackled && time < 2.5; time += yield) w.pose = standing(w, time);
      }
      if (how === 'moe' && !j.isTripped) {
        speak(w, fresh(TIRED, 'moe'), j, 2.6);
        yield* during(1.6, (t, time) => { w.pose = hands(w, { body: 26, head: 10, y: Math.sin(time * 14) * 3 }); });
        Object.assign(j, { state: 'down', isUp: true });
        return yield* obey(w, j);
      }
    }
    yield* fall(w, j);
    yield* obey(w, j);
  }
  function* loose(w, j) { // it falls on the street
    const [x, up] = j.where;
    j.holder = null;
    j.where = [x, w.lane];
    speak(w, ['Oeps. Laat maar!', 'Oops. Keep it!'], j, 1.4);
    yield* during(0.35, (t) => {
      stride(w, 60, 0.016);
      show(j, x, mix(up, w.lane, t * t), 0);
    });
  }
  // Off the screen. An officer who sees him go on the last bit comes after him: then he is not gone yet
  function* away(w, j, way, speed) {
    const { cop } = j;
    const isSpotted = () => j.cop !== cop && isShown(w);
    Object.assign(j, { state: 'gone', way, pace: speed });
    j.wanted = w.sprite ? BURGLAR_FACE : w.person.avatar;
    j.wantedPerson = w.person;
    yield* go(w, () => (way > 0 ? view().right + 130 : view().left - 130), speed, isSpotted);
    if (isSpotted()) {
      Object.assign(j, { state: 'run', wanted: null });
      return yield* flee(w, j);
    }
    if (!document.hidden) unlock('ontsnapt');
    w.dir = way;
    if (j.holder !== w) return;
    j.holder = null;
    j.prop.style.visibility = 'hidden';
  }
  function* fall(w, j) {
    yield* during(0.6, (t) => {
      w.x = clamp(w.x + w.dir * 1.4 * (1 - t), view().left + 60, view().right - 60);
      w.pose = lying(t);
      j.at = mix(250, 74, t) * size();
    });
    shake();
    j.state = 'down';
    if (j.isTripped) speak(w, j.isWet ? fresh(WET, 'nat') : fresh(TRIPPED, 'klik'), j, 2.4);
  }
  // He does what the officer says
  function* obey(w, j) {
    for (let time = 0; !j.over && time < 80; time += yield) {
      if (j.goal !== null) {
        yield* go(w, j.goal, 120);
        j.goal = null;
      }
      w.pose = j.isUp ? { ...standing(w, time), head: 12 } : lying();
      if (j.isUp && w.x !== j.cop?.x && j.cop) w.dir = Math.sign(j.cop.x - w.x);
    }
  }
  // Your click, and no police yet: he brings it back himself
  function* fallen(w, j) {
    j.isSorry = true;
    yield* fall(w, j);
    yield* during(2.4, () => { w.pose = lying(); });
    j.at = null;
    j.state = 'sorry';
    yield* tells(w, [['Oké, oké. Ik breng het terug.', 'Okay, okay. I will take it back.']], j);
    yield* giveBack(w, j);
    yield* tells(w, [['Niet tegen de politie zeggen.', 'Do not tell the police.']], j);
    j.isSolved = true;
  }

  // He has a head start, and the police has a car
  function* vanish(w, j) {
    const way = w.x < center() ? 1 : -1; // the long way, so you can stop him
    const speed = 190 * size() / 0.75;
    yield* go(w, () => (way > 0 ? view().right - 90 : view().left + 90), speed, () => j.isTripped || j.isNear);
    if (j.isNear) return yield* flee(w, j);
    if (j.isTripped) return yield* fallen(w, j);
    yield* away(w, j, way, speed);
  }

  function* hide(w, j) {
    const kind = fresh(Object.keys(HIDES), 'plek');
    const x = inView(w.x + (w.x < center() ? 1 : -1) * Math.min(300, width() * 0.3), 90);
    yield* go(w, x, 190 * size() / 0.75, () => j.isTripped || j.isNear);
    if (j.isNear) return yield* flee(w, j);
    if (j.isTripped) return yield* fallen(w, j);
    j.state = 'hidden';
    j.kind = kind;
    const scale = size();
    if (kind !== 'standbeeld') {
      j.hide = put(ART[kind], 'set-prop thief-hide');
      j.hide.style.width = `${(kind === 'doos' ? 150 : 130) * scale}px`;
      j.hide.style.transform = `translate(${w.x}px, ${-w.lane + 4}px) translate(-50%, 0) rotate(var(--turn, 0deg))`;
    }
    if (kind === 'doos') {
      w.el.classList.add('is-boxed');
      j.at = 190 * scale;
    }
    if (kind === 'standbeeld') w.el.classList.add('is-statue');
    const still = kind === 'struik' ? { body: 0, high: 0.82, head: 8 } : { rightArm: 166, leftArm: -166 };
    let next = 1;
    for (let time = 0; time < 50 && !j.isFound && !j.isMissed && !j.isTripped; time += yield) {
      w.pose = kind === 'standbeeld' ? still : hands(w, still);
      if (j.hide) j.hide.style.setProperty('--turn', `${Math.sin(time * 14) * (Math.sin(time * 1.3) > 0.8 ? 2 : 0)}deg`);
      if (time > next && !j.cop) {
        speak(w, fresh(HIDDEN, 'wachten'), j);
        next = time + 6.5;
      }
    }
    // The officer did not find him. He stays there until he is out of sight, but not for ever
    for (let time = 0; j.isMissed && !j.isTripped && time < 15 && walkers.some((one) => one.isCop && isShown(one)); time += yield) w.pose = kind === 'standbeeld' ? still : hands(w, still);
    const isFound = j.isFound && !j.isTripped;
    if (!isFound) yield* stay(w, 0.6);
    j.hide?.remove();
    j.hide = null;
    j.at = null;
    w.el.classList.remove('is-boxed', 'is-statue');
    if (isFound && j.isBolting) { // found, but not caught
      const way = j.cop && j.cop.x > w.x ? -1 : 1;
      const speed = 245 * size() / 0.75;
      j.state = 'run';
      speak(w, fresh(BOLT, 'ervandoor'), j, 1.6);
      yield* go(w, () => (way > 0 ? view().right - 110 : view().left + 110), speed, () => j.isTripped);
      if (!j.isTripped) {
        if (!j.isKeeper) yield* loose(w, j);
        return yield* away(w, j, way, speed);
      }
    }
    if (isFound || (j.isTripped && j.cop)) {
      if (j.isTripped) yield* fall(w, j);
      j.state = 'down';
      j.isUp = isFound && !j.isTripped;
      return yield* obey(w, j);
    }
    if (j.isTripped) return yield* fallen(w, j);
    yield* tells(w, [['Hij is weg. Ik heb gewonnen!', 'He is gone. I won!']], j);
    if (j.isKeeper) {
      j.state = 'run';
      const proud = tells(w, fresh(MINE, 'buit'), j);
      for (let dt = 0; !j.cop && !proud.next(dt).done;) dt = yield;
      const way = w.x < center() ? -1 : 1;
      if (!j.isTripped) yield* go(w, () => (way > 0 ? view().right - 90 : view().left + 90), 115, () => j.isTripped || j.cop);
      if (j.cop && !j.isTripped) return yield* flee(w, j);
      if (j.isTripped) return yield* fallen(w, j);
      return yield* away(w, j, way, 115);
    }
    yield* tells(w, fresh(CONSCIENCE.slice(1), 'geweten'), j);
    yield* giveBack(w, j);
  }
  // Nobody of the police is there any more. A new one drops into its place
  function renew(j) {
    setTimeout(() => {
      finish(j);
      const { el, how } = j.loot;
      if (how !== 'up' || !el?.isConnected) return;
      const { x, up, high } = j.loot.home();
      arrive(el, x, up + high, ['NIEUW!', 'NEW!']);
    }, 4000);
  }
  // It drops into its place while you look
  function arrive(el, x, up, line) {
    if (!el?.isConnected) return;
    el.animate([{ transform: 'translateY(-140px)', opacity: 0 }, { transform: 'none', opacity: 1, offset: 0.7 }, { transform: 'translateY(-10px)', offset: 0.85 }, { transform: 'none' }], { duration: 800, easing: 'ease-in' });
    const words = put(window.Eggs.both(line), 'friend-words');
    words.style.transform = `translate(${inView(x, 60)}px, ${-(up + 6)}px)`;
    setTimeout(() => words.remove(), 2200);
  }
  // The officer puts a new one in the place of what the thief kept
  function* replace(c, j) {
    for (let time = 0; j.thief && time < 8; time += yield) c.pose = standing(c, time); // until he is out of sight
    yield* tells(c, fresh(KEPT, 'gehouden'), j);
    j.at = null;
    j.holder = c;
    j.prop.style.visibility = '';
    yield* giveBack(c, j);
    yield* putUp(c, j);
  }

  // ---------- wanted ----------
  // He got away: the officer hangs a poster on what is close to him, by the poster maker of /avatar (js/gezocht.js). After a while it
  // blows away, or the thief comes back for it. He thinks it is a nice picture
  const HANGS = [180, 360]; // seconds, somewhere between these two
  const POSTER = 96; // how wide on a big screen, in pixels
  const BURGLAR_FACE = Avatar.clean({ name: 'Inbreker', parts: Object.fromEntries(Object.keys(Avatar.PARTS).map((part) => [part, { item: 'Crimineel' }])) });
  let maker = null;
  const load = (src) => new Promise((done, reject) => { document.head.append(Object.assign(document.createElement('script'), { src, onload: done, onerror: reject })); });
  const drawn = (avatar, crime) => {
    maker ??= window.Gezocht ? Promise.resolve() : load('/js/gezocht-teksten.js').then(() => load('/js/gezocht.js'));
    return maker.then(() => window.Gezocht.draw(avatar, document.documentElement.lang === 'en' ? 'en' : 'nl', crime));
  };
  let hanging = null; // { el, x, trace }
  const WALL = 78;
  // What you can stick something on, next to the building: how far along the picture of js/wereld.js
  const BOARDS = { tree: 0.5, barn: 0.5, bakery: 0.3, lighthouse: 0.5, 'door-99': 0.5, 'door-100': 0.5, 'door-101': 0.5 };
  // The closest one that you can see, or nobody would know that he hangs there: { x, isWall }
  function boardFor(from) {
    const ground = road.getBoundingClientRect().left;
    const all = [{ x: window.Graffiti?.spot?.(from).x ?? inView(from, 90), isWall: true }];
    for (const el of document.querySelectorAll('.thing')) {
      const part = BOARDS[el.dataset.art];
      const box = part && el.getBoundingClientRect();
      if (box) all.push({ x: box.left - ground + box.width * part, isWall: false });
    }
    const { left, right } = view();
    const seen = all.filter(({ x }) => x > left + 50 && x < right - 50);
    return (seen.length ? seen : all).sort((a, b) => Math.abs(a.x - from) - Math.abs(b.x - from))[0];
  }
  // crime: what the visitor took as player 1. Then it is his own poster: it stays longer, and nobody comes to take it
  function hangPoster(from, avatar, person = null, crime = null) {
    if (hanging) hanging.drop();
    const { x } = boardFor(from);
    for (const old of [...(window.Sporen?.list || [])]) if (old.isWall && Math.abs(old.x - x) < 130) window.Sporen.drop(old);
    const el = put(`<button type="button" aria-label="${document.documentElement.lang === 'en' ? 'Wanted poster' : 'Opsporingsposter'}"></button>`, 'set-prop opsporing');
    el.style.width = `${POSTER * size() / 0.75}px`;
    el.style.transform = `translate(${x}px, ${-WALL}px) translate(-50%, 0)`;
    const button = el.firstChild;
    button.addEventListener('click', () => el.classList.toggle('is-big')); // to read it
    drawn(avatar, crime).then((canvas) => button.append(canvas)).catch(() => mine.drop());
    const mine = hanging = {
      el, x, avatar, person, seen: 0, seers: new WeakSet(),
      drop() { // the wind takes it
        if (hanging !== mine) return;
        hanging = null;
        clearTimeout(mine.timer);
        el.classList.remove('is-big');
        window.Sporen?.drop(mine.trace);
        if (window.Sans?.blow) window.Sans.blow(el, x, WALL);
        else el.remove();
      },
    };
    mine.trace = window.Sporen?.leave({ tag: 'opsporing', name: ['een opsporingsposter', 'a wanted poster'], isWall: true, x, remove: () => mine.drop() }, walkers);
    const end = () => {
      if (hanging !== mine) return;
      if (mine.trace?.isBusy || mine.trace?.wants || el.classList.contains('is-big')) return void (mine.timer = setTimeout(end, 4000)); // somebody reads it
      endPoster();
    };
    mine.isPlayer = Boolean(crime);
    mine.timer = setTimeout(end, (HANGS[0] + Math.random() * (HANGS[1] - HANGS[0])) * (crime ? 3000 : 1000));
    if (!crime) herkend?.comeBack(mine, person);
    return mine;
  }
  function endPoster(how) {
    const mine = hanging;
    if (!mine) return;
    const near = walkers.find((one) => isFree(one) && !one.isCop && (one.sprite || one.person.avatar.parts.head.item === 'Crimineel') && Math.abs(one.x - mine.x) < 500);
    if (mine.isPlayer || how === 'waait' || (!how && !near && Math.random() < 0.6) || isStage()) return mine.drop();
    if (near) return void begin(near, collect(near, mine));
    mine.timer = setTimeout(() => mine.drop(), 40000); // when he does not come
    add({ avatar: Avatar.random(), lines: BURGLAR_LINES, role: 'verzamelaar', isSprite: true }, pick(['left', 'right'])).then((w) => {
      if (hanging === mine) begin(w, collect(w, mine));
    }).catch(() => {});
  }
  function* collect(w, mine) {
    const tell = function* (line) {
      say(w, line, lasts(line));
      yield* stay(w, lasts(line) + 0.1);
    };
    clearTimeout(mine.timer);
    if (mine.trace) mine.trace.isBusy = true;
    try {
      yield* go(w, mine.x + 40, 95);
      w.dir = -1;
      if (hanging !== mine) return;
      yield* tell(fresh([['Hé. Dat ben ik!', 'Hey. That is me!'], ['Zoveel koekjes? Voor MIJ?', 'That many biscuits? For ME?']], 'poster'));
      yield* tell(fresh([['Mijn goede kant. Die komt boven de bank.', 'My good side. This goes above the sofa.'], ['Moeder zal trots zijn.', 'Mother will be proud.'], ['Als ik mezelf aangeef, krijg ik dan de koekjes?', 'If I turn myself in, do I get the biscuits?']], 'poster2'));
      if (hanging !== mine) return;
      hanging = null;
      window.Sporen?.drop(mine.trace);
      mine.el.classList.remove('is-big');
      const from = [mine.x, WALL];
      const to = () => [w.x, w.lane + tall(w) * size() + 4];
      const place = (x, up, turn) => { mine.el.style.transform = `translate(${x}px, ${-up}px) translate(-50%, 0) rotate(${turn}deg) scale(0.8)`; };
      yield* during(0.6, (t) => {
        w.pose = { rightArm: 160, leftArm: -160 };
        place(mix(from[0], to()[0], t), mix(from[1], to()[1], t), 0);
      });
      w.dir = w.x < center() ? -1 : 1;
      const way = w.dir;
      const off = (speed) => go(w, () => (way > 0 ? view().right + 140 : view().left - 140), speed);
      let act = off(170);
      let dt = 0;
      let time = 0;
      mine.isCarried = true;
      if (mine.isWatched) add({ avatar: Avatar.random(), lines: COP_LINES, role: 'cop' }, w.x - way * 240).catch(() => {}); // for the console
      while (!mine.isCaught && !act.next(dt).done) {
        place(...to(), Math.sin(w.step * 2) * 4);
        dt = yield;
        time += dt;
        if (mine.cop || time < 0.5 || job || call) continue;
        // That is stealing too, and an officer who is close sees it
        const cop = walkers.find((one) => one.isCop && one !== w && !one.isPlayer && one.going === 'walk' && (!one.act || one.isPatrol) && Math.abs(one.x - w.x) < 420);
        if (!cop) continue;
        mine.cop = cop;
        cop.act?.return();
        begin(cop, evidence(cop, w, mine));
        act = off((Math.random() < 0.65 ? 120 : 240) * size() / 0.75);
      }
      mine.isCarried = false;
      if (mine.isCaught) {
        w.dir = Math.sign(mine.cop.x - w.x) || 1;
        const line = fresh([['Maar het is zo\'n goede foto van mij!', 'But it is such a good picture of me!'], ['Ik wilde hem laten inlijsten.', 'I wanted to have it framed.'], ['Hij hing scheef. Ik help.', 'It was crooked. I am helping.']], 'poster3');
        say(w, line, lasts(line));
        const wait = stay(w, lasts(line));
        for (let step = 0; !wait.next(step).done; step = yield) place(...to(), 0);
        mine.isReturned = true;
      }
    } finally {
      if (hanging === mine) mine.drop();
      else mine.el.remove();
    }
  }

  // He takes his own wanted poster along. The officer goes after him, and hangs it up again
  let hunt = null; // for the vlogger, like a robbery
  function* evidence(c, w, mine) {
    c.isPatrol = false;
    const line = fresh([['HÉ! DAT IS BEWIJS!', 'HEY! THAT IS EVIDENCE!'], ['Die poster is van de politie! En jij eigenlijk ook!', 'That poster belongs to the police! And so do you, really!'], ['Wacht eens. Jij lijkt op die poster.', 'Wait a minute. You look like that poster.']], 'bewijs');
    say(c, line, lasts(line));
    const news = hunt = { thief: w, loot: { name: ['zijn eigen poster', 'his own poster'] }, state: 'run' };
    for (let time = 0; time < 9 && mine.isCarried && walkers.includes(w); ) {
      const far = w.x - c.x;
      const dt = yield;
      time += dt;
      c.dir = Math.sign(far) || c.dir;
      if (Math.abs(far) < 70 * size() / 0.75) mine.isCaught = true;
      else stride(c, 215 * size() / 0.75, dt);
      if (mine.isCaught) break;
    }
    news.state = mine.isCaught ? 'down' : 'gone';
    hunt = null;
    if (mine.isCaught) for (let time = 0; time < 5 && !mine.isReturned && walkers.includes(w); time += yield) c.pose = { ...standing(c, time), rightArm: -80 };
    const words = mine.isCaught ? fresh([['Hier met die poster. En ga je schamen.', 'Give me that poster. And be ashamed.'], ['Volgende keer hang ik jou ernaast.', 'Next time I will hang you next to it.']], 'terug') : fresh([['Geeft niks. Ik heb er nog vierhonderd.', 'Never mind. I have four hundred more.'], ['Hij steelt zijn eigen poster. Dat moet op de poster.', 'He steals his own poster. That has to go on the poster.']], 'terug2');
    c.talk = 0;
    say(c, words, lasts(words));
    yield* stay(c, lasts(words));
    if (!hanging && !isStage()) {
      const { x } = boardFor(c.x);
      yield* go(c, x + 52, 140);
      c.dir = -1;
      yield* during(1.1, (t, time) => { c.pose = { rightArm: -128 + Math.sin(time * 16) * 14, leftArm: -110 }; });
      if (!hanging) hangPoster(x, mine.avatar, mine.person);
    }
  }

  // The officer does it
  function* putUp(c, j) {
    if (!j.wanted || !window.Sporen) return;
    const { x, isWall } = boardFor(c.x);
    yield* go(c, x + 52, 140);
    c.dir = -1;
    yield* tells(c, [fresh([['Dan doen we het op papier.', 'Then we do it on paper.'], ['Iedereen moet weten hoe hij eruitziet.', 'Everybody has to know what he looks like.']], 'plakken')], j);
    yield* during(1.1, (t, time) => { c.pose = { rightArm: -128 + Math.sin(time * 16) * 14, leftArm: -110 }; });
    hangPoster(x, j.wanted, j.wantedPerson);
    const outside = isWall ? [] : [['De eigenaar vindt het vast goed.', 'The owner will not mind, I am sure.'], ['Hier komt iedereen langs. Vooral ik.', 'Everybody passes here. Mostly me.']];
    yield* stay(c, speak(c, fresh([...outside, ['Zo. Hij hangt recht. Bijna.', 'There. It is straight. Almost.'], ['De beloning is in koekjes. Meer hadden we niet.', 'The reward is in biscuits. We had nothing else.']], 'geplakt'), j));
  }
  window.Opsporing = (x, avatar, crime) => hangPoster(x, avatar, null, crime); // js/vingers.js: player 1 got away
  // For player 1, who tears it off
  window.Opsporing.near = (x) => (hanging && !hanging.trace?.isBusy && Math.abs(hanging.x - x) < 75 ? hanging : null);
  window.Opsporing.tear = (w) => {
    const mine = hanging;
    hanging = null;
    clearTimeout(mine.timer);
    window.Sporen?.drop(mine.trace);
    mine.el.classList.remove('is-big');
    mine.el.style.pointerEvents = 'none';
    let from = 0;
    (function carry(now) {
      from ||= now;
      const time = (now - from) / 1000;
      if (time > 3.6 || w.deep > 0.3 || !walkers.includes(w)) return mine.el.remove(); // into his pocket
      const t = clamp(time / 0.45, 0, 1);
      const up = w.lane + (w.lift || 0) + tall(w) * size() + 4;
      mine.el.style.transform = `translate(${mix(mine.x, w.x, t)}px, ${-mix(WALL, up, t)}px) translate(-50%, 0) rotate(${Math.sin(time * 9) * 5}deg) scale(${time > 3.2 ? Math.max(0, (3.6 - time) * 2) : 0.8})`;
      requestAnimationFrame(carry);
    })(performance.now());
  };
  window.Opsporing.clear = () => { if (hanging?.isPlayer) hanging.drop(); }; // he gave everything back
  if (window.Toneel) window.Toneel.walls.opsporing = (x) => { hangPoster(x, BURGLAR_FACE); return hanging.trace; };
  if (window.mieles) window.mieles.opsporing = (how, kind) => {
    unlock('console');
    if (isCalm) return '🧘';
    if (how !== 'hier') window.Wereld?.center();
    if (!hanging || how === 'hier') hangPoster(center(), BURGLAR_FACE);
    if (how === 'betrapt') hanging.isWatched = true;
    if (['waait', 'steelt', 'betrapt'].includes(how)) setTimeout(endPoster, 2500, how);
    if (how === 'gezien') herkend?.ask(kind, center());
    return `hier, waait, steelt, betrapt, gezien (${herkend?.kinds.join(', ')})`;
  };

  // ---------- the police ----------
  // Also just out of sight: who is far away is not on the street any more, see frame() in js/home.js
  const patrolling = () => walkers.filter((w) => w.isCop && w.going === 'walk' && !w.isPlayer && (!w.act || w.isPatrol)).sort((a, b) => Math.abs(a.x - job.thief.x) - Math.abs(b.x - job.thief.x))[0];

  // The car was called, but now there is an officer: then it does not have to come. Or he did not find the thief, and there he goes
  function takeOver() {
    const j = job;
    if (!j?.thief || j.cop || !(call ? call.job === j : j.isMissed && ['run', 'gone'].includes(j.state))) return;
    if (j.state === 'gone' && !isShown(j.thief)) return; // nobody saw that
    const cop = patrolling();
    if (!cop) return;
    call = null;
    cop.act?.return();
    Object.assign(j, { cop, isNear: true, isAway: false, isMissed: false });
    if (j.pin && j.state !== 'hidden') j.pin.isOnThief = true;
    begin(cop, chase(cop, j));
  }

  // After him for as long as he runs, also off the screen. There he loses him, and he comes back out of breath
  function* pursue(c, j, speed) {
    for (let time = 0; time < 45 && j.thief && j.state !== 'down'; ) {
      const far = j.thief.x - c.x;
      const isClose = Math.abs(far) <= 90;
      const dt = yield;
      time += dt;
      if (j.isSlow && !j.isTackled && Math.abs(far) < 170 * size() / 0.75) {
        c.dir = Math.sign(far) || c.dir;
        speak(c, fresh([['HEBBES!', 'GOTCHA!'], ['IK VLIEEEG!', 'I AM FLYYYING!']], 'duik'), j, 1.2);
        const from = c.x;
        yield* during(0.4, (t) => {
          c.x = mix(from, j.thief ? j.thief.x - c.dir * 40 : from, t);
          c.pose = { body: 80 * t, y: -24 * t - 30 * Math.sin(t * Math.PI), rightArm: -160, leftArm: -160 };
        });
        j.isTackled = true;
        yield* during(0.8, () => { c.pose = { body: 84, y: -24, rightArm: -160, leftArm: -160 }; });
        continue;
      }
      if (isClose && j.state !== 'gone') c.pose = standing(c, time);
      else {
        c.dir = Math.sign(far) || c.dir;
        stride(c, isClose ? Math.min(speed, j.pace * 0.9) : speed, dt);
      }
    }
    if (j.state !== 'gone') return;
    const edge = (more) => (j.way > 0 ? view().right + more : view().left - more);
    yield* go(c, () => edge(100), speed);
    yield* stay(c, 1.3);
    yield* go(c, () => edge(-90), 110);
    yield* during(0.9, (t, time) => { c.pose = { body: 32, head: 10, rightArm: -24, leftArm: -20, y: Math.sin(time * 14) * 3 }; });
  }

  // He was on the street already
  function* chase(c, j) {
    c.isPatrol = false;
    try {
      yield* carrying(j, run());
    } finally {
      if (j.isMissed && j.thief) Object.assign(j, { cop: null, isAway: false }); // he did not find him: the thief is not done yet
      else {
        j.over = true;
        finish(j);
      }
    }
    function* run() {
      const speed = 215 * size() / 0.75;
      if (j.isSorry) { // you stopped him, and he is bringing it back
        yield* go(c, () => inView(j.thief ? j.thief.x + Math.sign(c.x - j.thief.x) * 130 : c.x, 40), 130, () => !j.thief || j.isSolved);
        for (let time = 0; j.thief && !j.isSolved && time < 20; time += yield) c.pose = standing(c, time);
        return yield* tells(c, fresh(SOLVED, 'opgelost'), j);
      }
      if (j.state === 'hidden') return yield* search(c, j, c.x);
      speak(c, fresh(STOP, 'stop'), j, 2);
      yield* during(0.4, (t, time) => { c.pose = { rightArm: 150, leftArm: -20, y: -Math.abs(Math.sin(time * 9)) * 8 }; });
      yield* pursue(c, j, speed);
      if (j.state === 'down') return yield* arrest(c, j);
      if (!j.prop || j.isBack) return;
      if (j.isKeeper) return yield* replace(c, j);
      yield* go(c, inView(j.where[0] - Math.sign(j.where[0] - c.x) * 30, 30), speed);
      yield* during(0.6, (t) => { c.pose = { body: 40 * t, rightArm: -60, leftArm: -50 }; });
      j.at = null;
      j.holder = c;
      j.prop.style.visibility = '';
      yield* tells(c, [fresh(DROPPED, 'gevallen')], j);
      yield* giveBack(c, j);
      yield* putUp(c, j);
    }
  }

  // The thief lies on the street, or was found
  function* arrest(c, j, car) {
    const w = j.thief;
    if (!w) return;
    const side = c.x < w.x ? -1 : 1;
    const goal = inView(w.x + side * 92 * size() / 0.75, 40);
    yield* go(c, Math.abs(goal - w.x) < 60 ? inView(w.x - side * 92 * size() / 0.75, 40) : goal, 170);
    c.dir = Math.sign(w.x - c.x) || 1;
    yield* during(0.5, () => { c.pose = { rightArm: -80 }; });
    j.isUp = true;
    j.at = null;
    yield* script(c, w, fresh(ARREST, 'arrest'), j);
    if (!j.isBack) {
      j.holder = c;
      yield* stay(c, 0.4);
      yield* giveBack(c, j);
    }
    c.dir = Math.sign(w.x - c.x) || c.dir;
    yield* script(c, w, fresh(SORRY, 'sorry'), j);
    if (car) { // he comes along
      j.goal = inView(car.x, 40);
      yield* go(c, inView(car.x + 40, 40), 110);
      for (let time = 0; j.goal !== null && time < 6; time += yield) c.pose = standing(c, time);
      car.rides(w);
      return;
    }
    j.over = true;
    j.isEscorted = true;
  }

  // He runs off. The officer gets what he dropped, or him, when you stop him
  function* behind(c, j, car) {
    const unit = size() / 0.75;
    yield* during(0.5, () => { c.pose = { body: -8, rightArm: 60, leftArm: -60 }; });
    yield* pursue(c, j, 190 * unit);
    if (j.state === 'down' && j.thief) return yield* arrest(c, j, car);
    if (!j.prop || j.isBack) return;
    if (j.isKeeper) return yield* replace(c, j);
    yield* go(c, inView(j.where[0] - Math.sign(j.where[0] - c.x) * 30, 30), 190 * unit);
    yield* during(0.6, (t) => { c.pose = { body: 40 * t, rightArm: -60, leftArm: -50 }; });
    j.at = null;
    j.holder = c;
    yield* tells(c, [fresh(DROPPED, 'gevallen')], j);
    yield* giveBack(c, j);
    yield* putUp(c, j);
  }
  // He hid himself. stop: where the officer starts to look. car: when he came with one
  function* search(c, j, stop, car) {
    const unit = size() / 0.75;
    const isDown = () => j.isTripped || j.state === 'down' || !j.thief;
    yield* tells(c, [fresh([['Politie! Niemand verroert zich!', 'Police! Nobody move!'], ['Waar is hij? Ik ruik een dief. Of een broodje.', 'Where is he? I smell a thief. Or a sandwich.'], ['Hij kan niet ver zijn. Dit is maar één pagina.', 'He cannot be far. This is only one page.']], 'zoeken')], j);
    const other = inView(stop + Math.sign(stop - (j.thief?.x ?? stop)) * 170);
    if (!isDown()) {
      yield* go(c, other, 100, isDown);
      yield* during(1, (t, time) => { c.pose = { body: 26, head: Math.sin(time * 5) * 12, rightArm: -20, leftArm: 20 }; });
    }
    if (!isDown()) {
      const { x } = j.thief;
      yield* go(c, inView(x + (c.x < x ? -1 : 1) * 100 * unit, 40), 105, isDown);
      if (j.thief) c.dir = Math.sign(j.thief.x - c.x) || 1;
    }
    if (!isDown()) {
      if (j.end ? j.end !== 'gemist' : Math.random() < 0.7) {
        if (j.pin) { // that one never can keep a secret
          j.pin.isOnThief = true;
          for (const line of fresh([
            [[1, 'Ssst! Weg jij, speld!', 'Shh! Go away, pin!'], [0, 'Dank u, speld.', 'Thank you, pin.']],
            [[0, 'Bestemming bereikt, zegt de speld.', 'You have arrived, says the pin.'], [1, 'Die speld liegt altijd.', 'That pin always lies.']],
            [[1, 'Waarom lacht hij zo?', 'Why is it smiling like that?'], [0, 'Omdat hij u ziet zitten.', 'Because it can see you.']],
          ], 'speld')) if (!isDown()) yield* script(c, j.thief, [line], j);
        }
        const lines = HIDES[j.kind].map((line, i) => [i % 2, ...line]);
        for (const line of lines) if (!isDown()) yield* script(c, j.thief, [line], j);
        j.isBolting = j.end ? j.end === 'ontkomt' : Math.random() < 0.45;
        j.isFound = true;
        if (j.isBolting) return yield* behind(c, j, car);
      } else {
        yield* tells(c, [fresh(MISSED, 'mis')], j);
        if (!isDown()) {
          j.isAway = true;
          j.isMissed = true;
          return;
        }
      }
    }
    for (let time = 0; j.thief && j.state !== 'down' && time < 5; time += yield) c.pose = standing(c, time);
    if (j.state === 'down' && j.thief) yield* arrest(c, j, car);
  }

  // Nobody was there: he comes later, with the car
  function* drive(c, j, pictures) {
    c.isPatrol = false;
    j.cop = c;
    if (j.thief && !['hidden', 'sorry', 'down'].includes(j.state)) j.isNear = true; // he is still running there: he hears the siren
    const unit = size() / 0.75;
    const half = 164 * unit;
    const el = put(`<img src="${pictures[0]}" alt=""><img src="${pictures[1]}" alt=""><span class="thief-glow"></span>`, 'thief-car');
    el.style.width = `${half * 2}px`;
    const siren = put(window.Eggs.both(['TATU TATA TATU', 'NEE-NAW NEE-NAW']), 'friend-words');
    const guests = [c];
    const way = pick([1, -1]);
    const car = { x: 0, rides(w) { guests.push(w); w.fade = 0; } };
    const at = (x, bump = 0) => {
      car.x = x;
      el.style.transform = `translate(${x}px, ${-8 - bump}px) translate(-50%, 0) scaleX(${way})`;
      siren.style.transform = `translate(${inView(x, 80)}px, ${-200 * unit}px)`;
    };
    const outside = (side) => (side > 0 ? view().right + half + 40 : view().left - half - 40);
    // Not on top of who hides there
    let stop = center() - way * Math.min(120, width() * 0.1);
    if (j.thief && Math.abs(j.thief.x - stop) < half + 60) stop = clamp(j.thief.x + (j.thief.x < center() ? 1 : -1) * (half + 110 * unit), view().left + half * 0.6, view().right - half * 0.6);
    try {
      yield* carrying(j, run());
    } finally {
      el.remove();
      siren.remove();
      for (const w of guests) Object.assign(w, { x: outside(way) + way * 260, dir: way, fade: 0 });
      if (j.isMissed && j.thief) Object.assign(j, { cop: null, isAway: false });
      else {
        j.over = true;
        finish(j);
      }
    }
    function* run() {
      const from = outside(-way);
      yield* during(2.4, (t, time) => {
        at(mix(from, stop, 1 - (1 - t) ** 2.4), Math.abs(Math.sin(time * 11)) * 2 * (1 - t));
        c.x = car.x;
        c.pose = standing(c, time);
      });
      siren.remove();
      c.x = stop + way * 30;
      c.dir = way;
      yield* during(0.45, (t) => {
        c.fade = t;
        c.lift = 40 * unit * Math.sin(t * Math.PI);
        c.pose = { rightArm: 40, leftArm: -40 };
      });
      c.fade = 1;
      c.lift = 0;
      for (let time = 0; j.state === 'sorry' && !j.isSolved && !j.isBack && j.thief && time < 15; time += yield) c.pose = standing(c, time); // he is bringing it back
      if (j.isSolved || j.isBack) yield* tells(c, fresh(SOLVED, 'opgelost'), j);
      else if (j.state === 'hidden' || j.state === 'down') yield* search(c, j, stop, car);
      else if (j.thief || (j.isNear && !j.isKeeper)) yield* behind(c, j, car); // he sees him go
      else if (j.isKeeper && j.prop) yield* replace(c, j);
      else {
        yield* tells(c, fresh(LATE_LINES, 'laat'), j);
        if (j.prop) j.prop.style.visibility = '';
        j.at = null;
        j.holder = c;
        yield* giveBack(c, j);
        yield* putUp(c, j);
      }
      if (c.x !== car.x) yield* go(c, inView(car.x, 30), 130);
      yield* during(0.35, (t) => { c.fade = 1 - t; });
      c.fade = 0;
      yield* during(0.4, () => {});
      yield* during(2.2, (t, time) => at(mix(stop, outside(way), t * t), Math.abs(Math.sin(time * 9)) * 2));
    }
  }
  function send(j) {
    const c = { avatar: Avatar.random(), lines: COP_LINES, role: 'cop', isDriving: true };
    Promise.all([paintCar(), add(c, view().left - 60)]).then(([pictures, w]) => {
      begin(w, drive(w, j, pictures));
      if (j.thief) w.scene = j.thief.scene;
    }).catch(() => { // no pictures: then he brings it back on foot, unseen
      j.isAway = false;
      if (!j.thief) finish(j);
      else j.isMissed = true;
    });
  }

  // Nothing to do: he does not get bored
  const PATROL = {
    * bon(c) {
      yield* note(c, [['Bon voor lopen op de stoep.', 'A ticket for walking on the pavement.'], ['O. Daar is hij voor. Laat maar.', 'Oh. That is what it is for. Never mind.']], () => ({ head: 14, rightArm: -72, leftArm: -56 }), 0.3);
    },
    * verkeer(c) {
      yield* note(c, [['Doorrijden! Doorrijden!', 'Keep moving! Keep moving!'], ['Er rijdt niemand. Heel goed gedaan, allemaal.', 'Nobody is driving. Well done, everybody.']], (time) => ({ rightArm: Math.sin(time * 4) > 0 ? -90 : -20, leftArm: Math.sin(time * 4) > 0 ? 20 : 95 }));
    },
    * jij(c) {
      yield* note(c, [['Jij daar. Ja, jij, met die muis.', 'You there. Yes, you, with the mouse.'], ['Handen waar ik ze kan zien. Op het toetsenbord.', 'Hands where I can see them. On the keyboard.'], ['Mooi. Fijne dag nog.', 'Good. Have a nice day.']], () => ({ rightArm: -84, head: -4 }));
    },
    * portofoon(c) {
      yield* note(c, [['Centrale? Alles rustig hier.', 'Control? All quiet here.'], ['Nee. TE rustig. Over.', 'No. TOO quiet. Over.'], ['Centrale zegt dat ik over moet houden met over zeggen. Over.', 'Control says I have to stop saying over. Over.']], (time) => ({ rightArm: -150, head: 6 + Math.sin(time * 3) * 3 }));
    },
    * sans(c) {
      const el = building.querySelector('.sans');
      const { x } = placeOf(el);
      yield* go(c, inView(x - 110 * size() / 0.75), 90);
      c.dir = 1;
      yield* note(c, [['Meneer, u staat hier al jaren geparkeerd.', 'Sir, you have been parked here for years.'], ['Knipper één keer als u het begrijpt.', 'Blink once if you understand.'], ['...Ik kom morgen terug.', '...I will come back tomorrow.']], () => ({ body: 10, rightArm: -60, head: 6 }));
    },
  };
  function* note(c, lines, shape, move = 0) {
    for (const line of lines) {
      say(c, line, lasts(line));
      yield* during(lasts(line) + 0.1, (t, time) => {
        const { rightArm = 0, ...rest } = shape(time);
        c.pose = { ...rest, rightArm: rightArm + (move ? snap(time, 0.12) * 8 : 0) };
      });
    }
  }
  function* patrol(c, kind) {
    const { dir } = c;
    c.isPatrol = true;
    try {
      yield* PATROL[kind](c);
    } finally {
      c.isPatrol = false;
      c.dir = dir;
    }
  }

  // ---------- only a cap ----------
  // There is a thief, and everybody looks at him
  function* mistaken(w, cop) {
    const { dir } = w;
    try {
      if (job?.thief) w.dir = Math.sign(job.thief.x - w.x) || w.dir;
      yield* stay(w, 2.5);
      if (cop) return yield* note(w, [fresh(CHEER, 'aanmoedigen')], (time) => ({ rightArm: 150 + Math.sin(time * 14) * 14, y: -Math.abs(Math.sin(time * 9)) * 8 }));
      yield* note(w, fresh(MISTAKEN, 'vergissing'), (time) => ({ rightArm: 40 + Math.sin(time * 9) * 14, leftArm: -40 - Math.sin(time * 9) * 14, head: Math.sin(time * 7) * 6 }));
    } finally {
      w.dir = dir;
    }
  }
  // With a real one. A robbery goes first: then the officer runs off in the middle of a sentence
  function* meeting(c, w) {
    const { dir } = c;
    c.isPatrol = true;
    try {
      yield* go(c, () => w.x + (Math.sign(c.x - w.x) || 1) * 105 * size() / 0.75, 100);
      c.dir = Math.sign(w.x - c.x) || 1;
      w.dir = -c.dir;
      yield* script(c, w, fresh(MEETING, 'collega'), { loot: { name: ['', ''] } });
    } finally {
      c.isPatrol = false;
      c.dir = dir;
    }
  }
  function* listens(w, c) {
    const { dir } = w;
    const { act } = c;
    for (let time = 0; c.act === act && walkers.includes(c) && time < 30; time += yield) w.pose = standing(w, time);
    w.dir = dir;
  }
  function pretend(w) { // true: he does something now
    if ((w.hasPosed && w.hasMet) || job || call || !isFree(w) || !hasRoom(w) || w.x < view().left + 90 || w.x > view().right - 90) return false;
    const cop = !w.hasMet && walkers.find((one) => one.isCop && isFree(one) && Math.abs(one.x - w.x) < 380);
    if (!cop && (w.hasPosed || (w.x - w.beat) * w.dir < 0)) return false;
    w[cop ? 'hasMet' : 'hasPosed'] = true;
    if (cop) {
      begin(cop, meeting(cop, w));
      begin(w, listens(w, cop));
    } else begin(w, note(w, fresh(ALONE, 'alleen'), (time) => ({ rightArm: -150, head: Math.sin(time * 3) * 5 })));
    return true;
  }

  // ---------- by chance ----------
  function start(w, loot, end) {
    const j = job = { loot, end, thief: w, cop: null, prop: null, holder: null, isKeeper: end ? ['houdt', 'gemist'].includes(end) : Math.random() < KEEPS, where: [w.x, 100], at: null, goal: null, state: 'plan', since: performance.now(), tried: new Set(), tries: end === 'koppig' ? 4 : end ? 1 : pick([1, 2, 2, 3, 3, 5]) };
    w.plot = false;
    loot.hold?.();
    begin(w, rob(w, j));
  }
  // Something falls off Sans, and a thief happens to walk there. True: he takes it
  window.Boef.snatch = (x) => {
    if (job || call || isCalm || isStage()) return false;
    const w = walkers.find((one) => isFree(one) && !one.isCop && !one.isShy && (one.sprite || one.plot || one.person.avatar.parts.head.item === 'Crimineel') && Math.abs(one.x - x) < 420);
    const loot = w && find(w, 'deken');
    if (!loot) return false;
    start(w, loot);
    return true;
  };
  function dress(w) {
    w.isCop = true;
    w.visits = false;
    w.lines = COP_LINES;
    w.beat = width() * (0.25 + Math.random() * 0.5);
    wear(w, 'cap');
  }

  const burglar = (role, from) => add({ avatar: Avatar.random(), lines: BURGLAR_LINES, role, isSprite: true }, from).catch(() => {});

  if (window.mieles) {
    const ENDS = ['gepakt', 'ontsnapt', 'verstopt', 'ontkomt', 'gemist', 'weg', 'houdt', 'spijt', 'los', 'koppig'];
    window.mieles.boef = (kind, end) => { // which loot, and how it ends
      unlock('console');
      if ((kind && !LOOT[kind] && !EXTRA[kind]) || (end && !ENDS.includes(end))) return `${Object.keys({ ...LOOT, ...EXTRA }).join(', ')} | ${ENDS.join(', ')}`;
      if (isCalm) return '🧘';
      if (job || call) return '🚨';
      forced = { kind, end };
      if (kind === 'deken') window.Sans.cover();
      const isAmateur = Math.random() < 0.25; // one with a mask, instead of the burglar
      if (kind === 'winkel') window.Wereld?.look(LOOT.winkel()[0]?.x);
      else window.Wereld?.center();
      setTimeout(() => {
        if (!forced) return;
        const { left, right } = view();
        const from = left + (right - left) * 0.2;
        if (isAmateur) add({ avatar: Avatar.random(), lines: [['Ik loop hier heel gewoon.', 'I am walking here very normally.']], role: 'thief' }, from).catch(() => {});
        else burglar('thief', from);
        if (kind === 'persoon') add({ avatar: Avatar.random(), lines: [['Hoi.', 'Hi.']], role: 'victim' }, left + (right - left) * 0.65).catch(() => {});
        if (end === 'gepakt' || end === 'ontsnapt') window.mieles.politie();
      }, 900);
      return '🦹';
    };
    window.mieles.cosplayer = () => {
      unlock('console');
      if (isCalm) return '🧘';
      const { left, right } = view();
      add({ avatar: { ...Avatar.random(), hat: 'politie' }, lines: FAN_LINES, role: 'cosplayer' }, left + (right - left) * 0.45).catch(() => {});
      return '🎭';
    };
    window.mieles.politie = () => {
      unlock('console');
      if (isCalm) return '🧘';
      const { left, right } = view();
      add({ avatar: Avatar.random(), lines: COP_LINES, role: 'cop' }, left + (right - left) * 0.85).then((w) => { w.dir = -1; }).catch(() => {});
      return '👮';
    };
  }

  // Somebody sees the one of the poster
  const herkend = window.Herkend?.({ walkers, add, say, size, begin, during, pick, put, isStage, isOrdinary, isFree, isBusy: () => Boolean(job || call), view, inView, go, stay, tells, standing, listens, fresh, lasts, art: ART, poster: () => hanging, FACE: BURGLAR_FACE, BURGLAR_LINES, COP_LINES });

  return {
    // For js/vlogger.js: somebody is getting away with something, and this is the robbery. Null: no
    robbery: () => inSight() || (hunt && walkers.includes(hunt.thief) ? hunt : null),
    // For js/uitglijden.js: he runs through a puddle, with an officer behind him
    slip(w) {
      const j = job;
      if (j?.thief !== w || !j.cop || !j.isTaken || j.isTripped || j.isBack || ['hidden', 'gone', 'down', 'sorry'].includes(j.state)) return false;
      j.isTripped = j.isWet = true;
      return true;
    },
    // Somebody new on the street. True: nothing else for him
    meet(w) {
      const { role, isDriving, isSprite } = w.person;
      if (isSprite) become(w);
      if (role) w.visits = false;
      if (isFan(w)) {
        w.lines = FAN_LINES;
        w.beat = width() * (0.25 + Math.random() * 0.5);
        return Boolean(role);
      }
      if (role === 'cop' || (!role && !job && Math.random() < POLICE && !walkers.some((one) => one.isCop))) {
        dress(w);
        if (isDriving) w.fade = 0;
        return true;
      }
      if (role === 'burglar') w.plot = true;
      if (!role && !job && !call && performance.now() > nextAt && Math.random() < THIEF * (window.Karakter?.thief(w.person) ?? 1)) {
        w.plot = true;
        w.visits = false;
        return true;
      }
      return Boolean(role);
    },
    // Every frame, for everybody. True: nothing else for him
    move(w) {
      const now = performance.now();
      takeOver();
      if (call && now > call.at && !isStage()) {
        const { job: j } = call;
        call = null;
        send(j);
      }
      if (job && !job.thief && job.pin) point(job); // nobody moves it now
      if (!job && !call && now > nextAt && now > nextLook && !isStage()) {
        nextLook = now + BURGLAR[0] * 1000;
        if (Math.random() < BURGLAR[1] && walkers.length < 6 && !walkers.some((one) => one.sprite || one.plot || one.person.avatar.parts.head.item === 'Crimineel')) burglar('burglar', pick(['left', 'right']));
      }
      if (w.sprite) waddle(w);
      if (gasp(w)) return true;
      if (herkend?.spots(w)) return true;
      if (job && !job.thief && !job.cop && !call && now - job.since > 150000) finish(job); // should not happen
      if (forced && !job && isFree(w) && w.person.role === 'thief') {
        const { kind, end } = forced;
        if ((end !== 'gepakt' && end !== 'ontsnapt') || walkers.some((one) => one.isCop && isFree(one))) {
          const loot = find(w, kind);
          if (loot) {
            forced = null;
            start(w, loot, end);
          }
        }
        return true;
      }
      if (w.person.role === 'thief' && forced) return true;
      if (w.isCop) {
        // He sees it happen: he does not walk on before the alarm goes off
        if (job?.thief && job.isTaken && job.isNoticed && !job.cop && !job.isBack && job.state !== 'hidden' && isFree(w)) {
          w.dir = Math.sign(job.thief.x - w.x) || w.dir;
          w.wait = 0.4;
          return true;
        }
        // Asked in the console: he does not walk off before it happens
        if (['gepakt', 'ontsnapt'].includes((forced || job)?.end) && isFree(w) && (w.x - center()) * w.dir > (view().right - view().left) * 0.3) w.dir *= -1;
        if (isFree(w) && !job && w.beat !== null && (w.x - w.beat) * w.dir >= 0 && w.x > 40 && w.x < width() - 40 && hasRoom(w)) {
          w.beat = null;
          const kind = window.Afwisseling.choose(Object.keys(PATROL), { group: 'agent', minutes: 5 });
          if (kind) begin(w, patrol(w, kind));
        }
        return true;
      }
      if (isFan(w) && pretend(w)) return true;
      if (!w.plot) return false;
      if (job || call) w.plot = false;
      else if (isFree(w) && hasRoom(w)) {
        const loot = find(w);
        if (loot) start(w, loot);
      }
      return true;
    },
  };
};
