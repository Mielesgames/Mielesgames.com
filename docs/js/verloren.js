// Lost property. Somebody on the street of the homepage drops something and does not notice. Who finds it takes it to the box,
// and after a while the owner comes back for it: a few minutes later, or at your next visit (localStorage).
// You can find something too, and earn Miebux (js/miebux.js): click it, or pick it up as player 1 (js/speler.js) and carry it to
// the box. Now and then something hangs in one of the two bushes, in front of the tree at the fence and next to the car.
// js/voorbijgangers.js loads this and lends its tools. In the console: mieles.verloren('kwijt'), 'terug' and 'bosje'.
window.Verloren = function ({ building, road, walkers, add, say, size, begin, during, idle, walkTo, snap, put, clamp, mix, pick, width, isCalm, isStage, isOrdinary, canStop }) {
  const { read, write, unlock, both } = window.Eggs;
  const KEY = 'verloren';
  const MOST = 4;
  const BACK = [1.5, 25]; // minutes
  const line = (inner, box) => `<svg viewBox="${box}"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>`;
  const THINGS = {
    horloge: { size: 46, art: line('<path fill="#7a4a22" d="M20 2h20l2 18H18zM18 52h24l-2 20H20z"/><circle cx="30" cy="36" r="21" fill="#f4c95d"/><circle cx="30" cy="36" r="14" fill="#fff"/><path fill="none" d="M30 27v9l7 4"/>', '0 0 60 74'), name: ['een horloge', 'a watch'], mine: ['MIJN HORLOGE!', 'MY WATCH!'], after: [['Hij staat stil. Dus ik ben op tijd.', 'It has stopped. So I am on time.'], ['Zo laat al?! Ik kom vier dagen te laat!', 'Is it that late?! I am four days late!']] },
    paraplu: { size: 74, art: line('<path fill="none" d="M46 40v34q0 9 9 9t9-9"/><path fill="#e0532b" d="M4 42Q8 6 46 6t42 36q-10-9-21 0-10-9-21 0-11-9-21 0-11-9-21 0z"/>', '0 0 92 88'), name: ['een paraplu', 'an umbrella'], mine: ['Mijn paraplu!', 'My umbrella!'], after: [['Nu nog regen.', 'Now I only need rain.'], ['Ik ben al drie buien nat geworden.', 'I got soaked three times.']] },
    want: { size: 44, art: line('<path fill="#5b7fc0" d="M14 58V26Q14 6 30 6t16 20v32z"/><path fill="#5b7fc0" d="M46 40q12-12 14-2 0 10-14 16z"/><path fill="#fff" d="M10 56h40v12H10z"/>', '0 0 66 74'), name: ['een want', 'a mitten'], mine: ['Mijn linkerwant!', 'My left mitten!'], after: [['Nu ben ik de rechter kwijt.', 'Now I have lost the right one.'], ['Hij is warm. Wie heeft hem aangehad?', 'It is warm. Who has been wearing it?']] },
    gebit: { size: 50, art: line('<path fill="#ff8f9f" d="M6 20Q34-6 62 20l-4 12H10zM10 36h48l4 10Q34 70 6 46z"/><path fill="#fff" d="M12 24h44v9H12zM12 36h44v9H12z"/><path stroke-width="2" d="M23 24v21M34 24v21M45 24v21"/>', '0 0 68 64'), name: ['een kunstgebit', 'a set of false teeth'], mine: ['MMN GBT!', 'MH TEEF!'], after: [['Zo. Nu versta je me weer.', 'There. Now you can understand me.'], ['Wie heeft hiermee een appel gegeten?', 'Who ate an apple with these?']] },
    knuffel: { size: 54, art: line('<circle cx="18" cy="14" r="10" fill="#b5763d"/><circle cx="52" cy="14" r="10" fill="#b5763d"/><ellipse cx="35" cy="60" rx="22" ry="18" fill="#b5763d"/><circle cx="35" cy="28" r="22" fill="#b5763d"/><ellipse cx="35" cy="35" rx="10" ry="7" fill="#f0d3a4"/><path d="M26 22v3M44 22v3"/>', '0 0 70 82'), name: ['een knuffelbeer', 'a teddy bear'], mine: ['MENEER BEER!', 'MISTER BEAR!'], after: [['Eh. Van mijn neefje.', 'Er. It is my nephew\'s.'], ['Hij heeft me gemist. Dat zie je.', 'He missed me. You can tell.']] },
  };
  for (const [id, { art, size: wide, name }] of Object.entries(THINGS)) window.Toneel?.add({ art: { [`kwijt-${id}`]: art }, things: { [`kwijt-${id}`]: { art: `kwijt-${id}`, size: wide, name } } });
  const nameOf = (id) => THINGS[id].name.map((text) => text.replace(/^(een|an?) /, ''));

  // ---------- the box ----------
  let list = read(KEY, []).filter((one) => THINGS[one.id]); // { id, avatar, at, back }
  const save = () => write(KEY, list);
  let box = null;
  let carried = null; // what player 1 has in his hand: { id, avatar, el }
  const spot = () => clamp(building.getBoundingClientRect().left - road.getBoundingClientRect().left - 110, 66, width() - 66);
  function show() {
    if (!box && !list.length && !carried) return;
    box ??= put('', 'set-prop kwijt-bak');
    box.innerHTML = `<div class="kwijt-inhoud">${list.slice(-3).map(({ id }) => `<span style="width: ${THINGS[id].size * 0.62}px">${THINGS[id].art}</span>`).join('')}</div><p>${both(['Verloren voorwerpen', 'Lost property'])}</p>`;
    box.style.transform = `translate(${spot()}px, -10px) translate(-50%, 0) scale(${size() / 0.75}) rotate(var(--turn, 0deg))`;
    box.classList.toggle('is-goal', Boolean(carried));
  }
  function hold(w, el, up = 0) {
    el.style.transform = `translate(${w.x + w.dir * 60 * size()}px, ${-w.lane - (118 + up) * size()}px) translate(-50%, 0)`;
  }
  function* tell(w, text, seconds = 2.2) {
    say(w, text, seconds);
    yield* idle(w, seconds + 0.1);
  }

  const toBox = (id, avatar) => {
    const now = Date.now();
    list = [...list, { id, avatar, at: now, back: now + mix(...BACK, Math.random() ** 2) * 60000 }].slice(-MOST);
    save();
    show();
  };
  // On the street, for whoever finds it
  function lay(id, x, avatar) {
    const trace = window.Toneel.found(`kwijt-${id}`, clamp(x, window.Wereld ? window.Wereld.edges().left + 80 : 80, (window.Wereld?.edges().right ?? width()) - 80));
    trace.lost = { id, avatar };
    const { el } = trace.prop;
    el.classList.add('kwijt-ligt');
    el.addEventListener('click', (event) => {
      if (trace.isBusy) return; // somebody is picking it up
      trace.isBusy = true;
      const { clientX, clientY } = event;
      const { x: from } = trace;
      window.Sporen.take(trace);
      el.remove();
      rescue(trace.lost, from, 20, { x: clientX, y: clientY });
    });
    return trace;
  }

  // ---------- the visitor finds something ----------
  const PAY = { click: 10, walk: 15 };
  // From there into the box, through the air
  function fly({ id, avatar }, from, up, done) {
    const el = put(THINGS[id].art, 'set-prop');
    el.style.width = `${THINGS[id].size * size()}px`;
    const at = (x, y, turn) => `translate(${x}px, ${-y}px) translate(-50%, 0) rotate(${turn}deg)`;
    const to = spot();
    const end = () => { el.remove(); toBox(id, avatar); done?.(); };
    if (isCalm) return end();
    const top = Math.max(up, 40) + 90;
    el.animate([{ transform: at(from, up, 0) }, { transform: at((from + to) / 2, top, 180) }, { transform: at(to, 40, 360) }], { duration: clamp(Math.abs(to - from) * 1.2, 600, 1500) }).onfinish = end;
  }
  function rescue(lost, from, up, at) {
    window.Miebux?.earn('vinden', PAY.click, at);
    fly(lost, from, up);
  }

  const BUSH = '<svg viewBox="0 0 130 84"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="#3f8f45" d="M18 80C-4 72 2 44 22 46 14 20 44 8 58 22c10-18 42-14 40 10 26-4 40 26 14 48z"/><path fill="none" stroke="#7cc46a" d="M34 52l8-8M66 34l6-8M88 56l8-7M54 68l7-6"/></g></svg>';
  const EMPTY = [['Ritsel. Alleen blaadjes.', 'Rustle. Only leaves.'], ['Hier woont een egel. Zijn post ligt er ook.', 'A hedgehog lives here. So does his mail.'], ['Een half broodje. Dat laat ik liggen.', 'Half a sandwich. I am leaving that.'], ['Prik. Au. Niks.', 'Prickle. Ow. Nothing.']];
  const bushes = !window.Wereld ? [] : [-258, 245].map((at) => {
    const el = put(`<button type="button" tabindex="-1"><span></span>${BUSH}</button>`, 'kwijt-bosje');
    const bush = { el, at, x: 0, lost: null };
    el.firstChild.addEventListener('click', (event) => {
      rustle(bush);
      const { lost } = bush;
      if (!lost) return;
      event.preventDefault(); // js/miebux.js: this pays more than looking at something
      hide(bush, null);
      rescue(lost, bush.x, 60, event.isTrusted ? { x: event.clientX, y: event.clientY } : el);
    });
    return bush;
  });
  function hide(bush, id) {
    bush.lost = id ? { id, avatar: Avatar.random() } : null;
    const span = bush.el.querySelector('span');
    span.innerHTML = id ? THINGS[id].art : '';
    if (id) span.style.width = `${THINGS[id].size * 0.8}px`;
  }
  function rustle({ el }) {
    el.classList.remove('is-rustling');
    void el.offsetWidth; // so it starts again
    el.classList.add('is-rustling');
  }
  function plant() {
    for (const bush of bushes) {
      const pixel = (window.Wereld.edges().right - width()) / 452; // as in js/wereld.js
      bush.x = bush.at * pixel + (bush.at > 0 ? width() : 0);
      bush.el.style.transform = `translate(${bush.x}px, -52px) translate(-50%, 0) scale(${size() / 0.75})`;
    }
  }
  function grow() { // now and then there is something in it
    if (bushes.some(({ lost }) => lost) || Math.random() > 0.35) return;
    if (bushes.length) hide(pick(bushes), pick(Object.keys(THINGS)));
  }

  // Player 1. True: he did something with it
  const near = (x, w, far) => Math.abs(x - w.x) < far;
  const lying = (w) => window.Sporen?.list.find((one) => one.lost && !one.isBusy && near(one.x, w, 56));
  function take(w, { id, avatar }) {
    const el = put(THINGS[id].art, 'set-prop');
    el.style.width = `${THINGS[id].size * size()}px`;
    carried = { id, avatar, el };
    show();
    const [nl, en] = THINGS[id].name;
    const isRight = spot() > w.x;
    say(w, [`${nl[0].toUpperCase()}${nl.slice(1)}! Dat hoort in de bak, daar ${isRight ? 'rechts' : 'links'}.`, `${en[0].toUpperCase()}${en.slice(1)}! That belongs in the box, over on the ${isRight ? 'right' : 'left'}.`], 3.2);
  }
  function use(w) {
    if (carried) {
      if (!near(spot(), w, 100)) return false;
      const { id, avatar, el } = carried;
      el.remove();
      carried = null;
      show();
      const paid = window.Miebux?.earn('vinden', PAY.walk, box);
      fly({ id, avatar }, w.x + w.dir * 60 * size(), w.lane + 118 * size());
      say(w, paid ? pick([['Goede daad. En nog betaald ook.', 'A good deed. And I got paid too.'], ['Eerlijk gevonden, eerlijk teruggebracht.', 'Found it, brought it back.']]) : ['Dit deed ik voor niks. Voelt ook goed.', 'I did this one for free. Feels good too.'], 2.6);
      return true;
    }
    const trace = lying(w);
    if (trace) {
      trace.isBusy = true;
      trace.prop.el.style.display = 'none';
      window.Sporen.take(trace);
      take(w, trace.lost);
      return true;
    }
    const bush = bushes.find(({ x }) => near(x, w, 56));
    if (!bush) return false;
    rustle(bush);
    const { lost } = bush;
    hide(bush, null);
    if (lost) take(w, lost);
    else {
      window.Miebux?.touch(bush.el, 'straat');
      say(w, pick(EMPTY), 2.2);
    }
    return true;
  }
  let hinted = null;
  // Every frame while he plays. isInside: he is in a building
  function carry(w, isInside = false) {
    if (carried) {
      carried.el.style.display = isInside ? 'none' : '';
      if (isInside) return;
      w.pose = { ...w.pose, rightArm: -78 };
      hold(w, carried.el, w.lift / size() - (w.low || 0) * 70); // js/bukken.js
    }
    if (isInside || w.talk > 0) return;
    const now = carried ? near(spot(), w, 100) && carried : lying(w) || bushes.find(({ x, lost }) => lost && near(x, w, 56)) || null;
    if (now && now !== hinted) say(w, carried ? ['In de bak ermee. Druk op E.', 'Into the box. Press E.'] : ['Daar ligt iets. Druk op E.', 'There is something there. Press E.'], 2.4);
    hinted = now || null;
  }
  function letGo(w) { // he stops playing: it stays on the street
    if (!carried) return;
    const { id, avatar, el } = carried;
    el.remove();
    carried = null;
    show();
    lay(id, w.x + w.dir * 40, avatar);
  }

  // ---------- losing, finding, and coming back ----------
  function* lose(w, id = pick(Object.keys(THINGS))) {
    const trace = lay(id, clamp(w.x - w.dir * 30, 80, width() - 80), w.person.avatar);
    trace.known.add(w);
    yield* during(1.6, (t, time) => { w.x = clamp(w.x + w.dir * 0.9, 45, width() - 45); w.pose = Avatar.move(w.person.avatar, 'walk', time * 1.2); }); // he walks on, and notices nothing
    yield* tell(w, pick([['Fijn. Zo licht voel ik me vandaag.', 'Lovely. I feel so light today.'], ['Heb ik alles? Ja. Ik heb alles.', 'Do I have everything? Yes. Everything.']]));
  }
  function* bring(w, trace) {
    const { dir } = w;
    const { id, avatar } = trace.lost;
    trace.isBusy = true;
    let el = null;
    try {
      yield* walkTo(w, trace.x - w.dir * 50 * size());
      yield* tell(w, ['Hé. Iemand is iets kwijt.', 'Hey. Somebody lost something.'], 1.8);
      yield* during(0.5, (t) => { w.pose = { body: 38 * t, rightArm: -58 * t }; });
      el = put(THINGS[id].art, 'set-prop');
      el.style.width = `${THINGS[id].size * size()}px`;
      trace.prop.el.style.display = 'none';
      window.Sporen.take(trace);
      const act = (function* () {
        const [nl, en] = THINGS[id].name;
        yield* tell(w, [`${nl[0].toUpperCase()}${nl.slice(1)}. Dat hoort in de bak.`, `${en[0].toUpperCase()}${en.slice(1)}. That belongs in the box.`]);
        yield* walkTo(w, spot() + (w.x < spot() ? -1 : 1) * 74 * size(), 130);
        w.dir = Math.sign(spot() - w.x) || 1;
        if (!box) yield* tell(w, ['Er is geen bak. Dan begin ik er een.', 'There is no box. Then I will start one.']);
      })();
      let dt = 0;
      while (!act.next(dt).done) {
        w.pose = { ...w.pose, rightArm: -78 };
        hold(w, el);
        dt = yield;
      }
      const from = w.x + w.dir * 60 * size();
      yield* during(0.6, (t) => {
        w.pose = { rightArm: -78 - 40 * Math.sin(t * Math.PI) };
        el.style.transform = `translate(${mix(from, spot(), t)}px, ${-mix(w.lane + 118 * size(), 40, t) - 50 * 4 * t * (1 - t)}px) translate(-50%, 0) rotate(${200 * t}deg)`;
      });
      toBox(id, avatar);
      yield* tell(w, pick([['Zo. Komt vast iemand voor terug.', 'There. Somebody will come back for it.'], ['Goede daad van vandaag: klaar.', 'Good deed for today: done.']]));
    } finally {
      el?.remove();
      trace.isBusy = false;
      w.dir = dir;
    }
  }
  function* fetch(w, one) {
    const thing = THINGS[one.id];
    let el = null;
    try {
      const x = spot();
      yield* walkTo(w, x + (w.x < x ? -1 : 1) * 70 * size(), 130);
      w.dir = Math.sign(x - w.x) || 1;
      const [nl, en] = nameOf(one.id);
      yield* tell(w, one.id === 'gebit' ? ['Hff iemmnd mn gbt gzien?', 'Hff ennybuddy sheen mh teef?'] : [`Heeft iemand mijn ${nl} gezien?`, `Has anybody seen my ${en}?`], 2.4);
      yield* during(1.8, (t, time) => {
        w.pose = { body: 36, head: 10, rightArm: -60 + snap(time, 0.12) * 16, leftArm: -52 + snap(time, 0.12, 1) * 16 };
        box.style.setProperty('--turn', `${snap(time, 0.1) * 3}deg`);
      });
      box.style.removeProperty('--turn');
      const wrong = pick(Object.keys(THINGS).filter((id) => id !== one.id));
      el = put(THINGS[wrong].art, 'set-prop');
      el.style.width = `${THINGS[wrong].size * size()}px`;
      const show2 = function* (text, seconds, up) {
        say(w, text, seconds);
        yield* during(seconds + 0.1, () => { w.pose = { rightArm: up ? -160 : -84 }; hold(w, el, up); });
      };
      if (Math.random() < 0.5 && list.some(({ id }) => id === wrong)) yield* show2(['Deze is ook mooi. Nee. Eerlijk blijven.', 'This one is nice too. No. Be honest.'], 2.2, 0);
      el.innerHTML = thing.art;
      el.style.width = `${thing.size * size()}px`;
      list = list.filter((other) => other !== one);
      save();
      show();
      yield* show2(thing.mine, 1.8, 80);
      const hours = Math.floor((Date.now() - one.at) / 3600000);
      yield* show2(hours > 1 && Math.random() < 0.6 ? [`Ik heb ${hours} uur gezocht!`, `I searched for ${hours} hours!`] : pick(thing.after), 2.6, 0);
    } finally {
      el?.remove();
      box?.style.removeProperty('--turn');
    }
  }
  let isComing = false;
  function comeBack(one) {
    isComing = true;
    add({ avatar: Avatar.clean(one.avatar), lines: [['Ik ben nooit iets kwijt. Bijna nooit.', 'I never lose anything. Hardly ever.']], role: 'zoekt' }, pick(['left', 'right']))
      .then((w) => { begin(w, fetch(w, one)); }).catch(() => {}).finally(() => { setTimeout(() => { isComing = false; }, 30000); });
  }

  show();
  plant();
  grow();
  setInterval(() => { if (!document.hidden) grow(); }, 240000);
  window.addEventListener('resize', () => { show(); plant(); });
  window.mieles.verloren = (kind) => {
    unlock('console');
    if (kind === 'bosje' && bushes.length) {
      const bush = bushes.find(({ lost }) => lost) || pick(bushes);
      if (!bush.lost) hide(bush, pick(Object.keys(THINGS)));
      window.Wereld.look(bush.x, true);
      return '🌳';
    }
    if (isCalm) return '🧘';
    if (kind === 'terug' && list.length) {
      window.Wereld?.center();
      comeBack(list[0]);
      return '🔍';
    }
    if (kind !== 'kwijt') return list.length ? 'kwijt, terug, bosje' : 'kwijt, bosje';
    window.Wereld?.center();
    add({ avatar: Avatar.random(), lines: [['Hoi.', 'Hi.']], role: 'kwijt' }, width() * 0.45).then((w) => { begin(w, lose(w)); }).catch(() => {});
    return '⌚';
  };

  let next = performance.now() + 15000;
  window.Verloren.now = { use, carry, letGo };
  return {
    lose,
    // Every frame, for everybody who is not busy. True: he does something now
    move(w) {
      const now = performance.now();
      if (now > next && !isCalm) {
        next = now + 4000;
        const one = !isComing && !isStage() && walkers.filter((other) => other.act).length < 2 && list.find(({ back }) => Date.now() > back);
        if (one) comeBack(one);
      }
      if (!isOrdinary(w) || w.isShy || w.isSure || w.plot || w.person.isAsked || w.person.role === 'kwijt') return false;
      const trace = window.Sporen?.list.find((one) => one.lost && !one.isBusy && !one.known.has(w) && now - one.since > 7000 && (one.x - w.x) * w.dir > 40 && (one.x - w.x) * w.dir < 190);
      if (!trace || !canStop(w)) return false;
      trace.known.add(w);
      begin(w, bring(w, trace));
      return true;
    },
  };
};
