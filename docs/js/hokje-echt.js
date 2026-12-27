// What they shout at the door of the toilet cubicle, and what you tick on their notes, is true: when player 1 comes out it is all
// there. js/hokje.js calls happens(id) for a line with an id (the third in SHOUTS, the fifth of a box in POST), and build() makes it real.
//
// To add something: give the line an id there, and put that id in REAL. In there you have:
//   someone(line, more)  somebody in the queue who has this to say. more: a habit, a hat, or what he holds
//   beside(drawing, wide)  something next to the door; ground(drawing, wide, x) somewhere on the street
// The drawings are Claude's: TEKENLIJST.md.
// What player 1 stole (LOOT in js/vingers.js) stands around him in there. Places are in the room of js/hokje.js: 480 by 480, floor at 440
window.HokjeBuit = {
  vork: '<g transform="translate(8 0)"><path fill="none" stroke="#120b24" stroke-width="12" d="M22 440L12 262M2 262l20-1M2 262l-1-30M12 262l-2-34M22 261l-3-32"/><path fill="none" stroke="#a9683a" stroke-width="5" d="M22 438L12 264"/><path fill="none" stroke="#b9c0d4" stroke-width="5" d="M2 262l20-1M2 262l-1-28M12 262l-2-32M22 261l-3-30"/></g>',
  poster: '<path fill="#fff3d6" d="M14 112h54v72H14z"/><path fill="#6fb1ff" stroke-width="3" d="M22 128h38v34H22z"/><circle cx="41" cy="142" r="8" fill="#f4daaa" stroke-width="3"/><path fill="none" stroke-width="3" d="M30 162c2-14 20-14 22 0M22 120h38M26 173h30"/>',
  taart: '<path fill="#fffdf5" d="M30 216h36v6H30z"/><path fill="#ff9bc4" d="M33 196h30v20H33z"/><path fill="#fffdf5" stroke-width="3" d="M33 194h30v9q-4 6-8 0-4 6-7 0-4 6-8 0-4 6-7 0z"/><circle cx="48" cy="189" r="5" fill="#e0312b" stroke-width="3"/>',
  radio: '<path fill="none" d="M80 196l10-20"/><path fill="#d43a3a" d="M70 196h40v26H70z"/><circle cx="81" cy="209" r="7" fill="#fff3d6" stroke-width="3"/><path fill="none" stroke-width="3" d="M95 204h10M95 212h10"/><g class="hokje-muziek"><path fill="#ffd966" stroke-width="3" d="M100 178a5 4 0 1 0 8 0v-18l12 4"/></g>',
  band: '<circle cx="196" cy="412" r="28" fill="#3a3148"/><circle cx="196" cy="412" r="13" fill="#8a5a33"/><path fill="none" stroke="#5c5470" stroke-width="4" d="M177 401a22 22 0 0 1 11-9M215 423a22 22 0 0 1-11 9"/>',
  hamer: '<path fill="#a9683a" d="M36 430l44-13 2 7-44 13z"/><path fill="#8b93a8" d="M70 404l12-4 9 30-12 4z"/>',
  ei: '<path fill="none" stroke="#e8b765" stroke-width="7" d="M42 404c10 10 26 10 34 0"/><path fill="#fffdf5" d="M59 372c11 0 16 14 16 22 0 9-7 14-16 14s-16-5-16-14c0-8 5-22 16-22z"/><path fill="none" stroke-width="3" d="M52 390l6 5 5-6 6 5"/>',
  koekje: '<circle cx="250" cy="425" r="14" fill="#d9a05b"/><g fill="#6b4226" stroke="none"><circle cx="245" cy="420" r="3"/><circle cx="255" cy="423" r="3"/><circle cx="248" cy="431" r="3"/></g><path class="hokje-muziek" fill="none" stroke="#fff3d6" stroke-width="3" d="M244 406q-4-5 0-10M255 405q-4-5 0-10"/>',
  donut: '<circle cx="227" cy="248" r="14" fill="#ff9bc4"/><circle cx="227" cy="248" r="5" fill="#8a5a33"/><path fill="none" stroke="#fffdf5" stroke-width="3" d="M218 242l3 3M233 239l2 3M235 252l-3 2M221 256l3-1"/>',
};
window.HokjeEcht = function ({ put, size, pick, clamp, doorX, spot, wide }) {
  const { both } = window.Eggs;
  const unit = () => size() / 0.75;

  // ---------- the drawings ----------
  const svg = (w, h, inside) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><g stroke="#120b24" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${inside}</g></svg>`;
  const sign = (text, color = '#fff3d6') => `<b class="hokje-bordje" style="--bord:${color}">${both(text)}</b>`;
  const ART = {
    broodjes: svg(120, 70, '<path fill="#8a5a33" d="M6 44h108v14H6z"/><path fill="none" d="M14 44L60 6l46 38"/><path fill="#e8b765" d="M18 44c0-20 30-20 30 0z"/><path fill="#e8b765" d="M54 44c0-20 30-20 30 0z"/><path fill="#5fb85a" stroke-width="3" d="M16 44h34v5H16zM52 44h34v5H52z"/><path fill="#ffd966" d="M90 44l20-14v14z"/>'),
    taart: svg(90, 86, '<path fill="#fffdf5" d="M6 74h78v8H6z"/><path fill="#d95f8a" d="M14 44h62v30H14z"/><path fill="#fffdf5" d="M14 40h62v12q-8 10-15 0-8 10-16 0-8 10-16 0-8 10-15 0z"/><path fill="#6fb1ff" stroke-width="3" d="M28 22h6v18h-6zM43 22h6v18h-6zM58 22h6v18h-6z"/><path fill="#ffd966" stroke-width="3" d="M31 6l4 9a4 4 0 0 1-8 0zM46 6l4 9a4 4 0 0 1-8 0zM61 6l4 9a4 4 0 0 1-8 0z"/>'),
    keten: svg(80, 70, '<path fill="none" stroke="#120b24" stroke-width="12" d="M8 6c4 34 60 34 64 0"/><path fill="none" stroke="#ffd966" stroke-width="6" stroke-dasharray="7 5" d="M8 6c4 34 60 34 64 0"/><circle cx="40" cy="46" r="17" fill="#ffd966"/><path fill="#fffdf5" stroke-width="3" d="M33 38h14v16H33z"/>'),
    noten: svg(110, 70, '<path fill="#120b24" stroke-width="3" d="M14 54a8 6 0 1 0 14 0V18l26-6v32a8 6 0 1 0 6 6V4L22 12v38zM78 60a8 6 0 1 0 14 0V26l10 10"/>'),
    hart: svg(60, 54, '<path fill="#e0312b" d="M30 50C4 32 2 20 8 10c7-9 18-6 22 5 4-11 15-14 22-5 6 10 4 22-22 40z"/>'),
    vraag: svg(50, 70, '<path fill="none" stroke-width="16" d="M10 20C12 2 42 4 40 22c-2 12-15 10-15 24"/><path fill="none" stroke="#ffd966" stroke-width="8" d="M10 20C12 2 42 4 40 22c-2 12-15 10-15 24"/><circle cx="25" cy="61" r="6" fill="#ffd966"/>'),
    vuur: svg(120, 100, '<path class="hokje-vlam" fill="#e8823a" d="M60 6c6 22 32 30 26 56-3 14-14 22-26 22s-24-8-26-22c-2-14 8-18 10-32 6 4 8 8 9 13 6-10 9-22 7-37z"/><path class="hokje-vlam" fill="#ffd966" d="M60 46c4 12 13 14 11 25-1 7-6 11-11 11s-11-4-11-11c0-9 9-13 11-25z"/><path fill="#8a5a33" d="M12 80l92 10-1 8-92-9zM108 80l-92 10 1 8 92-9z"/>'),
    papier: svg(60, 74, '<path fill="#fffdf5" d="M6 6h48v62H6z"/><path fill="none" stroke-width="3" d="M14 18h32M14 28h26M14 38h32M14 48h20M14 58h28"/>'),
    lijst: (text) => `<b class="hokje-lijst">${both(text)}</b>`,
    klok: svg(64, 64, '<circle cx="32" cy="32" r="27" fill="#fffdf5"/><path fill="none" d="M32 14v18l13 8"/>'),
    bus: svg(80, 120, '<path fill="#8a5a33" d="M34 50h12v68H34z"/><path fill="#d43a3a" d="M8 54V28a18 18 0 0 1 18-18h28a18 18 0 0 1 18 18v26z"/><path fill="#fffdf5" d="M20 26h28v16H20z"/><path fill="#ffd966" d="M72 30h6V12H66"/>'),
    kaas: svg(150, 110, '<path fill="#ffd34d" d="M8 58L100 12c26 6 42 24 42 46v44H8z"/><path fill="#f0b429" d="M8 58h134v44H8z"/><path fill="#d99a1b" stroke-width="3" d="M30 78a9 9 0 1 0 18 0 9 9 0 1 0-18 0zM76 72a7 7 0 1 0 14 0 7 7 0 1 0-14 0zM106 86a8 8 0 1 0 16 0 8 8 0 1 0-16 0zM84 38a8 6 0 1 0 16 0 8 6 0 1 0-16 0z"/>'),
    krant: svg(80, 70, '<path fill="#e9e4d8" d="M6 8h62v54H6z"/><path fill="#cfc8b6" d="M68 18h8v44H6"/><path fill="#120b24" d="M14 16h46v6H14z"/><path fill="none" stroke-width="3" d="M14 32h20M14 40h20M14 48h20"/><path fill="#8fb4d9" stroke-width="3" d="M42 32h18v18H42z"/>'),
    tuin: svg(170, 90, '<g stroke-width="4"><path fill="none" stroke="#3f8f45" stroke-width="6" d="M24 84V44M64 84V34M104 84V46M146 84V36"/><path fill="#d95f8a" d="M12 38a12 12 0 1 1 24 0 12 12 0 1 1-24 0z"/><path fill="#ffd966" d="M52 28a12 12 0 1 1 24 0 12 12 0 1 1-24 0z"/><path fill="#9a78d9" d="M92 40a12 12 0 1 1 24 0 12 12 0 1 1-24 0z"/><path fill="#e0312b" d="M134 30a12 12 0 1 1 24 0 12 12 0 1 1-24 0z"/></g><path fill="#fffdf5" d="M4 86V60l8-8 8 8v26zM38 86V60l8-8 8 8v26zM72 86V60l8-8 8 8v26zM106 86V60l8-8 8 8v26zM142 86V60l8-8 8 8v26z"/><path fill="#fffdf5" d="M0 66h168v8H0z"/>'),
    hark: svg(50, 190, '<path fill="#a9683a" d="M22 34h7v150h-7z"/><path fill="#8b93a8" d="M4 26h42v9H4zM5 8h5v18H5zM18 8h5v18h-5zM30 8h5v18h-5zM41 8h5v18h-5z"/>'),
    hek: svg(170, 110, '<path fill="#8b93a8" d="M20 30h9v76h-9zM140 30h9v76h-9z"/><path fill="#fffdf5" d="M4 26h162v26H4zM4 66h162v20H4z"/><path fill="#e0312b" stroke="none" d="M14 29h18L20 49H7zM56 29h20L64 49H44zM100 29h20l-12 20H88zM144 29h18l-10 20h-20zM30 69h20L38 83H18zM76 69h20L84 83H64zM122 69h20l-12 14h-20z"/><path fill="#ffd966" d="M30 14a9 9 0 1 1-18 0 9 9 0 1 1 18 0z"/>'),
  };

  // ---------- a beard ----------
  // Where the face is in the picture of the head, in a box of 100 by 100
  function faceOf(picture) {
    const small = document.createElement('canvas');
    small.width = small.height = 100;
    const look = small.getContext('2d', { willReadFrequently: true });
    look.drawImage(picture, 0, 0, 100, 100);
    const { data } = look.getImageData(0, 0, 100, 100);
    const rows = [];
    for (let y = 0; y < 100; y++) {
      let [from, to] = [100, 0];
      for (let x = 0; x < 100; x++) if (data[(y * 100 + x) * 4 + 3] > 90) [from, to] = [Math.min(from, x), x];
      if (to - from > 8) rows.push({ y, from, to, wide: to - from });
    }
    if (!rows.length) return { x: 50, half: 25, top: 10, chin: 80 };
    const widest = Math.max(...rows.map((row) => row.wide));
    const face = rows.filter((row) => row.wide > widest * 0.6); // without the neck, and without a comb on top
    const [top, chin] = [face[0].y, face.at(-1).y];
    const cheek = face.reduce((best, row) => (Math.abs(row.y - (top + (chin - top) * 0.62)) < Math.abs(best.y - (top + (chin - top) * 0.62)) ? row : best));
    return { x: (cheek.from + cheek.to) / 2, half: cheek.wide / 2, top, chin };
  }
  const HAIR = [['#6b4226', '#4a2c17'], ['#b9b4c4', '#8d879c'], ['#d9772e', '#a9561b'], ['#2f2a38', '#17131f']];
  function growBeard(w, long) {
    const at = w.parts.findIndex(({ part }) => part === 'head');
    const head = w.parts[at];
    if (!head) return;
    const { x, half, top, chin } = faceOf(head.picture);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 400; // two heads wide and high, half a head to the left of it
    const ctx = canvas.getContext('2d');
    const [light, dark] = pick(HAIR);
    let grown = -1;
    function draw(length) {
      ctx.setTransform(2, 0, 0, 2, 100, 0);
      ctx.clearRect(-50, 0, 200, 200);
      const [high, mouth] = [top + (chin - top) * 0.55, top + (chin - top) * 0.88];
      const tip = Math.min(192, chin + 8 + length * 108);
      const wave = Math.min(9, length * 16);
      const path = new Path2D(`M${x - half} ${high}C${x - half * 1.16} ${chin} ${x - half * 0.9 - wave} ${(chin + tip) / 2} ${x - half * 0.3} ${tip - 5}L${x - half * 0.16} ${tip - 13}L${x} ${tip}L${x + half * 0.2} ${tip - 11}L${x + half * 0.36} ${tip - 4}C${x + half * 0.9 + wave} ${(chin + tip) / 2} ${x + half * 1.16} ${chin} ${x + half} ${high}C${x + half * 0.8} ${mouth} ${x + half * 0.45} ${mouth + 2} ${x} ${mouth}C${x - half * 0.45} ${mouth + 2} ${x - half * 0.8} ${mouth} ${x - half} ${high}z`);
      ctx.lineWidth = 4;
      ctx.lineJoin = ctx.lineCap = 'round';
      ctx.fillStyle = light;
      ctx.fill(path);
      ctx.strokeStyle = dark;
      ctx.lineWidth = 3;
      for (const side of [-0.45, 0, 0.45]) if (length > 0.12) ctx.stroke(new Path2D(`M${x + half * side} ${mouth + 9}Q${x + half * side * 1.4 + 3} ${(mouth + tip) / 2} ${x + half * side * 0.5} ${tip - 20 - Math.abs(side) * 12}`));
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#120b24';
      ctx.stroke(path);
    }
    w.parts = w.parts.toSpliced(at + 1, 0, { ...head, picture: canvas, x: head.x - head.size / 2, y: head.y, size: head.size * 2 });
    w.beard = {
      goal: long * 0.3,
      show() { this.goal = long; }, // the camera is there: it grows while you watch
      step(dt) {
        const next = grown < 0 ? this.goal : grown + (this.goal - grown) * Math.min(1, dt * 1.3);
        if (Math.abs(next - grown) < 0.002) return;
        grown = next;
        draw(grown);
      },
    };
    w.beard.step(0);
  }
  async function wear(w, hat) {
    const avatar = { ...w.person.avatar, hat };
    const parts = await Avatar.layers(avatar);
    if (w.officer) return;
    w.person.avatar = avatar;
    w.parts = parts;
  }

  // ---------- what somebody holds: it goes along with him ----------
  // up: how high, in avatar pixels. ahead: to the side he looks at
  function hold(w, drawing, wideness, { up = 90, ahead = 34 } = {}) {
    const el = put(drawing, 'hokje-ding is-voor');
    el.style.width = `${wideness * unit()}px`;
    (w.held = w.held || []).push({ el, up, ahead });
    carry(w);
  }
  function carry(w) {
    for (const { el, up, ahead } of w.held || []) el.style.transform = `translate(calc(${(w.x + w.dir * ahead * unit()).toFixed(1)}px - 50%), ${-(w.lane + w.lift + (w.tent ? Math.max(20, up - 60) : up) * (w.scale || 1) * unit()).toFixed(1)}px)`;
  }
  function drop(w) {
    for (const { el } of w.held || []) el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250 }).onfinish = () => el.remove();
    w.held = null;
  }

  // ---------- what is really there ----------
  const REAL = {
    // what they shout
    eenbeen: ({ someone }) => someone(['Eén been. Sinds vanochtend. Niet duwen.', 'One leg. Since this morning. Do not push.'], { habit: 'eenbeen' }),
    provincie: ({ ground, last }) => ground(sign(['Welkom in de volgende provincie', 'Welcome to the next province'], '#4fa3d9'), 170, last + 150 * unit(), true),
    nummers: ({ people }) => people.forEach((w, i) => { if (!w.officer && !w.beard && !w.held?.some(({ el }) => el.querySelector('.is-groot'))) hold(w, `<b class="hokje-nummer">${i + 1}</b>`, 34, { up: 92, ahead: 2 }); }),
    broodjes: ({ someone }) => someone(['Broodje kaas! Broodje wachten! Twee euro!', 'Cheese sandwich! Waiting sandwich! Two euros!'], { habit: 'dienblad', holds: [ART.broodjes, 88, { up: 82, ahead: 48 }] }),
    vrienden({ pair }) {
      const two = pair(['Dit is mijn beste vriend. Al elf minuten.', 'This is my best friend. For eleven minutes now.'], ['Wij gaan samen op vakantie. Naar een andere rij.', 'We are going on holiday together. To another queue.']);
      if (!two) return;
      two.forEach((w, i) => { w.habit = 'vriend'; w.face = i ? -1 : 1; });
      hold(two[0], ART.hart, 40, { up: 214, ahead: 37 });
    },
    tent: ({ camp }) => camp(),
    vergeten: ({ someone }) => someone(['Weet jij waarom ik hier sta? Eerlijk zeggen.', 'Do you know why I am here? Be honest.'], { habit: 'kijkt', holds: [ART.vraag, 30, { up: 208, ahead: 0 }] }),
    baard({ someone, seconds }) {
      const w = someone(['Kijk dan! Een BAARD! Hij groeit nog steeds!', 'Look at this! A BEARD! It is still growing!'], { habit: 'baard' });
      if (w) growBeard(w, clamp(0.5 + (seconds - 58) / 80, 0.5, 1));
    },
    jarig({ someone, people }) {
      const w = someone(['Ik ben jarig! Er is taart! En geen wc!', 'It is my birthday! There is cake! And no toilet!'], { habit: 'dienblad', hat: 'feest', holds: [ART.taart, 62, { up: 84, ahead: 48 }] });
      const at = people.indexOf(w);
      if (w) for (const one of [people[at - 1], people[at + 1]]) if (one && !one.officer && !one.hasHat) dress(one, 'feest');
    },
    burgemeester: ({ someone }) => someone(['Als burgemeester van deze rij beloof ik: een TWEEDE wc!', 'As mayor of this queue I promise: a SECOND toilet!'], { habit: 'zwaait', hat: 'hoog', holds: [ART.keten, 54, { up: 98, ahead: 2 }] }),
    lied({ someone, people }) {
      const w = someone(['♪ Hij zit er nog, hij zit er nog, hij zit er nog een uur... ♪', '♪ Still in there, still in there, still in there for hours... ♪'], { habit: 'zingt', holds: [ART.noten, 62, { up: 212, ahead: 30 }] });
      const at = people.indexOf(w);
      if (w) for (const one of [people[at - 1], people[at + 1]]) if (one && !one.role && !one.officer && !one.isCamper) one.habit = 'zingt';
    },
    kleinkind() {}, // js/hokje.js lets the grandchild join right away
    gezellig: ({ ground, people }) => { if (people.length > 5) ground(ART.vuur, 84, (spot(3) + spot(4)) / 2, true); },

    // what you ticked
    leeft: ({ beside }) => beside(sign(['Bewoner: LEEFT', 'Resident: ALIVE'], '#4fc36b'), 120),
    toespraak: ({ someone }, line) => someone(line, { habit: 'leest', holds: [ART.papier, 40, { up: 100, ahead: 40 }] }),
    later: ({ someone }, line) => someone(line, { habit: 'horloge', holds: [ART.klok, 46, { up: 112, ahead: 42 }] }),
    lijst: ({ someone }, line) => someone(line, { habit: 'dienblad', holds: [ART.lijst(['JA', 'YES']), 76, { up: 92, ahead: 46 }] }),
    bewoner({ beside, someone }, line) {
      beside(ART.bus, 58);
      someone(line, { habit: 'dienblad', holds: [ART.taart, 62, { up: 84, ahead: 48 }] });
    },
    voeren({ beside, someone }, line) {
      beside(sign(['NIET VOEREN', 'DO NOT FEED'], '#ffd966'), 112);
      someone(line);
    },
    kaas({ someone, ground }, line) {
      const w = someone(line);
      if (w) ground(ART.kaas, 104, w.x + 6, true);
    },
    gedicht: ({ someone }, line) => someone(line, { habit: 'leest', holds: [ART.papier, 40, { up: 100, ahead: 40 }] }),
    n412: ({ someone }, line) => someone(line, { holds: ['<b class="hokje-nummer is-groot">412</b>', 66, { up: 100, ahead: 14 }] }),
    n413: ({ someone }, line) => someone(line, { holds: ['<b class="hokje-nummer is-groot">413</b>', 66, { up: 100, ahead: 14 }] }),
    adres({ beside, someone }, line) {
      beside(sign(['Hoge Nood 1', '1 Urgent Need'], '#4fa3d9'), 112);
      someone(line, { habit: 'dienblad', holds: [ART.krant, 56, { up: 88, ahead: 46 }] });
    },
    tuin({ beside, someone }, line) {
      beside(ART.tuin, 122);
      someone(line, { habit: 'dienblad', holds: [ART.hark, 34, { up: 6, ahead: 46 }] });
    },
    verbouwing({ beside, someone }, line) {
      beside(ART.hek, 124);
      someone(line, { habit: 'hamer' });
    },
    getuige: ({ someone }, line) => someone(line, { hat: 'politie' }),
    lachen({ someone, people }, line) {
      const at = people.indexOf(someone(line, { habit: 'lacht' }));
      for (const w of people.slice(Math.max(1, at - 2), at + 3)) if (!w.role && !w.isCamper && !w.officer) w.habit = 'lacht';
    },
  };
  function dress(w, hat) {
    w.hasHat = true;
    wear(w, hat).catch(() => {}); // no pictures, no hat
  }

  let told = []; // [id, line] everything that happened, the first one first
  let things = [];
  return {
    happens(id, line) { if (REAL[id] && !told.some(([one]) => one === id)) told.push([id, line]); },
    knows: (id) => told.some(([one]) => one === id),
    start() { told = []; },
    carry,
    drop,
    // people: the queue, from the door on
    build(people, seconds) {
      const last = people.length ? spot(people.length - 1) : doorX();
      const usual = people.length > 5 ? people.slice(1, -2) : people.slice(1); // the last two have something else to say
      const able = (w) => w && !w.role && !w.officer && !w.isCamper && !w.isKid;
      const far = (w) => Math.min(9, ...people.map((one, i) => (one.role ? Math.abs(i - people.indexOf(w)) : 9)));
      const asks = (w, line) => Object.assign(w, { role: true, own: line, story: line });
      let slot = 0;
      const tools = {
        people, seconds, last,
        // Not next to somebody who has a story too, when that is possible
        someone(line, { habit, hat, holds } = {}) {
          const free = usual.filter(able);
          const best = Math.max(...free.map(far));
          const w = pick(free.filter((one) => far(one) >= Math.min(best, 4)));
          if (!w) return null;
          asks(w, line);
          if (habit) w.habit = habit;
          if (hat) dress(w, hat);
          if (holds) hold(w, ...holds);
          return w;
        },
        pair(one, two) {
          const starts = usual.filter((w, i) => able(w) && able(usual[i + 1]));
          if (!starts.length) return null;
          const w = pick(starts);
          const other = people[people.indexOf(w) + 1];
          asks(w, one);
          asks(other, two);
          return [w, other];
        },
        camp() {
          const w = people.findLast((one) => able(one)) || null;
          if (w && !people.some((one, i) => one.isCamper && i >= people.length - 3)) Object.assign(w, { isCamper: true, packs: 1 + Math.random() * 2 });
        },
        ground(drawing, wideness, x, isFront = false) {
          const el = put(drawing, `hokje-ding${isFront ? ' is-voor' : ''}`);
          el.style.cssText = `width:${wideness * unit()}px;transform:translate(calc(${x}px - 50%), ${isFront ? -4 : -34}px)`;
          things.push(el);
        },
        beside(drawing, wideness) {
          tools.ground(drawing, wideness, doorX() - (62 + wide() / 2 + slot) * unit());
          slot += wideness + 12;
        },
      };
      // What you ticked goes first: that is what you want to see. The numbers last: not over somebody's beard
      const turn = ([id, line]) => (line ? 0 : id === 'nummers' ? 2 : 1);
      for (const [id, line] of [...told].sort((a, b) => turn(a) - turn(b))) REAL[id](tools, line);
      return things.length;
    },
    clear() {
      for (const el of things) el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500 }).onfinish = () => el.remove();
      things = [];
    },
  };
};
