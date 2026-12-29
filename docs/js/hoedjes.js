// What a hat does to the people on the street of the homepage. js/voorbijgangers.js loads this, lends its tools and adds the
// acts to its own. The UFO is in js/ufo.js, the police cap in js/boef.js, and what the lighthouse says in js/opkijken.js.
// In the console: mieles.voorbij('hoed-vogel').
//
//   LINES   what somebody says about his hat when you click on him: [[Dutch, English]], or a function that gives that
//   ALONE   an act of one person: [hat, act, may it start now (optional)]
//   PAIRS   an act of two of them: [{ hat }, { hat } or {} for anybody, act, do these two fit (optional)]
//   LANDS   every time somebody with this hat lands on his feet, player 1 too: (w, how high he was in pixels)
//
// An act is a generator, see the top of js/sloper.js. In a pair the second one is a puppet, see js/voorbijgangers.js.
window.Hoedjes = function ({ walkers, say, put, size, begin, during, idle, walkTo, snap, shake, clamp, mix, pick, width, pose, tell, isCalm, CLOUD }) {
  const smooth = (t) => t * t * (3 - 2 * t);
  const still = (w, time) => Avatar.move(w.person.avatar, 'idle', time / 2.6);
  const layerOf = (w) => w.parts.find(({ hat }) => hat);
  const hatOf = (w) => w.person.avatar.hat;
  // Which drawing of the hat it shows now
  const frameOf = (w) => layerOf(w)?.now?.()[0] ?? 0;
  // The hat of this one person does something else for a while. Gives the parts of before
  function change(w, more) {
    const { parts } = w;
    w.parts = parts.map((layer) => (layer.hat ? { ...layer, ...more } : layer));
    return parts;
  }
  // The middle of the drawing of his hat, on the street
  function placeOf(w) {
    const { hat } = layerOf(w);
    return { x: w.x + (hat.x + hat.size / 2 - Avatar.WIDTH / 2) * w.dir * size(), up: w.lane + (w.lift || 0) + (Avatar.HEIGHT - 8 - hat.y - hat.size / 2) * size(), wide: hat.size * size() };
  }
  const at = (el, x, up, more = '') => { el.style.transform = `translate(${x.toFixed(1)}px, ${(-up).toFixed(1)}px) translate(-50%, 50%) ${more}`; };
  // The other one of a pair says something, and a waits
  function* reply(a, b, line, seconds = 2) {
    a.talk = 0;
    say(b, line, seconds);
    yield* idle(a, seconds + 0.1);
  }
  function* answer(a, b, line, seconds = 2) {
    b.talk = 0;
    yield* tell(a, line, seconds);
  }

  // Water over the edge of the bowl
  function splash(w, many = 7) {
    if (isCalm || !layerOf(w)) return;
    const { x, up, wide } = placeOf(w);
    for (let i = 0; i < many; i++) {
      const el = put('', 'hoed-druppel');
      const side = (i / (many - 1) - 0.5) * 2;
      const from = [x + side * wide * 0.2, up + wide * 0.32];
      const far = side * wide * (0.35 + Math.random() * 0.3);
      const high = wide * (0.12 + Math.random() * 0.25);
      const point = (t) => `translate(${from[0] + far * t}px, ${-(from[1] + high * 4 * t * (1 - t) - (from[1] - w.lane) * t * t)}px)`;
      el.animate([0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => ({ transform: point(t), opacity: t === 1 ? 0 : 1 })), { duration: 650 + Math.random() * 200, fill: 'forwards' }).onfinish = () => el.remove();
    }
  }
  function sound(w, line) {
    if (!layerOf(w)) return;
    const { x, up, wide } = placeOf(w);
    const el = put(window.Eggs.both(line), 'friend-words');
    el.animate([{ transform: `translate(${x}px, ${-up - wide * 0.4}px)`, opacity: 1 }, { opacity: 1, offset: 0.6 }, { transform: `translate(${x}px, ${-up - wide * 0.4 - 34}px)`, opacity: 0 }], { duration: 900, fill: 'forwards' }).onfinish = () => el.remove();
  }

  const ALONE = {
    // The bird is really out for a bit
    'hoed-vogel': ['nest', function* (w) {
      const { dir } = w;
      const before = w.parts;
      const from = placeOf(w);
      const bird = put('<img src="/assets/Hats/nest.png" alt="">', 'hoed-vogel');
      bird.style.width = `${from.wide}px`;
      const spot = { x: from.x, up: from.up };
      // way: where it looks. The bird in the drawing looks to the left
      const show = (way, turn = 0) => at(bird, spot.x, spot.up, `scaleX(${-way}) rotate(${turn}deg)`);
      const flaps = (time) => Math.sin(time * 26) * 9;
      const looks = () => { w.dir = Math.sign(spot.x - w.x) || dir; w.pose = { head: -18, body: -5, rightArm: 10, leftArm: -10 }; };
      show(-dir);
      change(w, { now: () => [1] });
      try {
        yield* during(0.5, (t, time) => { spot.up = from.up + 26 * size() * Math.abs(Math.sin(time * 12)); show(-dir); w.pose = { head: -4 }; });
        const side = w.x < width() / 2 ? 1 : -1;
        yield* during(1.7, (t, time) => {
          spot.x = from.x + side * 330 * size() * smooth(t);
          spot.up = from.up + 190 * size() * smooth(t) + Math.sin(time * 8) * 12;
          show(side, flaps(time));
          looks();
        });
        bird.style.opacity = 0;
        yield* tell(w, pick([['Ineens is het zo stil in mijn hoofd.', 'It is so quiet in my head all of a sudden.'], ['Ging daar net een deel van mijn hoed weg?', 'Did a part of my hat just leave?']]), 2.2);
        yield* tell(w, pick([['Hij heeft de sleutel mee. Hoop ik.', 'It took the key along. I hope.'], ['Hij zei niet eens hoe laat hij terug is.', 'It did not even say when it will be back.']]), 2.1);
        bird.style.opacity = 1;
        const back = { ...spot };
        yield* during(1.8, (t, time) => {
          const home = placeOf(w);
          spot.x = mix(back.x, home.x, smooth(t));
          spot.up = mix(back.up, home.up, smooth(t)) + Math.sin(time * 8) * 12 * (1 - t);
          show(t < 0.97 ? -side : -w.dir, flaps(time) * (1 - t));
          if (t < 0.9) looks();
        });
        w.parts = before;
        change(w, { now: () => [0] });
        bird.remove();
        yield* during(0.2, () => { w.pose = { high: 0.95 }; });
        yield* tell(w, pick([['Voeten vegen!', 'Wipe your feet!'], ['En? Heb je iets voor mij meegebracht? ...Een takje. Dank je.', 'So? Did you bring me anything? ...A twig. Thanks.']]), 2.3);
      } finally {
        bird.remove();
        w.parts = before;
        w.dir = dir;
      }
    }, (w) => frameOf(w) === 0],

    // There are eggs in it now
    'hoed-eieren': ['nest', function* (w) {
      const before = change(w, { now: () => [2] });
      const { dir } = w;
      try {
        yield* tell(w, ['Wacht. Er rolde iets.', 'Wait. Something rolled.'], 1.7);
        say(w, ['EIEREN. Niemand beweegt. Ik vooral niet.', 'EGGS. Nobody move. Me least of all.'], 2.4);
        yield* during(2.4, () => { w.pose = { rightArm: 62, leftArm: -62, head: 0 }; });
        w.talk = 0;
        const from = w.x;
        const to = clamp(from + dir * 120, 60, width() - 60);
        w.dir = Math.sign(to - from) || dir;
        say(w, ['Voetje voor voetje...', 'One foot at a time...'], 2.6);
        yield* during(5, (t, time) => { // on his toes, and his head does not move
          w.x = mix(from, to, t);
          const step = Math.sin(time * 3.2);
          w.pose = { rightArm: 62 + step * 9, leftArm: -62 + step * 9, rightLeg: step * 17, leftLeg: -step * 17, body: step * 2, head: -step * 2, y: -4 };
        });
        yield* tell(w, pick([['Drie passagiers. En niemand betaalt.', 'Three passengers. And nobody is paying.'], ['Bukken doe ik volgende maand wel weer.', 'I will bend over again next month.'], ['Als ze uitkomen, ben ik dan opa?', 'If they hatch, am I a grandparent?']]), 2.5);
      } finally {
        w.parts = before;
        w.dir = dir;
      }
    }, (w) => frameOf(w) === 2],

    // The shop said that it does not fly
    'hoed-propeller': ['propeller', function* (w) {
      const before = w.parts;
      try {
        yield* tell(w, ['In de winkel zeiden ze dat hij niet vliegt.', 'The shop said it does not fly.'], 2);
        change(w, { pace: 45 });
        say(w, ['Waarom draait hij dan zo hard?', 'Then why is it spinning this fast?'], 1.8);
        yield* during(1.6, (t, time) => { w.pose = { head: -6 + snap(time, 0.05) * 5 * t, y: -Math.abs(snap(time, 0.06, 1)) * 5 * t, rightArm: 20, leftArm: -20 }; });
        w.talk = 0;
        const top = 210 * size();
        const hangs = (time) => ({ rightArm: 20 + Math.sin(time * 9) * 26, leftArm: -20 + Math.sin(time * 8) * 26, rightLeg: Math.sin(time * 7) * 26, leftLeg: -Math.sin(time * 6) * 26, body: Math.sin(time * 3) * 8 });
        yield* during(1.6, (t, time) => { w.lift = top * smooth(t); w.pose = hangs(time); });
        say(w, pick([['UIT! Waar zit de UIT?', 'OFF! Where is the OFF?'], ['Ik wil een klacht indienen! Over de TEKST!', 'I want to complain! About the DESCRIPTION!']]), 2);
        yield* during(2.1, (t, time) => { w.lift = top + Math.sin(time * 4) * 9; w.pose = { ...hangs(time), rightArm: 172 + Math.sin(time * 15) * 7 }; });
        w.talk = 0;
        change(w, { pace: 900 });
        say(w, ['O. Batterij leeg.', 'Oh. Battery empty.'], 1.1);
        yield* during(0.9, (t, time) => { w.lift = top; w.pose = { rightArm: 12, leftArm: -12, head: Math.min(14, time * 40) }; });
        yield* during(0.42, (t) => { w.lift = top * (1 - t * t); w.pose = { rightArm: 160, leftArm: -160, rightLeg: 14, leftLeg: -14 }; });
        w.lift = 0;
        shake();
        yield* during(0.9, (t) => { w.pose = Avatar.move(w.person.avatar, 'crouch', Math.max(0, 1 - t * 1.3), 0); });
        yield* tell(w, pick([['Zie je wel. Hij vliegt niet. Hij VALT.', 'See? It does not fly. It FALLS.'], ['Tien sterren. Nooit meer.', 'Ten stars. Never again.']]), 2.4);
      } finally {
        w.parts = before;
        w.lift = 0;
      }
    }],

    // A bump in the pavement, and Bob is in there
    'hoed-vis': ['vissenkom', function* (w) {
      const { dir } = w;
      const from = w.x;
      const to = clamp(from + dir * 34, 50, width() - 50);
      yield* during(0.55, (t) => { w.x = mix(from, to, t); w.pose = { body: 30 * Math.sin(t * Math.PI), rightArm: -80 * Math.sin(t * Math.PI), leftArm: 70 * Math.sin(t * Math.PI), rightLeg: -30 * Math.sin(t * Math.PI) }; });
      splash(w, 9);
      say(w, ['BOB!', 'BOB!'], 1.2);
      yield* during(1.2, (t, time) => { w.pose = { rightArm: 160, leftArm: -160, body: Math.sin(time * 9) * 5 * (1 - t), head: 0 }; });
      yield* tell(w, ['Bob? Eén bel is ja. Twee bellen is nee.', 'Bob? One bubble is yes. Two bubbles is no.'], 2.4);
      yield* during(0.9, () => { w.pose = { rightArm: 158, leftArm: -158 }; });
      yield* tell(w, pick([['Drie bellen. Hij wil met een advocaat praten.', 'Three bubbles. He wants to talk to a lawyer.'], ['Hij is het alweer vergeten. Ik nog niet.', 'He has forgotten already. I have not.'], ['Hij zwemt een rondje. Het is altijd een rondje.', 'He is swimming a lap. It is always a lap.']]), 2.6);
    }],

    // Good for pasta, bad for rain
    'hoed-regen': ['vergiet', function* (w) {
      const cloud = put(CLOUD, 'set-prop ontmoeting-wolk');
      const rain = put('', 'set-prop ontmoeting-regen');
      const place = (el, x, up) => { el.style.transform = `translate(${x}px, ${-up}px) translateX(-50%)`; };
      const high = w.lane + 330 * size();
      rain.style.setProperty('--high', `${high - w.lane + 6}px`);
      const over = () => { place(cloud, w.x, high); place(rain, w.x, w.lane); };
      try {
        say(w, ['Ha! Regen. Laat maar komen. IK heb een helm.', 'Ha! Rain. Bring it on. I have a HELMET.'], 2.3);
        yield* during(2.4, (t, time) => { over(); w.pose = { rightArm: 128, leftArm: -128, body: -4, head: -5 + Math.sin(time * 3) * 2 }; });
        w.talk = 0;
        say(w, ['...Waarom ben ik nat?', '...Why am I wet?'], 1.9);
        yield* during(2, (t) => { over(); w.pose = { rightArm: -70 * Math.min(1, t * 3), head: 14 }; });
        say(w, pick([['Er zitten GATEN in! Allemaal! Expres!', 'There are HOLES in it! All of them! On purpose!'], ['Eenenveertig gaten. Ik voel ze allemaal.', 'Forty-one holes. I can feel every one.']]), 2.4);
        yield* during(2.5, (t, time) => { over(); w.pose = { rightArm: 165 + snap(time, 0.1) * 6, leftArm: -165 + snap(time, 0.1, 1) * 6, head: 8, high: 0.96 }; });
        rain.remove();
        yield* during(1, (t) => { place(cloud, w.x + 240 * t * t, high + 40 * t); cloud.style.opacity = 1 - t; w.pose = { head: 12, rightArm: 18, leftArm: -18 }; });
        cloud.remove();
        yield* tell(w, pick([['Goed afgespoeld ben ik wel.', 'Well rinsed, though.'], ['Nog twee minuten en ik was beetgaar.', 'Two more minutes and I would have been al dente.']]), 2.3);
      } finally {
        cloud.remove();
        rain.remove();
      }
    }],
  };

  const PAIRS = {
    // Somebody sees a crown and does what you do then
    'hoed-buiging': [{ hat: 'kroon' }, {}, function* (a, b) {
      b.order = (time) => pose('win', 'buiging', Math.min(0.25, time * 0.22));
      say(b, pick([['Majesteit!', 'Your Majesty!'], ['O! Hoog bezoek!', 'Oh! Royalty!']]), 1.8);
      yield* idle(a, 1.9);
      yield* answer(a, b, pick([['Sta op. Ik ben nergens de baas van.', 'Get up. I am not in charge of anything.'], ['Dat hoeft niet. Hij komt uit een winkel.', 'No need for that. It is from a shop.']]), 2.4);
      yield* reply(a, b, ['Ik kan niet. Mijn rug zit vast.', 'I cannot. My back is stuck.'], 2);
      yield* answer(a, b, ['Dan beveel ik je rug om los te gaan.', 'Then I command your back to let go.'], 2);
      b.order = null;
      yield* during(0.4, () => {});
      yield* reply(a, b, ['HET WERKT! LANG LEVE DE HOED!', 'IT WORKED! LONG LIVE THE HAT!'], 2);
      yield* during(1.4, (t, time) => { a.pose = { rightArm: 150 + Math.sin(time * 5) * 10, head: -5 }; }); // a royal wave
    }, (a, b) => hatOf(b) !== 'kroon'],

    // One street, two kings
    'hoed-koningen': [{ hat: 'kroon' }, { hat: 'kroon' }, function* (a, b) {
      const points = (time) => ({ rightArm: -92 + Math.sin(time * 14) * 7, body: 7 });
      say(a, ['Halt. IK ben hier de koning.', 'Halt. I am the king here.'], 1.9);
      yield* during(2, (t, time) => { a.pose = points(time); });
      b.order = points;
      yield* reply(a, b, ['Waarvan dan?', 'King of what?'], 1.5);
      yield* answer(a, b, ['Van deze stoeptegel.', 'Of this paving stone.'], 1.8);
      yield* reply(a, b, ['Die is van MIJ. Jij hebt die daar.', 'That one is MINE. Yours is over there.'], 2.1);
      a.talk = b.talk = 0;
      say(a, ['Oorlog?', 'War?'], 1.4);
      b.order = null;
      yield* idle(a, 1.5);
      yield* reply(a, b, ['Heb jij een leger?', 'Do you have an army?'], 1.6);
      yield* answer(a, b, ['Nee. Jij?', 'No. You?'], 1.4);
      yield* reply(a, b, ['Ik heb een neef.', 'I have a cousin.'], 1.7);
      a.talk = b.talk = 0;
      b.order = (time) => pose('win', 'buiging', Math.min(0.25, time * 0.2));
      say(a, ['Dan maken we vrede. Jij de even tegels.', 'Then we make peace. You take the even stones.'], 2.3);
      yield* during(2.4, (t, time) => { a.pose = pose('win', 'buiging', Math.min(0.25, time * 0.2)); });
      b.order = null;
    }],

    // Never hug. It says so in the shop
    'hoed-knuffel': [{ hat: 'cactus' }, {}, function* (a, b, side) {
      yield* reply(a, b, pick([['Jij ziet eruit alsof je een knuffel kunt gebruiken.', 'You look like you could use a hug.'], ['Wat een lief plantje! Kom hier!', 'What a sweet little plant! Come here!']]), 2.2);
      a.talk = b.talk = 0;
      say(a, ['Nee. Niet doen. Er staat een bord bij.', 'No. Do not. There is a sign.'], 1.9);
      const from = b.x;
      const near = a.x - side * 46 * size();
      b.order = (time) => ({ rightArm: -84 + Math.sin(time * 6) * 5, leftArm: -96 + Math.sin(time * 6) * 5, body: 9 });
      yield* during(1.9, (t, time) => { b.x = mix(from, near, smooth(t)); a.pose = { rightArm: -70 + Math.sin(time * 14) * 9, body: -9, head: -8 }; });
      a.talk = b.talk = 0;
      say(b, ['AUAUAUAU!', 'OWOWOWOW!'], 1.6);
      shake();
      b.order = (time) => ({ rightArm: 150 + snap(time, 0.05) * 16, leftArm: -150 + snap(time, 0.05, 1) * 16, head: snap(time, 0.05, 2) * 14, rightLeg: snap(time, 0.07) * 24, leftLeg: snap(time, 0.07, 1) * 24 });
      yield* during(0.7, (t) => { b.x = mix(near, from, t); b.lift = 130 * size() * 4 * t * (1 - t); a.pose = { head: 9, rightArm: 12, leftArm: -12 }; });
      b.lift = 0;
      yield* idle(a, 1);
      b.order = null;
      yield* reply(a, b, pick([['Mijn OOR is nu een speldenkussen.', 'My EAR is a pincushion now.'], ['Hij knuffelt terug. Met alles wat hij heeft.', 'It hugs back. With everything it has.']]), 2.3);
      yield* answer(a, b, pick([['Hij vond het wel leuk. Denk ik.', 'It liked it, though. I think.'], ['Mij knuffelt ook nooit iemand. Ik snap het nu.', 'Nobody ever hugs me either. I get it now.']]), 2.4);
    }, (a, b) => hatOf(b) !== 'cactus'],

    // The cook, and something that he did not bake
    'hoed-bakker': [{ hat: 'kok' }, { hat: 'koekje' }, function* (a, b, side) {
      say(a, ['Snuf. Snuf snuf.', 'Sniff. Sniff sniff.'], 1.6);
      yield* during(1.7, (t, time) => { a.pose = { body: 14, head: -12 + Math.sin(time * 16) * 4 }; });
      yield* answer(a, b, ['Twaalf minuten op 180 graden. Wie heeft jou gebakken?', 'Twelve minutes at 180 degrees. Who baked you?'], 2.6);
      yield* reply(a, b, ['Niemand. Dit is een hoed.', 'Nobody. This is a hat.'], 1.9);
      yield* answer(a, b, ['Dat zeggen ze allemaal, vlak voor de thee.', 'That is what they all say, right before tea.'], 2.3);
      b.order = (time) => ({ rightArm: 166, leftArm: -166, body: -8, x: -Math.min(16, time * 30) });
      yield* reply(a, b, ['HANDEN THUIS!', 'HANDS OFF!'], 1.5);
      const from = a.x;
      yield* during(0.5, (t) => { a.x = from - side * 22 * size() * t; a.pose = { rightArm: -128 * t, body: 12 * t }; });
      yield* answer(a, b, ['Eén kruimeltje. Voor de wetenschap.', 'One crumb. For science.'], 1.9);
      b.order = null;
      yield* reply(a, b, ['...Eentje dan. En? Hoe smaakt hij?', '...Fine, one. And? How does it taste?'], 2.2);
      yield* during(1, (t, time) => { a.pose = { rightArm: -150, head: Math.sin(time * 14) * 5 }; });
      yield* answer(a, b, ['Naar hoed.', 'Like hat.'], 1.8);
    }],

    // High noon on the pavement
    'hoed-duel': [{ hat: 'cowboy' }, { hat: 'viking' }, function* (a, b, side) {
      const ready = (time) => ({ rightArm: 26 + Math.sin(time * 9) * 5, leftArm: -26 - Math.sin(time * 8) * 5, body: 4 });
      say(a, ['Dit dorp is te klein voor ons twee.', 'This town is not big enough for the two of us.'], 2.2);
      yield* during(2.3, (t, time) => { a.pose = ready(time); });
      yield* reply(a, b, ['Dit is een STOEP.', 'This is a PAVEMENT.'], 1.6);
      yield* answer(a, b, ['Dan is hij zéker te klein.', 'Then it is DEFINITELY not big enough.'], 1.8);
      b.order = (time) => ({ ...ready(time), head: -8 });
      yield* reply(a, b, ['Ik kom uit een LANGSCHIP. Wij sliepen met z\'n dertigen op één bank!', 'I come from a LONGSHIP. Thirty of us slept on one bench!'], 2.9);
      yield* answer(a, b, ['...Dertig? En wie lag er aan de rand?', '...Thirty? Who had to sleep on the edge?'], 2.1);
      b.order = null;
      yield* reply(a, b, ['Olaf. We missen Olaf.', 'Olaf. We miss Olaf.'], 1.9);
      yield* during(1.5, () => { a.pose = { rightArm: -128, head: 16 }; }); // hat in hand, nearly
      yield* answer(a, b, ['Goed. Jij links, ik rechts. Voor Olaf.', 'Fine. You go left, I go right. For Olaf.'], 2.2);
      void side;
    }],

    // The same one
    'hoed-zelfde': [{ hat: 'stro' }, { hat: 'stro' }, function* (a, b) {
      const name = Avatar.HATS[hatOf(a)].name;
      yield* tell(a, ['Leuke hoed.', 'Nice hat.'], 1.4);
      yield* reply(a, b, ['Jij ook leuke hoed.', 'Nice hat yourself.'], 1.5);
      yield* during(1.2, () => { a.pose = { head: 10, body: 8 }; });
      yield* answer(a, b, ['Jij hebt mij nagedaan.', 'You copied me.'], 1.6);
      yield* reply(a, b, ['Ik had hem gisteren al.', 'I had it yesterday already.'], 1.8);
      yield* answer(a, b, ['Ik had hem EERgisteren al.', 'I had it the day BEFORE yesterday.'], 1.9);
      yield* reply(a, b, ['Eén van ons moet zich omkleden.', 'One of us has to change.'], 1.9);
      const both = (time) => ({ rightArm: -94 + Math.sin(time * 13) * 6, body: 5 });
      a.talk = b.talk = 0;
      b.order = both;
      say(a, ['JIJ.', 'YOU.'], 1.4);
      say(b, ['JIJ.', 'YOU.'], 1.4);
      yield* during(1.6, (t, time) => { a.pose = both(time); });
      b.order = null;
      yield* tell(a, [`Of we beginnen een club. ${name[0]}, afdeling Stoep.`, `Or we start a club. ${name[1]}, Pavement Branch.`], 2.7);
      b.order = (time) => pose('win', 'juichen', time * 1.3);
      say(b, ['IK WORD PENNINGMEESTER!', 'I WILL BE TREASURER!'], 1.8);
      yield* during(1.9, (t, time) => { a.pose = pose('win', 'juichen', time * 1.3); });
      b.order = null;
    }, (a, b) => Boolean(hatOf(a)) && hatOf(a) === hatOf(b) && !['kroon', 'politie'].includes(hatOf(a))],
  };

  const worried = new WeakMap(); // who was worried about his fish, and when
  const LANDS = {
    badeend: (w) => sound(w, pick([['KWAK!', 'QUACK!'], ['Kwak.', 'Quack.'], ['KWEK!', 'SQUEAK!']])),
    vissenkom(w, high) {
      splash(w, high > 90 ? 9 : 6);
      if (w.talk > 0 || performance.now() - (worried.get(w) ?? -1e9) < 14000) return;
      worried.set(w, performance.now());
      say(w, pick([['Sorry, Bob!', 'Sorry, Bob!'], ['BOB! Alles goed?', 'BOB! Are you all right?'], ['Hou je vast, Bob! O. Geen armen.', 'Hold on, Bob! Oh. No arms.']]), 1.8);
    },
  };

  return {
    ALONE, PAIRS,
    // Every frame, for everybody on the street
    move(w) {
      const lands = LANDS[hatOf(w)];
      if (!lands || isCalm) return;
      if (w.lift > 0) w.top = Math.max(w.top || 0, w.lift);
      else if (w.top) {
        const high = w.top;
        w.top = 0;
        if (high > 24 && !w.room && !(w.deep > 0.2) && w.fade !== 0) lands(w, high);
      }
    },
  };
};

