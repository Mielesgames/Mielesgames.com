// Now and then somebody on the street of the homepage believes something about himself that is not true: that he is a bird, a
// car, somebody in a game, or that the pavement is lava. He keeps trying as long as he is here. js/voorbijgangers.js loads
// this and lends its tools.
//
// QUIRKS: for each one a list of acts, he does them one by one with some walking in between. An act that returns true is the
// last one. In the console: mieles.trekje('vogel').
window.Trekjes = function ({ road, walkers, say, size, begin, during, idle, walkTo, snap, shake, isCalm, clamp, mix, pick, width, pose, tell, add }) {
  const { unlock } = window.Eggs;
  const CHANCE = 0.13;
  const CHICKEN = 0.2; // a chicken who thinks she can fly. Not every chicken
  const isChicken = (w) => w.person.avatar.parts.head.item === 'Kip';
  const flap = (time) => ({ rightArm: 90 + Math.sin(time * 26) * 58, leftArm: -90 - Math.sin(time * 26) * 58, head: -8 });

  // Somebody else has seen it
  function remark(w, lines) {
    const other = walkers.find((one) => one !== w && !one.act && !one.away && !one.isPlayer && one.going === 'walk' && one.wait <= 0 && Math.abs(one.x - w.x) < 380);
    if (!other) return 0;
    other.dir = Math.sign(w.x - other.x) || 1;
    other.wait = 2.4;
    say(other, pick(lines), 2.4);
    return 2.4;
  }
  // Runs with his own arms
  function* run(w, far, speed, arms) {
    const from = w.x;
    const to = clamp(from + w.dir * far, 50, width() - 50);
    yield* during(Math.max(0.2, Math.abs(to - from) / speed), (t, time) => {
      w.x = mix(from, to, t);
      w.pose = { ...Avatar.move(w.person.avatar, 'walk', time * 3.4), ...arms(time) };
    });
  }
  const roomAhead = (w) => (w.dir > 0 ? width() - 50 - w.x : w.x - 50);
  const turn = (w, need) => { if (roomAhead(w) < need) w.dir *= -1; };

  const FEATHER = '<svg viewBox="0 0 24 40" aria-hidden="true"><path fill="#fff" stroke="#1d1336" stroke-width="3" d="M12 38C2 28 2 10 14 3c8 9 8 22-2 35z"/><path fill="none" stroke="#1d1336" stroke-width="2" d="M12 38l2-24"/></svg>';
  function feather(x, high) {
    const el = document.createElement('div');
    el.className = 'set-prop';
    el.innerHTML = FEATHER;
    el.style.width = '18px';
    road.append(el);
    const fall = el.animate(Array.from({ length: 9 }, (_, i) => ({ transform: `translate(${x + (i % 2 ? 26 : -26)}px, ${-high * (1 - i / 8) - 14}px) rotate(${i % 2 ? 40 : -40}deg)`, easing: 'ease-in-out' })), 5200);
    fall.onfinish = () => el.remove();
  }

  const BIRD_REMARKS = [['Moet iemand het hem vertellen?', 'Should somebody tell him?'], ['Dat is geen vogel.', 'That is not a bird.'], ['Bijna een centimeter!', 'Almost a centimetre!']];
  const QUIRKS = {
    vogel: [
      function* (w) {
        turn(w, 260);
        yield* tell(w, isChicken(w) ? ['Tok. Ik ben een adelaar.', 'Bawk. I am an eagle.'] : pick([['Ik ben een vogel.', 'I am a bird.'], ['Vandaag vlieg ik naar het zuiden.', 'Today I am flying south.']]), 1.9);
        yield* run(w, 170, 210, flap);
        const from = w.x;
        yield* during(0.45, (t, time) => { w.lift = 26 * 4 * t * (1 - t); w.x = from + w.dir * 34 * t; w.pose = flap(time); });
        w.lift = 0;
        yield* idle(w, 0.5);
        yield* tell(w, ['Te weinig wind.', 'Not enough wind.'], 1.8);
      },
      function* (w) {
        turn(w, 300);
        yield* tell(w, ['Langere aanloop. Dat was het.', 'A longer run-up. That was it.'], 1.9);
        const { dir } = w;
        yield* walkTo(w, clamp(w.x - dir * 90, 50, width() - 50));
        w.dir = dir;
        yield* run(w, 230, 280, flap);
        const from = w.x;
        yield* during(0.9, (t, time) => { w.lift = 92 * 4 * t * (1 - t); w.x = clamp(from + dir * 80 * t, 45, width() - 45); w.pose = { ...flap(time), body: 30 + t * 40 }; });
        w.lift = 0;
        shake();
        yield* during(1.1, (t) => { w.pose = pose('death', 'pannenkoek', Math.min(1, t * 2.4)); });
        const wait = remark(w, BIRD_REMARKS);
        yield* idle(w, wait + 0.2);
        yield* tell(w, ['De landing was wel echt.', 'The landing was real, though.'], 2);
      },
      function* (w) {
        say(w, ['Gewoon harder fladderen.', 'Just flap harder.'], 1.6);
        yield* during(2.8, (t, time) => {
          w.lift = Math.max(0, t * 20 + snap(time, 0.06) * 5);
          w.pose = { ...flap(time * 1.5), x: snap(time, 0.05) * 3 };
        });
        say(w, ['IK VOEL IETS!', 'I CAN FEEL SOMETHING!'], 1.5);
        yield* during(1.5, (t, time) => { w.lift = 20 + snap(time, 0.05) * 4; w.pose = flap(time * 1.8); });
        yield* during(0.15, (t) => { w.lift = 20 * (1 - t); });
        w.lift = 0;
        yield* tell(w, ['O. Dat was kramp.', 'Oh. That was a cramp.'], 1.8);
      },
      // Once in a while it just works. Nobody is more surprised than he is
      function* (w) {
        turn(w, 200);
        yield* tell(w, ['Nog één keer.', 'One more time.'], 1.5);
        yield* run(w, 140, 260, flap);
        if (!w.isSure && Math.random() < 0.5) {
          yield* during(0.3, () => { w.pose = { rightArm: 40, leftArm: -40, head: 18 }; });
          yield* tell(w, ['Nee. Vogels vliegen \'s ochtends.', 'No. Birds fly in the morning.'], 2.4);
          return true;
        }
        const from = w.x;
        yield* during(1.6, (t, time) => { w.lift = 80 * t; w.x = from + Math.sin(time * 3) * 8; w.pose = flap(time); });
        say(w, ['Wacht. Hè?', 'Wait. What?'], 1.5);
        yield* during(1.6, (t, time) => { w.lift = 80 + Math.sin(time * 6) * 6; w.pose = { ...flap(time), head: 20 }; });
        say(w, ['HOE GA IK WEER NAAR BENEDEN?', 'HOW DO I GET DOWN AGAIN?'], 4);
        remark(w, [['Oké. Het is wél een vogel.', 'Okay. It IS a bird.']]);
        const top = innerHeight + 260;
        yield* during(3.4, (t, time) => { w.lift = mix(80, top, t * t); w.x = from + Math.sin(time * 2) * 30; w.pose = flap(time); });
        feather(clamp(from, 40, width() - 40), innerHeight - 120);
        Object.assign(w, { going: 'in', deep: 1 }); // js/home.js takes him away
        return true;
      },
    ],

    auto: [
      function* (w) {
        turn(w, 280);
        const wheel = (time) => ({ rightArm: -82 + Math.sin(time * 5) * 12, leftArm: -82 - Math.sin(time * 5) * 12 });
        say(w, ['Rrr. Rrr. Rrrrr.', 'Rrr. Rrr. Rrrrr.'], 1.6);
        yield* during(1.7, (t, time) => { w.pose = { ...wheel(0), x: snap(time, 0.05) * 2.5 }; });
        say(w, ['VROEM!', 'VROOM!'], 1.2);
        yield* run(w, 260, 300, wheel);
        say(w, ['PIIIEP.', 'SCREEECH.'], 1);
        yield* during(0.6, (t) => { w.pose = { body: -16 * (1 - t), rightArm: -82, leftArm: -82, rightLeg: -22 * (1 - t), leftLeg: -14 * (1 - t) }; });
        yield* tell(w, ['Rood licht.', 'Red light.'], 1.8);
      },
      function* (w) {
        yield* tell(w, ['Achteruit inparkeren.', 'Reverse parking.'], 1.6);
        const from = w.x;
        const to = clamp(from - w.dir * 90, 50, width() - 50);
        for (let i = 0; i < 3; i++) {
          say(w, ['Piep.', 'Beep.'], 0.45);
          yield* during(0.8, (t) => {
            w.x = mix(from, to, (i + Math.min(1, t * 1.6)) / 3);
            w.pose = { ...Avatar.move(w.person.avatar, 'walk', -(i + t) * 0.8), rightArm: -82, leftArm: 40, head: -14 };
          });
        }
        const wait = remark(w, [['Je staat op de stoep.', 'You are on the pavement.'], ['Heb je wel een kaartje?', 'Do you have a parking ticket?']]);
        yield* idle(w, wait + 0.2);
        yield* tell(w, ['Past precies.', 'Fits exactly.'], 1.7);
      },
      function* (w) {
        yield* tell(w, ['Volle tank, graag.', 'Fill it up, please.'], 1.8);
        yield* during(1.8, (t, time) => { w.pose = { rightArm: 92, head: -12, high: 1 + Math.sin(time * 9) * 0.02 }; });
        yield* tell(w, ['Dit is limonade.', 'This is lemonade.'], 1.6);
        yield* during(0.7, (t, time) => { w.pose = { x: snap(time, 0.04) * 4, rightArm: -82, leftArm: -82 }; });
        yield* tell(w, ['Loopt hij ook prima op.', 'Runs just fine on it.'], 1.9);
        return true;
      },
    ],

    npc: [
      function* (w) {
        for (let i = 0; i < 2; i++) {
          say(w, ['Welkom, reiziger! Mooi weer vandaag.', 'Welcome, traveller! Lovely weather today.'], 2.2);
          yield* during(0.8, (t) => { w.pose = { rightArm: 140 * Math.sin(t * Math.PI) }; }); // exactly the same, twice
          yield* during(1.7, () => { w.pose = {}; });
        }
      },
      function* (w) {
        yield* tell(w, ['Ik heb een opdracht. Breng mij tien stoeptegels.', 'I have a quest. Bring me ten paving stones.'], 2.6);
        const wait = remark(w, [['Mag ik dat gesprek overslaan?', 'Can I skip this dialogue?'], ['Wat krijg ik ervoor?', 'What do I get for it?']]);
        yield* during(wait + 0.2, () => { w.pose = {}; });
        yield* tell(w, ['Beloning: één stoeptegel.', 'Reward: one paving stone.'], 2.2);
      },
      function* (w) { // walks against nothing, and then there is no text either
        yield* during(2.2, (t, time) => { w.pose = Avatar.move(w.person.avatar, 'walk', time * 1.3); });
        say(w, ['TEKST_ONTBREEKT_042', 'MISSING_TEXT_042'], 2);
        yield* during(2.1, () => { w.pose = { rightArm: 90, leftArm: -90 }; });
        yield* tell(w, ['Welkom, reiziger!', 'Welcome, traveller!'], 1.8);
        return true;
      },
    ],

    lava: [
      function* (w) {
        turn(w, 260);
        yield* tell(w, ['DE STOEP IS LAVA!', 'THE PAVEMENT IS LAVA!'], 1.5);
        for (let i = 0; i < 4; i++) {
          const from = w.x;
          const to = clamp(from + w.dir * 62, 50, width() - 50);
          yield* during(0.5, (t) => { w.x = mix(from, to, t); w.lift = 44 * 4 * t * (1 - t); w.pose = Avatar.move(w.person.avatar, 'jump', t); });
          w.lift = 0;
          yield* during(0.35, (t, time) => { w.pose = { rightArm: 88 + snap(time, 0.07) * 9, leftArm: -88 + snap(time, 0.07, 1) * 9, [i % 2 ? 'rightLeg' : 'leftLeg']: -58, body: snap(time, 0.1, 2) * 4 }; });
        }
        yield* tell(w, ['Alleen op de tegels. Niet op de lijntjes.', 'Only on the tiles. Not on the lines.'], 2.2);
      },
      function* (w) {
        say(w, ['LIJNTJE! Au au au au!', 'A LINE! Ow ow ow ow!'], 1.8);
        yield* during(1.9, (t, time) => {
          w.lift = Math.abs(Math.sin(time * 12)) * 16;
          const isLeft = Math.sin(time * 12) > 0;
          w.pose = { rightLeg: isLeft ? -50 : 0, leftLeg: isLeft ? 0 : -50, rightArm: 130, leftArm: -130, head: 12 };
        });
        w.lift = 0;
        const wait = remark(w, [['Dat is gewoon stoep.', 'That is just pavement.'], ['Wacht, serieus? AU.', 'Wait, really? OW.']]);
        yield* idle(w, wait + 0.2);
        yield* tell(w, ['Dat zeggen ze allemaal. Vlak voor ze smelten.', 'That is what they all say. Right before they melt.'], 2.6);
        return true;
      },
    ],
  };

  function* doing(w, act) {
    const { dir } = w;
    const isLast = yield* act(w);
    if (w.going !== 'walk') return;
    w.lift = 0;
    w.dir = dir;
    w.tries += 1;
    w.pause = isLast ? Infinity : w.isSure ? 1.5 : 2.5 + Math.random() * 3; // seconds that he walks first
    w.last = performance.now();
  }

  window.mieles.trekje = (kind) => {
    unlock('console');
    if (!QUIRKS[kind]) return Object.keys(QUIRKS).join(', ');
    if (isCalm) return '🧘';
    window.Wereld?.center();
    const avatar = Avatar.random();
    if (kind === 'vogel' && window.Setjes) Object.assign(avatar, Avatar.clean(window.Setjes.avatar('Kip')));
    add({ avatar, lines: [['Hoi.', 'Hi.']], quirk: kind, isShy: false }, 'left').catch(() => {});
    return '🤪';
  };

  return {
    meet(w) {
      const isChosen = Math.random() < (isChicken(w) ? CHICKEN : CHANCE);
      const quirk = w.person.quirk || (isChosen && window.Afwisseling.choose(isChicken(w) ? ['vogel'] : Object.keys(QUIRKS), { group: 'trekje', minutes: 20 }));
      if (!quirk) return false;
      Object.assign(w, { quirk, isSure: Boolean(w.person.quirk) /* asked for in the console */, tries: 0, pause: 1 + Math.random() * 2, last: performance.now(), visits: false });
      return true;
    },
    // For somebody who walks and has nothing to do. True: he starts
    move(w) {
      if (!w.quirk || w.pause === Infinity || w.x < 90 || w.x > width() - 90 || performance.now() - w.last < w.pause * 1000) return false;
      begin(w, doing(w, QUIRKS[w.quirk][w.tries]));
      return true;
    },
  };
};
