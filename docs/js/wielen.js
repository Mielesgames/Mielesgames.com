// Now and then somebody on the street of the homepage does not walk: a bicycle, skates, a skateboard, a unicycle, a space hopper
// or a shopping trolley without brakes. js/voorbijgangers.js loads this and lends its tools. In the console: mieles.wielen('fiets').
//
// To add one, a line in RIDES: art (it looks to the right, with the ground at the bottom), wide (in avatar units, 130 is one
// avatar), ahead (how far its middle is in front of him), isFront (he is in it), isBetween (one leg on each side of it), up
// (how high he stands), speed, pose (a function of the time), hop (how high it jumps by itself), lines, and extras: what can
// happen on the way (EXTRAS).
window.Wielen = function ({ walkers, add, say, begin, during, tell, pick, size, shake, snap, isCalm, isStage }) {
  const CHANCE = 0.07;
  const view = () => window.Wereld?.view() || { left: 0, right: document.querySelector('.home').clientWidth };
  const svg = (box, inner) => `<svg viewBox="${box}" aria-hidden="true"><g stroke="#120b24" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>`;
  const wheel = (x, y, r, fill = 'none') => `<g class="rit-wiel"><circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke-width="6"/><path fill="none" stroke="#b9b4c6" stroke-width="2" d="M${x - r + 4} ${y}h${2 * r - 8}M${x} ${y - r + 4}v${2 * r - 8}"/><circle cx="${x}" cy="${y}" r="3" fill="#b9b4c6"/></g>`;
  // The drawings are Claude's: TEKENLIJST.md
  const ART = {
    fiets: svg('0 0 200 140', `${wheel(36, 104, 33)}${wheel(164, 104, 33)}<path fill="none" stroke="#e0312b" stroke-width="8" d="M36 104L72 52M36 104h58L72 52h76L94 104M164 104L144 34"/><path fill="none" stroke-width="6" d="M144 34l-3-14h-16"/><path fill="#8a4f26" d="M54 40h36l-6 9H60z"/><circle cx="94" cy="104" r="9" fill="#b9b4c6"/><circle cx="150" cy="26" r="5" fill="#ffdf8a"/>`),
    skateboard: svg('0 0 140 26', `<path fill="#c4cd26" d="M4 3l12 7h108l12-7-9 14H13z"/>${wheel(34, 19, 5, '#e0604a')}${wheel(106, 19, 5, '#e0604a')}`),
    eenwieler: svg('0 0 90 128', `${wheel(45, 90, 34)}<path fill="none" stroke="#7d4ccb" stroke-width="8" d="M45 90V26"/><path fill="#8a4f26" d="M24 14h42l-6 12H30z"/><path fill="none" stroke-width="6" d="M45 90l12 14h10M45 90L33 76H23"/>`),
    skippybal: svg('0 0 110 122', '<path fill="#ff8a3d" d="M74 34c-2-14 4-28 10-28s8 12 2 28z"/><path fill="#ff8a3d" d="M88 40c6-14 14-22 19-18s0 16-12 26z"/><circle cx="52" cy="72" r="47" fill="#ff8a3d"/><path fill="none" stroke="#ffc08f" d="M18 56c4-10 12-18 22-20"/><g fill="#120b24" stroke="none"><circle cx="74" cy="64" r="4"/><circle cx="90" cy="66" r="4"/></g><path fill="none" d="M72 80c6 7 14 7 20 0"/>'),
    winkelwagen: svg('0 0 170 124', `<path fill="none" stroke-width="7" d="M6 14h18l20 82h92"/><path fill="#cfd6e6" fill-opacity=".85" d="M26 26h136l-16 52H40z"/><path fill="none" stroke="#7d86a3" stroke-width="3" d="M31 44h126M36 61h115M58 26l6 52M84 26l3 52M110 26l-2 52M136 26l-6 52"/>${wheel(56, 110, 10, '#e0604a')}${wheel(126, 110, 10, '#e0604a')}`),
  };
  const wave = (time, fast, much) => Math.sin(time * fast) * much;
  const RIDES = {
    fiets: {
      art: ART.fiets, isBetween: true, wide: 200, ahead: 28, up: 24, speed: 1, extras: ['bel', 'bel', 'zonder', null],
      pose: (time) => ({ body: 6, head: -4, rightArm: -52, leftArm: -56, rightLeg: -32 + wave(time, 9, 22), leftLeg: -32 - wave(time, 9, 22) }),
      lines: [['Wind tegen. Zelfs hier.', 'Headwind. Even here.'], ['Ik heb voorrang. Denk ik.', 'I have right of way. I think.'], ['Mijn ketting zingt.', 'My chain is singing.']],
    },
    skeelers: {
      isSkates: true, up: 13, speed: 1.15, extras: ['val', 'zwier', null],
      pose: (time) => ({ body: 15, head: -8, rightLeg: wave(time, 5, 30), leftLeg: -wave(time, 5, 30), rightArm: -wave(time, 5, 48), leftArm: wave(time, 5, 48) }),
      lines: [['Remmen leer ik morgen.', 'I will learn to brake tomorrow.'], ['Zoef.', 'Zoom.'], ['Aan de kant! Alsjeblieft! Dank je!', 'Step aside! Please! Thank you!']],
    },
    skateboard: {
      art: ART.skateboard, wide: 128, ahead: 0, up: 22, speed: 1.05, extras: ['truc', 'truc', 'val', null],
      pose: (time) => { // three pushes, and then he rolls
        const push = time % 3.6 < 1.5 ? Math.max(0, wave(time % 3.6, 12.6, 1)) : 0;
        return { body: 6 + push * 6, leftLeg: 8, rightLeg: -10 + push * 40, rightArm: 38 + wave(time, 3, 8), leftArm: -46 + wave(time, 3, 8) };
      },
      lines: [['Kijk mam, geen motor!', 'Look mum, no engine!'], ['Deze stoep is top.', 'This pavement is great.'], ['Let niet op de geluiden.', 'Do not mind the noises.']],
    },
    eenwieler: {
      art: ART.eenwieler, isBetween: true, wide: 90, ahead: 0, up: 26, speed: 0.72, extras: ['val', 'bel', null],
      pose: (time) => ({ body: wave(time, 3.2, 10), head: -wave(time, 3.2, 8), rightArm: 88 + wave(time, 7, 24), leftArm: -88 + wave(time, 7, 24), rightLeg: -14 + wave(time, 10, 20), leftLeg: -14 - wave(time, 10, 20) }),
      lines: [['De andere helft was te duur.', 'The other half was too expensive.'], ['Als ik stop, val ik.', 'If I stop, I fall.'], ['Fietsen, maar dan de demo.', 'Cycling, but the demo version.']],
    },
    skippybal: {
      art: ART.skippybal, isBetween: true, wide: 110, ahead: 6, up: 14, speed: 0.75, hop: 74, extras: ['val', null],
      pose: (time) => ({ body: 4, rightArm: -50, leftArm: -56, rightLeg: -48 + wave(time, 10, 10), leftLeg: -40 + wave(time, 10, 10) }),
      lines: [['Boing. Naar. Boing. Mijn. Boing. Werk.', 'Boing. To. Boing. My. Boing. Job.'], ['Ik ben tweeënveertig.', 'I am forty-two.'], ['Goedkoper dan benzine.', 'Cheaper than petrol.']],
    },
    winkelwagen: {
      art: ART.winkelwagen, wide: 168, ahead: 4, isFront: true, up: 40, speed: 1.35, extras: ['bel'],
      pose: (time) => ({ rightArm: 150 + wave(time, 17, 18), leftArm: -150 + wave(time, 15, 18), body: wave(time, 11, 5), head: wave(time, 13, 6) }),
      lines: [['IK KAN NIET REMMEN!', 'I CANNOT BRAKE!'], ['WAAR ZIT DE REM?!', 'WHERE IS THE BRAKE?!'], ['Ik kwam alleen voor melk!', 'I only came for milk!']],
    },
  };
  const ASIDE = [['Hé! Dit is een stoep!', 'Hey! This is a pavement!'], ['Rijbewijs?', 'Got a licence?'], ['Dat was op een haar na.', 'That was a close one.'], ['Mag ik ook een rondje?', 'Can I have a go?'], ['Stoer.', 'Cool.'], ['En lopen is uit de mode?', 'So walking is out of fashion?']];
  const fresh = (lines, group) => lines[window.Afwisseling?.choose(lines.map((_, i) => i), { group: `wielen ${group}`, must: true }) ?? 0];

  // ---------- skates ----------
  // On the shoes: a layer that goes with the leg. Every set has other shoes, so first it looks where they end
  let skate = null;
  function skates(w) {
    if (!skate) {
      skate = document.createElement('canvas');
      skate.width = skate.height = 128;
      const ctx = skate.getContext('2d', { willReadFrequently: true });
      ctx.scale(2, 2);
      ctx.strokeStyle = '#120b24';
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      const shape = (fill, path) => { const one = new Path2D(path); ctx.fillStyle = fill; ctx.fill(one); ctx.stroke(one); };
      shape('#e0418f', 'M12 6h20v14l20 7v10H12z');
      shape('#b9b4c6', 'M12 37h42v6H12z');
      for (const x of [17, 28, 39, 50]) shape('#6fd0ff', `M${x - 5} 48a5 5 0 1 0 10 0a5 5 0 1 0-10 0z`);
    }
    return w.parts.flatMap((layer) => {
      if (!layer.part.endsWith('Leg')) return [layer];
      const look = document.createElement('canvas');
      look.width = 130;
      look.height = 280;
      const ctx = look.getContext('2d', { willReadFrequently: true });
      Avatar.paint(ctx, [layer]);
      const { data } = ctx.getImageData(0, 0, 130, 280);
      let [low, from, to] = [0, 130, 0];
      for (let y = 279; y >= 0 && (!low || y > low - 14); y--) {
        for (let x = 0; x < 130; x++) if (data[(y * 130 + x) * 4 + 3] > 90) { low ||= y; from = Math.min(from, x); to = Math.max(to, x); }
      }
      if (!low) return [layer];
      return [layer, { ...layer, picture: skate, x: (from + to) / 2 - 32, y: low - 38, size: 64 }];
    });
  }

  // ---------- on the way ----------
  // Somebody who is in the way jumps, and says something about it
  function aside(w, met) {
    const other = walkers.find((one) => one !== w && !met.has(one) && !one.act && !one.isPlayer && !one.away && one.going === 'walk' && one.wait <= 0 && (one.x - w.x) * w.dir > 0 && Math.abs(one.x - w.x) < 130);
    if (!other) return;
    met.add(other);
    if (Math.random() < 0.35) return;
    Object.assign(other, { jump: 0.8, wait: 1.5, dir: Math.sign(w.x - other.x) || 1 });
    if (Math.random() < 0.6) say(other, fresh(ASIDE, 'opzij'), 2);
  }
  // Each one gets the ride: { w, kind, move(dt, pose): rides on for one frame, el, spot: {x, up, turn} of the thing itself }
  const EXTRAS = {
    * bel({ w, move, kind }) {
      say(w, kind === 'winkelwagen' ? fresh(RIDES.winkelwagen.lines, kind) : ['TRING TRING!', 'DING DING!'], 1.6);
      for (let time = 0, dt = 0; time < 1.6; time += dt) { dt = yield; move(dt); }
    },
    * zonder({ w, move }) {
      say(w, ['Kijk! Zonder handen!', 'Look! No hands!'], 2);
      for (let time = 0, dt = 0; time < 2; time += dt) { dt = yield; move(dt, { rightArm: 150, leftArm: -150, body: -6 + Math.sin(time * 9) * 5 }); }
      say(w, ['En nu weer met.', 'And now with.'], 1.4);
    },
    * zwier({ w, move }) {
      say(w, ['En nu... elegant.', 'And now... elegant.'], 1.8);
      for (let time = 0, dt = 0; time < 1.8; time += dt) { dt = yield; move(dt, { body: 42, head: -30, rightLeg: 62, leftLeg: -40, rightArm: -110, leftArm: 100 }); }
    },
    * truc({ w, move, spot }) {
      say(w, ['Let op. Let op!', 'Watch this. Watch!'], 1.2);
      for (let time = 0, dt = 0; time < 1; time += dt) { dt = yield; move(dt, { high: 1 - 0.12 * Math.min(1, time * 2), rightArm: 20, leftArm: -20 }); }
      for (let time = 0, dt = 0; time < 0.85; time += dt) {
        dt = yield;
        const t = Math.min(1, time / 0.85);
        w.lift = 120 * 4 * t * (1 - t) * size();
        spot.turn = 360 * Math.min(1, t * 1.15);
        move(dt, { rightArm: 120, leftArm: -120, rightLeg: -36, leftLeg: 30 });
      }
      w.lift = 0;
      spot.turn = 0;
      say(w, fresh([['Heeft iemand dat gefilmd?', 'Did anybody film that?'], ['Eerste keer dat het lukt!', 'First time it worked!'], ['Dat was de bedoeling. Bijna.', 'I meant to do that. Nearly.']], 'truc'), 2);
    },
    // The thing rides on without him for a while. Nobody gets hurt here
    * val({ w, spot, kind, el }) {
      const from = w.x;
      const far = 90 * size();
      say(w, ['WO-WO-WOOO!', 'WHO-WHO-WHOAAA!'], 1);
      shake();
      yield* during(1.1, (t, time) => {
        const wild = Math.max(0, 1 - time / 0.7);
        w.x = from + w.dir * far * (1 - (1 - t) ** 2);
        w.lift = Math.max(0, Math.sin(Math.min(1, t * 1.8) * Math.PI)) * 60 * size();
        w.pose = { body: 88 * Math.min(1, t * 3), y: -30 * Math.min(1, t * 3), rightArm: -150 + snap(time, 0.06) * 60 * wild, leftArm: -120 + snap(time, 0.06, 1) * 60 * wild, rightLeg: snap(time, 0.06, 2) * 40 * wild };
        spot.x = 170 * (1 - (1 - t) ** 2);
      });
      w.lift = 0;
      el?.classList.add('is-still');
      window.Opkijken?.now?.see('val', w);
      yield* during(0.9, () => { w.pose = { body: 88, y: -30, rightArm: -150, leftArm: -120 }; });
      yield* during(0.25, (t) => { w.pose = { body: 88 * (1 - t), y: -30 * (1 - t) }; });
      yield* tell(w, kind === 'eenwieler' ? ['Daarom hebben fietsen er twee.', 'That is why bicycles have two.'] : fresh([['Dat hoorde zo.', 'That was on purpose.'], ['Niemand zag dat. Toch?', 'Nobody saw that. Right?'], ['De stoep begon.', 'The pavement started it.'], ['Ik wilde hier al afstappen.', 'I wanted to get off here anyway.']], 'val'), 2);
      if (!el) return;
      const at = w.x;
      yield* during(0.8, (t, time) => { // to where it is
        w.x = at + w.dir * 170 * size() * t;
        spot.x = 170 * (1 - t);
        w.pose = Avatar.move(w.person.avatar, 'walk', time * 1.6);
      });
      el.classList.remove('is-still');
    },
  };

  function* riding(w, kind) {
    const ride = RIDES[kind];
    const plain = w.parts;
    const spot = { x: 0, up: 0, turn: 0 };
    let el = null;
    let time = 0;
    let hop = 0;
    if (ride.isSkates) w.parts = skates(w);
    else {
      el = document.createElement('div');
      el.className = 'rit';
      el.innerHTML = ride.art;
      el.style.width = `${ride.wide * size()}px`;
      if (ride.isFront) w.el.append(el);
      else w.el.prepend(el);
      if (ride.isBetween) { // js/home.js paints his other arm and leg on this one
        w.far = w.ctx.canvas.cloneNode().getContext('2d');
        w.el.prepend(w.far.canvas);
      }
    }
    const place = () => {
      if (el) el.style.transform = `translate(${(w.dir * (ride.ahead + spot.x) * size()).toFixed(1)}px, 0) translate(-50%, 0) scaleX(${w.dir}) rotate(${spot.turn}deg)`;
    };
    const met = new Set();
    const move = (dt, pose) => {
      time += dt;
      w.x += w.dir * 215 * (size() / 0.75) * ride.speed * dt;
      if (ride.hop) {
        hop += dt / 0.62;
        w.lift = ride.hop * size() * Math.abs(Math.sin(hop * Math.PI));
      }
      w.pose = { ...ride.pose(time), y: -ride.up, ...pose };
      aside(w, met);
    };
    const extra = pick(ride.extras);
    const isOut = () => { const { left, right } = view(); return w.dir > 0 ? w.x > right + 170 : w.x < left - 170; };
    const { left, right } = view();
    const spotOf = left + (right - left) * (0.3 + Math.random() * 0.25);
    const event = w.dir > 0 ? spotOf : left + right - spotOf;
    const talkAt = Math.random() < 0.55 || !extra;
    let isDone = false;
    let hasTalked = false;
    move(0);
    place();
    try {
      while (!isOut()) {
        if (!isDone && (w.x - event) * w.dir > 0) {
          isDone = true;
          if (extra) {
            const acting = EXTRAS[extra]({ w, kind, move, spot, el });
            for (let dt = 0; !acting.next(dt).done;) {
              place();
              dt = yield;
            }
            w.lift = 0;
          }
        }
        if (talkAt && !hasTalked && (extra ? isDone && w.talk < -0.6 : isDone)) {
          hasTalked = true;
          say(w, fresh(ride.lines, kind), 2.4);
        }
        place();
        move(yield);
      }
    } finally {
      el?.remove();
      w.far?.canvas.remove();
      w.far = null;
      w.parts = plain;
      w.lift = 0;
    }
  }

  window.mieles.wielen = (kind) => {
    window.Eggs.unlock('console');
    if (!Object.hasOwn(RIDES, kind || '')) return Object.keys(RIDES).join(', ');
    if (isCalm) return '🧘';
    window.Wereld?.center();
    add({ avatar: Avatar.random(), lines: [['Hoi.', 'Hi.']], role: 'wielen', isPlain: true, ride: kind }, 'left').catch(() => {});
    return '🛞';
  };

  return {
    // Somebody new. True: he comes on wheels
    meet(w) {
      if (w.person.ride) w.ride = w.person.ride;
      else if (!isCalm && !w.person.role && !w.person.isPlain && !w.person.isAsked && !w.person.isShy && !w.person.quirk && w.going === 'walk' && Math.random() < CHANCE) {
        const { left, right } = view();
        if (w.x < left || w.x > right) w.ride = fresh(Object.keys(RIDES), 'soort');
      }
      return Boolean(w.ride);
    },
    // Every frame. True: he rides now
    move(w) {
      if (!w.ride || w.act || w.away) return false;
      const kind = w.ride;
      w.ride = null;
      if (isStage()) return false;
      begin(w, riding(w, kind));
      return true;
    },
  };
};
