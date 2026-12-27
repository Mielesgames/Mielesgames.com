// Player 1 in the arcade: whoever walks through the door of the homepage (js/speler.js) walks on here. The page
// is a hall then, with machines as big as he is (Arcade.hall in js/games.js, .is-hal in css/speelhal.css), and the board on the
// wall says what he stands in front of. Click on a machine and he walks there. Out of the door on the left, and you are back on the
// street. js/speelhal.js loads this and lends its tools. In the console: mieles.speelhal('speler').
window.SpeelhalSpeler = function ({ room, row, floor, visitors, add, say, left, tall }) {
  const { both, unlock } = window.Eggs;
  const FLAG = 'mieles-loopt'; // 'binnen' or 'buiten': where he comes walking in on the next page
  const SPEED = 330; // pixels per second
  const JUMP = 760;
  const FALL = 1900;
  const KEYS = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'jump', w: 'jump', ' ': 'jump', ArrowDown: 'down', s: 'down', e: 'use', Enter: 'use', q: 'info', Escape: 'stop' };
  const HELLO = [
    ['Zoek je een kast? Ze staan overal.', 'Looking for a machine? They are everywhere.'],
    ['Jij loopt ook tegen je zin hè?', 'You are not walking by choice either, are you?'],
    ['Druk op E. Dat zeggen ze altijd.', 'Press E. That is what they always say.'],
    ['Ik sta niet in de weg. Ik sta in de rij.', 'I am not in the way. I am in the queue.'],
  ];
  const keys = { left: false, right: false, jump: false, down: false };
  const { machines } = window.Arcade; // only those of the category that is chosen
  let player = null;
  let panel;
  let board; // on the wall: which machine this is
  let exit;
  let target = null; // where he walks to by himself, after a click

  // On the carpet: where you see the middle of the row when it is not scrolled, and so where machine 0 is
  const center = () => row.offsetLeft - floor.offsetLeft + row.clientWidth / 2;
  const step = () => machines[0].getBoundingClientRect().width;
  const machineAt = (x) => {
    const number = Math.round((x - center()) / step());
    return Math.abs(x - center() - number * step()) < step() * 0.42 ? machines[number] : null;
  };
  const DOOR = matchMedia('(max-width: 700px)').matches ? 54 : 96; // the middle of the door, on the carpet
  const isAtDoor = () => player.x < DOOR + 50;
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
    if (key === 'stop') { if (isDown) stop(); } else if (key === 'use') { if (isDown && !event.repeat) use(); } else if (key === 'info') { if (isDown && !event.repeat) info(); } else keys[key] = isDown;
  }
  const info = () => player && machineAt(player.x)?.querySelector('.machine-controls button')?.click();
  const letGo = () => Object.assign(keys, { left: false, right: false, jump: false, down: false });

  function use() {
    if (!player) return;
    if (isAtDoor()) return go('buiten', '/');
    const play = machineAt(player.x)?.querySelector('.machine-controls a');
    if (play) return play.click();
    const other = visitors.find((one) => one !== player && !one.act && Math.abs(one.x - player.x) < 150);
    if (other) {
      other.dir = Math.sign(player.x - other.x) || 1;
      say(other, HELLO[Math.floor(Math.random() * HELLO.length)], 2.8);
    } else {
      say(player, ['Hier is niks. Alleen tapijt.', 'There is nothing here. Only carpet.'], 1.8);
    }
  }

  // The board on the wall
  function showBoard() {
    const machine = isAtDoor() ? 'deur' : machineAt(player.x);
    if (board.shown === machine) return;
    board.shown = machine;
    const button = (does, key, text, isGold) => `<button type="button" class="pixel-button${isGold ? ' gold' : ''}" data-does="${does}" tabindex="-1"><kbd>${key}</kbd> ${text}</button>`;
    if (machine === 'deur') board.innerHTML = `<h2>${both(['Naar buiten', 'Outside'])}</h2><p>${both(['Terug naar de straat.', 'Back to the street.'])}</p><div>${button('use', 'E', both(['Naar buiten', 'Go outside']))}</div>`;
    else if (!machine) board.innerHTML = `<h2>${both(['Arcade', 'Arcade'])}</h2><p>${both(['Loop naar een kast, of klik erop.', 'Walk to a machine, or click on it.'])}</p>`;
    else {
      const [play, what] = [machine.querySelector('.machine-controls a'), machine.querySelector('.machine-controls button')];
      board.innerHTML = `<h2>${machine.querySelector('h2').innerHTML}</h2><p>${machine.querySelector('.machine-text p')?.innerHTML || ''}</p><div>${play ? button('use', 'E', play.innerHTML) : ''}${what ? button('info', 'Q', what.innerHTML, true) : ''}</div>`;
    }
    for (const one of machines) one.classList.toggle('is-near', one === machine);
  }
  // A click on a machine: he walks there. It never starts a game by itself
  function point(event) {
    if (!player || !event.isTrusted) return; // use() and info() click on the buttons of the machine too
    const number = machines.indexOf(event.target.closest('.machine'));
    if (number < 0 && !event.target.closest('.hal-deur')) return;
    event.preventDefault();
    event.stopPropagation();
    target = number < 0 ? DOOR : center() + number * step();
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
      if (player !== w) break; // Stop, meanwhile
      time += dt;
      let way = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      if (way || isBusy()) target = null;
      else if (target !== null) {
        if (Math.abs(target - w.x) < 8) target = null;
        else way = Math.sign(target - w.x);
      }
      const pace = low.step(dt, { down: keys.down, way, can: w.lift === 0 && !keys.jump });
      if (way && !low.isSliding) w.dir = way;
      const most = center() + (machines.length - 1) * step() + row.clientWidth / 2 - 60;
      w.x = Math.min(most, Math.max(50, w.x + pace * SPEED * dt));
      push = keys.left && w.x <= 50 ? push + dt : 0;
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
        w.lift = Math.max(0, w.lift + speed * dt);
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
      showBoard();
      if (pace) row.scrollLeft += (Math.max(0, w.x - center()) - left()) * Math.min(1, dt * 9);
    }
    w.lift = 0;
    w.isPlayer = false; // from here he walks on by himself
  }

  function showPanel() {
    panel = document.createElement('div');
    panel.className = 'player-panel';
    panel.innerHTML = `
      <p class="player-help">${both(['Pijltjes: lopen. Spatie: springen. Omlaag: bukken. E: spelen. Q: wat is dit?', 'Arrows: walk. Space: jump. Down: duck. E: play. Q: what is this?'])}</p>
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
    board = document.createElement('div');
    board.className = 'hal-bord';
    board.addEventListener('click', (event) => {
      const does = event.target.closest('[data-does]')?.dataset.does;
      if (does) (does === 'use' ? use : info)();
    });
    exit = document.createElement('button'); // the drawing is Claude's: TEKENLIJST.md
    exit.type = 'button';
    exit.tabIndex = -1;
    exit.className = 'hal-deur';
    exit.style.left = `${DOOR}px`;
    exit.innerHTML = `<span>${both(['Uitgang', 'Exit'])}</span><svg viewBox="0 0 120 200" preserveAspectRatio="none" aria-hidden="true"><g stroke="#120b24" stroke-width="6" stroke-linejoin="round"><path fill="#7a4a22" d="M4 4h112v196H4z"/><path fill="#6fb1ff" d="M18 18h84v182H18z"/><path fill="#8a83a8" d="M18 160h84v40H18z"/><path fill="#fff" stroke="none" d="M28 52h34v10H28zM36 44h18v10H36zM62 88h30v9H62zM70 81h16v9H70z"/><path fill="#a9683a" d="M102 18v182l-30-16V34z"/><circle cx="81" cy="112" r="4" fill="#f4c95d"/></g></svg>`;
    row.append(exit);
    room.append(board);
  }

  let isStarting = false;
  async function start() {
    if (player || isStarting) return;
    isStarting = true;
    try {
      const nl = document.documentElement.lang !== 'en';
      const avatar = Avatar.saved() ? Avatar.load() : Avatar.random();
      const w = await add({ avatar, name: nl ? 'Jij' : 'You', lines: [['Hé, ik loop weer zelf.', 'Hey, I can walk by myself again.']] }, left() + 200);
      player = w;
      w.isPlayer = true;
      w.el.classList.add('is-player');
      w.act = playing(w);
      window.Arcade.walk(true);
      if (!room.closest('.is-hal')) {
        window.Arcade.hall(true, tall);
        w.x = left() + 200;
      }
      showPanel();
      target = null;
      row.addEventListener('click', point, true);
      letGo();
      for (const kind of ['keydown', 'keyup']) window.addEventListener(kind, press, true);
      window.addEventListener('blur', letGo);
      say(w, ['Binnen is het groter dan buiten.', 'It is bigger on the inside.'], 2.8);
      unlock('speler');
    } catch {
      player = null;
      window.Arcade.hall(false);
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
    row.removeEventListener('click', point, true);
    for (const el of [panel, board, exit]) el.remove();
    for (const one of machines) one.classList.remove('is-near');
    window.Arcade.hall(false);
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
