// Playing together: the lobby, the connection and the avatars of a multiplayer game. The server is server/src/spelkamer.js, and
// the rules of a game are in server/src/spellen/<game>.js. Needs js/avatar.js and css/kamer.css.
//
//   const kamer = Kamer.open({
//     game: 'voordringen',               // the name of the page, and of the rules
//     title: ['Voordringen', 'Jumping the Queue'],                  // everywhere: [Dutch, English]
//     how: [['Sleep om te lopen.', 'Drag to walk.'], ...],          // two to four short lines
//     min: 2, max: 8, bots: 3,           // bots: how many join when you press "practise"
//     onStart({ isBack }) {},            // the lobby is gone, the game begins
//     onMessage(data) {},                // what the rules sent
//     onPlayers(players) {},             // somebody left or came back
//     onEnd(data) {},                    // the game is over. Show it, and call kamer.result(...)
//   });
//
//   kamer.send(data)                     to the rules, at most 10 times a second
//   kamer.me, kamer.players              {id, name, avatar, isBot, isAway}
//   kamer.player(id)
//   kamer.paint(ctx, id, pose)           an avatar in a box of 130 x 260, the feet are at (65, 256)
//   kamer.move(id, 'walk', t)            a pose in the way of that avatar. See the top of js/avatar.js
//   kamer.result({ title, lines, order })    the end screen. title [nl, en], lines [[nl, en], ...], order [{id, text: [nl, en]}, ...]
//   Kamer.nl()                           is it Dutch? For text on a canvas
//   Kamer.say([nl, en])                  the right one of the two
//   Kamer.both([nl, en])                 HTML with both, css/style.css hides one
window.Kamer = (function () {
  const SERVER = 'wss://mielesgames.mielesgames.workers.dev';
  const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const nl = () => document.documentElement.lang !== 'en';
  const say = (pair) => pair[nl() ? 0 : 1];
  const safe = (text) => String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const both = (pair) => `<span lang="nl">${safe(pair[0])}</span><span lang="en">${safe(pair[1])}</span>`;
  const WHY = {
    geen: ['Die kamer bestaat niet (meer). Klopt de code?', 'That room does not exist (any more). Is the code right?'],
    bezet: ['Die code was al bezet. Probeer het nog een keer.', 'That code was taken. Try again.'],
    bezig: ['Ze zijn al begonnen. Wacht tot de ronde klaar is.', 'They have started already. Wait until the round is over.'],
    vol: ['Die kamer zit vol.', 'That room is full.'],
    weinig: ['Er zijn nog te weinig spelers. Zet er een computerspeler bij.', 'There are not enough players yet. Add a computer player.'],
    dubbel: ['Je speelt al in een ander tabblad.', 'You are playing in another tab already.'],
    idle: ['Er gebeurde niets meer, dus de kamer is dicht.', 'Nothing happened any more, so the room is closed.'],
    leeg: ['Iedereen is weg.', 'Everybody is gone.'],
    stuk: ['Er ging iets stuk op de server. Probeer het nog een keer.', 'Something broke on the server. Try again.'],
    druk: ['De verbinding werd te druk.', 'The connection got too busy.'],
    verbinding: ['Geen verbinding met de server.', 'No connection with the server.'],
  };
  const NAMES = ['Bliep', 'Knor', 'Sjaak', 'Toetje', 'Wobbel', 'Kruimel', 'Pluis', 'Dop'];

  function open({ game, title, how = [], min = 2, max = 8, bots = 3, onStart, onMessage, onPlayers, onEnd }) {
    const box = document.createElement('section');
    box.className = 'lobby';
    document.body.append(box);
    const kamer = { me: null, players: [], phase: 'uit', code: '' };
    const layers = new Map(); // of the avatars, by id
    const worn = new Map(); // what a friend drew himself, by id
    let socket;
    let host;
    let isWelcome = false;
    let tries = 0;
    let extra = 0; // computer players
    let isPractice = false;

    // ---------- avatars ----------
    // Somebody without an avatar gets one for today, or all newcomers look the same
    const own = Avatar.saved() ? Avatar.load() : borrowed();
    function borrowed() {
      try {
        const kept = sessionStorage.getItem('mieles-leenavatar');
        if (kept) return Avatar.clean(JSON.parse(kept));
        const avatar = { ...Avatar.random(), name: '' };
        sessionStorage.setItem('mieles-leenavatar', JSON.stringify(avatar));
        return avatar;
      } catch {
        return { ...Avatar.random(), name: '' };
      }
    }
    kamer.player = (id) => kamer.players.find((one) => one.id === id);
    kamer.move = (id, kind, t) => Avatar.move(kamer.player(id)?.avatar || own, kind, t);
    kamer.paint = (ctx, id, pose = {}) => { if (layers.get(id)?.parts) Avatar.paint(ctx, layers.get(id).parts, pose); };
    function dress(players) {
      for (const player of players) {
        player.avatar = worn.has(player.id) ? Avatar.drawings.wear(player.avatar, worn.get(player.id)) : Avatar.clean(player.avatar);
        player.name ||= `${say(['Speler', 'Player'])} ${player.id}`;
        if (layers.has(player.id)) continue;
        const one = { parts: null };
        layers.set(player.id, one);
        Avatar.layers(player.avatar).then((parts) => { one.parts = parts; }).catch(() => {});
      }
    }

    function redraw(id, tekeningen) {
      worn.set(id, tekeningen);
      const player = kamer.player(id);
      if (!player) return;
      dress([player]);
      Avatar.layers(player.avatar).then((parts) => { if (layers.has(id)) layers.get(id).parts = parts; }).catch(() => {});
    }

    // ---------- the screens ----------
    const button = (name, text, look = '') => `<button type="button" class="pixel-button ${look}" data-do="${name}">${both(text)}</button>`;
    const back = `<a class="back" href="/games#${game}">${both(['Terug naar de arcade', 'Back to the arcade'])}</a>`;
    const head = `<h1>${both(title)}</h1>`;
    function show(html) {
      box.innerHTML = `<div class="lobby-box">${html}</div>`;
      box.hidden = false;
    }
    const note = (why) => { const el = box.querySelector('.lobby-note'); if (el) el.innerHTML = WHY[why] ? both(WHY[why]) : ''; };
    function address(code) { // so a reload brings you back in the same room
      const url = new URL(location.href);
      if (code) url.searchParams.set('kamer', code);
      else url.searchParams.delete('kamer');
      history.replaceState(null, '', url);
    }
    function showStart(why) {
      Object.assign(kamer, { phase: 'uit', players: [], me: null });
      const code = new URLSearchParams(location.search).get('kamer') || '';
      show(`${head}<ul class="lobby-how">${how.map((line) => `<li>${both(line)}</li>`).join('')}</ul>
        <div class="lobby-buttons">${button('maak', ['Kamer maken', 'Make a room'])}${button('oefen', ['Oefenen met de computer', 'Practise with the computer'], 'gold')}</div>
        <form class="lobby-code"><label>${both(['Heb je een code?', 'Do you have a code?'])} <input name="code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCDE" value="${safe(code)}"></label>
        <button class="pixel-button">${both(['Meedoen', 'Join'])}</button></form><p class="lobby-note" role="alert"></p>${back}`);
      note(why);
    }
    const people = (list, text = () => null) => `<ul class="lobby-people">${list.map((one) => `<li data-id="${one.id}"><canvas width="150" height="210"></canvas><b>${safe(one.name)}</b>${text(one) ? `<small>${both(text(one))}</small>` : ''}</li>`).join('')}</ul>`;
    function showRoom() {
      const isHost = host === kamer.me?.id;
      const link = `${location.origin}${location.pathname}?kamer=${kamer.code}`;
      const count = kamer.players.length + extra;
      const some = Array.from({ length: extra }, (_, i) => ({ id: `bot${i}`, name: helpers[i].name }));
      show(`${head}<p class="lobby-room">${both(['Kamer', 'Room'])} <b>${kamer.code}</b></p>
        <div class="lobby-link"><input readonly value="${safe(link)}" aria-label="Link">${button('deel', ['Kopieer de link', 'Copy the link'], 'gold')}</div>
        ${people([...kamer.players, ...some], (one) => (one.id === kamer.me?.id ? ['dat ben jij', 'that is you'] : typeof one.id === 'string' ? ['computer', 'computer'] : null))}
        ${isHost ? `<div class="lobby-buttons">${extra ? button('min', ['− computer', '− computer'], 'gold') : ''}${count < max ? button('meer', ['+ computer', '+ computer'], 'gold') : ''}${button('start', ['Beginnen', 'Start'])}</div>` : `<p>${both(['Wachten tot er iemand op beginnen drukt…', 'Waiting for somebody to press start…'])}</p>`}
        <p class="lobby-note" role="alert"></p>${back}`);
      box.querySelector('[data-do="start"]')?.toggleAttribute('disabled', count < min);
    }
    // Computer players look like something too. Only the host knows them until the game starts
    const helpers = NAMES.map((name) => ({ name, avatar: Avatar.random(name) }));
    helpers.forEach((helper, i) => Avatar.layers(helper.avatar).then((parts) => layers.set(`bot${i}`, { parts })).catch(() => {}));

    kamer.result = ({ title: words, lines = [], order = [] }) => {
      const isHost = host === kamer.me?.id;
      const text = new Map(order.map((one) => [one.id, one.text]));
      show(`<h1>${both(words)}</h1>${lines.map((line) => `<p>${both(line)}</p>`).join('')}
        ${people(order.map((one) => kamer.player(one.id)).filter(Boolean), (one) => text.get(one.id))}
        <div class="lobby-buttons">${isHost ? button('opnieuw', ['Nog een keer', 'Again']) : `<p>${both(['Wachten op de volgende ronde…', 'Waiting for the next round…'])}</p>`}</div>${back}`);
      box.classList.add('is-result');
    };

    // The people in the lobby stand still in their own way, and the first of the result is happy
    const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    (function draw(now) {
      requestAnimationFrame(draw);
      if (box.hidden) return;
      const isResult = kamer.phase === 'einde';
      box.querySelectorAll('.lobby-people li').forEach((li, i) => {
        const id = Number(li.dataset.id) || li.dataset.id;
        const avatar = kamer.player(id)?.avatar || helpers[Number(String(id).slice(3))]?.avatar;
        const ctx = li.firstChild.getContext('2d');
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, 150, 210);
        ctx.setTransform(0.66, 0, 0, 0.66, 75 - 65 * 0.66, 30);
        const parts = layers.get(id)?.parts;
        if (parts && avatar) Avatar.paint(ctx, parts, isCalm ? {} : Avatar.move(avatar, isResult && i === 0 ? 'win' : 'idle', (now || 0) / 2600 + i * 0.3));
      });
    })();

    // ---------- the connection ----------
    function secret() { // so the server knows you after a reload
      const name = `mieles-kamer-${game}`;
      try {
        if (!sessionStorage.getItem(name)) sessionStorage.setItem(name, crypto.randomUUID());
        return sessionStorage.getItem(name);
      } catch {
        return (secret.kept ||= crypto.randomUUID());
      }
    }
    const post = (message) => { if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message)); };
    kamer.send = (d) => post({ t: 'spel', d });

    function connect(code, isNew) {
      kamer.code = code;
      isWelcome = false;
      // On this pc: http://localhost:8765/voordringen?server=ws://localhost:8787
      const local = ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).get('server');
      let refused = '';
      const mine = new WebSocket(`${local || SERVER}/spel/${game}/${code}`);
      socket = mine;
      mine.addEventListener('open', () => {
        const { skin, parts, moves, odd, hat } = Avatar.clean(own);
        let pas;
        try { pas = localStorage.getItem('mieles-account') || undefined; } catch { /* no storage */ }
        post({ t: 'hoi', key: secret(), name: own.name || '', avatar: { skin, parts, moves, odd, hat }, isNew, pas }); // pas: so friends see what you drew
      });
      mine.addEventListener('message', ({ data }) => {
        if (socket !== mine) return;
        const message = JSON.parse(data);
        if (message.t === 'welkom') {
          isWelcome = true;
          tries = 0;
          kamer.id = message.id;
          address(code);
          worn.clear();
          worn.set(message.id, Object.fromEntries(Object.entries(own.parts).map(([part, { drawing }]) => [part, drawing]))); // the server does not give them back to you
        } else if (message.t === 'tekeningen') redraw(message.id, message.tekeningen);
        else if (message.t === 'spelers') {
          dress(message.players);
          Object.assign(kamer, { players: message.players, me: message.players.find((one) => one.id === kamer.id), phase: message.phase });
          host = message.host;
          if (message.phase === 'lobby') {
            extra = Math.max(0, Math.min(extra, max - message.players.length));
            box.classList.remove('is-result');
            if (isPractice) {
              isPractice = false;
              extra = Math.min(bots, max - 1);
              begin();
            } else showRoom();
          } else onPlayers?.(message.players);
        } else if (message.t === 'start') {
          kamer.phase = 'spel';
          box.hidden = true;
          box.classList.remove('is-result');
          onStart?.({ isBack: message.isBack });
        } else if (message.t === 'spel') onMessage?.(message.d);
        else if (message.t === 'einde') {
          kamer.phase = 'einde';
          onEnd?.(message.d);
        } else if (message.t === 'fout') {
          if (message.why === 'weinig') note('weinig');
          else refused = message.why;
        }
      });
      mine.addEventListener('close', () => {
        if (socket !== mine) return;
        if (refused === 'bezet' && isNew) return void make();
        if (!refused && isWelcome && tries < 5) { // lost it for a moment
          tries += 1;
          setTimeout(() => { if (socket === mine) connect(code, false); }, 700 * tries);
          return;
        }
        socket = null;
        showStart(refused || 'verbinding');
        address('');
      });
    }
    const make = () => connect([...crypto.getRandomValues(new Uint8Array(5))].map((byte) => LETTERS[byte % 32]).join(''), true);
    const begin = () => post({ t: 'start', bots: helpers.slice(0, extra).map(({ name, avatar: { skin, parts, moves, odd } }) => ({ name, avatar: { skin, parts, moves, odd } })) });

    const DO = {
      maak: () => { extra = 0; make(); },
      oefen: () => { isPractice = true; make(); },
      meer: () => { extra += 1; showRoom(); },
      min: () => { extra -= 1; showRoom(); },
      start: begin,
      opnieuw: () => post({ t: 'lobby' }),
      async deel(event) {
        const field = box.querySelector('.lobby-link input');
        try {
          await navigator.clipboard.writeText(field.value);
        } catch {
          field.select();
          document.execCommand('copy');
        }
        event.target.closest('button').innerHTML = both(['Gekopieerd!', 'Copied!']);
      },
    };
    box.addEventListener('click', (event) => DO[event.target.closest('[data-do]')?.dataset.do]?.(event));
    box.addEventListener('submit', (event) => {
      event.preventDefault();
      const code = new FormData(event.target).get('code').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (code.length === 5) connect(code, false);
      else note('geen');
    });
    for (const type of ['keydown', 'pointerdown']) box.addEventListener(type, (event) => event.stopPropagation()); // not for the game behind it
    showStart();
    // Somebody with a link wants to join, not to look for a button
    const invited = (new URLSearchParams(location.search).get('kamer') || '').toUpperCase();
    if (/^[A-Z0-9]{5}$/.test(invited)) connect(invited, false);
    return kamer;
  }

  return { open, nl, say, both };
})();
