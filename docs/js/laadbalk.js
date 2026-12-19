// A loading bar. Click it 3 times, at any percentage, and you play Pong with it while you wait.
// The part that is loaded is your bat, the part that is still to come is the other one. So waiting helps.
//
//   const bar = Laadbalk(element, ['Laden…', 'Loading…']);   // element: a box that the bar fills
//   bar.progress(0.4);                                       // 0 to 1
//   bar.finish(() => start());                               // calls start(), but a running game may end first
//
// Without progress() the bar moves by itself. It needs no other files, so a game can use it too.

window.Laadbalk = function (element, text) {
  const CLICKS = 3;
  let saved;
  try {
    saved = localStorage.getItem('language');
  } catch {
    // Private mode: use the language of the browser
  }
  const language = (saved || navigator.language).startsWith('nl') ? 0 : 1;
  const t = (nl, en) => [nl, en][language];

  if (!document.getElementById('laadbalk-style')) {
    const style = document.createElement('style');
    style.id = 'laadbalk-style';
    style.textContent = `
      .laadbalk { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px;
        color: #ddd5f7; font: 18px/1.3 "Pixelify Sans", monospace; text-align: center; }
      .laadbalk-bar { position: relative; width: min(340px, 78%); height: 34px; padding: 5px; border: 4px solid #ad7600; background: #120b24; color: inherit; cursor: pointer; touch-action: manipulation; }
      .laadbalk-bar span { display: block; width: 0; height: 100%; background: repeating-linear-gradient(90deg, #c4cd26 0 12px, #a9b01c 12px 16px); }
      .laadbalk-bar.au { animation: laadbalk-au .25s; }
      @keyframes laadbalk-au { 30% { transform: translateX(-9px) rotate(-2deg); } 70% { transform: translateX(8px) rotate(2deg); } }
      .laadbalk canvas { display: block; width: 100%; flex: 1; min-height: 0; touch-action: none; cursor: none; }
      .laadbalk-go { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); min-height: 52px; padding: 8px 26px 14px; border: 0; background: #c4cd26; box-shadow: inset 0 -6px #8d9410;
        color: #000; font: 600 22px "Pixelify Sans", monospace; cursor: pointer; }
      @media (prefers-reduced-motion: reduce) { .laadbalk-bar.au { animation: none; } }`;
    document.head.append(style);
  }

  const box = document.createElement('div');
  box.className = 'laadbalk';
  box.innerHTML = '<div class="laadbalk-text"></div><button class="laadbalk-bar" type="button"><span></span></button>';
  element.textContent = '';
  if (getComputedStyle(element).position === 'static') element.style.position = 'relative';
  element.append(box);
  const label = box.querySelector('.laadbalk-text');
  const bar = box.querySelector('.laadbalk-bar');
  const fill = bar.firstChild;
  label.textContent = text[language];
  bar.setAttribute('aria-label', text[language]);

  let part = 0; // how far the loading is, 0 to 1
  let known = false; // progress() is used, so the bar does not have to move by itself
  let clicks = 0;
  let game = null;
  let onDone = null;
  let stopped = false;
  let last = performance.now();

  function achievement() {
    if (window.Eggs) return void Eggs.unlock('pong');
    // In a game js/eggs.js is not there. Save it, and the next page of the site shows it
    try {
      const got = JSON.parse(localStorage.getItem('prestaties')) || {};
      if (got.pong) return;
      localStorage.setItem('prestaties', JSON.stringify({ ...got, pong: new Date().toISOString() }));
      localStorage.setItem('prestaties-nieuw', JSON.stringify([...(JSON.parse(localStorage.getItem('prestaties-nieuw')) || []), 'pong']));
    } catch {
      // No storage: then it was just for fun
    }
  }

  bar.addEventListener('click', () => {
    clicks++;
    bar.classList.remove('au');
    void bar.offsetWidth;
    bar.classList.add('au');
    if (clicks === 1) label.textContent = t('Hé. Ik ben aan het laden.', 'Hey. I am loading here.');
    else if (clicks < CLICKS) label.textContent = t('Verveel je je soms?', 'Bored, are we?');
    else play();
  });

  // ---------- Pong ----------
  const keys = {};
  const onKey = (event) => {
    if (!game || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    keys[event.key] = event.type === 'keydown';
    event.preventDefault();
  };

  function play() {
    const canvas = document.createElement('canvas');
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Pong');
    box.replaceChildren(canvas);
    game = { canvas, ctx: canvas.getContext('2d'), me: 0.5, other: 0.5, score: [0, 0], ball: null, wait: 0.9, said: t('Goed dan. Pong.', 'Fine. Pong.'), saidFor: 2.2 };
    const move = (event) => {
      const area = canvas.getBoundingClientRect();
      game.me = (event.clientX - area.left) / area.width;
    };
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerdown', move);
    addEventListener('keydown', onKey);
    addEventListener('keyup', onKey);
    canvas.focus({ preventScroll: true });
    if (onDone) showButton();
  }

  function serve(direction) {
    game.ball = { x: 0.5, y: 0.5, vx: (Math.random() - 0.5) * 0.5, vy: 0.62 * direction };
  }

  function showButton() {
    if (box.querySelector('.laadbalk-go')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'laadbalk-go';
    button.textContent = t('Klaar met laden. Verder!', 'Done loading. Go on!');
    button.style.top = '84%';
    button.addEventListener('click', end);
    box.append(button);
  }

  function step(dt) {
    const g = game;
    if (keys.ArrowLeft) g.me -= 1.1 * dt;
    if (keys.ArrowRight) g.me += 1.1 * dt;
    // The loaded part is yours, the rest is the other bat
    g.mine = Math.max(0.16, part * 0.46);
    g.theirs = Math.max(0.07, (1 - part) * 0.46);
    g.me = Math.min(1 - g.mine / 2, Math.max(g.mine / 2, g.me));
    g.saidFor -= dt;
    if (!g.ball) {
      g.wait -= dt;
      if (g.wait <= 0) serve(g.score[0] + g.score[1] ? (Math.random() < 0.5 ? 1 : -1) : -1);
      return;
    }
    const b = g.ball;
    const goal = b.vy < 0 ? b.x : 0.5;
    g.other += Math.max(-0.42 * dt, Math.min(0.42 * dt, goal - g.other));
    g.other = Math.min(1 - g.theirs / 2, Math.max(g.theirs / 2, g.other));
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.x < 0.015 || b.x > 0.985) {
      b.x = Math.min(0.985, Math.max(0.015, b.x));
      b.vx *= -1;
    }
    const hit = (x, width) => Math.abs(b.x - x) < width / 2 + 0.02;
    if (b.vy > 0 && b.y > 0.9 && b.y < 0.96 && hit(g.me, g.mine)) bounce(g.me, g.mine, -1);
    if (b.vy < 0 && b.y < 0.1 && b.y > 0.04 && hit(g.other, g.theirs)) bounce(g.other, g.theirs, 1);
    if (b.y < -0.04 || b.y > 1.04) {
      const won = b.y < 0;
      g.score[won ? 0 : 1]++;
      g.said = won ? t('Punt voor jou!', 'Point for you!') : t('Punt voor de laadbalk.', 'Point for the loading bar.');
      g.saidFor = 1.4;
      g.ball = null;
      g.wait = 0.9;
      if (won) achievement();
    }
  }

  function bounce(x, width, direction) {
    const b = game.ball;
    b.vy = direction * Math.min(1.15, Math.abs(b.vy) * 1.06);
    b.vx = ((b.x - x) / (width / 2)) * 0.7;
  }

  function draw() {
    const { canvas, ctx } = game;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#120b24';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2e1f51';
    for (let x = 8; x < w; x += 32) ctx.fillRect(x, h / 2 - 2, 16, 4);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#4a3b70';
    ctx.font = `600 ${Math.round(h * 0.2)}px "Pixelify Sans", monospace`;
    ctx.fillText(game.score[1], w / 2, h * 0.3);
    ctx.fillText(game.score[0], w / 2, h * 0.72);

    // Both bats are pieces of the loading bar
    const thick = Math.max(12, h * 0.045);
    const bat = (x, y, width, color, stripe) => {
      const left = (x - width / 2) * w;
      ctx.fillStyle = '#ad7600';
      ctx.fillRect(left - 3, y - thick / 2 - 3, width * w + 6, thick + 6);
      ctx.fillStyle = color;
      ctx.fillRect(left, y - thick / 2, width * w, thick);
      ctx.fillStyle = stripe;
      for (let i = 12; i < width * w; i += 16) ctx.fillRect(left + i, y - thick / 2, Math.min(4, width * w - i), thick);
    };
    bat(game.me, h * 0.94, game.mine ?? 0.2, '#c4cd26', '#a9b01c');
    bat(game.other, h * 0.06, game.theirs ?? 0.2, '#1d1336', '#2e1f51');

    if (game.ball) {
      ctx.fillStyle = 'white';
      const size = Math.max(10, h * 0.035);
      ctx.fillRect(game.ball.x * w - size / 2, game.ball.y * h - size / 2, size, size);
    }
    ctx.fillStyle = '#ddd5f7';
    ctx.font = '600 18px "Pixelify Sans", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${Math.round(part * 100)}%`, 12, h / 2 - 18);
    if (game.saidFor > 0) {
      ctx.textAlign = 'center';
      ctx.font = '600 22px "Pixelify Sans", monospace';
      const wide = ctx.measureText(game.said).width + 20;
      ctx.fillStyle = '#120b24';
      ctx.fillRect((w - wide) / 2, h / 2 - 14, wide, 28);
      ctx.fillStyle = '#c4cd26';
      ctx.fillText(game.said, w / 2, h / 2);
    }
  }

  // ---------- loading ----------
  function frame(now) {
    if (stopped) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!known && !onDone) part += (0.95 - part) * dt * 0.25;
    if (game) {
      step(dt);
      draw();
    } else {
      fill.style.width = `${part * 100}%`;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  function end() {
    if (stopped) return;
    stopped = true;
    removeEventListener('keydown', onKey);
    removeEventListener('keyup', onKey);
    box.remove();
    onDone?.();
  }

  return {
    get playing() { return Boolean(game); },
    progress(value) {
      known = true;
      part = Math.min(1, Math.max(0, value));
    },
    finish(callback) {
      part = 1;
      onDone = callback || (() => {});
      // A game that is going on is not cut off: a button takes you further
      if (game) showButton();
      else end();
    },
  };
};
