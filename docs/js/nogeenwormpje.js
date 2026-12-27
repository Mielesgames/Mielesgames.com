// Nog Een Wormpje (One More Worm): click the little worm, and more and more of them move into the garden.
//
// BUILDINGS and UPGRADES are what you can buy. A new building: a line in the list, five names in BETTER, a drawing in DRAW, a size in
// iconOf() and its place in scene(). A new upgrade: a line in UPGRADES, and when it does something new, a has('its id') where that happens.
// FOREVER is what you buy with golden compost, that stays in a new garden. The server keeps at most 120 names in 'bought', of
// letters with one or two digits behind them (server/src/tuin.js). Never change an id: it is in the saved gardens.
// The garden never shows more than MOST worms, however many you have: with more worms they dress up better instead
// (TIERS). When the browser cannot keep up it shows fewer of them by itself, see watchSpeed().
// The game is saved in this browser (localStorage, key 'nogeenwormpje'), and with an account of /vrienden on the server too,
// see 'the same garden on every device'. In the console: mieles.wormpjes(1000000).
(function () {
  const { both, t, read, write, unlock } = window.Eggs;
  const KEY = 'nogeenwormpje';
  const $ = (id) => document.getElementById(id);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const between = (a, b) => a + Math.random() * (b - a);
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const INK = '#3b1d2a';
  const PINK = '#ff9db0';
  const TAU = Math.PI * 2;

  // ---------- what you can buy. makes: worms per second. Every next one costs 15% more ----------
  const BUILDINGS = [
    { id: 'regen', price: 15, makes: 0.1, name: ['Regenwolk', 'Rain cloud'], text: ['Wormpjes komen boven als het regent. Zij vinden dit een feestje.', 'Worms come up when it rains. To them this is a party.'] },
    { id: 'compost', price: 100, makes: 1, name: ['Compostbak', 'Compost bin'], text: ['Een restaurant met vijf sterren. En schillen.', 'A five-star restaurant. With peels.'] },
    { id: 'appel', price: 1100, makes: 8, name: ['Appelboom', 'Apple tree'], text: ['Elke appel is een huurhuis.', 'Every apple is a rental home.'] },
    { id: 'spaghetti', price: 12000, makes: 47, name: ['Spaghettifabriek', 'Spaghetti factory'], text: ['Eén op de tien slierten zwaait terug.', 'One in ten noodles waves back.'] },
    { id: 'metro', price: 130000, makes: 260, name: ['Wormpjesmetro', 'Worm metro'], text: ['Volgende halte: nog een wormpje.', 'Next stop: one more worm.'] },
    { id: 'disco', price: 1.4e6, makes: 1400, name: ['Ondergrondse disco', 'Underground disco'], text: ['Iedereen doet hier de worm. Ze kunnen niks anders.', 'Everybody does the worm here. It is all they can do.'] },
    { id: 'wormgat', price: 2e7, makes: 7800, name: ['Wormgat', 'Wormhole'], text: ['Wormpjes uit een ander heelal. Precies dezelfde, maar dan linkshandig.', 'Worms from another universe. Exactly the same, but left-handed.'] },
    { id: 'zusje', price: 3.3e8, makes: 44000, name: ['Het zusje', 'The little sister'], text: ['Zij heeft dit bedacht. Zij is dus de baas.', 'This was her idea. So she is the boss.'] },
    { id: 'raket', price: 5.1e9, makes: 260000, name: ['Wormpjesraket', 'Worm rocket'], text: ['De maan is niet van kaas. Ze hebben het geproefd.', 'The moon is not made of cheese. They tasted it.'] },
    { id: 'boek', price: 7.5e10, makes: 1.6e6, name: ['Boekwurmenbieb', 'Bookworm library'], text: ['Alle boeken hebben gaatjes. Dat heet hier een samenvatting.', 'Every book has holes in it. Here that is called a summary.'] },
    { id: 'tijd', price: 1e12, makes: 1e7, name: ['Tijdmachine', 'Time machine'], text: ['De wormpjes van morgen zijn er gisteren al.', 'The worms of tomorrow were already here yesterday.'] },
    { id: 'planeet', price: 1.4e13, makes: 6.5e7, name: ['Wormpjesplaneet', 'Worm planet'], text: ['Geen planeet mét wormpjes. Een planeet ván wormpjes.', 'Not a planet with worms. A planet made of worms.'] },
  ];
  const GROWS = 1.15;

  // Five for every building: at 5, 25, 50, 100 and 150 of them, each makes them twice as fast
  const BETTER = {
    regen: [['Regendans', 'Rain dance'], ['Lauwwarme regen', 'Lukewarm rain'], ['Regen met prik', 'Sparkling rain'], ['Regen op afspraak', 'Rain by appointment'], ['Een wolk met een diploma', 'A cloud with a degree']],
    compost: [['Bananenschillen', 'Banana peels'], ['Dessertkaart', 'Dessert menu'], ['Michelinster', 'Michelin star'], ['Tafeltje bij het raam', 'A table by the window'], ['Onbeperkt schillen', 'All you can peel']],
    appel: [['Dubbele appels', 'Double apples'], ['Appels met balkon', 'Apples with a balcony'], ['Een penthouse in de kroon', 'A penthouse in the treetop'], ['Appels met lift', 'Apples with a lift'], ['Een klokhuis dat op tijd loopt', 'An apple core with central heating']],
    spaghetti: [['Al dente', 'Al dente'], ['Nachtploeg', 'Night shift'], ['Extra lange slierten', 'Extra long noodles'], ['Gehaktballen op wieltjes', 'Meatballs on wheels'], ['Eén sliert van hier tot Rome', 'One noodle from here to Rome']],
    metro: [['Staan mag ook', 'Standing room'], ['Een bel die ping zegt', 'A bell that goes ping'], ['Op tijd rijden', 'Running on time'], ['Een stiltecoupé waar niemand praat', 'A quiet coach that is quiet'], ['Halte: overal', 'Next stop: everywhere']],
    disco: [['Rookmachine', 'Smoke machine'], ['Een dj zonder armen', 'A DJ without arms'], ['Nog een liedje', 'One more song'], ['Een vloer die terugdanst', 'A floor that dances back'], ['Buren die meedoen', 'Neighbours who join in']],
    wormgat: [['Deurmat', 'Doormat'], ['Draaideur', 'Revolving door'], ['Twee heelallen halen, één betalen', 'Two universes for the price of one'], ['Een bel bij de ingang', 'A doorbell'], ['Een gat in het gat', 'A hole in the hole']],
    zusje: [['Limonade', 'Lemonade'], ['Een eigen kroon', 'A crown of her own'], ['Ze mag laat opblijven', 'She may stay up late'], ['Een megafoon voor binnen', 'An indoor megaphone'], ['Zakgeld', 'Pocket money']],
    raket: [['Raampje dat open kan', 'A window that opens'], ['Aftellen vanaf drie', 'Counting down from three'], ['Beenruimte', 'Legroom'], ['Een toeter', 'A horn'], ['Een parkeerplek op Mars', 'A parking spot on Mars']],
    boek: [['Leesbrilletjes', 'Reading glasses'], ['Fluisteren mag', 'Whispering allowed'], ['Een boek zonder gaatjes', 'A book without holes'], ['Deel twee', 'Part two'], ['Nooit meer boete', 'No more late fees']],
    tijd: [['Grote wijzer', 'Big hand'], ['Kleine wijzer', 'Little hand'], ['Elke dag vrijdag', 'Every day is Friday'], ['Morgen alvast', 'Tomorrow, already'], ['Een pauzeknop', 'A pause button']],
    planeet: [['Een ring eromheen', 'A ring around it'], ['Eigen zwaartekracht', 'Its own gravity'], ['Een maan die meekronkelt', 'A moon that wriggles along'], ['Twee zomers per jaar', 'Two summers a year'], ['Een zwaaiende evenaar', 'An equator that waves']],
  };
  const OWNS = [5, 25, 50, 100, 150];
  // Two buildings that help each other: 1% faster for every one of the other. From ten of both
  const TOGETHER = [
    { pair: ['regen', 'appel'], price: 1e5, name: ['Gewassen appels', 'Washed apples'] },
    { pair: ['compost', 'spaghetti'], price: 1e6, name: ['Restjesdag', 'Leftovers day'] },
    { pair: ['spaghetti', 'metro'], price: 1.5e7, name: ['Restauratiewagen', 'Dining car'] },
    { pair: ['metro', 'disco'], price: 2e8, name: ['Feesttrein', 'Party train'] },
    { pair: ['disco', 'wormgat'], price: 3e9, name: ['Disco in twee heelallen', 'Disco in two universes'] },
    { pair: ['wormgat', 'raket'], price: 8e11, name: ['Een kortere weg', 'A shortcut'] },
    { pair: ['zusje', 'boek'], price: 1e13, name: ['Voorlezen voor het slapen', 'A bedtime story'] },
    { pair: ['regen', 'tijd'], price: 2e14, name: ['De regen van gisteren', "Yesterday's rain"] },
    { pair: ['appel', 'planeet'], price: 3e15, name: ['Een planeet vol bomen', 'A planet full of trees'] },
  ];
  const nameOf = (which) => BUILDINGS.find(({ id }) => id === which).name;
  // id, price, name. when: is it in the shop yet? what: what it does, twice as fast when it is not there
  const UPGRADES = [
    // For your own click. adds: this part of what you get per second
    { id: 'klik0', price: 100, total: 50, name: ['Kietelen', 'Tickling'] },
    { id: 'klik1', price: 500, total: 250, name: ['Zachte handen', 'Soft hands'] },
    { id: 'klik2', price: 10000, total: 4000, name: ['Fluiten naar beneden', 'Whistling downwards'] },
    { id: 'klik3', price: 1e5, total: 40000, adds: 0.01, name: ['Megafoon', 'Megaphone'] },
    { id: 'klik4', price: 5e6, total: 2e6, adds: 0.02, name: ['Uitnodigingen met glitter', 'Invitations with glitter'] },
    { id: 'klik5', price: 5e8, total: 2e8, adds: 0.03, name: ['Rode loper', 'Red carpet'] },
    { id: 'klik6', price: 5e10, total: 2e10, adds: 0.03, name: ['Kietelen met twee handen', 'Tickling with both hands'] },
    { id: 'klik7', price: 5e12, total: 2e12, adds: 0.03, name: ['Een klik met echo', 'A click with an echo'] },
    { id: 'klik8', price: 5e14, total: 2e14, adds: 0.03, name: ['De Grote Kietel', 'The Great Tickle'] },
    // Now and then a click counts ten times
    { id: 'geluk0', price: 3000, when: () => game.clicks >= 100, name: ['Dikke wormpjes', 'Chubby worms'], what: ['1 op de 25 klikken telt 10×', '1 in 25 clicks counts 10×'] },
    { id: 'geluk1', price: 3e7, when: () => has('geluk0') && game.clicks >= 750, name: ['Nog dikkere wormpjes', 'Chubbier worms'], what: ['1 op de 10 klikken telt 10×', '1 in 10 clicks counts 10×'] },
    // Your avatar clicks too. clicks: how many every second, the best one counts
    { id: 'hulp0', price: 25000, clicks: 1, when: () => game.clicks >= 200, name: ['Tuinhandschoenen', 'Gardening gloves'], what: ['Je avatar klikt mee: 1× per seconde', 'Your avatar clicks too: once per second'] },
    { id: 'hulp1', price: 2e7, clicks: 2, when: () => has('hulp0') && game.total >= 1e7, name: ['Kopje koffie', 'A cup of coffee'], what: ['Je avatar klikt 2× per seconde', 'Your avatar clicks twice per second'] },
    { id: 'hulp2', price: 2e11, clicks: 4, when: () => has('hulp1') && game.total >= 1e11, name: ['Nog een kopje koffie', 'Another cup of coffee'], what: ['Je avatar klikt 4× per seconde', 'Your avatar clicks 4× per second'] },
    // For the whole garden
    ...[[5e4, 0.1, 'Tuinkabouter', 'Garden gnome'], [5e6, 0.1, 'Vijver zonder vissen', 'Pond without fish'], [5e8, 0.15, 'Naambordjes', 'Name tags'], [5e10, 0.2, 'Wifi onder de grond', 'Underground wifi'], [5e12, 0.2, 'Een eigen postcode', 'A postcode of their own'], [5e14, 0.25, 'Buurtfeest', 'Street party']]
      .map(([price, all, ...name], i) => ({ id: `tuin${i}`, price, total: price * 0.6, all, name, what: [`Alles ${Math.round(all * 100)}% sneller`, `Everything ${Math.round(all * 100)}% faster`] })),
    // Visitors
    { id: 'goud0', price: 20000, when: () => game.gold >= 1, name: ['Een bankje', 'A little bench'], what: ['De gouden worm blijft langer', 'The golden worm stays longer'] },
    { id: 'goud1', price: 5e6, when: () => game.gold >= 5, name: ['Een spoor van glitter', 'A trail of glitter'], what: ['De gouden worm komt 2× zo vaak', 'The golden worm comes twice as often'] },
    { id: 'goud2', price: 2e9, when: () => game.gold >= 12, name: ['Hoge koorts', 'High fever'], what: ['Koorts duurt 2× zo lang', 'Fever lasts twice as long'] },
    { id: 'goud3', price: 1e12, when: () => game.gold >= 20, name: ['Gouden neven en nichten', 'Golden cousins'], what: ['De gouden worm brengt 3× zo veel vrienden mee', 'The golden worm brings 3× as many friends'] },
    { id: 'merel0', price: 1e5, when: () => game.birds >= 2, name: ['Vogelschrik', 'Scarecrow'], what: ['Een merel wegjagen levert 5× zo veel op', 'Chasing a blackbird away gives 5× as much'] },
    { id: 'merel1', price: 1e8, when: () => has('merel0') && game.birds >= 6, name: ['Vrede met de merel', 'Peace with the blackbird'], what: ['Hij neemt niemand meer mee, maar brengt een cadeau', 'It takes nobody any more, but brings a present'] },
    ...TOGETHER.map(({ pair: [a, b], price, name }, i) => ({ id: `samen${i}`, pair: [a, b], price, name, when: () => owns(a) >= 10 && owns(b) >= 10, what: [0, 1].map((l) => `${nameOf(a)[l]} + ${nameOf(b)[l]}: ${['1% sneller per stuk van de ander', '1% faster for each of the other'][l]}`) })),
    ...BUILDINGS.flatMap(({ id, price }) => BETTER[id].map((name, i) => ({ id: `${id}${i}`, for: id, owns: OWNS[i], price: price * [20, 500, 20000, 2e7, 2e10][i], name, what: [`${nameOf(id)[0]} 2× zo snel`, `${nameOf(id)[1]} 2× as fast`] }))),
  ];
  // With golden compost, and they stay in every next garden. price: how much compost. Spending it does not make the garden slower
  const FOREVER = [
    { id: 'altijd0', price: 1, name: ['Verhuisdoos', 'Moving box'], what: ['Begin met 10 regenwolken en 5 compostbakken', 'Begin with 10 rain clouds and 5 compost bins'] },
    { id: 'altijd1', price: 3, name: ['Nachtlampje', 'Night light'], what: ['Ze werken gewoon door als je weg bent', 'They keep up the pace while you are away'] },
    { id: 'altijd2', price: 6, name: ['Logeerpartij', 'Sleepover'], what: ['Je mag 24 uur wegblijven, niet 8', 'You can stay away 24 hours, not 8'] },
    { id: 'altijd3', price: 12, name: ['Kortingskaart', 'Discount card'], what: ['Alle gebouwen 10% goedkoper', 'All buildings 10% cheaper'] },
    { id: 'altijd4', price: 25, name: ['Goudkoorts met slagroom', 'Gold fever with whipped cream'], what: ['Goudkoorts is 10×, niet 7×', 'Gold fever is 10×, not 7×'] },
    { id: 'altijd5', price: 50, name: ['Verhuiswagen', 'Moving van'], what: ['Begin ook met 10 appelbomen, 10 fabrieken en 10 metro\'s', 'Also begin with 10 apple trees, 10 factories and 10 metros'] },
    { id: 'altijd6', price: 100, name: ['Extra rijpe compost', 'Extra ripe compost'], what: ['Elke gouden compost geeft 8%, niet 5%', 'Every golden compost gives 8%, not 5%'] },
    { id: 'altijd7', price: 250, name: ['Het Oerwormpje', 'The First Worm'], what: ['Alles 2× zo snel, voor altijd', 'Everything 2× as fast, forever'] },
  ];

  // ---------- the game itself ----------
  const fresh = () => ({ bank: 0, total: 0, clicks: 0, owned: {}, bought: [], gold: 0, birds: 0, compost: 0, at: Date.now(), isMuted: false, isCheat: false });
  const load = () => clean(read(KEY, null));
  function clean(saved) {
    const out = fresh();
    if (!saved || typeof saved !== 'object') return out;
    for (const key of ['bank', 'total', 'clicks', 'gold', 'birds', 'compost', 'at']) if (Number.isFinite(saved[key]) && saved[key] >= 0) out[key] = saved[key];
    for (const { id } of BUILDINGS) if (Number.isInteger(saved.owned?.[id]) && saved.owned[id] > 0) out.owned[id] = saved.owned[id];
    if (Array.isArray(saved.bought)) out.bought = [...UPGRADES, ...FOREVER].map(({ id }) => id).filter((id) => saved.bought.includes(id));
    out.isMuted = saved.isMuted === true;
    out.isCheat = saved.isCheat === true;
    return out;
  }
  let game = load();
  const playedAt = game.at; // the last time in this browser
  let isElsewhere = false; // another tab plays this garden now
  let boost = null; // { kind: 'alles' | 'klik', times, until, from }

  const has = (id) => game.bought.includes(id);
  const owns = (id) => game.owned[id] || 0;
  const richness = () => 1 + game.compost * (has('altijd6') ? 0.08 : 0.05);
  // For everything: the compost, and the upgrades with 'all'
  const garden = () => UPGRADES.reduce((times, { id, all }) => (all && has(id) ? times * (1 + all) : times), richness() * (has('altijd7') ? 2 : 1));
  const helped = (which) => UPGRADES.reduce((sum, { id, pair }) => (pair?.includes(which) && has(id) ? sum + owns(pair[0] === which ? pair[1] : pair[0]) * 0.01 : sum), 1);
  const each = ({ id, makes }, all = garden()) => makes * 2 ** BETTER[id].filter((_, i) => has(`${id}${i}`)).length * helped(id) * all;
  function base() {
    const all = garden();
    return BUILDINGS.reduce((sum, one) => (owns(one.id) ? sum + each(one, all) * owns(one.id) : sum), 0);
  }
  const speed = () => base() * (boost?.kind === 'alles' ? boost.times : 1);
  function perClick() {
    const mine = UPGRADES.filter(({ id }) => id.startsWith('klik') && has(id));
    return (2 ** mine.length * garden() + base() * mine.reduce((sum, { adds = 0 }) => sum + adds, 0)) * (boost ? boost.times : 1);
  }
  // How often your avatar clicks, every second
  const helpers = () => UPGRADES.reduce((most, { id, clicks = 0 }) => (clicks && has(id) ? Math.max(most, clicks) : most), 0);
  const firstPrice = ({ id, price }) => price * GROWS ** owns(id) * (has('altijd3') ? 0.9 : 1);
  const priceOf = (one, count) => Math.ceil(firstPrice(one) * (GROWS ** count - 1) / (GROWS - 1));
  function mostOf(one) { // as many as you can pay, and otherwise one
    let count = Math.max(1, Math.floor(Math.log((game.bank * (GROWS - 1)) / firstPrice(one) + 1) / Math.log(GROWS)));
    while (count > 1 && priceOf(one, count) > game.bank) count -= 1;
    return count;
  }
  const unspent = () => FOREVER.reduce((left, { id, price }) => (has(id) ? left - price : left), game.compost);
  function earn(count) {
    game.bank = Math.min(1e300, game.bank + count); // a number that is too big would be saved as nothing
    game.total = Math.min(1e300, game.total + count);
  }

  const BIG = [['miljoen', 'million'], ['miljard', 'billion'], ['biljoen', 'trillion'], ['biljard', 'quadrillion'], ['triljoen', 'quintillion'], ['triljard', 'sextillion'], ['quadriljoen', 'septillion'], ['quadriljard', 'octillion']];
  function number(n, digits = 0) {
    const where = t(['nl-NL', 'en-GB']);
    if (n < 1e6) return (digits && n < 100 ? Math.floor(n * 10) / 10 : Math.floor(n)).toLocaleString(where);
    const step = Math.floor(Math.log10(n) / 3 + 1e-9) - 2;
    if (step >= BIG.length) return n.toExponential(2);
    const value = Math.floor(n / 10 ** (step * 3 + 6) * 100) / 100;
    return `${value.toLocaleString(where)} ${t(BIG[step])}`;
  }
  const worms = (n) => (Math.floor(n) === 1 ? t(['1 wormpje', '1 worm']) : `${number(n)} ${t(['wormpjes', 'worms'])}`);

  let ticked = performance.now();
  function tick() {
    const now = performance.now();
    const seconds = (now - ticked) / 1000;
    ticked = now;
    if (isElsewhere) return;
    if (boost && now > boost.until) {
      const { kind, times, until } = boost;
      const inside = Math.max(0, seconds - (now - until) / 1000); // the page can have been asleep for an hour
      boost = null;
      if (kind === 'alles') earn(base() * (times - 1) * inside);
    }
    earn((speed() + perClick() * helpers()) * seconds);
  }
  function save() {
    if (isElsewhere) return;
    game.at = Date.now();
    write(KEY, game);
  }

  // ---------- sound ----------
  let audio = null;
  function beep(from, to, length = 0.09, kind = 'sine', loud = 0.1) {
    if (game.isMuted) return;
    audio ||= window.AudioContext && new AudioContext();
    if (!audio) return;
    if (audio.state === 'suspended') audio.resume();
    const now = audio.currentTime;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.type = kind;
    tone.frequency.setValueAtTime(from, now);
    tone.frequency.exponentialRampToValueAtTime(to, now + length);
    volume.gain.setValueAtTime(loud, now);
    volume.gain.exponentialRampToValueAtTime(0.001, now + length);
    tone.connect(volume).connect(audio.destination);
    tone.start(now);
    tone.stop(now + length);
  }
  const pop = () => { const high = between(260, 420); beep(high, high * 1.9); };
  const tune = (...notes) => notes.forEach((note, i) => setTimeout(() => beep(note, note, 0.16, 'triangle', 0.12), i * 90));

  // ---------- drawing: everything stands with its feet at (0, 0) ----------
  const canvas = $('garden');
  const ctx = canvas.getContext('2d');
  function shape(c, fill, path, width = 4) {
    c.beginPath();
    path(c);
    c.fillStyle = fill;
    c.fill();
    if (!width) return;
    c.lineWidth = width;
    c.strokeStyle = INK;
    c.stroke();
  }
  const ball = (c, x, y, r, fill, width = 4) => shape(c, fill, () => c.arc(x, y, r, 0, TAU), width);
  const box = (c, x, y, w, h, fill, r = 4, width = 4) => shape(c, fill, () => c.roundRect(x, y, w, h, r), width);
  const svg = (c, fill, d, width = 4) => {
    const path = new Path2D(d);
    c.fillStyle = fill;
    c.fill(path);
    if (!width) return;
    c.lineWidth = width;
    c.strokeStyle = INK;
    c.stroke(path);
  };
  // A line of points as a round body
  function body(c, points, width, fill) {
    c.beginPath();
    c.moveTo(...points[0]);
    for (const point of points.slice(1)) c.lineTo(...point);
    c.lineCap = c.lineJoin = 'round';
    c.lineWidth = width + 5;
    c.strokeStyle = INK;
    c.stroke();
    c.lineWidth = width;
    c.strokeStyle = fill;
    c.stroke();
  }

  // Who they are: from: how many worms you have had in this garden. wears: drawn on a head with a radius of about 10
  const TIERS = [
    { from: 0, colour: PINK, wears() {} },
    { from: 100, colour: '#ffb28a', wears(c) { svg(c, '#ffd84a', 'M-7-8L0-26 7-8z', 3); ball(c, 0, -27, 3, '#e2324b', 2); } },
    { from: 1000, colour: '#ffd36b', wears(c) { svg(c, '#e2324b', 'M0 12l-10-6v12zM0 12l10-6v12z', 2.5); } },
    { from: 1e4, colour: '#b8e07a', wears(c) { c.fillStyle = INK; c.fillRect(-10, -5, 9, 7); c.fillRect(1, -5, 9, 7); c.fillRect(-12, -5, 24, 2.5); } },
    { from: 1e5, colour: '#7fd6c2', wears(c) { svg(c, '#5b7fc0', 'M-10-6Q-9-20 0-20T10-6z', 3); ball(c, 0, -21, 4, '#fff', 2.5); } },
    { from: 1e6, colour: '#8db8ff', wears(c) { box(c, -7, -26, 14, 17, '#4a3b70', 1, 3); box(c, -12, -11, 24, 4, '#4a3b70', 2, 3); } },
    { from: 1e7, colour: '#c29bff', wears(c) { c.beginPath(); c.arc(0, -2, 12, Math.PI, 0); c.lineWidth = 3.5; c.strokeStyle = INK; c.stroke(); box(c, -15, -5, 6, 10, '#e2324b', 2, 2.5); box(c, 9, -5, 6, 10, '#e2324b', 2, 2.5); } },
    { from: 1e8, colour: '#ffcf3f', wears(c) { svg(c, '#ffe36b', 'M-10-8v-13l6 6 4-9 4 9 6-6v13z', 3); } },
    { from: 1e9, colour: '#e8eef7', wears(c) { c.globalAlpha *= 0.55; ball(c, 0, 0, 16, '#bfe6ff', 3); c.globalAlpha /= 0.55; } },
    { from: 1e11, colour: 'regenboog', wears(c) { c.beginPath(); c.moveTo(-3, -8); c.lineTo(-8, -20); c.moveTo(3, -8); c.lineTo(8, -20); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); ball(c, -8, -21, 3.5, '#ffd84a', 2); ball(c, 8, -21, 3.5, '#ffd84a', 2); } },
    { from: 1e13, colour: '#ff8a5c', wears(c, time = performance.now() / 1000) { svg(c, '#7fd6c2', 'M-11-6Q-10-19 0-19T11-6z', 3); c.fillStyle = INK; c.fillRect(-1.5, -27, 3, 9); const wide = 4 + Math.abs(Math.sin(time * 14)) * 9; box(c, -wide, -29, wide * 2, 4, '#e2324b', 2, 2); } },
  ];
  const colourOf = (tier, time) => (TIERS[tier].colour === 'regenboog' ? `hsl(${(time * 90) % 360} 90% 72%)` : TIERS[tier].colour);
  function face(c, tier, blink) {
    c.fillStyle = INK;
    if (blink) c.fillRect(-7, -1, 5, 2), c.fillRect(2, -1, 5, 2);
    else {
      c.beginPath();
      c.arc(-4, -1, 2.3, 0, TAU);
      c.arc(5, -1, 2.3, 0, TAU);
      c.fill();
    }
    c.beginPath();
    c.arc(0.5, 2, 3.5, 0.3, Math.PI - 0.3);
    c.lineWidth = 1.8;
    c.strokeStyle = INK;
    c.stroke();
    TIERS[tier].wears(c);
  }

  function cloud(c) {
    svg(c, '#fff', 'M-34 0a17 17 0 0 1 0-33 23 23 0 0 1 43-10 18 18 0 0 1 28 14 15 15 0 0 1-1 29z');
    c.translate(0, -15);
    face(c, 0, false);
  }
  const DRAW = {
    regen(c, time) {
      c.save();
      c.translate(0, -24);
      c.strokeStyle = '#8fd0ff';
      c.lineWidth = 3;
      c.beginPath();
      for (let i = 0; i < 5; i++) {
        const y = 6 + ((time * 60 + i * 13) % 22);
        c.moveTo(-28 + i * 14, y);
        c.lineTo(-30 + i * 14, y + 8);
      }
      c.stroke();
      cloud(c);
      c.restore();
    },
    compost(c, time) {
      svg(c, '#7cc04f', 'M-30-50q-4-16 8-14 4-14 14-4 10-14 16 0 16-4 18 8 10 4 4 12z');
      svg(c, '#ffd84a', 'M-6-60q12 8 20-4-2 18-16 14z', 3);
      box(c, -32, -50, 64, 50, '#a9683a');
      c.lineWidth = 4;
      c.beginPath();
      for (const y of [-34, -18]) { c.moveTo(-32, y); c.lineTo(32, y); }
      c.stroke();
      c.save();
      c.translate(16, -58 - Math.abs(Math.sin(time * 3)) * 6);
      ball(c, 0, 0, 9, PINK, 3);
      face(c, 0, false);
      c.restore();
    },
    appel(c, time) {
      svg(c, '#8a5a34', 'M-10 0l3-60h14l3 60z');
      const sway = Math.sin(time) * 2;
      shape(c, '#5fae4c', () => { c.arc(-34 + sway, -78, 28, 0.6, 4.2); c.arc(sway, -112, 32, 3.4, 6.1); c.arc(34 + sway, -80, 28, 5, 2.4); c.closePath(); });
      for (const [x, y] of [[-34, -76], [-6, -112], [26, -98], [36, -68], [0, -76]]) {
        ball(c, x + sway, y, 9, '#e2324b', 3);
        c.fillStyle = INK;
        c.beginPath();
        c.arc(x + sway + 2, y, 3, 0, TAU);
        c.fill();
      }
      body(c, [[30 + sway, -98], [37 + sway, -103 + Math.sin(time * 4) * 2]], 5, PINK);
    },
    spaghetti(c, time) {
      for (let i = 0; i < 3; i++) {
        const up = (time * 0.4 + i / 3) % 1;
        c.globalAlpha = 1 - up;
        ball(c, -26 + up * 14, -96 - up * 40, 7 + up * 8, '#fff', 0);
      }
      c.globalAlpha = 1;
      box(c, -34, -92, 16, 50, '#c65b3f');
      svg(c, '#e8a24f', 'M-46 0v-48l30-18v18l30-18v18l30-18v66z');
      c.beginPath();
      c.lineWidth = 5;
      c.strokeStyle = '#ffe9a8';
      for (let i = 0; i < 5; i++) {
        const y = -34 + i * 5;
        c.moveTo(44, y);
        c.quadraticCurveTo(58, y + Math.sin(time * 5 + i) * 6, 66, y + 14);
      }
      c.stroke();
      for (const x of [-36, -14, 8]) box(c, x, -36, 14, 13, '#bfe6ff', 2, 3);
      box(c, 26, -24, 14, 24, '#8a3b2a', 2, 3);
    },
    metro(c, time) {
      box(c, -48, -40, 96, 34, '#ffd84a', 9);
      for (const x of [-38, -12, 14]) {
        box(c, x, -34, 20, 15, '#bfe6ff', 3, 3);
        c.save();
        c.translate(x + 10, -23 + Math.sin(time * 9 + x) * 1.5);
        c.scale(0.55, 0.55);
        ball(c, 0, 0, 10, PINK, 3);
        face(c, 0, false);
        c.restore();
      }
      for (const x of [-30, 30]) ball(c, x, -5, 6, '#6b5a7a', 3);
    },
    disco(c, time) {
      const colours = ['#ff6fa0', '#ffd84a', '#7fd6c2', '#8db8ff'];
      c.save();
      c.translate(0, -44);
      c.globalAlpha = 0.5;
      for (let i = 0; i < 8; i++) {
        const angle = time * 0.8 + (i * TAU) / 8;
        c.fillStyle = colours[i % 4];
        c.beginPath();
        c.moveTo(0, 0);
        c.arc(0, 0, 42, angle, angle + 0.35);
        c.fill();
      }
      c.globalAlpha = 1;
      ball(c, 0, 0, 20, '#cfd8ec');
      c.lineWidth = 2;
      c.beginPath();
      for (const n of [-10, 0, 10]) { const w = Math.sqrt(400 - n * n); c.moveTo(-w, n); c.lineTo(w, n); }
      for (const n of [6, 15]) { c.moveTo(n, -Math.sqrt(400 - n * n)); c.ellipse(0, 0, n, 20, 0, -Math.PI / 2, Math.PI * 1.5); }
      c.stroke();
      c.restore();
    },
    wormgat(c, time) {
      c.save();
      c.translate(0, -34);
      for (let i = 5; i > 0; i--) {
        c.save();
        c.rotate(time * (1.6 - i * 0.2) + i);
        shape(c, ['#1d1336', '#4a3b9a', '#7a5bd0', '#b07bff', '#e6b8ff'][i - 1], () => c.ellipse(0, 0, i * 6.4, i * 5.2, 0, 0, TAU), i === 5 ? 4 : 0);
        c.restore();
      }
      c.restore();
    },
    zusje(c, time) {
      c.save();
      c.translate(0, -Math.abs(Math.sin(time * 4)) * 8);
      c.lineCap = 'round';
      for (const [width, colour] of [[11, INK], [6, '#f4daaa']]) {
        c.lineWidth = width;
        c.strokeStyle = colour;
        c.beginPath();
        c.moveTo(-6, -20); c.lineTo(-7, -3);
        c.moveTo(6, -20); c.lineTo(7, -3);
        c.moveTo(-12, -40); c.lineTo(-25, -56 + Math.sin(time * 8) * 4);
        c.moveTo(12, -40); c.lineTo(25, -56 - Math.sin(time * 8) * 4);
        c.stroke();
      }
      const tail = Math.sin(time * 8) * 3;
      svg(c, '#8a5a34', `M-16-74q-18-2-18 ${18 + tail} 12 2 20-10zM16-74q18-2 18 ${18 - tail}-12 2-20-10z`);
      svg(c, '#b07bff', 'M-9-46h18l9 30h-36z');
      ball(c, 0, -64, 19, '#f4daaa');
      svg(c, '#8a5a34', 'M-19-66q0-20 19-20t19 20q-10-10-19-10t-19 10z');
      c.fillStyle = INK;
      c.beginPath();
      c.arc(-7, -62, 2.6, 0, TAU);
      c.arc(7, -62, 2.6, 0, TAU);
      c.fill();
      shape(c, '#e2324b', () => { c.arc(0, -57, 6, 0, Math.PI); c.closePath(); }, 2.5);
      if (has('zusje1')) { c.translate(0, -74); c.scale(1.2, 1.2); TIERS[7].wears(c); }
      c.restore();
    },
    raket(c, time) {
      for (const [size, colour] of [[1, '#ff8a3c'], [0.55, '#ffe36b']]) svg(c, colour, `M${-14 * size}-20h${28 * size}q0 ${(26 + Math.sin(time * 30) * 7) * size}-${14 * size} ${(40 + Math.sin(time * 23) * 9) * size}-${14 * size}-14-${14 * size}-${(40 + Math.sin(time * 23) * 9) * size}z`, 0);
      svg(c, '#e2324b', 'M-18-52q-20 10-18 38l20-10zM18-52q20 10 18 38l-20-10z');
      svg(c, '#f4f0ff', 'M0-116q30 32 20 96h-40q-10-64 20-96z');
      svg(c, '#e2324b', 'M0-116q14 15 19 34h-38q5-19 19-34z');
      ball(c, 0, -58, 14, '#bfe6ff');
      c.save();
      c.translate(0, -56);
      c.scale(0.85, 0.85);
      ball(c, 0, 0, 10, PINK, 3);
      face(c, 0, time % 3 < 0.12);
      c.restore();
    },
    boek(c, time) {
      box(c, -46, -78, 92, 78, '#8a5a34');
      const colours = ['#e2324b', '#ffd84a', '#7fd6c2', '#8db8ff', '#c29bff', '#ff8a3c'];
      for (const [row, y] of [[0, -44], [1, -8]]) {
        c.fillStyle = '#4a2c2a';
        c.fillRect(-40, y - 28, 80, 28);
        for (let i = 0; i < 7; i++) {
          if (row === 0 && i === 3) continue; // somebody is reading there
          const high = 20 + ((i * 5 + row * 3) % 8);
          box(c, -39 + i * 11.3, y - high, 10, high, colours[(i + row * 2) % 6], 1, 2);
        }
      }
      c.save();
      c.translate(1, -52 + Math.sin(time * 2) * 2);
      c.scale(0.8, 0.8);
      ball(c, 0, 0, 11, PINK, 3);
      face(c, 0, time % 4 < 0.12);
      c.lineWidth = 2;
      for (const x of [-5, 6]) { c.beginPath(); c.arc(x, -1, 5, 0, TAU); c.stroke(); }
      c.restore();
    },
    tijd(c, time) {
      svg(c, '#a9683a', 'M-24-10l-8 12h12l6-10zM24-10l8 12h-12l-6-10z');
      for (const x of [-18, 18]) ball(c, x, -72, 9, '#ffd84a');
      ball(c, 0, -38, 34, '#ffd84a');
      ball(c, 0, -38, 26, '#fff6e2', 3);
      c.fillStyle = INK;
      for (let i = 0; i < 12; i++) c.fillRect(Math.cos((i * TAU) / 12) * 22 - 1.5, -38 + Math.sin((i * TAU) / 12) * 22 - 1.5, 3, 3);
      c.save();
      c.translate(0, -38);
      for (const [angle, long] of [[-time * 2.4, 18], [-time * 0.5, 12]]) { // the hands are worms, and they go back
        c.save();
        c.rotate(angle);
        body(c, [[0, 0], [long * 0.5, Math.sin(time * 9) * 2], [long, 0]], 5, PINK);
        c.restore();
      }
      c.restore();
    },
    planeet(c, time) {
      c.save();
      c.translate(0, -36);
      const ring = (from, to) => {
        for (const [width, colour] of [[10, INK], [5, '#ffd84a']]) {
          c.beginPath();
          c.ellipse(0, 4, 48, 13, -0.25, from, to);
          c.lineWidth = width;
          c.strokeStyle = colour;
          c.stroke();
        }
      };
      c.lineCap = 'butt';
      ring(Math.PI, TAU);
      for (let i = 0; i < 9; i++) { // all kinds of worms stick out of it
        const angle = (i * TAU) / 9 + time * 0.15;
        const wave = Math.sin(time * 4 + i * 2) * 0.2;
        body(c, [[Math.cos(angle) * 24, Math.sin(angle) * 24], [Math.cos(angle + wave) * 38, Math.sin(angle + wave) * 38]], 7, TIERS[i].colour);
      }
      ball(c, 0, 0, 29, PINK);
      c.save();
      c.scale(1.6, 1.6);
      face(c, 0, time % 5 < 0.13);
      c.restore();
      c.lineCap = 'butt';
      ring(0, Math.PI);
      c.restore();
    },
  };
  function gnome(c) {
    box(c, -11, -24, 22, 24, '#5b7fc0', 6, 3);
    ball(c, 0, -30, 10, '#f4daaa', 3);
    svg(c, '#fff', 'M-11-30q0 20 11 22 11-2 11-22-11 8-22 0z', 3);
    svg(c, '#e2324b', 'M-13-34q13-7 26 0L3-64z', 3);
  }

  // ---------- the garden ----------
  let W = 960;
  let H = 600;
  let scale = 1;
  let ground = 330;
  let still = null; // everything that does not move, drawn once
  let MOST = 90;
  let isSharp = true;

  function resize() {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    const ratio = Math.min(devicePixelRatio || 1, isSharp ? 2 : 1);
    canvas.width = Math.round(clientWidth * ratio);
    canvas.height = Math.round(clientHeight * ratio);
    scale = Math.min(canvas.height / 600, canvas.width / 520);
    W = canvas.width / scale;
    H = canvas.height / scale;
    ground = Math.round(H * 0.58);
    still = paintStill();
    for (const worm of crowd) place(worm);
    $('worm').style.cssText = `left:50%;top:${((ground - 90) / H) * 100}%`;
  }
  function paintStill() {
    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    const c = out.getContext('2d');
    c.scale(scale, scale);
    const hour = new Date().getHours();
    const isNight = hour < 6 || hour >= 21;
    const isEvening = !isNight && (hour < 8 || hour >= 18);
    const sky = c.createLinearGradient(0, 0, 0, ground);
    const colours = isNight ? ['#1b1a45', '#4b3d86'] : isEvening ? ['#6f7fd0', '#ffc59a'] : ['#79c7f5', '#d8f3ff'];
    sky.addColorStop(0, colours[0]);
    sky.addColorStop(1, colours[1]);
    c.fillStyle = sky;
    c.fillRect(0, 0, W, ground + 4);
    if (isNight) {
      c.fillStyle = '#fff';
      for (let i = 0; i < 50; i++) c.fillRect((i * 137.5) % W, (i * 61.8) % (ground - 60), 2 + (i % 2), 2 + (i % 2));
      ball(c, W * 0.1, 120, 26, '#fdf3c8', 0);
    } else ball(c, W * 0.1, 120, 30, isEvening ? '#ffb35c' : '#ffe36b', 0);
    c.fillStyle = isNight ? '#2f5a4e' : '#a5d977';
    c.beginPath();
    c.moveTo(0, ground);
    for (let x = 0; x <= W + 20; x += 20) c.lineTo(x, ground - 46 - Math.sin(x / 90) * 18 - Math.sin(x / 37 + 1) * 5);
    c.lineTo(W, ground);
    c.fill();
    // The fence
    c.fillStyle = isNight ? '#8d86ad' : '#fff6e2';
    for (let x = 10; x < W; x += 34) {
      c.beginPath();
      c.moveTo(x, ground);
      c.lineTo(x, ground - 38);
      c.lineTo(x + 7, ground - 46);
      c.lineTo(x + 14, ground - 38);
      c.lineTo(x + 14, ground);
      c.fill();
    }
    c.fillRect(0, ground - 30, W, 6);
    const soil = c.createLinearGradient(0, ground, 0, H);
    soil.addColorStop(0, '#8a5638');
    soil.addColorStop(1, '#4a2c2a');
    c.fillStyle = soil;
    c.fillRect(0, ground, W, H - ground);
    for (let i = 0; i < 46; i++) { // stones, the same ones every time
      c.fillStyle = i % 3 ? '#6b4030' : '#a87853';
      c.beginPath();
      c.ellipse((i * 211.3) % W, ground + 40 + ((i * 97.7) % (H - ground - 50)), 4 + (i % 5) * 2, 3 + (i % 4) * 1.5, i, 0, TAU);
      c.fill();
    }
    c.fillStyle = isNight ? '#3f8a55' : '#6cc04f';
    c.beginPath();
    c.moveTo(0, ground - 8);
    for (let x = 0; x <= W + 12; x += 12) c.lineTo(x + 6, ground - 14 - (x % 5)), c.lineTo(x + 12, ground - 7);
    c.lineTo(W, ground + 18);
    for (let x = W; x >= -20; x -= 20) c.quadraticCurveTo(x + 10, ground + 26, x, ground + 16);
    c.fill();
    return out;
  }

  // ---------- the crowd ----------
  const NAMES = ['Kees', 'Truus', 'Wim', 'Sjaak', 'Ria', 'Henk', 'Gerda', 'Joop', 'Annie', 'Piet', 'Corrie', 'Bep', 'Dirk', 'Loes', 'Harrie', 'Mies', 'Teun', 'Greetje', 'Koos', 'Nel', 'Wormelia', 'Sliert', 'Kronkel', 'Spaghettina', 'Meneer Glibber', 'Wiebel', 'Kees 2'];
  const SAYS = [
    ['{n}. Aangenaam.', '{n}. Pleased to meet you.'], ['Ik ben {n}. Ik woon hier.', 'I am {n}. I live here.'], ['{n}! Dat ben ik!', '{n}! That is me!'],
    ['Zoek je {n}? Die staat achter me. O nee, dat is mijn staart.', 'Looking for {n}? Right behind me. Oh no, that is my tail.'], ['{n}. Geen familie. Of wel. Ja, wel.', '{n}. No relation. Or yes. Yes, we are.'],
  ];
  const crowd = [];
  const flying = []; // worms that just came out, words and confetti
  const topTier = () => TIERS.findLastIndex(({ from }) => game.total >= from);
  // More and more, but slower and slower, and never above MOST
  const wanted = () => Math.min(MOST, Math.floor(game.total <= 20 ? game.total : 20 + 11 * Math.log10(game.total / 20)));
  function place(worm) {
    worm.x = worm.part * W;
    worm.y = worm.isUp ? ground + 6 + worm.deep * 14 : ground + 48 + worm.deep * Math.max(30, H - ground - 178);
  }
  function settle(part) {
    const worm = { part: part ?? Math.random(), deep: Math.random(), isUp: Math.random() < 0.42, dir: pick([-1, 1]), speed: between(10, 26), phase: Math.random() * 10, size: between(0.75, 1.15), tier: 0, age: 0, name: pick(NAMES), blink: Math.random() * 5 };
    if (worm.isUp && Math.abs(worm.part - 0.5) < 130 / W) worm.part += worm.part < 0.5 ? -130 / W : 100 / W;
    dress(worm);
    place(worm);
    crowd.push(worm);
    return worm;
  }
  function dress(worm) {
    const top = topTier();
    worm.tier = Math.max(0, top - Math.floor(Math.random() ** 1.6 * 4));
    worm.next = between(6, 24);
  }
  const wormPoints = [];
  function drawWorm(c, worm, time) {
    const { tier, size, dir } = worm;
    const colour = colourOf(tier, time + worm.phase);
    const isParty = Boolean(boost);
    const grown = Math.min(1, worm.age * 3);
    wormPoints.length = 0;
    c.save();
    c.translate(worm.x, worm.y);
    c.scale(size * grown, size * grown);
    let head;
    if (worm.isUp) { // half out of the grass
      const up = 20 + Math.sin(time * (isParty ? 9 : 1.6) + worm.phase) * (isParty ? 12 : 6);
      const sway = Math.sin(time * 2 + worm.phase) * 5;
      for (let i = 0; i <= 3; i++) wormPoints.push([sway * (i / 3) ** 2, 8 - ((up + 8) * i) / 3]);
      head = wormPoints[3];
      worm.hitX = worm.x + head[0] * size;
      worm.hitY = worm.y + head[1] * size;
    } else {
      const beat = time * (isParty ? 11 : 5) + worm.phase;
      for (let i = 0; i < 6; i++) wormPoints.push([(i - 5) * 8 * dir, Math.sin(beat - i * 0.9) * 4]);
      head = wormPoints[5];
      worm.hitX = worm.x - 18 * dir;
      worm.hitY = worm.y;
    }
    body(c, wormPoints, 13, colour);
    if (worm.isUp) { // a little heap where it comes out
      c.fillStyle = '#7a4a30';
      c.beginPath();
      c.ellipse(0, 9, 14, 5, 0, 0, TAU);
      c.fill();
    }
    c.translate(...head);
    face(c, tier, (time + worm.blink) % 4 < 0.12);
    c.restore();
  }

  function float(x, y, text, colour = '#fff', life = 1.1) {
    if (flying.filter((one) => one.text).length > 24) return;
    flying.push({ x, y, up: -70, side: between(-14, 14), life, all: life, text, colour });
  }
  function toss(x, y) {
    if (flying.filter((one) => one.isWorm).length > 28) return;
    flying.push({ isWorm: true, x, y, up: between(-330, -210), side: between(-190, 190), turn: between(-7, 7), angle: 0, life: 3, all: 3, tier: Math.max(0, topTier() - Math.floor(Math.random() * 3)) });
  }
  function confetti(x, y, count = 40) {
    if (isCalm) return;
    for (let i = 0; i < count && flying.length < 160; i++) flying.push({ isPaper: true, x, y, up: between(-420, -120), side: between(-240, 240), angle: 0, turn: between(-9, 9), life: 2, all: 2, colour: pick(['#ffd84a', '#ff6fa0', '#7fd6c2', '#8db8ff', '#fff']) });
  }

  // ---------- the big worm. It dresses up when the garden grows ----------
  const LOOKS = [
    [100, ['Het wormpje heeft een feesthoed gevonden.', 'The worm found a party hat.']],
    [1000, ['Het wormpje draagt nu een strik. Voor de foto.', 'The worm wears a bow tie now. For the photo.']],
    [1e4, ['Zonnebril. Onder de grond. Heel normaal.', 'Sunglasses. Underground. Perfectly normal.']],
    [1e6, ['Een miljoen! Het wormpje heeft een hoge hoed gekocht.', 'A million! The worm bought a top hat.']],
    [1e8, ['Het wormpje is nu koning van de tuin. Niemand heeft gestemd.', 'The worm is now king of the garden. Nobody voted.']],
    [1e10, ['Het wormpje gaat naar de ruimte. Zodra het een raket heeft.', 'The worm is going to space. As soon as it has a rocket.']],
    [1e13, ['Het wormpje heeft de kroon geruild voor een propellerpet. Goede ruil.', 'The worm traded the crown for a propeller hat. Good trade.']],
  ];
  const big = { squash: 0, smile: 0, lookX: 0, lookY: 0 };
  function drawBig(c, time) {
    const { total } = game;
    // Out of the ground, over a hump, back into the ground, and up again with its head
    const sway = Math.sin(time * 1.3) * 7 + big.lookX * 10;
    const crawl = Math.sin(time * 2.2) * 4;
    const points = [];
    for (let i = 0; i <= 12; i++) points.push([-128 + i * 7.6, 34 - Math.sin((i / 12) * Math.PI) * (98 + crawl)]);
    const neck = [];
    for (let i = 0; i <= 12; i++) {
      const up = i / 12;
      neck.push([14 + Math.sin(up * Math.PI * 1.15) * 34 + sway * up * up, 34 - up * 160 + crawl * up]);
    }
    const [hx, hy] = neck[12];
    const skin = boost ? `hsl(${(time * 200) % 360} 90% 78%)` : PINK;
    c.save();
    c.translate(W / 2, ground + 8);
    c.scale(1 + big.squash * 0.16, 1 - big.squash * 0.2);
    c.save();
    c.beginPath();
    c.rect(-260, -400, 520, 412);
    c.clip(); // the rest is in the ground
    for (const line of [points, neck]) {
      body(c, line, 50, skin);
      c.save(); // the rings
      c.lineCap = 'butt';
      c.lineWidth = 50;
      c.strokeStyle = 'rgb(200 70 105 / 40%)';
      c.setLineDash([5, 17]);
      c.lineDashOffset = -9;
      c.beginPath();
      c.moveTo(...line[0]);
      for (const point of line.slice(1, line === neck ? 10 : 13)) c.lineTo(...point);
      c.stroke();
      c.restore();
    }
    ball(c, hx, hy, 40, skin, 5);
    c.restore();
    c.save();
    c.translate(hx, hy - 2);
    c.scale(0.88, 0.88);
    c.fillStyle = '#ff7f9a';
    for (const x of [-27, 27]) { c.beginPath(); c.ellipse(x, 14, 8, 5, 0, 0, TAU); c.fill(); }
    const isBlink = time % 5 < 0.13;
    for (const x of [-15, 15]) {
      if (isBlink) {
        c.lineWidth = 5;
        c.strokeStyle = INK;
        c.beginPath();
        c.moveTo(x - 9, 0);
        c.lineTo(x + 9, 0);
        c.stroke();
      } else {
        ball(c, x, -2, 13, '#fff');
        c.fillStyle = INK;
        c.beginPath();
        c.arc(x + big.lookX * 5, -2 + big.lookY * 5, 6.5, 0, TAU);
        c.fill();
        c.fillStyle = '#fff';
        c.beginPath();
        c.arc(x + big.lookX * 5 + 2.5, -5 + big.lookY * 5, 2.2, 0, TAU);
        c.fill();
      }
    }
    if (big.smile > 0 || boost) shape(c, '#a02040', () => { c.arc(0, 17, 12, 0, Math.PI); c.closePath(); });
    else {
      c.lineWidth = 4.5;
      c.strokeStyle = INK;
      c.beginPath();
      c.arc(0, 13, 11, 0.35, Math.PI - 0.35);
      c.stroke();
    }
    c.save();
    c.scale(2.6, 2.6);
    if (total >= 1000) { c.save(); c.translate(0, 9); TIERS[2].wears(c); c.restore(); }
    if (total >= 1e4) TIERS[3].wears(c);
    c.translate(0, -4);
    if (total >= 1e13) TIERS[10].wears(c, time);
    else if (total >= 1e8) TIERS[7].wears(c);
    else if (total >= 1e6) TIERS[5].wears(c);
    else if (total >= 100) TIERS[1].wears(c);
    c.restore();
    if (total >= 1e10) { c.scale(3.6, 3.6); TIERS[8].wears(c); }
    c.restore();
    c.restore();
    for (const [x, size] of [[-128, 0.5], [-10, 0.75]]) heap(c, W / 2 + x, size);
  }
  // The earth where it goes in and out of the ground
  function heap(c, x, size) {
    c.save();
    c.translate(x, ground + 14);
    c.scale(size, size * 0.8);
    svg(c, '#7a4a30', 'M-88 14Q-70-16-40-10-20-20 0-12 22-22 42-10 72-16 88 14 40 26 0 24T-88 14z');
    c.fillStyle = '#a87853';
    for (const [dx, dy] of [[-46, 4], [-12, 8], [24, 2], [52, 8]]) c.fillRect(dx, dy, 7, 5);
    c.restore();
  }

  // ---------- your avatar is the gardener ----------
  const me = { avatar: null, parts: null, jump: 0, say: null, until: 0 };
  if (window.Avatar) {
    me.avatar = Avatar.saved() ? Avatar.load() : Avatar.random();
    Avatar.layers(me.avatar).then((parts) => { me.parts = parts; }).catch(() => {});
  }
  const GARDENER = [
    ['Ik geef ze water. Ze vragen steeds om een bubbelbad.', 'I water them. They keep asking for a hot tub.'], ['Ik kwam hier voor één wormpje.', 'I came here for one worm.'],
    ['Ze hebben allemaal een naam. Ik weet er vier.', 'They all have a name. I know four.'], ['Niet op mij klikken. Op het wormpje.', 'Do not click me. Click the worm.'], ['Ik wilde eigenlijk tomaten.', 'I actually wanted tomatoes.'],
  ];
  const meAt = () => W * (W < 700 ? 0.74 : 0.68);
  function drawMe(c, time) {
    if (!me.parts) return;
    const size = 0.44;
    c.save();
    c.translate(meAt() - 65 * size, ground + 6 - 260 * size - Math.sin(me.jump * Math.PI) * 34);
    c.scale(size, size);
    const pose = me.jump > 0 ? Avatar.move(me.avatar, 'jump', 1 - me.jump) : boost ? Avatar.move(me.avatar, 'win', time) : Avatar.move(me.avatar, 'idle', time);
    Avatar.paint(c, me.parts, me.jump > 0 || boost ? pose : { ...pose, leftArm: -62 + Math.sin(time * 1.5) * 6 });
    c.restore();
    if (me.jump > 0 || boost) return;
    // The watering can
    c.save();
    c.translate(meAt() - 31, ground - 48);
    c.rotate(-0.25 + Math.sin(time * 1.5) * 0.12);
    c.scale(0.8, 0.8);
    svg(c, '#5b9bd5', 'M-10-14h24v24h-24zM-10-4l-16-10-4 6 20 12z', 3);
    c.restore();
    c.fillStyle = '#8fd0ff';
    for (let i = 0; i < 4; i++) {
      const fall = (time * 1.4 + i / 4) % 1;
      c.fillRect(meAt() - 58 - fall * 6 + (i % 2) * 5, ground - 54 + fall * 52, 3, 7);
    }
  }
  function bubble(c, x, y, text) {
    c.font = '600 17px "Pixelify Sans", monospace';
    const lines = [''];
    for (const word of text.split(' ')) {
      const longer = `${lines.at(-1)} ${word}`.trim();
      if (c.measureText(longer).width > 210) lines.push(word);
      else lines[lines.length - 1] = longer;
    }
    const wide = Math.max(...lines.map((one) => c.measureText(one).width)) + 24;
    const high = lines.length * 20 + 14;
    const left = clamp(x - wide / 2, 6, W - wide - 6);
    box(c, left, y - high, wide, high, '#fff', 8);
    c.fillStyle = INK;
    c.textAlign = 'center';
    lines.forEach((one, i) => c.fillText(one, left + wide / 2, y - high + 22 + i * 20));
  }
  let spoken = null; // { x, y, text, until }

  // ---------- visitors: a golden worm, and a bird ----------
  let gold = null;
  let goldAt = performance.now() + between(45, 90) * 1000;
  let bird = null;
  let birdAt = performance.now() + between(100, 170) * 1000;
  function callGold() {
    gold = { dir: pick([-1, 1]), time: 0, all: has('goud0') ? 21 : 13 };
    gold.x = gold.dir > 0 ? -30 : W + 30;
    tune(880, 1175);
  }
  function catchGold() {
    const { x, y } = gold;
    gold = null;
    game.gold += 1;
    tune(660, 880, 1100, 1320);
    confetti(x, y);
    const luck = Math.random();
    const now = performance.now();
    const long = has('goud2') ? 2 : 1;
    const times = has('altijd4') ? 10 : 7;
    if (luck < 0.45 && base() > 0) {
      boost = { kind: 'alles', times, from: now, until: now + 40000 * long };
      news([`GOUDKOORTS! Alles gaat ${times} keer zo snel.`, `GOLD FEVER! Everything goes ${times} times as fast.`], true);
    } else if (luck < 0.65) {
      boost = { kind: 'klik', times: 20, from: now, until: now + 13000 * long };
      news(['KIETELKOORTS! Elke klik telt twintig keer. KLIK DAN!', 'TICKLE FEVER! Every click counts twenty times. CLICK THEN!'], true);
    } else {
      const gift = Math.min(game.bank * 0.15, base() * 900) * (has('goud3') ? 3 : 1) + 13;
      earn(gift);
      float(x, y - 20, `+${number(gift)}`, '#ffd84a', 2);
      news([`Het gouden wormpje nam vrienden mee: ${number(gift)}.`, `The golden worm brought friends: ${number(gift)}.`], true);
    }
    me.jump = 1;
    renderHud();
  }
  function callBird() {
    const dir = pick([-1, 1]);
    bird = { dir, x: dir > 0 ? -40 : W + 40, y: ground - 200, to: W * (dir > 0 ? between(0.14, 0.32) : between(0.74, 0.9)), hits: 0, time: 0, state: 'komt' };
    if (has('merel1')) return news(['De merel komt op bezoek. Hij heeft iets bij zich.', 'The blackbird comes to visit. It brought something.'], true);
    news(['Een merel! Klik hem weg, voordat hij iemand meeneemt.', 'A blackbird! Click it away before it takes somebody.'], true);
  }
  function hitBird() {
    bird.hits += 1;
    beep(900, 1500, 0.08, 'square', 0.04);
    float(bird.x, bird.y - 40, pick([['KSST!', 'SHOO!'], ['TJIEP?!', 'TWEET?!'], ['HÉ!', 'HEY!']].map(t)));
    if (bird.hits < 3) return;
    game.birds += 1;
    const gift = (base() * 60 + 10) * (has('merel0') ? 5 : 1);
    earn(gift);
    float(bird.x, bird.y - 60, `+${number(gift)}`, '#ffd84a', 2);
    news([`Merel weggejaagd. ${number(gift)} wormpjes durven weer naar buiten.`, `Blackbird chased away. ${number(gift)} worms dare to come out again.`], true);
    bird.state = 'gaat';
  }
  function moveBird(dt) {
    bird.time += dt;
    if (bird.state === 'komt') {
      bird.x += Math.sign(bird.to - bird.x) * Math.min(Math.abs(bird.to - bird.x), 190 * dt);
      bird.y += (ground - 4 - bird.y) * Math.min(1, dt * 2);
      if (Math.abs(bird.to - bird.x) < 2) Object.assign(bird, { state: 'kijkt', time: 0, y: ground - 4 });
    } else if (bird.state === 'kijkt') {
      bird.y = ground - 4 - Math.abs(Math.sin(bird.time * 5)) * 8;
      if (bird.time > 11) {
        const worm = crowd.filter((one) => one.isUp).sort((a, b) => Math.abs(a.x - bird.x) - Math.abs(b.x - bird.x))[0];
        if (has('merel1')) {
          const gift = base() * 120 + 10;
          earn(gift);
          float(bird.x, bird.y - 60, `+${number(gift)}`, '#ffd84a', 2);
          news([`De merel bracht een mandje met ${number(gift)} wormpjes terug. Met een strik erom.`, `The blackbird brought back a basket of ${number(gift)} worms. With a bow on it.`], true);
        } else if (worm) {
          crowd.splice(crowd.indexOf(worm), 1);
          bird.loot = worm.tier;
          news([`De merel heeft ${worm.name} meegenomen. ${worm.name} vindt het uitzicht prachtig.`, `The blackbird took ${worm.name}. ${worm.name} loves the view.`], true);
        }
        bird.state = 'gaat';
      }
    } else {
      bird.x += bird.dir * 230 * dt;
      bird.y -= 150 * dt;
      if (bird.y < -60) bird = null;
    }
  }
  function drawBird(c, time) {
    c.save();
    c.translate(bird.x, bird.y);
    c.scale(bird.dir, 1);
    const isFlying = bird.state !== 'kijkt';
    const flap = isFlying ? Math.sin(time * 24) * 16 : 0;
    if (!isFlying) { c.lineWidth = 3; c.strokeStyle = '#e08a1e'; c.beginPath(); c.moveTo(-4, -8); c.lineTo(-4, 3); c.moveTo(6, -8); c.lineTo(6, 3); c.stroke(); }
    if (bird.loot !== undefined) body(c, [[36, -30], [38, -20], [34, -10 + Math.sin(time * 9) * 3]], 7, colourOf(bird.loot, time));
    svg(c, '#2b2433', 'M-26-16l-18-8 4 14z');
    svg(c, '#2b2433', 'M-28-18Q-10-38 12-30 14-46 26-44 38-42 34-28 28-4 0-6-20-6-28-18z');
    svg(c, '#ffb02e', 'M34-38l14 5-14 5z', 3);
    ball(c, 27, -36, 3, '#fff', 0);
    svg(c, '#41374d', `M-14-22Q0-${30 + flap} 12-20 0-8-14-22z`, 3);
    c.restore();
  }
  function drawGold(c, time) {
    gold.y = ground - 20;
    const points = [];
    const arch = (Math.sin(time * 7) + 1) * 12;
    for (let i = 0; i < 7; i++) points.push([(i - 6) * (10 - arch * 0.2) * gold.dir, -Math.sin((i / 6) * Math.PI) * arch]);
    c.save();
    c.translate(gold.x, gold.y);
    c.globalAlpha = 0.35;
    ball(c, -26 * gold.dir, -4, 46 + Math.sin(time * 6) * 5, '#fff3a8', 0);
    c.globalAlpha = 1;
    body(c, points, 17, '#ffcf3f');
    c.fillStyle = '#fff';
    for (let i = 0; i < 4; i++) {
      const s = Math.abs(Math.sin(time * 5 + i * 2)) * 6;
      c.fillRect(-26 * gold.dir + Math.cos(i * 2.2 + time) * 40 - s / 2, Math.sin(i * 1.7 + time) * 30 - 8 - s / 2, s, s);
    }
    c.scale(1.25, 1.25);
    face(c, 7, false);
    c.restore();
  }

  // ---------- one picture ----------
  const at = (c, x, y, size, draw, ...rest) => {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    draw(c, ...rest);
    c.restore();
  };
  function scene(c, time) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(still, 0, 0);
    c.scale(scale, scale);
    if (owns('planeet')) at(c, W * 0.25, 206 + Math.sin(time * 0.5) * 6, 1 + Math.min(owns('planeet'), 40) * 0.01, DRAW.planeet, time);
    if (owns('raket')) for (let i = 0; i < Math.min(1 + Math.floor(owns('raket') / 25), 3); i++) { // up out of the garden, again and again
      const way = (time * 0.09 + i / 3) % 1;
      c.save();
      c.translate(W * (0.66 + i * 0.1 - way * 0.12), ground - way * way * (ground + 160));
      c.rotate(-way * 0.25);
      c.scale(0.62, 0.62);
      DRAW.raket(c, time + i);
      c.restore();
    }
    if (owns('wormgat')) {
      at(c, W * 0.86, 168, 0.9 + Math.min(owns('wormgat'), 40) * 0.015, DRAW.wormgat, time);
      const out = (time * 0.7) % 1;
      at(c, W * 0.86 - out * 60, 138 + out * out * 110, 0.9 * Math.min(1, (1 - out) * 4), () => { body(c, [[0, 0], [7, -4], [14, 0]], 9, colourOf(topTier(), time)); });
    }
    const clouds = Math.min(owns('regen'), 6);
    for (let i = 0; i < clouds; i++) {
      const x = ((i * 0.37 + 0.2 + time * 0.006 * (1 + (i % 3) * 0.3)) % 1.2) * W - W * 0.1;
      at(c, x, 175 + (i % 3) * 34, 0.75 + (i % 2) * 0.2, DRAW.regen, time + i);
    }
    if (owns('spaghetti')) at(c, W * 0.25, ground - 8, 0.85 + Math.min(owns('spaghetti'), 30) * 0.012, DRAW.spaghetti, time);
    for (let i = Math.min(owns('appel'), 3) - 1; i >= 0; i--) at(c, W * 0.83 + [0, W * 0.07, -W * 0.055][i], ground - 4 - i * 4, 0.95 - i * 0.14, DRAW.appel, time + i * 2);
    if (owns('compost')) at(c, W * 0.09, ground + 2, 0.85 + Math.min(owns('compost'), 30) * 0.01, DRAW.compost, time);
    for (let i = Math.min(owns('zusje'), 3) - 1; i >= 0; i--) at(c, W * 0.94 - i * 34, ground + 6, 0.9, DRAW.zusje, time + i * 0.4);
    if (has('tuin0')) at(c, W * 0.165, ground + 8, 1, gnome);
    if (owns('boek')) {
      box(c, W * 0.81 - 66, ground + 38, 132, 104, '#2b1840', 22);
      at(c, W * 0.81, ground + 134, 1.05, DRAW.boek, time);
    }
    if (owns('tijd')) {
      box(c, W * 0.5 - 48, ground + 44, 96, 98, '#2b1840', 22);
      at(c, W * 0.5, ground + 134, 0.98, DRAW.tijd, time);
    }
    if (owns('disco')) {
      const [x, y] = [W * 0.19, ground + 132];
      box(c, x - 74, y - 94, 148, 104, '#2b1840', 26);
      at(c, x, y - 12, 0.95, DRAW.disco, time);
      for (const i of [-1, 1]) at(c, x + i * 48, y + 2, 0.9, () => { const s = Math.sin(time * 9 + i) * 8; body(c, [[0, 0], [s * 0.3, -9], [s, -20]], 10, colourOf(Math.max(0, topTier() - 1), time)); c.translate(s, -20); face(c, 6, false); });
    }
    if (owns('metro')) {
      c.fillStyle = '#2f1c22';
      c.fillRect(0, H - 112, W, 46);
      c.fillStyle = '#8b7f8e';
      c.fillRect(0, H - 70, W, 4);
      const long = Math.min(2 + Math.floor(owns('metro') / 4), 7);
      const lap = W + long * 102 + 160;
      const front = (time * 170) % lap;
      for (let i = 0; i < long; i++) {
        const x = front - i * 102 - 50;
        if (x > -60 && x < W + 60) at(c, x, H - 68, 1, DRAW.metro, time + i);
      }
    }
    for (const worm of crowd) if (!worm.isUp) drawWorm(c, worm, time);
    drawBig(c, time);
    drawMe(c, time);
    for (const worm of crowd) if (worm.isUp) drawWorm(c, worm, time);
    if (gold) drawGold(c, time);
    if (bird) drawBird(c, time);
    for (const one of flying) {
      c.save();
      c.translate(one.x, one.y);
      c.globalAlpha = clamp((one.life / one.all) * 2, 0, 1);
      if (one.isWorm) {
        c.rotate(one.angle);
        body(c, [[-9, 4], [-3, -4], [4, 3], [10, -2]], 9, colourOf(one.tier, time));
        c.fillStyle = INK;
        c.fillRect(8, -5, 3, 3);
      } else if (one.isPaper) {
        c.rotate(one.angle);
        c.fillStyle = one.colour;
        c.fillRect(-4, -3, 8, 6);
      } else {
        c.font = '700 24px "Pixelify Sans", monospace';
        c.textAlign = 'center';
        c.lineWidth = 6;
        c.lineJoin = 'round';
        c.strokeStyle = INK;
        c.strokeText(one.text, 0, 0);
        c.fillStyle = one.colour;
        c.fillText(one.text, 0, 0);
      }
      c.restore();
    }
    if (spoken) bubble(c, spoken.x, spoken.y, spoken.text);
  }

  // ---------- every frame ----------
  let last = performance.now();
  let settleAt = 0;
  let helpAt = 1;
  let looked = 0; // which of LOOKS it has already
  const lookOf = () => LOOKS.filter(([from]) => game.total >= from).length;
  looked = lookOf();
  function step(now) {
    const passed = (now - last) / 1000;
    const dt = Math.min(0.05, passed);
    last = now;
    const time = now / 1000;
    tick();
    if (!still) resize();
    if (!still) return requestAnimationFrame(step);

    // One by one, so you see them come. The bird can have taken one
    settleAt -= dt;
    const missing = wanted() - crowd.length;
    if (missing > 0 && settleAt <= 0) {
      settle();
      settleAt = missing > 20 ? 0.03 : 0.25;
    } else if (missing < 0) crowd.splice(0, 1);
    for (const worm of crowd) {
      worm.age += dt;
      worm.next -= dt;
      if (worm.next < 0) dress(worm);
      if (worm.isUp) continue;
      worm.x += worm.dir * worm.speed * (boost ? 4 : 1) * dt;
      if (worm.x < -20) worm.dir = 1;
      if (worm.x > W + 20) worm.dir = -1;
      worm.part = worm.x / W;
    }
    for (const one of [...flying]) {
      one.life -= dt;
      one.x += one.side * dt;
      one.y += one.up * dt;
      if (one.isWorm || one.isPaper) {
        one.up += 620 * dt;
        one.angle += one.turn * dt;
      }
      if (one.life <= 0 || (one.isWorm && one.up > 0 && one.y > ground + 6)) flying.splice(flying.indexOf(one), 1);
    }
    big.squash *= Math.exp(-dt * 11);
    big.smile = Math.max(0, big.smile - dt);
    me.jump = Math.max(0, me.jump - dt * 1.6);
    if (spoken && now > spoken.until) spoken = null;
    helpAt -= dt * helpers();
    if (helpAt <= 0) { // tick() counts it, this is to see it
      helpAt = 1;
      big.squash = Math.max(big.squash, 0.45);
      float(W / 2 + between(40, 90), ground - 120, `+${number(perClick(), 1)}`, '#bfe6ff', 0.9);
    }

    if (!gold && now > goldAt) callGold();
    if (gold) {
      gold.time += dt;
      gold.x += (gold.dir * (W + 60) * dt) / gold.all;
      if (gold.time > gold.all) gold = null;
      goldAt = now + between(70, 150) * (has('goud1') ? 500 : 1000); // every frame, so the wait also starts when you catch it
    }
    if (!bird && now > birdAt && crowd.length > 8) callBird();
    if (bird) {
      moveBird(dt);
      birdAt = now + between(120, 240) * 1000;
    }
    const looks = lookOf();
    if (looks > looked) {
      news(LOOKS[looks - 1][1], true);
      confetti(W / 2, ground - 180, 60);
      tune(523, 659, 784, 1047);
      me.jump = 1;
    }
    looked = looks;
    if (game.total >= 1e5 && !game.isCheat) unlock('nogeenwormpje');

    scene(ctx, time);
    watchSpeed(passed);
    requestAnimationFrame(step);
  }

  // Too slow for this computer or phone? First a less sharp picture, then fewer worms
  const slow = { sum: 0, count: 0 };
  function watchSpeed(passed) {
    if (passed > 0.4) return; // that was another tab, or a file that was loading
    slow.sum += passed;
    slow.count += 1;
    if (slow.count < 120) return;
    const average = slow.sum / slow.count;
    slow.sum = slow.count = 0;
    if (average < 0.026) return;
    if (isSharp && (devicePixelRatio || 1) > 1) {
      isSharp = false;
      resize();
    } else if (MOST > 24) {
      MOST = Math.max(24, Math.round(MOST * 0.7));
      crowd.splice(MOST);
    }
  }

  // ---------- clicking ----------
  const recent = [];
  let hasUnion = false;
  function clickWorm(x = W / 2 + between(-20, 50), y = ground - 150) {
    const now = performance.now();
    while (recent.length && now - recent[0] > 1000) recent.shift();
    if (recent.length >= 30) { // nobody clicks this fast
      if (!hasUnion) news(['Dertig klikken per seconde? De wormpjes hebben de vakbond gebeld.', 'Thirty clicks per second? The worms called their union.'], true);
      hasUnion = true;
      return;
    }
    recent.push(now);
    const isLucky = Math.random() < (has('geluk1') ? 0.1 : has('geluk0') ? 0.04 : 0);
    const count = perClick() * (isLucky ? 10 : 1);
    earn(count);
    game.clicks += 1;
    big.squash = 1;
    big.smile = 0.5;
    float(x + between(-34, 34), y - 34, `+${number(count, 1)}`, isLucky ? '#ffd84a' : '#fff', isLucky ? 1.8 : 1.1);
    if (isLucky) { confetti(x, y - 20, 14); beep(660, 1320, 0.18, 'triangle', 0.1); }
    toss(W / 2 + between(-120, 40), ground - 70);
    pop();
    renderHud();
  }
  const point = (event) => {
    const area = canvas.getBoundingClientRect();
    return [((event.clientX - area.left) / area.width) * W, ((event.clientY - area.top) / area.height) * H];
  };
  const near = (x, y, tx, ty, far) => Math.hypot(x - tx, y - ty) < far;
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button > 0) return;
    event.preventDefault();
    const [x, y] = point(event);
    if (gold && near(x, y, gold.x - 26 * gold.dir, gold.y - 6, 56)) return catchGold();
    if (bird && bird.state !== 'gaat' && near(x, y, bird.x, bird.y - 24, 52)) return hitBird();
    if ((x > W / 2 - 40 && x < W / 2 + 92 && y > ground - 205 && y < ground + 30) || (x > W / 2 - 160 && x < W / 2 && y > ground - 105 && y < ground + 30)) return clickWorm(x, y);
    const worm = crowd.findLast((one) => near(x, y, one.hitX, one.hitY, 24));
    if (worm) {
      spoken = { x: worm.hitX, y: worm.hitY - 34, text: t(pick(SAYS)).replaceAll('{n}', worm.name), until: performance.now() + 2600 };
      worm.age = 0.15;
      earn(perClick());
      return pop();
    }
    if (near(x, y, meAt(), ground - 56, 58)) {
      me.jump = 1;
      spoken = { x: meAt(), y: ground - 130, text: t(pick(GARDENER)), until: performance.now() + 3400 };
    }
  });
  addEventListener('pointermove', (event) => {
    const [x, y] = point(event);
    big.lookX = clamp((x - W / 2) / 220, -1, 1);
    big.lookY = clamp((y - ground + 150) / 220, -1, 1);
  }, { passive: true });
  // The same worm for the keyboard and a screen reader. Holding the key down does not count
  $('worm').addEventListener('keydown', (event) => { if (event.repeat && (event.key === ' ' || event.key === 'Enter')) event.preventDefault(); });
  $('worm').addEventListener('click', () => clickWorm());

  // ---------- the news ----------
  const NEWS = [
    [0, ['Er is nog niemand. Klik op het wormpje.', 'Nobody is here yet. Click the worm.'], 1],
    [1, ['Eén wormpje is geen wormpje.', 'One worm is no worm.'], 60],
    [5, ['Buurman ziet iets bewegen in de tuin. "Zal wel niks zijn."', 'Neighbour sees something move in the garden. "Probably nothing."'], 2000],
    [20, ['Wormpjes hebben geen oren. Ze horen je wel.', 'Worms have no ears. They can hear you, though.']],
    [50, ['Nog eentje dan.', 'Just one more, then.']],
    [100, ['Wormpje zoekt woning. Appel bespreekbaar.', 'Worm looking for a home. Apple negotiable.']],
    [200, ['Echt waar: wormen maken de grond gezond. Deze tuin is topfit.', 'True story: worms keep the soil healthy. This garden is in top shape.']],
    [500, ['Verstoppertje afgelast. Iedereen zat onder de grond.', 'Hide and seek cancelled. Everybody was underground.']],
    [1000, ['Duizend wormpjes. De mol heeft een andere route genomen.', 'A thousand worms. The mole took a different route.']],
    [2000, ['Wormpje oefent handstand. Niemand ziet het verschil.', 'Worm practises handstand. Nobody can tell.']],
    [5000, ['Het weer: regen. Applaus in de hele tuin.', 'The weather: rain. Applause all over the garden.']],
    [1e4, ['Onderzoek: negen van de tien wormpjes heten Kees.', 'Study: nine in ten worms are called Kees.']],
    [3e4, ['Kledingwinkel failliet: "Niemand kocht broeken."', 'Clothes shop bankrupt: "Nobody bought trousers."']],
    [1e5, ['File in de tunnel. Iemand keerde om en was het vergeten.', 'Traffic jam in the tunnel. Somebody turned around and forgot.']],
    [5e5, ['De burgemeester is een wormpje. Dat was hij altijd al.', 'The mayor is a worm. He always was.']],
    [1e6, ['Volkstelling mislukt: iedereen bleef bewegen.', 'Census failed: nobody would hold still.']],
    [1e7, ['De tuin is vol. De rest staat netjes in de rij.', 'The garden is full. The rest is waiting in a neat queue.']],
    [1e8, ['De aarde is officieel een bol wol.', 'The Earth is now officially a ball of yarn.']],
    [1e9, ['Een miljard wormpjes. Tel ze gerust na.', 'A billion worms. Feel free to count them.']],
    [1e11, ['Astronauten zien de tuin vanuit de ruimte. Hij zwaait.', 'Astronauts can see the garden from space. It is waving.']],
    [1e12, ['De mol heeft een kaart gekocht. Er staat alleen "wormpjes" op.', 'The mole bought a map. All it says is "worms".']],
    [3e12, ['Wiskundeboeken herzien: na het grootste getal komt nog een wormpje.', 'Maths books revised: after the biggest number comes one more worm.']],
    [1e13, ['Kees is nu een achternaam, een straat en een feestdag.', 'Kees is now a surname, a street and a public holiday.']],
    [1e14, ['Buitenaardse wezens geland. Ze vroegen of er nog plek was.', 'Aliens landed. They asked if there was any room left.']],
    [1e16, ['Buurman kijkt nog eens in de tuin. "Toch wel iets."', 'Neighbour looks at the garden again. "It was something after all."']],
  ];
  let newsUntil = 0;
  let lastLine = null;
  function news(line, isBig = false) {
    const el = $('news');
    el.innerHTML = both(line);
    el.classList.toggle('is-big', isBig);
    el.classList.remove('is-new');
    void el.offsetWidth;
    el.classList.add('is-new');
    newsUntil = performance.now() + (isBig ? 7000 : 10000);
    lastLine = line;
  }
  function moreNews() {
    if (performance.now() < newsUntil) return;
    const { total } = game;
    const fits = NEWS.filter(([from, line, to = Infinity]) => total >= from && total < to && line !== lastLine).slice(-7);
    const mine = BUILDINGS.filter(({ id }) => owns(id)).map(({ text }) => text).filter((line) => line !== lastLine);
    const line = mine.length && Math.random() < 0.3 ? pick(mine) : pick(fits.length ? fits : NEWS.slice(3))[1];
    news(line);
  }

  // ---------- the shop ----------
  let bulk = 1;
  const isShown = ({ id, price }, i) => owns(id) > 0 || game.total >= price * 0.4 || i === 0 || (owns(BUILDINGS[i - 1].id) > 0 && game.total >= price * 0.1);
  let isAll = false; // every upgrade you can buy, or only the four cheapest
  const FEW = 4;
  const canSee = (one) => !has(one.id) && (one.for ? owns(one.for) >= one.owns : one.when ? one.when() : game.total >= one.total);
  const countOf = (one) => (bulk === 'max' ? mostOf(one) : bulk);
  let shown = '';
  const icons = {};
  function iconOf(id) {
    if (icons[id]) return icons[id];
    const out = document.createElement('canvas');
    out.width = out.height = 112;
    const c = out.getContext('2d');
    c.translate(56, 104);
    const size = { regen: 1.15, compost: 1.35, appel: 0.68, spaghetti: 0.9, metro: 1.05, disco: 1.15, wormgat: 1.45, zusje: 1.12, raket: 0.74, boek: 1.1, tijd: 1.15, planeet: 1.05 }[id];
    c.scale(size, size);
    if (id === 'regen') c.translate(0, -8);
    if (id === 'spaghetti') c.translate(-8, 0);
    if (id === 'metro') c.translate(0, -22);
    if (id === 'raket') c.translate(0, -10);
    if (id === 'planeet') c.translate(0, -10);
    DRAW[id](c, 0.4);
    icons[id] = out.toDataURL();
    return icons[id];
  }
  function renderShop(isForced) {
    const list = BUILDINGS.filter(isShown);
    const open = UPGRADES.filter(canSee).sort((a, b) => a.price - b.price);
    const better = isAll ? open : open.slice(0, FEW);
    const done = UPGRADES.filter(({ id }) => has(id)).length;
    const gain = compostGain();
    const now = JSON.stringify([list.map(({ id }) => [id, owns(id)]), better.map(({ id }) => id), open.length, done, isAll, bulk, gain, game.compost, unspent(), document.documentElement.lang]);
    if (now !== shown || isForced) {
      shown = now;
      const focus = document.activeElement?.dataset?.buy || document.activeElement?.dataset?.forever;
      $('better').innerHTML = better.map((one) => {
        const what = one.what || (one.adds ? ['Klik 2×, en een beetje van de hele tuin', 'Click 2×, and a bit of the whole garden'] : ['Klik telt 2×', 'Click counts 2×']);
        return `<button type="button" class="better" data-buy="${one.id}"><b>${both(one.name)}</b><small>${both(what)}</small><span class="price">${number(one.price)}</span></button>`;
      }).join('');
      $('better').hidden = !better.length;
      $('better-all').hidden = open.length <= FEW;
      $('better-all').innerHTML = both(isAll ? ['Minder upgrades laten zien', 'Show fewer upgrades'] : [`Alle ${open.length} upgrades laten zien`, `Show all ${open.length} upgrades`]);
      $('better-count').innerHTML = both([`Upgrades: ${done} van ${UPGRADES.length}`, `Upgrades: ${done} of ${UPGRADES.length}`]);
      const next = BUILDINGS[list.length];
      $('buildings').innerHTML = list.map((one) => `<button type="button" class="building" data-buy="${one.id}">
          <img src="${iconOf(one.id)}" alt="" width="56" height="56">
          <span class="about"><b>${both(one.name)}</b><span class="price"></span><small>+${number(each(one), 1)} ${both(['per seconde', 'per second'])}</small></span>
          <span class="count">${owns(one.id) || ''}</span></button>`).join('')
        + (next ? `<p class="building is-secret"><img src="${iconOf(next.id)}" alt="" width="56" height="56"><span class="about"><b>???</b><small>${both(['Eerst meer wormpjes', 'More worms first'])}</small></span></p>` : '');
      for (const button of $('bulk').children) button.setAttribute('aria-pressed', button.dataset.bulk === String(bulk));
      $('compost').hidden = gain < 1 && !game.compost;
      $('compost-text').innerHTML = both([`Je hebt ${number(game.compost)} gouden compost: alles gaat ${number(Math.round((richness() - 1) * 100))}% sneller. Begin je een nieuwe tuin, dan krijg je er ${number(gain)} bij.`, `You have ${number(game.compost)} golden compost: everything goes ${number(Math.round((richness() - 1) * 100))}% faster. Start a new garden and you get ${number(gain)} more.`]);
      const forever = game.compost ? FOREVER.filter(({ id }) => !has(id)).slice(0, 4) : [];
      $('forever').hidden = !forever.length;
      $('forever-text').hidden = !forever.length;
      $('forever-text').innerHTML = both([`Nog uit te geven: ${number(unspent())}. Wat je hiervan koopt blijft voor altijd, en je tuin wordt er niet langzamer van.`, `Left to spend: ${number(unspent())}. What you buy with it stays forever, and it does not slow your garden down.`]);
      $('forever').innerHTML = forever.map((one) => `<button type="button" class="better" data-forever="${one.id}"><b>${both(one.name)}</b><small>${both(one.what)}</small><span class="price is-compost">${number(one.price)} <small>compost</small></span></button>`).join('');
      $('compost-go').hidden = gain < 1;
      if (focus) (document.querySelector(`[data-buy="${focus}"], [data-forever="${focus}"]`) || document.activeElement)?.focus({ preventScroll: true });
    }
    for (const button of document.querySelectorAll('[data-buy]')) {
      const building = BUILDINGS.find(({ id }) => id === button.dataset.buy);
      const count = building && countOf(building);
      const cost = building ? priceOf(building, count) : UPGRADES.find(({ id }) => id === button.dataset.buy).price;
      button.setAttribute('aria-disabled', game.bank < cost);
      if (!building) continue;
      const text = `${bulk === 'max' ? `${count}× ` : ''}${number(cost)}`; // only the text: a new button would lose your click
      const price = button.querySelector('.price');
      if (price.textContent !== text) price.textContent = text;
    }
    for (const button of document.querySelectorAll('[data-forever]')) button.setAttribute('aria-disabled', unspent() < FOREVER.find(({ id }) => id === button.dataset.forever).price);
  }
  function renderHud() {
    $('count').textContent = number(game.bank);
    $('speed').innerHTML = `${number(speed() + perClick() * helpers(), 1)} ${both(['per seconde', 'per second'])}`;
    $('boost').hidden = !boost;
    if (boost) {
      $('boost').style.setProperty('--left', clamp((boost.until - performance.now()) / (boost.until - boost.from), 0, 1));
      $('boost').firstElementChild.innerHTML = `${boost.times}× ${both(boost.kind === 'alles' ? ['alles', 'everything'] : ['klikken', 'clicks'])}`;
    }
  }
  $('shop').addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (button?.dataset.bulk) {
      bulk = Number(button.dataset.bulk) || 'max';
      return renderShop();
    }
    if (button?.id === 'better-all') {
      isAll = !isAll;
      return renderShop();
    }
    if (button?.dataset.forever) {
      const one = FOREVER.find(({ id }) => id === button.dataset.forever);
      if (has(one.id) || unspent() < one.price) return beep(180, 120, 0.12, 'square', 0.04);
      game.bought.push(one.id);
      confetti(W / 2, ground - 160, 40);
      tune(523, 659, 784);
      renderHud();
      renderShop();
      return save();
    }
    const id = button?.dataset.buy;
    if (!id) return;
    const building = BUILDINGS.find((one) => one.id === id);
    const upgrade = UPGRADES.find((one) => one.id === id);
    const count = building && countOf(building);
    const cost = building ? priceOf(building, count) : upgrade.price;
    if (game.bank < cost || has(id)) return beep(180, 120, 0.12, 'square', 0.04);
    game.bank -= cost;
    if (building) {
      if (!owns(id)) news(building.text, true);
      game.owned[id] = owns(id) + count;
    } else {
      game.bought.push(id);
      confetti(W / 2, ground - 160, 24);
    }
    me.jump = 1;
    tune(523, 784);
    renderHud();
    renderShop();
    save();
  });

  // A new garden: everything goes, and the compost makes the next one faster
  const compostGain = () => Math.floor(Math.sqrt(game.total / 1e9));
  function twice(button, question, action) {
    const normal = button.innerHTML;
    let isSure = false;
    button.addEventListener('click', () => {
      if (isSure) action();
      isSure = !isSure;
      button.innerHTML = isSure ? both(question) : normal;
    });
    button.addEventListener('blur', () => {
      isSure = false;
      button.innerHTML = normal;
    });
  }
  function begin(next) {
    game = next;
    crowd.length = flying.length = 0;
    boost = gold = bird = spoken = null;
    looked = lookOf();
    save();
    meet();
    renderHud();
    renderShop(true);
  }
  twice($('compost-go'), ['Zeker weten? De wormpjes verhuizen mee.', 'Are you sure? The worms move with you.'], () => {
    const { compost, clicks, gold: golden, birds, isMuted, isCheat } = game;
    const bought = game.bought.filter((id) => FOREVER.some((one) => one.id === id));
    const owned = { ...(has('altijd0') && { regen: 10, compost: 5 }), ...(has('altijd5') && { appel: 10, spaghetti: 10, metro: 10 }) };
    begin({ ...fresh(), owned, bought, compost: compost + compostGain(), clicks, gold: golden, birds, isMuted, isCheat });
    news(['Een nieuwe tuin. Hij ruikt naar succes. En naar compost.', 'A new garden. It smells of success. And of compost.'], true);
  });
  twice($('restart'), ['Echt alles weg? Klik nog een keer', 'Really throw it all away? Click again'], () => {
    begin({ ...fresh(), isMuted: game.isMuted });
    news(['Alle wormpjes zijn weer in de grond. Alsof er niks gebeurd is.', 'All worms are back in the ground. As if nothing happened.'], true);
  });

  function showSound() {
    $('sound').innerHTML = both(game.isMuted ? ['Geluid: uit', 'Sound: off'] : ['Geluid: aan', 'Sound: on']);
  }
  $('sound').addEventListener('click', () => {
    game.isMuted = !game.isMuted;
    showSound();
    pop();
    save();
  });

  // ---------- two tabs with the same garden: the one you touched last plays ----------
  addEventListener('storage', (event) => {
    if (event.key !== KEY && event.key !== null) return;
    isElsewhere = true;
    $('elsewhere').hidden = false;
  });
  // This garden from now on
  function use(next) {
    game = next;
    ticked = performance.now();
    isElsewhere = false;
    $('elsewhere').hidden = $('choose').hidden = true;
    crowd.length = 0;
    boost = null;
    looked = lookOf();
    welcome();
    showSound();
    save();
    renderHud();
    renderShop(true);
  }
  $('elsewhere-go').addEventListener('click', async () => {
    const mine = load();
    synced = read(SYNC, null);
    const tuin = await askServer().catch(() => null); // the other one can be another device
    if (tuin && synced?.version !== tuin.version) take(tuin);
    else use(mine);
    meet();
  });

  // ---------- the same garden on every device: js/profiel.js, only with an account ----------
  const SYNC = 'nogeenwormpje-sync'; // { version, at }: when this garden and the one on the server were last the same
  let synced = read(SYNC, null);
  let hasMet = false;
  let isMeeting = false;
  const askServer = async () => (window.Profiel?.hasToken() ? (await Profiel.ask('tuin')).tuin : null);
  function agree(version) {
    synced = { version, at: Date.now() };
    write(SYNC, synced);
  }
  function take(tuin) {
    agree(tuin.version);
    hasMet = true;
    use({ ...clean(tuin), isMuted: game.isMuted });
  }
  function choose(tuin) {
    isElsewhere = true; // nothing grows while you think
    const label = ({ total, compost }, nl, en) => both([`${nl}: ${number(total)}${compost ? `, ${number(compost)} compost` : ''}`, `${en}: ${number(total)}${compost ? `, ${number(compost)} compost` : ''}`]);
    $('choose-mine').innerHTML = label(game, 'Deze hier', 'The one here');
    $('choose-theirs').innerHTML = label(tuin, 'Die van je account', 'The one of your account');
    $('choose').hidden = false;
    $('choose-mine').onclick = () => {
      agree(tuin.version);
      hasMet = true;
      use(game);
      meet();
    };
    $('choose-theirs').onclick = () => take(tuin);
  }
  // Never fails: without internet the garden in this browser just goes on
  async function meet(isLast = false) {
    if (!window.Profiel?.hasToken() || isMeeting || isElsewhere) return;
    isMeeting = true;
    try {
      if (!hasMet) {
        const tuin = await askServer();
        if (isElsewhere) return;
        if (tuin && tuin.version !== synced?.version) {
          const isEmpty = game.total < 20 && !game.compost;
          const isOld = synced && playedAt < synced.at + 300000; // nothing happened here that the server does not know
          return void (isEmpty || isOld ? take(tuin) : choose(tuin));
        }
        if (!tuin && synced) agree(0); // another account, or thrown away
        hasMet = true;
      }
      tick();
      const { isMuted, ...mine } = { ...game, at: Date.now() };
      const answer = await Profiel.ask('tuin', { tuin: mine, version: synced?.version || 0 }, isLast);
      if (answer.isSaved) return agree(answer.version);
      isElsewhere = true; // another device went on
      $('elsewhere').hidden = false;
    } catch {
      // Next time
    } finally {
      isMeeting = false;
    }
  }

  // ---------- start ----------
  // What they did while you were away: half as fast and eight hours at most, unless you have altijd1 and altijd2
  function welcome() {
    const away = clamp((Date.now() - game.at) / 1000, 0, (has('altijd2') ? 24 : 8) * 3600);
    const gift = base() * away * (has('altijd1') ? 1 : 0.5);
    if (away < 60 || gift < 1) return game.total ? news(['Je bent er weer. Ze hebben je gemist. Kees het meest.', 'You are back. They missed you. Kees most of all.']) : moreNews();
    earn(gift);
    news([`Terwijl jij weg was kwamen er ${worms(gift)} bij.`, `While you were away ${worms(gift)} moved in.`], true);
  }
  window.mieles.wormpjes = (count) => {
    unlock('console');
    if (!Number.isFinite(count) || count <= 0) return worms(game.bank);
    game.isCheat = true; // no achievement for this garden
    earn(count);
    news(['Er zijn wormpjes geïmporteerd. Zonder papieren.', 'Worms have been imported. Without paperwork.'], true);
    return '🪱';
  };
  new ResizeObserver(resize).observe(canvas);
  welcome();
  showSound();
  renderHud();
  renderShop();
  save();
  setInterval(() => { // goes on in a tab you do not look at, a frame does not
    tick();
    renderHud();
    renderShop();
    moreNews();
    document.title = `${number(game.bank)} - ${t(['Nog Een Wormpje', 'One More Worm'])}`;
  }, 250);
  setInterval(save, 10000);
  addEventListener('pagehide', () => { tick(); save(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      tick();
      save();
    }
    meet(document.hidden);
  });
  setInterval(() => meet(), 60000);
  meet();
  document.fonts?.load('600 17px "Pixelify Sans"').catch(() => {});
  requestAnimationFrame(step);
})();
