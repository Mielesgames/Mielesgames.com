// A small level to try an avatar in: every kind of move is in it once. For the fitting room and the drawing tool.
//
//   Testbaan.open({avatar, parts})      parts: from Avatar.layers(), so it can also be a drawing that is not finished
//
// From left to right: walk, platforms, a dummy to hit, a pool, a hole you have to fly over, and the finish.
window.Testbaan = (() => {
  const both = (nl, en) => `<span lang="nl">${nl}</span><span lang="en">${en}</span>`;
  const HIGH = 540; // of the picture. The width depends on the screen
  const LENGTH = 3600;
  const GROUND = 330;
  const WATER = { x: 1350, y: 350, w: 700, h: 170 };
  const HOLE = { x: 2350, w: 500 };
  const DUMMY = 1130;
  const FINISH = 3250;
  const STARTS = [80, 1000, 1240, 2110, 2920]; // where you go on after a game over
  const SOLID = [
    { x: 0, y: GROUND, w: WATER.x, h: 300 }, { x: WATER.x, y: 520, w: WATER.w, h: 100 },
    { x: WATER.x + WATER.w, y: GROUND, w: HOLE.x - WATER.x - WATER.w, h: 300 }, { x: HOLE.x + HOLE.w, y: GROUND, w: LENGTH, h: 300 },
  ];
  const PLATFORMS = [{ x: 540, y: 250, w: 130 }, { x: 720, y: 175, w: 130 }, { x: 890, y: 250, w: 100 }]; // you can jump through them from below
  const SCALE = 0.45;
  const HALF = 18; // of how wide you are
  const TALL = 108;
  const SPEED = 235;
  const LEAP = 640;
  const PULL = 1500;
  const KEYS = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', Space: 'up', ArrowDown: 'down', KeyS: 'down', KeyX: 'attack', KeyF: 'fly',
  };
  const isTouch = matchMedia('(pointer: coarse)').matches;
  const SIGNS = [
    [190, ['Lopen: ← →', 'Walk: ← →']], [430, isTouch ? ['Springen: ↑', 'Jump: ↑'] : ['Springen: spatie', 'Jump: space']], [690, ['Bukken: ↓  Rennen + ↓: glijden', 'Duck: ↓  Run + ↓: slide']], [1050, isTouch ? ['Sla de pop: 👊', 'Hit the dummy: 👊'] : ['Sla de pop: X', 'Hit the dummy: X']],
    [1290, ['Zwemmen: duik erin', 'Swim: dive in']], [2200, isTouch ? ['Vliegen: 🪽', 'Fly: 🪽'] : ['Vliegen: F', 'Fly: F']], [3040, ['Bijna klaar!', 'Almost there!']],
  ];

  function open({ avatar, parts }) {
    const isDutch = document.documentElement.lang !== 'en';
    const box = document.createElement('dialog');
    box.className = 'testbaan';
    box.setAttribute('aria-labelledby', 'testbaan-title');
    box.innerHTML = `
      <div class="tekenen-top">
        <h2 id="testbaan-title">${both('Testbaan', 'Test track')}</h2>
        <button type="button" class="window-close">${both('Sluiten', 'Close')}</button>
      </div>
      <canvas tabindex="0" height="${HIGH}" role="img" aria-label="Testbaan / Test track"></canvas>
      <ul>${Object.entries(Bewegen.KINDS).map(([kind, name]) => `<li data-kind="${kind}">${both(...name)}</li>`).join('')}</ul>
      <div class="testbaan-pad">
        <button type="button" data-do="left" aria-label="←">←</button><button type="button" data-do="right" aria-label="→">→</button>
        <button type="button" data-do="fly" aria-label="${isDutch ? 'Vliegen' : 'Fly'}">🪽</button><button type="button" data-do="attack" aria-label="${isDutch ? 'Aanvallen' : 'Attack'}">👊</button>
        <button type="button" data-do="down" aria-label="↓">↓</button><button type="button" data-do="up" aria-label="↑">↑</button>
      </div>`;
    const canvas = box.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const me = { x: STARTS[0], y: GROUND, vx: 0, vy: 0, side: 1, isDown: true, isFlying: false, steps: 0, time: 0, busy: null, low: null };
    const held = new Set();
    const tried = new Set();
    const dummy = { angle: 0, speed: 0, pow: 0 };
    let hasWon = false;

    const isWet = () => me.x > WATER.x && me.x < WATER.x + WATER.w && me.y - TALL / 2 > WATER.y;
    const start = (kind) => { me.busy = { kind, time: 0 }; };
    function press(what) {
      if (held.has(what)) return;
      held.add(what);
      if (me.busy?.kind === 'death') return;
      if (what === 'fly') {
        me.isFlying = !me.isFlying;
        if (me.isFlying) me.isDown = false;
      }
      if (what === 'attack' && !me.busy) {
        start('attack');
        const far = (DUMMY - me.x) * me.side;
        if (far > -30 && far < 135 && me.y > GROUND - 60) me.busy.hits = true;
      }
      if (what === 'up' && me.isDown && !isWet() && !me.isFlying) {
        me.vy = -LEAP;
        me.isDown = false;
      }
    }

    function step(dt) {
      me.time += dt;
      dummy.speed += (-dummy.angle * 90 - dummy.speed * 3) * dt;
      dummy.angle += dummy.speed * dt;
      dummy.pow = Math.max(0, dummy.pow - dt);
      if (me.busy) {
        const { busy } = me;
        busy.time += dt;
        const [length, rest] = Bewegen.TIMES[busy.kind];
        if (busy.hits && busy.time > length * 0.45) {
          busy.hits = false;
          dummy.speed += me.side * 9;
          dummy.pow = 0.45;
        }
        if (busy.kind === 'death') {
          if (busy.time < length + rest) return;
          Object.assign(me, { x: STARTS.findLast((x) => x <= me.x) ?? STARTS[0], y: GROUND, vx: 0, vy: 0, side: 1, isDown: true, isFlying: false, busy: null });
          return;
        }
        if (busy.time > (busy.kind === 'win' ? 3 : length)) me.busy = null;
      }
      const isStuck = me.busy?.kind === 'win';
      const go = isStuck ? 0 : held.has('right') - held.has('left');
      const lift = isStuck ? 0 : held.has('down') - held.has('up');
      if (go && !me.low?.isSlide) me.side = go;
      const isIn = isWet();
      if (isIn) me.isFlying = false;
      const isFree = isIn || me.isFlying;
      // Down: he ducks, or slides when he is running
      const canLow = me.isDown && !isFree && !me.busy;
      if (canLow && held.has('down') && !me.low) {
        me.low = { time: 0, steps: 0, isSlide: Math.abs(me.vx) > SPEED * 0.6 };
        if (me.low.isSlide) me.vx = me.side * SPEED * 1.6;
      }
      if (me.low) {
        me.low.time += dt;
        me.low.steps += (Math.abs(me.vx) / SPEED) * dt * 2.4;
        if (me.low.isSlide && Math.abs(me.vx) < 90) me.low = held.has('down') ? { time: 1, steps: 0, isSlide: false } : null;
        else if (!canLow || (!me.low.isSlide && !held.has('down'))) me.low = null;
      }
      if (me.low?.isSlide) me.vx -= me.side * Math.min(Math.abs(me.vx), 330 * dt);
      else me.vx += (go * SPEED * (me.low ? 0.4 : 1) * (me.isFlying ? 1.3 : isIn ? 0.8 : 1) - me.vx) * Math.min(1, dt * (isFree ? 6 : 14));
      if (isFree) {
        me.vy += (lift * 220 + (isIn && !lift ? 25 : 0) - me.vy) * Math.min(1, dt * 6);
        if (isIn && lift < 0 && me.y - TALL / 2 < WATER.y + 14) me.vy = -LEAP * 0.9; // out of the water
      } else me.vy = Math.min(900, me.vy + PULL * dt);

      const hits = (r) => me.x + HALF > r.x && me.x - HALF < r.x + r.w && me.y > r.y && me.y - TALL < r.y + r.h;
      me.x = Math.max(HALF, Math.min(LENGTH - HALF, me.x + me.vx * dt));
      for (const r of SOLID) if (hits(r)) { me.x = me.vx > 0 ? r.x - HALF : r.x + r.w + HALF; me.vx = 0; }
      const was = me.y;
      me.y = Math.max(TALL + 10, me.y + me.vy * dt);
      me.isDown = false;
      const land = (y) => {
        me.y = y;
        me.vy = 0;
        if (!me.isFlying) me.isDown = true;
      };
      for (const r of SOLID) if (hits(r)) land(r.y);
      if (!isFree && me.vy > 0) for (const r of PLATFORMS) if (was <= r.y && me.y >= r.y && me.x + HALF > r.x && me.x - HALF < r.x + r.w) land(r.y);
      if (me.y > 515 && me.x > HOLE.x && me.x < HOLE.x + HOLE.w) {
        Object.assign(me, { y: 515, isFlying: false, x: Math.max(HOLE.x + 60, Math.min(HOLE.x + HOLE.w - 60, me.x)) });
        start('death');
      }
      if (me.x > FINISH && !hasWon) {
        hasWon = true;
        me.isFlying = false;
        start('win');
      }
      if (me.x < FINISH - 300) hasWon = false; // go back and you can win again
      me.steps += (Math.abs(me.vx) / SPEED) * dt;
    }

    // The kind of move now, and how far it is
    function pose() {
      const { TIMES } = Bewegen;
      if (me.busy) return [me.busy.kind, me.busy.time / TIMES[me.busy.kind][0]];
      if (isWet()) return ['swim', me.time / TIMES.swim[0]];
      if (me.isFlying) return ['fly', me.time / TIMES.fly[0]];
      if (!me.isDown) return ['jump', Math.max(0, Math.min(1, (me.vy + LEAP) / (LEAP * 2)))];
      if (me.low) return [me.low.isSlide ? 'slide' : 'crouch', me.low.time / 0.12, me.low.isSlide ? me.low.time : me.low.steps];
      if (Math.abs(me.vx) > 25) return ['walk', (me.steps / TIMES.walk[0]) * Avatar.walkSpeed(avatar)];
      return ['idle', me.time / TIMES.idle[0]];
    }

    // ---------- the picture ----------
    const block = (x, y, w, h, colour) => { ctx.fillStyle = colour; ctx.fillRect(x, y, w, h); };
    let camera = 0;
    function paint(dt) {
      const wide = canvas.width;
      const goal = Math.max(0, Math.min(LENGTH - wide, me.x - wide * 0.42));
      camera += (goal - camera) * Math.min(1, dt * 8);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const sky = ctx.createLinearGradient(0, 0, 0, HIGH);
      sky.addColorStop(0, '#6ab7ee');
      sky.addColorStop(1, '#d9f0fb');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, wide, HIGH);
      for (let i = 0; i < 14; i += 1) { // clouds and hills are further away
        const x = i * 270 - camera * 0.35;
        block(x, 40 + (i % 3) * 34, 90, 18, '#ffffffcc');
        block(x + 18, 26 + (i % 3) * 34, 46, 16, '#ffffffcc');
        ctx.fillStyle = '#8fcf8a';
        ctx.beginPath();
        ctx.ellipse(i * 330 - camera * 0.6, GROUND + 20, 210, 70 + (i % 2) * 36, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const left = Math.round(camera);
      ctx.translate(-left, 0);
      block(HOLE.x, GROUND, HOLE.w, 300, '#33254f');
      block(WATER.x, GROUND, WATER.w, 200, '#c9e6f5');
      for (const { x, y, w } of SOLID) {
        block(x, y, w, 300, '#8a5a34');
        block(x, y, w, 14, y > GROUND ? '#d9c08a' : '#4caf50');
      }
      for (const { x, y, w } of PLATFORMS) { block(x, y, w, 20, '#8a5a34'); block(x, y, w, 7, '#4caf50'); }
      ctx.fillStyle = '#c8ccd6';
      for (let x = HOLE.x; x < HOLE.x + HOLE.w; x += 25) {
        ctx.beginPath();
        ctx.moveTo(x, HIGH);
        ctx.lineTo(x + 12.5, HIGH - 32);
        ctx.lineTo(x + 25, HIGH);
        ctx.fill();
      }
      ctx.textAlign = 'center';
      ctx.font = '600 21px "Pixelify Sans", monospace';
      for (const [x, words] of SIGNS) {
        const text = words[isDutch ? 0 : 1];
        const w = ctx.measureText(text).width + 24;
        const y = 78;
        block(x - w / 2, y, w, 38, '#2e1f51');
        ctx.fillStyle = 'white';
        ctx.fillText(text, x, y + 26);
        block(x - 3, y + 38, 6, GROUND - y - 38, '#6b4423');
      }
      block(FINISH, GROUND - 190, 8, 190, '#33254f');
      for (let row = 0; row < 4; row += 1) for (let i = 0; i < 5; i += 1) block(FINISH + 8 + i * 16, GROUND - 190 + row * 16, 16, 16, (i + row) % 2 ? '#ffffff' : '#111111');

      ctx.save(); // the dummy
      ctx.translate(DUMMY, GROUND);
      ctx.rotate(dummy.angle * 0.3);
      block(-4, -46, 8, 46, '#6b4423');
      block(-40, -84, 80, 9, '#6b4423');
      block(-20, -98, 40, 56, '#e0b85c');
      block(-16, -134, 32, 34, '#eed28a');
      block(-9, -122, 5, 5, '#33254f');
      block(5, -122, 5, 5, '#33254f');
      block(-7, -110, 14, 4, '#33254f');
      ctx.restore();
      if (dummy.pow) {
        ctx.font = '600 34px "Pixelify Sans", monospace';
        ctx.fillStyle = '#c0392b';
        ctx.fillText(isDutch ? 'POF!' : 'POW!', DUMMY, GROUND - 146 - (0.45 - dummy.pow) * 50);
      }

      const [kind, t, more] = pose();
      if (!tried.has(kind)) {
        tried.add(kind);
        box.querySelector(`[data-kind="${kind}"]`).classList.add('is-on');
      }
      ctx.save();
      ctx.translate(me.x, me.y);
      ctx.scale(SCALE * me.side, SCALE);
      ctx.translate(-Avatar.WIDTH / 2, -Bewegen.FEET);
      Avatar.paint(ctx, parts, Avatar.move(avatar, kind, t, more));
      ctx.restore();
      block(WATER.x, WATER.y, WATER.w, WATER.h, '#2e86de77'); // over you, so you are in it
      for (let x = 0; x < WATER.w; x += 28) block(WATER.x + x, WATER.y - 2 + Math.sin(me.time * 3 + x) * 2, 28, 4, '#ffffffaa');
    }

    // ---------- keys and buttons ----------
    box.addEventListener('keydown', (event) => {
      const what = KEYS[event.code];
      if (!what || event.ctrlKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      press(what);
    });
    box.addEventListener('keyup', (event) => {
      if (!KEYS[event.code]) return;
      event.preventDefault();
      held.delete(KEYS[event.code]);
    });
    for (const button of box.querySelectorAll('[data-do]')) {
      button.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        press(button.dataset.do);
      });
      for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(end, () => held.delete(button.dataset.do));
      button.addEventListener('contextmenu', (event) => event.preventDefault());
    }
    const letGo = () => held.clear();
    addEventListener('blur', letGo);
    box.querySelector('.window-close').addEventListener('click', () => box.close());
    box.addEventListener('close', () => {
      removeEventListener('blur', letGo);
      box.remove();
    });

    document.body.append(box);
    box.showModal();
    canvas.focus();
    let last = performance.now();
    (function frame(time) {
      if (!box.isConnected) return;
      requestAnimationFrame(frame);
      const wide = Math.round(Math.max(320, Math.min(1200, (HIGH * canvas.clientWidth) / Math.max(1, canvas.clientHeight))));
      if (canvas.width !== wide) canvas.width = wide;
      const dt = Math.max(0, Math.min(0.1, (time - last) / 1000));
      last = time;
      if (dt) for (let i = 0; i < 4; i += 1) step(dt / 4); // small steps, so you never go through something
      paint(dt);
    })(last);
  }

  return { open };
})();