window.Hoedjes.LINES = {
  krant: [['Ik ben op de hoogte. Tot en met gisteren.', 'I am up to date. Up to yesterday.'], ['Pagina vijf zit op mijn achterhoofd. Wat staat daar?', 'Page five is at the back of my head. What does it say?'], ['Voorpaginanieuws: ik.', 'Front page news: me.']],
  feest: [['Is het feest? Ik ben er klaar voor.', 'Is there a party? I am ready.'], ['Ik ben niet jarig. Ik ben voorbereid.', 'It is not my birthday. I am prepared.']],
  muts: [['De pompon is voor het evenwicht.', 'The bobble is for balance.'], ['Mijn oren wonen hierbinnen. Lekker warm.', 'My ears live in here. Nice and warm.']],
  vergiet: [['Mijn hoofd ademt. Overal.', 'My head can breathe. Everywhere.'], ['Niet lachen. Er zit nog een sliertje in.', 'Do not laugh. There is still a noodle in it.'], ['Zo houd ik mijn gedachten binnen. De grote dan.', 'It keeps my thoughts in. The big ones, anyway.']],
  baret: [['Deze stoep heeft iets... stoeperigs.', 'This pavement has something... pavementy.'], ['Ik zie geen muur. Ik zie eenzaamheid in baksteen.', 'I see no wall. I see loneliness in brick.'], ['Vijf sterren voor de lantaarnpaal. Gedurfd.', 'Five stars for the lamp post. Daring.']],
  pannenkoek: [['Niet omdraaien, de andere kant is nog niet gaar.', 'Do not flip me, the other side is not done.'], ['Er loopt stroop in mijn nek. Het is het waard.', 'There is syrup running down my neck. Worth it.']],
  lampenkap: [['Ik heb een idee! ...O nee, dat was de lamp.', 'I have an idea! ...Oh no, that was the lamp.'], ['Zet je mij uit als je weggaat?', 'Will you switch me off when you leave?']],
  pylon: [['Eromheen graag.', 'Please go around.'], ['Hier komt iets. Over acht weken.', 'Something is coming here. In eight weeks.']],
  antennes: [['Ik ontvang iets. Het is... het weerbericht.', 'I am receiving something. It is... the weather forecast.'], ['Sst. De koelkast vertelt net iets leuks.', 'Shh. The fridge is telling a good one.']],
  kok: [['Vandaag op het menu: stoep.', 'On the menu today: pavement.'], ['Het geheime ingrediënt is dat ik niet weet wat ik doe.', 'The secret ingredient is that I do not know what I am doing.'], ['Het is niet aangebrand. Het is karakter.', 'It is not burnt. It is character.']],
  propeller: [['Hij vliegt niet. Dat staat in de winkel. Officieel.', 'It does not fly. The shop says so. Officially.'], ['Bij wind mee ben ik sneller thuis.', 'With the wind behind me I get home sooner.'], ['Brrrrrrr. Dat was ik zelf.', 'Brrrrrrr. That was me.']],
  cactus: [['Niet aaien. Dat zeg ik voor jou.', 'Do not pet it. That is for your sake.'], ['Hij heet Prikkie. Je mag zwaaien.', 'His name is Prickles. You may wave.'], ['Wij houden van afstand.', 'We like our distance.']],
  helm: [['Hier wordt gewerkt. Niet door mij.', 'Work in progress. Not by me.'], ['Ik wacht op beton.', 'I am waiting for concrete.'], ['Veiligheid voor alles. En dan koffie.', 'Safety first. Then coffee.']],
  koekje: [['Nee. Dit is een HOED.', 'No. This is a HAT.'], ['Heb jij Gerit gezien? Zeg dat je mij niet zag.', 'Have you seen Gerit? Tell him you did not see me.'], ['Ik kruimel een beetje. Dat is normaal.', 'I am crumbling a bit. That is normal.']],
  stro: [['Ik ga op zee! Morgen. Na het eten.', 'I am going to sea! Tomorrow. After dinner.'], ['Niemand komt aan deze hoed.', 'Nobody touches this hat.'], ['Heb je vlees bij je? Nee? Jammer. Vriend.', 'Do you have any meat? No? Shame. Friend.']],
  cowboy: [['Howdy. Dat is alles wat ik ken.', 'Howdy. That is all I know.'], ['Mijn paard staat dubbel geparkeerd.', 'My horse is double-parked.'], ['Deze stoep is te klein. Ook voor mij alleen.', 'This pavement is too small. Even for just me.']],
  badeend: [['De eend zegt dat je bug op regel 12 zit.', 'The duck says your bug is on line 12.'], ['Leg het uit aan de eend. Ik luister niet.', 'Explain it to the duck. I am not listening.'], ['Kwak. Dat was hij. Echt.', 'Quack. That was the duck. Really.']],
  hoog: [['Er zit een konijn in. Het heeft een huurcontract.', 'There is a rabbit in it. It has a lease.'], ['Goedendag. Zo praat ik nu.', 'Good day. This is how I talk now.']],
  viking: [['Ik kwam plunderen, maar jullie sluiten om zes uur.', 'I came to plunder, but you close at six.'], ['Er hangt een sok aan. Niet zeggen welke kant.', 'There is a sock on it. Do not say which side.'], ['VALHALLA! Of de bakker. De bakker is dichterbij.', 'VALHALLA! Or the bakery. The bakery is closer.']],
  nest: () => [
    [['Hij betaalt huur. In wormpjes. Ik heb er nu negen.', 'It pays rent. In worms. I have nine now.'], ['Zachtjes praten. Hij wordt chagrijnig.', 'Keep your voice down. It gets grumpy.']],
    [['Hij is even weg. Er ligt vast een briefje.', 'It is out for a bit. There must be a note.'], ['Te huur: één nest. Uitzicht op de straat.', 'To let: one nest. View of the street.']],
    [['Drie eieren. Niet laten schrikken.', 'Three eggs. Do not startle me.'], ['Ik nies niet. Ik nies niet. Ik nies niet.', 'I will not sneeze. I will not sneeze. I will not sneeze.']],
  ][Avatar.HATS.nest.now()[0]],
  piraat: [['Arrr. Waar is hier de zee?', 'Arrr. Where is the sea around here?'], ['Alle koekjes accepteren? ALLE koekjes. Van mij.', 'Accept all cookies? ALL cookies. Mine.']],
  wormpje: [['Hij at eerst de appel. Nu kijkt hij naar mij.', 'It ate the apple first. Now it is looking at me.'], ['Eén hap minder voor mij, één kamer meer voor hem.', 'One bite less for me, one room more for the worm.']],
  vissenkom: [['Bob zegt hoi. Bob zegt weer hoi. Bob vergeet dingen.', 'Bob says hi. Bob says hi again. Bob forgets things.'], ['Niet springen vandaag. Afspraak met Bob.', 'No jumping today. I promised Bob.'], ['Bob kijkt mee. Bob vindt jou ook groot.', 'Bob is watching. Bob thinks you are big too.']],
  ufo: [['Zij zijn heel klein en ze klagen over mijn haar.', 'They are very small and they complain about my hair.'], ['Ik ben de taxi.', 'I am the taxi.'], ['Als ik zweef, laat me dan even.', 'If I float, just let me.']],
  vuurtoren: () => (Avatar.HATS.vuurtoren.now()[0] ? [['Ik heb een heel verlicht karakter.', 'I am a very bright person.'], ['Er vaart al een uur een bootje achter me aan.', 'A little boat has been following me for an hour.']] : [['Hij is uit. Overdag heb ik ook vakantie.', 'It is off. In the daytime I am on holiday too.'], ['Schepen? Vanaf vijf uur weer.', 'Ships? From five o\'clock onwards.']]),
  kroon: [['Je mag blijven staan. Ik ben een makkelijke koning.', 'You may remain standing. I am an easy-going king.'], ['Glinster ik? Dat gaat vanzelf.', 'Am I sparkling? It just happens.'], ['Ik regeer over deze stoeptegel. En die daar.', 'I rule this paving stone. And that one.']],
  politie: [['Ik ben maar een burger met een politiehoedje op.', 'I am just a civilian with a police cap on.']],
  kerst: [['Is het nog geen kerst? Ik kan wachten.', 'Is it not Christmas yet? I can wait.'], ['Er zit een cadeautje onder. Mijn hoofd.', 'There is a present under it. My head.'], ['Ho ho... hoi.', 'Ho ho... hi.']],
};
window.Hoedjes.lines = (hat) => { const lines = window.Hoedjes.LINES[hat]; return (typeof lines === 'function' ? lines() : lines) || []; };
