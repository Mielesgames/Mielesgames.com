// /vrienden: an account and a list of friends. The server is in server/ (src/leden.js). An account is never needed for the rest
// of the site. Not to be mixed up with js/vrienden.js: those are the friends who walk down the street of the homepage.
(function () {
  const { both, toast } = window.Eggs;
  const { SERVER, ask, setToken, sendAvatar, hasToken } = window.Profiel;
  const { NAMES, setRole } = window.Figuren;
  const TICKET = 'mieles-discord';
  const page = document.querySelector('.friends-page');
  const ERRORS = {
    name: ['Een bijnaam is 2 tot 20 letters, cijfers of spaties.', 'A nickname is 2 to 20 letters, digits or spaces.'],
    slow: ['Rustig aan! Probeer het over een uurtje nog eens.', 'Slow down! Try again in an hour.'],
    recovery: ['Die herstelcode ken ik niet. Kijk hem nog eens na.', 'I do not know that recovery code. Check it once more.'],
    discord: ['Inloggen met Discord is niet gelukt. Probeer het nog eens.', 'Logging in with Discord did not work. Please try again.'],
    login: ['Je bent uitgelogd. Log opnieuw in.', 'You are logged out. Please log in again.'],
    code: ['Niemand heeft die vriendcode.', 'Nobody has that friend code.'],
    blocked: ['Jij kunt nu geen vrienden vragen, omdat er iets gemeld is.', 'You cannot ask for friends now, because something was reported.'],
    self: ['Dat ben je zelf. Goed dat je jezelf aardig vindt.', 'That is you. Good that you like yourself.'],
    full: ['Honderd vrienden is het maximum.', 'A hundred friends is the maximum.'],
    offline: ['De server geeft geen antwoord. Probeer het zo nog eens.', 'The server does not answer. Try again in a moment.'],
  };

  // el('p', 'class', ['nl', 'en']) or el('b', '', 'a name'). A name of somebody is always text, never HTML
  function el(tag, className, content, ...children) {
    const out = document.createElement(tag);
    if (className) out.className = className;
    if (Array.isArray(content)) out.innerHTML = both(content);
    else if (content) out.textContent = content;
    out.append(...children);
    return out;
  }
  const safe = (name) => name.replace(/[&<>"]/g, '');
  function button(label, action, className = '') {
    const out = el('button', className, label);
    out.type = 'button';
    out.addEventListener('click', () => run(out, action));
    return out;
  }
  // One text field with a button
  function form(label, action, submit, attributes = {}) {
    const input = Object.assign(document.createElement('input'), { required: true, autocomplete: 'off', spellcheck: false, ...attributes });
    const send = el('button', '', submit);
    const out = el('form', 'friends-form', '', el('label', '', label), el('div', '', '', input, send));
    input.id = `field-${attributes.name}`;
    out.querySelector('label').htmlFor = input.id;
    out.addEventListener('submit', (event) => {
      event.preventDefault();
      run(send, () => action(input.value));
    });
    return out;
  }

  const message = el('p', 'friends-message');
  message.setAttribute('role', 'status');
  const body = el('div', 'friends-body');
  page.append(message, body);
  const tell = (line) => { message.innerHTML = line ? both(line) : ''; };

  async function run(control, action) {
    control.disabled = true;
    tell(null);
    try {
      await action();
    } catch (error) {
      if (error.message === 'login') logout();
      tell(ERRORS[error.message] || ERRORS.offline);
    } finally {
      control.disabled = false;
    }
  }

  function login(result) {
    setToken(result.token);
    showMe(result.me);
    picture(result.me);
  }
  // The avatar you have now is your profile picture
  async function picture(me) {
    try {
      const newer = await sendAvatar(me.avatar);
      if (newer && body.querySelector('details')) showMe(newer);
    } catch {
      // Next time
    }
  }
  function face(avatar) {
    const out = document.createElement('canvas');
    out.className = 'friends-face';
    out.width = 144;
    out.height = 144;
    // Head and shoulders
    Avatar.draw(Avatar.clean(avatar), { scale: 2, margin: 20 }).then((all) => out.getContext('2d').drawImage(all, 36, 20, 260, 260, 0, 0, 144, 144)).catch(() => {});
    return out;
  }
  function logout() {
    setToken(null);
    showStart();
  }

  // ---------- not logged in ----------
  async function toDiscord() {
    const secret = [...crypto.getRandomValues(new Uint8Array(24))].map((byte) => byte.toString(16).padStart(2, '0')).join('');
    sessionStorage.setItem(TICKET, secret); // stays here: only this browser can finish logging in
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
    const ticket = [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
    location.href = `${SERVER}/discord/start?${new URLSearchParams({ site: location.origin, ticket })}`;
  }

  function showStart() {
    body.replaceChildren(
      el('section', 'friends-box', '',
        el('h2', '', ['Met Discord', 'With Discord']),
        el('p', '', ['We zien alleen je naam en je Discord-nummer. Niet je e-mailadres, berichten of servers.', 'We only see your name and your Discord number. Not your e-mail address, messages or servers.']),
        button(['Inloggen met Discord', 'Log in with Discord'], toDiscord, 'friends-discord')),
      el('section', 'friends-box', '',
        el('h2', '', ['Zonder Discord', 'Without Discord']),
        el('p', '', ['Kies een bijnaam. Niet je echte naam! Alleen je vrienden zien hem.', 'Choose a nickname. Not your real name! Only your friends see it.']),
        form(['Bijnaam', 'Nickname'], async (name) => {
          const result = await ask('nieuw', { name });
          setToken(result.token);
          showRecovery(result);
        }, ['Maken', 'Create'], { name: 'nickname', minLength: 2, maxLength: 20 })),
      el('section', 'friends-box', '',
        el('h2', '', ['Ik had al een bijnaam', 'I already have a nickname']),
        form(['Herstelcode', 'Recovery code'], async (recovery) => login(await ask('herstel', { recovery })), ['Inloggen', 'Log in'], { name: 'recovery', maxLength: 40, placeholder: 'ABCD-EFGH-JKLM-NPQR-STUV' })),
    );
  }

  function copy(text) {
    return button(['Kopiëren', 'Copy'], async () => {
      try {
        await navigator.clipboard.writeText(text);
        tell(['Gekopieerd!', 'Copied!']);
      } catch {
        tell(['Kopiëren mag niet van je browser. Schrijf hem over.', 'Your browser does not allow copying. Write it down.']);
      }
    });
  }

  function showRecovery({ recovery, me }) {
    body.replaceChildren(el('section', 'friends-box', '',
      el('h2', '', ['Bewaar deze herstelcode!', 'Keep this recovery code!']),
      el('p', '', ['Hiermee log je in op een ander apparaat. Je ziet hem maar één keer, en geef hem aan niemand: wie hem heeft, kan jou zijn.', 'You need it to log in on another device. You only see it once, and never give it to anybody: whoever has it can be you.']),
      el('p', 'friends-code', recovery),
      el('div', 'friends-buttons', '', copy(recovery), button(['Ik heb hem opgeschreven', 'I wrote it down'], () => { showMe(me); picture(me); }))));
  }

  // ---------- logged in ----------
  const change = (what, input) => async () => showMe((await ask(what, input)).me);
  // The second click does it
  function sure(label, action) {
    const out = el('button', 'friends-small', label);
    out.type = 'button';
    out.addEventListener('click', () => {
      if (out.dataset.sure) return run(out, action);
      out.dataset.sure = 'yes';
      out.innerHTML = both(['Zeker weten?', 'Are you sure?']);
      setTimeout(() => {
        delete out.dataset.sure;
        out.innerHTML = both(label);
      }, 4000);
    });
    return out;
  }

  // Only for the owner: which figure on the homepage is this friend?
  function roleChoice(one) {
    const out = document.createElement('select');
    out.setAttribute('aria-label', `${one.name}: figuur / figure`);
    const nl = document.documentElement.lang !== 'en';
    out.append(new Option(nl ? 'Dit is…' : 'This is…', ''));
    for (const id of Object.keys(NAMES)) if (id !== 'mieles') out.append(new Option(NAMES[id][0], id));
    out.value = one.role?.role || '';
    out.addEventListener('change', () => run(out, change('rol', { id: one.id, role: out.value })));
    const state = one.role && el('small', one.role.isYes ? 'is-online' : '', one.role.isYes ? ['Loopt op de homepage', 'Walks on the homepage'] : ['Moet nog ja zeggen', 'Has to say yes first']);
    return el('div', 'friends-role', '', out, ...(state ? [state] : []));
  }
  // For somebody who is one of the figures: nothing happens until you say yes
  function roleBox({ role }) {
    const name = NAMES[role.role][0];
    const answer = (yes) => async () => {
      const { me } = await ask('toon', { yes });
      showMe(me);
      await picture(me);
    };
    return el('section', 'friends-box', '',
      el('h2', '', [`Jij bent ${name}`, `You are ${name}`]),
      el('p', '', role.isYes
        ? [`Je avatar loopt als ${name} op de homepage, voor iedereen. Heb je een avatar met de naam ${name}, dan is het die. Anders die je nu aanhebt.`, `Your avatar walks on the homepage as ${name}, for everybody. If you have an avatar with the name ${name}, it is that one. If not, the one you are wearing now.`]
        : [`Mag iedereen jouw avatar op de homepage zien, als ${name}? Alleen je avatar, niet je bijnaam. Je kunt altijd stoppen.`, `Can everybody see your avatar on the homepage, as ${name}? Only your avatar, not your nickname. You can stop at any time.`]),
      role.isYes ? sure(['Toch niet meer', 'Not any more'], answer(false)) : button(['Ja, dat mag', 'Yes, that is fine'], answer(true)));
  }

  // Games that friends sent
  function giftBox({ gifts }) {
    const link = el('a', '', ['Naar de Spellendoos', 'To the Game box']);
    link.href = '/spel';
    return el('section', 'friends-box', '',
      el('h2', '', ['Gekregen', 'For you']),
      el('ul', 'friends-list', '', ...gifts.map(({ name, from }) => el('li', '', '', el('b', '', name || 'Game'), el('small', '', [`van ${safe(from)}`, `from ${safe(from)}`])))),
      el('p', '', '', link));
  }

  // Only for the owner: what was reported, and who is blocked
  function reportBox({ reports: { list, blocked } }) {
    const rows = list.map(({ id, kind, name, why, at, who, avatar }) => {
      const link = el('a', '', ['Bekijken', 'Look at it']);
      link.href = `/spel?melding=${id}`;
      const [nl, en] = window.Melden.WHY[why] || window.Melden.WHY.at(-1);
      const date = new Date(at).toLocaleDateString(document.documentElement.lang);
      return el('li', 'friends-report', '', ...(avatar ? [face(avatar)] : []), el('b', '', kind === 'game' ? name || 'Game' : name), el('small', '', [`${nl} · ${kind === 'game' ? `game van ${safe(who)}` : 'bijnaam of avatar'} · ${date}`, `${en} · ${kind === 'game' ? `game by ${safe(who)}` : 'nickname or avatar'} · ${date}`]),
        ...(kind === 'game' ? [link] : []), sure(['Niks mis', 'Nothing wrong'], change('oordeel', { id })), sure([`Blokkeer ${safe(who)}`, `Block ${safe(who)}`], change('oordeel', { id, block: true })));
    });
    return el('section', 'friends-box', '',
      ...(list.length ? [el('h2', '', [`Gemeld (${list.length})`, `Reported (${list.length})`]), el('ul', 'friends-list', '', ...rows)] : []),
      ...(blocked.length ? [el('h2', '', ['Geblokkeerd', 'Blocked']), el('ul', 'friends-list', '', ...blocked.map(({ id, name }) => el('li', '', '', el('b', '', name), sure(['Mag weer', 'Allow again'], change('deblok', { id })))))] : []));
  }
  const reportButton = ({ id, name }) => button(['Melden', 'Report'], () => window.Melden.open({ kind: 'persoon', id, name }), 'friends-small');

  // Before 27-12-2026 nobody else could see a drawing, so whoever has one is told once
  function drawingChoice({ isHidden }) {
    const out = el('p', 'friends-drawings', isHidden ? ['Je vrienden zien je eigen tekeningen niet.', 'Your friends do not see your own drawings.'] : ['Je vrienden zien wat je zelf aan je avatar hebt getekend. Anderen niet.', 'Your friends see what you drew on your avatar yourself. Others do not.']);
    out.append(' ', button(isHidden ? ['Laat ze zien', 'Show them'] : ['Verberg ze', 'Hide them'], change('verberg', { yes: !isHidden }), 'friends-small'));
    return out;
  }

  let shown = '';
  function showMe(me) {
    shown = JSON.stringify(me);
    setRole(me.role?.role);
    const list = (title, rows) => (rows.length ? [el('h2', '', title), el('ul', 'friends-list', '', ...rows)] : []);
    const friends = [...me.friends].sort((a, b) => b.isOnline - a.isOnline).map((one) => {
      const state = el('small', one.isOnline ? 'is-online' : '', one.isOnline ? ['Online', 'Online'] : ['Niet online', 'Offline']);
      return el('li', '', '', face(one.avatar), el('b', '', one.name), state, ...(me.isOwner ? [roleChoice(one)] : []), sure(['Verwijderen', 'Remove'], change('nee', { id: one.id })), reportButton(one));
    });
    body.replaceChildren(
      el('section', 'friends-box', '',
        el('div', 'friends-me', '', face(me.avatar), el('div', '', '', el('h2', '', me.name), el('a', '', ['Andere avatar kiezen', 'Choose another avatar']))),
        ...(me.isHidden || (me.isHidden === false && Avatar.drawings.list().length) ? [drawingChoice(me)] : []),
        el('p', '', ['Jouw vriendcode. Geef hem aan iemand die je kent:', 'Your friend code. Give it to somebody you know:']),
        el('p', 'friends-code', me.code),
        el('div', 'friends-buttons', '', copy(me.code)),
        form(['Vriendcode van iemand anders', 'Friend code of somebody else'], async (code) => {
          const result = await ask('vraag', { code });
          const isNew = result.me.friends.length > me.friends.length;
          showMe(result.me);
          if (isNew) toast('🤝', both(['Nieuwe vriend!', 'New friend!']), result.me.friends.find((one) => !me.friends.some((old) => old.id === one.id)).name.replace(/[&<>"]/g, ''));
          else tell(['Gevraagd! Nu moet de ander nog ja zeggen.', 'Asked! Now the other one has to say yes.']);
        }, ['Vragen', 'Ask'], { name: 'code', maxLength: 12, placeholder: 'ABCD-EFGH' })),
      ...(me.isBlocked ? [el('section', 'friends-box', '', el('h2', '', ['Even niet delen', 'No sharing for now']), el('p', '', ['Er is iets van jou gemeld. Daarom kun je nu geen games sturen en geen nieuwe vrienden vragen.', 'Something of yours was reported. That is why you cannot send games or ask for new friends now.']))] : []),
      ...(me.reports?.list.length || me.reports?.blocked.length ? [reportBox(me)] : []),
      ...(me.gifts?.length ? [giftBox(me)] : []),
      ...(me.role ? [roleBox(me)] : []),
      el('section', 'friends-box', '',
        ...list(['Wil je vriend zijn', 'Wants to be your friend'], me.asked.map((one) => el('li', '', '', face(one.avatar), el('b', '', one.name), button(['Ja', 'Yes'], change('ja', { id: one.id })), button(['Nee', 'No'], change('nee', { id: one.id }), 'friends-small'), reportButton(one)))),
        el('h2', '', ['Vrienden', 'Friends']),
        friends.length ? el('ul', 'friends-list', '', ...friends) : el('p', '', ['Nog niemand. Wissel je code uit met iemand!', 'Nobody yet. Swap codes with somebody!']),
        ...list(['Wacht op antwoord', 'Waiting for an answer'], me.waiting.map((one) => el('li', '', '', el('b', '', one.code), button(['Laat maar', 'Never mind'], change('nee', { id: one.id }), 'friends-small'))))),
      el('details', 'friends-box', '',
        el('summary', '', ['Mijn account', 'My account']),
        form(['Andere naam', 'Another name'], async (name) => showMe((await ask('naam', { name })).me), ['Bewaren', 'Save'], { name: 'nickname', minLength: 2, maxLength: 20 }),
        el('p', '', me.isDiscord
          ? ['We bewaren je naam, je avatars en tekeningen, je prestaties, je Miebux, je wormpjestuin, je Discord-nummer, wie je vrienden zijn en games die je naar een vriend stuurt, tot die ze weghaalt. Meer niet.', 'We keep your name, your avatars and drawings, your achievements, your Miebux, your worm garden, your Discord number, who your friends are, and games you send to a friend, until they remove them. Nothing else.']
          : ['We bewaren je bijnaam, je avatars en tekeningen, je prestaties, je Miebux, je wormpjestuin, wie je vrienden zijn en games die je naar een vriend stuurt, tot die ze weghaalt. Meer niet. Heb je je herstelcode nog? Zonder die code kun je na het uitloggen niet meer terug.', 'We keep your nickname, your avatars and drawings, your achievements, your Miebux, your worm garden, who your friends are, and games you send to a friend, until they remove them. Nothing else. Do you still have your recovery code? Without it you cannot get back in after logging out.']),
        el('div', 'friends-buttons', '',
          sure(['Uitloggen', 'Log out'], async () => { await ask('uit'); logout(); }),
          sure(['Account verwijderen', 'Delete account'], async () => { await ask('weg'); window.Miebux?.forget(); logout(); tell(['Alles is weg. Tot ziens!', 'Everything is gone. Goodbye!']); }))),
    );
    body.querySelector('.friends-me a').href = '/avatar';
  }

  // New requests and who is online, without closing what you are typing in
  async function refresh() {
    if (document.hidden || !hasToken() || !body.querySelector('.friends-list, details')) return;
    try {
      const { me } = await ask('ik');
      const isBusy = body.querySelector('details')?.open || [...body.querySelectorAll('input')].some((input) => input.value) || body.querySelector('[data-sure], select:focus');
      if (!isBusy && JSON.stringify(me) !== shown) showMe(me);
    } catch (error) {
      if (error.message === 'login') logout();
    }
  }
  setInterval(refresh, 60000);
  document.addEventListener('visibilitychange', refresh);

  (async function start() {
    const back = new URLSearchParams(location.hash.slice(1));
    if (location.hash) history.replaceState(null, '', location.pathname + location.search); // not in the history
    try {
      if (back.has('code')) {
        const ticket = sessionStorage.getItem(TICKET);
        sessionStorage.removeItem(TICKET);
        return login(await ask('discord', { code: back.get('code'), ticket }));
      }
      if (hasToken()) {
        const { me } = await ask('ik');
        showMe(me);
        return picture(me);
      }
      showStart();
      if (back.has('fout')) tell(ERRORS.discord);
    } catch (error) {
      if (error.message === 'login') logout();
      else if (error.message === 'offline' && hasToken()) body.replaceChildren(button(['Opnieuw proberen', 'Try again'], async () => showMe((await ask('ik')).me)));
      else showStart();
      tell(ERRORS[error.message] || ERRORS.offline);
    }
  })();
})();
