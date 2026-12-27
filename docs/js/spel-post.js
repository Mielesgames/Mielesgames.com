// Sending a game to a friend of /vrienden, and the games you got from them, on /spel. The server (server/src/leden.js) keeps a
// game until the other one keeps it or throws it away. Only friends can send each other something. Never public: that waits for
// a way to report something.
//
//   SpelPost.share(game, fileName)   the window with friends, and the button to save it as a file
window.SpelPost = (() => {
  const { both, button, card, play, save } = Spellendoos;
  const { ask, hasToken, setToken } = window.Profiel;
  const $ = (id) => document.getElementById(id);
  const MAX_FILE = 220000; // the server takes a bit more, because it comes as text
  const el = (tag, className = '', html = '') => { const one = document.createElement(tag); one.className = className; one.innerHTML = html; return one; };
  const plain = (text) => { const one = document.createElement('b'); one.textContent = text; return one; }; // a name of somebody is never HTML
  const link = (nl, en) => { const one = el('a', 'pixel-button', both(nl, en)); one.href = '/vrienden'; return one; };
  const PROBLEMS = {
    login: ['Je bent uitgelogd. Log opnieuw in bij Vrienden.', 'You are logged out. Log in again at Friends.'],
    full: ['Er liggen daar nog te veel games te wachten.', 'There are too many games waiting there already.'],
    slow: ['Rustig aan! Probeer het over een uurtje nog eens.', 'Slow down! Try again in an hour.'],
    blocked: ['Jij kunt nu geen games sturen, omdat er iets gemeld is.', 'You cannot send games now, because something was reported.'],
    friend: ['Jullie zijn geen vrienden meer.', 'You are not friends any more.'],
    big: ['Deze game is te groot om te sturen. Een bestand kan wel.', 'This game is too big to send. A file does work.'],
    what: ['Sturen kan nog niet. Probeer het later nog eens.', 'Sending does not work yet. Try again later.'],
    offline: ['De server geeft geen antwoord. Probeer het zo nog eens.', 'The server does not answer. Try again in a moment.'],
  };
  const problem = (error) => {
    if (error.message === 'login') setToken(null);
    return both(...(PROBLEMS[error.message] || PROBLEMS.offline));
  };

  // ---------- a file as text, and back ----------
  async function toText(file) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let text = '';
    for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(text);
  }
  const toFile = (text) => new Blob([Uint8Array.from(atob(text), (one) => one.charCodeAt(0))]);

  // ---------- sending ----------
  const dialog = el('dialog', 'send-dialog');
  dialog.id = 'send';
  document.body.append(dialog);

  function share(game, fileName) {
    const title = el('h2', '', both('Delen', 'Share'));
    const people = el('div', 'send-people', `<p>${both('Even kijken wie je vrienden zijn…', 'Looking up your friends…')}</p>`);
    const says = el('p', 'send-says');
    says.setAttribute('role', 'status');
    const file = button(both('Bewaar als .mggame', 'Save as .mggame'), 'box-link', () => save(game, fileName));
    file.id = 'maker-file';
    const foot = el('footer');
    foot.append(file, button(both('Sluiten', 'Close'), 'box-link', () => dialog.close()));
    dialog.replaceChildren(title, people, says, foot);
    dialog.showModal();
    showPeople(game, people, says);
  }
  async function showPeople(game, people, says) {
    const only = (nl, en, more) => people.replaceChildren(el('p', '', both(nl, en)), more);
    const login = () => only('Met een account stuur je hem zo naar een vriend. Een bijnaam is genoeg.', 'With an account you can send it straight to a friend. A nickname is enough.', link('Account maken', 'Make an account'));
    if (!hasToken()) return login();
    let friends;
    try {
      friends = (await ask('ik')).me.friends;
    } catch (error) {
      if (error.message === 'login') { setToken(null); return login(); }
      return people.replaceChildren(el('p', '', problem(error)));
    }
    if (!friends.length) return only('Je hebt nog geen vrienden op de site. Wissel jullie vriendcodes uit.', 'You have no friends on the site yet. Swap friend codes.', link('Naar Vrienden', 'To Friends'));
    const list = el('ul');
    for (const { id, name, isOnline } of friends.sort((a, b) => b.isOnline - a.isOnline)) {
      const row = el('li');
      const state = el('small', '', isOnline ? both('Online', 'Online') : '');
      const send = button(both('Sturen', 'Send'), 'send-go', async () => {
        send.disabled = true;
        says.innerHTML = '';
        try {
          const file = await SpelBestand.pack(game);
          if (file.size > MAX_FILE) throw new Error('big');
          await ask('stuur', { to: id, name: SpelBeeld.say(game.name), data: await toText(file) });
          send.innerHTML = `✓ ${both('Verstuurd', 'Sent')}`;
          Spellendoos.prize('uitgever', '📬', 'Uitgever', 'Publisher');
          says.innerHTML = both('De ander ziet hem bij de Spellendoos. Verander je er nog iets aan? Stuur hem opnieuw, dan komt hij in de plaats van deze. Spelen jullie hem tegelijk, dan zie je elkaar erin lopen.', 'They will find it in the Game box. Changing something? Send it again, and it takes the place of this one. Play it at the same time, and you see each other in it.');
        } catch (error) {
          send.disabled = false;
          says.innerHTML = problem(error);
        }
      });
      send.setAttribute('aria-label', `Sturen / Send: ${name}`);
      row.append(plain(name), state, send);
      list.append(row);
    }
    people.replaceChildren(el('p', '', both('Naar wie wil je hem sturen?', 'Who do you want to send it to?')), list);
  }

  // ---------- what you got ----------
  const opened = new Map(); // id of a gift: the game in it, or null when this page can not read it
  let shown = '';
  async function show() {
    if (!hasToken()) { $('post-part').hidden = true; return; }
    let list;
    try {
      ({ list } = await ask('post'));
      await Promise.all(list.filter(({ id }) => !opened.has(id)).map(async ({ id }) => {
        const { data } = await ask('post', { id });
        if (data) opened.set(id, await SpelBestand.open(toFile(data)).catch(() => null));
      }));
    } catch {
      return; // next time
    }
    try { localStorage.setItem('mieles-post', JSON.stringify(list.map(({ id }) => id))); } catch { /* then the homepage says it again */ }
    if (JSON.stringify(list) === shown) return;
    shown = JSON.stringify(list);
    $('post-part').hidden = !list.length;
    $('post').replaceChildren(...list.filter(({ id }) => opened.has(id)).map(({ id, from }) => {
      const game = opened.get(id);
      const gone = async () => { await ask('postweg', { id }); show(); };
      const away = button(both('Weg', 'Delete'), 'box-link', () => {
        if (away.dataset.sure) return gone().catch((error) => { away.innerHTML = problem(error); });
        away.dataset.sure = '1';
        away.innerHTML = both('Zeker weten?', 'Sure?');
        setTimeout(() => { delete away.dataset.sure; away.innerHTML = both('Weg', 'Delete'); }, 4000);
      });
      const report = button(both('Melden', 'Report'), 'box-link', () => Melden.open({ kind: 'game', id, name: game ? SpelBeeld.say(game.name) : '' }, show));
      if (!game) {
        const row = el('li');
        const text = el('div');
        const small = el('small', '', both('Van ', 'From '));
        small.append(from);
        text.append(small, el('p', '', both('Deze game kan ik niet openen. Ververs de pagina eens.', 'I cannot open this game. Try to refresh the page.')));
        const foot = el('footer');
        foot.append(away, report);
        row.append(text, foot);
        return row;
      }
      const keep = button(both('Bewaren bij jouw games', 'Keep with your games'), 'box-link', async () => {
        keep.disabled = true;
        try {
          await SpelBewaar.put(id, game); // the same id, so twice is still one
          await gone();
          await Spelmaker.showMine();
        } catch (error) {
          keep.disabled = false;
          keep.innerHTML = problem(error);
        }
      });
      return card(game, [`Van ${from}`, `From ${from}`], [button(both('Spelen', 'Play'), 'pixel-button', () => play(game)), keep, away, report]);
    }));
  }
  show();
  // The owner looks at a game that was reported: the link on /vrienden
  const reported = new URLSearchParams(location.search).get('melding');
  if (reported && hasToken()) ask('melding', { id: reported }).then(({ data }) => data && SpelBestand.open(toFile(data))).then((game) => game && play(game)).catch(() => {});
  const again = () => { if (!document.hidden && !$('menu').hidden && !$('post').querySelector('[data-sure]')) show(); };
  setInterval(again, 60000);
  document.addEventListener('visibilitychange', again);

  return { share, show };
})();
