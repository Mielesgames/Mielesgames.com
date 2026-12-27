// Friends of /vrienden who play the same .mggame at the same moment see each other in it. There is no code and no lobby: the
// server (server/src/speeltuin.js) finds them, because the checksum of their game is the same. Everybody plays his own game;
// only where you are goes to the others. Standing on a button works for your friends too, because their game knows where you are.
//
//   SpelSamen.join(game, avatar)   null when this game or this visitor can not do that
//     .people      who is here: [{ name, parts, avatar, p, says }], p looks like g.player of spel-motor.js
//     .move(g)     every frame: tell where I am      .follow(passed)   every frame: move the others
//     .speak(n)    one of LINES                      .leave()
window.SpelSamen = (() => {
  const SERVER = window.Figuren.SERVER.replace(/^http/, 'ws');
  const { LINES } = window.Samen;
  const EVERY = 125; // milliseconds between two messages
  const SAID = 2400;
  const POSES = ['idle', 'walk', 'jump', 'swim', 'climb', 'won', 'crouch', 'slide']; // the server knows how many
  const MOVING = { walk: 5, swim: 5, climb: 5, crouch: 2.8 }; // cells per second, for the legs
  const KEY = 'spel-alleen';
  const store = { get: () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } }, set: (isAlone) => { try { localStorage.setItem(KEY, isAlone ? '1' : '0'); } catch { /* then only now */ } } };
  let isAlone = store.get();

  // The same game gives the same text, in whatever order its settings are
  const sorted = (value) => (Array.isArray(value) ? value.map(sorted) : value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map((key) => [key, sorted(value[key])])) : value);
  async function checksum(game) {
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(sorted(Blokken.clean(game)))));
    return [...new Uint8Array(bytes)].slice(0, 16).map((byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  const canJoin = (game) => window.Profiel.hasToken() && !['mouse', 'aim'].includes(game.control);

  function poseOf(g) {
    const p = g.player;
    if (g.state === 'won') return 5;
    if (p.isSwimming) return 3;
    if (p.isClimbing) return 4;
    if (p.isLow) return p.isSliding ? 7 : 6;
    if (Motor.isSide(g) && !p.isDown) return 2;
    return p.isMoving ? 1 : 0;
  }

  function join(game, avatar, { onEnter = () => {} } = {}) {
    if (isAlone || !canJoin(game)) return null;
    const people = [];
    let socket = null;
    let isGone = false;
    let sent = '';
    let before = 0;
    const find = (id) => people.find((one) => one.id === id);
    const send = (message) => { if (socket?.readyState === 1) socket.send(JSON.stringify(message)); };

    function enter({ id, name, avatar: input, ...goal }) {
      if (find(id)) return;
      const clean = Avatar.clean(input);
      const one = { id, name: String(name).slice(0, 20), avatar: clean, parts: null, says: null, goal, isNew: true, p: { x: goal.x, y: goal.y, w: 0, h: 0, vx: 0, vy: 0, dir: 1, angle: 0, safe: 0, walked: 0 } };
      people.push(one);
      Avatar.layers(clean).then((parts) => { one.parts = parts; }).catch(() => {});
      sent = ''; // tell the new one right away where I am
      before = 0;
      onEnter(one);
    }
    function hear({ data }) {
      let message;
      try {
        message = JSON.parse(data);
      } catch {
        return;
      }
      const one = find(message.id);
      if (message.t === 'erbij') enter(message.wie);
      else if (message.t === 'ga' && one) one.goal = message;
      else if (message.t === 'zin' && one && LINES[message.n]) one.says = { text: LINES[message.n], until: performance.now() + SAID };
      else if (message.t === 'weg' && one) people.splice(people.indexOf(one), 1);
    }
    checksum(game).then((id) => {
      if (isGone) return;
      socket = new WebSocket(`${SERVER}/samen/${id}`);
      socket.addEventListener('open', () => {
        const { skin, parts, moves, odd, hat } = Avatar.clean(avatar);
        send({ t: 'hoi', pas: window.Profiel.token(), avatar: { skin, parts, moves, odd, hat } }); // the server knows the name
      });
      socket.addEventListener('message', hear);
      socket.addEventListener('close', () => { people.length = 0; });
    }).catch(() => {}); // then you play alone

    return {
      people,
      mine: null, // what I say
      move(g) {
        const now = performance.now();
        if (!people.length || now - before < EVERY) return; // nobody to see it: the free server counts messages
        const p = g.player;
        const round = (value) => Math.round(value * 100) / 100;
        const message = { t: 'ga', x: round(p.x), y: round(p.y + p.h - p.base[1] * p.size), d: p.dir, a: round(Math.atan2(Math.sin(p.angle), Math.cos(p.angle))), m: poseOf(g) };
        const data = JSON.stringify(message);
        if (data === sent) return; // stands still
        sent = data;
        before = now;
        send(message);
      },
      follow(g, passed) {
        for (const one of people) {
          const { p, goal } = one;
          const pose = POSES[goal.m] || 'idle';
          const [dx, dy] = [goal.x - p.x, goal.y - p.y];
          const soft = one.isNew || Math.hypot(dx, dy) > 4 ? 1 : Math.min(1, passed * 12); // through a portal, or back to the start
          one.isNew = false;
          const turn = Math.atan2(Math.sin(goal.a - p.angle), Math.cos(goal.a - p.angle));
          Object.assign(p, {
            w: g.player.w, h: g.player.base[1] * g.player.size, x: p.x + dx * soft, y: p.y + dy * soft, dir: goal.d, angle: p.angle + turn * soft,
            vy: soft === 1 ? 0 : dy * 12, walked: p.walked + (MOVING[pose] || 0) * passed,
            isDown: pose !== 'jump', isMoving: pose === 'walk', isSwimming: pose === 'swim', isClimbing: pose === 'climb', isWinning: pose === 'won',
            isSliding: pose === 'slide', lowness: Math.max(0, Math.min(1, (p.lowness || 0) + (['crouch', 'slide'].includes(pose) ? 1 : -1) * passed * 10)), slid: pose === 'slide' ? (p.slid || 0) + passed : 0,
          });
        }
      },
      speak(n) {
        this.mine = { text: LINES[n], until: performance.now() + SAID };
        send({ t: 'zin', n });
      },
      leave() {
        isGone = true;
        people.length = 0;
        socket?.close();
      },
    };
  }

  return { LINES, join, canJoin, checksum, isAlone: () => isAlone, setAlone(value) { isAlone = value; store.set(value); } };
})();
