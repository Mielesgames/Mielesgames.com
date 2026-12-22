// Puntkomma! (Semicolon!): a bug walks to your avatar, and typing real code pushes it back.
//
// The bug is at `distance`: 1 is far away, 0 has reached you. It gets faster with every line. A line without mistakes
// pushes it back the furthest, a wrong key brings it closer. To add code, add a line to LINES.

(function () {
  const $ = (id) => document.getElementById(id);
  const both = (nl, en) => `<span lang="nl">${nl}</span><span lang="en">${en}</span>`;
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  // seconds: how long the bug needs for the whole way at the start
  const LEVELS = {
    junior: { seconds: 40, most: 26 }, // most: the longest line at the start
    medior: { seconds: 28, most: 36 },
    senior: { seconds: 19, most: 60 },
  };
  const LINES = [
    'let coffee = 0;',
    'coffee++;',
    'return true;',
    'git push --force',
    'npm install',
    'if (!meat) return;',
    'const crew = [];',
    'while (tired) sleep();',
    'SELECT * FROM bugs;',
    'console.log("hier");',
    'console.log("hier 2");',
    'x = x || {};',
    'throw new Error("oeps");',
    'catch (e) { /* ssst */ }',
    'chmod 777 everything',
    'arr.map((x) => x * 2);',
    'const { name } = pirate;',
    'type Gear = 2 | 3 | 4 | 5;',
    'crew.push({ name: "kok" });',
    'for (let i = 0; i < 10; i++) {',
    'if (day === 5) cancel(deploy);',
    'DELETE FROM users WHERE id = 1;',
    'print(f"{coffee} kopjes")',
    'const [first, ...rest] = crew;',
    'public static void main(String[] args) {',
    'await fetch("/api/meat?size=XL");',
    'const sum = (a, b) => a + b;',
    'def eat(food: str) -> None:',
    'export default function App() {',
    'const treasure = map?.find("X") ?? null;',
    'docker run -it --rm -p 80:80 chicken',
    'expect(chicken.isEscaped).toBe(false);',
    'users.filter((u) => u.age >= 18).length;',
    'var list = new List<string> { "a", "b" };',
    'const ok = /^[a-z]+\\d{2,}$/i.test(text);',
    'setTimeout(() => { fixBug(); }, 86_400_000);',
    'git commit -m "fix" -m "fix van de fix"',
    'UPDATE bugs SET status = \'feature\';',
    'crew.sort((a, b) => b.bounty - a.bounty);',
    'const copy = JSON.parse(JSON.stringify(obj));',
    'items.reduce((acc, x) => ({ ...acc, [x.id]: x }), {});',
    'if (a && (b || !c)) { return [a, { b, c }]; }',
  ];
  const BRACES = /[{}()[\]<>]/;

  const VERDICTS = [
    [0, 'Je collega\'s kijken je bezorgd aan.', 'Your colleagues look at you with concern.'],
    [3, 'Voor een maandag was dit prima.', 'For a Monday, this was fine.'],
    [8, 'Netjes. Vraag om opslag.', 'Not bad. Ask for a raise.'],
    [15, 'Je toetsenbord vraagt om vakantie.', 'Your keyboard is asking for a holiday.'],
    [25, 'De bug heeft ontslag genomen.', 'The bug has handed in its notice.'],
  ];

  // ---------- state ----------
  let level = 'junior';
  let game = null;
  const best = () => {
    try {
      return JSON.parse(localStorage.getItem('puntkomma')) || {};
    } catch {
      return {};
    }
  };

  function go(screen) {
    $('game').dataset.screen = screen;
    if (screen === 'title') {
      const records = Object.entries(best());
      $('record').innerHTML = records.length ? both('Records in regels: ', 'Records in lines: ') + records.map(([l, n]) => `${l} ${Number(n)}`).join(', ') : '';
    }
  }

  function newLine() {
    // Longer lines come in after a while
    const most = LEVELS[level].most + game.lines * 2;
    const choices = LINES.filter((line) => line.length <= most && !game.recent.includes(line));
    const line = pick(choices);
    game.recent = [...game.recent, line].slice(-6);
    return line;
  }

  function start() {
    game = { lines: 0, streak: 0, longest: 0, good: 0, wrong: 0, braces: 0, time: 0, distance: 1, target: 1, recent: [], at: 0, isClean: true, isWrong: false, hit: 0 };
    game.line = newLine();
    game.next = newLine();
    show();
    go('play');
    $('typed').value = '';
    $('typed').focus({ preventScroll: true });
  }

  const wpm = () => (game.time > 1 ? Math.round(game.good / 5 / (game.time / 60)) : 0);

  function show() {
    const { line, at } = game;
    const piece = (className, text) => Object.assign(document.createElement('span'), { className, textContent: text });
    $('code').replaceChildren(piece('done', line.slice(0, at)), piece(`now${game.isWrong ? ' wrong' : ''}`, line[at]), line.slice(at + 1));
    $('next').textContent = game.next;
    $('lines').textContent = game.lines;
    $('streak').textContent = game.streak;
  }

  function press(key) {
    if (key !== game.line[game.at]) {
      game.wrong++;
      game.streak = 0;
      game.isClean = false;
      game.isWrong = true;
      game.target = Math.max(0, game.target - 0.03);
      return;
    }
    game.isWrong = false;
    game.good++;
    game.streak++;
    game.longest = Math.max(game.longest, game.streak);
    if (BRACES.test(key)) game.braces++;
    game.at++;
    if (game.at < game.line.length) return;
    game.lines++;
    game.target = Math.min(1, game.target + (game.isClean ? 0.45 : 0.3));
    game.hit = 0.5;
    game.line = game.next;
    game.next = newLine();
    game.at = 0;
    game.isClean = true;
  }

  // On a US International keyboard a quote before a letter becomes an accent: " and e give ë. Undo that
  const ACCENTS = { '\u0308': '"', '\u0301': "'", '\u0300': '`', '\u0302': '^', '\u0303': '~', '\u0327': "'" };
  const SMART = { '“': '"', '”': '"', '‘': "'", '’': "'", '–': '--', '—': '--', '…': '...', '\u00a0': ' ' };
  const plain = (text) => [...text].map((c) => {
    if (SMART[c]) return SMART[c];
    const [letter, accent] = c.normalize('NFD');
    return accent && ACCENTS[accent] ? ACCENTS[accent] + letter : c;
  }).join('');

  $('typed').addEventListener('input', (event) => {
    if (event.isComposing) return;
    read();
  });
  $('typed').addEventListener('compositionend', () => setTimeout(read));
  function read() {
    const text = plain($('typed').value);
    $('typed').value = '';
    if ($('game').dataset.screen !== 'play' || !text) return;
    for (const key of text) press(key);
    show();
  }
  $('typed').addEventListener('paste', (event) => event.preventDefault()); // nice try

  function pause() {
    if ($('game').dataset.screen === 'play') go('paused');
  }
  function resume() {
    go('play');
    $('typed').focus({ preventScroll: true });
  }
  $('typed').addEventListener('blur', pause);
  $('continue').addEventListener('click', resume);
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if ($('game').dataset.screen === 'play') $('typed').blur();
    else if ($('game').dataset.screen === 'paused') resume();
  });

  for (const button of document.querySelectorAll('[data-level]')) {
    button.addEventListener('click', () => {
      level = button.dataset.level;
      start();
    });
  }
  $('again').addEventListener('click', start);
  $('menu-back').addEventListener('click', () => go('title'));

  function finish() {
    const records = best();
    const isRecord = game.lines > (records[level] || 0);
    if (isRecord) {
      try {
        localStorage.setItem('puntkomma', JSON.stringify({ ...records, [level]: game.lines }));
      } catch {
        // Not saved
      }
    }
    const pressed = game.good + game.wrong;
    const rows = [
      ['Regels', 'Lines', `${game.lines}${isRecord ? ' ' + both('(record!)', '(record!)') : ''}`],
      ['Woorden per minuut', 'Words per minute', wpm()],
      ['Accolades en haakjes per minuut', 'Braces per minute', Math.round(game.braces / (game.time / 60))],
      ['Goed getypt', 'Typed correctly', `${pressed ? Math.floor((game.good / pressed) * 100) : 0}%`],
      ['Langste reeks', 'Longest streak', game.longest],
    ];
    $('stats').innerHTML = rows.map(([nl, en, value]) => `<dt>${both(nl, en)}</dt><dd>${value}</dd>`).join('');
    $('verdict').innerHTML = both(...VERDICTS.findLast(([lines]) => game.lines >= lines).slice(1));
    go('over');
    $('typed').blur();
    // Not right away, because you are probably still typing
    setTimeout(() => $('game').dataset.screen === 'over' && $('again').focus(), 900);
  }

  // ---------- the scene ----------
  const canvas = $('scene');
  const ctx = canvas.getContext('2d');
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FLOOR = 350;
  const HOME = 230; // where the avatar stands
  const FAR = 850;
  let parts = null;
  Avatar.layers(Avatar.load()).then((layers) => { parts = layers; }).catch(() => {});

  const BUG = [
    '..k......k..',
    '...k....k...',
    '....rrrr....',
    '...rwrrwr...',
    'k.rrkrrkrr.k',
    '.krrrrrrrrk.',
    '..rdrrrrdr..',
    'kkrrrddrrrkk',
    '..rrdrrdrr..',
    '.krrrrrrrrk.',
    'k..rrrrrr..k',
  ];
  const COLORS = { k: '#000000', r: '#d8433b', d: '#8c1f24', w: '#ffffff' };

  // Drawn once at one pixel per block, so there are no seams between the blocks when it is turned
  const bug = document.createElement('canvas');
  bug.width = BUG[0].length;
  bug.height = BUG.length;
  const bugCtx = bug.getContext('2d');
  BUG.forEach((row, y) => [...row].forEach((c, x) => {
    if (!COLORS[c]) return;
    bugCtx.fillStyle = COLORS[c];
    bugCtx.fillRect(x, y, 1, 1);
  }));

  // Falling code in the background, always in the same place
  const DUST = Array.from({ length: 46 }, (_, i) => ({ x: (i * 211) % 960, y: (i * 97) % FLOOR, c: '{}()[];=<>'[i % 10], v: 6 + (i % 5) * 4 }));

  function drawBug(x, y, size, time, isMoving) {
    const wobble = isMoving && !isCalm ? Math.sin(time * 11) : 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(wobble * 0.07);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(bug, -6 * size, -BUG.length * size, bug.width * size, bug.height * size);
    ctx.restore();
  }

  function draw(time) {
    ctx.fillStyle = '#1a1130';
    ctx.fillRect(0, 0, 960, 540);
    ctx.font = '600 22px Consolas, monospace';
    ctx.fillStyle = '#392a63';
    for (const d of DUST) ctx.fillText(d.c, d.x, isCalm ? d.y : (d.y + time * d.v) % FLOOR);
    ctx.fillStyle = '#ad7600';
    ctx.fillRect(0, FLOOR, 960, 8);
    ctx.fillStyle = '#372759';
    ctx.fillRect(0, FLOOR + 8, 960, 540);
    ctx.fillStyle = '#2e1f51';
    for (let x = 0; x < 960; x += 64) ctx.fillRect(x, FLOOR + 24, 32, 16);

    const screen = $('game').dataset.screen;
    const distance = game ? game.distance : 0.75;
    const isOver = screen === 'over';
    const danger = screen === 'play' && distance < 0.3;
    if (danger) {
      ctx.fillStyle = `rgba(255, 40, 40, ${(0.3 - distance) * 0.8})`;
      ctx.fillRect(0, 0, 960, FLOOR);
    }

    // The bug grows when you do not type, and gets thrown back when a line is done
    const hop = game?.hit > 0 && !isCalm ? Math.sin((game.hit / 0.5) * Math.PI) * 60 : 0;
    drawBug(HOME + 85 + distance * (FAR - HOME - 85), FLOOR + 4 - hop, 11 + (1 - distance) * 5, time, screen === 'play' || screen === 'title');

    if (!parts) return;
    ctx.save();
    ctx.translate(HOME - 75 + (isOver ? 110 : 0), FLOOR - 288);
    ctx.scale(1.15, 1.15);
    const tap = screen === 'play' && !isCalm ? Math.sin(time * 26) * 7 : 0;
    Avatar.paint(ctx, parts, isOver ? { body: -80, rightArm: 40, leftArm: -30 } : { rightArm: -58 + tap, leftArm: -58 - tap, head: danger ? Math.sin(time * 30) * 3 : Math.sin(time * 2) * 2 });
    ctx.restore();
    if (isOver) return;
    // The laptop, on a crate
    ctx.fillStyle = '#6d4c41';
    ctx.fillRect(HOME + 10, FLOOR - 118, 66, 118);
    ctx.fillStyle = '#4e342e';
    ctx.fillRect(HOME + 10, FLOOR - 118, 66, 10);
    ctx.fillRect(HOME + 10, FLOOR - 62, 66, 8);
    ctx.fillStyle = '#cfd4dc';
    ctx.fillRect(HOME + 12, FLOOR - 126, 58, 8);
    ctx.fillRect(HOME + 62, FLOOR - 170, 8, 48);
  }

  let last = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if ($('game').dataset.screen === 'play') {
      game.time += dt;
      game.hit = Math.max(0, game.hit - dt);
      const speed = (1 + game.lines * 0.06) / LEVELS[level].seconds;
      game.target -= speed * dt;
      game.distance += (game.target - game.distance) * Math.min(1, dt * 9);
      $('wpm').textContent = wpm();
      if (game.target <= 0) {
        game.distance = 0;
        finish();
      }
    }
    draw(now / 1000);
    requestAnimationFrame(frame);
  }
  go('title');
  requestAnimationFrame(frame);
})();
