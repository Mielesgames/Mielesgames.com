// Walking down the street together: everybody who is player 1 (js/speler.js) sees the others who are. The server is in
// server/, on Cloudflare. No server, or no connection? Then you walk alone, and nothing else changes.
//
// No chat: the others can only say one of LINES, and the server only passes on its number. They are called "Speler 2" and so
// on. Only friends of /vrienden see each other's name, when both are logged in: the server decides that.
window.Samen = (function () {
  // The address of the server. Empty: everybody walks alone
  const SERVER = 'wss://mielesgames.mielesgames.workers.dev';
  const LINES = [
    ['Hoi!', 'Hi!'],
    ['Volg mij!', 'Follow me!'],
    ['Wacht op mij!', 'Wait for me!'],
    ['Hahaha!', 'Hahaha!'],
    ['Kijk hier!', 'Look here!'],
    ['Goed zo!', 'Nice!'],
    ['Oeps.', 'Oops.'],
    ['Doei!', 'Bye!'],
  ];
  const EVERY = 125; // milliseconds between two messages
  const SILENT = 1500; // milliseconds: who walks tells so all the time. Nothing heard? Then he stands still
  const ALONE = 3000; // nobody to see it: the free server counts messages

  // Every screen has another width. A place is -1 to 0 in the land on the left, 0 to 1 on the homepage, 1 to 2 on the right
  function toPlace(x, home) {
    const { left, right } = window.Wereld.edges();
    const width = home.clientWidth;
    if (x < 0) return -(x / left);
    return x > width ? 1 + (x - width) / (right - width) : x / width;
  }
  function toX(p, home) {
    const { left, right } = window.Wereld.edges();
    const width = home.clientWidth;
    if (p < 0) return -p * left;
    return p > 1 ? width + (p - 1) * (right - width) : p * width;
  }

  // Player 1 starts. Gives back what js/speler.js calls: every frame, for a line, and at the end
  function join({ me, home, walkers, add, say, size, begin }) {
    // On this pc, with npx wrangler dev in server/: http://localhost:8765/?server=ws://localhost:8787
    const local = location.hostname === 'localhost' && new URLSearchParams(location.search).get('server');
    const server = local || SERVER;
    if (!server || !window.Wereld) return null;
    const others = new Map(); // id: { goal, w }
    let socket;
    let isOpen = false;
    let sent = '';
    let before = 0;
    let number = 1;
    try {
      socket = new WebSocket(`${server}/straat`);
    } catch {
      return null;
    }
    const send = (message) => { if (isOpen) socket.send(JSON.stringify(message)); };

    // Somebody else, moved by what the server says
    function* following(one) {
      const { w } = one;
      let time = 0;
      while (others.has(one.id)) {
        const dt = yield;
        time += dt;
        const { goal } = one;
        const x = toX(goal.p, home);
        const soft = Math.min(1, dt * 10);
        w.x = Math.abs(x - w.x) > 500 ? x : w.x + (x - w.x) * soft;
        w.lift = Math.abs(goal.h * size() - w.lift) < 0.5 ? goal.h * size() : w.lift + (goal.h * size() - w.lift) * Math.min(1, dt * 16);
        w.dir = goal.d;
        const isMoving = goal.w && performance.now() - one.heard < SILENT;
        if (goal.b && !one.low) Object.assign(one, { down: 0, crawled: 0 });
        if (goal.b && goal.b !== one.low) one.slid = 0;
        one.low = goal.b || 0; // js/bukken.js: 1 ducks, 2 slides
        if (one.low) one.kind = one.low === 2 ? 'slide' : 'crouch';
        one.down = Math.min(1, Math.max(0, (one.down || 0) + (one.low ? 1 : -1) * dt * 8));
        one.slid = (one.slid || 0) + dt;
        if (isMoving) one.crawled = (one.crawled || 0) + dt * 1.3;
        if (w.lift > 4) {
          w.pose = Avatar.move(w.person.avatar, 'jump', 0.5);
        } else if (one.down) {
          w.pose = Avatar.move(w.person.avatar, one.kind, one.down, one.kind === 'slide' ? one.slid : one.crawled);
        } else if (isMoving) {
          w.step += dt * 13;
          w.pose = Avatar.move(w.person.avatar, 'walk', w.step / (Math.PI * 2));
        } else {
          w.pose = Avatar.move(w.person.avatar, 'idle', time / 2.6);
        }
      }
      w.isPlayer = false; // walks on, and out of sight
      w.el.classList.remove('is-other');
      w.el.querySelector('b')?.remove(); // or it looks like the player is still here
    }

    // Only on the label. With the name of the person he would do what js/vrienden.js has for that name
    function label(one) {
      const el = one.w?.el.querySelector('b');
      if (!one.name || !el) return;
      el.textContent = one.name;
      one.w.el.classList.add('is-friend');
    }

    // What a friend drew himself. Until it is here you see the ordinary part
    function redraw(one) {
      if (!one.worn || !one.w) return;
      const { w } = one;
      const avatar = Avatar.drawings.wear(w.person.avatar, one.worn);
      one.worn = null;
      Avatar.layers(avatar).then((parts) => { if (others.get(one.id) === one) { w.person.avatar = avatar; Object.assign(w, { parts, tall: 0 }); } }).catch(() => {});
    }

    async function enter({ id, avatar, ...goal }) {
      if (others.has(id)) return;
      const one = { id, goal, w: null, heard: performance.now() };
      others.set(id, one);
      number += 1;
      const nl = document.documentElement.lang !== 'en';
      try {
        const clean = Avatar.clean(avatar);
        const w = await add({ avatar: clean, name: `${nl ? 'Speler' : 'Player'} ${number}`, lines: [LINES[0]] }, toX(goal.p, home));
        if (others.get(id) !== one || socket.readyState !== WebSocket.OPEN) { // gone already
          others.delete(id);
          return;
        }
        one.w = w;
        w.isPlayer = true;
        w.el.classList.add('is-other');
        label(one);
        redraw(one);
        begin(w, following(one));
      } catch {
        others.delete(id);
      }
    }

    socket.addEventListener('open', () => {
      isOpen = true;
      const { skin, parts, moves, odd, hat } = Avatar.clean(me.person.avatar);
      let pas;
      try { pas = localStorage.getItem('mieles-account') || undefined; } catch { /* no storage */ }
      send({ t: 'hoi', avatar: { skin, parts, moves, odd, hat }, pas }); // not the name. pas: js/profiel.js, for the names of friends
    });
    socket.addEventListener('message', ({ data }) => {
      let message;
      try {
        message = JSON.parse(data);
      } catch {
        return;
      }
      const one = others.get(message.id);
      if (message.t === 'welkom') message.wie.forEach(enter);
      else if (message.t === 'erbij') {
        before = 0; // tell the new one right away where I am
        enter(message.wie);
      }
      else if (message.t === 'ga' && one) Object.assign(one, { goal: message, heard: performance.now() });
      else if (message.t === 'zin' && one?.w && LINES[message.n]) say(one.w, LINES[message.n], 2.4);
      else if (message.t === 'naam' && one) {
        one.name = String(message.naam).slice(0, 20);
        label(one);
        one.worn = message.tekeningen;
        redraw(one);
      } else if (message.t === 'weg') others.delete(message.id);
    });
    socket.addEventListener('close', () => {
      isOpen = false;
      others.clear();
    });

    const tell = (isWalking, low = 0) => ({ t: 'ga', p: Math.round(toPlace(me.x, home) * 10000) / 10000, h: Math.round(me.lift / size()), d: me.dir, w: isWalking ? 1 : 0, b: low });

    return {
      LINES,
      count: () => others.size,
      isOpen: () => isOpen,
      move(isWalking, low = 0) {
        const now = performance.now();
        if (!isOpen || now - before < (others.size ? EVERY : ALONE)) return;
        const message = tell(isWalking, low);
        const data = JSON.stringify(message);
        if (data === sent) return; // stands still: nothing to tell
        sent = data;
        before = now;
        send(message);
      },
      // Right now, without waiting for the next frame
      halt() {
        const message = { ...tell(false), h: 0 };
        sent = JSON.stringify(message);
        send(message);
      },
      speak(n) {
        say(me, LINES[n], 2.4);
        send({ t: 'zin', n });
      },
      leave() {
        others.clear();
        socket.close();
      },
    };
  }

  return { LINES, join, toPlace, toX };
})();
