// Who else is inside: people who look around in the rooms of js/binnen.js, and the officer who comes in when somebody saw you
// take something (js/vingers.js). js/binnen.js makes one for every room, and calls step() every frame.
//
//   They walk from one thing to the next, say something about it, and go out through the door again. Then somebody else comes in.
//   E next to somebody                 a talk, once. After that E is for the things again
//   somebody who looks your way        sees what you take, and shouts
//   the officer                        comes in through the door and runs after you. Jump over him, go up the ladder (he does not
//                                      like ladders), or stand still in the dark. Out of the door works too: then he runs on outside
//
// To add something: a line in ROOMS (for every thing of that room: looks), or in TALK. lives: a set of the fitting room or a
// friend of js/figuren.js, who is there now and then.
window.Bezoek = (function () {
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const between = (a, b) => a + Math.random() * (b - a);
  const WALK = 105;
  const RUN = 205; // the player does 260
  const TALK = [
    ['Hoi. Werk jij hier?', 'Hi. Do you work here?'],
    ['Ik schuil voor de regen. Het regent niet.', 'I am sheltering from the rain. It is not raining.'],
    ['Binnen is ook leuk, hè?', 'Inside is nice too, right?'],
    ['Ik raak niks aan. Beloofd.', 'I am not touching anything. Promise.'],
    ['Ik zoek de uitgang al sinds gisteren.', 'I have been looking for the exit since yesterday.'],
    ['Was jij niet net nog buiten?', 'Were you not outside just now?'],
  ];
  const ROOMS = {
    bakery: {
      lives: ['Super Gerit'],
      looks: {
        schap: [['Mag je hiernaar kijken? Alleen kijken, hè?', 'Can you look at this? Only look, right?'], ['Die roze is voor mij. Weet hij nog niet.', 'The pink one is mine. It does not know yet.']],
        oven: [['Nog drie minuten. Ik wacht wel.', 'Three more minutes. I can wait.'], ['Mmm. Warme neus.', 'Mmm. Warm nose.']],
        toonbank: [['Volk! ...Ik ben zelf het volk.', 'Shop! ...Hello, shop?'], ['Eén brood. O. Koekjes dan.', 'One loaf of bread. Oh. Biscuits then.'], ['Trek je hier een nummertje?', 'Do I need to take a number?']],
        kruimels: [['Gratis is mijn lievelingssmaak.', 'Free is my favourite flavour.'], ['Ik neem er één. Per hand. Per minuut.', 'I will take one. Per hand. Per minute.']],
      },
      talk: [['Hij zei "zo terug". Dat was in de lente.', 'He said "back soon". That was in spring.'], ['Zes koekjes, dat is toch gewoon ontbijt?', 'Six biscuits. That is just breakfast, right?']],
      home: [['Mijn briefje klopt. Ik ben zo terug, en nu ben ik terug.', 'My note is right. I said back soon, and now I am back.'], ['Ik tel mijn koekjes. Elk uur. Hardop.', 'I count my biscuits. Every hour. Out loud.']],
    },
    garage: {
      lives: ['bart', 'max'],
      looks: {
        gereedschap: [['Die hamer kijkt me aan.', 'That hammer is looking at me.'], ['Ik heb thuis ook een schroevendraaier. Eentje.', 'I have a screwdriver at home too. One.']],
        auto: [['Is hij morgen klaar?', 'Will it be ready tomorrow?'], ['Ik schop tegen een band. Zo hoort dat.', 'I kick a tyre. That is how you do it.'], ['Hij tikt. Ik tik terug.', 'It ticks. I tick back.']],
        banden: [['Vier banden. Ik heb drie wielen nodig. Of vijf.', 'Four tyres. I need three wheels. Or five.'], ['Rond. Goede kwaliteit rond.', 'Round. Good quality round.']],
        radio: [['Mijn lievelingsnummer! Ur ur ur!', 'My favourite song! Ur ur ur!'], ['Kan hij ook zachter? Of helemaal niet?', 'Does it go quieter? Or not at all?']],
      },
      talk: [['Ik wacht op mijn auto. Ik heb een fiets.', 'I am waiting for my car. I have a bike.'], ['Morgen klaar, zeiden ze. Dat zeiden ze gisteren ook.', 'Ready tomorrow, they said. They said that yesterday too.']],
      home: [['Even lunchen. O nee, dat was ik al.', 'Lunch time. Oh wait, I already did.'], ['Morgen klaar!', 'Ready tomorrow!']],
    },
    barn: {
      lives: ['Boer Harm'],
      looks: {
        vork: [['Zo eet ik ook spaghetti.', 'That is how I eat spaghetti too.']],
        hooi: [['HATSJOE! Hooi.', 'ACHOO! Hay.'], ['Ik zoek mijn sleutels. Hier. In het hooi.', 'I am looking for my keys. Here. In the hay.']],
        nest: [['Ik kijk alleen. Rustig maar, kip.', 'I am only looking. Easy, chicken.'], ['Welke is voor het ontbijt? Grapje! GRAPJE!', 'Which one is for breakfast? Joking! JOKING!']],
      },
      talk: [['Die kippen staren. Het zijn er drie. Zes ogen.', 'Those chickens stare. There are three. Six eyes.'], ['Er ligt boven iets te glimmen. Ik durf niet op de ladder.', 'Something is shining up there. I do not dare to climb the ladder.'], ['Ik kwam voor de wc.', 'I came for the toilet.']],
      home: [['Moi. Voeten vegen. Aan het hooi.', 'Howdy. Wipe your feet. On the hay.'], ['Ik ben een naald kwijt. Al sinds het hooien.', 'I lost a needle. Ever since the haymaking.']],
    },
    dek: {
      most: 1,
      looks: {
        kapitein: [['Meneer? Uw ton snurkt.', 'Sir? Your barrel is snoring.']],
        kanon: [['Is dit de brievenbus?', 'Is this the letterbox?']],
        stuur: [['Ik mag er niet aankomen. Ik kom er niet aan.', 'I may not touch it. I am not touching it.']],
      },
      talk: [['Ik ga één keer rond. Of tot ik misselijk ben.', 'I am going round once. Or until I feel sick.'], ['Heb jij de vliegende vissen al gezien?', 'Have you seen the flying fish yet?']],
    },
    palm: {
      most: 1,
      looks: {
        palm: [['Ik wacht op een kokosnoot. Met een helm was dit slimmer.', 'I am waiting for a coconut. A helmet would have been smart.']],
        krab: [['Hij loopt zijwaarts. Ik ook. Vrienden!', 'It walks sideways. So do I. Friends!']],
        zandkasteel: [['Mooi huis. Geen wifi.', 'Nice house. No wifi.']],
      },
      talk: [['Ik ben op vakantie. Al twaalf jaar.', 'I am on holiday. For twelve years now.'], ['Zand. Overal. Overal zand.', 'Sand. Everywhere. Everywhere sand.']],
    },
    ijs: {
      most: 1,
      looks: {
        pinguin: [['Mooi pak. Gaat u trouwen?', 'Nice suit. Are you getting married?']],
        iglo: [['Hallo? Is dit een ijswinkel?', 'Hello? Is this an ice cream shop?']],
        sneeuwpop: [['Jij hebt het ook koud, hè?', 'You are cold too, right?']],
      },
      talk: [['Ik kom hier om af te koelen. Dat lukt.', 'I come here to cool down. It works.'], ['Mijn tenen zijn al naar huis.', 'My toes have gone home already.']],
    },
  };
  const SEEN = [['HÉ! Dat is niet van jou!', 'HEY! That is not yours!'], ['HOUD DE DIEF! Hij staat daar! En hij kijkt!', 'STOP THIEF! Over there! And looking at me!'], ['AGENT! Er wordt hier gepikt!', 'OFFICER! Somebody is stealing here!']];
  const COME = [['POLITIE! Niemand eet iets op!', 'POLICE! Nobody eats anything!'], ['POLITIE! Ik kreeg een melding. Van iedereen.', 'POLICE! I got a call. From everybody.'], ['STAAN BLIJVEN! ZAKKEN LEEG!', 'STOP! EMPTY YOUR POCKETS!']];
  const LADDER = [['Een ladder. Waarom altijd een ladder.', 'A ladder. Why is it always a ladder.'], ['Kom naar beneden! Ik heb hoogtevrees!', 'Come down! I am afraid of heights!']];
  const DARK = [['Wie deed het licht uit?! Ik zie alleen ogen.', 'Who turned the light off?! I only see eyes.'], ['Hallo dief? Zeg eens iets?', 'Hello, thief? Could you say something?']];
  const TIRED = [['Pfff... Ik ga... een broodje halen.', 'Phew... I will... get a sandwich.'], ['Hij is sneller dan mijn formulieren.', 'He is faster than my forms.'], ['Goed. Tik jij mij nu. Nee? Dan ga ik.', 'Fine. Now you chase me. No? Then I am off.']];

  // A whole set of the fitting room, or a friend with an avatar on the server. Null: not there
  function resident(name) {
    const friend = window.Figuren?.avatar(name);
    if (friend) return friend;
    const parts = {};
    for (const part of Object.keys(Avatar.PARTS)) {
      const item = Avatar.ITEMS.find((one) => one.set === name && one.part === part);
      if (!item) return null;
      parts[part] = { item: item.item };
    }
    return Avatar.clean({ skin: Avatar.ITEMS.find((one) => one.set === name && one.part === 'head').skin, parts });
  }

  return function (kind, api, fingers) {
    const room = ROOMS[kind];
    if (!room) return null;
    const { me, zoom, exit, loft, ladder } = api;
    const most = room.most || (api.width / zoom > 1200 ? 3 : 2);
    const all = []; // the visitors who are here now
    let isBusy = false; // the pictures of somebody are still loading
    let next = between(6, 12); // seconds until somebody comes in
    let isDark = false;
    let hasLooked = false; // up, when you are on the loft
    let cop = null;
    let call = null; // seconds until the officer is here
    let villain = null; // Shadow Toaf, in the dark of the barn
    let dark = 0; // seconds without light
    let isBeaten = false;
    function meetVillain() {
      const x = Math.min(api.width - 120 * zoom, Math.max(260 * zoom, me.x + (me.x < api.width / 2 ? 1 : -1) * 300 * zoom));
      villain = { x, lift: 0, time: 0, el: api.add('<img src="/assets/Home/shadow-toaf.png" alt="">', 'binnen-schaduw') };
      villain.el.style.height = `${177 * zoom}px`;
      villain.el.style.bottom = `${api.floor}px`;
      villain.el.style.left = `${x}px`;
      api.lines.length = 0;
      api.say(villain, ['Aaah. Donker. Eindelijk iemand die mij begrijpt.', 'Aaah. Darkness. At last somebody who gets me.'], 3);
    }
    function sendAway(line) {
      if (!villain) return;
      const gone = villain;
      villain = null;
      if (line) api.say(me, line, 2.4);
      gone.el.classList.add('is-gone');
      setTimeout(() => gone.el.remove(), 500);
    }
    async function fightVillain() {
      const end = await window.Vecht({ kind: 'toaf' }, { place: 'schuur' });
      if (end === 'fled') return;
      isBeaten = true; // not again until he comes back into the barn
      api.el.classList.remove('is-dark');
      sendAway(end === 'won' ? ['En nu het licht aan. Zo. Weg.', 'And now the lights on. There. Gone.'] : ['Hij bood me water aan. Best aardig.', 'He offered me some water. Quite nice of him.']);
    }
    const stops = () => api.things.filter((one) => room.looks[one.art] && !one.isAway && !one.isHigh);
    const isOpen = () => exit.to() !== false; // a ship at sea

    async function come(x, isFirst) {
      isBusy = true;
      const lives = room.lives?.filter((name) => !all.some((one) => one.home === name)).map((name) => [name, resident(name)]).filter(([, look]) => look) || [];
      const [home, look] = lives.length && Math.random() < 0.3 ? pick(lives) : ['', Koopwaar.lend(Avatar.random())];
      try {
        const one = await api.guest(look, x, isFirst ? pick([-1, 1]) : 1, true);
        Object.assign(one, { home, left: Math.floor(between(2, 5)), wait: isFirst ? between(0.5, 3) : 0, goal: null, at: null, time: Math.random() * 9 });
        all.push(one);
      } catch { /* a picture did not load: then nobody comes */ }
      isBusy = false;
    }
    const linesOf = (one) => (one.home ? room.home || TALK : [...(room.talk || []), ...TALK]);

    // ---------- walking around ----------
    function walk(one, goal, speed, dt) {
      const far = goal - one.x;
      if (Math.abs(far) < 6) return true;
      one.dir = Math.sign(far);
      one.x += one.dir * Math.min(Math.abs(far), speed * zoom * dt);
      one.step += dt * speed * 0.05;
      one.pose = Avatar.move(one.avatar, 'walk', one.step / (Math.PI * 2));
      return false;
    }
    function wander(one, dt) {
      one.time += dt;
      one.pose = Avatar.move(one.avatar, 'idle', one.time / 2.6);
      one.wait -= dt;
      if (one.wait > 0) return;
      if (one.goal === null) {
        if (one.left > 0 || !isOpen()) {
          const free = stops().filter((stop) => stop !== one.at && !all.some((other) => other !== one && other.at === stop));
          if (!free.length) { one.wait = 3; return; }
          one.at = pick(free);
          const side = one.at.x > one.x ? -1 : 1; // on the side where he comes from
          one.goal = Math.min(api.width - 50, Math.max(exit.x + 90 * zoom, one.at.x + side * between(34, 62) * zoom));
        } else {
          one.at = null;
          one.goal = exit.x;
        }
      }
      if (!walk(one, one.goal, WALK, dt)) return;
      one.goal = null;
      if (!one.at) { // out of the door
        all.splice(all.indexOf(one), 1);
        api.remove(one);
        return;
      }
      one.left -= 1;
      one.dir = Math.sign(one.at.x - one.x) || 1;
      one.wait = between(4, 8);
      if (api.isQuiet() && !cop && Math.random() < 0.75) api.say(one, pick(one.home ? room.home : room.looks[one.at.art]), 2.6);
    }

    // ---------- the officer ----------
    async function enterCop() {
      try {
        cop = await api.guest({ ...Avatar.random(), hat: 'politie' }, exit.x, 1, true);
        Object.assign(cop, { time: 0, fall: 0, state: 'run', doubt: 0, search: 0 });
        api.say(cop, pick(COME), 2);
      } catch { cop = null; }
    }
    function goAway(line, seconds = 2.4) {
      cop.state = 'leave';
      cop.wait = seconds;
      api.say(cop, line, seconds);
    }
    function grab() {
      cop.state = 'got';
      cop.wait = 1.4;
      me.isHeld = true;
      api.lines.length = 0;
      api.say(cop, ['Hebbes! Mee jij.', 'Got you! Come along.'], 1.4);
    }
    function chase(dt) {
      cop.time += dt;
      const floor = api.floorAt(cop.x, cop.lift);
      const idle = () => { cop.pose = Avatar.move(cop.avatar, 'idle', cop.time / 2.6); };
      if (cop.state === 'got') {
        cop.wait -= dt;
        idle();
        cop.pose = { ...cop.pose, [cop.dir > 0 ? 'rightArm' : 'leftArm']: cop.dir > 0 ? -80 : 80 };
        if (cop.wait > 0) return;
        cop.state = 'gone';
        api.say(me, ['Het was... om te lenen?', 'I was... borrowing it?'], 1.4);
        fingers.catch();
        return;
      }
      if (cop.state === 'gone') return idle();
      if (cop.state !== 'climb' && cop.lift > floor) { // off the edge
        cop.fall += 1900 * api.power * dt;
        cop.lift = Math.max(floor, cop.lift - cop.fall * dt);
        cop.x += cop.dir * RUN * zoom * dt * 0.5;
        cop.pose = Avatar.move(cop.avatar, 'jump', 0.7);
        return;
      }
      cop.fall = 0;
      if (cop.state === 'leave') {
        if (cop.lift && cop.lift === floor) { walk(cop, loft.x - loft.half - 30 * zoom, WALK, dt); return; }
        cop.wait -= dt;
        idle();
        if (cop.wait > 0) return;
        if (walk(cop, exit.x, WALK, dt)) { api.remove(cop); cop = null; }
        return;
      }
      if (!fingers.isHunted()) return goAway(['Alles teruggelegd? Goed zo. Fijne dag nog.', 'Everything back in its place? Good. Have a nice day.']);
      if (cop.time > 24 && cop.state === 'run') {
        fingers.lose();
        return goAway(pick(TIRED));
      }
      const far = me.x - cop.x;
      const isHidden = api.isDark() && me.isStill;
      if (!isHidden && Math.abs(far) < 44 * zoom && Math.abs(me.lift - cop.lift) < 110 * zoom) return grab();
      if (cop.state === 'climb') {
        cop.x += (ladder.x - cop.x) * Math.min(1, dt * 12);
        cop.lift = Math.min(loft.lift, cop.lift + 135 * zoom * dt);
        const at = cop.lift / (26 * zoom);
        cop.pose = { rightArm: 160 + Math.sin(at) * 22, leftArm: -160 + Math.sin(at) * 22, rightLeg: 6 + Math.sin(at) * 18, leftLeg: -6 + Math.sin(at) * 18 };
        if (cop.lift >= loft.lift) cop.state = 'run';
        return;
      }
      if (isHidden) { // he looks for the switch
        cop.search += dt;
        if (cop.search < 1.6) {
          if (cop.search <= dt * 1.5) api.say(cop, pick(DARK), 2.2);
          return idle();
        }
        const light = api.things.find((one) => one.does === 'dark');
        if (walk(cop, light.x, WALK * 0.8, dt)) {
          cop.search = 0;
          light.el.click();
          api.el.classList.remove('is-dark');
          api.say(cop, ['Aha. Licht. En een dief.', 'Aha. Light. And a thief.'], 1.8);
        }
        return;
      }
      cop.search = 0;
      const isAbove = loft && me.lift > 170 * zoom && cop.lift < loft.lift - 1;
      if (isAbove && Math.abs(me.x - loft.x) < loft.half + 40 * zoom) { // to the ladder, and think about it
        if (!walk(cop, ladder.x, RUN, dt)) return;
        idle();
        if (!cop.doubt) api.say(cop, pick(LADDER), 2.4);
        cop.doubt += dt;
        if (cop.doubt > 2.6) { cop.doubt = 0; cop.state = 'climb'; }
        return;
      }
      const isBelow = cop.lift > 0 && me.lift < cop.lift - 60 * zoom;
      walk(cop, isBelow ? loft.x - loft.half - 30 * zoom : me.x, RUN, dt);
      cop.pose = { ...cop.pose, rightArm: -100, body: 10 };
    }

    // ---------- every frame ----------
    function step(dt) {
      dark = kind === 'barn' && api.isDark() && !cop ? dark + dt : 0;
      if (dark > 5 && !villain && !isBeaten && !api.isUp() && window.Vecht) meetVillain();
      if (villain && !api.isDark()) sendAway(['Hij houdt niet van licht. En van trappen lopen.', 'He does not like light. Or stairs.']);
      if (villain) villain.el.style.transform = `translate(-50%, 0) scaleX(${me.x < villain.x ? 1 : -1}) rotate(${(Math.sin((villain.time += dt) * 3) * 2).toFixed(2)}deg)`;
      for (const one of [...all]) wander(one, dt);
      if (!isBusy && all.length < most) {
        next -= dt;
        if (next <= 0 && isOpen() && !cop) {
          next = between(9, 20);
          come(exit.x, false);
        }
      }
      const talker = all.length && api.isQuiet() ? pick(all) : null;
      if (isDark !== api.isDark()) {
        isDark = !isDark;
        if (isDark && all.length) setTimeout(() => { if (all.length && api.isDark()) api.say(pick(all), pick([['Wie deed dat? Ik stond net lekker te kijken.', 'Who did that? I was just looking.'], ['Is het nu al avond?', 'Is it evening already?']]), 2.2); }, 1800);
      }
      if (talker && !hasLooked && api.isUp()) {
        hasLooked = true;
        api.say(talker, pick([['Hé! Mag dat? Dan durf ik het ook. Straks.', 'Hey! Is that allowed? Then I will try it too. Later.'], ['Voorzichtig daarboven! Kijk jij even of mijn sleutels er liggen?', 'Careful up there! Can you see if my keys are there?']]), 2.6);
      }
      if (!fingers) return;
      if (fingers.isHunted() && !cop && call === null) call = between(5, 7);
      if (call !== null) {
        call -= dt;
        if (!fingers.isHunted()) call = null;
        else if (call <= 0) { call = null; if (!cop) { cop = { state: 'loading' }; enterCop(); } }
      }
      if (cop && cop.state !== 'loading') chase(dt);
    }

    // ---------- for js/binnen.js and js/vingers.js ----------
    const near = () => (cop || api.isUp() ? null : isAtVillain() ? { x: villain.x, name: ['Vechten met Shadow Toaf', 'Fight Shadow Toaf'] } : all.find((one) => !one.isGreeted && Math.abs(one.x - me.x) < 58 * zoom));
    const isAtVillain = () => Boolean(villain) && !api.isUp() && Math.abs(villain.x - me.x) < 120 * zoom;
    function talk() {
      if (isAtVillain()) { fightVillain(); return true; }
      const one = near();
      if (!one) return false;
      one.isGreeted = true;
      one.goal = null;
      one.at = null;
      one.wait = 3;
      one.dir = Math.sign(me.x - one.x) || 1;
      api.say(one, pick(linesOf(one)), 2.8);
      window.Miebux?.touch(one.holder, 'straat');
      return true;
    }
    // Somebody who looks at you, and on the floor where you are. Not in the dark
    const witness = () => (api.isDark() || api.isUp() ? null : all.find((one) => Math.sign(me.x - one.x) === one.dir && Math.abs(me.x - one.x) < 620 * zoom) || null);
    function shout(one) {
      if (!all.includes(one)) return;
      one.wait = 3.5;
      one.goal = null;
      api.say(one, one.home && kind === 'bakery' ? ['MIJN KOEKJES! DIEF! AGENT!', 'MY BISCUITS! THIEF! OFFICER!'] : pick(SEEN), 2.4);
    }

    // Somebody is there already when you come in
    const spots = stops();
    if (spots.length) come(pick(spots).x + 40 * zoom, true).then(() => { if (most > 2 && Math.random() < 0.6) come(pick(spots).x - 40 * zoom, true); });
    return { step, near, talk, witness, shout, get cop() { return cop; }, all };
  };
})();
