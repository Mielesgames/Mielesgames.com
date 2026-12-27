// Visitors of the arcade on /games: your own avatars, Super Gerit and people nobody knows. They walk over the carpet below the
// list and in front of the machines, and have an opinion about the game in the middle. js/avatar.js draws them.
// They stand on the carpet, so they move along when you scroll through the machines (row.scrollLeft).
// In the console: mieles.speelhal('dans').
(async function () {
  const { both, unlock } = window.Eggs;
  const room = document.querySelector('.arcade-room');
  const row = room.querySelector('.machines');
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isSmall = matchMedia('(max-width: 1150px)');
  const isHall = () => Boolean(room.closest('.is-hal')); // player 1 walks around: js/speelhalspeler.js
  const isNarrow = { get matches() { return isSmall.matches && !isHall(); } };
  const between = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

  // ---------- what they say: [Dutch, English] ----------
  const LINES = [
    ['Ik heb hier mijn hele jeugd verspeeld. Gisteren dus.', 'I spent my whole childhood here. So, yesterday.'],
    ['Waar gooi je het muntje in?', 'Where does the coin go?'],
    ['Ik kijk alleen. Ik ben slecht in alles.', 'Just watching. I am bad at everything.'],
    ['Dat tapijt is ook een level.', 'This carpet is a level too.'],
    ['Wat zit er onder dat zeil?', 'What is under that sheet?'],
    ['Ik wacht tot jij klaar bent. Geen druk.', 'I am waiting until you are done. No pressure.'],
    ['Iemand heeft mijn highscore verbeterd. Ik was het zelf.', 'Somebody beat my high score. It was me.'],
  ];
  const GERIT = [
    ['Verkopen ze hier ook koekjes?', 'Do they sell biscuits here?'],
    ['Ik speel met mijn ellebogen.', 'I play with my elbows.'],
    ['Super kasten. Bijna zo super als ik.', 'Super machines. Almost as super as me.'],
  ];
  // About the game in the middle, by its id
  const ABOUT = {
    spel: [['Deze kast is nog niet af. Of wel. Dat bepaal jij.', 'This machine is not finished. Or it is. That is up to you.'], ['Ik heb een game gemaakt met één knop. Hij doet niks. Mijn moeder was trots.', 'I made a game with one button. It does nothing. My mum was proud.'], ['Dat is geen kast. Dat is een tekening van een kast.', 'That is not a machine. That is a drawing of a machine.']],
    kippenschuur: [['Die kip heeft MIJ gezien.', 'That chicken saw ME.'], ['Niet rennen in die schuur. Tip.', 'Do not run in that barn. Just a tip.']],
    komeetlus: [['Zestig seconden? Ik heb er drie nodig om dood te gaan.', 'Sixty seconds? I need three to die.'], ['Lussen trekken. Net als mijn veters.', 'Drawing loops. Like my shoelaces.']],
    bungelbrigade: [['Een stad vol pudding. Ik zie het probleem niet.', 'A town full of pudding. I do not see the problem.'], ['Ik werd gered. Aan mijn been.', 'I got rescued. By my leg.']],
    gerepareerd: [['Bij mij doet hij het ook niet. Dus hij werkt.', 'It does not work for me either. So it works.'], ['Zoek de instellingen. Altijd.', 'Find the settings. Always.']],
    tantekijktniet: [['Sst. Ze kijkt.', 'Shh. She is looking.'], ['Ik heb niks gedaan, tante.', 'I did not do anything, auntie.']],
    wormpjesjournaal: [['Goedenavond. Ik ben een wormpje.', 'Good evening. I am a little worm.'], ['Eindelijk nieuws waar ik wat aan heb.', 'Finally some news I can use.']],
    lagmijnliefste: [['Mijn plan was perfect. Toen draaide iemand mij een kwartslag.', 'My plan was perfect. Then somebody turned me a quarter.'], ['Ik lag in het water, maar er zijn wel excuses aangeboden.', 'I ended up in the water, but they did apologise.'], ['Nee hoor, het ligt niet aan je wifi. Dit hoort zo.', 'No, it is not your wifi. It is supposed to do this.']],
    wiensbenen: [['Ik zei eerlijk wie hij was. Hij geloofde me niet. Beste potje ooit.', 'I told him honestly who he was. He did not believe me. Best round ever.'], ['Er ligt daar iemand te slapen met mijn gezicht. En er loopt er ook nog een rond met een snavel.', 'Somebody over there is asleep with my face. And another one is walking around with a beak.']],
    voordringen: [['Ik stond vooraan. Ik kreeg een formulier. Dat formulier was een klachtenformulier.', 'I was in front. I got a form. It was a complaints form.'], ['Ik heb verloren van een stuk karton. Het stond er heel zeker bij.', 'I lost to a piece of cardboard. It looked very confident.'], ['Loket 2 is verhuisd. Mijn oma stond er al sinds dinsdag.', 'Counter 2 has moved. My grandma had been there since Tuesday.']],
    tantetouw: [['Ik ben drie keer geparkeerd en ik heb er niets van gemerkt.', 'I got parked three times and never noticed.'], ['Zwaar, wiebelig en beledigd. Net mijn oom op een verjaardag.', 'Heavy, wobbly and offended. Just like my uncle at a birthday party.'], ['Remmen is ook maar trekken, maar dan de andere kant op.', 'Braking is just pulling, but the other way.']],
    destekker: [['Ik hield iemand twee minuten vast. Het was de verkeerde broodrooster.', 'I held on to somebody for two minutes. It was the wrong toaster.'], ['Iemand liet mij los. Niemand zegt wie. Ik kijk nu naar iedereen.', 'Somebody dropped me. Nobody says who. I am looking at everybody now.']],
    lichtkomtlater: [['Ik riep "kijk uit!" en vier tellen later was hij het met me eens.', 'I shouted "look out!" and four seconds later he agreed with me.'], ['Ik ben de vuurtoren én het bootje. Ze hebben niets aan elkaar.', 'I am the lighthouse and the boat. They are no use to each other.'], ['Die meeuw zit op het hoofd van de beste. Bij mij kijkt hij alleen.', 'That seagull sits on the head of the best. At me it only stares.']],
    nogeenwormpje: [['Nog eentje. Dan ga ik echt.', 'One more. Then I am really leaving.'], ['Ik heb er vierduizend. Ze heten allemaal Kees.', 'I have four thousand. They are all called Kees.'], ['Mijn vinger is moe. Ik neem de andere.', 'My finger is tired. I will use the other one.']],
    liftliedje: [['Ik moest naar de tweede. Dat was dinsdag.', 'I needed the second floor. That was Tuesday.'], ['Niet omhoog kijken. Hij keert.', 'Do not look up. He is turning.']],
    vouwdezee: [['Ik heb de zee drie keer dubbelgevouwen. Mijn hoeslaken lukt nog steeds niet.', 'I folded the sea in three. I still cannot do my fitted sheet.'], ['Niet spetteren bij die kast. Hij schreeuwt dan.', 'No splashing near that machine. It screams.']],
    vijfuur: [['Ik keek één keer op de klok en het werd vroeger.', 'I looked at the clock once and it got earlier.'], ['Die hond is de enige met een goede maandag.', 'That dog is the only one having a good Monday.']],
    wrokduif: [['Ik tikte op de kabouter. Nu praat ze ook niet meer met mij.', 'I tapped the gnome. Now she is not talking to me either.'], ['Ze heeft mijn post gelezen. Ze had wel gelijk.', 'She read my post. She did have a point, though.']],
    inaanbouw: [['Ik sta vast vooraan. Met z\'n tweeën.', 'I am first in line already. The two of us.'], ['Samen spelen? Ik neem mezelf mee.', 'Playing together? I will bring myself.']],
    puntkomma: [['Ik mis er altijd eentje;', 'I always miss one;'], ['Regel 40. Het is altijd regel 40.', 'Line 40. It is always line 40.']],
  };
  const TALKS = [
    [[0, 'Speel jij of kijk jij?', 'Are you playing or watching?'], [1, 'Ik sta in de weg.', 'I am in the way.'], [0, 'Dat doe je goed.', 'You are good at it.']],
    [[0, 'Welke is de beste?', 'Which one is the best?'], [1, 'Die met de drie vraagtekens.', 'The one with the three question marks.'], [0, 'Die is er nog niet.', 'That one is not out yet.'], [1, 'Precies. Nul bugs.', 'Exactly. Zero bugs.']],
    [[0, 'Ik ben wereldkampioen.', 'I am the world champion.'], [1, 'Waarin?', 'At what?'], [0, 'Dat zoek ik nog uit.', 'Still figuring that out.']],
    [[0, 'Heb jij een muntje?', 'Do you have a coin?'], [1, 'Er is geen gleuf.', 'There is no slot.'], [0, 'Heb jij een gleuf?', 'Do you have a slot?']],
  ];

  // ---------- the floor ----------
  const floor = document.createElement('div');
  floor.className = 'arcade-floor';
  floor.setAttribute('aria-hidden', 'true'); // only decoration
  row.after(floor);
  // The list of games is in front of the people, and what they say is in front of the list
  const air = document.createElement('div');
  air.className = 'arcade-floor arcade-words';
  air.setAttribute('aria-hidden', 'true');
  floor.after(air);

  const own = Avatar.saved() ? Avatar.loadAll().list.map((avatar) => ({ avatar, name: avatar.name, lines: LINES })) : [];
  const PARTS = Object.keys(Avatar.PARTS);
  const set = (name, lines, label = '') => ({ avatar: { parts: Object.fromEntries(PARTS.map((part) => [part, { item: name }])), skin: Avatar.ITEMS.find((item) => item.set === name && item.part === 'head').skin }, name: label, lines });
  const guests = () => [...own, set('Super Gerit', GERIT, 'Super Gerit'), set('Boer Harm', [['Ik zoek mijn kip. Speelt hij hier?', 'I am looking for my chicken. Is it playing here?'], ['Heb je ook een spel met bieten?', 'Do you have a game with beets?']]), ...Array.from({ length: 3 }, () => ({ avatar: Koopwaar.lend(Avatar.random()), name: '', lines: LINES }))];
  let queue = [];
  const visitors = [];
  const coming = new Set();
  const same = (person) => JSON.stringify([person.name, person.avatar.parts]);
  function nextPerson() {
    if (!queue.length) queue = guests().sort(() => Math.random() - 0.5);
    const isHere = (person) => [...coming, ...visitors.map((w) => w.person)].some((one) => same(one) === same(person));
    const at = queue.findIndex((person) => !isHere(person));
    return at < 0 ? { avatar: Koopwaar.lend(Avatar.random()), name: '', lines: LINES } : queue.splice(at, 1)[0];
  }

  // Places are on the carpet: what you see begins at row.scrollLeft
  const left = () => row.scrollLeft;
  const right = () => row.scrollLeft + floor.clientWidth;
  // Where they stop: in front of the machines there is no room, except on a small screen where they have their own carpet
  const lounge = () => (isNarrow.matches || isHall() ? [left() + 60, right() - 60] : [left() + 70, left() + Math.max(200, row.offsetLeft - floor.offsetLeft - 20)]);
  const isInLounge = (w) => w.x > lounge()[0] && w.x < lounge()[1];

  const SCALE = isHall() ? window.Arcade.hallTall() / Avatar.HEIGHT : isNarrow.matches ? 0.9 : 1.15; // next to a machine they have to look like people who can play it
  const SIDE = 120;
  const TOP = 80;
  const BOTTOM = 30;
  async function add(person, from) {
    coming.add(person);
    const parts = await Avatar.layers(Avatar.clean(person.avatar)).finally(() => coming.delete(person));
    const el = document.createElement('div');
    el.className = 'visitor';
    el.innerHTML = '<canvas></canvas>';
    el.style.setProperty('--tall', `${Avatar.HEIGHT * SCALE}px`);
    const canvas = el.firstChild;
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = (Avatar.WIDTH + SIDE * 2) * SCALE * dpr;
    canvas.height = (Avatar.HEIGHT + TOP + BOTTOM) * SCALE * dpr;
    canvas.style.width = `${canvas.width / dpr}px`;
    canvas.style.bottom = `${-BOTTOM * SCALE}px`;
    if (person.name) {
      const name = document.createElement('b');
      name.textContent = person.name;
      el.append(name);
    }
    const lane = between(4, 26);
    const w = {
      el, parts, person, lane, ctx: canvas.getContext('2d'), zoom: SCALE * dpr, step: Math.random() * 6, talk: 0, act: null, pose: null, away: 0, lift: 0,
      x: from === 'left' ? left() - 130 : from === 'right' ? right() + 130 : from, dir: from === 'right' ? -1 : 1,
      speed: between(70, 110) * Avatar.walkSpeed(person.avatar), stop: 0,
    };
    w.stop = between(0.15, 0.85); // how far in the lounge he gets an idea
    el.style.zIndex = 100 - Math.round(lane);
    visitors.push(w);
    show(w);
    floor.append(el);
    return w;
  }

  function hush(w) {
    w.words?.remove();
    w.words = null;
    w.el.classList.remove('is-talking');
  }
  function say(w, line, seconds) {
    hush(w);
    const bubble = document.createElement('p');
    bubble.innerHTML = both(line);
    w.words = document.createElement('div');
    w.words.className = 'visitor';
    w.words.style.setProperty('--tall', `${Avatar.HEIGHT * SCALE}px`);
    w.words.append(bubble);
    (isNarrow.matches ? floor : air).append(w.words);
    if (isNarrow.matches) w.words.style.zIndex = 150;
    w.el.classList.add('is-talking');
    place(w);
    const half = bubble.offsetWidth / 2 + 8;
    const x = w.x - left();
    bubble.style.translate = `calc(-50% + ${Math.round(Math.max(half - x, 0) + Math.min(floor.clientWidth - half - x, 0))}px) 0`;
    w.talk = seconds;
  }

  function show(w) {
    const { ctx } = w;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.scale(w.zoom, w.zoom);
    ctx.translate(SIDE + Avatar.WIDTH / 2, TOP);
    ctx.scale(w.dir, 1);
    ctx.translate(-Avatar.WIDTH / 2, 0);
    Avatar.paint(ctx, w.parts, w.pose || {});
    place(w);
  }
  function place(w) {
    w.el.style.transform = `translate(${(w.x - left()).toFixed(1)}px, ${(-w.lane - w.lift).toFixed(1)}px)`;
    if (w.words) w.words.style.transform = w.el.style.transform;
  }

  // ---------- what they do. Generators: yield gives the seconds since the last frame ----------
  const move = (w, kind, t) => Avatar.move(w.person.avatar, kind, t);
  const special = (kind, id, t) => Avatar.MOVES[kind].find((one) => one.id === id).pose(t);
  function* during(seconds, draw) {
    for (let time = 0; time < seconds; time += yield) draw(time / seconds, time);
  }
  function* idle(w, seconds) {
    yield* during(seconds, (t, time) => { w.pose = move(w, 'idle', time / 2.6); });
  }
  function* saying(w, line, isClicked) {
    say(w, line, 2.8);
    if (isClicked) yield* during(0.8, (t) => { w.pose = { ...move(w, 'jump', t), y: -150 * t * (1 - t) }; });
    yield* idle(w, isClicked ? 2 : 2.8);
  }
  const current = () => row.querySelector('.machine[aria-current]')?.id;

  const ACTS = {
    // Looks at the machine in the middle
    * kijken(w) {
      w.dir = 1;
      yield* idle(w, 0.8);
      yield* saying(w, pick(ABOUT[current()] || LINES));
    },
    * dans(w) {
      yield* during(3.2, (t, time) => { w.pose = special('idle', 'dansen', time * 0.9); });
      yield* saying(w, ['Dit tapijt vraagt erom.', 'This carpet is asking for it.']);
    },
    // Plays a machine that is not there
    * spelen(w) {
      say(w, ['Pew. Pew pew.', 'Pew. Pew pew.'], 2.6);
      yield* during(2.8, (t, time) => { w.pose = { rightArm: -72 + Math.sin(time * 19) * 8, leftArm: -66 + Math.sin(time * 13) * 14, head: Math.sin(time * 5) * 6, body: Math.sin(time * 4) * 4 }; });
      yield* during(1, (t) => { w.pose = special('win', 'juichen', t * 2); });
      yield* saying(w, pick([['Gewonnen! Zonder kast.', 'I won! Without a machine.'], ['Game over. Er was geen game.', 'Game over. There was no game.']]));
    },
    // Is the carpet lava?
    * lava(w) {
      yield* saying(w, ['De paarse stukken zijn lava.', 'The purple bits are lava.']);
      const from = w.x;
      const way = w.x > (lounge()[0] + lounge()[1]) / 2 ? -1 : 1;
      w.dir = way;
      for (let hop = 0; hop < 3; hop++) {
        yield* during(0.55, (t) => {
          w.x = from + way * 42 * (hop + t);
          w.pose = { ...move(w, 'jump', t), y: -190 * t * (1 - t) };
        });
        w.x = from + way * 42 * (hop + 1);
        yield* idle(w, 0.4);
      }
      yield* saying(w, ['Alles is paars. Ik ben dood.', 'Everything is purple. I am dead.']);
      yield* during(1.8, (t, time) => { w.pose = special('death', 'omvallen', Math.min(1, time / 0.8)); });
    },
  };
  function* talking(a, b) {
    const side = a.x < b.x ? -1 : 1;
    a.dir = -side;
    b.dir = side;
    for (const [who, nl, en] of pick(TALKS)) {
      const [one, other] = who ? [b, a] : [a, b];
      other.talk = 0;
      say(one, [nl, en], 2.3);
      yield* idle(a, 2.4);
    }
    b.isDone = true;
  }
  function* listening(b) {
    b.isDone = false;
    for (let time = 0; !b.isDone && time < 14; time += yield) b.pose = move(b, 'idle', time / 2.6);
  }
  const kinds = Object.keys(ACTS);
  let wanted = null;
  let player = null; // js/speelhalspeler.js

  function walk(w, dt) {
    w.x += w.dir * w.speed * dt;
    w.step += dt * w.speed * 0.08;
    w.pose = move(w, 'walk', w.step / (Math.PI * 2));
  }
  function update(w, dt) {
    w.talk -= dt;
    if (w.talk <= 0) hush(w);
    if (w.act) {
      if (w.act.next(dt).done) {
        w.act = null;
        w.way = w.way || w.dir;
        w.dir = w.way;
      }
      return;
    }
    w.way = w.dir;
    walk(w, dt);
    if (!isInLounge(w)) return;
    const [from, to] = lounge();
    if (wanted || (w.stop && (w.x - (from + (to - from) * w.stop)) * w.dir > 0)) {
      w.act = ACTS[wanted || pick(kinds)](w);
      w.stop = 0;
      wanted = null;
      return;
    }
    const other = visitors.find((one) => one !== w && !one.act && !one.away && isInLounge(one) && Math.abs(one.x - w.x) < 190 && Math.abs(one.x - w.x) > 100 && w.met !== one && one.met !== w);
    if (!other) return;
    w.met = other;
    other.met = w;
    if (Math.random() < 0.5) return;
    other.act = listening(other);
    w.act = talking(w, other);
  }

  window.mieles.speelhal = (kind) => {
    unlock('console');
    if (![...kinds, 'speler'].includes(kind)) return [...kinds, 'speler'].join(', ');
    if (isCalm) return '🧘';
    if (kind === 'speler') player?.start();
    else wanted = kind;
    return '🕹️';
  };

  try {
    // Somebody is there already
    await add(nextPerson(), lounge()[0] + (lounge()[1] - lounge()[0]) * between(0.2, 0.7));
  } catch {
    window.Arcade.hall(false);
    return; // no images, no visitors
  }
  row.addEventListener('scroll', () => visitors.forEach(place), { passive: true });
  // They walk in front of the machines, so a button behind somebody is more important than what he has to say
  let down = 0;
  room.addEventListener('pointerdown', (event) => { down = event.clientX; }, true);
  room.addEventListener('click', (event) => {
    if (event.target.closest('a, button, .player-panel') || Math.abs(event.clientX - down) > 6) return;
    const box = floor.getBoundingClientRect();
    const x = event.clientX - box.left + left();
    const up = box.bottom - event.clientY;
    const w = visitors.find((one) => Math.abs(one.x - x) < 45 * SCALE && up > one.lane && up < one.lane + 40 + 250 * SCALE);
    if (!w) return;
    event.stopPropagation();
    if (!w.act && !isCalm) w.act = saying(w, pick(w.person.lines), true);
  }, true);
  if (isCalm) return; // he stays there

  // Another machine comes to the middle: sometimes somebody has something to say about it
  let before = current();
  new MutationObserver(() => {
    const now = current();
    if (!now || now === before) return;
    before = now;
    const w = pick(visitors.filter((one) => !one.act && !one.away && isInLounge(one)));
    if (w && Math.random() < 0.35) w.act = ACTS.kijken(w);
  }).observe(row, { subtree: true, attributes: true, attributeFilter: ['aria-current'] });

  player = window.SpeelhalSpeler?.({ room, row, floor, visitors, add, say, left, tall: Avatar.HEIGHT * SCALE });

  let isVisible = true;
  let isAdding = false;
  let next = 3;
  let last = 0;
  new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting;
    if (isVisible) requestAnimationFrame(frame);
  }, { rootMargin: '100px' }).observe(floor);

  function frame(now) {
    if (!isVisible || now === last) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    requestAnimationFrame(frame);
    for (let i = visitors.length - 1; i >= 0; i--) {
      const w = visitors[i];
      // The same as on the homepage: out of sight he stands still, after two seconds he is gone, and when you scroll back
      // before that he has walked on meanwhile
      const ahead = w.x + (w.act ? 0 : w.dir * w.speed * w.away);
      if (!w.isPlayer && (ahead < left() - 150 || ahead > right() + 150)) {
        w.away += dt;
        if (w.away > 2) {
          if (w.act) for (const one of visitors) one.isDone = true; // nobody waits for him
          hush(w);
          w.el.remove();
          visitors.splice(i, 1);
        }
        continue;
      }
      for (; w.away > 0; w.away -= 0.05) update(w, 0.05);
      w.away = 0;
      update(w, dt);
      show(w);
    }
    next -= dt;
    if (next < 0 && visitors.filter((w) => !w.isPlayer).length < 2 && !isAdding) {
      next = between(3, 9);
      isAdding = true;
      add(nextPerson(), pick(['left', 'left', 'right'])).catch(() => {}).finally(() => { isAdding = false; });
    }
  }
})();
