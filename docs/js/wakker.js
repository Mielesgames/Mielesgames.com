// The head on the roof of the homepage is the Minecraft skin of Mielesgames, and he falls asleep there.
// Click on him and he wakes up: he rises behind the building, looks at your mouse and waves.
// Without this file there is only the logo, see .building::before in css/home.css.
(function () {
  const { both, holidays, unlock } = window.Eggs;
  const home = document.querySelector('.home');
  const building = document.querySelector('.building');
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // On the day of Gear Fifth he is in Gear Fifth too, and then he has a second face for when he is awake
  const isGear5 = holidays.includes('gear5');

  // [Dutch, English]
  const LINES = isGear5 ? [
    ['Shishishi!', 'Shishishi!'],
    ['Ik ben vandaag van rubber.', 'I am made of rubber today.'],
    ['Hoor je de trommels ook?', 'Do you hear the drums too?'],
    ['Dit is mijn hoogste versnelling.', 'This is my highest gear.'],
  ] : [
    ['Huh? Wat? Ik was wakker.', 'Huh? What? I was awake.'],
    ['Nog vijf minuutjes...', 'Five more minutes...'],
    ['Is de build al klaar?', 'Is the build done yet?'],
    ['Ik sliep niet. Ik had mijn oog even dicht.', 'I was not asleep. I was resting my eye.'],
    ['Wie zit er aan mijn kroon?', 'Who is touching my crown?'],
    ['Dacht je dat ik een logo was?', 'Did you think I was a logo?'],
    ['Heb ik iets gemist? Een kip misschien?', 'Did I miss anything? A chicken, maybe?'],
  ];

  const SLEEPY = 9; // seconds before he falls asleep
  const AWAKE = 7; // seconds that he stands up
  const WIDE = 36; // of the canvas, in skin pixels
  const PEEK = 6; // skin pixels of his head above the roof
  const LID = '#372759';
  const LASHES = '#1a1130';
  const EYE = '#c4cd26';

  const load = (file) => new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = `/assets/Home/${file}`;
  });
  let skin, happy;
  Promise.all(isGear5 ? [load('skin-gear5.png'), load('skin-gear5-blij.png')] : [load('skin.png')])
    .then((images) => {
      [skin, happy] = images;
      start();
    })
    .catch(() => {}); // no images: then the logo stays
  function start() {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'roof-head';
    button.setAttribute('aria-label', 'Mielesgames');
    const canvas = document.createElement('canvas');
    button.append(canvas);
    building.prepend(button);
    // Just after an update a browser can still have the old css/home.css: then only the logo
    if (getComputedStyle(button).position !== 'absolute') return button.remove();
    building.classList.add('has-head');
    const ctx = canvas.getContext('2d');

    let unit, roof; // screen pixels per skin pixel, and the height of the sky
    function resize() {
      unit = innerWidth > 700 ? 14 : 10;
      roof = building.offsetTop;
      canvas.width = WIDE * unit;
      canvas.height = roof + 3 * unit; // his hands hang over the edge
    }
    resize();
    addEventListener('resize', () => {
      resize();
      draw(); // a canvas with a new size is empty
    });

    let mouse = null;
    addEventListener('pointermove', (event) => { mouse = { x: event.clientX, y: event.clientY }; });

    let time = 0;
    let quiet = 0; // seconds since something happened
    let awake = 0; // seconds left standing up
    let up = 0; // 0: only his head, 1: standing with his hands on the roof
    let wave = 0; // 0: hand on the roof, 1: arm up
    let lid = 0; // 0: eye open, 1: closed
    let isSleepy = false; // his eye also closes when he blinks
    let line = -1;
    let isAway = false; // he is somewhere else: js/dak.js
    let sink = 0; // 1: behind the roof
    let look = { x: 4, y: 3 };

    let bubble = null;
    function wake(text) {
      const wasAsleep = lid > 0.5;
      awake = AWAKE;
      quiet = 0;
      if (!text) line = (line + 1 + Math.floor(Math.random() * (LINES.length - 1))) % LINES.length;
      bubble?.remove();
      const mine = bubble = document.createElement('p');
      bubble.className = 'roof-text';
      bubble.innerHTML = both(text || LINES[line]);
      building.append(bubble);
      setTimeout(() => mine.remove(), 4500);
      if (wasAsleep && !text) unlock('wakker');
      if (isCalm) {
        settle();
        setTimeout(() => {
          awake = 0;
          settle();
        }, AWAKE * 1000);
      }
    }
    button.addEventListener('click', () => { if (awake <= 0 && !isAway) wake(); });
    window.Wakker = {
      head: button, canvas, wake, skin,
      isAsleep: () => isSleepy && lid === 1 && !isAway,
      isHome: () => !isAway,
      away(on) {
        isAway = on;
        if (on) awake = 0;
      },
    }; // js/dak.js. And js/boef.js: a thief who thinks that he is a logo

    // A piece of the skin, in screen pixels
    const piece = (sx, sy, w, h, x, y) => ctx.drawImage(skin, sx, sy, w, h, x, y, w * unit, h * unit);
    // The skin has two layers: the crown and the tie are on the second one
    const layers = (sx, sy, sx2, sy2, w, h, x, y) => {
      piece(sx, sy, w, h, x, y);
      piece(sx2, sy2, w, h, x, y);
    };

    function draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = false;
      // As far up as fits under the header, but always his whole head
      const most = Math.min(17, Math.max(7.5, (roof - 4) / unit));
      // First his hands come over the edge, then he pulls himself up
      const grip = Math.min(1, up / 0.3);
      const rise = Math.max(0, up - 0.2) / 0.8;
      const smooth = rise * rise * (3 - 2 * rise);
      const top = Math.round(roof - ((PEEK + (most - PEEK) * smooth) * (1 - sink) - 2 * sink) * unit);
      const left = ((WIDE - 8) / 2) * unit;
      const shoulder = top + 8 * unit;

      const behindRoof = () => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, canvas.width, roof);
        ctx.clip();
      };

      // An arm with the hand on the roof. The hand comes up behind the edge and then hooks over it. The sleeve goes
      // from there to his shoulder, so it gets longer when he stands up
      const armOnRoof = (sx, sx2, sy, sy2, x, much) => {
        if (much <= 0) return;
        const isBehind = much < 0.5;
        const bottom = Math.round(roof + (isBehind ? 2 - much * 4 : (much - 0.5) * 4) * unit);
        const rows = Math.min(12, Math.max(2, (bottom - shoulder) / unit));
        if (isBehind) behindRoof();
        for (const [fromX, fromY] of [[sx, sy], [sx2, sy2]]) {
          ctx.drawImage(skin, fromX, fromY + 12 - rows, 4, rows, x, bottom - rows * unit, 4 * unit, rows * unit);
        }
        if (isBehind) ctx.restore();
      };

      // The arm that waves turns around his shoulder. With a low sky his shoulder is behind the roof: then the arm
      // comes up from there
      const raised = wave * wave * (3 - 2 * wave);
      const hasShoulder = shoulder + 4 * unit < roof;
      const swing = isCalm ? 0 : Math.sin(time * 9) * 0.22 * raised;
      const armUp = () => {
        ctx.save();
        ctx.translate(left + 9.7 * unit, hasShoulder ? shoulder + 2 * unit : roof + (4 + 12 * (1 - raised)) * unit);
        ctx.rotate(-2.55 * (hasShoulder ? raised : 1) + swing);
        layers(36, 52, 52, 52, 4, 12, -2 * unit, -2 * unit);
        ctx.restore();
      };

      behindRoof();
      if (wave > 0 && !hasShoulder) armUp();
      layers(20, 20, 20, 36, 8, 12, left, shoulder);
      const isHappy = happy && awake > 0 && up > 0.3;
      if (isHappy) ctx.drawImage(happy, 8, 8, 8, 8, left, top, 8 * unit, 8 * unit);
      else layers(8, 8, 40, 8, 8, 8, left, top);
      // The eye: the pupil goes away and comes back where he looks
      const cell = (x, y, w, h, color) => {
        ctx.fillStyle = color;
        ctx.fillRect(left + x * unit, top + y * unit, w * unit, h * unit);
      };
      if (lid < 1 && !isHappy) {
        cell(4, 3, 1, 3, EYE);
        piece(12, 11, 1, 3, left + look.x * unit, top + look.y * unit);
      }
      if (lid > 0 && !isHappy) {
        if (isGear5) cell(3, 1, 2, 1, LID); // his crown hides this row, but in Gear Fifth he does not wear it
        const rows = Math.round(lid * 5);
        for (let row = 0; row < rows; row++) cell(row === 4 ? 3 : 2, 2 + row, row === 4 ? 2 : 4, 1, LID);
        if (lid === 1) cell(2, 5, 4, 1, LASHES);
      }
      ctx.restore();

      armOnRoof(44, 44, 20, 36, left - 4 * unit, grip);
      if (wave > 0 && hasShoulder) armUp();
      else armOnRoof(36, 52, 52, 52, left + 8 * unit, grip * (1 - raised));

      // Zzz
      if (lid === 1 && isSleepy && !sink) {
        ctx.fillStyle = 'white';
        for (let i = 0; i < 3; i++) {
          const t = (time * 0.35 + i / 3) % 1;
          ctx.globalAlpha = Math.sin(t * Math.PI) * 0.9;
          ctx.font = `600 ${Math.round(unit * (0.9 + t * 0.9))}px "Pixelify Sans", monospace`;
          ctx.fillText('z', Math.round(left + 8 * unit + t * 3 * unit + Math.sin(t * 9) * 4), Math.round(top + 2 * unit - t * 3.5 * unit));
        }
        ctx.globalAlpha = 1;
      }

      button.style.height = `${Math.max(0, roof - top)}px`;
    }

    // Where he looks: at the big moon of js/luffy.js, or at your mouse
    function watch() {
      const box = button.getBoundingClientRect();
      const moon = home.querySelector('.big-moon');
      if (!moon && !mouse) return { x: 4, y: 3 };
      const x = (moon ? home.clientWidth * 0.8 : mouse.x) - (box.left + box.width / 2);
      const y = moon ? 0 : mouse.y - (box.top + 4 * unit);
      const column = x < -260 ? 2 : x < -20 ? 3 : x < 260 ? 4 : 5;
      // The eye is round: at the sides there is no room below
      const row = y < -60 ? 2 : y > 160 && (column === 3 || column === 4) ? 4 : 3;
      return { x: column, y: row };
    }

    // The end of a movement right away, for people who do not want things to move
    function settle() {
      up = awake > 0 ? 1 : 0;
      wave = up;
      lid = awake > 0 ? 0 : 1;
      if (awake > 0) awake = 3; // with his hand up
      draw();
    }

    if (isCalm) {
      settle();
      return;
    }

    let isVisible = true;
    let last = performance.now();
    function frame(now) {
      if (!isVisible) return;
      requestAnimationFrame(frame);
      if (now - last < 30) return; // 30 frames per second is plenty
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      time += dt;
      quiet += dt;
      awake = Math.max(0, awake - dt);
      sink = Math.min(1, Math.max(0, sink + (isAway && up === 0 ? dt : -dt) * 1.4));
      if (home.querySelector('.big-moon')) quiet = 0; // nobody sleeps through that
      const isUp = awake > 0.9 || wave > 0; // first his arm down
      up = isUp ? Math.min(1, up + dt * 1.6) : Math.max(0, up - dt * 1.1);
      if (awake > 0) quiet = 0;
      const isWaving = up === 1 && awake > 1.6;
      wave = isWaving ? Math.min(1, wave + dt * 2.6) : Math.max(0, wave - dt * 2.6);
      isSleepy = quiet > SLEEPY;
      const isBlinking = !isSleepy && time % 4.3 < 0.14;
      if (isBlinking) lid = 1;
      else if (isSleepy) lid = Math.min(1, lid + dt * 0.45);
      else lid = Math.max(0, lid - dt * 7);
      look = watch();
      draw();
    }
    new IntersectionObserver(([entry]) => {
      const was = isVisible;
      isVisible = entry.isIntersecting;
      if (isVisible && !was) {
        last = performance.now();
        requestAnimationFrame(frame);
      }
    }).observe(button);
    draw();
    requestAnimationFrame(frame);
  }
})();
