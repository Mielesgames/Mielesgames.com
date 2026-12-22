// The focus clock on /gereedschap#focus: work for a while, then a break, and a punch card of what you did.
//
// The state is in localStorage and has the time at which the block ends. So the clock is still right after a reload,
// in a second tab, or when the laptop was closed. settle() catches up with everything that happened meanwhile.

(function () {
  const { both, unlock, read, write, toast } = window.Eggs;
  const $ = (id) => document.getElementById(id);
  const STATE = 'focus';
  const CARD = 'focus-kaart';
  const LIMITS = { work: [1, 180, 25], rest: [1, 60, 5] }; // minutes: least, most, standard
  const MINUTE = 60000;
  const LONG = 3; // the break after every fourth block is this many times as long

  // Without storage (private mode) the clock still works, but only in this page
  let memory = {};
  const get = (key, fallback) => read(key, null) ?? memory[key] ?? fallback;
  const set = (key, value) => {
    memory[key] = value;
    write(key, value);
  };

  // phase: 'idle', 'work' or 'rest'. A running clock has end, a paused one has left (both in milliseconds)
  const state = () => ({ phase: 'idle', work: LIMITS.work[2], rest: LIMITS.rest[2], ...get(STATE, {}) });
  const change = (changes) => set(STATE, { ...state(), ...changes });
  const card = () => get(CARD, []);
  const isToday = (entry) => new Date(entry.end).toDateString() === new Date(Date.now()).toDateString();
  const left = (s) => (s.left ?? s.end - Date.now());

  function punch(s, end, minutes) {
    set(CARD, [...card(), { task: s.task || '', start: s.start, end, minutes }].slice(-500));
  }

  // Ends every block whose time is over. Returns the last thing that happened: 'work', 'rest' or null
  function settle() {
    let happened = null;
    for (let s = state(); s.phase !== 'idle' && s.left == null && Date.now() >= s.end; s = state()) {
      happened = s.phase;
      if (s.phase === 'work') {
        punch(s, s.end, s.work);
        const blocks = (s.blocks || 0) + 1;
        const length = s.rest * (blocks % 4 ? 1 : LONG) * MINUTE;
        change({ phase: 'rest', blocks, length, end: s.end + length });
        unlock('focus');
      } else {
        change({ phase: 'idle', end: null });
      }
    }
    return happened;
  }

  // ---------- sound: a factory whistle ----------
  let audio;
  function wakeAudio() { // a browser only allows sound after a click
    try {
      audio = audio || new AudioContext();
      audio.resume();
    } catch {
      // No sound
    }
  }
  function whistle(isLong) {
    if (!audio || !$('focus-sound').checked) return;
    const at = audio.currentTime;
    const time = isLong ? 1.6 : 0.7;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.09, at + 0.12);
    gain.gain.setValueAtTime(0.09, at + time - 0.2);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + time);
    gain.connect(audio.destination);
    for (const pitch of [523, 659, 784]) {
      const wave = audio.createOscillator();
      wave.type = 'triangle';
      wave.frequency.setValueAtTime(pitch * 0.8, at);
      wave.frequency.exponentialRampToValueAtTime(pitch, at + 0.18);
      wave.connect(gain);
      wave.start(at);
      wave.stop(at + time);
    }
  }

  function tell(happened) {
    const text = happened === 'work'
      ? ['Pauze! Sta even op. Pak wat te eten, liefst vlees.', 'Break! Stand up for a moment. Get some food, preferably meat.']
      : ['De pauze is voorbij. Klok maar weer in.', 'The break is over. Time to clock in again.'];
    whistle(happened === 'work');
    toast(happened === 'work' ? '🍖' : '⏰', both(['Focusklok', 'Focus clock']), both(text));
    if (document.hidden && window.Notification?.permission === 'granted' && $('focus-notify').checked) {
      try {
        new Notification(getLanguage() === 'nl' ? text[0] : text[1], { icon: '/assets/Icons/mielesgames.png', tag: 'focus' });
      } catch {
        // Phones do not allow this from a page
      }
    }
  }

  // ---------- what you see ----------
  const clock = $('focus-clock');
  const ctx = clock.getContext('2d');
  // A pixel clock: the coloured part is the time that is left
  function drawClock(part, color) {
    const size = clock.width;
    const middle = (size - 1) / 2;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x - middle;
        const dy = y - middle;
        const r = Math.hypot(dx, dy);
        const turn = (Math.atan2(dx, -dy) / (Math.PI * 2) + 1) % 1; // 0 is twelve o'clock
        const nearest = Math.abs(((turn * 12 + 0.5) % 1) - 0.5) * r;
        ctx.fillStyle = r > middle + 0.3 ? 'transparent'
          : r > middle - 2 ? '#ad7600'
            : r > middle - 5 && nearest < 1.4 ? '#1d1336'
              : r < 1.6 ? '#1d1336'
                : turn < part ? color : '#f4f1ea';
        ctx.clearRect(x, y, 1, 1);
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  const clean = (text) => text.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  const hour = (time) => new Date(time).toLocaleTimeString('nl', { hour: '2-digit', minute: '2-digit' });

  function showCard() {
    const today = card().filter(isToday);
    const total = today.reduce((sum, entry) => sum + entry.minutes, 0);
    $('focus-card').innerHTML = today.map((entry) => `<tr><td>${hour(entry.start)}-${hour(entry.end)}</td><td>${clean(entry.task) || both(['Iets', 'Something'])}</td><td>${entry.minutes} min</td></tr>`).join('');
    $('focus-total').innerHTML = !today.length ? both(['Nog niks geprikt vandaag.', 'Nothing punched today.'])
      : both([`Vandaag: ${today.length} ${today.length === 1 ? 'blok' : 'blokken'}, ${Math.floor(total / 60)} uur en ${total % 60} minuten.`, `Today: ${today.length} ${today.length === 1 ? 'block' : 'blocks'}, ${Math.floor(total / 60)} hours and ${total % 60} minutes.`]);
    $('focus-tools').hidden = !card().length;
  }

  let shown;
  function show() {
    const s = state();
    const isIdle = s.phase === 'idle';
    const seconds = isIdle ? s.work * 60 : Math.max(0, Math.ceil(left(s) / 1000));
    const time = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
    $('focus-time').textContent = time;
    drawClock(isIdle ? 1 : Math.min(1, (seconds * 1000) / s.length), s.phase === 'rest' ? '#6fd0ff' : '#c4cd26');

    // The time is also in the tab, so you see it while you work
    const title = document.querySelector('title');
    document.title = isIdle ? title.dataset[getLanguage()] : `${s.left == null ? '' : '⏸ '}${time} ${s.phase === 'work' ? s.task || 'Focus' : '🍖'}`;

    // The rest only when something changed, so a screen reader and the input are left alone
    const now = JSON.stringify([s, card().length, new Date(Date.now()).toDateString()]);
    if (now === shown) return;
    shown = now;
    $('focus-phase').innerHTML = both(s.left != null ? ['Gepauzeerd', 'Paused'] : isIdle ? ['Klaar om te beginnen', 'Ready to start'] : s.phase === 'work' ? ['Aan het werk', 'Working'] : ['Pauze', 'Break']);
    $('focus-start').hidden = s.phase === 'work';
    $('focus-pause').hidden = isIdle;
    $('focus-pause').innerHTML = both(s.left != null ? ['Verder', 'Continue'] : ['Pauzeren', 'Pause']);
    $('focus-stop').hidden = isIdle;
    $('focus-stop').innerHTML = both(s.phase === 'rest' ? ['Pauze overslaan', 'Skip the break'] : ['Uitklokken', 'Clock out']);
    for (const name of ['work', 'rest']) if (document.activeElement !== $(`focus-${name}`)) $(`focus-${name}`).value = s[name];
    if (document.activeElement !== $('focus-task')) $('focus-task').value = s.task || '';
    showCard();
  }

  function tick() {
    const happened = settle();
    if (happened) tell(happened);
    show();
    keepTicking();
  }

  // Browsers slow down the timers of a tab you do not look at, but not those of a worker
  let worker;
  function keepTicking() {
    const isRunning = state().phase !== 'idle' && state().left == null;
    if (isRunning && !worker) {
      const url = URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 500)'], { type: 'text/javascript' }));
      worker = new Worker(url);
      URL.revokeObjectURL(url);
      worker.onmessage = tick;
    } else if (!isRunning && worker) {
      worker.terminate();
      worker = null;
    }
  }

  // ---------- buttons ----------
  $('focus-form').addEventListener('submit', (event) => {
    event.preventDefault();
    if (state().phase === 'work') return;
    wakeAudio();
    const now = Date.now();
    const length = state().work * MINUTE;
    change({ phase: 'work', task: $('focus-task').value.trim(), start: now, end: now + length, length, left: null });
    document.activeElement?.blur();
    tick();
  });

  $('focus-pause').addEventListener('click', () => {
    wakeAudio();
    settle();
    const s = state();
    if (s.phase === 'idle') return tick();
    change(s.left != null ? { end: Date.now() + s.left, left: null } : { left: s.end - Date.now(), end: null });
    tick();
  });

  $('focus-stop').addEventListener('click', () => {
    settle();
    const s = state();
    // Clocking out early also counts, for the minutes you did work
    if (s.phase === 'work') {
      const minutes = Math.floor((s.length - left(s)) / MINUTE);
      if (minutes >= 1) punch(s, Date.now(), minutes);
      else toast('⏱️', both(['Dat was snel', 'That was quick']), both(['Minder dan een minuut telt niet mee.', 'Less than a minute does not count.']));
    }
    change({ phase: 'idle', end: null, left: null });
    tick();
  });

  // The task can change while the clock runs: the card gets the last text
  $('focus-task').addEventListener('input', () => change({ task: $('focus-task').value.trim() }));

  for (const name of ['work', 'rest']) {
    $(`focus-${name}`).addEventListener('change', (event) => {
      const [least, most, standard] = LIMITS[name];
      const value = Math.min(most, Math.max(least, Math.round(Number(event.target.value)) || standard));
      event.target.value = value;
      // A running block keeps its own length, so work cannot change then
      if (name === 'rest' || state().phase !== 'work') change({ [name]: value });
      else event.target.value = state().work;
      show();
    });
  }

  for (const name of ['sound', 'notify']) {
    const box = $(`focus-${name}`);
    const key = `focus-${name}`;
    box.checked = get(key, name === 'sound') && (name === 'sound' || window.Notification?.permission === 'granted');
    box.addEventListener('change', async () => {
      if (name === 'sound') wakeAudio();
      if (name === 'notify' && box.checked) {
        const answer = window.Notification ? await Notification.requestPermission() : 'denied';
        if (answer !== 'granted') {
          box.checked = false;
          toast('🔕', both(['Geen meldingen', 'No notifications']), both(['Je browser staat ze niet toe voor deze site.', 'Your browser does not allow them for this site.']));
        }
      }
      set(key, box.checked);
    });
  }

  // Two clicks, so nobody loses the card by accident
  let isSure = false;
  const calmDown = () => {
    isSure = false;
    $('focus-clear').innerHTML = both(['Hele prikkaart leegmaken', 'Clear the whole punch card']);
  };
  $('focus-clear').addEventListener('blur', calmDown);
  $('focus-clear').addEventListener('click', () => {
    if (!isSure) {
      isSure = true;
      $('focus-clear').innerHTML = both(['Echt alles, ook van andere dagen? Klik nog een keer', 'Really everything, other days too? Click again']);
      return;
    }
    set(CARD, []);
    calmDown();
    show();
  });

  window.addEventListener('storage', (event) => (event.key === STATE || event.key === CARD) && tick());
  window.addEventListener('pageshow', tick);
  document.addEventListener('visibilitychange', () => document.hidden || tick());
  calmDown();
  tick();
})();
