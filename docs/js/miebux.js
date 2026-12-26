// Miebux, the money of the site. Not real money: you cannot buy it, only earn it.
//
//   Achievements          once each, never twice, also not after starting over on /prestaties
//   Stamp card            one stamp a day. Skip a day and you lose nothing
//   Looking around        clicking things on the homepage
//   Walking around        as player 1 (js/speler.js): coins, talking, using things
//   Lost property         js/verloren.js
//   Games                 while you really play: a game has <script src="js/miebux.js" data-game defer></script>
//
// All but the first two have a maximum per day (CAPS), so nobody has to click all day. js/eggs.js loads this file on every
// page that is not a game. With an account it is the same on every device: each device only writes down what it earned and
// spent itself (in and out), and server/src/miebux.js puts them together. What things cost: PRICES, and js/koopwaar.js for the
// shop. What you bought there is in the purse with what you paid for it ({id: price}), so buying it on two devices costs it once.
window.Miebux = (function () {
  const NAME = 'Miebux';
  const KEY = 'miebux';
  const DEVICE = 'miebux-apparaat';
  const OWNER = 'miebux-van'; // the account these belong to
  const PRIZE = { alles: 200, welkom: 100 }; // for an achievement
  const PRIZES = 20; // the other achievements
  const STAMPS = [10, 15, 20, 25, 30, 35, 60]; // a full card, and then a new one
  const CAPS = { kijken: 20, spelen: 30, straat: 30, vinden: 45 };
  const PRICES = { draw: 100, copy: 40, copies: 200 }; // js/tekenen.js: drawing a part, a drawn part of somebody else, and the most for one avatar
  const AGAIN = 60000; // the same thing pays once in this many milliseconds
  const DAY = 86400000;
  const isGame = document.currentScript?.dataset.game !== undefined;
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const local = location.hostname === 'localhost' && new URLSearchParams(location.search).get('server'); // for a test
  const SERVER = local ? local.replace(/^ws/, 'http') : 'https://mielesgames.mielesgames.workers.dev';

  const both = ([nl, en]) => `<span lang="nl">${nl}</span><span lang="en">${en}</span>`;
  const coin = '<img src="/assets/Icons/miebux.png" alt="" width="16" height="16">';

  // ---------- the purse ----------
  let memory = {}; // when there is no storage it lasts as long as this page
  function get(key) {
    try { return localStorage.getItem(key); } catch { return memory[key] ?? null; }
  }
  function set(key, value) {
    memory[key] = value;
    try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch { /* only on this page */ }
  }
  const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / DAY); // the day where you are
  function read() {
    let one;
    try { one = JSON.parse(get(KEY)); } catch { /* broken: start again */ }
    return { devices: one?.devices || {}, paid: one?.paid || [], days: one?.days || [], today: one?.today?.n ? one.today : { day: 0, n: {} }, bought: one?.bought || {} };
  }
  function device() {
    let id = get(DEVICE);
    if (!id) set(DEVICE, id = [...crypto.getRandomValues(new Uint8Array(6))].map((byte) => byte.toString(16).padStart(2, '0')).join(''));
    return id;
  }

  const most = (a = {}, b = {}) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((key) => [key, Math.max(a[key] || 0, b[key] || 0)]));
  const mostOfAll = (a, b) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((key) => [key, most(a[key], b[key])]));
  const merge = (a, b) => ({
    devices: mostOfAll(a.devices, b.devices),
    paid: [...new Set([...a.paid, ...b.paid])].sort(),
    days: [...new Set([...a.days, ...b.days])].sort((x, y) => x - y),
    today: a.today.day === b.today.day ? { day: a.today.day, n: mostOfAll(a.today.n, b.today.n) } : a.today.day > b.today.day ? a.today : b.today,
    bought: most(a.bought, b.bought),
  });

  const sum = (list) => list.reduce((total, one) => total + one, 0);
  const stamps = (count) => Math.floor(count / 7) * sum(STAMPS) + sum(STAMPS.slice(0, count % 7));
  function balance(purse = read()) {
    const { devices, paid, days, bought } = purse;
    return Math.max(0, sum(Object.values(devices).map((one) => one.in - one.out)) + sum(paid.map((id) => PRIZE[id] || PRIZES)) + stamps(days.length) - sum(Object.values(bought)));
  }
  const done = (reason, { today: { day, n } } = read()) => (day === today() ? sum(Object.values(n).map((one) => one[reason] || 0)) : 0);
  const isStamped = ({ days } = read()) => days.includes(today());

  function save(purse) {
    set(KEY, JSON.stringify(purse));
    show();
    clearTimeout(timer);
    timer = setTimeout(sync, 2500);
  }

  // ---------- earning ----------
  // Gives back how many you got: 0 when it was enough for today. at: an element, or {x, y} on the screen
  function earn(reason, amount, at) {
    const purse = read();
    const count = Math.min(amount, CAPS[reason] - done(reason, purse));
    if (count <= 0) return 0;
    const me = device();
    const mine = purse.devices[me] || { in: 0, out: 0 };
    purse.devices[me] = { ...mine, in: mine.in + count };
    if (purse.today.day !== today()) purse.today = { day: today(), n: {} };
    purse.today.n[me] = { ...purse.today.n[me], [reason]: (purse.today.n[me]?.[reason] || 0) + count };
    save(purse);
    pop(count, at);
    if (done(reason, purse) >= CAPS[reason]) window.Eggs?.toast(coin, both([NAME, NAME]), both(FULL[reason]));
    return count;
  }
  const FULL = {
    kijken: ['Genoeg gekeken voor vandaag. Morgen betalen de dingen weer.', 'Enough looking around for today. Things will pay again tomorrow.'],
    spelen: ['Genoeg verdiend met games voor vandaag. Doorspelen mag altijd.', 'You earned enough with games for today. You can always keep playing.'],
    straat: ['Genoeg gewandeld voor geld. Vanaf nu is het gewoon gezond.', 'Enough walking for money. From now on it is just healthy.'],
    vinden: ['Je vond genoeg voor vandaag. Laat ook iets kwijt voor een ander.', 'You found enough for today. Leave something lost for somebody else.'],
  };
  // False: he does not have enough
  function spend(amount) {
    const purse = read();
    if (balance(purse) < amount) return false;
    const me = device();
    const mine = purse.devices[me] || { in: 0, out: 0 };
    purse.devices[me] = { ...mine, out: mine.out + amount };
    save(purse);
    return true;
  }
  // Something in the shop. False: he does not have enough
  function buy(id, price) {
    const purse = read();
    if (Object.hasOwn(purse.bought, id)) return true;
    if (balance(purse) < price) return false;
    purse.bought = { ...purse.bought, [id]: price };
    save(purse);
    return true;
  }
  const has = (id) => Object.hasOwn(read().bought, id);
  const touched = new WeakMap();
  function touch(el, reason) {
    if (Date.now() - (touched.get(el) || 0) < AGAIN) return 0;
    touched.set(el, Date.now());
    return earn(reason, 1, el);
  }

  function pay() { // for the achievements, also those from before there were Miebux
    if (!window.Eggs || window.Eggs.preview) return;
    const purse = read();
    const got = window.Eggs.unlocked();
    const fresh = window.Eggs.ACHIEVEMENTS.map(({ id }) => id).filter((id) => got[id] && !purse.paid.includes(id));
    if (!fresh.length) return;
    const before = balance(purse);
    purse.paid = [...purse.paid, ...fresh].sort();
    save(purse);
    const count = balance(purse) - before;
    pop(count, pill);
    const old = fresh.filter((id) => Date.now() - Date.parse(got[id]) > 60000);
    const late = sum(old.map((id) => PRIZE[id] || PRIZES));
    if (old.length > 1) window.Eggs.toast(coin, both([`${late} ${NAME}!`, `${late} ${NAME}!`]), both([`Achterstallig loon voor ${old.length} prestaties.`, `Overdue pay for ${old.length} achievements.`]));
  }

  function stamp(at) {
    const purse = read();
    if (isStamped(purse)) return;
    const before = balance(purse);
    purse.days = [...purse.days, today()].sort((a, b) => a - b);
    save(purse);
    pop(balance(purse) - before, at);
  }

  // ---------- what you see ----------
  // In the pixel font a 2 looks like an 8 and a 5 like an S, so every amount has its own font
  const STYLE = `
:root{--number-font:"Trebuchet MS",Verdana,Helvetica,Arial,sans-serif}
.miebux-pop{position:fixed;z-index:100000;display:flex;align-items:center;gap:4px;translate:-50% -100%;pointer-events:none;color:#fff;font:700 21px/1 var(--number-font);text-shadow:0 2px #1d1336,2px 0 #1d1336,-2px 0 #1d1336,0 -2px #1d1336}
.miebux-pop img{width:20px;height:20px;image-rendering:pixelated}
.miebux-pill{display:flex;align-items:center;gap:8px;position:relative;flex:none;margin:0 8px 0 auto;padding:0 12px;border:0;background:none;color:#fff;font:700 19px var(--number-font);cursor:pointer}
.miebux-pill:hover{background:var(--dark-purple)}
.miebux-pill img{width:24px;height:24px;image-rendering:pixelated}
.miebux-pill.is-ready::after{content:"";position:absolute;top:12px;left:28px;width:10px;height:10px;background:#ff5a4e;box-shadow:0 0 0 2px var(--purple)}
.miebux-pill.is-new img{animation:miebux-hop .4s steps(6)}
@keyframes miebux-hop{50%{translate:0 -8px}}
.miebux-game{position:fixed;left:10px;bottom:10px;z-index:99999;display:flex;align-items:center;gap:6px;padding:6px 10px;background:rgb(18 11 36/80%);color:#fff;font:600 16px/1 monospace;pointer-events:none;opacity:0;transition:opacity .3s}
.miebux-game.is-on{opacity:1}
.miebux-game img{width:18px;height:18px;image-rendering:pixelated}
.miebux-panel{width:520px;padding-top:42px;box-sizing:border-box;font:17px/1.45 Helvetica Neue,Helvetica,Arial,sans-serif}
.miebux-panel h2{display:flex;align-items:center;gap:12px;margin:0;font:600 32px/1 var(--pixel-font)}
.miebux-panel h2 b{font:700 30px/1 var(--number-font)}
.miebux-panel h2 img{width:40px;height:40px;image-rendering:pixelated}
.miebux-panel h3{margin:22px 0 8px;font:600 20px/1.1 var(--pixel-font);color:var(--yellow)}
.miebux-panel p{margin:8px 0 0;color:#cfc6ee}
.miebux-panel a{color:var(--yellow)}
.miebux-card{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin:0;padding:8px;list-style:none;background:#f3e9cf;color:#1d1336}
.miebux-card li{display:grid;place-items:center;aspect-ratio:1;border:2px dashed #b7a67c;font:700 17px/1 var(--number-font)}
.miebux-card li.is-done{border-style:solid;border-color:#7a5cc0}
.miebux-card li.is-next{background:#fff;border-color:#ff5a4e}
.miebux-card li img{width:min(40px,80%);height:auto;image-rendering:pixelated;rotate:-12deg}
.miebux-card li:nth-child(even) img{rotate:9deg}
.miebux-stamp{margin-top:10px;padding:10px 18px 12px;border:0;background:var(--yellow);color:#000;font:600 20px/1.1 var(--pixel-font);cursor:pointer}
.miebux-stamp b{font:700 19px/1 var(--number-font)}
.miebux-list{margin:0;padding:0;list-style:none}
.miebux-list li{display:grid;grid-template-columns:1fr auto;gap:2px 12px;padding:5px 0}
.miebux-list b{font:700 17px/1.4 var(--number-font)}
.miebux-list b img{width:16px;height:16px;margin-left:6px;vertical-align:-2px;image-rendering:pixelated}
.miebux-list i{grid-column:1/-1;height:6px;background:#1d1336}
.miebux-list i::before{content:"";display:block;width:var(--part);height:100%;background:var(--yellow)}
@media (min-width:701px) and (max-width:800px){.miebux-pill{margin-right:0;padding:0 8px}.miebux-pill b{display:none}.miebux-pill.is-ready::after{left:24px}}
@media (max-width:700px){.miebux-pill{margin-right:0;padding:0 8px;font-size:18px}.miebux-panel{padding:36px 16px 20px}}`;

  function pop(amount, at) {
    if (isGame && !at) return flash();
    let { x, y } = at || {};
    if (at?.getBoundingClientRect) {
      const box = at.getBoundingClientRect();
      [x, y] = [box.left + box.width / 2, box.top + Math.min(30, box.height / 2)];
    }
    if (!Number.isFinite(x)) return;
    const el = document.createElement('div');
    el.className = 'miebux-pop';
    el.innerHTML = `+${amount} ${coin}`;
    el.style.left = `${Math.min(innerWidth - 40, Math.max(40, x))}px`;
    el.style.top = `${Math.max(70, y)}px`;
    document.body.append(el);
    if (!isCalm) el.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-34px)', opacity: 1, offset: 0.6 }, { transform: 'translateY(-46px)', opacity: 0 }], { duration: 1100, fill: 'forwards' });
    setTimeout(() => el.remove(), 1150);
  }

  let badge = null; // in a game
  let badgeTimer;
  function flash() {
    if (!badge) {
      badge = document.createElement('div');
      badge.className = 'miebux-game';
      document.body.append(badge);
      void badge.offsetWidth; // the first time it fades in as well
    }
    badge.innerHTML = `${coin} ${balance()}`;
    badge.classList.add('is-on');
    clearTimeout(badgeTimer);
    badgeTimer = setTimeout(() => badge.classList.remove('is-on'), 2500);
  }

  let pill = null; // in the header
  let panel = null;
  const short = (n) => (n < 100000 ? String(n) : `${Math.floor(n / 1000)}k`);
  let shown = null; // what he had bought
  function show() {
    const bought = Object.keys(read().bought).sort().join();
    if (shown !== null && shown !== bought) dispatchEvent(new Event('gekocht')); // here, in another tab or on another device
    shown = bought;
    dispatchEvent(new Event('miebux'));
    if (!pill) return;
    const purse = read();
    const text = short(balance(purse));
    const old = pill.querySelector('b').textContent;
    if (old && old !== text) {
      pill.classList.remove('is-new');
      void pill.offsetWidth; // so it starts again
      if (!isCalm) pill.classList.add('is-new');
    }
    pill.querySelector('b').textContent = text;
    pill.setAttribute('aria-label', `${NAME}: ${balance(purse)}`);
    pill.classList.toggle('is-ready', !isStamped(purse));
    if (panel.matches(':popover-open')) fill();
  }

  const ROWS = [
    ['kijken', ['Dingen aanklikken op de homepage', 'Clicking things on the homepage']],
    ['spelen', ['Een game spelen (elke halve minuut 1)', 'Playing a game (1 every half minute)']],
    ['straat', ['Zelf over straat lopen (▶)', 'Walking down the street yourself (▶)']],
    ['vinden', ['Verloren voorwerpen terugbrengen', 'Bringing back lost property']],
  ];
  function fill() {
    const purse = read();
    const isDone = isStamped(purse);
    const count = purse.days.length;
    const full = isDone && count % 7 === 0 ? 7 : count % 7; // a full card stays until tomorrow
    const next = STAMPS[count % 7];
    const hadFocus = panel.contains(document.activeElement);
    panel.innerHTML = `
      <h2 id="miebux-title">${coin} <b>${balance(purse)}</b> ${NAME}</h2>
      <h3>${both(['Stempelkaart', 'Stamp card'])}</h3>
      <ol class="miebux-card">${STAMPS.map((amount, i) => `<li class="${i < full ? 'is-done' : i === full && !isDone ? 'is-next' : ''}">${i < full ? coin.replace('alt=""', 'alt="✓"') : amount}</li>`).join('')}</ol>
      ${isDone
    ? `<p>${both(full === 7 ? ['Kaart vol! Morgen krijg je een nieuwe.', 'Card full! You get a new one tomorrow.'] : [`Vandaag heb je er al een. Morgen: ${next}.`, `You have one for today. Tomorrow: ${next}.`])}</p>`
    : `<button type="button" class="miebux-stamp">${both([`Stempel halen: <b>+${next}</b>`, `Get your stamp: <b>+${next}</b>`])}</button><p>${both(['Dag gemist? Geeft niks, je kaart blijft staan.', 'Missed a day? Never mind, your card stays the way it is.'])}</p>`}
      <h3>${both([`${NAME} van vandaag`, `${NAME} earned today`])}</h3>
      <ul class="miebux-list">${ROWS.map(([reason, name]) => `<li><span>${both(name)}</span><b>${done(reason, purse)} / ${CAPS[reason]}${coin}</b><i style="--part:${Math.min(100, (100 * done(reason, purse)) / CAPS[reason])}%"></i></li>`).join('')}</ul>
      <p>${both([`Elke <a href="/prestaties">prestatie</a>: ${PRIZES}, één keer.`, `Every <a href="/prestaties">achievement</a>: ${PRIZES}, once.`])}</p>
      <h3>${both(['Uitgeven', 'Spending'])}</h3>
      <p>${both([`Teken zelf een onderdeel voor je avatar in <a href="/avatar">het pashokje</a>: ${PRICES.draw}.`, `Draw a part for your avatar yourself in <a href="/avatar">the fitting room</a>: ${PRICES.draw}.`])}</p>
      <p>${both(['Koop een hoed of een beweging in <a href="/winkel">de winkel</a>.', 'Buy a hat or a move in <a href="/winkel">the shop</a>.'])}</p>
      ${token() ? '' : `<p>${both(['<a href="/vrienden">Log in</a>, dan heb je ze op al je apparaten.', '<a href="/vrienden">Log in</a> to have them on all your devices.'])}</p>`}`;
    const button = panel.querySelector('.miebux-stamp');
    button?.addEventListener('click', () => {
      const { left, top, width } = button.getBoundingClientRect();
      stamp({ x: left + width / 2, y: top });
    });
    if (hadFocus) (button || panel).focus();
  }

  function build() {
    const menu = document.querySelector('.header .menu-button, .header .menu');
    if (!menu || !('popover' in HTMLElement.prototype)) return;
    pill = document.createElement('button');
    pill.type = 'button';
    pill.className = 'miebux-pill';
    pill.innerHTML = `${coin}<b></b>`;
    pill.setAttribute('popovertarget', 'miebux-panel');
    menu.before(pill);
    panel = document.createElement('div');
    panel.className = 'window miebux-panel';
    panel.id = 'miebux-panel';
    panel.popover = 'auto';
    panel.tabIndex = -1;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-labelledby', 'miebux-title');
    panel.addEventListener('beforetoggle', (event) => {
      if (event.newState !== 'open') return;
      fill();
      sync(); // perhaps your phone has today's stamp already
    });
    document.body.append(panel);
    show();
  }

  // ---------- the same on every device ----------
  const token = () => get('mieles-account');
  let timer;
  let synced = '';
  let isBusy = false;
  async function sync(isLast = false) { // never fails: next time better
    const pass = token();
    if (!pass || (isBusy && !isLast)) return;
    clearTimeout(timer);
    isBusy = true;
    const sent = JSON.stringify(read());
    try {
      const response = await fetch(`${SERVER}/api/miebux`, { method: 'POST', keepalive: isLast, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pass}` }, body: JSON.stringify({ purse: JSON.parse(sent), owner: get(OWNER) }) });
      const answer = await response.json();
      if (!response.ok || !answer.purse || token() !== pass) return;
      // isOther: these were of somebody else who was logged in here, his are safe on the server
      const isNewer = !answer.isOther && JSON.stringify(read()) !== sent;
      const purse = { ...answer.purse, bought: answer.purse.bought || (answer.isOther ? {} : read().bought) };
      synced = JSON.stringify(purse);
      set(OWNER, answer.owner);
      set(KEY, isNewer ? JSON.stringify(merge(read(), purse)) : synced);
      if (answer.isOther) pay();
      show();
    } catch {
      // Offline
    } finally {
      isBusy = false;
      if (JSON.stringify(read()) !== sent && JSON.stringify(read()) !== synced) timer = setTimeout(sync, 2500); // earned something in the meantime
    }
  }

  function start() {
    const style = document.createElement('style');
    style.textContent = STYLE;
    document.head.append(style);
    build();
    show();
    pay();
    sync();
    addEventListener('prestatie', pay);
    addEventListener('storage', (event) => { if (event.key === KEY || event.key === null) show(); });
    addEventListener('pagehide', () => { if (token() && JSON.stringify(read()) !== synced) sync(true); });
    let last = Date.now();
    document.addEventListener('visibilitychange', () => {
      show(); // it can be tomorrow
      if (document.hidden || Date.now() - last < 30000) return;
      last = Date.now();
      sync();
    });
    if (window.mieles) {
      window.mieles.miebux = (amount) => {
        window.Eggs?.unlock('console');
        const isDutch = document.documentElement.lang !== 'en';
        if (amount) return isDutch ? 'Nee. Zo werkt geld niet. Kijk eens in een bosje.' : 'No. That is not how money works. Try looking in a bush.';
        return `${balance()} ${NAME}`;
      };
    }

    // A thing or somebody on the homepage. A click by a script does not count
    document.addEventListener('click', (event) => {
      if (!event.isTrusted || event.defaultPrevented) return;
      const el = event.target.closest?.('.world button, .walker i');
      if (el) touch(el, document.querySelector('.player-panel') ? 'straat' : 'kijken');
    });

    if (!isGame) return;
    let input = 0; // the last time you did something
    for (const kind of ['keydown', 'pointerdown', 'pointermove', 'touchstart']) addEventListener(kind, () => { input = Date.now(); }, { passive: true, capture: true });
    setInterval(() => { if (!document.hidden && Date.now() - input < 30000) earn('spelen', 1); }, 30000);
  }
  if (isGame) document.addEventListener('DOMContentLoaded', start);
  else start();

  return { PRICES, coin, earn, spend, buy, has, touch, balance, forget: () => set(OWNER, null) }; // forget: the account is gone, the Miebux stay here
})();
dispatchEvent(new Event('miebux')); // js/winkel.js can be waiting for it
