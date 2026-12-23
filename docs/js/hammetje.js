// Max (b) is going to put a little ham in the oven, and Bart (a) cannot stand it when he says that. Nobody knows why, and Bart
// does not know either. js/vrienden.js loads this and lends its tools. In the console: mieles.samen('bart', 'max', 'hammetje').
window.Hammetje = function ({ put, say, size, during, idle, walkTo, snap, shake, clamp, mix, width, pose }) {
  const OVEN = `<svg viewBox="0 0 100 104" aria-hidden="true"><g stroke="#000" stroke-width="3" stroke-linejoin="round">
    <rect x="4" y="4" width="92" height="94" rx="4" fill="#d9d5e6"/><path d="M4 26h92"/><circle cx="20" cy="15" r="5" fill="#c0392b"/><circle cx="38" cy="15" r="5" fill="#1d1336"/><rect x="58" y="9" width="28" height="11" fill="#1d1336"/>
    <rect class="oven-window" x="16" y="42" width="68" height="42" rx="3"/><path stroke-width="5" stroke-linecap="round" d="M22 34h56"/><path fill="#1d1336" d="M10 98h14v5H10zM76 98h14v5H76z"/></g></svg>`;
  const HAM = `<svg viewBox="0 0 60 40" aria-hidden="true"><g stroke="#000" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
    <path fill="#fbf7ec" d="M42 16l8-5c1-5 8-4 7 1 4 2 2 8-2 7l-9 5z"/><path fill="#e88a8a" d="M4 24C3 12 14 4 26 5c10 0 18 6 19 14 0 9-9 17-22 17C12 36 5 32 4 24z"/>
    <path fill="none" stroke="#a94f4f" d="M15 13l14 16M24 10l12 14M11 20l9 10"/></g></svg>`;
  const BRICKS = [0, 1].map((odd) => `<svg viewBox="0 0 60 24" aria-hidden="true"><g stroke="#000" stroke-width="3" fill="#b5533c">${odd ? '<path d="M2 2h16v20H2zM18 2h26v20H18zM44 2h14v20H44z"/>' : '<path d="M2 2h28v20H2zM30 2h28v20H30z"/>'}</g></svg>`);

  return function* (a, b, side) {
    const unit = size();
    const things = [];
    const thing = (html, wide, extra = '') => {
      const el = put(html, `set-prop ${extra}`);
      el.style.width = `${wide * unit}px`;
      things.push(el);
      return el;
    };
    const at = (el, x, up, more = '') => { el.style.transform = `translate(${x}px, ${-up}px) translateX(-50%) ${more}`; };
    // One of them talks, both have something to do meanwhile
    const line = function* (who, words, seconds, mine = null, his = null) {
      const [one, other] = who ? [b, a] : [a, b];
      other.talk = 0;
      say(one, words, seconds);
      yield* during(seconds + 0.1, (t, time) => {
        a.pose = mine ? mine(time) : Avatar.move(a.person.avatar, 'idle', time / 2.6);
        b.order = his ? his(time) : null;
      });
    };
    const shiver = (time) => ({ x: snap(time, 0.05) * 4, head: snap(time, 0.06, 1) * 8, rightArm: 20, leftArm: -20, body: -4 });
    const ears = (time) => ({ rightArm: 158, leftArm: -158, head: Math.sin(time * 9) * 12, body: -6 }); // his hands on his ears
    const proud = (time) => ({ rightArm: -100 + Math.sin(time * 5) * 8, leftArm: 30, head: -6 });

    // Room for Bart, a wall, Max and an oven
    const middle = clamp(b.x, 175 * unit, width() - 175 * unit);
    b.goal = middle - side * 10 * unit;
    yield* walkTo(a, middle + side * 125 * unit);
    for (let time = 0; b.goal !== null && time < 3; time += yield) a.pose = Avatar.move(a.person.avatar, 'idle', time / 2.6);
    a.dir = -side;
    b.dir = side;
    const ovenX = b.x - side * 112 * unit;
    const wallX = (a.x + b.x) / 2;
    try {
      yield* line(1, ['Ik ga een hammetje in de oven doen.', 'I am going to put a little ham in the oven.'], 2.4, null, proud);
      yield* line(0, ['Nee.', 'No.'], 1.2, shiver);
      yield* line(1, ['Een HAMMETJE.', 'A little HAM.'], 1.6, shiver, proud);
      yield* line(0, ['Zeg dat niet.', 'Do not say that.'], 1.6, ears);

      const oven = thing(OVEN, 104, 'ham-oven');
      b.dir = -side;
      yield* during(0.5, (t, time) => {
        at(oven, ovenX, b.lane, `scale(${Math.max(0.01, t < 0.7 ? t * 1.6 : 1.12 - ((t - 0.7) / 0.3) * 0.12)})`);
        a.pose = shiver(time);
      });
      shake();
      yield* line(0, ['Waar haal je die oven vandaan?!', 'Where did you get that oven?!'], 1.9, (time) => ({ ...shiver(time), rightArm: -84 }));
      const ham = thing(HAM, 58);
      a.talk = 0;
      say(b, ['Hammetje...', 'Little ham...'], 1.6);
      yield* during(1.7, (t, time) => { // slowly, so he sees it
        at(ham, mix(b.x - side * 24 * unit, ovenX, t), b.lane + (150 * (1 - t) + 34 * t + 26 * Math.sin(t * Math.PI)) * unit, `rotate(${Math.sin(time * 6) * 10}deg)`);
        b.order = { rightArm: -90 + 30 * t, leftArm: -84 + 30 * t, head: 6 };
        a.pose = ears(time);
      });
      ham.remove();
      oven.classList.add('is-on');
      b.order = null;
      b.dir = side;
      yield* line(1, ['...in de oven.', '...in the oven.'], 1.6, ears, proud);

      // Then he does what he does best
      yield* line(0, ['Oké. Ik bouw wel even iets.', 'Okay. I will just build something.'], 1.7);
      const rows = 11;
      for (let i = 0; i < rows; i++) {
        const row = thing(BRICKS[i % 2], 58);
        const up = Math.min(a.lane, b.lane) + i * 22 * unit;
        yield* during(0.17, (t) => {
          at(row, mix(a.x, wallX, t), up + 40 * unit * (1 - t));
          a.pose = { rightArm: -70 - i * 8 + 20 * t, leftArm: -60 - i * 8, head: -i };
        });
      }
      shake();
      yield* line(0, ['Zo. Stilte.', 'There. Silence.'], 1.7, () => ({ rightArm: 12, leftArm: -12, head: -4 }));
      yield* during(1.4, (t, time) => { a.pose = Avatar.move(a.person.avatar, 'idle', time / 2.6); });
      for (const words of [['Hammetje.', 'Little ham.'], ['Ham. Me. Tje.', 'Lit. Tle. Ham.']]) { // over the wall
        say(b, words, 1.3);
        yield* during(1.4, (t, time) => {
          b.el.classList.add('is-peeking'); // what he says comes above the wall too
          b.lift = 150 * unit * Math.sin(Math.min(1, t * 1.05) * Math.PI) ** 0.6;
          b.order = { rightArm: 150, leftArm: -150, head: 6 };
          a.pose = t > 0.25 ? ears(time) : { head: -14 };
        });
        b.lift = 0;
        b.el.classList.remove('is-peeking');
      }
      b.order = null;
      yield* during(0.7, (t) => { a.pose = pose('death', 'omvallen', t); });
      shake();
      say(b, ['*TING* Hij is klaar!', '*DING* It is ready!'], 1.9);
      oven.classList.remove('is-on');
      yield* during(2, () => { a.pose = pose('death', 'omvallen', 1); });

      // The wall comes down again, and there is only one question left
      const wall = things.slice(2);
      yield* during(0.6, (t) => {
        wall.forEach((row, i) => at(row, wallX, (Math.min(a.lane, b.lane) + i * 22 * unit) * (1 - t * t), `scale(1, ${Math.max(0.01, 1 - t)})`));
        a.pose = pose('death', 'omvallen', 1 - t);
      });
      for (const row of wall) row.remove();
      shake();
      yield* line(1, ['Waarom vind je dat eigenlijk zo erg?', 'Why do you hate that so much, actually?'], 2.2);
      yield* during(1.2, () => { a.pose = { head: 12, rightArm: 6, leftArm: -6 }; });
      yield* line(0, ['Geen idee.', 'No idea.'], 1.6);
      yield* line(1, ['Wil je een stukje?', 'Want a piece?'], 1.7, null, proud);
      yield* during(1, () => { a.pose = { head: 10, rightArm: 4, leftArm: -4 }; });
      yield* line(0, ['...Ja.', '...Yes.'], 1.5);
      yield* line(1, ['Een stukje HAMMETJE.', 'A piece of little HAM.'], 1.7, shiver, (time) => pose('win', 'juichen', time));
      yield* line(0, ['Ik ga naar huis.', 'I am going home.'], 1.7);
      yield* during(0.4, (t) => at(oven, ovenX, b.lane, `scale(${Math.max(0.01, 1 - t)})`));
    } finally {
      b.lift = 0;
      b.el.classList.remove('is-peeking');
      for (const el of things) el.remove();
    }
    yield* idle(a, 0.1);
  };
};
