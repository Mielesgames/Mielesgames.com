// Player 1 in the arcade: whoever walks through the door of the homepage (js/speler.js) walks on here, past the machines. The
// row of machines moves along. Walk out on the left, and you are back on the street. js/speelhal.js loads this and lends its
// tools. In the console: mieles.speelhal('speler').
window.SpeelhalSpeler = function ({ room, row, floor, visitors, add, say, left }) {
  const { both, unlock } = window.Eggs;
  const FLAG = 'mieles-loopt'; // 'binnen' or 'buiten': where he comes walking in on the next page
  const SPEED = 330; // pixels per second
  const JUMP = 1020; // high enough to hit a button with his head
  const FALL = 2300;
  const KEYS = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'jump', w: 'jump', ' ': 'jump', ArrowDown: 'down', s: 'down', e: 'use', Enter: 'use', Escape: 'stop' };
  const HELLO = [
    ['Zoek je een kast? Ze staan overal.', 'Looking for a machine? They are everywhere.'],
    ['Jij loopt ook tegen je zin hè?', 'You are not walking by choice either, are you?'],
    ['Druk op E. Dat zeggen ze altijd.', 'Press E. That is what they always say.'],
    ['Ik sta niet in de weg. Ik sta in de rij.', 'I am not in the way. I am in the queue.'],
  ];
  const HEAD = Avatar.HEIGHT / (Avatar.HEIGHT + 110); // his part of the canvas, the rest is room for his arms and legs
  const keys = { left: false, right: false, jump: false, down: false };
  const { machines } = window.Arcade; // only those of the category that is chosen
  let player = null;
  let panel;

  // On the carpet: where you see the middle of the row when it is not scrolled, and so where machine 0 is
  const center = () => row.offsetLeft - floor.offsetLeft + row.clientWidth / 2;
  const step = () => machines[0].getBoundingClientRect().width;
  const machineAt = (x) => {
    const number = Math.round((x - center()) / step());
    return Math.abs(x - center() - number * step()) < 170 ? machines[number] : null;
  };
  const isBusy = () => Boolean(document.querySelector(':popover-open'));

  function press(event) {
    const key = KEYS[event.key.length === 1 ? event.key.toLowerCase() : event.key];
    if (key in keys && event.type === 'keyup') keys[key] = false; // letting go always counts
    if (!key || event.ctrlKey || event.metaKey || event.altKey || isBusy()) return;
    // Enter and space on a button of a machine are for that button
    if ((event.key === 'Enter' || event.key === ' ') && document.activeElement?.closest('a, button')) return;
    const isDown = event.type === 'keydown';
    event.preventDefault();
    event.stopPropagation(); // js/games.js goes to the next machine with the arrows
    if (key === 'stop') { if (isDown) stop(); } else if (key === 'use') { if (isDown && !event.repeat) use(); } else keys[key] = isDown;
  }
  const letGo = () => Object.assign(keys, { left: false, right: false, jump: false, down: false });

  function use() {
    if (!player) return;
    const machine = machineAt(player.x);
    if (machine) {
      machine.querySelector('.machine-controls a').click();
      return;
    }
    const other = visitors.find((one) => one !== player && !one.act && Math.abs(one.x - player.x) < 150);
    if (other) {
      other.dir = Math.sign(player.x - other.x) || 1;
      say(other, HELLO[Math.floor(Math.random() * HELLO.length)], 2.8);
    } else {
      say(player, ['Hier is niks. Alleen tapijt.', 'There is nothing here. Only carpet.'], 1.8);
    }
  }

  // Like a block in an old game: with his head against a button of a machine is a click on it. rise: how much he went up just now
  function bump(w, rise) {
    const feet = w.el.getBoundingClientRect();
    const head = feet.bottom - w.el.querySelector('canvas').offsetHeight * HEAD - rise; // where it is now, js/speelhal.js draws it after this
    const button = [...room.querySelectorAll('.machine:not([hidden]) .machine-controls .pixel-button')].find((one) => {
      const box = one.getBoundingClientRect();
      return feet.left > box.left - 12 && feet.left < box.right + 12 && head <= box.bottom && head + rise > box.bottom - 1;
    });
    if (!button || button.classList.contains('is-bumped')) return false;
    button.classList.add('is-bumped');
    letGo();
    setTimeout(() => {
      button.classList.remove('is-bumped');
      if (player === w && !isBusy()) button.click();
    }, 380);
    return true;
  }

  function go(where, to) {
    try { sessionStorage.setItem(FLAG, where); } catch { /* no storage: then he does not walk on */ }
    location.href = to;
  }

  function* playing(w) {
    const low = window.Bukken();
    let speed = 0; // up
    let jump = 0;
    let time = 0;
    let push = 0; // how long he has been walking against the wall on the left
    while (player === w) {
      const dt = yield;
      time += dt;
      const way = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      const pace = low.step(dt, { down: keys.down, way, can: w.lift === 0 && !keys.jump });
      if (way && !low.isSliding) w.dir = way;
      const most = center() + (machines.length - 1) * step() + row.clientWidth / 2 - 60;
      w.x = Math.min(most, Math.max(50, w.x + pace * SPEED * dt));
      push = way < 0 && w.x <= 50 ? push + dt : 0;
      if (push > 0.35) {
        push = -99;
        go('buiten', '/');
      }
      if (keys.jump && w.lift === 0) {
        speed = JUMP;
        jump = 0;
      }
      if (speed || w.lift > 0) {
        speed -= FALL * dt;
        jump += dt;
        const before = w.lift;
        w.lift = Math.max(0, w.lift + speed * dt);
        if (speed > 0 && bump(w, w.lift - before)) speed = -160;
        if (w.lift === 0) speed = 0;
        w.pose = Avatar.move(w.person.avatar, 'jump', Math.min(1, jump / ((2 * JUMP) / FALL)));
      } else if (low.amount) {
        w.pose = low.pose(w.person.avatar);
      } else if (way) {
        w.step += dt * SPEED * 0.035;
        w.pose = Avatar.move(w.person.avatar, 'walk', w.step / (Math.PI * 2));
      } else {
        w.pose = Avatar.move(w.person.avatar, 'idle', time / 2.6);
      }
      // The row follows him. When he stands still you can look around
      if (pace) row.scrollLeft += (Math.max(0, w.x - center()) - left()) * Math.min(1, dt * 9);
    }
    w.lift = 0;
    w.isPlayer = false; // from here he walks on by himself
  }

  function showPanel() {
    panel = document.createElement('div');
    panel.className = 'player-panel';
    panel.innerHTML = `
      <p class="player-help">${both(['Pijltjes: lopen. Spatie: springen, ook tegen een knop. Omlaag: bukken. E: spelen. Naar buiten: helemaal links.', 'Arrows: walk. Space: jump, also against a button. Down: duck. E: play. Outside: all the way to the left.'])}</p>
      <button type="button" class="player-stop">Stop</button>
      <div class="player-pad">
        <button type="button" data-key="left" aria-label="←"></button><button type="button" data-key="right" aria-label="→"></button>
        <button type="button" data-key="use">E</button><button type="button" data-key="down" aria-label="↓"></button><button type="button" data-key="jump" aria-label="↑"></button>
      </div>`;
    panel.querySelector('.player-stop').addEventListener('click', stop);
    for (const el of panel.querySelectorAll('[data-key]')) {
      const { key } = el.dataset;
      el.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        if (key === 'use') return use();
        keys[key] = true;
        el.setPointerCapture(event.pointerId);
      });
      for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(end, () => { if (key !== 'use') keys[key] = false; });
      el.addEventListener('contextmenu', (event) => event.preventDefault());
    }
    room.append(panel);
  }

  let isStarting = false;
  async function start() {
    if (player || isStarting) return;
    isStarting = true;
    try {
      const nl = document.documentElement.lang !== 'en';
      const avatar = Avatar.saved() ? Avatar.load() : Avatar.random();
      const w = await add({ avatar, name: nl ? 'Jij' : 'You', lines: [['Hé, ik loop weer zelf.', 'Hey, I can walk by myself again.']] }, left() + 90);
      player = w;
      w.isPlayer = true;
      w.el.classList.add('is-player');
      w.act = playing(w);
      window.Arcade.walk(true);
      showPanel();
      letGo();
      for (const kind of ['keydown', 'keyup']) window.addEventListener(kind, press, true);
      window.addEventListener('blur', letGo);
      say(w, ['Binnen is het groter dan buiten.', 'It is bigger on the inside.'], 2.8);
      unlock('speler');
    } catch {
      player = null;
    } finally {
      isStarting = false;
    }
  }
  function stop() {
    if (!player) return;
    say(player, ['Ik neem het weer over.', 'I will take it from here.'], 2);
    player.el.classList.remove('is-player');
    player = null;
    for (const kind of ['keydown', 'keyup']) window.removeEventListener(kind, press, true);
    window.removeEventListener('blur', letGo);
    panel.remove();
    window.Arcade.walk(false);
  }

  try {
    if (sessionStorage.getItem(FLAG) === 'binnen') {
      sessionStorage.removeItem(FLAG);
      start();
    }
  } catch {
    // No storage
  }
  return { start };
};
