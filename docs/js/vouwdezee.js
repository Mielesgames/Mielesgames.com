// Vouw de Zee Op (Fold Up the Sea): a pirate who is afraid of water folds the sea, because it is a bed sheet.
//
// You drag any point of the sheet to any other point, and the sheet really folds: the crease lies exactly halfway. Everything on
// the flap lands on its mirror image, and what belongs together (see meet()) finds each other: sock on sock, soap on Barend, a
// splash on the hot iron. All of it counts in one fold, so whoever sees the symmetry gets two or three at once. That symmetry is
// there on purpose: ship() puts pairs of socks on the sea mirrored in one invisible line.
//
// Barend stands on a bar of soap that melts, and the splashes walk to him. Wet three times and it is over. Every wash programme
// (PROGRAMMES) does something else with the sea. Under the sheet lie lost things (FINDS), a bump shows where.
//
// The sheet is LONG by SHORT, on its side on a wide screen and upright on a phone. All places are in the units of the sheet.

(function () {
  // ---------- settings ----------
  const LONG = 1060;
  const SHORT = 600;
  const BAR = 52; // the height of the bar at the top, in pixels. Also in the css
  const EDGE = 50; // nothing lies closer to the hem than this
  const LIVES = 3;
  const REACH = 42; // how close two things have to land
  const WET_REACH = 32; // the same for a splash on Barend, a bit kinder
  const GRAB = 58; // how close to a thing you have to press, and how far the magnet pulls
  const GRAB_KEYS = 92; // with the arrow keys it is harder to aim
  const SHORTEST = 46; // a shorter drag is not a fold
  const SLOW = 0.55; // the speed of the sea while you hold a fold
  const SOAP = { start: 19, each: 0.9, least: 1.2 }; // seconds, times `each` for every programme
  const SPLASH = { speed: 21, more: 4.4, every: 8.5, less: 0.84, least: 0.7 };
  const POINTS = { sock: 10, mutiny: 30, soap: 5, drop: 5, softener: 15, duck: 25, shirt: 30, ironed: 5, find: 15 };
  const PROGRAMMES = [
    { name: ['Voorwas', 'Pre-wash'], line: ['Kalme zee. Verdacht kalm.', 'Calm sea. Suspiciously calm.'], pairs: 6, socks: 3 },
    { name: ['Bonte was', 'Colour wash'], line: ['Spetters in zicht!', 'Splashes ahoy!'], pairs: 7, socks: 4 },
    { name: ['Wolwas', 'Wool wash'], line: ['O nee. De zee krimpt.', 'Oh no. The sea is shrinking.'], pairs: 7, socks: 3, shrink: 0.76 },
    { name: ['Centrifuge', 'Spin cycle'], line: ['STORM! Houd je broek vast!', 'STORM! Hold on to your trousers!'], pairs: 8, socks: 4, spin: 0.15 },
    { name: ['Ecostand', 'Eco mode'], line: ['We besparen op licht.', 'We are saving on light.'], pairs: 8, socks: 4, dark: 1 },
    { name: ['Kookwas', 'Boil wash'], line: ['De spetters koken over!', 'The splashes are boiling over!'], pairs: 9, socks: 5, hot: 1.5 },
    { name: ['Alles tegelijk', 'All at once'], line: ['Welke knop was dit?!', 'Which button was that?!'], pairs: 10, socks: 4, shrink: 0.86, spin: -0.2, hot: 1.2 },
  ];
  const HARD = 8; // from this one on you get dry trousers back only every other programme
  const BUMP = { chance: 0.6, deep: 130 }; // how often something lies under the sheet, and how far you have to lift the sheet off it
  const REPEAT = 2; // after the last programme it goes on from this one
  const COLOURS = { ink: '#1b2233', cream: '#fff4dc', gold: '#ffd95a', bad: '#ff6b57' };
  const FONT = '"Pixelify Sans", system-ui, sans-serif';
  const NUMBERS = '"Trebuchet MS", Verdana, sans-serif';

  // What Barend shouts. Short: it has to fit in a bubble on a phone
  const SAY = {
    sock: [['Hebbes, landrotten!', 'Got you, landlubbers!'], ['Muiterij voorkomen!', 'Mutiny avoided!'], ['Links en rechts, herenigd!', 'Left and right, reunited!'], ['Hup, de la in!', 'Into the drawer with you!'], ['Twee voor de bemanning!', 'Two for the crew!']],
    soap: [['Aan boord! En droog!', 'Aboard! And dry!'], ['Wat een schip. Lavendel!', 'What a ship. Lavender!'], ['Geen druppel gevoeld!', 'Did not feel a drop!']],
    drop: [['Tsss! Gezonken!', 'Tsss! Sunk!'], ['Verdamp, schurk!', 'Evaporate, scoundrel!'], ['Voltreffer! Stoom!', 'Direct hit! Steam!']],
    low: [['Mijn zeep smelt!', 'My soap is melting!'], ['Zeep! ZEEP!', 'Soap! SOAP!']],
    danger: [['NEE! Die is NAT!', 'NO! That one is WET!']],
    wet: [['IK BEN NAT! IK VERGA!', 'I AM WET! I AM SINKING!'], ['Mijn goede broek!', 'My good trousers!'], ['Het zit in mijn laars!', 'It is in my boot!']],
    empty: [['Mooi gevouwen. Leeg.', 'Neatly folded. Empty.'], ['Dat was gewoon water.', 'That was just water.']],
    ironed: [['Strakke broek, dank je!', 'Crisp trousers, thank you!']],
    duck: [['Admiraal! U leeft nog!', 'Admiral! You are alive!']],
    softener: [['SCHAT! En zo zacht!', 'TREASURE! And so soft!']],
    lady: [['Enteren! Ze wil haar hemd!', 'Boarded! She wants her shirt!']],
    shirt: [['Klant blij, schip gered!', 'Customer happy, ship saved!']],
    gone: [['Ze neemt mijn zeep mee!', 'She is taking my soap!']],
    mutiny: [['Muiterij! Sokken op de loop!', 'Mutiny! Socks on the run!']],
  };
  const HINTS = { sock: ['Sleep sok op sok!', 'Drag sock onto sock!'], soap: ['Sleep zeep naar mij!', 'Drag soap to me!'], drop: ['Spetter op het strijkijzer!', 'Splash onto the iron!'] };
  const CHEERS = { 2: ['Dubbelgevouwen!', 'Folded double!'], 3: ['Drie in één vouw!', 'Three in one fold!'], 4: ['Meestervouwer!', 'Master folder!'] };
  const VERDICTS = [
    [0, 'Hij hangt nu aan de lijn. Met knijpers.', 'He is on the line now. With pegs.'],
    [300, 'De bemanning strijkt de vlag. Op katoen.', 'The crew is ironing the flag. On cotton.'],
    [900, 'Een golf van applaus. Hij dook weg.', 'A wave of applause. He ducked.'],
    [2200, 'De zeven zeeën liggen netjes in de la.', 'The seven seas are neatly in the drawer.'],
    [4500, 'Zelfs een hoeslaken is nu bang voor jou.', 'Even fitted sheets fear you now.'],
  ];

  // ---------- small helpers ----------
  const $ = (id) => document.getElementById(id);
  const both = ([nl, en]) => `<span lang="nl">${nl}</span><span lang="en">${en}</span>`;
  const tr = ([nl, en]) => (document.documentElement.lang === 'en' ? en : nl);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const between = (low, high) => low + Math.random() * (high - low);
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const game = $('game');
  const canvas = $('sea');
  const ctx = canvas.getContext('2d');

  // ---------- what is remembered ----------
  const KEY = 'vouwdezee';
  function load() {
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(KEY));
    } catch {
      // Broken or blocked: start again
    }
    const best = Number(saved?.best);
    return {
      best: Number.isFinite(best) && best > 0 ? Math.floor(best) : 0,
      finds: Array.isArray(saved?.finds) ? FINDS.map(({ id }) => id).filter((id) => saved.finds.includes(id)) : [],
      isMuted: saved?.isMuted === true,
    };
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(memory));
    } catch {
      // Not saved, so it only counts for this visit
    }
  }

  // ---------- drawing the things ----------
  // Every thing is drawn around 0,0 and is about 70 units high
  function shape(c, fill, path, width = 4) {
    c.beginPath();
    path();
    c.fillStyle = fill;
    c.fill();
    if (!width) return;
    c.lineWidth = width;
    c.strokeStyle = COLOURS.ink;
    c.lineJoin = 'round';
    c.stroke();
  }
  function lines(c, colour, width, ...points) { // every list of points is one line
    c.beginPath();
    for (const [x, y, ...rest] of points) {
      c.moveTo(x, y);
      for (let i = 0; i < rest.length; i += 2) c.lineTo(rest[i], rest[i + 1]);
    }
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.stroke();
  }
  function dot(c, colour, x, y, r) {
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fillStyle = colour;
    c.fill();
  }

  // [colour, colour of the toe and the cuff, what is knitted into it]. The patterns differ as well, for who sees colours differently
  const SOCKS = [
    ['#e8483f', '#fff4dc', (c) => { c.fillStyle = '#fff4dc'; for (let y = -22; y < 34; y += 15) c.fillRect(-30, y, 70, 7); }],
    ['#ffd23f', '#e8483f', (c) => { for (const [x, y] of [[-6, -14], [3, -3], [-7, 8], [6, 15], [-3, 24], [18, 22]]) dot(c, '#2f55a4', x, y, 4); }],
    ['#fff4dc', '#2f55a4', (c) => { lines(c, '#2f55a4', 4, [-3, -14, -3, 10], [-10, -8, 4, -8]); c.beginPath(); c.arc(-3, 0, 11, 0.3, 2.85); c.stroke(); }],
    ['#59b655', '#1d5c3a', (c) => { lines(c, '#1d5c3a', 4, [-30, -8, 40, -8], [-30, 8, 40, 8], [-30, 22, 40, 22], [-8, -30, -8, 40], [5, -30, 5, 40], [18, -30, 18, 40]); }],
    ['#8b56c9', '#ffd23f', (c) => { for (const y of [-13, 3, 19]) lines(c, '#ffd23f', 4, [-26, y, -18, y + 7, -10, y, -2, y + 7, 6, y, 14, y + 7, 22, y, 30, y + 7]); }],
    ['#30343f', '#f4f4f4', (c) => { dot(c, '#f4f4f4', -3, 1, 9); c.fillStyle = '#f4f4f4'; c.fillRect(-7, 6, 8, 8); dot(c, '#30343f', -6, 1, 2.5); dot(c, '#30343f', 1, 1, 2.5); }],
    ['#ff9ac1', '#c22d68', (c) => { for (const [x, y] of [[-3, -8], [-6, 13], [12, 20]]) { dot(c, '#c22d68', x - 3, y, 4); dot(c, '#c22d68', x + 3, y, 4); c.beginPath(); c.moveTo(x - 6.5, y + 2); c.lineTo(x, y + 10); c.lineTo(x + 6.5, y + 2); c.fill(); } }],
    ['#ff8a2b', '#ff8a2b', (c) => { shape(c, '#f6c9a0', () => c.ellipse(8, 20, 8, 7, 0, 0, 7), 3); c.fillStyle = '#5a78d8'; c.fillRect(-14, -14, 14, 13); lines(c, '#fff4dc', 2, [-11, -14, -11, -1], [-4, -14, -4, -1]); }], // the one with the hole
  ];
  function sockPath(c) {
    c.moveTo(-17, -33);
    c.lineTo(10, -33);
    c.lineTo(10, 1);
    c.quadraticCurveTo(32, 5, 32, 19);
    c.quadraticCurveTo(32, 32, 18, 32);
    c.lineTo(-2, 32);
    c.quadraticCurveTo(-18, 32, -18, 12);
    c.closePath();
  }
  function drawSock(c, { type, angle, flip, isMutineer }, time) {
    const [colour, toe, knit] = SOCKS[type];
    c.save();
    c.rotate(angle);
    if (flip) c.scale(-1, 1);
    c.save();
    shape(c, colour, () => sockPath(c), 9);
    c.clip();
    c.fillStyle = colour;
    c.fillRect(-40, -40, 90, 90);
    knit(c);
    c.fillStyle = toe;
    c.fillRect(-20, -36, 34, 12);
    c.beginPath();
    c.arc(36, 20, 16, 0, 7);
    c.fill();
    c.restore();
    lines(c, COLOURS.ink, 3, [-17, -23, 10, -23]);
    if (isMutineer) { // a red bandana and an angry look
      shape(c, '#e8483f', () => { c.moveTo(-22, -34); c.lineTo(15, -34); c.lineTo(12, -48); c.lineTo(-18, -48); c.closePath(); }, 3);
      dot(c, '#fff', -9, -14, 6);
      dot(c, '#fff', 4, -14, 6);
      dot(c, COLOURS.ink, -8 + Math.sin(time * 5), -13, 3);
      dot(c, COLOURS.ink, 5 + Math.sin(time * 5), -13, 3);
      lines(c, COLOURS.ink, 3, [-16, -23, -5, -19], [11, -23, 0, -19]);
    }
    c.restore();
  }

  function drawSoap(c, part = 1) {
    const w = 25 + 21 * part;
    const h = 14 + 10 * part;
    shape(c, '#c96a97', () => c.roundRect(-w, -h + 7, w * 2, h * 2, 14));
    shape(c, '#ffb3d1', () => c.roundRect(-w, -h, w * 2, h * 2 - 2, 14), 3);
    c.beginPath();
    c.roundRect(-w + 7, -h + 6, w * 2 - 14, h * 2 - 14, 8);
    c.strokeStyle = '#e386b0';
    c.lineWidth = 3;
    c.stroke();
    c.fillStyle = '#c96a97';
    c.font = `700 ${Math.round(7 + 10 * part)}px ${NUMBERS}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(tr(['ZEEP', 'SOAP']), 0, -1);
  }

  function drawDrop(c, time, seed = 0) {
    const hop = isCalm ? 0 : Math.abs(Math.sin(time * 6 + seed)) * 5;
    lines(c, COLOURS.ink, 4, [-8, 22, -10, 31 - hop], [8, 22, 10, 26 + hop]);
    shape(c, '#c9f0ff', () => {
      c.moveTo(0, -36 - hop);
      c.bezierCurveTo(6, -20, 27, -8, 27, 7);
      c.bezierCurveTo(27, 34, -27, 34, -27, 7);
      c.bezierCurveTo(-27, -8, -6, -20, 0, -36 - hop);
    });
    dot(c, '#fff', -14, 0, 5);
    lines(c, COLOURS.ink, 4, [-13, -3, -4, 2], [13, -3, 4, 2]);
    dot(c, COLOURS.ink, -7, 7, 3.4);
    dot(c, COLOURS.ink, 7, 7, 3.4);
    lines(c, COLOURS.ink, 3, [-6, 18, 0, 14, 6, 18]);
  }

  // A steam iron is a steam ship: with a flag, and a crew of zero
  function drawIron(c, time, direction = 1) {
    c.save();
    c.scale(direction, 1);
    lines(c, COLOURS.ink, 4, [-24, -20, -24, -56]);
    shape(c, '#e8483f', () => { c.moveTo(-24, -56); c.lineTo(-52, -50 + (isCalm ? 0 : Math.sin(time * 5) * 3)); c.lineTo(-24, -40); }, 3);
    lines(c, COLOURS.ink, 15, [-22, -6, -20, -24, 14, -24, 22, -4]);
    lines(c, '#2f55a4', 8, [-22, -6, -20, -24, 14, -24, 22, -4]);
    shape(c, '#ff8a2b', () => { c.moveTo(-38, 14); c.quadraticCurveTo(-38, -9, -18, -9); c.lineTo(12, -9); c.quadraticCurveTo(38, -6, 50, 14); c.closePath(); });
    shape(c, '#dfe6ee', () => { c.moveTo(-42, 13); c.lineTo(54, 13); c.lineTo(48, 26); c.lineTo(-42, 26); c.closePath(); });
    dot(c, COLOURS.cream, -12, 2, 6);
    dot(c, '#e8483f', -12, 2, 3);
    c.restore();
  }

  function drawDuck(c) {
    shape(c, '#ffd23f', () => { c.moveTo(-38, -6); c.quadraticCurveTo(-34, 28, 0, 28); c.quadraticCurveTo(34, 28, 30, 0); c.quadraticCurveTo(0, 8, -38, -6); });
    shape(c, '#ffd23f', () => c.arc(14, -14, 19, 0, 7));
    shape(c, '#ff8a2b', () => { c.moveTo(29, -20); c.lineTo(48, -13); c.lineTo(29, -6); c.closePath(); }, 3);
    dot(c, COLOURS.ink, 18, -18, 3.6);
    shape(c, '#2f55a4', () => { c.moveTo(-8, -28); c.lineTo(34, -30); c.lineTo(14, -48); c.closePath(); }, 3); // an admiral's hat
    dot(c, COLOURS.gold, 14, -36, 4);
    lines(c, COLOURS.ink, 3, [-20, 8, -8, 14, 4, 10]);
  }

  // Mrs White, a customer. She rows a laundry basket
  function drawLady(c, time) {
    const row = isCalm ? 0 : Math.sin(time * 3) * 8;
    lines(c, '#8a5a3c', 6, [26, -4, 48, 24 + row]);
    shape(c, '#8b56c9', () => c.roundRect(-20, -18, 40, 34, 10));
    shape(c, '#f6c9a0', () => c.arc(0, -32, 16, 0, 7));
    shape(c, '#d9dde6', () => { c.arc(0, -36, 17, Math.PI, 0); c.quadraticCurveTo(0, -46, -17, -36); }, 3);
    shape(c, '#d9dde6', () => c.arc(0, -57, 8, 0, 7), 3);
    lines(c, COLOURS.ink, 2.5, [-12, -31, -2, -31], [2, -31, 12, -31]);
    dot(c, COLOURS.ink, -7, -29, 2.8);
    dot(c, COLOURS.ink, 7, -29, 2.8);
    lines(c, COLOURS.ink, 2.5, [-4, -21, 4, -22]);
    shape(c, '#e9c27c', () => { c.moveTo(-40, 2); c.lineTo(40, 2); c.lineTo(30, 32); c.lineTo(-30, 32); c.closePath(); });
    lines(c, '#a8763d', 3, [-34, 12, 34, 12], [-31, 22, 31, 22], [-18, 4, -14, 30], [0, 4, 0, 30], [18, 4, 14, 30]);
  }
  function drawShirt(c) {
    shape(c, '#fdfdfd', () => { c.moveTo(-14, -30); c.lineTo(14, -30); c.lineTo(38, -14); c.lineTo(29, 4); c.lineTo(20, -2); c.lineTo(20, 32); c.lineTo(-20, 32); c.lineTo(-20, -2); c.lineTo(-29, 4); c.lineTo(-38, -14); c.closePath(); });
    shape(c, '#e8483f', () => { c.moveTo(-4, -24); c.lineTo(4, -24); c.lineTo(7, 10); c.lineTo(0, 18); c.lineTo(-7, 10); c.closePath(); }, 2.5);
    lines(c, COLOURS.ink, 3, [-14, -30, 0, -20, 14, -30]);
  }
  function drawSoftener(c) {
    shape(c, '#2f55a4', () => c.roundRect(-10, -42, 20, 16, 4));
    shape(c, '#b99bff', () => { c.moveTo(-10, -28); c.lineTo(10, -28); c.quadraticCurveTo(28, -18, 26, 4); c.lineTo(24, 34); c.lineTo(-24, 34); c.lineTo(-26, 4); c.quadraticCurveTo(-28, -18, -10, -28); });
    dot(c, '#fff4dc', 0, 8, 15);
    dot(c, '#e8483f', -4, 5, 5);
    dot(c, '#e8483f', 4, 5, 5);
    c.beginPath(); c.moveTo(-8.6, 7); c.lineTo(0, 17); c.lineTo(8.6, 7); c.fill();
  }

  // Barend himself, with his feet at 0,0. mood: ok, happy, scared or wet
  function drawBarend(c, mood, time) {
    const isUp = mood !== 'ok';
    const shiver = mood === 'scared' && !isCalm ? Math.sin(time * 45) * 1.5 : 0;
    const breathe = isCalm ? 0 : Math.sin(time * 3);
    c.save();
    c.translate(shiver, 0);
    for (const x of [-11, 11]) { // wellies, you never know
      shape(c, '#ffd23f', () => c.roundRect(x - 8, -17, 17, 17, 5), 3.5);
    }
    shape(c, '#39465f', () => { c.moveTo(-20, -34); c.lineTo(20, -34); c.lineTo(20, -15); c.lineTo(3, -15); c.lineTo(0, -22); c.lineTo(-3, -15); c.lineTo(-20, -15); c.closePath(); }, 3.5);
    c.translate(0, breathe);
    for (const side of [-1, 1]) { // sleeves and rubber gloves
      const hand = isUp ? [side * 38, -72 + (mood === 'happy' && !isCalm ? Math.sin(time * 16 + side) * 6 : 0)] : [side * 31, -34];
      lines(c, COLOURS.ink, 17, [side * 17, -53, ...hand]);
      lines(c, COLOURS.cream, 10.5, [side * 17, -53, ...hand]);
      dot(c, COLOURS.ink, hand[0], hand[1], 10);
      dot(c, '#ff7eb0', hand[0], hand[1], 7);
    }
    c.save();
    shape(c, '#fff4dc', () => c.roundRect(-22, -64, 44, 36, 10));
    c.clip();
    c.fillStyle = '#e8483f';
    for (const y of [-58, -46, -34]) c.fillRect(-24, y, 48, 6);
    c.restore();
    shape(c, '#f3b88c', () => c.arc(0, -78, 19, 0, 7), 3.5);
    shape(c, mood === 'wet' ? '#a4552a' : '#e2712d', () => { // the beard
      c.moveTo(-20, -80);
      c.quadraticCurveTo(-13, -70, 0, -71);
      c.quadraticCurveTo(13, -70, 20, -80);
      c.quadraticCurveTo(25, -57, 11, -49);
      c.lineTo(5, -53);
      c.lineTo(0, mood === 'wet' ? -34 : -43);
      c.lineTo(-5, -53);
      c.lineTo(-11, -49);
      c.quadraticCurveTo(-25, -57, -20, -80);
    }, 3.5);
    shape(c, '#7c1f22', () => c.ellipse(0, -62, 6, isUp ? 6 : 2, 0, 0, 7), 2.5);
    dot(c, '#e58f63', 0, -75, 5);
    if (isUp && mood !== 'happy') {
      for (const x of [-8, 8]) { dot(c, COLOURS.ink, x, -83, 7.5); dot(c, '#fff', x, -83, 5.6); dot(c, COLOURS.ink, x, -83, 2.4); }
    } else {
      dot(c, COLOURS.ink, -8, -82, 3);
      dot(c, COLOURS.ink, 8, -82, 3);
      lines(c, '#a4552a', 4, [-13, -88, -4, -87], [13, -88, 4, -87]);
    }
    shape(c, '#262b3b', () => { c.moveTo(-32, -91); c.quadraticCurveTo(-26, -116, 0, -117); c.quadraticCurveTo(26, -116, 32, -91); c.quadraticCurveTo(0, -99, -32, -91); });
    lines(c, COLOURS.gold, 3, [-25, -96, -12, -99, 0, -100, 12, -99, 25, -96]);
    shape(c, '#e9c27c', () => c.roundRect(-3.5, -115, 7, 15, 2), 2.5); // a clothes peg, where others have a skull
    if (mood === 'wet') for (const [x, y] of [[-28, -70], [28, -62], [-22, -40], [24, -92]]) dot(c, '#c9f0ff', x, y + (isCalm ? 0 : (time * 60 + x) % 18), 4);
    c.restore();
  }

  // What lies under the sheet. You see it when the flap comes off it
  const FINDS = [
    { id: 'key', name: ['de sleutels van 1987', 'the keys from 1987'], draw: (c) => { c.beginPath(); c.arc(-14, 0, 11, 0, 7); c.strokeStyle = COLOURS.ink; c.lineWidth = 11; c.stroke(); lines(c, COLOURS.ink, 11, [-3, 0, 26, 0, 26, 9], [16, 0, 16, 8]); c.beginPath(); c.arc(-14, 0, 11, 0, 7); c.strokeStyle = COLOURS.gold; c.lineWidth = 5; c.stroke(); lines(c, COLOURS.gold, 5, [-3, 0, 26, 0, 26, 9], [16, 0, 16, 8]); } },
    { id: 'button', name: ['een knoop. De knoop!', 'a button. The button!'], draw: (c) => { shape(c, '#59b6d9', () => c.arc(0, 0, 21, 0, 7)); for (const [x, y] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) dot(c, COLOURS.ink, x, y, 3.5); } },
    { id: 'remote', name: ['de afstandsbediening!', 'the remote control!'], draw: (c) => { shape(c, '#565d70', () => c.roundRect(-12, -28, 24, 56, 7)); dot(c, '#e8483f', 0, -18, 4); for (let i = 0; i < 6; i++) dot(c, '#fff4dc', -5 + (i % 2) * 10, -5 + Math.floor(i / 2) * 10, 3); } },
    { id: 'coin', name: ['een goudstuk van chocola', 'a chocolate doubloon'], draw: (c) => { shape(c, COLOURS.gold, () => c.arc(0, 0, 22, 0, 7)); shape(c, '#6b3f24', () => { c.moveTo(22, -14); c.arc(20, -20, 14, 1.4, 3.3); c.lineTo(14, -20); c.closePath(); }, 0); c.beginPath(); c.arc(0, 0, 14, 0.4, 5); c.strokeStyle = '#c08a12'; c.lineWidth = 4; c.stroke(); } },
    { id: 'glasses', name: ['de leesbril van de stuurman', 'the reading glasses of the helmsman'], draw: (c) => { for (const x of [-15, 15]) { shape(c, '#d5f3fa', () => c.arc(x, 2, 12, 0, 7), 5); } lines(c, COLOURS.ink, 5, [-4, 0, 4, 0], [-26, -2, -30, -12], [26, -2, 30, -12]); } },
    { id: 'tooth', name: ['de gouden tand van Barend', 'the gold tooth of Barend'], draw: (c) => shape(c, COLOURS.gold, () => { c.moveTo(-18, -12); c.quadraticCurveTo(-14, -26, 0, -19); c.quadraticCurveTo(14, -26, 18, -12); c.quadraticCurveTo(17, 6, 10, 24); c.quadraticCurveTo(4, 20, 0, 6); c.quadraticCurveTo(-4, 20, -10, 24); c.quadraticCurveTo(-17, 6, -18, -12); }) },
    { id: 'spoon', name: ['een lepel. Waarom?', 'a spoon. Why?'], draw: (c) => { lines(c, COLOURS.ink, 11, [0, 0, 0, 27]); shape(c, '#dfe6ee', () => c.ellipse(0, -13, 11, 15, 0, 0, 7)); lines(c, '#dfe6ee', 5, [0, 0, 0, 27]); } },
    { id: 'map', name: ['een schatkaart van dit laken', 'a treasure map of this sheet'], draw: (c) => { shape(c, '#f0dcae', () => { c.moveTo(-26, -18); c.lineTo(-8, -22); c.lineTo(9, -18); c.lineTo(26, -22); c.lineTo(26, 18); c.lineTo(9, 22); c.lineTo(-8, 18); c.lineTo(-26, 22); c.closePath(); }); lines(c, '#a8763d', 3, [-18, 10, -12, 4], [-6, 2, 0, 4]); lines(c, '#e8483f', 5, [8, -10, 18, 0], [18, -10, 8, 0]); } },
    { id: 'crab', name: ['een krab die net sliep', 'a crab who was asleep'], draw: (c) => { lines(c, COLOURS.ink, 4, [-16, 8, -28, 18], [16, 8, 28, 18], [-12, 14, -20, 24], [12, 14, 20, 24], [-18, -2, -26, -12], [18, -2, 26, -12]); shape(c, '#e8483f', () => c.ellipse(0, 4, 21, 14, 0, 0, 7)); shape(c, '#e8483f', () => c.arc(-27, -17, 8, 0, 7), 3); shape(c, '#e8483f', () => c.arc(27, -17, 8, 0, 7), 3); lines(c, COLOURS.ink, 3, [-11, 1, -4, 1], [4, 1, 11, 1]); } },
    { id: 'bottle', name: ['flessenpost: "hier is het nat"', 'a message in a bottle: "wet here"'], draw: (c) => { c.save(); c.rotate(0.5); shape(c, '#a8763d', () => c.rect(-5, -33, 10, 10), 3); shape(c, '#7ccf9d', () => { c.moveTo(-6, -25); c.lineTo(6, -25); c.lineTo(6, -13); c.quadraticCurveTo(15, -9, 15, 2); c.lineTo(15, 26); c.lineTo(-15, 26); c.lineTo(-15, 2); c.quadraticCurveTo(-15, -9, -6, -13); c.closePath(); }); c.fillStyle = '#fff4dc'; c.fillRect(-8, 0, 16, 18); c.restore(); } },
    { id: 'ticket', name: ['bonnetje 17. Wie heeft 17?', 'ticket 17. Who has 17?'], draw: (c) => { shape(c, '#ffb3d1', () => c.rect(-26, -15, 52, 30)); c.fillStyle = COLOURS.ink; c.font = `700 23px ${NUMBERS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('17', 0, 1); } },
    { id: 'sandwich', name: ['een boterham. Nog warm.', 'a sandwich. Still warm.'], draw: (c) => { shape(c, '#e9b872', () => c.roundRect(-24, 5, 48, 13, 5)); shape(c, '#59b655', () => { c.moveTo(-27, 5); for (let x = -27; x < 27; x += 9) c.quadraticCurveTo(x + 4.5, 13, x + 9, 5); c.lineTo(27, -1); c.lineTo(-27, -1); }, 3); shape(c, '#ffd23f', () => c.rect(-25, -6, 50, 6), 3); shape(c, '#e9b872', () => c.roundRect(-24, -21, 48, 15, 7)); } },
  ];
  const memory = load();

  // ---------- the state of this round ----------
  let s;
  let screen = 'title';
  let view = { w: 1, h: 1, scale: 1, x: 0, y: 0, dpr: 1 };
  let wide = LONG;
  let high = SHORT;
  const learned = { sock: false, soap: false, drop: false }; // the hand shows these until you have done them once
  const cursor = { x: 0, y: 0, isOn: false, keys: new Set() }; // for the keyboard, and where the lamp shines in the dark

  function reset(isDemo = false) {
    s = {
      isDemo, time: 0, score: 0, lives: LIVES, level: -1, pairs: 0, total: 0, biggest: 0, items: [], fold: null, shrink: 1, dark: 0, spin: 0,
      barend: { kind: 'barend', x: wide / 2, y: high / 2, soap: SOAP.start, most: SOAP.start, wet: 0, happy: 0 },
      nextDrop: 9, nextSoap: 0, bits: [], pops: [], bubble: null, banner: null, shake: 0, ending: 0, find: null, found: [], wasIroned: false, surprises: [], botWait: 1,
    };
    s.items.push({ kind: 'iron', x: wide * 0.2, y: high * 0.8, goal: null, direction: 1 });
    programme();
  }
  const rules = (level = s.level) => PROGRAMMES[level < PROGRAMMES.length ? level : REPEAT + ((level - REPEAT) % (PROGRAMMES.length - REPEAT))];

  // The next wash programme. The surprises come at a certain number of pairs
  function programme() {
    s.level++;
    s.pairs = 0;
    const now = rules();
    if (s.level) {
      for (const drop of s.items.filter(({ kind }) => kind === 'drop')) steam(drop);
      s.items = s.items.filter(({ kind }) => kind !== 'drop');
      s.nextDrop = Math.max(s.nextDrop, 3);
      if (s.lives < LIVES && (s.level < HARD || s.level % 2)) {
        s.lives++;
        pop(s.barend.x, s.barend.y - 130, tr(['Droge broek!', 'Dry trousers!']), '#a9baff');
      }
      SOUND.programme();
      s.find = null;
      const chosen = pick(FINDS.filter(({ id }) => !s.found.includes(id)));
      if (chosen && (s.level === 1 || Math.random() < BUMP.chance)) s.find = { ...chosen, x: between(0.2, 0.8) * wide, y: between(0.2, 0.8) * high, isOpen: 0 };
    }
    if (!s.isDemo) s.banner = { name: now.name, line: now.line, time: 0 };
    s.surprises = [];
    if (s.level >= 1) s.surprises.push({ at: 2, kind: 'softener' }, { at: 4, kind: s.level % 2 ? 'lady' : 'mutiny' });
    if (s.level >= 2 && Math.random() < 0.6) s.surprises.push({ at: 5, kind: 'duck' });
    if (s.level >= 3) s.surprises.push({ at: 6, kind: s.level % 2 ? 'mutiny' : 'lady' });
    showHud();
  }

  // ---------- finding a place ----------
  const half = () => ({ x: (wide / 2) * s.shrink, y: (high / 2) * s.shrink });
  function isInside({ x, y }, edge = EDGE) {
    const { x: hx, y: hy } = half();
    return Math.abs(x - wide / 2) <= hx - edge && Math.abs(y - high / 2) <= hy - edge;
  }
  // How much room there is around a point. The second one is the hat of Barend
  const room = (point) => Math.min(distance(point, s.barend) - 25, distance(point, { x: s.barend.x, y: s.barend.y - 65 }) - 10, ...s.items.map((item) => distance(point, item)));
  function anywhere(least = 86) {
    let best = null;
    for (let i = 0; i < 50; i++) {
      const { x: hx, y: hy } = half();
      const point = { x: wide / 2 + between(-1, 1) * (hx - EDGE), y: high / 2 + between(-1, 1) * (hy - EDGE) };
      point.room = room(point);
      if (!best || point.room > best.room) best = point;
      if (best.room > least) break;
    }
    return { x: best.x, y: best.y };
  }
  const mirror = (point, { mx, my, nx, ny }) => {
    const d = (point.x - mx) * nx + (point.y - my) * ny;
    return { x: point.x - 2 * d * nx, y: point.y - 2 * d * ny };
  };

  // A few pairs of socks, all mirrored in the same line: one good fold takes them all
  function ship(count) {
    const used = new Set(s.items.filter(({ kind }) => kind === 'sock').map(({ type }) => type));
    const types = SOCKS.map((_, i) => i).filter((i) => !used.has(i)).sort(() => Math.random() - 0.5).slice(0, count);
    const { x: hx, y: hy } = half();
    let made = [];
    for (let i = 0; i < 14 && made.length < types.length; i++) {
      const turn = between(0, Math.PI);
      const line = { mx: wide / 2 + between(-0.3, 0.3) * hx, my: high / 2 + between(-0.3, 0.3) * hy, nx: Math.cos(turn), ny: Math.sin(turn) };
      const attempt = [];
      for (const type of types) {
        for (let j = 0; j < 24; j++) {
          const a = { x: wide / 2 + between(-1, 1) * (hx - EDGE), y: high / 2 + between(-1, 1) * (hy - EDGE) };
          const b = mirror(a, line);
          if (!isInside(b) || distance(a, b) < 130) continue;
          if ([a, b].some((point) => room(point) < 84 || attempt.some((other) => distance(point, other) < 84))) continue;
          const angle = between(-0.6, 0.6);
          attempt.push({ kind: 'sock', type, ...a, angle, flip: false, age: 0 }, { kind: 'sock', type, ...b, angle: 2 * (turn + Math.PI / 2) - angle - Math.PI, flip: true, age: 0 });
          break;
        }
      }
      if (attempt.length / 2 > made.length / 2) made = attempt;
      if (made.length === types.length * 2) break;
    }
    if (!made.length && types.length) { // too crowded: anywhere will do
      for (const flip of [false, true]) {
        made.push({ kind: 'sock', type: types[0], ...anywhere(), angle: 0, flip, age: 0 });
        s.items.push(made.at(-1));
      }
    } else s.items.push(...made);
    return made;
  }

  // ---------- folding ----------
  // The crease between a and b, or null when they are too close. n points from a to b, the flap is on the side of a
  function crease(a, b) {
    const d = distance(a, b);
    if (d < SHORTEST) return null;
    return { mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, nx: (b.x - a.x) / d, ny: (b.y - a.y) / d };
  }
  const isOnFlap = ({ x, y }, { mx, my, nx, ny }) => (x - mx) * nx + (y - my) * ny < 0;

  // Do these two belong together? The answer says what happens
  const MEETINGS = { 'barend+soap': 'soap', 'drop+iron': 'drop', 'barend+softener': 'softener', 'barend+duck': 'duck', 'lady+shirt': 'shirt', 'barend+iron': 'ironed' };
  function meet(a, b) {
    if (a.kind === 'sock' && b.kind === 'sock') return a.type === b.type ? (a.isMutineer ? 'mutiny' : 'sock') : null;
    const what = MEETINGS[[a.kind, b.kind].sort().join('+')] || null;
    return what === 'ironed' && s.wasIroned ? null : what;
  }

  // Everything that meets in this fold, the closest first, and every thing once
  function matches(line) {
    const things = [s.barend, ...s.items];
    const flap = things.filter((thing) => isOnFlap(thing, line));
    const rest = things.filter((thing) => !isOnFlap(thing, line));
    const pairs = [];
    let wet = null;
    for (const a of flap) {
      const there = mirror(a, line);
      for (const b of rest) {
        const d = distance(there, b);
        const what = d < REACH && meet(a, b);
        if (what) pairs.push({ a, b, what, d });
        if (d < WET_REACH && [a.kind, b.kind].sort().join('+') === 'barend+drop') wet = a.kind === 'drop' ? a : b;
      }
    }
    pairs.sort((one, two) => one.d - two.d);
    const used = new Set();
    const good = pairs.filter(({ a, b }) => {
      if (used.has(a) || used.has(b)) return false;
      used.add(a).add(b);
      return true;
    });
    if (used.has(wet) || s.barend.wet > 0 || good.some(({ what }) => what === 'soap')) wet = null; // gone before it lands
    return { good, wet };
  }

  const nearest = (point, fits = () => true) => [s.barend, ...s.items].filter(fits).map((thing) => ({ thing, d: distance(thing, point) })).filter(({ d }) => d < (cursor.isOn ? GRAB_KEYS : GRAB)).sort((a, b) => a.d - b.d)[0]?.thing || null;

  function grab(point) {
    if (s.ending) return;
    if (s.fold) finish();
    const thing = nearest(point);
    s.fold = { phase: 'drag', thing, a: thing ? { x: thing.x, y: thing.y } : { ...point }, b: { ...point }, to: { ...point }, lift: 0, line: null, good: [], wet: null };
    canvas.classList.add('is-folding');
    SOUND.grab();
  }
  function pull(point) {
    if (s.fold?.phase !== 'drag') return;
    s.fold.to = { x: clamp(point.x, 0, wide), y: clamp(point.y, 0, high) };
  }
  // Where the fold is now. Things move, so this happens every frame
  function follow() {
    const { fold } = s;
    if (fold.thing) {
      if (fold.thing !== s.barend && !s.items.includes(fold.thing)) fold.thing = null;
      else fold.a = { x: fold.thing.x, y: fold.thing.y };
    }
    const target = fold.thing && nearest(fold.to, (thing) => thing !== fold.thing && meet(fold.thing, thing));
    fold.b = target ? { x: target.x, y: target.y } : { ...fold.to };
    fold.isReal = distance(fold.a, fold.b) >= SHORTEST;
    if (fold.isReal) fold.line = crease(fold.a, fold.b);
    const before = fold.good.length;
    const result = fold.isReal ? matches(fold.line) : { good: [], wet: null };
    if (result.good.length > before) SOUND.fits(result.good.length);
    if (result.wet && !fold.wet) say('danger', 0.8);
    Object.assign(fold, result);
  }
  function drop() {
    if (s.fold?.phase !== 'drag') return;
    follow();
    canvas.classList.remove('is-folding');
    s.fold.phase = s.fold.isReal ? 'slam' : 'open';
  }
  function cancel() {
    canvas.classList.remove('is-folding');
    if (s.fold) s.fold.phase = 'open';
  }
  function finish() { // a new fold while the last one is still going
    if (s.fold.phase === 'slam') land();
    s.fold = null;
  }

  // The flap is down
  function land() {
    const { fold } = s;
    const { line } = fold;
    fold.phase = 'open';
    s.shake = 0.12 + fold.good.length * 0.05;
    SOUND.slam();
    const count = fold.good.length;
    let points = 0;
    for (const match of fold.good) points += POINTS[match.what];
    points *= count;
    for (const match of fold.good) happen(match, line);
    if (count) {
      const at = fold.good[0].b;
      add(points);
      pop(at.x, at.y - 34, `+${points}`, COLOURS.gold, true);
      if (count > 1) {
        pop(wide / 2, high / 2 - 60, tr(CHEERS[Math.min(4, count)]), '#fff', false, 44);
        SOUND.cheer(count);
      }
      s.biggest = Math.max(s.biggest, count);
      if (count >= 3 && !s.isDemo) window.Eggs?.unlock('vouwdezee');
    }
    if (s.find && !s.find.isOpen && distance(s.find, mirror(s.find, line)) > BUMP.deep * 2 && isOnFlap(s.find, line)) {
      s.find.isOpen = 0.01;
      s.found.push(s.find.id);
      if (!s.isDemo && !memory.finds.includes(s.find.id)) {
        memory.finds.push(s.find.id);
        save();
      }
      add(POINTS.find);
      pop(s.find.x, s.find.y - 44, tr(s.find.name), '#fff', false, 25);
      SOUND.find();
    } else if (!count && !fold.wet && Math.random() < 0.35) say('empty');
    if (fold.wet) {
      s.items = s.items.filter((item) => item !== fold.wet);
      soak();
    }
    if (s.pairs >= rules().pairs && !s.ending) programme();
    showHud();
  }

  function happen({ a, b, what }, line) {
    const at = { x: b.x, y: b.y };
    const gone = new Set([a, b]);
    if (what in learned) learned[what] = true;
    if (what === 'sock' || what === 'mutiny') {
      s.pairs++;
      s.total++;
      bubbles(at.x, at.y, 12, SOCKS[a.type][0]);
      SOUND.pair(s.pairs);
      if (Math.random() < 0.35) say('sock');
    } else if (what === 'soap') {
      const soap = a.kind === 'soap' ? a : b;
      Object.assign(s.barend, { x: soap.x, y: soap.y, soap: soap.life, most: soap.life, happy: 0.7 });
      bubbles(at.x, at.y, 10, '#ffd1e3');
      SOUND.step();
      if (Math.random() < 0.5) say('soap');
    } else if (what === 'drop') {
      steam(at);
      SOUND.steam();
      if (Math.random() < 0.5) say('drop');
    } else if (what === 'softener') {
      for (const item of s.items) if (item.kind === 'drop') { gone.add(item); bubbles(item.x, item.y, 9, '#d9c8ff'); }
      s.nextDrop += 4;
      s.barend.happy = 1.4;
      SOUND.treasure();
      say('softener', 1.8);
    } else if (what === 'duck') {
      s.barend.happy = 1.4;
      SOUND.quack();
      say('duck', 1.8);
    } else if (what === 'shirt') {
      bubbles(at.x, at.y, 14, '#ffffff');
      SOUND.treasure();
      say('shirt', 1.8);
    } else if (what === 'ironed') {
      s.wasIroned = true;
      s.barend.happy = 1;
      steam(at);
      SOUND.steam();
      say('ironed', 1.8);
    }
    gone.delete(s.barend);
    s.items = s.items.filter((item) => item.kind === 'iron' || !gone.has(item));
    if (line) s.nextSoap = Math.min(s.nextSoap, 1.2);
  }

  function soak() {
    const { barend } = s;
    if (barend.wet > 0 || s.ending) return;
    s.lives--;
    barend.wet = 2.2;
    s.shake = 0.35;
    SOUND.splash();
    for (let i = 0; i < 26; i++) s.bits.push({ x: barend.x, y: barend.y - 30, vx: between(-240, 240), vy: between(-420, -80), g: 900, life: 0.9, r: between(4, 9), colour: '#c9f0ff' });
    // Room to breathe, and an emergency bar of soap
    s.items = s.items.filter((item) => item.kind !== 'drop' || distance(item, barend) > 260);
    barend.soap = barend.most = Math.max(5, soapLife());
    say('wet', 2);
    if (s.lives <= 0) {
      s.ending = 0.01;
      cancel();
    }
    showHud();
  }

  // ---------- every moment ----------
  const soapLife = () => Math.max(SOAP.least, (SOAP.start * SOAP.each ** s.level) / (rules().hot ? 1.15 : 1));
  const dropSpeed = () => (SPLASH.speed + SPLASH.more * s.level) * (rules().hot || 1);

  function step(dt) {
    const { barend, fold } = s;
    s.time += dt;
    if (fold) {
      if (fold.phase === 'drag') {
        follow();
        fold.lift = clamp(fold.lift + (fold.isReal ? dt * 6 : -dt * 8), 0, 1);
      } else if (fold.phase === 'slam') {
        fold.lift = Math.min(1, fold.lift + dt * 9);
        if (fold.lift === 1) land();
      } else {
        fold.lift -= dt * 3.6;
        if (fold.lift <= 0) s.fold = null;
      }
    }
    s.shake = Math.max(0, s.shake - dt);
    barend.wet = Math.max(0, barend.wet - dt);
    barend.happy = Math.max(0, barend.happy - dt);
    if (s.bubble && (s.bubble.time -= dt) <= 0) s.bubble = null;
    if (s.banner && (s.banner.time += dt) > 2.6) s.banner = null;
    if (s.find?.isOpen) s.find.isOpen += dt;
    if (s.find?.isOpen > 1.6 && !s.fold) s.find = null;
    for (const bit of s.bits) {
      bit.life -= dt;
      bit.x += bit.vx * dt;
      bit.y += bit.vy * dt;
      bit.vy += bit.g * dt;
    }
    s.bits = s.bits.filter(({ life }) => life > 0);
    for (const text of s.pops) text.time += dt;
    s.pops = s.pops.filter(({ time, long }) => time < long);

    if (s.ending) {
      s.ending += dt;
      if (s.ending > 1.9) over();
      return;
    }
    sail(dt * (fold?.phase === 'drag' && fold.isReal ? SLOW : 1));
  }

  // The sea itself, slower while you hold a fold
  function sail(dt) {
    const { barend } = s;
    const now = rules();
    const middle = { x: wide / 2, y: high / 2 };

    // Wool shrinks: everything comes closer together
    const shrink = s.shrink + clamp((now.shrink || 1) - s.shrink, -dt * 0.09, dt * 0.09);
    for (const thing of [barend, ...s.items]) {
      thing.x = middle.x + ((thing.x - middle.x) * shrink) / s.shrink;
      thing.y = middle.y + ((thing.y - middle.y) * shrink) / s.shrink;
    }
    s.shrink = shrink;
    s.dark += clamp((now.dark || 0) - s.dark, -dt, dt);
    s.spin += clamp((now.spin || 0) - s.spin, -dt * 0.08, dt * 0.08);
    const { x: hx, y: hy } = half();

    for (const thing of [barend, ...s.items]) {
      thing.age = (thing.age || 0) + dt;
      if (Math.abs(s.spin) > 0.005) { // round and round, in an ellipse, and out of the corners
        const x = (thing.x - middle.x) / (hx - EDGE);
        const y = (thing.y - middle.y) / (hy - EDGE);
        const turn = s.spin * dt;
        const far = Math.hypot(x, y);
        const pullIn = far > 1 ? 1 - Math.min(1, dt * 1.2) * (1 - 1 / far) : 1;
        thing.x = middle.x + (x * Math.cos(turn) - y * Math.sin(turn)) * pullIn * (hx - EDGE);
        thing.y = middle.y + (x * Math.sin(turn) + y * Math.cos(turn)) * pullIn * (hy - EDGE);
      }
      if (thing.kind === 'iron' || thing.isMutineer) { // these sail around
        if (!thing.goal || distance(thing, thing.goal) < 12 || !isInside(thing.goal)) thing.goal = anywhere(70);
        const d = distance(thing, thing.goal) || 1;
        const speed = thing.isMutineer ? 46 : 24;
        thing.x += ((thing.goal.x - thing.x) / d) * speed * dt;
        thing.y += ((thing.goal.y - thing.y) / d) * speed * dt;
        thing.direction = thing.goal.x > thing.x ? 1 : -1;
      }
      if (thing.kind === 'duck') thing.x += 34 * dt;
      if (thing.kind === 'drop') {
        const d = distance(thing, barend) || 1;
        thing.x += ((barend.x - thing.x) / d) * dropSpeed() * dt;
        thing.y += ((barend.y - thing.y) / d) * dropSpeed() * dt;
        if (d < 40 && !barend.wet) {
          thing.isGone = true;
          soak();
          if (s.ending) return;
        }
      }
      if (thing.kind === 'lady' && (thing.left -= dt) <= 0) leave(thing);
      if (thing.kind === 'duck' && thing.x > middle.x + hx - 20) thing.isGone = true;
      if (thing.kind !== 'duck' && thing.kind !== 'drop') {
        thing.x = clamp(thing.x, middle.x - hx + EDGE, middle.x + hx - EDGE);
        thing.y = clamp(thing.y, middle.y - hy + EDGE, middle.y + hy - EDGE);
      }
    }
    s.items = s.items.filter(({ isGone }) => !isGone);

    // New things
    const count = (kind) => s.items.filter((item) => item.kind === kind).length;
    if (count('sock') / 2 <= Math.max(1, now.socks - 2)) {
      const chance = Math.random();
      ship(Math.min(now.socks - Math.floor(count('sock') / 2), chance < 0.12 ? 1 : chance < 0.62 ? 2 : 3));
    }
    s.nextSoap -= dt;
    if (s.nextSoap <= 0 && count('soap') < 2) {
      s.items.push({ kind: 'soap', ...anywhere(110), life: soapLife(), age: 0 });
      s.nextSoap = 2.4;
    }
    if (s.isDemo) return bot(dt);

    barend.soap -= dt;
    if (barend.soap < barend.most * 0.32 && !s.bubble) say('low', 1.4);
    if (barend.soap <= 0) {
      soak();
      if (s.ending) return undefined;
    }
    s.nextDrop -= dt;
    if (s.nextDrop <= 0 && count('drop') < 4 + s.level) {
      const isSide = Math.random() < hy / (hx + hy);
      const sign = Math.random() < 0.5 ? -1 : 1;
      const spot = isSide ? { x: middle.x + sign * (hx - 12), y: middle.y + between(-1, 1) * (hy - 30) } : { x: middle.x + between(-1, 1) * (hx - 30), y: middle.y + sign * (hy - 12) };
      if (distance(spot, barend) > 220) {
        s.items.push({ kind: 'drop', ...spot, seed: between(0, 9), age: 0 });
        s.nextDrop = Math.max(SPLASH.least, SPLASH.every * SPLASH.less ** s.level) * between(0.8, 1.2) / (now.hot || 1);
        SOUND.drip();
      }
    }
    const surprise = s.surprises[0];
    if (surprise && s.pairs >= surprise.at) {
      s.surprises.shift();
      surprises(surprise.kind);
    }
    return undefined;
  }

  function surprises(kind) {
    if (kind === 'softener') s.items.push({ kind, ...anywhere(110), age: 0 });
    if (kind === 'duck') s.items.push({ kind, x: wide / 2 - half().x + 20, y: anywhere().y, age: 0 });
    if (kind === 'lady') {
      const left = Math.max(9, 16 - s.level);
      s.items.push({ kind: 'lady', ...anywhere(110), age: 0, left, most: left });
      s.items.push({ kind: 'shirt', ...anywhere(110), age: 0 });
      say('lady', 2.2);
      SOUND.bell();
    }
    if (kind === 'mutiny') {
      const socks = s.items.filter((item) => item.kind === 'sock');
      const type = pick(socks)?.type;
      for (const sock of socks) if (sock.type === type) sock.isMutineer = true;
      if (socks.length) say('mutiny', 2);
    }
  }
  function leave(lady) { // not helped: she helps herself
    lady.isGone = true;
    for (const item of s.items) if (item.kind === 'shirt') item.isGone = true;
    const soap = s.items.find(({ kind }) => kind === 'soap');
    if (!soap) return;
    soap.isGone = true;
    s.nextSoap = 2.5;
    say('gone', 1.8);
  }

  // On the title screen the sheet folds itself
  function bot(dt) {
    s.botWait -= dt;
    if (s.botWait > 0) return;
    if (!s.fold) {
      const socks = s.items.filter(({ kind }) => kind === 'sock');
      const a = pick(socks);
      const b = socks.find((other) => other !== a && other.type === a.type);
      if (!a || !b) return;
      grab(a);
      s.fold.from = { x: a.x, y: a.y };
      s.fold.end = b;
      s.fold.way = 0;
    } else if (s.fold.end && s.fold.phase === 'drag') {
      const { from, end } = s.fold;
      s.fold.way = Math.min(1.35, s.fold.way + dt * 1.1);
      const way = Math.min(1, s.fold.way);
      pull({ x: from.x + (end.x - from.x) * way, y: from.y + (end.y - from.y) * way });
      if (s.fold.way === 1.35) {
        drop();
        s.botWait = 1.4;
      }
    }
  }

  // ---------- small effects ----------
  function say(what, long = 1.5) {
    if (s.isDemo) return;
    s.bubble = { text: pick(SAY[what]), time: long };
  }
  function pop(x, y, text, colour, isNumber = false, size = 34) {
    if (!s.isDemo) s.pops.push({ x, y, text, colour, isNumber, size, time: 0, long: isNumber ? 1 : 1.5 });
  }
  function bubbles(x, y, count, colour) {
    for (let i = 0; i < count; i++) s.bits.push({ x, y, vx: between(-170, 170), vy: between(-210, 40), g: 60, life: between(0.4, 0.9), r: between(3, 10), colour, isRing: i % 3 === 0 });
  }
  function steam({ x, y }) {
    for (let i = 0; i < 9; i++) s.bits.push({ x: x + between(-20, 20), y: y - 10, vx: between(-40, 40), vy: between(-150, -50), g: -30, life: between(0.5, 1), r: between(9, 18), colour: '#ffffffb0' });
  }
  function add(points) {
    if (!s.isDemo) s.score += points;
  }

  // ---------- sound: soft, and only made here ----------
  let sound = null;
  function wake() {
    if (sound || !window.AudioContext) return sound?.resume();
    sound = new AudioContext();
    sound.out = sound.createGain();
    sound.out.gain.value = memory.isMuted ? 0 : 0.5;
    sound.out.connect(sound.destination);
    sound.noise = sound.createBuffer(1, sound.sampleRate, sound.sampleRate);
    const data = sound.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return undefined;
  }
  const isQuiet = () => !sound || memory.isMuted || document.hidden || s.isDemo;
  function fade(from, start, long, loud) {
    const gain = sound.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(loud, start + Math.min(0.02, long / 3));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + long);
    from.connect(gain).connect(sound.out);
  }
  function tone(from, to, long, loud, type = 'sine', after = 0) {
    if (isQuiet()) return;
    const start = sound.currentTime + after;
    const wire = sound.createOscillator();
    wire.type = type;
    wire.frequency.setValueAtTime(from, start);
    wire.frequency.exponentialRampToValueAtTime(to, start + long);
    fade(wire, start, long, loud);
    wire.start(start);
    wire.stop(start + long);
  }
  function hiss(from, to, long, loud, after = 0) {
    if (isQuiet()) return;
    const start = sound.currentTime + after;
    const wind = sound.createBufferSource();
    wind.buffer = sound.noise;
    const filter = sound.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + long);
    wind.connect(filter);
    fade(filter, start, long, loud);
    wind.start(start);
    wind.stop(start + long);
  }
  const SOUND = {
    grab: () => hiss(500, 1500, 0.16, 0.25),
    fits: (count) => tone(500 + count * 130, 520 + count * 130, 0.07, 0.12, 'triangle'),
    slam: () => { hiss(900, 160, 0.16, 0.8); tone(130, 55, 0.14, 0.45, 'triangle'); },
    pair: (count) => { for (const [i, up] of [1, 1.5].entries()) tone((420 + count * 32) * up, (420 + count * 32) * up, 0.16, 0.24, 'triangle', 0.04 + i * 0.07); },
    cheer: (count) => { for (let i = 0; i < count + 1; i++) tone(620 * 1.2 ** i, 640 * 1.2 ** i, 0.14, 0.2, 'triangle', 0.18 + i * 0.07); },
    step: () => tone(260, 520, 0.16, 0.3),
    steam: () => hiss(3000, 6000, 0.6, 0.4),
    splash: () => { hiss(1800, 250, 0.55, 0.9); tone(600, 110, 0.5, 0.35); },
    drip: () => tone(900, 1500, 0.08, 0.1),
    treasure: () => { for (const [i, note] of [523, 659, 784, 1047].entries()) tone(note, note, 0.2, 0.22, 'triangle', i * 0.08); },
    quack: () => { for (let i = 0; i < 2; i++) tone(420, 230, 0.13, 0.14, 'sawtooth', i * 0.17); },
    bell: () => { for (const [i, note] of [1175, 932].entries()) tone(note, note, 0.4, 0.2, 'sine', i * 0.2); },
    find: () => { tone(330, 660, 0.12, 0.25, 'triangle', 0.1); tone(660, 990, 0.2, 0.25, 'triangle', 0.22); },
    programme: () => { for (const [i, note] of [784, 784, 1047].entries()) tone(note, note, 0.18, 0.2, 'square', i * 0.16); }, // beep beep beep, it is done
    over: () => { for (const [i, note] of [392, 330, 262].entries()) tone(note, note * 0.97, 0.3, 0.25, 'triangle', i * 0.24); },
  };

  // ---------- the screen ----------
  let deck; // the wooden floor and the machines, painted once
  let front; // the sheet: the sea
  let back; // and its other side
  let machines = []; // where the round windows are
  let painted = ''; // the language that is on it

  function layer(w, h, scale, paint) {
    const made = document.createElement('canvas');
    made.width = Math.max(1, Math.round(w * scale));
    made.height = Math.max(1, Math.round(h * scale));
    const c = made.getContext('2d');
    c.scale(scale, scale);
    paint(c);
    return made;
  }

  function measure() {
    const w = innerWidth;
    const h = innerHeight;
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const isTall = h > w;
    if (isTall !== high > wide) { // the phone turned: so does the sheet. Its own middle line is the mirror
      [wide, high] = [high, wide];
      const things = s ? [s.barend, ...s.items, ...(s.find ? [s.find] : []), ...s.items.map(({ goal }) => goal).filter(Boolean)] : [];
      for (const thing of things) {
        [thing.x, thing.y] = [thing.y, thing.x];
        if (thing.kind !== 'sock') continue;
        thing.angle = Math.PI / 2 - thing.angle - Math.PI;
        thing.flip = !thing.flip;
      }
      if (s) s.fold = null;
      canvas.classList.remove('is-folding');
    }
    const scale = Math.min((w - 16) / wide, (h - BAR - 18) / high);
    const spareY = h - BAR - high * scale;
    view = { w, h, dpr, scale, x: (w - wide * scale) / 2, y: BAR + (isTall ? Math.min(12, spareY / 2) : spareY / 2) };
    painted = document.documentElement.lang;
    front = layer(wide, high, scale * dpr, paintSea);
    back = layer(wide, high, scale * dpr, paintBack);
    machines = [];
    const below = h - view.y - high * scale;
    if (isTall && below > 70) row(0, view.y + high * scale + 12, w, below - 12);
    if (!isTall && view.x > 60) {
      row(0, BAR, view.x - 10, h - BAR, true);
      row(w - view.x + 10, BAR, view.x - 10, h - BAR, true);
    }
    deck = layer(w, h, dpr, paintDeck);
  }
  // A row of washing machines in the room that is left
  function row(x, y, w, h, isColumn = false) {
    const count = Math.max(1, Math.round(isColumn ? h / (w * 1.15) : w / (h * 0.95)));
    for (let i = 0; i < count; i++) {
      const box = isColumn ? { x, y: y + (h / count) * i, w, h: h / count } : { x: x + (w / count) * i, y, w: w / count, h };
      machines.push({ ...box, r: Math.min(box.w, box.h - 18) * 0.33, cx: box.x + box.w / 2, cy: box.y + box.h / 2 + 7, i: machines.length });
    }
  }

  function paintDeck(c) {
    const { w, h } = view;
    c.fillStyle = '#8a5a3c';
    c.fillRect(0, 0, w, h);
    for (let y = 0, i = 0; y < h; y += 34, i++) {
      c.fillStyle = i % 2 ? '#83543a' : '#916043';
      c.fillRect(0, y, w, 34);
      c.fillStyle = '#5f3b29';
      c.fillRect(0, y, w, 2);
      for (let x = (i * 137) % 260; x < w; x += 260) {
        c.fillRect(x, y, 2, 34);
        c.fillRect(x + 7, y + 8, 3, 3);
        c.fillRect(x + 7, y + 24, 3, 3);
      }
    }
    for (const { x, y, w: mw, h: mh, r, cx, cy } of machines) {
      shape(c, '#f2f4f7', () => c.roundRect(x + 3, y + 3, mw - 6, mh - 6, 6), 3);
      c.fillStyle = '#cdd5e0';
      c.fillRect(x + 5, y + 5, mw - 10, 13);
      dot(c, '#e8483f', x + mw - 14, y + 11, 3.5);
      dot(c, '#59b655', x + mw - 24, y + 11, 3.5);
      shape(c, '#9aa7b8', () => c.arc(cx, cy, r + 5, 0, 7), 3);
    }
  }
  function paintSea(c) {
    c.fillStyle = '#46a9b9';
    c.fillRect(0, 0, wide, high);
    c.lineCap = 'round';
    c.strokeStyle = '#69c0cb';
    c.lineWidth = 4;
    for (let y = 48, i = 0; y < high - 24; y += 50, i++) {
      for (let x = 46 + (i % 2) * 62; x < wide - 60; x += 124) {
        c.beginPath();
        c.moveTo(x - 18, y);
        c.quadraticCurveTo(x - 9, y - 11, x, y);
        c.quadraticCurveTo(x + 9, y + 11, x + 18, y);
        c.quadraticCurveTo(x + 27, y - 11, x + 36, y);
        c.stroke();
      }
    }
    // Ironed creases: this sea was in a drawer
    for (const [x, y, w, h] of [[wide / 3, 0, 5, high], [(wide * 2) / 3, 0, 5, high], [0, high / 2, wide, 5]]) {
      c.fillStyle = '#ffffff1c';
      c.fillRect(x, y, w, h);
      c.fillStyle = '#1b22331f';
      c.fillRect(x + (w === 5 ? 5 : 0), y + (h === 5 ? 5 : 0), w === 5 ? 3 : w, h === 5 ? 3 : h);
    }
    c.save(); // the wind rose
    c.translate(wide - 105, high - 105);
    c.strokeStyle = '#7bcbd4';
    c.fillStyle = '#7bcbd4';
    c.beginPath();
    c.arc(0, 0, 44, 0, 7);
    c.stroke();
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.moveTo(-10, 0);
      c.lineTo(0, -66);
      c.lineTo(10, 0);
      c.fill();
      c.rotate(Math.PI / 2);
    }
    c.restore();
    c.fillStyle = '#348fa0'; // the hem, with stitches
    for (const [x, y, w, h] of [[0, 0, wide, 14], [0, high - 14, wide, 14], [0, 0, 14, high], [wide - 14, 0, 14, high]]) c.fillRect(x, y, w, h);
    c.setLineDash([12, 9]);
    c.lineWidth = 3;
    c.strokeStyle = '#d8f3f3';
    c.strokeRect(20, 20, wide - 40, high - 40);
    c.setLineDash([]);
    c.fillStyle = '#fdfdfd'; // the care label
    c.fillRect(34, 0, 118, 25);
    c.fillStyle = COLOURS.ink;
    c.font = `600 15px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(tr(['NIET NAT MAKEN', 'DO NOT GET WET']), 93, 13, 108);
  }
  function paintBack(c) {
    c.fillStyle = '#f7ecd2';
    c.fillRect(0, 0, wide, high);
    c.fillStyle = '#f0c9b6';
    for (let x = 20; x < wide; x += 48) c.fillRect(x, 0, 9, high);
    c.fillStyle = '#c4dedb';
    for (let x = 42; x < wide; x += 48) c.fillRect(x, 0, 5, high);
    c.fillStyle = '#e6d5ae';
    for (const [x, y, w, h] of [[0, 0, wide, 14], [0, high - 14, wide, 14], [0, 0, 14, high], [wide - 14, 0, 14, high]]) c.fillRect(x, y, w, h);
  }

  // One side of the crease, as the area you can draw in. side -1: the flap
  function clipSide(c, { mx, my, nx, ny }, side) {
    const far = 3000;
    const [tx, ty] = [-ny * far, nx * far];
    const [ox, oy] = [nx * far * side, ny * far * side];
    c.beginPath();
    c.moveTo(mx + tx, my + ty);
    c.lineTo(mx - tx, my - ty);
    c.lineTo(mx - tx + ox, my - ty + oy);
    c.lineTo(mx + tx + ox, my + ty + oy);
    c.closePath();
    c.clip();
  }
  // Turn the flap around the crease. k: 1 is flat on the table, 0 stands up, -1 is folded over
  function turnFlap(c, { mx, my, nx, ny }, k) {
    const f = k - 1;
    const m = mx * nx + my * ny;
    c.transform(1 + f * nx * nx, f * nx * ny, f * nx * ny, 1 + f * ny * ny, -f * m * nx, -f * m * ny);
  }

  function drawCloth(c, picture) {
    const { x, y } = half();
    c.drawImage(picture, wide / 2 - x, high / 2 - y, x * 2, y * 2);
    if (picture !== front || !s.find || s.find.isOpen) return;
    c.save(); // something lies under it
    c.translate(s.find.x, s.find.y);
    c.beginPath();
    c.ellipse(4, 6, 40, 30, 0, 0, 7);
    c.fillStyle = '#1b223330';
    c.fill();
    c.beginPath();
    c.ellipse(0, 0, 38, 28, 0, 0, 7);
    c.fillStyle = '#62bcc8';
    c.fill();
    c.beginPath();
    c.ellipse(-10, -9, 17, 9, -0.3, 0, 7);
    c.fillStyle = '#ffffff45';
    c.fill();
    c.restore();
  }

  function drawThing(c, thing) {
    const { time } = s;
    const bob = isCalm || thing.kind === 'drop' ? 0 : Math.sin(time * 2 + thing.x * 0.05) * 2.5;
    const grow = Math.min(1, 0.2 + (thing.age ?? 1) * 4);
    c.save();
    c.translate(thing.x, thing.y);
    if (thing.kind !== 'barend') {
      c.beginPath();
      c.ellipse(3, thing.kind === 'sock' ? 12 : 26, 38 * grow, 17 * grow, 0, 0, 7);
      c.fillStyle = '#1b22332e';
      c.fill();
    }
    c.translate(0, bob);
    c.scale(grow, grow);
    if (thing.kind === 'barend') {
      const mood = thing.wet > 0 || s.ending ? 'wet' : s.fold?.wet || thing.soap < thing.most * 0.32 ? 'scared' : thing.happy > 0 ? 'happy' : 'ok';
      const part = clamp(thing.soap / thing.most, 0, 1);
      c.save();
      c.translate(0, 26);
      c.scale(1.12, 1.12);
      drawSoap(c, part);
      c.restore();
      c.translate(0, 18);
      if (mood === 'wet' && !isCalm) c.translate(0, -Math.abs(Math.sin(thing.wet * 6)) * 16);
      c.scale(0.86, 0.86);
      drawBarend(c, mood, time);
    } else if (thing.kind === 'sock') drawSock(c, thing, time);
    else if (thing.kind === 'soap') drawSoap(c);
    else if (thing.kind === 'drop') drawDrop(c, time, thing.seed);
    else if (thing.kind === 'iron') drawIron(c, time, thing.direction);
    else if (thing.kind === 'duck') drawDuck(c);
    else if (thing.kind === 'shirt') drawShirt(c);
    else if (thing.kind === 'softener') drawSoftener(c);
    else if (thing.kind === 'lady') {
      drawLady(c, time);
      c.beginPath(); // how long she still waits
      c.arc(0, -12, 60, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (thing.left / thing.most));
      c.strokeStyle = thing.left < 4 ? COLOURS.bad : COLOURS.gold;
      c.lineWidth = 6;
      c.stroke();
    }
    c.restore();
  }

  function draw() {
    const { fold, time } = s;
    const { scale, dpr, x, y } = view;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.drawImage(deck, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const machine of machines) drawWindow(ctx, machine, time);

    const shakeBy = isCalm ? 0 : s.shake * 26;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * (x + Math.sin(time * 70) * shakeBy), dpr * (y + Math.cos(time * 83) * shakeBy));
    if (s.find) {
      ctx.save();
      ctx.translate(s.find.x, s.find.y);
      s.find.draw(ctx);
      ctx.restore();
    }
    const things = [...s.items].sort((a, b) => a.y - b.y);
    things.push(s.barend);
    const line = fold?.line;
    const { x: hx, y: hy } = half();
    const [left, top] = [wide / 2 - hx, high / 2 - hy];
    if (!line || fold.lift <= 0) {
      ctx.fillStyle = '#1b223355';
      ctx.fillRect(left + 7, top + 9, hx * 2, hy * 2);
      drawCloth(ctx, front);
      for (const thing of things) drawThing(ctx, thing);
    } else {
      const k = Math.cos(fold.lift * Math.PI);
      ctx.save();
      clipSide(ctx, line, 1);
      ctx.fillStyle = '#1b223355';
      ctx.fillRect(left + 7, top + 9, hx * 2, hy * 2);
      drawCloth(ctx, front);
      for (const thing of things) drawThing(ctx, thing);
      ctx.restore();
      ctx.save(); // the shadow of the flap
      ctx.translate(12 * fold.lift, 16 * fold.lift);
      turnFlap(ctx, line, k);
      clipSide(ctx, line, -1);
      ctx.fillStyle = '#1b223348';
      ctx.fillRect(left, top, hx * 2, hy * 2);
      ctx.restore();
      ctx.save(); // the flap itself
      turnFlap(ctx, line, k);
      clipSide(ctx, line, -1);
      drawCloth(ctx, k > 0 ? front : back);
      ctx.fillStyle = `rgb(27 34 51 / ${0.3 * Math.sin(fold.lift * Math.PI)})`;
      ctx.fillRect(left, top, hx * 2, hy * 2);
      ctx.restore();
      if (k < 0) { // the cloth is thin: what is under it shines through
        ctx.save();
        clipSide(ctx, line, 1);
        for (const thing of things) {
          if (isOnFlap(thing, line)) continue;
          ctx.globalAlpha = thing === s.barend ? 0.75 : 0.5;
          const there = mirror(thing, line);
          if (Math.abs(there.x - wide / 2) < hx && Math.abs(there.y - high / 2) < hy) drawThing(ctx, thing);
        }
        ctx.restore();
      }
      ctx.save();
      turnFlap(ctx, line, k);
      clipSide(ctx, line, -1);
      if (k < 0) ctx.globalAlpha = 0.9;
      for (const thing of things) if (k > 0 || isOnFlap(thing, line)) drawThing(ctx, thing);
      ctx.restore();
      drawCrease(line, left, top, hx, hy);
      drawMatches(fold, time);
    }

    drawBits();
    if (s.dark > 0) drawDark();
    drawHint(time);
    if (cursor.isOn && screen === 'play') {
      ctx.save();
      ctx.translate(cursor.x, cursor.y);
      drawHand(ctx, Boolean(s.fold));
      ctx.restore();
    }
    drawWords();
  }

  function drawCrease({ mx, my, nx, ny }, left, top, hx, hy) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, hx * 2, hy * 2);
    ctx.clip();
    const glow = ctx.createLinearGradient(mx, my, mx + nx * 34, my + ny * 34);
    glow.addColorStop(0, '#1b223370');
    glow.addColorStop(0.25, '#ffffff50');
    glow.addColorStop(1, '#ffffff00');
    clipSide(ctx, { mx, my, nx, ny }, 1);
    ctx.fillStyle = glow;
    const far = 1600;
    ctx.beginPath();
    ctx.moveTo(mx - ny * far, my + nx * far);
    ctx.lineTo(mx + ny * far, my - nx * far);
    ctx.lineTo(mx + ny * far + nx * 34, my - nx * far + ny * 34);
    ctx.lineTo(mx - ny * far + nx * 34, my + nx * far + ny * 34);
    ctx.fill();
    ctx.restore();
  }

  // Rings around what will meet. Two rings or more: a clever fold
  function drawMatches({ good, wet, phase }, time) {
    if (phase === 'open') return;
    const size = 50 + (isCalm ? 0 : Math.sin(time * 9) * 4);
    const ring = (at, colour) => {
      for (const [width, stroke] of [[12, COLOURS.ink], [6, colour]]) {
        ctx.beginPath();
        ctx.arc(at.x, at.y, size, 0, 7);
        ctx.lineWidth = width;
        ctx.strokeStyle = stroke;
        ctx.stroke();
      }
    };
    for (const { b } of good) ring(b, COLOURS.gold);
    if (wet) ring(isOnFlap(s.barend, s.fold.line) ? mirror(s.barend, s.fold.line) : s.barend, COLOURS.bad);
    if (good.length > 1) for (const { b } of good) words(`x${good.length}`, b.x + 44, b.y - 44, 32, '#fff', NUMBERS);
  }

  function drawBits() {
    for (const { x, y, r, life, colour, isRing } of s.bits) {
      ctx.globalAlpha = Math.min(1, life * 2.5);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 7);
      ctx.fillStyle = colour;
      ctx.strokeStyle = isRing ? '#fff' : COLOURS.ink;
      ctx.lineWidth = 2;
      if (!isRing) ctx.fill();
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // The eco mode: only light at Barend, at the hot iron and at your hand
  let night;
  function drawDark() {
    const small = 0.25;
    if (!night || night.width !== Math.round(wide * small) || night.height !== Math.round(high * small)) night = layer(wide, high, small, () => {});
    const c = night.getContext('2d');
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, wide, high);
    c.fillStyle = `rgb(12 16 44 / ${0.72 * s.dark})`;
    c.fillRect(0, 0, wide, high);
    c.globalCompositeOperation = 'destination-out';
    const iron = s.items.find(({ kind }) => kind === 'iron');
    for (const [at, r] of [[s.barend, 210], [iron, 150], [s.fold?.phase === 'drag' ? s.fold.b : cursor, 230]]) {
      const light = c.createRadialGradient(at.x, at.y, r * 0.35, at.x, at.y, r);
      light.addColorStop(0, '#000');
      light.addColorStop(1, '#0000');
      c.fillStyle = light;
      c.fillRect(at.x - r, at.y - r, r * 2, r * 2);
    }
    ctx.drawImage(night, 0, 0, wide, high);
  }

  function drawHand(c, isClosed) { // a rubber glove. The tip of the finger is at 0,0
    c.save();
    c.rotate(-0.35);
    shape(c, '#ff7eb0', () => {
      c.roundRect(-8, isClosed ? 6 : -4, 16, 40, 8);
      c.roundRect(-8, 20, 44, 34, 12);
    }, 7);
    c.fillStyle = '#ff7eb0';
    c.beginPath();
    c.roundRect(-8, isClosed ? 6 : -4, 16, 40, 8);
    c.roundRect(-8, 20, 44, 34, 12);
    c.fill();
    shape(c, '#fff4dc', () => c.roundRect(-8, 52, 44, 14, 4));
    lines(c, '#c94a80', 3, [12, 24, 12, 36], [23, 24, 23, 36]);
    c.restore();
  }

  // The hand that shows it, until you have done it yourself. Tells which things it is about
  function lesson() {
    if (s.isDemo || s.ending || screen !== 'play' || s.fold) return null;
    const find = (kind) => s.items.find((item) => item.kind === kind);
    if (!learned.sock) {
      const a = find('sock');
      const b = a && s.items.find((item) => item !== a && item.type === a.type);
      return b && { what: 'sock', a, b };
    }
    if (!learned.soap && s.barend.soap < s.barend.most * 0.75 && find('soap')) return { what: 'soap', a: find('soap'), b: s.barend };
    if (!learned.drop && find('drop')) return { what: 'drop', a: find('drop'), b: find('iron') };
    return null;
  }
  function drawHint(time) {
    const now = lesson();
    if (!now) return;
    const { a, b } = now;
    const way = clamp(((time % 2) - 0.35) / 1.1, 0, 1);
    const smooth = way * way * (3 - 2 * way);
    for (const [width, colour] of [[9, COLOURS.ink], [4, '#fff']]) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.setLineDash([4, 16]);
      ctx.lineCap = 'round';
      ctx.lineWidth = width;
      ctx.strokeStyle = colour;
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.save();
    ctx.translate(a.x + (b.x - a.x) * smooth, a.y + (b.y - a.y) * smooth);
    drawHand(ctx, way > 0 && way < 1);
    ctx.restore();
    if (!s.bubble) balloon(tr(HINTS[now.what]));
  }

  function words(text, x, y, size, colour, font = FONT, most = wide - 30) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${size}px ${font}`;
    const width = ctx.measureText(text).width;
    if (width > most) {
      ctx.font = `700 ${Math.floor((size * most) / width)}px ${font}`;
    }
    const real = Math.min(width, most);
    const at = clamp(x, real / 2 + 10, wide - real / 2 - 10);
    ctx.lineJoin = 'round';
    ctx.lineWidth = size * (size < 30 ? 0.16 : 0.24);
    ctx.strokeStyle = COLOURS.ink;
    ctx.strokeText(text, at, y);
    ctx.fillStyle = colour;
    ctx.fillText(text, at, y);
  }

  function balloon(text) { // of Barend
    const { barend } = s;
    const size = Math.max(16, 21 * view.scale) / view.scale; // never too small to read on a phone
    ctx.font = `600 ${size}px ${FONT}`;
    const w = ctx.measureText(text).width + size * 1.3;
    const h = size * 1.75;
    const isBelow = barend.y < 175;
    const y = isBelow ? barend.y + 62 : barend.y - 108 - h;
    const x = clamp(barend.x - w / 2, 8, wide - w - 8);
    const tip = isBelow ? y - 14 : y + h + 14;
    shape(ctx, COLOURS.cream, () => {
      ctx.roundRect(x, y, w, h, 10);
      ctx.moveTo(barend.x - 10, isBelow ? y + 1 : y + h - 1);
      ctx.lineTo(barend.x, tip);
      ctx.lineTo(barend.x + 10, isBelow ? y + 1 : y + h - 1);
    });
    ctx.fillStyle = COLOURS.cream;
    ctx.fillRect(barend.x - 8, isBelow ? y : y + h - 5, 16, 5);
    ctx.fillStyle = COLOURS.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + w / 2, y + h / 2 + size * 0.04);
  }

  function drawWords() {
    if (s.bubble) balloon(tr(s.bubble.text));
    const zoom = Math.max(1, 0.8 / view.scale); // on a phone the same words have to be bigger
    for (const { x, y, text, colour, isNumber, size, time, long } of s.pops) {
      ctx.globalAlpha = clamp((long - time) * 4, 0, 1);
      const rise = isCalm ? 0 : 46 * Math.min(1, time * 2);
      words(text, x, clamp(y - rise, 30, high - 30), size * zoom * (isCalm ? 1 : Math.min(1, 0.6 + time * 5)), colour, isNumber ? NUMBERS : FONT);
    }
    ctx.globalAlpha = 1;
    if (!s.banner) return;
    const { name, line, time } = s.banner;
    const size = Math.min(50, 0.09 * wide);
    const y = s.barend.y > 260 ? 92 : high - 92;
    ctx.globalAlpha = clamp(Math.min(time * 5, (2.6 - time) * 4), 0, 1) * (s.fold ? 0.35 : 1); // see through while you fold
    ctx.fillStyle = '#1b2233d0';
    ctx.fillRect(0, y - size * 1.1, wide, size * 2.3);
    ctx.fillStyle = COLOURS.gold;
    ctx.fillRect(0, y - size * 1.1, wide, 5);
    ctx.fillRect(0, y + size * 1.2 - 5, wide, 5);
    words(tr(name), wide / 2, y - size * 0.3, size, COLOURS.gold);
    words(tr(line), wide / 2, y + size * 0.62, size * 0.5, '#fff');
    ctx.globalAlpha = 1;
  }

  // The storm in a washing machine, with the ship that Barend used to have
  function drawWindow(c, { cx, cy, r, i }, time) {
    const t = isCalm ? i : time * (1 + Math.abs(s.spin) * 9) + i * 2;
    c.save();
    c.beginPath();
    c.arc(cx, cy, r, 0, 7);
    c.clip();
    c.fillStyle = '#22304d';
    c.fillRect(cx - r, cy - r, r * 2, r * 2);
    c.translate(cx, cy);
    c.save();
    c.rotate(Math.sin(t * 1.3) * 0.35);
    if (i % 2 === 0) {
      const u = r / 40;
      c.scale(u, u);
      c.translate(0, Math.sin(t * 2) * 4 + 2);
      shape(c, '#fff4dc', () => { c.moveTo(1, -26); c.quadraticCurveTo(20, -18, 16, -4); c.lineTo(1, -4); c.closePath(); }, 2.5);
      lines(c, COLOURS.ink, 3, [0, -28, 0, 4]);
      shape(c, '#a8633a', () => { c.moveTo(-20, 0); c.lineTo(20, 0); c.lineTo(13, 13); c.lineTo(-13, 13); c.closePath(); }, 2.5);
    } else {
      for (const [j, colour] of ['#e8483f', '#ffd23f', '#8b56c9'].entries()) {
        const turn = t * 1.6 + j * 2.1;
        shape(c, colour, () => c.ellipse(Math.cos(turn) * r * 0.42, Math.sin(turn) * r * 0.42, r * 0.3, r * 0.17, turn, 0, 7), 2);
      }
    }
    c.restore();
    c.rotate(Math.sin(t * 1.3 + 1) * 0.2);
    c.beginPath();
    c.moveTo(-r * 1.3, r * 0.3);
    for (let x = -1.3; x <= 1.3; x += 0.2) c.lineTo(x * r, r * (0.28 + Math.sin(x * 5 + t * 3) * 0.08));
    c.lineTo(r * 1.3, r * 1.4);
    c.lineTo(-r * 1.3, r * 1.4);
    c.fillStyle = '#59b6d9d0';
    c.fill();
    c.restore();
    c.beginPath();
    c.arc(cx, cy, r * 0.78, 3.6, 4.4);
    c.strokeStyle = '#ffffff90';
    c.lineWidth = Math.max(2, r * 0.09);
    c.lineCap = 'round';
    c.stroke();
  }

  // ---------- the bar and the screens ----------
  function showHud() {
    if (s.isDemo) return;
    $('score').textContent = s.score;
    [...$('lives').children].forEach((trousers, i) => trousers.classList.toggle('is-wet', i >= s.lives));
    $('wash').innerHTML = both(rules().name);
    $('progress').style.width = `${Math.min(100, (100 * s.pairs) / rules().pairs)}%`;
  }
  function go(to) {
    screen = to;
    game.dataset.screen = to;
    if (to === 'title') $('record').innerHTML = memory.best ? both([`Record: <b>${memory.best}</b>, onder de zee gevonden: <b>${memory.finds.length}/${FINDS.length}</b>`, `Record: <b>${memory.best}</b>, found under the sea: <b>${memory.finds.length}/${FINDS.length}</b>`]) : '';
  }
  function start() {
    wake();
    reset();
    Object.assign(cursor, { x: wide / 2, y: high * 0.7, isOn: false });
    cursor.keys.clear();
    showHud();
    go('play');
    document.activeElement?.blur();
  }
  function pause() {
    if (screen !== 'play') return;
    cancel();
    cursor.keys.clear();
    go('paused');
    $('continue').focus();
  }
  function resume() {
    wake();
    go('play');
    document.activeElement?.blur();
  }
  function over() {
    const isRecord = s.score > memory.best;
    if (isRecord) {
      memory.best = s.score;
      save();
    }
    SOUND.over();
    $('verdict').innerHTML = both(VERDICTS.findLast(([least]) => s.score >= least).slice(1));
    $('total').textContent = s.score;
    $('is-record').innerHTML = isRecord ? both(['Record!', 'Record!']) : both([`(record: ${memory.best})`, `(record: ${memory.best})`]);
    const rows = [
      [['Paren sokken', 'Pairs of socks'], s.total],
      [['Grootste vouw', 'Biggest fold'], `x${s.biggest}`],
      [['Tijd droog', 'Time dry'], `${Math.floor(s.time / 60)}:${String(Math.floor(s.time % 60)).padStart(2, '0')}`],
      [['Gestrand in', 'Stranded in'], both(rules().name)],
    ];
    $('stats').innerHTML = rows.map(([name, value]) => `<dt>${both(name)}</dt><dd>${value}</dd>`).join('');
    $('found-title').innerHTML = both([`Onder de zee gevonden: <b>${memory.finds.length}/${FINDS.length}</b>`, `Found under the sea: <b>${memory.finds.length}/${FINDS.length}</b>`]);
    const last = FINDS.find(({ id }) => id === s.found.at(-1));
    $('found-line').innerHTML = both(last ? last.name.map((name) => name[0].toUpperCase() + name.slice(1)) : ['Tip: vouw de bobbel eens open.', 'Tip: try folding away the bump.']);
    drawFinds();
    drawHanging();
    go('over');
    // Not right away: you are probably still folding
    $('again').disabled = true;
    setTimeout(() => {
      $('again').disabled = false;
      if (screen === 'over') $('again').focus();
    }, 600);
  }
  function drawFinds() {
    const c = $('finds').getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, 576, 288);
    FINDS.forEach(({ id, draw: paint }, i) => {
      c.save();
      c.translate(48 + (i % 6) * 96, 72 + Math.floor(i / 6) * 144);
      if (s.found.includes(id)) {
        c.fillStyle = '#a87350';
        c.fillRect(-44, -56, 88, 112);
      }
      if (memory.finds.includes(id)) {
        c.scale(1.3, 1.3);
        paint(c);
      } else {
        c.fillStyle = '#5f3b29';
        c.font = `700 48px ${FONT}`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('?', 0, 0);
      }
      c.restore();
    });
  }
  function drawHanging() { // Barend dries on the line, between his own socks
    const c = $('hanging').getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, 360, 230);
    const sag = (x) => 22 + 16 * Math.sin((x / 360) * Math.PI);
    lines(c, COLOURS.cream, 4, [0, 22, ...Array.from({ length: 18 }, (_, i) => [(i + 1) * 20, sag((i + 1) * 20)]).flat()]);
    const at = (x, y, paint) => { c.save(); c.translate(x, y); paint(); c.restore(); };
    const type = Math.floor(Math.random() * SOCKS.length);
    at(66, sag(66) + 40, () => drawSock(c, { type, angle: 0.05, flip: true }, 0));
    at(294, sag(294) + 40, () => drawSock(c, { type, angle: -0.05, flip: false }, 0));
    at(180, sag(180) + 2, () => { c.scale(-1.3, -1.3); drawBarend(c, 'wet', 0.1); });
    for (const x of [58, 166, 194, 302]) shape(c, '#e9c27c', () => c.roundRect(x - 4, sag(x) - 12, 9, 24, 2), 3);
  }
  function drawHow() { // the three little pictures on the title
    for (const picture of document.querySelectorAll('[data-how]')) {
      const c = picture.getContext('2d');
      const { how } = picture.dataset;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, 264, 136);
      const at = (x, y, size, paint) => { c.save(); c.translate(x, y); c.scale(size, size); paint(c); c.restore(); };
      if (how === 'sock') {
        at(56, 68, 1.35, () => drawSock(c, { type: 0, angle: 0, flip: false }, 0));
        at(208, 68, 1.35, () => drawSock(c, { type: 0, angle: 0, flip: true }, 0));
      } else if (how === 'soap') {
        at(58, 74, 1.1, () => drawSoap(c));
        at(204, 122, 0.95, () => drawBarend(c, 'ok', 0));
      } else {
        at(50, 74, 1.25, () => drawDrop(c, 0));
        at(204, 80, 1.1, () => drawIron(c, 0, -1));
      }
      lines(c, COLOURS.ink, 15, [116, 68, 146, 68], [136, 56, 148, 68, 136, 80]);
      lines(c, COLOURS.cream, 7, [116, 68, 146, 68], [136, 56, 148, 68, 136, 80]);
    }
  }
  function mute(isMuted) {
    memory.isMuted = isMuted;
    $('mute').setAttribute('aria-pressed', String(isMuted));
    if (sound) sound.out.gain.value = isMuted ? 0 : 0.5;
  }

  // ---------- your hands ----------
  const inSea = (event) => ({ x: (event.clientX - view.x) / view.scale, y: (event.clientY - view.y) / view.scale });
  let finger = null;
  canvas.addEventListener('pointerdown', (event) => {
    if (screen !== 'play' || finger !== null || event.button > 0) return;
    event.preventDefault();
    wake();
    finger = event.pointerId;
    try {
      canvas.setPointerCapture(finger);
    } catch {
      // Already gone
    }
    const point = inSea(event);
    Object.assign(cursor, { x: clamp(point.x, 0, wide), y: clamp(point.y, 0, high), isOn: false });
    grab({ x: cursor.x, y: cursor.y });
  });
  canvas.addEventListener('pointermove', (event) => {
    if (screen !== 'play' || (finger !== null && event.pointerId !== finger) || (finger === null && cursor.isOn && s.fold)) return;
    const point = inSea(event);
    Object.assign(cursor, { x: clamp(point.x, 0, wide), y: clamp(point.y, 0, high), isOn: false });
    if (finger !== null) pull(cursor);
  });
  canvas.addEventListener('pointerup', (event) => {
    if (event.pointerId !== finger) return;
    finger = null;
    if (screen !== 'play') return;
    pull(inSea(event));
    drop();
  });
  canvas.addEventListener('pointercancel', (event) => {
    if (event.pointerId !== finger) return;
    finger = null;
    cancel();
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  // The keyboard: the arrows move a glove, space takes hold and lets go
  const WAYS = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
  document.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.code === 'Escape' || event.code === 'KeyP') {
      if (event.repeat) return;
      if (screen === 'play') pause();
      else if (screen === 'paused') resume();
      return;
    }
    if (event.code === 'KeyM' && !event.repeat) $('mute').click();
    if (screen !== 'play' || finger !== null) return;
    const isButton = event.target instanceof HTMLButtonElement;
    if (WAYS[event.code]) {
      event.preventDefault();
      cursor.keys.add(event.code);
      cursor.isOn = true;
    } else if ((event.code === 'Space' || event.code === 'Enter') && !isButton) {
      event.preventDefault();
      if (event.repeat) return;
      wake();
      cursor.isOn = true;
      if (s.fold?.phase === 'drag') drop();
      else grab({ x: cursor.x, y: cursor.y });
    }
  });
  document.addEventListener('keyup', (event) => cursor.keys.delete(event.code));
  function moveCursor(dt) {
    if (!cursor.keys.size) {
      cursor.speed = 260;
      return;
    }
    cursor.speed = Math.min(760, (cursor.speed || 260) + dt * 1100); // slow at first, so you can aim
    let [x, y] = [0, 0];
    for (const code of cursor.keys) {
      x += WAYS[code][0];
      y += WAYS[code][1];
    }
    const d = Math.hypot(x, y) || 1;
    cursor.x = clamp(cursor.x + (x / d) * cursor.speed * dt, 0, wide);
    cursor.y = clamp(cursor.y + (y / d) * cursor.speed * dt, 0, high);
    pull(cursor);
  }

  $('play').addEventListener('click', start);
  $('again').addEventListener('click', start);
  $('continue').addEventListener('click', resume);
  $('pause').addEventListener('click', pause);
  $('mute').addEventListener('click', () => {
    mute(!memory.isMuted);
    save();
    if (screen === 'play') $('mute').blur();
  });
  document.addEventListener('visibilitychange', () => document.hidden && pause());
  addEventListener('blur', () => cursor.keys.clear());
  addEventListener('resize', () => { measure(); draw(); });

  let last = 0;
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (painted !== document.documentElement.lang) {
      measure();
      drawHow();
    }
    if (screen === 'play') moveCursor(dt);
    if (screen === 'play' || screen === 'title') step(dt);
    if (screen !== 'paused') draw();
    requestAnimationFrame(frame);
  }

  mute(memory.isMuted);
  measure();
  reset(true);
  go('title');
  drawHow();
  document.fonts?.load(`600 20px ${FONT}`).then(() => { measure(); drawHow(); }).catch(() => {});
  requestAnimationFrame(frame);

  if (location.hostname === 'localhost') {
    window.vouwdezeeTest = { get s() { return s; }, get view() { return view; }, get size() { return [wide, high]; }, get screen() { return screen; }, memory, learned, cursor, step, draw, grab, pull, drop, follow, meet, matches, crease, isOnFlap, mirror, programme, surprises, ship, rules, start, over, go, showHud, FINDS };
  }
})();
