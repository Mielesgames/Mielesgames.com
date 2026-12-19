// The game on the 404 page: a chicken ate the page and ran off. Click it three times to catch it.
// Arrow keys and space work too. First there is a loading bar, see js/laadbalk.js.

(async function () {
  const box = document.querySelector('.chicken-game');
  const t = (nl, en) => (document.documentElement.lang === 'nl' ? nl : en);
  const bar = Laadbalk(box, ['Kip wordt uitgebroed…', 'Hatching a chicken…']);

  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PARTS = ['head', 'torso', 'rightArm', 'leftArm', 'rightLeg', 'leftLeg'];
  const ready = Promise.all([
    Avatar.layers({ parts: Object.fromEntries(PARTS.map((part) => [part, { item: 'Kip' }])) }),
    Avatar.layers(Avatar.load()),
    document.fonts.load('600 40px "Pixelify Sans"').catch(() => {}),
  ]);

  // The parts are there in no time, so the bar takes it slow: three seconds, longer when someone plays Pong
  await new Promise((resolve) => {
    let part = 0;
    const timer = setInterval(() => {
      part += (bar.playing ? 0.004 : 0.018) * (part > 0.6 && part < 0.75 ? 0.6 : 1);
      bar.progress(part);
      if (part < 1) return;
      clearInterval(timer);
      resolve();
    }, 50);
  });
  let chickenParts, visitorParts;
  try {
    [chickenParts, visitorParts] = await ready;
  } catch {
    box.remove(); // no images, no chicken
    return;
  }
  await new Promise((resolve) => bar.finish(resolve));

  const canvas = document.createElement('canvas');
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  box.append(canvas);
  const ctx = canvas.getContext('2d');

  let W = 680, H = 400, unit = 1;
  function resize() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    unit = Math.min(1, W / 560);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  addEventListener('resize', resize);

  const CHICKEN = 92; // height in pixels
  const top = () => H * 0.5;
  const bottom = () => H - 14;
  const pointer = { x: -999, y: -999, mouse: false };
  const keys = {};
  let chicken, feathers, hits, time, state, message, messageFor, net;

  function start() {
    hits = 0;
    time = 0;
    state = 'run';
    feathers = [];
    net = null;
    chicken = { x: W * 0.75, y: H * 0.8, vx: -120, vy: 0, z: 0, vz: 0, dir: -1, turn: 1, legs: 0, dizzy: 0, safe: 0 };
    say(t('Vang hem! Klik 3 keer op de kip.', 'Catch it! Click the chicken 3 times.'), 4);
  }

  function say(text, seconds = 1.6) {
    message = text;
    messageFor = seconds;
    canvas.setAttribute('aria-label', text);
  }

  function pluck(x, y, amount) {
    for (let i = 0; i < amount; i++) {
      feathers.push({ x, y, vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 220, turn: Math.random() * 6, life: 1.6 + Math.random() });
    }
  }

  function grab(x, y, reach) {
    if (state === 'caught') return;
    const c = chicken;
    const middle = c.y - c.z - CHICKEN * unit * 0.45;
    if (Math.hypot((x - c.x) * 1.1, y - middle) > reach) return say(t('Mis!', 'Missed!'), 0.7);
    if (c.safe > 0) return;
    hits++;
    pluck(c.x, middle, 12);
    if (hits === 3) {
      state = 'caught';
      time = Math.round(time * 10) / 10;
      pluck(W / 2, H * 0.4, 26);
      const seconds = time.toLocaleString(document.documentElement.lang);
      say(t(`Gevangen in ${seconds} seconden! De pagina is wel weg.`, `Caught in ${seconds} seconds! The page is still gone.`), 1e9);
      window.Eggs?.unlock('kip');
      // Not right away: on a phone the same tap would press it
      setTimeout(() => { again.hidden = state !== 'caught'; }, 900);
      return;
    }
    say([t('TOK! Nog 2.', 'BAWK! 2 to go.'), t('TOKTOK! Nog 1!', 'BAWK BAWK! 1 to go!')][hits - 1]);
    // Off it goes, over your head
    c.safe = 0.9;
    c.vz = 360;
    c.vx = (c.x < W / 2 ? 1 : -1) * 430 * unit;
    c.vy = (c.y < (top() + bottom()) / 2 ? 1 : -1) * 90;
  }

  function update(dt) {
    messageFor -= dt;
    for (const f of feathers) {
      f.vy = Math.min(f.vy + 320 * dt, 46);
      f.vx *= 1 - dt * 1.6;
      f.x += (f.vx + Math.sin(f.life * 5) * 22) * dt;
      f.y += f.vy * dt;
      f.turn += dt * 3;
      f.life -= dt;
    }
    feathers = feathers.filter((f) => f.life > 0);
    if (state !== 'run') return;
    time += dt;

    if (net) {
      net.x = Math.min(W - 10, Math.max(10, net.x + ((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * 420 * dt));
      net.y = Math.min(H - 10, Math.max(40, net.y + ((keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0)) * 420 * dt));
    }

    const c = chicken;
    const calm = 1 - Math.min(0.35, time / 60); // it gets tired, so everybody can catch it
    c.safe -= dt;
    c.turn -= dt;
    if (c.turn < 0) {
      c.turn = 0.6 + Math.random() * 1.4;
      const angle = Math.random() * Math.PI * 2;
      c.wishX = Math.cos(angle) * 150 * unit;
      c.wishY = Math.sin(angle) * 70;
    }
    let wishX = c.wishX ?? c.vx;
    let wishY = c.wishY ?? 0;
    const threat = net || (pointer.mouse ? pointer : null);
    if (threat) {
      const dx = c.x - threat.x;
      const dy = c.y - CHICKEN * unit * 0.45 - threat.y;
      const far = Math.hypot(dx, dy) || 1;
      if (far < 130) {
        const fear = (1 - far / 130) * 420 * unit + 90;
        wishX = (dx / far) * fear;
        wishY = (dy / far) * fear * 0.7;
        // In a corner? Jump over
        if ((c.x < 46 * unit || c.x > W - 46 * unit) && far < 90 && c.z === 0 && Math.random() < dt * 2.2) {
          c.vz = 300;
          c.vx = (c.x < W / 2 ? 1 : -1) * 380 * unit;
        }
      }
    }
    if (c.z === 0) {
      c.vx += (wishX * calm - c.vx) * Math.min(1, dt * 5);
      c.vy += (wishY * calm - c.vy) * Math.min(1, dt * 5);
    }
    c.vz -= 900 * dt;
    c.z = Math.max(0, c.z + c.vz * dt);
    if (c.z === 0) c.vz = 0;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    const edge = 34 * unit;
    if (c.x < edge || c.x > W - edge) {
      c.x = Math.min(W - edge, Math.max(edge, c.x));
      c.vx *= -0.6;
      c.wishX = -(c.wishX || 0);
    }
    if (c.y < top() || c.y > bottom()) {
      c.y = Math.min(bottom(), Math.max(top(), c.y));
      c.vy *= -0.6;
      c.wishY = -(c.wishY || 0);
    }
    if (Math.abs(c.vx) > 12) c.dir = c.vx < 0 ? -1 : 1;
    c.legs += Math.hypot(c.vx, c.vy) * dt * 0.11;
  }

  function paintAvatar(parts, x, y, height, pose, flip = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale((height / Avatar.HEIGHT) * flip, height / Avatar.HEIGHT);
    ctx.translate(-Avatar.WIDTH / 2, -Avatar.HEIGHT + 10);
    Avatar.paint(ctx, parts, pose);
    ctx.restore();
  }

  function drawScene() {
    ctx.fillStyle = '#1d1336';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#372759';
    ctx.font = `700 ${Math.round(H * 0.5)}px "Pixelify Sans", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('404', W / 2, H * 0.46);
    // The run: grass in pixels and a fence
    ctx.fillStyle = '#4a3416';
    for (let x = 0; x < W; x += 44) ctx.fillRect(x + 16, top() - 62, 10, 50);
    ctx.fillStyle = '#6b4a1e';
    ctx.fillRect(0, top() - 54, W, 8);
    ctx.fillRect(0, top() - 32, W, 8);
    ctx.fillStyle = '#2f5d2a';
    ctx.fillRect(0, top() - 14, W, H);
    ctx.fillStyle = '#3d7535';
    for (let i = 0; i < 46; i++) ctx.fillRect((i * i * 31 + i * 97) % W, top() - 6 + ((i * i * 17 + i * 53) % (H * 0.5)), 8, 4);
  }

  function drawFeathers() {
    for (const f of feathers) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, f.life);
      ctx.translate(f.x, f.y);
      ctx.rotate(Math.sin(f.turn) * 0.9);
      ctx.fillStyle = '#f4f1ea';
      ctx.fillRect(-7, -2, 14, 5);
      ctx.fillRect(-4, -4, 8, 9);
      ctx.restore();
    }
  }

  function draw(now) {
    drawScene();
    if (state === 'run') {
      const c = chicken;
      ctx.fillStyle = '#0005';
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 26 * unit, 7 * unit, 0, 0, Math.PI * 2);
      ctx.fill();
      const flap = c.z > 0 || c.safe > 0 ? 70 + Math.sin(now / 40) * 45 : Math.sin(c.legs * 2) * 8;
      const walk = Math.sin(c.legs) * 34;
      paintAvatar(chickenParts, c.x, c.y - c.z, CHICKEN * unit, { rightLeg: walk, leftLeg: -walk, rightArm: flap, leftArm: -flap, head: Math.sin(c.legs * 2) * 7, body: c.dir * 5 }, c.dir);
      if (net) {
        ctx.strokeStyle = '#c4cd26';
        ctx.lineWidth = 4;
        ctx.strokeRect(net.x - 24, net.y - 24, 48, 48);
      }
    } else {
      // Your avatar holds the chicken up
      const tall = H * 0.52;
      const wave = isCalm ? 0 : Math.sin(now / 180) * 4;
      const x = W / 2;
      const y = H - 18;
      paintAvatar(chickenParts, x, y - tall * 0.8 + wave, tall * 0.42, { rightArm: 60 + wave * 6, leftArm: -60 - wave * 6, rightLeg: wave * 3, leftLeg: -wave * 3 });
      paintAvatar(visitorParts, x, y, tall, { rightArm: 168 + wave, leftArm: -168 - wave });
    }
    drawFeathers();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < hits ? '#c4cd26' : '#4a3b70';
      ctx.fillRect(12 + i * 24, 12, 18, 18);
    }
    if (messageFor > 0) {
      ctx.textAlign = 'center';
      let size = Math.min(26, W / 17);
      ctx.font = `600 ${size}px "Pixelify Sans", monospace`;
      const wide = ctx.measureText(message).width;
      if (wide > W - 24) {
        size *= (W - 24) / wide;
        ctx.font = `600 ${size}px "Pixelify Sans", monospace`;
      }
      ctx.lineWidth = 6;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#1d1336';
      const y = state === 'caught' ? 40 : 44;
      ctx.strokeText(message, W / 2, y);
      ctx.fillStyle = 'white';
      ctx.fillText(message, W / 2, y);
    }
  }

  // ---------- controls ----------
  const place = (event) => {
    const area = canvas.getBoundingClientRect();
    return [event.clientX - area.left, event.clientY - area.top];
  };
  canvas.addEventListener('pointermove', (event) => {
    [pointer.x, pointer.y] = place(event);
    pointer.mouse = event.pointerType === 'mouse';
    if (pointer.mouse) net = null;
  });
  canvas.addEventListener('pointerleave', () => { pointer.x = pointer.y = -999; });
  canvas.addEventListener('pointerdown', (event) => {
    net = null;
    grab(...place(event), event.pointerType === 'mouse' ? 54 : 70);
  });
  canvas.addEventListener('keydown', (event) => {
    if (!event.key.startsWith('Arrow') && event.key !== ' ') return;
    event.preventDefault();
    net = net || { x: W / 2, y: H * 0.7 };
    if (event.key !== ' ') keys[event.key] = true;
    else if (!event.repeat) grab(net.x, net.y, 66);
  });
  addEventListener('keyup', (event) => { keys[event.key] = false; });

  const again = document.createElement('button');
  again.type = 'button';
  again.className = 'laadbalk-go';
  again.hidden = true;
  again.style.top = 'auto';
  again.style.bottom = '-6px';
  again.innerHTML = '<span lang="nl">Oeps, losgelaten</span><span lang="en">Oops, let go</span>';
  again.addEventListener('click', () => {
    again.hidden = true;
    start();
    canvas.focus({ preventScroll: true });
  });
  box.append(again);

  start();
  let last = performance.now();
  requestAnimationFrame(function frame(now) {
    update(Math.min(0.05, (now - last) / 1000));
    last = now;
    draw(now);
    requestAnimationFrame(frame);
  });
})();
