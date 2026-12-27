// Talks to the server about your account: js/vriendenlijst.js uses it, and /avatar, /prestaties and the homepage, so your
// avatars and achievements are the same on every device and your profile picture for your friends is the avatar you have now. Without an account this does nothing.
window.Profiel = (function () {
  const { SERVER, NAMES, role, setRole } = window.Figuren;
  const KEY = 'mieles-account';
  const SEEN = 'mieles-kast'; // the avatars as they were when this browser and the server were last the same
  let token = null;
  try { token = localStorage.getItem(KEY); } catch { /* no storage: logged in until you leave */ }

  function setToken(value) {
    token = value;
    if (!value) setRole(null);
    if (!value) remember(null); // the next one who logs in here can be somebody else
    try { if (!value) localStorage.removeItem('nogeenwormpje-sync'); } catch { /* no storage */ }
    try { if (value) localStorage.setItem(KEY, value); else localStorage.removeItem(KEY); } catch { /* no storage */ }
  }

  async function ask(what, input = {}, isLast = false) { // isLast: the page is closing, but this still has to arrive
    let response;
    let body;
    try {
      response = await fetch(`${SERVER}/api/${what}`, { method: 'POST', keepalive: isLast, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: JSON.stringify(input) });
      body = await response.json();
    } catch {
      throw new Error('offline');
    }
    if (!response.ok) throw new Error(body.error);
    return body;
  }

  // What you see of an avatar, to compare two of them
  const look = (avatar) => {
    const { skin, parts, hat } = Avatar.clean(avatar);
    return JSON.stringify([skin, hat, Object.keys(Avatar.PARTS).map((part) => [parts[part].item, parts[part].color, parts[part].drawing])]);
  };
  // The avatar you have now. Are you one of the figures on the homepage, then your avatar with that name goes first: you can
  // dress up as somebody else without everybody seeing it
  function current() {
    const names = (NAMES[role()] || []).map((name) => name.toLowerCase());
    return Avatar.loadAll().list.find((one) => names.includes(one.name.trim().toLowerCase())) || Avatar.load();
  }
  // ---------- the same avatars on every device ----------
  const text = (avatar) => JSON.stringify(Avatar.clean(avatar));
  const same = (a, b) => a.active === b.active && a.list.map(text).join() === b.list.map(text).join();
  function remember(kast) {
    try { if (kast) localStorage.setItem(SEEN, JSON.stringify(kast)); else localStorage.removeItem(SEEN); } catch { /* no storage */ }
  }
  function remembered() {
    try { return JSON.parse(localStorage.getItem(SEEN)); } catch { return null; }
  }
  const here = () => (Avatar.saved() ? Avatar.loadAll() : { active: 0, list: [] });

  // Changed on both sides. What is new stays, what one of them threw away goes
  function merge(mine, kast, seen) {
    const [mineHas, kastHas, had] = [mine, kast, seen || { list: [] }].map(({ list }) => new Set(list.map(text)));
    const list = [
      ...kast.list.filter((one) => mineHas.has(text(one)) || !had.has(text(one))),
      ...mine.list.filter((one) => !kastHas.has(text(one)) && !had.has(text(one))),
    ];
    const wears = ({ list: all, active }) => (all[active] ? text(all[active]) : '');
    const isChanged = seen && wears(mine) !== wears(seen);
    const at = (which) => list.findIndex((one) => text(one) === wears(which));
    const active = [isChanged ? mine : kast, isChanged ? kast : mine].map(at).find((i) => i >= 0) ?? 0;
    return { active, list };
  }

  async function meet() {
    if (!token) return;
    let { kast } = await ask('kast');
    for (let i = 0; i < 3; i += 1) {
      const mine = here(); // read after the answer: the visitor can be changing it
      const seen = remembered();
      const isMineOld = seen && same(mine, seen);
      if (kast && seen?.version === kast.version && isMineOld) return;
      let next = mine;
      if (kast && seen?.version !== kast.version) next = isMineOld ? kast : merge(mine, kast, seen);
      if (!next.list.length) return;
      if (next.list.length > Avatar.MAX) {
        window.Eggs?.toast('👕', both(['Te veel avatars', 'Too many avatars']), both([`Op je apparaten samen heb je er meer dan ${Avatar.MAX}. Gooi er een weg, dan worden ze weer gelijk.`, `Your devices have more than ${Avatar.MAX} together. Throw one away, and they will be the same again.`]));
        return;
      }
      if (next !== mine && !same(next, mine)) {
        if (!Avatar.saveAll(next)) return;
        dispatchEvent(new StorageEvent('storage', { key: Avatar.KEY_ALL })); // the fitting room shows it
      }
      if (kast && same(next, kast)) return remember(kast);
      const answer = await ask('kast', { list: next.list.map(Avatar.clean), active: next.active, version: kast?.version || 0 });
      if (answer.isSaved) return remember({ list: next.list, active: next.active, version: answer.kast.version });
      kast = answer.kast; // another device was just before us
    }
  }
  // ---------- the same drawings on every device ----------
  // js/tekenen.js. One by one, because they are big. The last change of a drawing counts, also when that was throwing it away
  async function meetDrawings() {
    if (!token || !Avatar.drawings) return;
    const { list } = await ask('tekeningen');
    const there = new Map(list.map(({ id, changed }) => [id, changed]));
    const mine = new Map(Avatar.drawings.all().map((one) => [one.id, one]));
    for (const [id, changed] of there) {
      if (mine.get(id)?.changed >= changed) continue;
      const { drawing } = await ask('tekening', { id });
      if (drawing) Avatar.drawings.save(drawing, true);
    }
    for (const drawing of mine.values()) if (!(there.get(drawing.id) >= drawing.changed)) await ask('tekening', { drawing });
  }
  let drawingTimer;
  addEventListener('tekening', (event) => {
    if (event.detail.isSynced) return;
    clearTimeout(drawingTimer);
    drawingTimer = setTimeout(() => meetDrawings().catch(() => {}), 1500);
  });
  // ---------- the same achievements on every device ----------
  // Both together, so you never lose one. Only starting over on /prestaties takes them away, everywhere: 'prestaties-wis' is
  // when that was. What friends left behind in the language menu goes along, as 'vondst-flurps'
  const FINDS = ['flurps', 'memes', 'verf'];
  function prizes() {
    const { read, write } = window.Eggs;
    const got = { ...read('prestaties', {}) };
    const old = read('prestaties-vondst', {});
    const dates = {};
    for (const name of FINDS) if (read(`${name}-gevonden`, false)) got[`vondst-${name}`] = dates[name] = old[name] || new Date().toISOString();
    write('prestaties-vondst', dates);
    return { got, wis: read('prestaties-wis', null) };
  }
  let isTelling = false;
  async function meetPrizes() {
    if (!token || !window.Eggs || window.Eggs.preview) return;
    const { read, write, toast } = window.Eggs;
    const sent = prizes();
    const { got, wis } = await ask('prijzen', sent);
    const now = prizes();
    if (now.wis !== sent.wis) return; // started over in the meantime: that comes next
    for (const id of Object.keys(now.got)) if (!sent.got[id]) got[id] = now.got[id];
    const isNew = Object.keys(got).filter((id) => !now.got[id]);
    const isGone = Object.keys(now.got).filter((id) => !got[id]);
    if (wis) write('prestaties-wis', wis);
    if (!isNew.length && !isGone.length) return;
    write('prestaties', Object.fromEntries(Object.entries(got).filter(([id]) => !id.startsWith('vondst-'))));
    for (const name of FINDS) if (Boolean(got[`vondst-${name}`]) !== read(`${name}-gevonden`, false)) write(`${name}-gevonden`, Boolean(got[`vondst-${name}`]));
    write('prestaties-vondst', Object.fromEntries(FINDS.filter((name) => got[`vondst-${name}`]).map((name) => [name, got[`vondst-${name}`]]))); // the same date, or it survives starting over
    isTelling = true;
    dispatchEvent(new Event('prestatie')); // /prestaties and the fitting room show them
    isTelling = false;
    const count = isNew.filter((id) => !id.startsWith('vondst-')).length;
    if (count) toast('🏆', both(['Van je andere apparaat', 'From your other device']), both(count === 1 ? ['1 prestatie erbij.', '1 more achievement.'] : [`${count} prestaties erbij.`, `${count} more achievements.`]), '/prestaties');
  }
  let prizeTimer;
  addEventListener('prestatie', () => {
    if (isTelling) return;
    clearTimeout(prizeTimer);
    prizeTimer = setTimeout(() => meetPrizes().catch(() => {}), 1500);
  });

  // ---------- a game from a friend: js/spel-post.js shows it ----------
  async function meetPost() {
    if (!token || !window.Eggs || window.Eggs.preview) return;
    const { read, write, toast } = window.Eggs;
    const { list } = await ask('post');
    const seen = read('mieles-post', []);
    const [one, ...more] = list.filter(({ id }) => !seen.includes(id));
    write('mieles-post', list.map(({ id }) => id));
    if (!one) return;
    const plain = (text) => text.replace(/[&<>"]/g, '');
    toast('🎁', both([`Een game van ${plain(one.from)}`, `A game from ${plain(one.from)}`]), more.length ? both([`En nog ${more.length} andere. Klik om te spelen.`, `And ${more.length} more. Click to play.`]) : `${plain(one.name)} ${both(['Klik om te spelen.', 'Click to play.'])}`, '/spel');
  }

  // Drawings used to be for your own eyes only. Who made one before that changed hears it once
  function tellDrawings() {
    if (!token || !window.Eggs || window.Eggs.preview || !Avatar.drawings?.list().length || window.Eggs.read('tekening-vrienden', false)) return;
    window.Eggs.write('tekening-vrienden', true);
    window.Eggs.toast('🖍️', both(['Je tekeningen', 'Your drawings']), both(['Je vrienden zien voortaan ook wat je zelf aan je avatar tekende. Liever niet? Klik hier.', 'From now on your friends also see what you drew on your avatar. Rather not? Click here.']), '/vrienden');
  }
  const both = (line) => window.Eggs.both(line);
  let meeting = null;
  let metAt = 0;
  function sync() { // never fails: next time better
    metAt = Date.now();
    meeting ||= Promise.all([meetDrawings().catch(() => {}), meet().catch(() => {}), meetPrizes().catch(() => {}), meetPost().catch(() => {})]).finally(() => { meeting = null; tellDrawings(); });
    return meeting;
  }
  addEventListener('load', sync);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - metAt > 30000) sync(); });

  // Sends the avatar of this browser. Gives back the new overview, or null when there is nothing new
  async function sendAvatar(known) {
    await sync(); // or an old avatar on a phone goes over the new one
    if (!token || !Avatar.saved()) return null;
    const avatar = current();
    if (known && look(known) === look(avatar)) return null;
    const { skin, parts, moves, odd, hat } = avatar;
    return (await ask('avatar', { avatar: { skin, parts, moves, odd, hat } })).me; // not the name of the avatar
  }

  // In the fitting room and the shop: when you have not changed anything for a few seconds
  if (document.querySelector('script[src$="avatar-editor.js"], script[src$="winkel.js"]')) {
    const now = () => (token && Avatar.saved() ? look(current()) + JSON.stringify(Avatar.loadAll()) : '');
    let sent;
    let before;
    addEventListener('load', () => { sent = before = now(); });
    setInterval(() => {
      const next = now();
      if (sent !== undefined && next && next === before && next !== sent) {
        sent = next;
        sendAvatar().catch(() => {}); // /vrienden tries again
      }
      before = next;
    }, 3000);
  }

  return { SERVER, ask, setToken, sendAvatar, hasToken: () => Boolean(token), token: () => token };
})();
