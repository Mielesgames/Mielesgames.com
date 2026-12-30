// The theatre: short scenes for ordinary people on the street of the homepage, written as a script instead of as code.
// The scenes are in js/toneel-*.js. js/voorbijgangers.js plays them, and js/afwisseling.js picks one you have not seen yet.
// In the console: mieles.voorbij('the name of a scene').
//
//   Toneel.add({
//     art: { stoel: '<svg viewBox="0 0 60 80">…</svg>' },
//     scenes: {
//       stoeltje: {
//         nature: 'gekkie',                        // optional: only for somebody like that, see NATURES in js/avatar.js
//         cast: 2,                                 // 1 or 2 people, or heads: ['Kip'], ['Boer Harm', 'Kip'], ['*', 'Kip']
//         when: ({ visits, isNew, hour, day, date }) => hour < 6,   // optional. day: 0 is Sunday. date: '12-24'
//         mix: { ding: [['een stoel', 'a chair', 'stoel'], …] },   // optional: {ding} in a text or as art. Another one every time
//         play: [ steps ],
//       },
//       later: { sees: 'stoel', play: [ steps ] },    // see below
//     },
//     things: { stoel: { art: 'stoel', size: 60, name: ['een stoel', 'a chair'] } },   // what can stay behind on the street
//   });
//
// A step. Sizes are in avatar units: somebody is 130 wide and 260 high. Forward is the way he looks, two people look at each other.
//   [0, 'Hoi.', 'Hi.']                     0 (or 1) says it. More: seconds, and a step that goes on meanwhile
//   [0, [['Hoi.', 'Hi.'], ['Hé.', 'Hey.']]]    one of these, another one every time
//   { who: 0, do: 'win floss', for: 2 }    a move of Avatar.MOVES. speed: 2 is twice as fast. who: 'both' too
//   { who: 0, pose: { rightArm: -90 }, for: 1 }   goes to this pose, and stays so until the next do, pose, walk or rest
//   { who: 0, rest: true }                 stands normally again
//   { who: 0, walk: 80 }                   walks forward, or backward with less than 0. speed: 2. as: 'ninja'
//   { who: 0, jump: 90, for: 0.7 }         up and down again. walk: with it, how far. pose or do: what it looks like
//   { who: 0, turn: true }                 looks the other way
//   { who: 0, tremble: 1 }                 shakes from now on, 0 stops it
//   { who: 0, scale: 0.5, for: 1 }         becomes smaller or bigger, and stays so
//   { prop: 'a', art: 'stoel', size: 60, on: 'ground', who: 0, dx: 80, up: 0, turn: 0 }    something appears. on: hand, head,
//                                          ground (stays there), sky (stays there, up is how high). size is how wide
//   { prop: 'a', to: { who: 1, on: 'hand' }, for: 0.6, arc: 80 }      it goes there. to: { dx, up } from who. spin: 360. ease: 'fall'
//   { prop: 'a', art: 'other' }            looks different from now on. turn, scale, fade with for: changes slowly
//   { prop: 'a', gone: true }
//   { who: 1, head: 'other' }              has another head from now on. head: null is his own again
//   { shake: true }   { wait: 1 }   { together: [steps] } all at once   { pick: [[steps], [steps]] } one of these
//
// Something can stay behind when the scene is over: { prop: 'a', leave: 'stoel' }, with a name of things. Somebody who comes into
// the street later sees it for the first time, and plays a scene with sees: 'stoel'. sees: '*' is for everything of things,
// sees: 'krijt' for everything that Bart drew on the wall, 'krijt-deur' only for the door, 'bouwwerk' for what he built. {it} in a text is its name. The prop is
// called 'it' in that scene, and he stands in front of it, near: 90 from it. What Bart made cannot be moved. isOld: true is
// only for something that is still there from the last visit. isWet: true in things: you can slip on it, see js/uitglijden.js. rots: 'other' in things makes it that other thing after a minute.
// { sans: ['...', '...'] } lets Sans say something, { sans: 'blanket' } puts what you hold over him. After { prop: 'it', gone: true } nobody else will find it.
// act: function* (w, trace) instead of play is for what a script cannot do, and rare is the chance that it is chosen: js/krijt-echt.js
window.Toneel = function ({ walkers, walkTo, pick, say, put, size, during, shake, clamp, mix, width, pose: moveOf }) {
  const { art, scenes, things } = window.Toneel;
  const traces = window.Sporen;
  const { read, write } = window.Eggs;
  const ease = { smooth: (t) => t * t * (3 - 2 * t), fall: (t) => t * t, line: (t) => t };

  // How high somebody is, in avatar units: a hat has to fit on every head. And how much lower he stands with short legs
  const TALL = 236;
  const tall = (w) => {
    if (w.tall) return w.tall;
    w.tall = TALL;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 130;
      canvas.height = 260;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      Avatar.paint(ctx, w.parts, { rightArm: 0, leftArm: 0 });
      const { data } = ctx.getImageData(45, 0, 40, 260);
      const top = data.findIndex((value, i) => i % 4 === 3 && value > 90);
      if (top > 0) w.tall = 252 - Math.floor(top / 160);
    } catch { /* then everybody is as high as the others */ }
    return w.tall;
  };
  const legs = (w) => Math.min(...['rightLeg', 'leftLeg'].map((part) => Avatar.shortOf(w.person.avatar, part)));

  // One visit is everything within half an hour
  const before = read('bezoek') || { times: 0, last: 0, isNew: !read('mieles-scenes') }; // was he here before we counted?
  const visits = before.times + (Date.now() - before.last > 1800000 ? 1 : 0);
  write('bezoek', { ...before, times: visits, last: Date.now() });
  const now = () => {
    const at = new Date();
    const two = (number) => String(number).padStart(2, '0');
    return { visits, isNew: Boolean(before.isNew), hour: window.Dagdeel?.hour() ?? at.getHours(), day: at.getDay(), date: `${two(at.getMonth() + 1)}-${two(at.getDate())}` };
  };

  // For everybody, or only for somebody like that
  const natureOf = (kind) => scenes[kind]?.nature;
  const isFor = (kind, w) => !natureOf(kind) || natureOf(kind) === window.Karakter?.of(w.person);
  // What goes with somebody goes first, most of the time
  const own = (kinds, w) => {
    const mine = kinds.filter((kind) => natureOf(kind) && isFor(kind, w));
    return mine.length && Math.random() < 0.65 ? mine : kinds.filter((kind) => isFor(kind, w));
  };

  const isNow = (kind) => !scenes[kind]?.when || scenes[kind].when(now());

  // What is only there now, for your tenth visit or in the middle of the night, goes first when you never saw it
  const first = (kinds) => {
    const rare = kinds.filter((kind) => scenes[kind]?.when && isNow(kind) && !window.Afwisseling.has('voorbij', kind));
    return rare.length && Math.random() < 0.6 ? rare : kinds;
  };

  const vanish = ({ el }) => {
    el.style.transition = 'opacity 0.6s';
    el.style.opacity = 0;
    setTimeout(() => el.remove(), 700);
  };

  // Food that nobody takes. After a minute it is something else, and new again for everybody. Tomorrow it certainly is
  const ROTS = 60000;
  function rot(trace, wait = ROTS) {
    const next = things[trace.tag]?.rots;
    if (next) setTimeout(() => {
      if (!traces.list.includes(trace)) return;
      if (trace.isBusy || trace.wants) return rot(trace, 4000); // somebody has it in his hands now
      const { prop } = trace;
      Object.assign(trace, { tag: next, name: things[next].name, known: new WeakSet(), times: 0, since: performance.now() });
      prop.art = things[next].art;
      prop.el.innerHTML = art[prop.art];
      prop.el.classList.add('is-rotten');
      rot(trace);
    }, wait);
    return trace;
  }

  const another = (list, key) => list[window.Afwisseling.choose(list.map((one, i) => String(i)), { group: `toneel ${key}`, must: true })];

  function* play(name, people, trace) {
    const scene = scenes[name];
    const words = {};
    for (const [key, list] of Object.entries(scene.mix || {})) words[key] = another(list, `${name} ${key}`);
    const info = now();
    const fill = (text, lang) => text.replace(/\{(\w+)\}/g, (all, key) => (words[key] ? words[key][lang] : info[key] ?? all));
    const picture = (id) => art[id.replace(/^\{(\w+)\}$/, (all, key) => words[key][2])];
    if (trace) words.it = trace.name;
    const props = trace ? { it: trace.prop || { isWall: true } } : {};
    const actors = people.map((w) => ({ w, time: 0, draw: null, tremble: 0 }));
    const who = (step) => (step.who === 'both' ? actors : [actors[step.who || 0]]);

    const standing = (one) => Avatar.move(one.w.person.avatar, 'idle', one.time / 2.6);
    const shape = (one) => {
      const shape = one.draw ? one.draw(one.time) : standing(one);
      return one.tremble ? { ...shape, x: (shape.x || 0) + Math.sin(one.time * 71) * 3 * one.tremble } : shape;
    };
    const set = (one, draw) => Object.assign(one, { draw, time: 0 });

    // Where the hand, the head or a place next to somebody is, in pixels
    function place({ on = 'ground', dx = 0, up = 0 }, one) {
      const unit = size() * (one.w.scale || 1);
      const { body = 0, y = 0, x = 0, high = 1, rightArm = 0 } = one.now || {};
      let [px, py] = [dx, up];
      if (on === 'hand' || on === 'head') {
        const arm = rightArm * Math.PI / 180;
        const [ax, ay] = on === 'hand' ? [-21 - Math.sin(arm) * 74, 72 - Math.cos(arm) * 74] : [0, tall(one.w) - 96];
        const lean = body * Math.PI / 180;
        px += ax * Math.cos(lean) + ay * Math.sin(lean) + x;
        py += (100 - (on === 'hand' ? legs(one.w) : 0) + ay * Math.cos(lean) - ax * Math.sin(lean)) * high - y;
      }
      const isUp = on === 'hand' || on === 'head';
      return { x: one.w.x + one.w.dir * px * unit, up: one.w.lane + (isUp ? one.w.lift || 0 : 0) + py * unit };
    }
    function hang(prop) {
      if (prop.isWall) return;
      if (prop.on === 'hand' || prop.on === 'head') Object.assign(prop, place({ on: prop.on, ...prop.off }, prop.one));
      const flip = prop.on === 'hand' ? prop.one.w.dir : prop.flip;
      prop.flip = flip;
      prop.el.style.width = `${prop.size * size()}px`;
      prop.el.style.opacity = prop.fade;
      prop.el.style.transform = `translate(${prop.x.toFixed(1)}px, ${(-prop.up).toFixed(1)}px) translate(-50%, ${prop.middle ? 50 : 0}%) rotate(${prop.turn}deg) scale(${prop.scale * flip}, ${prop.scale})`;
      prop.el.style.transformOrigin = prop.middle ? '50% 50%' : '50% 100%';
    }

    function* act(line) {
      if (Array.isArray(line)) {
        const [speaker, nl, en] = line;
        const isList = Array.isArray(nl);
        const [, , , seconds, also] = isList ? [0, 0, 0, line[2], line[3]] : line;
        const text = isList ? another(nl, `${name} ${nl[0][0].slice(0, 16)}`) : [nl, en];
        const words2 = [fill(text[0], 0), fill(text[1], 1)];
        const lasts = seconds || clamp(1.1 + Math.max(words2[0].length, words2[1].length) * 0.045, 1.5, 3.8);
        for (const one of actors) if (one !== actors[speaker]) one.w.talk = 0;
        say(actors[speaker].w, words2, lasts);
        if (also) yield* all([during(lasts + 0.1, () => {}), act({ who: speaker, ...also })]);
        else yield* during(lasts + 0.1, () => {});
        return;
      }
      if (line.together) return yield* all(line.together.map(act));
      if (line.pick) return yield* run(another(line.pick, `${name} pick ${JSON.stringify(line.pick[0]).slice(0, 24)}`));
      if (line.shake) shake();
      if (line.wait) yield* during(line.wait, () => {});
      if (line.sans === 'blanket') return void window.Sans.cover?.(actors[0].w);
      if (line.sans) {
        for (const one of actors) one.w.talk = 0;
        window.Sans.speak?.(line.sans, line.for || 2);
        return yield* during((line.for || 2) + 0.1, () => {});
      }
      if (line.prop) return yield* move(line);
      if (line.who === undefined) return;
      for (const one of who(line)) {
        if (line.turn) one.w.dir *= -1;
        if (line.rest) set(one, null);
        if (line.head !== undefined) yield* change(one.w, line.head);
        if (line.tremble !== undefined) one.tremble = line.tremble;
        if (line.do) {
          const [kind, id] = line.do.split(' ');
          const lasts = line.for || (line.jump ? 0.7 : 1.5);
          const isLoop = Avatar.LOOPS.includes(kind);
          set(one, (time) => moveOf(kind, id, isLoop ? time * (line.speed || 1) : Math.min(1, time / lasts)));
        }
        if (line.pose) {
          const from = { high: 1, wide: 1, ...shape(one) };
          const keys = Object.keys({ ...from, ...line.pose }).filter((key) => typeof (line.pose[key] ?? from[key]) === 'number');
          set(one, (time) => {
            const t = ease.smooth(Math.min(1, time / Math.min(0.35, line.for || 0.35)));
            return Object.fromEntries(keys.map((key) => [key, mix(from[key] || 0, line.pose[key] ?? (key === 'high' || key === 'wide' ? 1 : 0), t)]));
          });
        }
      }
      const starts = who(line).map((one) => ({ one, x: one.w.x, scale: one.w.scale || 1 }));
      const far = (line.walk || 0) * size();
      const lasts = line.for || (line.walk ? Math.abs(line.walk) / 110 / (line.speed || 1) : line.jump ? 0.7 : line.scale ? 0.5 : line.do ? 1.5 : line.pose ? 0.4 : 0);
      if (line.walk && !line.jump && !line.do && !line.pose) {
        for (const one of who(line)) set(one, (time) => (line.as ? moveOf('walk', line.as, time * 1.3 * (line.speed || 1)) : Avatar.move(one.w.person.avatar, 'walk', time * 1.3 * (line.speed || 1))));
      }
      if (line.jump && !line.do && !line.pose) for (const one of who(line)) set(one, (time) => Avatar.move(one.w.person.avatar, 'jump', Math.min(1, time / lasts)));
      if (!lasts) return;
      yield* during(lasts, (t) => {
        for (const { one, x, scale } of starts) {
          if (far) one.w.x = clamp(x + one.w.dir * far * t, 55, width() - 55);
          if (line.jump) one.w.lift = line.jump * size() * 4 * t * (1 - t);
          if (line.scale) one.w.scale = mix(scale, line.scale, ease.smooth(t));
        }
      });
      if (line.jump) for (const { one } of starts) one.w.lift = 0;
      if ((line.walk || line.jump) && !line.do && !line.pose) for (const { one } of starts) set(one, null);
    }

    // What is on his shoulders. The picture has to be there first
    function* change(w, head) {
      const { avatar } = w.person;
      const other = head === 'other' ? pick(Avatar.ITEMS.filter((item) => item.part === 'head' && !item.rarity && !['Sans', 'Super Gerit', 'Template'].includes(item.set))).item : head || avatar.parts.head.item;
      let parts = null;
      Avatar.layers({ ...avatar, parts: { ...avatar.parts, head: { item: other } } }).then((layers) => { parts = layers; }).catch(() => { parts = w.parts; });
      for (let time = 0; !parts && time < 3; time += yield);
      if (parts) Object.assign(w, { parts, tall: 0 });
    }

    // It is still there when they are gone. Whatever stood in the same place is not
    function stay(prop, line) {
      const tag = line.leave.replace(/^\{(\w+)\}$/, (all, key) => words[key][2]);
      if (!prop || !things[tag]) return;
      if (prop.trace) prop.trace.x = prop.x;
      else {
        const { size: wide, turn, scale, fade } = prop;
        for (const old of [...traces.list]) if (!old.isWall && !old.isBusy && Math.abs(old.x - prop.x) < 75) traces.drop(old);
        prop.trace = traces.leave({ tag, name: things[tag].name, x: prop.x, prop, remove: () => vanish(prop) }, walkers, { tag, art: prop.art.replace(/^\{(\w+)\}$/, (all, key) => words[key][2]), size: wide, turn, scale, fade, at: prop.x / width() });
        prop.trace.by = actors[0].w; // whose fault it is: js/uitglijden.js
        rot(prop.trace);
      }
    }

    function* move(line) {
      const one = who(line)[0];
      let prop = props[line.prop];
      if (line.leave) return stay(prop, line);
      if (prop?.isWall && !line.gone) return;
      if (line.gone) {
        if (prop?.trace) traces.take(prop.trace);
        else if (prop?.isWall) traces.take(trace);
        prop?.el?.remove();
        delete props[line.prop];
        return;
      }
      if (!prop) {
        const on = line.on || 'ground';
        prop = props[line.prop] = { el: put(picture(line.art), 'set-prop'), art: line.art, one, on, off: { dx: line.dx || 0, up: line.up || 0 }, size: line.size || 60, turn: line.turn || 0, scale: line.scale ?? 1, fade: line.fade ?? 1, middle: on === 'hand', flip: 1 };
        if (line.isUnder) prop.el.classList.add('is-under');
        if (on === 'ground' || on === 'sky') Object.assign(prop, place(line, one));
        hang(prop);
        return;
      }
      if (line.art && line.art !== prop.art) {
        prop.art = line.art;
        prop.el.innerHTML = picture(line.art);
      }
      if (line.size) prop.size = line.size;
      const start = { x: prop.x, up: prop.up, turn: prop.turn, scale: prop.scale, fade: prop.fade };
      const goal = line.to && actors[line.to.who ?? line.who ?? 0];
      if (goal) prop.on = 'air';
      if (goal && line.to.on !== 'hand' && prop.middle) { // from the middle to the bottom of the picture
        prop.middle = false;
        start.up -= prop.el.offsetHeight / 2;
      }
      const go = ease[line.ease || 'smooth'];
      const change = (key, t) => { if (line[key] !== undefined) prop[key] = mix(start[key], line[key], go(t)); };
      yield* during(line.for ?? (goal ? 0.6 : 0.01), (t) => {
        if (goal) {
          const end = place(line.to, goal);
          prop.x = mix(start.x, end.x, line.ease === 'fall' ? t : go(t));
          prop.up = mix(start.up, end.up, go(t)) + (line.arc || 0) * size() * 4 * t * (1 - t);
        }
        for (const key of ['turn', 'scale', 'fade']) change(key, t);
        if (line.spin) prop.turn = start.turn + line.spin * t;
      });
      if (goal && (line.to.on === 'hand' || line.to.on === 'head')) Object.assign(prop, { one: goal, on: line.to.on, off: { dx: line.to.dx || 0, up: line.to.up || 0 }, middle: line.to.on === 'hand', turn: line.turn ?? 0 });
    }

    function* run(steps) {
      for (const line of steps) yield* act(line);
    }

    const acting = run(scene.play);
    for (const w of people) w.play = name;
    try {
      let dt = 0;
      while (!acting.next(dt).done) {
        for (const one of actors) {
          one.now = shape(one);
          one.time += dt;
        }
        actors[0].w.pose = actors[0].now;
        if (actors[1]) actors[1].w.order = () => actors[1].now;
        for (const prop of Object.values(props)) hang(prop);
        dt = yield;
      }
    } finally {
      for (const prop of Object.values(props)) {
        if (!prop.trace) prop.el?.remove();
        else prop.trace.x = prop.x;
      }
      for (const { w } of actors) Object.assign(w, { lift: 0, scale: 1, order: null, play: null });
    }
  }

  // ---------- what somebody left there ----------
  const seers = Object.keys(scenes).filter((name) => scenes[name].sees);
  const suits = (name, one) => {
    const { sees, isOld } = scenes[name];
    if (isOld && !one.isOld) return false;
    return sees === one.tag || (sees === '*' && !one.isWall) || (sees === 'krijt' && one.tag.startsWith('krijt-'));
  };
  const lying = (thing, x) => {
    const prop = { el: put(art[thing.art], 'set-prop'), art: thing.art, on: 'ground', size: thing.size || 60, turn: thing.turn || 0, scale: thing.scale ?? 1, fade: thing.fade ?? 1, middle: false, flip: 1, x, up: 14 };
    prop.el.style.width = `${prop.size * size()}px`;
    prop.el.style.opacity = prop.fade;
    prop.el.style.transform = `translate(${x.toFixed(1)}px, -14px) translate(-50%, 0) rotate(${prop.turn}deg) scale(${prop.scale})`;
    return prop;
  };
  function found(tag, thing, x, more) {
    const prop = lying(thing, x);
    prop.trace = traces.leave({ tag, name: things[tag].name, x, prop, remove: () => (things[tag].isLight ? window.Sans.blow(prop.el, prop.x) : vanish(prop)), ...more });
    return rot(prop.trace);
  }
  for (const one of traces.old()) if (things[one.tag] && art[one.art]) found(things[one.tag].rots || one.tag, things[one.tag].rots ? things[things[one.tag].rots] : one, clamp(one.at * width(), 90, width() - 90), { id: one.id, isOld: true });

  window.Toneel.found = (tag, x) => found(tag, things[tag], x); // js/sans.js

  // For the console: mieles.voorbij('the name of a scene with sees')
  function ask(name) {
    const { sees } = scenes[name];
    if (sees === 'sans-ingestopt') { // the blanket is on him, not on the street
      window.Sans.cover?.().then((one) => { one.wants = name; });
      return;
    }
    const x = width() * 0.5;
    for (const one of [...traces.list]) if (one.wants || (!one.isBusy && !one.isWall && Math.abs(one.x - x) < 90)) traces.drop(one);
    if (window.Toneel.walls[sees]) window.Toneel.walls[sees](x).wants = name;
    else if (sees === 'bouwwerk' || sees.startsWith('krijt')) traces.leave({ tag: sees, isWall: true, name: ['een tekening', 'a drawing'], x, wants: name, remove() {} });
    else {
      const tag = sees === '*' ? pick(Object.keys(things)) : sees;
      found(tag, things[tag], x, { wants: name, isOld: scenes[name].isOld });
    }
  }
  // Gives a scene for what he sees in front of him, or null. isFree: there is room for one now
  function look(w, isFree) {
    const one = traces.ahead(w);
    if (!one || !(one.wants || isFree())) return null;
    one.known.add(w);
    const name = one.wants || (Math.random() < 0.85 ? window.Afwisseling.choose(own(seers.filter((name) => suits(name, one) && isNow(name) && Math.random() < (scenes[name].rare ?? 1)), w), { group: 'voorbij', minutes: 6 }) : null);
    if (!name) return null;
    one.wants = null;
    one.times += 1;
    return (function* () {
      const { dir } = w;
      one.isBusy = true;
      try {
        yield* walkTo(w, clamp(one.x - w.dir * (scenes[name].near ?? 90) * size(), 55, width() - 55));
        w.dir = Math.sign(one.x - w.x) || dir;
        yield* (scenes[name].act ? scenes[name].act(w, one) : play(name, [w], one));
      } finally {
        one.last = performance.now();
        one.isBusy = false;
        w.dir = dir;
      }
    })();
  }

  // More than one at the same time
  function* all(list) {
    let busy = list.filter((one) => !one.next(0).done);
    while (busy.length) {
      const dt = yield;
      busy = busy.filter((one) => !one.next(dt).done);
    }
  }

  const out = { ALONE: {}, TOGETHER: {}, SOLO: {}, PAIRS: {}, isNow, isFor, natureOf, own, first, look, ask, seers };
  for (const [name, { cast = 1, sees }] of Object.entries(scenes)) {
    if (sees) continue;
    if (cast === 1) out.ALONE[name] = (w) => play(name, [w]);
    else if (cast === 2) out.TOGETHER[name] = (a, b) => play(name, [a, b]);
    else if (cast.length === 1) out.SOLO[name] = [cast[0], (w) => play(name, [w])];
    else out.PAIRS[name] = [...cast, (a, b) => play(name, [a, b])];
  }
  return out;
};
window.Toneel.art = {};
window.Toneel.scenes = {};
window.Toneel.things = {};
window.Toneel.walls = {}; // for the console: puts it on the wall, see js/graffiti.js
window.Toneel.add = ({ art = {}, scenes = {}, things = {} }) => {
  Object.assign(window.Toneel.things, things);
  Object.assign(window.Toneel.art, art);
  Object.assign(window.Toneel.scenes, scenes);
};
