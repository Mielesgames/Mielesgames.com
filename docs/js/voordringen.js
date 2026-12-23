// Voordringen met Vergunning: one queue, three counters, and only who stands second gets the stamp.
// The server decides everything once a second (server/src/spellen/voordringen.js). This file shows it and sends requests.
(function () {
  const $ = (id) => document.getElementById(id);
  const { say, both } = Kamer;
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isPoster = new URLSearchParams(location.search).has('poster');
  const office = $('office');
  const canvas = $('scene');
  const ctx = canvas.getContext('2d');
  const FONT = '"Pixelify Sans", monospace';
  const INK = '#22304d';
  const STAMP = '#b3261e';
  const GOLD = '#ffd23f';

  const RULES = {
    achter: [['Achterste is voorste', 'Last is first'], ['De rij telt andersom', 'The queue counts backwards']],
    schrap: [['Schrap telt niet', 'Firm does not count'], ['Wie schrap staat, wordt overgeslagen', 'Who stands firm is skipped']],
    karton: [['Karton telt niet', 'No cardboard'], ['Alleen echte mensen', 'Real people only']],
    derde: [['Derde wordt tweede', 'Third is second'], ['Goud schuift een plek op', 'Gold moves one place']],
    dubbel: [['Dubbele stempels', 'Double stamps'], ['Goud is twee keer zoveel waard', 'Gold is worth twice as much']],
    troost: [['Troostprijs', 'Consolation prize'], ['De voorste krijgt ook 1 stempel', 'The front one gets 1 stamp too']],
    schuif: [['Doorschuiven', 'Keep moving'], ['Elke 3 tellen schuift alles op', 'Every 3 seconds all move on']],
  };
  const CARDBOARD = [['Collega Karton', 'Mr Cardboard'], ['Stagiair Doos', 'Intern Box'], ['Mevrouw Golf', 'Mrs Flute'], ['Chef Flap', 'Boss Flap'], ['Tijdelijk Karton', 'Temp Cardboard'], ['Nog een Doos', 'Another Box']];

  let view = null; // the last state of the server
  let people = new Map(); // what you see of everybody in the queue, by id
  let bits = []; // pieces of paper and stamps
  let shutters = [0, 0, 0]; // how far every counter is open
  let news = { until: 0 };
  let stampedAt = -9;
  let isClosed = false;
  let time = 0;
  let held = 0; // the swap button you keep pressed
  let isBracing = false;
  let endTimer;

  // ---------- sound: soft, and only after a click ----------
  let audio;
  let isMuted = false;
  function sound(kind) {
    if (isMuted || !audio) return;
    const [from, to, length, loud, type] = { stempel: [120, 45, 0.09, 0.12, 'sine'], bel: [880, 860, 0.5, 0.07, 'triangle'], goed: [520, 1040, 0.35, 0.08, 'triangle'], val: [300, 70, 0.3, 0.08, 'sawtooth'], loket: [200, 420, 0.25, 0.07, 'square'] }[kind];
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    tone.type = type;
    tone.frequency.setValueAtTime(from, audio.currentTime);
    tone.frequency.exponentialRampToValueAtTime(to, audio.currentTime + length);
    gain.gain.setValueAtTime(loud, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + length);
    tone.connect(gain).connect(audio.destination);
    tone.start();
    tone.stop(audio.currentTime + length);
  }
  addEventListener('pointerdown', () => { audio ||= new AudioContext(); }, true);
  $('mute').addEventListener('click', () => { isMuted = !isMuted; $('mute').classList.toggle('is-off', isMuted); });

  // ---------- the connection ----------
  const kamer = window.kamer = Kamer.open({
    game: 'voordringen',
    title: ['Voordringen met Vergunning', 'Jumping the Queue'],
    how: [
      ['Sta tweede als de klok op 0 staat. Dat is de gouden tegel.', 'Be second when the clock hits 0. That is the golden tile.'],
      ['Eén keer per seconde worden alle ruilverzoeken gestempeld.', 'Once a second all requests to swap are stamped.'],
      ['Het loket verhuist. De regels ook. Klachten in drievoud.', 'The counter moves. So do the rules. Complaints in triplicate.'],
    ],
    min: 2, max: 8, bots: 3,
    onStart() {
      clearTimeout(endTimer);
      people = new Map();
      bits = [];
      view = null;
      isClosed = false;
      held = 0;
      isBracing = false;
      news.until = 0;
    },
    onMessage(data) {
      if (data.wijs) {
        const one = people.get(data.wijs);
        if (one) Object.assign(one, { points: data.g, pointedAt: time });
      } else if (data.row) receive(data);
    },
    onEnd(data) {
      isClosed = true;
      isBracing = false;
      show();
      tell(['Loket gesloten', 'Counter closed'], ['Ook als u net aan de beurt was.', 'Even if it was just your turn.'], 3);
      if (!data?.order) return;
      // The eternal second: exactly his place
      if (data.order[1]?.id === kamer.me?.id) window.Eggs?.unlock('voordringen');
      const stamps = (n) => [`${n} ${n === 1 ? 'stempel' : 'stempels'}`, `${n} ${n === 1 ? 'stamp' : 'stamps'}`];
      const clumsy = [...data.order].sort((a, b) => b.falls - a.falls)[0];
      const name = (id) => kamer.player(id)?.name || '?';
      const lines = [];
      if (clumsy.falls) lines.push([`Medewerker van de Maand: ${name(clumsy.id)}, ${clumsy.falls} keer omgevallen in diensttijd.`, `Employee of the Month: ${name(clumsy.id)}, fell over ${clumsy.falls === 1 ? 'once' : `${clumsy.falls} times`} on duty.`]);
      if (data.cardboard) lines.push([`Het karton haalde ${stamps(data.cardboard)[0]} en is daar stil van.`, `The cardboard earned ${stamps(data.cardboard)[1]} and is speechless.`]);
      endTimer = setTimeout(() => kamer.result({ title: [`${name(data.order[0].id)} is goedgekeurd`, `${name(data.order[0].id)} is approved`], lines, order: data.order.map((one) => ({ id: one.id, text: stamps(one.points) })) }), 2600);
    },
  });

  // ---------- what the server said ----------
  const nameOf = (id) => (typeof id === 'string' ? say(CARDBOARD[Number(id.slice(1)) % CARDBOARD.length]) : kamer.player(id)?.name || '?');
  const namesOf = (id) => (typeof id === 'string' ? CARDBOARD[Number(id.slice(1)) % CARDBOARD.length] : [nameOf(id), nameOf(id)]);
  const isBoard = (id) => typeof id === 'string' || !!kamer.player(id)?.isAway;

  function tell(big, small, seconds = 1.8) {
    $('news').innerHTML = both(big) + (small ? `<small>${both(small)}</small>` : '');
    news.until = time + seconds;
    $('news').style.animation = 'none'; // so the stamp comes down again
    void $('news').offsetWidth;
    $('news').style.animation = '';
  }

  function receive(data) {
    const before = view;
    view = data;
    if (data.events.length || before?.left !== data.left) {
      stampedAt = time;
      if (data.phase === 'rij') sound('stempel');
    }
    data.row.forEach((id, i) => {
      if (!people.has(id)) people.set(id, { place: i, from: i, movedAt: -9, side: 1, hitAt: -9, fellAt: -9, winAt: -9, pointedAt: -9, busyAt: -9 });
      const one = people.get(id);
      if (one.place !== i) Object.assign(one, { from: spot(one), place: i, movedAt: time });
    });
    for (const event of data.events) {
      const one = people.get(event.id);
      if (event.e === 'bots') {
        const other = people.get(event.to);
        Object.assign(one, { hitAt: time, fellAt: time + 0.35, side: Math.sign(other.place - one.place) || 1 });
        sound('val');
      } else if (event.e === 'om') {
        one.fellAt = time + 0.2;
        sound('val');
      } else if (event.e === 'bezet') one.busyAt = time;
      else if (event.e === 'loket') {
        const letter = '123'[data.loket];
        if (event.from === data.loket) tell(['Loket blijft', 'Counter stays'], ['De verhuizing is kwijtgeraakt.', 'The removal form got lost.']);
        else tell([`Loket ${letter}!`, `Counter ${letter}!`], ['Het loket is verhuisd. Lopen!', 'The counter has moved. Go!']);
        sound('loket');
      } else if (event.e === 'schuif') tell(['Doorschuiven!', 'Move along!'], null, 0.8);
      else if (event.e === 'geholpen') {
        const lucky = people.get(event.gold);
        lucky.winAt = time;
        const isMe = event.gold === kamer.me?.id;
        const [a, b] = namesOf(event.gold);
        const [front, frontEn] = namesOf(event.id);
        const count = event.points === 1 ? ['1 stempel', '1 stamp'] : [`${event.points} stempels`, `${event.points} stamps`];
        tell(isMe ? [`Jij was tweede: ${count[0]}!`, `You were second: ${count[1]}!`] : [`${a}: ${count[0]}`, `${b}: ${count[1]}`],
          event.id === kamer.me?.id ? ['Jij stond vooraan en krijgt een formulier.', 'You were in front and get a form.'] : [`${front} stond vooraan en krijgt een formulier.`, `${frontEn} was in front and gets a form.`], 2.6);
        sound(isMe ? 'goed' : 'bel');
        burst(event.gold);
      } else if (event.e === 'regel') {
        const [name, text] = RULES[event.rule];
        tell([`Nieuwe regel: ${name[0]}`, `New rule: ${name[1]}`], [`${text[0]}. Besloten door ${namesOf(event.id)[0]}.`, `${text[1]}. Decided by ${namesOf(event.id)[1]}.`], 2.6);
      }
    }
    if (held) ask(held); // keep pressing to keep pushing in
    show();
  }

  // ---------- the text around the canvas ----------
  let shownRules = '';
  let shownChoice = '';
  function put(el, html, look) {
    if (el.dataset.html !== html) el.innerHTML = el.dataset.html = html;
    if (look !== undefined) el.className = look;
  }
  function advice() { // [text, look, which button]
    const { phase, helped, gold, front, row, worth, turn, turns, rules, mine } = view;
    const me = kamer.me?.id;
    const here = row.indexOf(me);
    if (isClosed) return [null];
    if (phase === 'uitleg') return [['Sta op de GOUDEN tegel als de klok op 0 staat. Tik een buur om te ruilen.', 'Be on the GOLDEN tile when the clock hits 0. Tap a neighbour to swap.'], ''];
    if (phase === 'balie') return [helped === me ? null : turn === turns ? ['Dit was het laatste nummer.', 'That was the last number.'] : [`${namesOf(helped)[0]} kiest een nieuwe regel…`, `${namesOf(helped)[1]} is choosing a new rule…`], ''];
    if (view.down.includes(me)) return [['Afgewezen! Je ligt één tel op de vloer.', 'Rejected! You are on the floor for one second.'], 'is-wrong'];
    if (here === gold) {
      if (rules.includes('schrap')) return [['Goud! Maar zet je nu niet schrap.', 'Gold! But do not stand firm now.'], 'is-good'];
      return [mine.isTired ? ['Goud! Je armen zijn even moe.', 'Gold! Your arms are tired for a moment.'] : ['Goud! Houd SCHRAP vast als de klok bijna op 0 staat.', 'Gold! Hold STAND FIRM when the clock is almost at 0.'], 'is-good', mine.isTired || view.left > 3 ? '' : 'brace'];
    }
    const way = gold < here ? 'to-left' : 'to-right';
    if (here === front) return [['Te ver! Vooraan krijg je alleen papierwerk.', 'Too far! In front you only get paperwork.'], 'is-wrong', way];
    const prize = worth === 1 ? ['1 stempel', '1 stamp'] : [`${worth} stempels`, `${worth} stamps`];
    return [gold < here ? [`Goud is links, goed voor ${prize[0]}`, `Gold is on the left, worth ${prize[1]}`] : [`Goud is rechts, goed voor ${prize[0]}`, `Gold is on the right, worth ${prize[1]}`], '', way];
  }

  function show() {
    if (!view) return;
    const { phase, left, turn, turns, rules, shift, mine } = view;
    $('left').textContent = isClosed ? '×' : phase === 'balie' ? '0' : left;
    put($('turn'), both(turn ? [`nr. ${turn} van ${turns}`, `no. ${turn} of ${turns}`] : ['bijna open', 'opening']));
    $('clock').classList.toggle('is-late', phase === 'rij' && left <= 3);
    const list = [...rules];
    const key = `${list}${shift}${turn === turns}`;
    if (key !== shownRules) {
      const fresh = list.filter((rule) => !shownRules.includes(rule));
      shownRules = key;
      const last = turn === turns ? `<li>${both(['Laatste: dubbel', 'Last one: double'])}</li>` : '';
      $('rules').innerHTML = last + (list.length ? list.map((rule) => `<li class="${fresh.includes(rule) ? 'is-new' : ''}">${both(RULES[rule][0])}${rule === 'schuif' && shift ? ` (${shift})` : ''}</li>`).join('') : last ? '' : `<li class="is-empty">${both(['Geen uitzonderingen', 'No exceptions'])}</li>`);
    }
    const [text, look, button] = advice();
    put($('now'), text ? both(text) : '', `now ${look || ''}`);
    for (const id of ['to-left', 'to-right', 'brace']) $(id).classList.toggle('is-hint', id === button);
    $('memo').hidden = mine.memo === null || isClosed;
    if (mine.memo !== null) put($('memo'), `<b>${both(['GEHEIME MEMO', 'SECRET MEMO'])}</b>${both([`Straks niet loket ${'123'[mine.memo]}`, `Next: not counter ${'123'[mine.memo]}`])}`);
    $('power').dataset.n = mine.power;
    $('brace').classList.toggle('is-tired', mine.isTired);
    $('brace').classList.toggle('is-on', isBracing);
    const choice = String(mine.options || '');
    if (choice !== shownChoice) {
      shownChoice = choice;
      $('choose').innerHTML = choice ? `<h2>${both(['Als troost mag je een regel kiezen', 'As a consolation, choose a rule'])}</h2><div>${mine.options.map((rule, i) => `<button type="button" data-kies="${i}">${both(RULES[rule][0])}<small>${both(RULES[rule][1])}</small></button>`).join('')}</div>` : '';
    }
    $('choose').hidden = !choice || isClosed;
    $('keys').hidden = !$('choose').hidden;
  }

  // ---------- what you do ----------
  const isPlaying = () => kamer.phase === 'spel' && view && !isClosed;
  function ask(d) {
    if (!isPlaying() || view.phase === 'balie' || isBracing) return;
    kamer.send({ a: 'ruil', d });
    const one = people.get(kamer.me.id);
    if (one) Object.assign(one, { side: d, askAt: time, ask: d });
  }
  function brace(on) {
    if (on === isBracing || (on && !isPlaying())) return;
    isBracing = on;
    if (on) held = 0;
    if (kamer.phase === 'spel') kamer.send({ a: 'schrap', on });
    show();
  }
  const letGo = () => { held = 0; brace(false); };
  office.addEventListener('pointerdown', (event) => {
    const button = event.target.closest('button');
    if (button?.dataset.ruil) {
      held = Number(button.dataset.ruil);
      ask(held);
    } else if (button?.id === 'brace') brace(true);
    else if (button?.dataset.wijs && isPlaying()) kamer.send({ a: 'wijs', g: Number(button.dataset.wijs) });
    else if (event.target === canvas && isPlaying()) {
      const { x, w } = layout();
      const me = view.row.indexOf(kamer.me.id);
      const away = event.clientX - x(me);
      if (Math.abs(away) < w * 0.45) brace(true); // hold yourself
      else {
        held = Math.sign(away);
        ask(held);
      }
    }
  });
  for (const type of ['pointerup', 'pointercancel', 'blur']) addEventListener(type, letGo);
  office.addEventListener('contextmenu', (event) => event.preventDefault());
  office.addEventListener('click', (event) => {
    const button = event.target.closest('[data-kies]');
    if (button) kamer.send({ a: 'kies', i: Number(button.dataset.kies) });
  });
  addEventListener('keydown', (event) => {
    if (!isPlaying() || event.ctrlKey || event.metaKey || event.altKey) return;
    const { key } = event;
    const way = { ArrowLeft: -1, a: -1, A: -1, ArrowRight: 1, d: 1, D: 1 }[key];
    if (way) {
      if (!event.repeat) {
        held = way;
        ask(way);
      }
    } else if (key === ' ' || key === 'ArrowDown' || key === 's') brace(true);
    else if ('123'.includes(key) && view.mine.options) kamer.send({ a: 'kies', i: Number(key) - 1 });
    else if ('1234'.includes(key) && !event.repeat) kamer.send({ a: 'wijs', g: Number(key) - 1 });
    else return;
    event.preventDefault();
  });
  addEventListener('keyup', ({ key }) => { if (key === ' ' || key === 'ArrowDown' || key === 's') brace(false); else if (!'1234'.includes(key)) held = 0; });

  // ---------- where everything is ----------
  let W = 960;
  let H = 540;
  function resize() {
    const sharp = Math.min(2, devicePixelRatio || 1);
    W = innerWidth;
    H = innerHeight;
    canvas.width = W * sharp;
    canvas.height = H * sharp;
    ctx.setTransform(sharp, 0, 0, sharp, 0, 0);
    ctx.letterSpacing = '0.1px'; // without it, "fi" becomes one letter that looks like an A
  }
  addEventListener('resize', resize);
  resize();

  function layout() {
    const count = view?.row.length || 6;
    if (isPoster) return { count, w: W / 6.2, floor: H * 0.66, size: 0.93, isTall: false, x: (i) => W * (0.1 + i * 0.16), y: () => H * 0.93 };
    const isTall = W < 700;
    const side = isTall ? 8 : Math.max(20, W * 0.05);
    const w = (W - side * 2) / count;
    const feet = isTall ? Math.min(H * 0.66, H - 290) : H * 0.76; // on a phone the memo and the buttons are under it
    const floor = isTall ? feet - H * 0.15 : H * 0.54;
    // On a narrow screen the queue stands in a zigzag, so everybody can be bigger
    const zig = w < 90 ? Math.min(34, H * 0.045) : 0;
    const size = Math.min(isTall ? 0.62 : 0.8, (w * (zig ? 1.45 : 1.02)) / 130, (H * (isTall ? 0.24 : 0.36)) / 260);
    return { count, w, floor, size, isTall, x: (i) => side + w * (i + 0.5), y: (i) => feet + (Math.round(i) % 2 ? zig : -zig) };
  }
  const ease = (t) => t * t * (3 - 2 * t);
  const spot = (one) => one.from + (one.place - one.from) * ease(Math.min(1, (time - one.movedAt) / 0.6));

  // ---------- drawing ----------
  const box = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
  function words(text, x, y, size, color, edge) {
    ctx.font = `600 ${size}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (edge) {
      ctx.lineWidth = Math.max(3, size / 5);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = edge;
      ctx.strokeText(text, x, y);
    }
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  // A piece of cardboard in the shape of an avatar, for who dropped out. Made once for everybody
  const boards = new Map();
  function board(id) {
    if (boards.has(id)) return boards.get(id);
    const el = document.createElement('canvas');
    el.width = 300;
    el.height = 560;
    const c = el.getContext('2d');
    c.setTransform(2, 0, 0, 2, 20, 20);
    if (typeof id === 'string') drawColleague(c, Number(id.slice(1)));
    else body(c, id, {});
    if (!c.getImageData(150, 200, 1, 1).data[3]) return null; // the pictures are not there yet
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = typeof id === 'string' ? '#c99a5b22' : '#c08d4cb8';
    c.fillRect(-10, -10, 150, 280);
    c.fillStyle = '#7a542414';
    for (let x = -10; x < 140; x += 5) c.fillRect(x, -10, 2, 280);
    boards.set(id, el);
    return el;
  }
  function drawColleague(c, i) {
    c.fillStyle = '#c99a5b';
    c.beginPath();
    c.roundRect(28, 92, 74, 160, 14);
    c.fill();
    c.beginPath();
    c.roundRect(30, 18, 70, 82, 22);
    c.fill();
    c.fillStyle = '#e0b878'; // the face is drawn on with a felt-tip
    c.fillRect(40, 34, 50, 50);
    c.strokeStyle = c.fillStyle = '#4b3213';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(52, 53, 3, 0, 7);
    c.arc(78, 53, 3, 0, 7);
    c.fill();
    c.beginPath();
    if (i % 3 === 0) c.arc(65, 64, 11, 0.3, 2.8);
    else if (i % 3 === 1) { c.moveTo(54, 71); c.lineTo(76, 71); } else c.arc(65, 80, 11, 3.6, 5.9);
    c.stroke();
    if (i % 2) c.strokeRect(43, 45, 18, 15), c.strokeRect(69, 45, 18, 15), c.strokeRect(61, 51, 8, 1);
    c.fillStyle = [STAMP, '#2f6f9f', '#4f7d3a', '#7a4a8a'][i % 4]; // and a painted tie
    c.beginPath();
    c.moveTo(58, 100); c.lineTo(72, 100); c.lineTo(68, 110); c.lineTo(74, 150); c.lineTo(65, 162); c.lineTo(56, 150); c.lineTo(62, 110);
    c.fill();
    c.fillStyle = '#a87a3e';
    c.fillRect(64, 200, 3, 52);
    c.fillRect(10, 246, 110, 8);
  }

  const posters = new Map(); // only for the picture on the arcade machine
  function body(c, id, pose) {
    if (posters.has(id)) Avatar.paint(c, posters.get(id).parts, pose);
    else kamer.paint(c, id, pose);
  }
  const moveOf = (id, kind, t) => (posters.has(id) ? Avatar.move(posters.get(id).avatar, kind, t) : kamer.move(id, kind, t));

  function drawRoom(place) {
    const { floor, isTall } = place;
    const wall = ctx.createLinearGradient(0, 0, 0, floor);
    wall.addColorStop(0, '#93a586');
    wall.addColorStop(1, '#bccaa9');
    box(0, 0, W, floor, wall);
    ctx.globalAlpha = 0.08;
    for (let x = 0; x < W; x += 34) box(x, 0, 14, floor, '#22304d');
    ctx.globalAlpha = 1;
    box(0, floor - 34, W, 34, '#7b5a3a');
    box(0, floor - 36, W, 5, '#5d4128');
    for (let x = 0; x < W; x += 60) box(x, floor - 28, 2, 22, '#5d412899');
    // Linoleum, further away it is smaller
    box(0, floor, W, H - floor, '#d9ceb0');
    let y = floor;
    for (let row = 0; y < H; row++) {
      const high = 12 + row * 7;
      for (let i = -9; i < 9; i++) {
        if ((i + row) % 2) continue;
        const wide = 60 + (y - floor) * 0.36;
        const under = 60 + (y + high - floor) * 0.36;
        ctx.fillStyle = '#c3b793';
        ctx.beginPath();
        ctx.moveTo(W / 2 + i * wide, y);
        ctx.lineTo(W / 2 + (i + 1) * wide, y);
        ctx.lineTo(W / 2 + (i + 1) * under, y + high);
        ctx.lineTo(W / 2 + i * under, y + high);
        ctx.fill();
      }
      y += high;
    }
    const shade = ctx.createLinearGradient(0, floor, 0, floor + 40);
    shade.addColorStop(0, '#22304d55');
    shade.addColorStop(1, '#22304d00');
    box(0, floor, W, 40, shade);
    drawPortrait(W * (isTall ? 0.325 : 0.315), floor - (isTall ? 184 : 128));
    drawStamper(place);
    drawPlant(isTall ? W * 0.69 : W * 0.685, floor);
  }

  function drawPlant(x, y) {
    ctx.strokeStyle = '#3f6b39';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(x, y - 24);
      ctx.quadraticCurveTo(x + i * 8, y - 72, x + i * 17 + (isCalm ? 0 : Math.sin(time + i) * 2), y - 70 + Math.abs(i) * 13);
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
    box(x - 17, y - 28, 34, 32, '#a5512f');
    box(x - 20, y - 32, 40, 8, '#bf6540');
  }

  // Employee of the month: who fell over the most
  function drawPortrait(x, y) {
    if (!view) return;
    const [id, falls] = Object.entries(view.falls).sort((a, b) => b[1] - a[1])[0] || [];
    box(x - 50, y - 32, 100, 76, '#8a6320');
    box(x - 45, y - 27, 90, 48, '#dfe6d0');
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 45, y - 27, 90, 48);
    ctx.clip();
    if (falls) {
      ctx.translate(x - 65 * 0.5, y - 32);
      ctx.scale(0.5, 0.5);
      body(ctx, Number(id), {});
    } else words('?', x, y - 2, 34, '#8b947e');
    ctx.restore();
    words(say(['v/d maand', 'of the month']), x, y + 32, 14, '#fff3d0');
  }

  function drawCounter(i, { floor, isTall }) {
    const x = [isTall ? 0.15 : 0.13, 0.5, isTall ? 0.85 : 0.87][i] * W;
    const w = isTall ? Math.min(100, W * 0.24) : Math.min(170, W * 0.17);
    const h = isTall ? 96 : Math.min(118, H * 0.23);
    const top = floor - h - 14;
    const isOpen = view && !isClosed && view.loket === i;
    shutters[i] += ((isOpen ? 1 : 0) - shutters[i]) * 0.14;
    const open = shutters[i];
    if (open > 0.05) { // light falls out of the open counter
      const glow = ctx.createRadialGradient(x, top + h / 2, 10, x, top + h / 2, w * 1.3);
      glow.addColorStop(0, `rgba(255, 235, 150, ${0.75 * open})`);
      glow.addColorStop(1, 'rgba(255, 235, 150, 0)');
      box(x - w * 1.3, top - w, w * 2.6, h + w * 2, glow);
    }
    box(x - w / 2 - 7, top - 7, w + 14, h + 14, '#5d4128');
    box(x - w / 2, top, w, h, '#f3e3ae');
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - w / 2, top, w, h);
    ctx.clip();
    box(x + w * 0.2, top + 8, w * 0.24, h, '#b98f55'); // a cupboard with folders
    for (let j = 0; j < 4; j++) box(x + w * 0.22 + j * w * 0.05, top + 22, w * 0.035, 26, ['#b3261e', '#2f6f9f', '#4f7d3a', '#ad7600'][j]);
    if (view && open > 0.1) drawClerk(x - w * 0.08, top + h, h);
    box(x - w / 2, top, w, h * (1 - open), '#8d968c');
    for (let y = top + h * (1 - open) - 8; y > top; y -= 10) box(x - w / 2, y, w, 3, '#6f7870');
    ctx.restore();
    box(x - w / 2 - 12, floor - 18, w + 24, 12, '#a47a49');
    box(x - w / 2 - 12, floor - 18, w + 24, 4, '#c79b64');
    box(x - 24, top - 34, 48, 34, isOpen ? GOLD : '#4c5547');
    words('123'[i], x, top - 16, 27, isOpen ? '#2b2100' : '#aeb8a2');
    return { x, top };
  }

  // Behind the counter sits who was helped last. With a moustache, so nobody notices
  function drawClerk(x, bottom, h) {
    const size = Math.min(0.72, h / 165);
    ctx.save();
    ctx.translate(x - 65 * size, bottom - 150 * size);
    ctx.scale(size, size);
    const pose = isCalm ? {} : { head: Math.sin(time * 1.3) * 5, rightArm: -50 - Math.max(0, Math.sin(time * 5)) * 38 };
    body(ctx, view.clerk, pose);
    ctx.translate(63, 81);
    ctx.rotate(((pose.head || 0) * Math.PI) / 180);
    ctx.translate(-63, -81);
    ctx.fillStyle = '#3a2413';
    ctx.beginPath();
    ctx.ellipse(56, 74, 13, 5.5, -0.3, 0, 7);
    ctx.ellipse(76, 74, 13, 5.5, 0.3, 0, 7);
    ctx.fill();
    ctx.restore();
  }

  const signY = (i, { y, isTall }) => (isTall ? y(i) - 175 : H * 0.4); // the word above a tile
  function drawTile(i, color, text, { x, y, w, isTall }) {
    const [cx, cy] = [x(i), y(i)];
    const pulse = isCalm ? 0 : Math.sin(time * 5) * 2;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(cx, cy, w * 0.5 + pulse, Math.min(24, w * 0.24) + pulse / 2, 0, 0, 7);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fff9';
    ctx.stroke();
    return () => { // the word goes above everybody
      words(text, cx, signY(i, { y, isTall }), isTall ? 15 : 18, color === GOLD ? '#ffe04f' : '#ffffff', INK);
    };
  }

  function drawPerson(id, one, place) {
    const { x, y, w, size, isTall } = place;
    const at = spot(one);
    const isMoving = time - one.movedAt < 0.6;
    const cx = x(at);
    const cy = y(one.from) + (y(one.place) - y(one.from)) * Math.min(1, (time - one.movedAt) / 0.6);
    const me = id === kamer.me?.id;
    const isBraced = me && view.phase === 'rij' ? isBracing && !view.mine.isTired : view.braced.includes(id);
    if (isMoving) one.side = Math.sign(one.place - one.from) || 1;
    ctx.fillStyle = '#22304d33';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 44 * size, 11 * size, 0, 0, 7);
    ctx.fill();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(size, size);
    if (isBoard(id)) {
      const picture = board(id);
      // Cardboard does not walk, it is carried and wobbles
      if (isMoving) ctx.rotate(Math.sin(time * 18) * 0.07);
      if (time - one.winAt < 2.6 && !isCalm) ctx.translate(0, -Math.abs(Math.sin((time - one.winAt) * 6)) * 16);
      if (picture) ctx.drawImage(picture, -75, -266, 150, 280);
      if (typeof id === 'number') {
        box(-44, -122, 88, 40, '#fff9e9');
        words(say(['Ben zo', 'Back']), 0, -111, 17, INK);
        words(say(['terug', 'soon']), 0, -93, 17, INK);
      }
    } else {
      let pose;
      const fallen = time - one.fellAt;
      if (time - one.hitAt < 0.4) pose = moveOf(id, 'attack', (time - one.hitAt) / 0.4);
      else if (fallen > 0 && fallen < 1.05) pose = moveOf(id, 'death', fallen / 0.6);
      else if (time - one.winAt < 2.6) pose = moveOf(id, 'win', time * 0.9);
      else if (isMoving) pose = moveOf(id, 'walk', (time - one.movedAt) * 2.6);
      else if (isBraced) pose = { rightLeg: -26, leftLeg: 30, high: 0.92, rightArm: 58, leftArm: -58, x: isCalm ? 0 : Math.sin(time * 40) * 0.8 };
      else pose = moveOf(id, 'idle', isCalm ? 0 : time / 2.6 + one.place * 0.3);
      if (time - one.pointedAt < 2 && !isMoving && one.points < 3) pose = { ...pose, rightArm: one.points === 1 ? -170 : -92 };
      if (time - one.pointedAt < 2 && one.points === 3) pose = { ...pose, rightArm: 70, leftArm: -70, head: 14 };
      ctx.scale((time - one.pointedAt < 2 && one.points < 3 ? [-1, 1, 1][one.points] : one.side) || 1, 1);
      ctx.translate(-65, -256);
      body(ctx, id, pose);
    }
    ctx.restore();

    if (isBraced) { // a little fence
      const wide = 58 * size;
      for (const s of [-1, 1]) {
        box(cx + s * wide - 3, cy - 48 * size, 6, 52 * size, STAMP);
        box(cx + s * wide - 3, cy - 34 * size, 6, 10 * size, 'white');
      }
    }
    const head = cy - 262 * size;
    return () => { // names and signs, above everybody
      const isFlat = w < 90;
      const points = view.points[id];
      const name = me ? say(['JIJ', 'YOU']) : nameOf(id);
      let text = name;
      ctx.font = `600 ${isTall ? 14 : 16}px ${FONT}`;
      const room = isFlat ? w * 1.8 : w;
      while (text.length > 3 && ctx.measureText(text).width > room - 4) text = `${text.slice(0, -2).trimEnd()}…`;
      const half = ctx.measureText(text).width / 2 + 5;
      words(text, Math.max(half, Math.min(W - half, cx)), cy + 22, isTall ? 14 : 16, me ? GOLD : 'white', INK);
      if (points) {
        ctx.fillStyle = STAMP;
        ctx.beginPath();
        ctx.arc(cx + 40 * size, head + 30 * size, isTall ? 11 : 14, 0, 7);
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'white';
        ctx.stroke();
        words(points, cx + 40 * size, head + 31 * size, isTall ? 14 : 17, 'white');
      }
      if (me) {
        // Above the word, if there is one
        const isSigned = one.place === view.gold || one.place === view.front;
        const bob = (isCalm ? 0 : Math.sin(time * 5) * 3) + (isSigned ? Math.min(0, signY(one.place, place) - 12 - head) : 0);
        ctx.fillStyle = GOLD;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - 10, head - 6 + bob);
        ctx.lineTo(cx + 10, head - 6 + bob);
        ctx.lineTo(cx, head + 6 + bob);
        ctx.closePath();
        ctx.stroke();
        ctx.fill();
        if (one.askAt > stampedAt && one.ask) words(one.ask < 0 ? '◀' : '▶', cx + one.ask * w * 0.55, cy - 90 * size, 28, GOLD, INK); // your request is in
      }
      if (me && time - one.busyAt < 0.8) words(say(['bezet!', 'busy!']), cx, head - 22, 20, '#ffb4a8', INK);
      if (time - one.pointedAt < 2) {
        box(cx - 23, head - 42, 46, 32, 'white');
        words(one.points === 3 ? '?!' : `→ ${'123'[one.points]}`, cx, head - 25, 19, INK);
      }
    };
  }

  // The stamp machine on the wall. It comes down every second, and then all requests are handled
  function drawStamper({ isTall, floor }) {
    const since = time - stampedAt;
    const down = view?.phase === 'rij' ? (since < 0.08 ? 1 : Math.max(0, 1 - (since - 0.08) * 3)) : 0;
    const [x, y] = [W * (isTall ? 0.675 : 0.685), floor - (isTall ? 176 : 118)];
    box(x - 32, y - 66, 64, 94, '#5d4128');
    box(x - 27, y - 61, 54, 84, '#dfe6d0');
    box(x - 23, y + 17, 46, 6, '#fff9e9');
    ctx.save();
    ctx.translate(x, y - 20 + (isCalm ? 20 : down * 20));
    box(-5, -24, 10, 24, '#6d4a2a');
    ctx.fillStyle = '#8b5e34';
    ctx.beginPath();
    ctx.arc(0, -26, 9, 0, 7);
    ctx.fill();
    box(-19, 0, 38, 17, STAMP);
    ctx.restore();
  }

  function burst(id) {
    const { x, y, size } = layout();
    const one = people.get(id);
    for (let i = 0; i < (isCalm ? 6 : 26); i++) bits.push({ x: x(one.place), y: y(one.place) - 150 * size, vx: (Math.random() - 0.5) * 340, vy: -120 - Math.random() * 260, turn: Math.random() * 6, life: 1.5 + Math.random(), color: ['#fff9e9', GOLD, '#fff9e9', '#e58c86'][i % 4] });
  }
  function drawBits(dt) {
    bits = bits.filter((bit) => (bit.life -= dt) > 0);
    for (const bit of bits) {
      bit.vy += 420 * dt;
      bit.vx *= 0.985;
      bit.x += bit.vx * dt;
      bit.y += Math.min(bit.vy, 130) * dt;
      ctx.save();
      ctx.translate(bit.x, bit.y);
      ctx.rotate(bit.turn + bit.life * 3);
      ctx.globalAlpha = Math.min(1, bit.life * 2);
      box(-6, -8, 12, 16, bit.color);
      box(-4, -4, 8, 1.5, '#22304d88');
      box(-4, 0, 8, 1.5, '#22304d88');
      ctx.restore();
    }
  }

  let before = performance.now();
  function draw(now) {
    requestAnimationFrame(draw);
    const dt = Math.min(0.1, Math.max(0, (now - before) / 1000));
    before = now;
    time += dt;
    if (!isPoster && news.until < time && $('news').innerHTML) $('news').innerHTML = '';
    const place = layout();
    drawRoom(place);
    for (let i = 0; i < 3; i++) drawCounter(i, place);
    if (!view) return;
    const labels = [];
    const isEarly = view.phase === 'uitleg';
    labels.push(drawTile(view.front, '#7f8fa8', say(['VOORSTE', 'FRONT']), place));
    labels.push(drawTile(view.gold, GOLD, isEarly ? say(['HIER STAAN', 'STAND HERE']) : view.rules.includes('derde') ? say(['DERDE', 'THIRD']) : say(['TWEEDE', 'SECOND']), place));
    const order = view.row.map((id) => [id, people.get(id)]).sort((a, b) => place.y(a[1].place) - place.y(b[1].place) || (a[0] === kamer.me?.id) - (b[0] === kamer.me?.id));
    for (const [id, one] of order) labels.push(drawPerson(id, one, place));
    drawBits(dt);
    if (isPoster) people.get(4).hitAt = time - 0.2; // stands still in the middle of a push
    else for (const label of labels) label();
  }
  requestAnimationFrame(draw);

  // ---------- the picture on the arcade machine: /voordringen?poster ----------
  if (isPoster) {
    office.classList.add('is-poster');
    const names = ['Bliep', 'Knor', 'Toetje', 'Wobbel', 'Pluis'];
    Promise.all(names.map(async (name, i) => {
      const avatar = Avatar.random(name);
      posters.set(i + 1, { avatar, parts: await Avatar.layers(avatar) });
    })).then(() => {
      const row = [1, 2, 'k1', 3, 4, 5];
      view = { row, rules: [], loket: 0, front: 0, gold: 1, phase: 'poster', points: { 1: 0, 2: 4, 3: 1, 4: 2, 5: 0, k1: 3 }, falls: { 4: 3 }, clerk: 5, braced: [3], down: [], mine: {} };
      kamer.players = names.map((name, i) => ({ id: i + 1, name }));
      row.forEach((id, i) => people.set(id, { place: i, from: i, movedAt: -9, side: -1, hitAt: -9, fellAt: -9, winAt: id === 2 ? 1e9 : -9, pointedAt: -9 }));
      $('news').innerHTML = both(['Voordringen met Vergunning', 'Jumping the Queue']);
      office.classList.add('is-ready');
    });
  }
})();
