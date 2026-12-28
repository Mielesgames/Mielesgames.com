// Now and then the moon on the homepage grows, and somebody in Gear Fifth dances in front of it.
// Click on the moon and he laughs. In the console: mieles.luffy() calls him.
(function () {
  const { both, holidays, unlock } = window.Eggs;
  const home = document.querySelector('.home');
  const building = document.querySelector('.building');
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const between = (a, b) => a + Math.random() * (b - a);
  const smooth = (t) => t * t * (3 - 2 * t);
  const mix = (a, b, t) => a + (b - a) * t;

  // The small moon of css/home.css
  const MOON = 56;
  const MOON_Y = 48;
  // Seconds: the moon grows, he jumps in, dances, bounces away, the moon shrinks
  const GROW = 1.2;
  const JUMP = 0.8;
  const DANCE = 11;
  const BEAT = 0.55;
  // The blue light around the moon: [size, how strong]
  const GLOW = [[1.7, 0.1], [1.42, 0.16], [1.22, 0.28], [1.08, 0.6]];

  const load = (src) => new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });

  // Only after a click
  function drums() {
    try {
      const audio = new AudioContext();
      for (const [pitch, delay] of [[110, 0], [110, 0.2], [150, 0.42], [110, 0.56], [150, 0.76], [110, 0.9]]) {
        const at = audio.currentTime + delay;
        const wave = audio.createOscillator();
        const gain = audio.createGain();
        wave.frequency.setValueAtTime(pitch, at);
        wave.frequency.exponentialRampToValueAtTime(pitch * 0.45, at + 0.16);
        gain.gain.setValueAtTime(0.35, at);
        gain.gain.exponentialRampToValueAtTime(0.001, at + 0.24);
        wave.connect(gain).connect(audio.destination);
        wave.start(at);
        wave.stop(at + 0.26);
      }
      setTimeout(() => audio.close(), 1600);
    } catch {
      // No sound, no problem
    }
  }

  // He is black. The white edge is not there on the moon, but next to it, in the dark sky, you still see him
  function outline(image) {
    const layer = () => Object.assign(document.createElement('canvas'), { width: image.width + 4, height: image.height + 4 });
    const white = layer();
    const brush = white.getContext('2d');
    brush.drawImage(image, 2, 2);
    brush.globalCompositeOperation = 'source-in';
    brush.fillStyle = 'white';
    brush.fillRect(0, 0, white.width, white.height);
    const result = layer();
    const ctx = result.getContext('2d');
    for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) ctx.drawImage(white, x, y);
    ctx.drawImage(image, 2, 2);
    return result;
  }

  let isHere = false;
  async function come() {
    if (isHere) return;
    isHere = true;
    try {
      const [moonImage, luffy] = await Promise.all([load('/assets/Home/moon.png'), load('/assets/Home/luffy.png')]);
      show(moonImage, outline(luffy));
      setTimeout(() => window.Opkijken?.now?.see('maan', innerWidth / 2), 2600); // the people on the street
    } catch {
      isHere = false; // no images, no Luffy
    }
  }

  function show(moonImage, luffy) {
    // The big moon fits between the header and the roof
    const width = home.clientWidth;
    const roof = building.offsetTop;
    const size = Math.min(230, Math.max(92, roof * 0.9));
    const small = { x: width / 2 + Math.min(innerWidth * 0.34, 440), y: MOON_Y };
    const big = { x: Math.min(small.x, width - size / 2 - 12), y: Math.max(size / 2 + 2, roof * 0.48) };
    const pixel = size < 170 ? 1 : 2; // screen pixels per pixel

    const canvas = document.createElement('canvas');
    canvas.className = 'big-moon';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = Math.ceil(width / pixel);
    canvas.height = Math.ceil((roof + 60) / pixel);
    canvas.style.width = `${canvas.width * pixel}px`;
    canvas.style.height = `${canvas.height * pixel}px`;
    home.prepend(canvas); // behind the building
    // Just after an update a browser can still have the old css/home.css: then no big moon
    if (getComputedStyle(canvas).position !== 'absolute') return canvas.remove();
    const sky = home.closest('.world');
    sky.style.setProperty('--moon', '0px');
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    // Row by row, so the edge has pixels
    function disc(x, y, radius) {
      for (let row = -Math.floor(radius); row <= radius; row++) {
        const half = Math.round(Math.sqrt(Math.max(0, radius * radius - row * row)));
        ctx.fillRect(Math.round(x) - half, Math.round(y) + row, half * 2, 1);
      }
    }

    // In half moons from the middle of the moon: he comes from outside the screen on the right, and leaves on the left.
    // Never behind the roof: when you have scrolled sideways there is no roof there
    const outside = (width - big.x + luffy.width * pixel) / (size / 2);
    const away = (big.x + luffy.width * pixel) / (size / 2);
    const LEAVE = Math.max(1.6, big.x / 520);
    const HOPS = Math.max(2, Math.round(LEAVE / 0.6));
    const END = GROW + JUMP + DANCE + LEAVE + GROW;

    let laugh = 0;

    // grown: 0 is the small moon, 1 the big one. he: where he is, from the middle of the moon
    function draw(grown, he) {
      const x = mix(small.x, big.x, grown) / pixel;
      const y = mix(small.y, big.y, grown) / pixel;
      const radius = mix(MOON, size, grown) / 2 / pixel;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#00b4ff';
      for (const [times, strong] of GLOW) {
        ctx.globalAlpha = strong * grown;
        disc(x, y, radius * times);
      }
      ctx.globalAlpha = Math.max(0, 1 - grown * 1.4); // its corners would stick out of the white one
      ctx.drawImage(moonImage, Math.round(x - radius), Math.round(y - radius), Math.round(radius * 2), Math.round(radius * 2));
      ctx.fillStyle = 'white';
      ctx.globalAlpha = Math.min(1, grown * 1.4);
      disc(x, y, radius);
      ctx.globalAlpha = 1;
      if (!he) return;
      ctx.save();
      ctx.translate(Math.round(x + he.x * radius), Math.round(y + he.y * radius + luffy.height / 2));
      ctx.scale(he.wide || 1, he.high || 1); // from his feet
      ctx.translate(0, -luffy.height / 2);
      ctx.rotate(he.turn || 0);
      ctx.drawImage(luffy, -Math.round(luffy.width / 2), -Math.round(luffy.height / 2));
      ctx.restore();
    }

    const isOnMoon = (event) => {
      const box = canvas.getBoundingClientRect();
      return Math.hypot(event.clientX - box.left - big.x, event.clientY - box.top - big.y) < size / 2;
    };
    let isDancing = false;
    function click(event) {
      if (!isDancing || laugh > 0 || !isOnMoon(event) || event.target.closest('a, button')) return;
      laugh = 1.3;
      const bubble = document.createElement('p');
      bubble.className = 'moon-laugh';
      bubble.innerHTML = both(['Shishishi!', 'Shishishi!']);
      bubble.style.left = `calc(${big.x}px + var(--sky, 0px))`;
      bubble.style.top = `${big.y + size * 0.3}px`;
      home.append(bubble);
      setTimeout(() => bubble.remove(), 1500);
      drums();
      unlock('luffy');
    }
    sky.addEventListener('pointerdown', click); // the moon is above the land next to the homepage too

    function leave() {
      sky.removeEventListener('pointerdown', click);
      sky.style.removeProperty('--moon');
      canvas.remove();
      isHere = false;
    }

    if (isCalm) { // no dancing for people who do not want things to move
      isDancing = true;
      draw(1, { x: 0, y: 0 });
      setTimeout(leave, 9000);
      return;
    }

    let time = 0;
    let last = performance.now();
    requestAnimationFrame(function frame(now) {
      const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
      last = now;
      if (laugh > 0) laugh -= dt; // the dance waits until he is done laughing
      else time += dt;
      if (time >= END) return leave();

      const out = time - GROW - JUMP - DANCE;
      const dance = time - GROW - JUMP;
      isDancing = dance >= 0 && out < 0;
      if (time < GROW) {
        draw(smooth(time / GROW));
      } else if (dance < 0) { // from the right, he runs to the left
        const t = (time - GROW) / JUMP;
        draw(1, { x: mix(outside, 0, t), y: 1.2 * (1 - t) - 2.4 * t * (1 - t), turn: (1 - t) * 0.5 });
      } else if (laugh > 0) {
        draw(1, { x: 0, y: -0.1, turn: Math.sin(now / 45) * 0.12 });
      } else if (out < 0) { // on the beat: up, and flat like rubber when he lands
        const t = (dance / BEAT) % 1;
        const flat = Math.max(0, Math.abs(t - 0.5) * 2 - 0.7) / 0.3;
        const step = Math.floor(dance / BEAT) % 2 ? 1 : -1;
        draw(1, { x: Math.sin((dance / DANCE) * Math.PI * 4) * 0.16, y: 0.12 - Math.sin(t * Math.PI) * 0.34, turn: step * Math.sin(t * Math.PI) * 0.16, wide: 1 + flat * 0.22, high: 1 - flat * 0.28 });
      } else if (out < LEAVE) { // bounces through the air like rubber, until he is really off the screen
        const t = out / LEAVE;
        const hop = (t * HOPS) % 1;
        const flat = Math.max(0, Math.abs(hop - 0.5) * 2 - 0.75) / 0.25;
        draw(1, { x: -away * t, y: 0.12 - Math.sin(hop * Math.PI) * 0.5, turn: -0.12 - Math.sin(hop * Math.PI) * 0.18, wide: 1 + flat * 0.2, high: 1 - flat * 0.25 });
      } else {
        draw(smooth(1 - (out - LEAVE) / GROW));
      }
      requestAnimationFrame(frame);
    });
  }

  // Only when you can see the moon
  function wait(seconds) {
    setTimeout(() => {
      const isSeen = !document.hidden && home.getBoundingClientRect().top > -MOON_Y;
      const isDay = ['ochtend', 'dag'].includes(window.Dagdeel?.part()) && !holidays.includes('gear5'); // then there is a sun
      if (isSeen && !isDay) come();
      wait(isSeen ? between(240, 480) : 5);
    }, seconds * 1000);
  }
  wait(holidays.includes('gear5') ? 4 : between(40, 90)); // it is his day

  window.mieles.luffy = () => {
    unlock('console');
    scrollTo(0, 0);
    come();
    return '🥁';
  };
})();
