// More things that ordinary people on the street of the homepage do. js/voorbijgangers.js loads this, lends its tools and
// adds these to its own ALONE and TOGETHER: it says how they work. In the console: mieles.voorbij('high5').
window.Ontmoetingen = function ({ road, say, put, size, during, idle, walkTo, snap, shake, clamp, mix, pick, width, pose, tell }) {
  const at = (el, x, up, more = '') => { el.style.transform = `translate(${x}px, ${-up}px) translateX(-50%) ${more}`; };
  const hand = (w) => w.lane + 262 * size(); // how high his hand is when he holds it up
  // The other one says something. a is the one whose act this is, he waits
  function* reply(a, b, line, seconds = 2) {
    a.talk = 0;
    say(b, line, seconds);
    yield* idle(a, seconds + 0.1);
  }

  const CLOUD = '<svg viewBox="0 0 110 56" aria-hidden="true"><path fill="#aab4c8" stroke="#1d1336" stroke-width="4" stroke-linejoin="round" d="M22 50a16 16 0 0 1-2-32 22 22 0 0 1 40-8 19 19 0 0 1 30 12 14 14 0 0 1-2 28z"/></svg>';
  const UMBRELLA = '<svg viewBox="0 0 130 100" aria-hidden="true"><path fill="none" stroke="#5a3214" stroke-width="5" d="M65 40v56"/><path fill="#d0392d" stroke="#1d1336" stroke-width="4" stroke-linejoin="round" d="M5 48C10 16 38 4 65 4s55 12 60 44c-9-8-21-8-30 0-9-8-21-8-30 0-9-8-21-8-30 0-9-8-21-8-30 0z"/></svg>';
  const BALLOON = '<svg viewBox="0 0 46 110" aria-hidden="true"><path fill="none" stroke="white" stroke-width="2" d="M23 58c6 14-6 26 0 50"/><path fill="#e0312b" stroke="#1d1336" stroke-width="3" d="M23 3c12 0 20 10 20 23S31 54 23 54 3 39 3 26 11 3 23 3zM18 60l5-7 5 7z"/><path fill="#ff9c97" d="M12 14h6v10h-6z"/></svg>';

  const ALONE = {
    // One cloud, for one person
    * wolkje(w) {
      const cloud = put(CLOUD, 'set-prop ontmoeting-wolk');
      const rain = put('', 'set-prop ontmoeting-regen');
      const high = w.lane + 330 * size();
      const above = (x) => {
        at(cloud, x, high);
        at(rain, x, w.lane);
      };
      rain.style.setProperty('--high', `${high - w.lane + 6}px`);
      let umbrella;
      try {
        say(w, ['Regen? Nu?', 'Rain? Now?'], 1.7);
        yield* during(1.8, (t, time) => { above(w.x); w.pose = { ...Avatar.move(w.person.avatar, 'idle', time / 2.6), head: -16 }; });
        const start = w.x;
        const goal = clamp(w.x + (w.x < width() / 2 ? 150 : -150), 80, width() - 80);
        w.dir = Math.sign(goal - start) || 1;
        yield* during(1.1, (t, time) => { // runs away. The cloud needs a moment
          w.x = mix(start, goal, t);
          w.pose = Avatar.move(w.person.avatar, 'walk', time * 2.4);
          above(mix(start, goal, Math.max(0, t * 1.3 - 0.3)));
        });
        say(w, ['Het is persoonlijk.', 'It is personal.'], 1.8);
        yield* during(1.9, (t, time) => { above(w.x); w.pose = Avatar.move(w.person.avatar, 'idle', time / 2.6); });
        umbrella = put(UMBRELLA, 'set-prop ontmoeting-paraplu');
        say(w, ['Ha! Paraplu.', 'Ha! Umbrella.'], 1.6);
        yield* during(1.7, (t, time) => {
          at(umbrella, w.x + w.dir * 14, w.lane + 236 * size(), `scale(${Math.max(0.05, Math.min(1, time * 5))})`);
          w.pose = { rightArm: -150, leftArm: -4 };
          above(w.x);
        });
        rain.remove(); // of course
        yield* during(1.3, (t) => { at(cloud, w.x + 260 * t * t, high + 40 * t); cloud.style.opacity = 1 - t; });
        cloud.remove();
        say(w, ['Natuurlijk. Nu is het droog.', 'Of course. Now it is dry.'], 2.2);
        yield* during(2.3, () => { w.pose = { rightArm: -150, leftArm: -4, head: 12 }; });
      } finally {
        for (const el of [cloud, rain, umbrella]) el?.remove();
      }
    },

    * navigatie(w) {
      const phone = (time) => ({ ...pose('idle', 'telefoon', time / 2.6) });
      for (const [line, turn] of [[['"Ga rechtdoor."', '"Go straight on."'], 0], [['"Keer om, indien mogelijk."', '"Turn around, if possible."'], 1], [['"Keer om, indien mogelijk."', '"Turn around, if possible."'], 1], [['"Bestemming bereikt."', '"You have arrived."'], 0]]) {
        if (turn) w.dir *= -1;
        say(w, line, 1.8);
        const start = w.x;
        const goal = clamp(w.x + w.dir * 50, 60, width() - 60);
        yield* during(1.9, (t, time) => {
          w.x = mix(start, goal, Math.min(1, t * 2));
          w.pose = { ...phone(time), ...(t < 0.5 ? { rightLeg: Math.sin(time * 9) * 20, leftLeg: -Math.sin(time * 9) * 20 } : {}) };
        });
      }
      yield* tell(w, pick([['Ik stond hier net ook al.', 'I was standing here a moment ago.'], ['Mijn bestemming is een stoeptegel.', 'My destination is a paving stone.']]), 2.4);
    },

    // One coin, one balloon
    * ballon(w) {
      const balloon = put(BALLOON, 'set-prop ontmoeting-ballon');
      const hold = (time) => {
        at(balloon, w.x + w.dir * 16, hand(w) + w.lift - 26, `rotate(${Math.sin(time * 2) * 6}deg)`);
        w.pose = { rightArm: -172, leftArm: -10 + Math.sin(time * 3) * 8 };
      };
      try {
        say(w, ['Ik heb een ballon!', 'I have a balloon!'], 1.8);
        yield* during(1.9, (t, time) => hold(time));
        const high = 190 * size();
        w.talk = 0;
        const feet = (time) => { w.pose.rightLeg = Math.sin(time * 7) * 26; w.pose.leftLeg = -Math.sin(time * 7) * 26; };
        yield* during(2.2, (t, time) => { w.lift = high * t * t * (3 - 2 * t); hold(time); feet(time); });
        say(w, ['Hij heeft mij.', 'It has me.'], 2);
        yield* during(2.1, (t, time) => { w.lift = high + Math.sin(time * 3) * 7; hold(time); feet(time); });
        balloon.innerHTML = '';
        const from = w.lift;
        say(w, ['PANG', 'POP'], 0.8);
        yield* during(0.45, (t) => { w.lift = from * (1 - t * t); w.pose = { rightArm: 160, leftArm: -160, rightLeg: 20, leftLeg: -20 }; });
        w.lift = 0;
        shake();
        yield* during(1.2, (t) => { w.pose = pose('death', 'pannenkoek', Math.min(1, 0.3 + t)); });
        yield* tell(w, ['Goede ballon. Vijf sterren.', 'Good balloon. Five stars.'], 2.2);
      } finally {
        balloon.remove();
      }
    },

    // He has seen you, behind the glass
    * glas(w) {
      const goal = clamp(w.x, 130, width() - 130);
      yield* walkTo(w, goal);
      yield* tell(w, ['Wacht eens. Zit daar iemand?', 'Wait a moment. Is somebody there?'], 2);
      yield* during(0.9, (t, time) => { w.scale = 1 + 0.75 * t; w.pose = Avatar.move(w.person.avatar, 'walk', time * 1.6); });
      say(w, ['*tok tok tok*', '*knock knock knock*'], 1.5);
      yield* during(1.6, (t, time) => { w.pose = { rightArm: -150 + Math.abs(Math.sin(time * 9)) * 30, leftArm: -10 }; });
      yield* tell(w, ['Hallo? Kun jij even in de code kijken waar ik heen moet?', 'Hello? Could you look in the code where I am supposed to go?'], 3);
      yield* during(2, (t, time) => { w.pose = { head: 14, rightArm: -168, leftArm: 168, x: Math.sin(time * 2) * 5 }; }); // hands next to his eyes
      yield* tell(w, ['Hij knippert. Hij leeft!', 'It blinks. It is alive!'], 2);
      yield* during(0.8, (t, time) => { w.scale = 1.75 - 0.75 * t; w.pose = Avatar.move(w.person.avatar, 'walk', time * 1.6); });
      w.scale = 1;
    },
  };

  const TOGETHER = {
    * high5(a, b) {
      yield* tell(a, ['High five!', 'High five!'], 1.2);
      for (const [mine, theirs] of [[-150, -70], [-74, -160]]) { // high, low. And the other way round
        yield* during(0.8, (t, time) => {
          const go = Math.sin(Math.min(1, time * 2.2) * Math.PI * 0.5);
          a.pose = { rightArm: mine * go, body: 7 * go };
          b.order = () => ({ rightArm: theirs * go, body: 7 * go });
        });
        a.talk = 0;
        b.order = null;
        yield* idle(a, 0.3);
      }
      yield* reply(a, b, ['Kijk naar mijn elleboog. Dat helpt.', 'Look at my elbow. That helps.'], 2.2);
      yield* during(1.2, (t) => { // very concentrated
        a.pose = { rightArm: 100 * t, body: -9 * t, head: 14 };
        b.order = () => ({ rightArm: 100 * t, body: -9 * t, head: 14 });
      });
      yield* during(0.16, (t) => {
        a.pose = { rightArm: mix(100, -128, t), body: 12 };
        b.order = () => ({ rightArm: mix(100, -128, t), body: 12 });
      });
      say(a, ['*KLETS*', '*SMACK*'], 1);
      shake();
      yield* during(1.2, (t) => {
        a.pose = pose('death', 'omvallen', Math.min(1, t * 1.6));
        b.order = () => pose('death', 'omvallen', Math.min(1, t * 1.6));
      });
      a.talk = 0;
      say(b, ['Perfect.', 'Perfect.'], 1.7);
      yield* during(1.6, () => { a.pose = pose('death', 'omvallen', 1); });
      b.order = null;
    },

    * selfie(a, b, side) {
      yield* tell(a, ['Even een foto. Kom erbij!', 'Photo time. Get in here!'], 1.8);
      b.order = (time) => pose('win', 'dab', time * 0.8);
      yield* during(1.4, () => { a.pose = { rightArm: -118, head: 4 }; });
      const photo = put('<canvas width="268" height="220"></canvas>', 'set-prop ontmoeting-foto');
      try {
        // What you see on it is really them
        const ctx = photo.firstChild.getContext('2d');
        [[a, 80], [b, 190]].forEach(([one, x], i) => {
          const picture = one.el.querySelector('canvas');
          const scale = 560 / picture.height;
          ctx.save();
          ctx.translate(x, i ? 128 : 112);
          ctx.rotate((i ? 1 : -1) * 0.16);
          ctx.drawImage(picture, -picture.width * scale / 2, -190, picture.width * scale, 560);
          ctx.restore();
        });
        const x = (a.x + b.x) / 2;
        shake();
        yield* during(0.5, (t) => { at(photo, x, a.lane + 262 * size(), `rotate(${-5 + 12 * (1 - t)}deg) scale(${Math.max(0.05, t)})`); a.pose = { rightArm: -118, head: 4 }; });
        b.order = null;
        yield* idle(a, 2.2);
        say(b, ['Mijn hoofd staat er half op.', 'Half of my head is missing.'], 2.1);
        yield* idle(a, 2.2);
        b.talk = 0;
        say(a, pick([['Dat is je goede helft.', 'That is your good half.'], ['Dat komt door je hoofd.', 'That is because of your head.']]), 2.2);
        yield* idle(a, 2.3);
        a.talk = 0;
        yield* during(0.8, (t) => at(photo, x - side * 200 * t, a.lane + 262 * size() + 240 * t, `rotate(${-5 - 300 * t}deg)`)); // the wind
      } finally {
        photo.remove();
      }
    },

    * touw(a, b, side) {
      const rope = put('', 'set-prop ontmoeting-touw');
      const [ax, bx] = [a.x, b.x];
      const tie = () => {
        const [from, to] = a.x < b.x ? [a, b] : [b, a];
        const wide = Math.max(10, to.x - from.x - 44);
        rope.style.width = `${wide}px`;
        rope.style.transform = `translate(${from.x + 22}px, ${-(a.lane + b.lane) / 2 - 128 * size()}px) rotate(${Math.atan2(from.lane - to.lane, wide) / 3}rad)`;
      };
      try {
        tie();
        yield* tell(a, ['Laat los, dit is mijn touw.', 'Let go, this is my rope.'], 1.9);
        yield* reply(a, b, ['Nee, dit is míjn touw.', 'No, this is MY rope.'], 1.7);
        b.talk = 0;
        yield* during(3, (t, time) => {
          const pull = Math.sin(time * 2.6) * 22 + snap(time, 0.07) * 2;
          a.x = ax + side * 18 + pull;
          b.x = bx - side * 18 + pull;
          a.pose = { rightArm: -80, leftArm: -74, body: -20 - pull * side * 0.3, rightLeg: -22, leftLeg: 16 };
          b.order = () => ({ rightArm: -80, leftArm: -74, body: -20 + pull * side * 0.3, rightLeg: -22, leftLeg: 16 });
          tie();
        });
        yield* reply(a, b, ['Weet je wat? Hou maar.', 'You know what? Keep it.'], 1.4);
        b.order = null;
        rope.remove();
        const from = a.x;
        const to = clamp(from + side * 190, 50, width() - 50);
        yield* during(0.8, (t) => {
          a.x = mix(from, to, t);
          a.lift = 60 * 4 * t * (1 - t);
          a.pose = { spin: -300 * t, rightArm: 150, leftArm: -150 };
        });
        a.lift = 0;
        shake();
        yield* during(1, (t) => { a.pose = pose('death', 'pannenkoek', Math.min(1, 0.3 + t)); });
        yield* tell(a, ['Gewonnen.', 'I won.'], 1.8);
      } finally {
        rope.remove();
      }
    },

    // Is it a mirror, or somebody else?
    * spiegel(a, b) {
      const both = function* (seconds, draw) {
        yield* during(seconds, (t, time) => {
          a.pose = draw(time);
          b.order = () => draw(time);
        });
      };
      yield* tell(a, ['Een spiegel? Hier?', 'A mirror? Here?'], 1.7);
      a.talk = 0;
      yield* both(1.6, (time) => ({ rightArm: 145 + Math.sin(time * 12) * 16 }));
      yield* both(1.4, (time) => ({ rightLeg: Math.sin(time * 5) * 40, body: -6 }));
      yield* both(1.5, (time) => pose('win', 'floss', time * 1.6));
      b.order = null;
      yield* tell(a, ['Ik zie er goed uit vandaag.', 'I look good today.'], 1.9);
      a.dir *= -1; // walks away, and has a look over his shoulder
      yield* idle(a, 0.8);
      a.talk = 0;
      say(b, ['Hè hè. Eindelijk.', 'Phew. Finally.'], 1.6);
      b.order = () => ({ body: 24, head: 14, rightArm: -20, leftArm: -20 });
      yield* idle(a, 1.7);
      a.dir *= -1;
      b.order = () => ({ rightArm: 20, leftArm: -20 });
      yield* tell(a, ['...', '...'], 1.6);
      yield* reply(a, b, ['...', '...'], 1.4);
      b.order = null;
    },
  };
  void road;
  return { ALONE, TOGETHER, CLOUD };
};
