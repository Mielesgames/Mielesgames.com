// Lost property. Somebody on the street of the homepage drops something and does not notice. Who finds it takes it to the box,
// and after a while the owner comes back for it: a few minutes later, or at your next visit (localStorage).
// js/voorbijgangers.js loads this and lends its tools. In the console: mieles.verloren('kwijt') and mieles.verloren('terug').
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
  const spot = () => clamp(building.getBoundingClientRect().left - road.getBoundingClientRect().left - 110, 66, width() - 66);
  function show() {
    if (!box && !list.length) return;
    box ??= put('', 'set-prop kwijt-bak');
    box.innerHTML = `<div class="kwijt-inhoud">${list.slice(-3).map(({ id }) => `<span style="width: ${THINGS[id].size * 0.62}px">${THINGS[id].art}</span>`).join('')}</div><p>${both(['Verloren voorwerpen', 'Lost property'])}</p>`;
    box.style.transform = `translate(${spot()}px, -10px) translate(-50%, 0) scale(${size() / 0.75})`;
  }
  function hold(w, el, up = 0) {
    el.style.transform = `translate(${w.x + w.dir * 60 * size()}px, ${-w.lane - (118 + up) * size()}px) translate(-50%, 0)`;
  }
  function* tell(w, text, seconds = 2.2) {
    say(w, text, seconds);
    yield* idle(w, seconds + 0.1);
  }

  // ---------- losing, finding, and coming back ----------
  function* lose(w, id = pick(Object.keys(THINGS))) {
    const trace = window.Toneel.found(`kwijt-${id}`, clamp(w.x - w.dir * 30, 80, width() - 80));
    trace.known.add(w);
    trace.lost = { id, avatar: w.person.avatar };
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
      const now = Date.now();
      list = [...list, { id, avatar, at: now, back: now + mix(...BACK, Math.random() ** 2) * 60000 }].slice(-MOST);
      save();
      show();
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
        box.style.rotate = `${snap(time, 0.1) * 3}deg`;
      });
      box.style.rotate = '';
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
      if (box) box.style.rotate = '';
    }
  }
  let isComing = false;
  function comeBack(one) {
    isComing = true;
    add({ avatar: Avatar.clean(one.avatar), lines: [['Ik ben nooit iets kwijt. Bijna nooit.', 'I never lose anything. Hardly ever.']], role: 'zoekt' }, pick(['left', 'right']))
      .then((w) => { begin(w, fetch(w, one)); }).catch(() => {}).finally(() => { setTimeout(() => { isComing = false; }, 30000); });
  }

  show();
  window.addEventListener('resize', show);
  window.mieles.verloren = (kind) => {
    unlock('console');
    if (isCalm) return '🧘';
    if (kind === 'terug' && list.length) {
      window.Wereld?.center();
      comeBack(list[0]);
      return '🔍';
    }
    if (kind !== 'kwijt') return list.length ? 'kwijt, terug' : 'kwijt';
    window.Wereld?.center();
    add({ avatar: Avatar.random(), lines: [['Hoi.', 'Hi.']], role: 'kwijt' }, width() * 0.45).then((w) => { begin(w, lose(w)); }).catch(() => {});
    return '⌚';
  };

  let next = performance.now() + 15000;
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
