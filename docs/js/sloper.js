// An avatar with the name Mielesgames does not always just walk past the arcade: he tries to break it. And his best
// friend, an avatar with the name Bartjebro or Mcgibble, is not surprised at all.
// js/home.js moves the people on the street, and gives them to this file. In the console: mieles.sloop('muur').
//
// Every glitch is a generator: it changes w (the walker) and then waits for the next frame with yield, which gives the
// seconds since the last one. What it can change, besides x and dir: lift (pixels above the street), scale, pose (see
// Avatar.paint), wall (he disappears behind this x), poke (the parts
// that stick out of that wall), room (only what is inside
// this box can be seen) and floor (he disappears below this height).
window.Sloper = function ({ home, road, door, street, walkers, own, add, say, size, isCalm }) {
  const building = document.querySelector('.building');
  const { unlock } = window.Eggs;
  const between = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);

  const CHANCE = 0.4; // that he breaks something on his way
  const WATCHED = 0.5; // that his friend comes to look
  const nameOf = (person) => (person.name || '').trim().toLowerCase();
  const isBreaker = (person) => nameOf(person) === 'mielesgames';
  const isFriend = (person) => ['bartjebro', 'mcgibble'].includes(nameOf(person));

  // ---------- what they say: [Dutch, English] ----------
  // When you click on them
  const BREAKER_LINES = [
    ['Ik sloop niks. Ik test.', 'I am not breaking anything. I am testing.'],
    ['Zie je die muur? Die heeft vast een gaatje.', 'See that wall? I bet it has a gap.'],
    ['Als het kapot kan, was het al kapot.', 'If it can break, it was already broken.'],
    ['Ik heb deze site gemaakt. Dus ik mag dit.', 'I made this site. So I am allowed to do this.'],
    [':3', ':3'],
    ['UwU. Oeps, muur stuk.', 'UwU. Oops, broke a wall.'],
  ];
  const FRIEND_LINES = [
    ['Super Gerit? Die heb ik ontworpen. De handen komen nog.', 'Super Gerit? I designed him. The hands will come later.'],
    ['Is hij hier al langs geweest? Alles is nog heel.', 'Has he been here yet? Nothing is broken.'],
    ['Ik ken iemand die hier zo doorheen loopt. Letterlijk.', 'I know somebody who walks right through this. Literally.'],
    ['Ik bouw iets moois. Hij test of het mooi blijft.', 'I build something beautiful. He tests if it stays that way.'],
    ['Geef hem een spel en hij vindt de bug.', 'Give him a game and he finds the bug.'],
    ['Ik loop wel gewoon over de stoep.', 'I will just use the pavement.'],
    ['Hij is mijn beste vriend. Zeg maar niet dat ik dat zei.', 'He is my best friend. Do not tell him I said that.'],
    ['Hij noemt het testen. Ik noem het dinsdag.', 'He calls it testing. I call it Tuesday.'],
    ['Als er straks iets scheef hangt: ik was het niet.', 'If something hangs crooked later: it was not me.'],
  ];
  // What the breaker says
  const SAYS = {
    dakBegin: [['Eromheen lopen is voor beginners.', 'Walking around it is for beginners.'], ['Dit is gewoon een wallhop.', 'This is just a wallhop.'], ['Hier kun je vast overheen.', 'I bet you can climb over this.']],
    dakBoven: [['Nieuwe route gevonden. Scheelt vier seconden.', 'New route found. Saves four seconds.'], ['Hier hoor ik niet te kunnen komen.', 'I should not be able to get up here.']],
    muurBegin: [['Volgens mij zit hier geen collision.', 'I do not think this has collision.'], ['Als je hier schuin tegenaan loopt...', 'If you walk into this at an angle...']],
    muurVast: [['Oké. Ik zit vast. :3', 'Okay. I am stuck. :3'], ['Hm. Verder dan dit had ik niet bedacht.', 'Hm. I had not planned beyond this.']],
    muurFeature: [['Nee hoor. Dit is een feature.', 'Not at all. This is a feature.'], ['Vast? Ik ben er half doorheen!', 'Stuck? I am halfway through!']],
    muurKlaar: [['Zie je wel? Kortere weg.', 'See? A shortcut.'], ['Precies zoals gepland. :3', 'Exactly as planned. :3']],
    vloerBegin: [['Deze stoeptegel klinkt hol.', 'This paving stone sounds hollow.'], ['Even kijken of de vloer echt is.', 'Let me check if the floor is real.']],
    vloerKlaar: [['De vloer is dus niet echt.', 'So the floor is not real.'], ['Wereldrecord vallen.', 'World record in falling.']],
    tposeBegin: [['Wat gebeurt er als ik twee knoppen tegelijk indruk?', 'What happens if I press two buttons at once?'], ['Even de animaties overslaan.', 'Let me skip the animations.']],
    tposeKlaar: [['Lopen is ook maar een animatie.', 'Walking is just an animation.'], ['Het is geen bug. Het is mijn stijl.', 'It is not a bug. It is my style.']],
    achteruitBegin: [['Achterstevoren ga je sneller. Let op.', 'You go faster backwards. Watch this.']],
    achteruitHop: [['JA-JA-JA-JA-JAHOE!', 'YA-YA-YA-YA-YAHOO!']],
    achteruitKlaar: [['Rondje om de wereld. Twee seconden.', 'Around the world. Two seconds.']],
    binnenBegin: [['Deuren zijn voor mensen zonder fantasie.', 'Doors are for people without imagination.'], ['Er is vast ook een andere ingang.', 'There must be another way in.']],
    binnenVast: [['Ik ben binnen! En nu kan ik er niet meer uit.', 'I am in! And now I cannot get out.'], ['Gratis naar binnen. De entree was al gratis.', 'I got in for free. It was free already.']],
    binnenKlaar: [['Die deur is echt slecht gemaakt.', 'That door is really badly made.'], ['Zo. In en uit, zonder deur.', 'There. In and out, without a door.']],
    toolBegin: [['Wat doet deze knop?', 'What does this button do?'], ['Ik had net nog lege handen nodig.', 'I still needed empty hands.']],
    toolVast: [['Waarom heb ik dit vast?', 'Why am I holding this?'], ['Dit zat niet in mijn inventory.', 'This was not in my inventory.']],
    toolKlaar: [['Backspace werkt gelukkig nog.', 'Luckily Backspace still works.'], ['Jammer. Het was een goed zwaard.', 'Too bad. It was a good sword.']],
    platBegin: [['Zit dat bord eigenlijk wel vast?', 'Is that sign even attached?'], ['Even aan dit bord trekken.', 'Let me pull on this sign.']],
    platVast: [['Het bord zat niet vast.', 'The sign was not attached.'], ['Ik ben nu een stoeptegel. UwU', 'I am a paving stone now. UwU']],
    platKlaar: [['Ik voel me weer mezelf. Ongeveer.', 'I feel like myself again. Roughly.'], ['Zo pas ik wel overal onderdoor.', 'At least I fit under everything like that.']],
    zittenBegin: [['Even zitten.', 'Let me sit down.'], ['Je kunt hier overal zitten. Echt overal.', 'You can sit anywhere here. Really anywhere.']],
    zittenKlaar: [['De stoel was er niet. Het zitten wel.', 'There was no chair. There was sitting.'], ['Comfortabel. Tot het einde.', 'Comfortable. Until the end.']],
    bankBegin: [['Als je snel genoeg opstaat, gaat het bankje mee.', 'If you stand up fast enough, the bench comes along.'], ['Dit bankje heeft een zwakke plek. De zitting.', 'This bench has a weak spot. The seat.']],
    bankBijna: [['Te langzaam.', 'Too slow.'], ['Eén poot bewoog!', 'One leg moved!'], ['Nog een keer. Sneller.', 'Again. Faster.'], ['Ik voelde iets.', 'I felt something.']],
    bankMee: [['HET BANKJE IS MEE! :3', 'THE BENCH CAME ALONG! :3'], ['Zie je? Het zit nu aan mij vast. Zat.', 'See? It is attached to me now. Was.']],
    bankKlaar: [['Nu staat het beter. Vind ik.', 'It looks better here. I think.'], ['Openbaar vervoer, maar dan zelfgemaakt.', 'Public transport, but homemade.']],
    bankMis: [['Ik ging. Het bankje niet.', 'I went. The bench did not.'], ['Dit bankje is te goed gebouwd. Irritant.', 'This bench is built too well. Annoying.']],
    lagBegin: [['Mijn ping is 999.', 'My ping is 999.'], ['Loopt het bij jullie ook zo...', 'Is it also so slow for...']],
    lagKlaar: [['...en daarom heb ik gewonnen. Hoorden jullie dat?', '...and that is why I won. Did you hear that?'], ['Het lag niet aan mij. Het was lag.', 'It was not me. It was lag.']],
    antwoord: [['Jij wilde het ook weten.', 'You wanted to know too.'], ['Je lacht wel.', 'You are laughing, though.'], ['Het was wetenschap.', 'It was science.'], ['Morgen weer? :3', 'Same time tomorrow? :3'], ['UwU?', 'UwU?'], ['Het ging bijna helemaal goed!', 'It almost went completely right!'], ['Jij mag de volgende.', 'You can do the next one.'], ['Ik heb niks aangeraakt. Bijna niks.', 'I touched nothing. Almost nothing.']],
  };
  // What the friend says about it. Never surprised
  const FRIEND_SAYS = {
    dak: [
      ['Hij is weer aan het wallhoppen.', 'He is wallhopping again.'],
      ['Er is ook een stoep.', 'There is a pavement, you know.'],
      ['Daar gaat hij weer. Het dak op.', 'There he goes. Up on the roof.'],
      ['Zeg maar gedag tegen dat hoofd daarboven.', 'Say hi to that head up there.'],
      ['Straks mist hij er een. Let op.', 'He will miss one in a moment. Watch.'],
      ['Ik wacht wel beneden. Zoals altijd.', 'I will wait down here. As always.'],
    ],
    muur: [
      ['Zit je nou vast?', 'Are you stuck now?'],
      ['Zit je nou alweer vast?', 'Are you stuck again?'],
      ['Moet ik trekken of duwen?', 'Should I pull or push?'],
      ['Ik zei nog: niet tegen die muur lopen.', 'I told you: do not walk into that wall.'],
      ['Heb je al geprobeerd te resetten?', 'Did you try resetting?'],
      ['Er steekt een arm uit de deurpost. Is die van jou?', 'There is an arm in the door frame. Is it yours?'],
    ],
    vloer: [
      ['En daar gaat hij door de vloer.', 'And there he goes, through the floor.'],
      ['Hij komt zo wel weer naar beneden.', 'He will come down again in a moment.'],
      ['Drie, twee, een... en daar is hij weer.', 'Three, two, one... and there he is again.'],
      ['De vloer was altijd al zijn zwakke punt.', 'The floor was always his weak spot.'],
      ['Doe de groeten aan de void.', 'Give my regards to the void.'],
    ],
    tpose: [
      ['Je animaties zijn weer stuk.', 'Your animations are broken again.'],
      ['Hoe krijg je dat steeds voor elkaar?', 'How do you keep doing that?'],
      ['Je hoofd zit los. Nee, andere kant.', 'Your head is loose. No, the other side.'],
      ['Ga je ook nog vliegen, of blijft het hierbij?', 'Are you going to fly too, or is this it?'],
      ['Heb je je gewrichten weer uitgezet?', 'Did you turn off your joints again?'],
    ],
    achteruit: [
      ['Je kunt ook gewoon vooruit.', 'You could just go forwards.'],
      ['Wacht maar. Hij komt zo aan de andere kant.', 'Just wait. He will be on the other side soon.'],
      ['Ik ga hem niet achterna. Hij komt vanzelf.', 'I am not going after him. He will come around.'],
      ['Weer die sprong. Elk spel weer.', 'That jump again. In every single game.'],
      ['Zeg het even als je de trap voorbij bent.', 'Let me know when you are past the stairs.'],
    ],
    binnen: [
      ['De deur stond gewoon open.', 'The door was just open.'],
      ['Er zit daar een deur, hè.', 'There is a door there, you know.'],
      ['Hij is binnen. Vraag niet hoe.', 'He is inside. Do not ask how.'],
      ['En nu krijgt hij hem van binnen niet open.', 'And now he cannot open it from the inside.'],
      ['Neem je een muntje voor me mee?', 'Will you bring me a coin?'],
    ],
    tool: [
      ['Leg dat eens terug.', 'Put that back.'],
      ['Dat hoort bij de homepage.', 'That belongs to the homepage.'],
      ['Nee. Dat is geen zwaard.', 'No. That is not a sword.'],
      ['Laat me raden. Je drukte zomaar op een knop.', 'Let me guess. You just pressed a button.'],
      ['Die had je vorige week ook al vast.', 'You were holding that last week too.'],
    ],
    plat: [
      ['Maakt niet uit. We zijn hier allemaal plat.', 'Never mind. We are all flat here.'],
      ['Hij heeft zichzelf geplet. Kan gebeuren.', 'He squashed himself. It happens.'],
      ['Zal ik je oprollen en meenemen?', 'Shall I roll you up and take you along?'],
      ['Dat bord hing daar prima.', 'That sign was fine where it was.'],
      ['Je bent wel een stuk lager dan net.', 'You are a lot shorter than before.'],
    ],
    zitten: [
      ['Zal ik een stoel halen?', 'Shall I get you a chair?'],
      ['Daar gaat hij. Zittend.', 'There he goes. Sitting.'],
      ['Er staat daar gewoon een bankje.', 'There is a bench right there.'],
      ['Doe je wel je gordel om?', 'Will you wear a seat belt?'],
      ['Zit je lekker? Mooi. Kijk niet naar beneden.', 'Are you comfortable? Good. Do not look down.'],
    ],
    bank: [
      ['Dat bankje stond daar goed.', 'That bench was fine where it was.'],
      ['Zitten. Opstaan. Zitten. Gaat het wel?', 'Sitting. Standing. Sitting. Are you all right?'],
      ['De bedoeling is dat je blijft zitten.', 'The idea is that you stay seated.'],
      ['Ik wacht even met zitten. Ik wil hier blijven.', 'I will wait before I sit down. I want to stay here.'],
      ['Je kunt het ook gewoon optillen.', 'You could also just lift it.'],
    ],
    lag: [
      ['Je loopt al de hele tijd op dezelfde plek.', 'You have been walking in the same spot all this time.'],
      ['Ligt aan jouw kant.', 'It is on your end.'],
      ['Zet de magnetron eens uit.', 'Try turning off the microwave.'],
      ['Ben je er nog? Nee? Ja?', 'Are you still there? No? Yes?'],
      ['Bij mij loopt alles prima.', 'It all runs fine for me.'],
    ],
    klaar: [
      ['Heb je het nou alweer geflikt?', 'Did you do it again?'],
      ['Natuurlijk krijgt hij dat weer voor elkaar.', 'Of course he managed to do that again.'],
      ['Eén dag niks slopen. Eén dag.', 'One day without breaking things. One day.'],
      ['Ik kijk er niet eens meer van op.', 'I am not even surprised any more.'],
      ['Nooit veranderen, jij.', 'Never change, you.'],
      ['Dit is waarom testers jou haten. En nodig hebben.', 'This is why testers hate you. And need you.'],
      ['Hoe lang duurde het deze keer? Tien seconden?', 'How long did it take this time? Ten seconds?'],
      ['Normale mensen lopen hier gewoon langs.', 'Normal people just walk past here.'],
      ['Ik ga niet eens vragen hoe.', 'I am not even going to ask how.'],
      ['Ik had het moeten filmen.', 'I should have filmed it.'],
      ['Doe nog eens. Ik keek even niet.', 'Do it again. I was not looking.'],
      ['En jij hebt deze site gemaakt?', 'And you made this site?'],
    ],
    recht: [
      ['Ik hang hem wel weer recht.', 'I will hang it straight again.'],
      ['Zo. Alsof er niks gebeurd is.', 'There. As if nothing happened.'],
      ['Ik neem voortaan een waterpas mee.', 'I will bring a spirit level from now on.'],
      ['Iemand moet het doen.', 'Somebody has to do it.'],
      ['Een beetje naar links... ja.', 'A bit to the left... yes.'],
    ],
    // When he has no time to stop
    voorbij: [
      ['Ik heb niks gezien.', 'I did not see anything.'],
      ['Ik ken hem niet.', 'I do not know him.'],
      ['Vandaag niet. Ik heb haast.', 'Not today. I am in a hurry.'],
      ['Los je het zelf even op?', 'Can you sort this out yourself?'],
      ['Gewoon doorlopen. Gewoon doorlopen.', 'Just keep walking. Just keep walking.'],
    ],
  };
  const lastSaid = {};
  function choose(lists, key) {
    const list = lists[key];
    const line = pick(list.length > 1 ? list.filter((one) => one !== lastSaid[key]) : list);
    lastSaid[key] = line;
    return line;
  }

  // ---------- the places ----------
  const width = () => home.clientWidth;
  const tall = () => 248 * size(); // of an avatar, in pixels
  const place = (el) => {
    const box = el.getBoundingClientRect();
    const around = home.getBoundingClientRect();
    return { left: box.left - around.left, right: box.right - around.left, low: around.bottom - box.bottom, high: around.bottom - box.top };
  };

  // On which side of the door he stands: 1 is left of it. On a phone there is no room on the left
  const besideDoor = (w, gate) => (gate.left > 130 && (w.x < (gate.left + gate.right) / 2 || gate.right > width() - 130) ? 1 : -1);

  // Damage: it hangs crooked until the friend puts it right, or until nobody did
  function crook(el) {
    if (el.classList.contains('crooked')) return;
    el.classList.add('crooked');
    setTimeout(() => el.classList.remove('crooked'), 40000);
  }
  function shake() {
    building.classList.remove('shaking');
    void building.offsetWidth; // so it starts again
    building.classList.add('shaking');
  }

  // The other bench, not the one of Sans. On a narrow screen there is no room next to the building
  const SEAT = 58; // how high you sit on it
  const bench = {
    el: Object.assign(document.createElement('img'), { src: '/assets/Home/bench.png', alt: '', className: 'other-bench' }),
    x: 66,
    get isThere() { return width() >= 1360; },
    at(x, up = 0, turn = 0) {
      this.x = x;
      this.el.style.transform = `translate(${x}px, ${-up}px) translateX(-50%) rotate(${turn}deg)`;
    },
  };
  bench.at(bench.x);
  home.append(bench.el);
  new ResizeObserver(() => {
    bench.el.hidden = !bench.isThere;
    bench.at(clamp(bench.x, 66, Math.max(66, width() - 66)));
  }).observe(home);
  // Not in front of the door or of Sans, and not where he is already
  function freeSpot(from) {
    const taken = [door, building.querySelector('.sans')].map((el) => { const box = place(el); return (box.left + box.right) / 2; });
    const spots = Array.from({ length: 24 }, () => between(70, width() - 70));
    return spots.find((x) => Math.abs(x - from) > width() * 0.2 && taken.every((one) => Math.abs(x - one) > Math.min(170, width() * 0.22))) ?? clamp(width() - from, 70, width() - 70);
  }

  // ---------- small steps ----------
  function* during(seconds, draw) {
    for (let time = 0; ; time += yield) {
      draw(Math.min(1, time / seconds), time);
      if (time >= seconds) return;
    }
  }
  function* idle(w, seconds) {
    yield* during(seconds, (t, time) => { w.pose = Avatar.move(w.person.avatar, 'idle', time / 2.6); });
  }
  function* walkTo(w, x, speed = w.speed * 1.5) {
    if (Math.abs(x - w.x) < 1) return;
    w.dir = Math.sign(x - w.x);
    while ((x - w.x) * w.dir > 0) {
      stride(w, speed, yield);
    }
    w.x = x;
  }
  function stride(w, speed, dt) {
    w.x += w.dir * speed * dt;
    w.step += dt * speed * 0.115;
    w.pose = Avatar.move(w.person.avatar, 'walk', w.step / (Math.PI * 2));
  }
  // One of them talks, so the balloons are never on top of each other
  function talk(w, line, seconds = 2.6) {
    for (const other of walkers) {
      if (other !== w && other.act) other.talk = 0;
    }
    say(w, line, seconds);
  }
  function* tell(w, key, seconds = 2.4) {
    talk(w, choose(SAYS, key), seconds);
    yield* idle(w, seconds);
  }
  // A bug is never smooth: a number from -1 to 1 that jumps to another one every few frames
  const snap = (time, every, seed = 0) => {
    const x = Math.sin((Math.floor(time / every) + 1) * 127.1 + seed * 311.7) * 43758.5453;
    return (x - Math.floor(x)) * 2 - 1;
  };
  const walking = (w, time) => ({ ...Avatar.move(w.person.avatar, 'walk', time * 2) });
  // Everything that can turn, turns
  const loose = (time, much = 1) => ({ rightArm: snap(time, 0.07, 1) * 180 * much, leftArm: snap(time, 0.07, 2) * 180 * much, rightLeg: snap(time, 0.07, 3) * 90 * much, leftLeg: snap(time, 0.07, 4) * 90 * much, head: snap(time, 0.07, 5) * 60 * much });
  // The jump of a Roblox character: arms up, and the rest does nothing
  const BLOCKY = { rightArm: 172, leftArm: -172, rightLeg: 4, leftLeg: -4 };

  function* land(w) {
    yield* during(0.16, () => { w.pose = { high: 0.93, rightArm: 12, leftArm: -12 }; });
  }
  // He lands like a doll, slides on, and then stands up in one frame
  function* ragdoll(w) {
    shake();
    const from = w.x;
    const far = clamp(from + w.dir * 70, 50, width() - 50) - from;
    yield* during(1.5, (t, time) => {
      const wild = Math.max(0, 1 - time / 0.7);
      w.x = from + far * (1 - (1 - t) ** 3);
      w.pose = { body: -88 + snap(time, 0.06) * 16 * wild, y: -34 - Math.abs(snap(time, 0.06, 6)) * 26 * wild, rightArm: -120 + snap(time, 0.06, 1) * 90 * wild, leftArm: 40 + snap(time, 0.06, 2) * 90 * wild, rightLeg: 24 + snap(time, 0.06, 3) * 50 * wild, leftLeg: -16, head: 20 };
    });
    yield* during(0.3, (t, time) => {
      w.lift = 30 * 4 * t * (1 - t);
      w.pose = { ...BLOCKY, body: time < 0.08 ? 38 : 0 };
    });
    w.lift = 0;
  }
  const news = (w, kind) => { w.news = kind; };
  // Takes a piece of the page off its place. It is still the real one, so a link still works
  function hold(el) {
    const box = place(el);
    const x = (box.left + box.right) / 2;
    const up = (box.low + box.high) / 2;
    const wide = box.right - box.left;
    el.classList.add('held');
    return {
      x, up, wide, big: Math.max(wide, box.high - box.low),
      at(toX, toUp, turn = 0, scale = 1) {
        Object.assign(el.style, { translate: `${toX - x}px ${up - toUp}px`, rotate: `${turn}deg`, scale: String(scale) });
      },
      drop() {
        Object.assign(el.style, { translate: '', rotate: '', scale: '' });
        el.classList.remove('held');
      },
    };
  }

  // ---------- the glitches ----------
  const GLITCHES = {
    // Not past the building but over it
    * dak(w) {
      const box = place(building);
      const middle = (box.left + box.right) / 2;
      // Not up at the head on the roof, he jumps over that
      let x = clamp(w.x, box.left + 50, box.right - 50);
      if (Math.abs(x - middle) < 130) x = middle - w.dir * 130;
      const { dir } = w;
      yield* walkTo(w, x);
      w.dir = dir;
      yield* tell(w, 'dakBegin');
      news(w, 'dak');
      const roof = box.high - w.lane;
      const small = clamp((building.offsetTop - 6) / tall(), 0.55, 1); // so he fits under the header
      const things = [...building.querySelectorAll('.case, .sign')].map((el) => ({ el, ...place(el) }));
      const flick = function* () { // a quarter turn and back, and for a moment he stands on nothing
        for (const [wide, x] of [[0.38, 9], [-0.38, -9]]) yield* during(0.07, () => { w.pose = { ...BLOCKY, wide, x }; });
      };
      const wallhop = function* (from, to) {
        yield* during(0.4, (t) => {
          w.lift = mix(from, to, t) + 46 * 4 * t * (1 - t); // over it, and then back down on the edge
          w.scale = mix(1, small, clamp(w.lift / roof, 0, 1));
          w.pose = { ...BLOCKY };
        });
        const hands = w.lane + w.lift + tall() * 0.8;
        for (const thing of things) {
          if (w.x > thing.left && w.x < thing.right && hands > thing.high && w.lane + w.lift < thing.high) crook(thing.el);
        }
        yield* flick();
      };
      const hops = Math.max(4, Math.round(roof / 84));
      const height = (hop) => (roof * hop) / hops;
      const missed = Math.round(hops * 0.6);
      for (let hop = 0; hop < hops; hop++) {
        yield* wallhop(height(hop), height(hop + 1));
        if (hop + 1 !== missed) continue;
        // One flick too late: he slides down, and catches himself
        const from = w.lift;
        yield* during(0.42, (t, time) => {
          w.lift = mix(from, height(hop - 1), t * t);
          w.pose = { ...BLOCKY, wide: Math.floor(time / 0.07) % 2 ? 0.38 : 1 };
        });
        yield* wallhop(height(hop - 1), height(hop));
        yield* wallhop(height(hop), height(hop + 1));
      }
      w.lift = roof;
      w.scale = small;
      yield* tell(w, 'dakBoven', 2.6);
      // Along the roof, and with a jump over the head
      const end = clamp(dir > 0 ? box.right - 20 : box.left + 20, 40, width() - 40);
      const speed = 150;
      while ((end - w.x) * dir > 0) {
        const before = (middle - w.x) * dir;
        stride(w, speed, yield);
        if (before > 105 && (middle - w.x) * dir <= 105) {
          const from = w.x;
          yield* during(1.1, (t) => {
            w.x = from + dir * 210 * t;
            w.lift = roof + 100 * 4 * t * (1 - t);
            w.pose = Avatar.move(w.person.avatar, 'jump', t);
          });
        }
      }
      const from = w.x;
      const to = clamp(from + dir * 130, 50, width() - 50);
      yield* during(1.15, (t) => {
        w.x = mix(from, to, t);
        w.lift = roof * (1 - t * t) + 70 * 4 * t * (1 - t);
        w.scale = mix(small, 1, t);
        w.pose = { ...BLOCKY };
      });
      yield* land(w);
    },

    // Through the wall next to the door. Halfway it goes wrong
    * muur(w) {
      const gate = place(door);
      const side = besideDoor(w, gate);
      const wall = side > 0 ? gate.left - 12 : gate.right + 12;
      const reach = 34 * size() / 0.75; // from his middle to his nose
      yield* walkTo(w, wall - side * (reach + 60));
      w.dir = side;
      const base = street - w.lane;
      yield* during(0.4, (t) => { w.lift = base * t; });
      yield* tell(w, 'muurBegin');
      const start = w.x;
      for (let i = 0; i < 3; i++) {
        yield* during(0.38, (t) => {
          w.x = mix(start, wall - side * reach, t * t);
          w.pose = { body: 14 * t, rightArm: -40 * t, leftArm: 30 * t, rightLeg: 28 * Math.sin(t * 9), leftLeg: -28 * Math.sin(t * 9) };
        });
        shake();
        if (i === 1) {
          const poster = building.querySelector(side > 0 ? '.now-playing' : '.about-me');
          crook(poster);
        }
        if (i < 2) yield* during(0.45, (t) => {
          w.x = mix(wall - side * reach, start, smooth(t));
          w.pose = { body: -12 * (1 - t), rightArm: 60 * (1 - t), leftArm: -60 * (1 - t), head: -14 * (1 - t) };
        });
      }
      // Half in: the wall pushes him out, and he keeps walking. They do not agree
      w.wall = { x: wall, side };
      yield* during(1.5, (t, time) => {
        const isIn = snap(time, 0.08) < t * 1.6 - 0.6;
        w.x = wall - side * (isIn ? 6 : reach * (0.7 + 0.3 * snap(time, 0.05, 1)));
        w.pose = { ...walking(w, time * 1.6), body: snap(time, 0.08, 2) * 14 };
      });
      const middle = wall - side * 6;
      const stuck = (t, time) => {
        const isWild = time % 1.7 > 1.4;
        w.x = middle + snap(time, 0.05) * (isWild ? 7 : 1.5);
        w.pose = isWild ? { ...loose(time, 0.6), body: snap(time, 0.06, 6) * 32 } : walking(w, time); // he still walks
        // What the wall forgets to hide
        w.poke = [['rightArm'], [], ['rightLeg', 'head'], ['leftArm']][Math.floor(time / 0.85) % 4];
      };
      yield* during(1, stuck);
      talk(w, choose(SAYS, 'muurVast'), 2.6);
      yield* during(2.6, stuck);
      news(w, 'muur');
      w.isAnswered = false;
      const patience = w.isCalled ? 11 : 1.5;
      for (let time = 0; time < patience && !w.isAnswered; time += yield) stuck(0, time);
      if (w.isAnswered) {
        talk(w, choose(SAYS, 'muurFeature'), 2.4);
        yield* during(2.4, stuck);
      }
      // The wall wins: he is flung away, out of the roof and out of the screen
      yield* during(0.8, (t, time) => {
        w.x = middle + snap(time, 0.04) * 16 * t;
        w.pose = { ...loose(time, t), spin: snap(time, 0.05, 7) * 180 * t };
        w.poke = t > 0.4 ? ['rightArm', 'head', 'leftLeg'] : [];
      });
      w.wall = null;
      w.poke = null;
      w.floor = Infinity; // nobody to be seen
      yield* during(0.45, () => {});
      shake();
      const roof = place(building).high - w.lane;
      const x = clamp(wall + side * 150, 60, width() - 60);
      const to = clamp(x + side * 150, 60, width() - 60);
      const gone = home.clientHeight + 40;
      w.floor = roof;
      yield* during(0.32, (t, time) => {
        w.x = x;
        w.lift = mix(roof - tall(), gone, t);
        w.pose = { ...loose(time), spin: time * 2600 };
      });
      w.floor = null;
      yield* during(1.3, () => {}); // still up there
      let isOut = false;
      yield* during(0.75, (t, time) => {
        w.x = mix(x, to, t);
        w.lift = gone * (1 - t * t);
        w.pose = { ...loose(time, 0.5), spin: time * 1500 };
        if (!isOut && t > 0.5) {
          isOut = true;
          crook(building.querySelector('.sign'));
        }
      });
      w.lift = 0;
      yield* ragdoll(w);
      yield* tell(w, 'muurKlaar', 2.2);
    },

    // Through the floor, and down from the sky again. A few times
    * vloer(w) {
      yield* walkTo(w, clamp(w.x, 60, width() - 60));
      yield* tell(w, 'vloerBegin');
      // A foot goes through, the floor puts him back, and so on
      w.floor = 0;
      yield* during(2, (t, time) => {
        w.lift = snap(time, 0.11) < t * 1.5 - 0.7 ? -tall() * (0.12 + 0.3 * t) : 0;
        w.pose = { ...walking(w, time), body: snap(time, 0.11, 1) * 7 };
      });
      news(w, 'vloer');
      let speed = 60;
      for (let round = 0; round < 4; round++) {
        const isLast = round === 3;
        while (w.lift > (isLast ? 0 : -tall() - 30)) {
          const dt = yield;
          speed = Math.min(1500, speed + 1100 * dt);
          w.lift -= speed * dt;
          w.pose = { ...BLOCKY };
        }
        if (isLast) break;
        yield* during(round ? 0.15 : 0.9, () => {});
        w.lift = home.clientHeight;
      }
      // The floor holds, but only from his knees
      shake();
      yield* during(1.9, (t, time) => {
        w.lift = -tall() * 0.24 + snap(time, 0.05) * 2.5;
        w.pose = time % 0.9 > 0.65 ? { ...loose(time, 0.4), body: snap(time, 0.06, 6) * 20 } : walking(w, time);
      });
      w.floor = null;
      yield* during(0.4, (t, time) => { // and it spits him out
        w.lift = 90 * 4 * t * (1 - t);
        w.pose = { ...BLOCKY, spin: snap(time, 0.05) * 40 };
      });
      w.lift = 0;
      yield* land(w);
      yield* tell(w, 'vloerKlaar', 2.2);
    },

    // The animations stop, and then the model goes wrong too
    * tpose(w) {
      const { dir } = w;
      yield* tell(w, 'tposeBegin');
      news(w, 'tpose');
      const room = dir > 0 ? width() - 70 - w.x : w.x - 70;
      const from = w.x;
      const far = clamp(room, 0, 420);
      yield* during(5, (t, time) => {
        w.x = from + dir * far * t;
        // No animation, he just slides. Then the parts forget where they belong
        const isWrong = time > 1.5 && time < 4.4;
        const part = (seed, much) => (isWrong && snap(time, 0.16, seed + 20) > -0.2 ? [snap(time, 0.16, seed) * much, snap(time, 0.16, seed + 9) * much] : [0, 0]);
        w.lift = 10;
        w.pose = {
          rightArm: 90, leftArm: -90, wide: isWrong && snap(time, 0.35, 3) > 0.6 ? -1 : 1, head: isWrong && snap(time, 0.45, 4) > 0.3 ? 180 : 0,
          stretch: isWrong && snap(time, 0.3, 5) > 0 ? { rightArm: 1.8, leftLeg: 0.4 } : {},
          move: { head: part(1, 44), rightArm: part(2, 34), leftArm: part(3, 34), rightLeg: part(4, 26), leftLeg: part(5, 26) },
        };
      });
      w.lift = 0;
      yield* land(w);
      yield* tell(w, 'tposeKlaar', 2.2);
    },

    // The backwards long jump. Off the street on one side, and back on the other
    * achteruit(w) {
      const out = w.dir;
      yield* tell(w, 'achteruitBegin');
      w.dir = -out;
      news(w, 'achteruit');
      let speed = 130;
      let time = 0;
      const hop = (dt) => {
        time += dt;
        const t = (time / 0.3) % 1;
        w.x += out * speed * dt;
        w.lift = 26 * 4 * t * (1 - t);
        w.pose = { body: 16, rightLeg: -48 + 20 * t, leftLeg: -38 + 20 * t, rightArm: 66, leftArm: 58, head: -10 };
      };
      yield* during(0.9, () => { w.pose = { body: 10, high: 0.88, rightArm: 50, leftArm: 44 }; });
      talk(w, choose(SAYS, 'achteruitHop'), 1.4);
      while (w.x > -110 && w.x < width() + 110) {
        const dt = yield;
        speed = Math.min(1300, speed * (1 + 1.5 * dt));
        hop(dt);
      }
      yield* during(0.8, () => {});
      w.x = out > 0 ? -100 : width() + 100;
      const stop = out > 0 ? width() * 0.3 : width() * 0.7;
      while ((stop - w.x) * out > 0) {
        speed = Math.max(150, Math.min(900, Math.abs(stop - w.x) * 3));
        hop(yield);
      }
      w.lift = 0;
      yield* land(w);
      yield* tell(w, 'achteruitKlaar', 2.4);
    },

    // The door is open. He takes the wall
    * binnen(w) {
      const gate = place(door);
      const hall = place(door.querySelector('.doorway'));
      const side = besideDoor(w, gate);
      const wall = side > 0 ? gate.left - 12 : gate.right + 12;
      // Out on the other side, or back where he came from when there is no room
      const other = side > 0 ? gate.right + 12 : gate.left - 12;
      const isBack = other + side * 110 < 0 || other + side * 110 > width();
      const exit = isBack ? wall : other;
      const way = isBack ? -side : side;
      const middle = (hall.left + hall.right) / 2;
      yield* walkTo(w, wall - side * 80);
      w.dir = side;
      const base = street - w.lane;
      yield* during(0.4, (t) => { w.lift = base * t; });
      yield* tell(w, 'binnenBegin');
      const walkIn = function* (from, to, seconds) {
        yield* during(seconds, (t, time) => {
          w.x = mix(from, to, t) + snap(time, 0.06) * 5;
          w.pose = { ...walking(w, time), body: snap(time, 0.09, 2) * 9 };
          w.poke = snap(time, 0.2, 3) > 0.5 ? ['rightArm'] : [];
        });
        w.poke = null;
      };
      w.wall = { x: wall, side };
      yield* walkIn(w.x, wall + side * 90, 1.7);
      w.wall = null;
      // Inside, and only to be seen in the doorway
      w.scale = 0.8;
      w.lift = base + 6;
      w.room = { left: hall.left + 8, right: hall.right - 8, low: hall.low, high: hall.high };
      yield* walkTo(w, middle, 110);
      yield* tell(w, 'binnenVast');
      news(w, 'binnen');
      // Out through the open door? No, that one is solid
      for (let i = 0; i < 3; i++) {
        yield* during(0.4, (t) => {
          w.scale = 0.8 + 0.12 * Math.sin(t * Math.PI);
          w.pose = { ...walking(w, t), body: t > 0.45 && t < 0.6 ? -14 : 0 };
        });
        shake();
      }
      w.scale = 0.8;
      w.isAnswered = false;
      const patience = w.isCalled ? 9 : 1;
      for (let time = 0; time < patience && !w.isAnswered; time += yield) w.pose = Avatar.move(w.person.avatar, 'idle', time / 2.6);
      yield* walkTo(w, exit + way * 60, 110);
      w.room = null;
      w.scale = 1;
      w.lift = base;
      w.dir = way;
      w.wall = { x: exit, side: -way };
      yield* walkIn(exit - way * 60, exit + way * 75, 1.4);
      w.wall = null;
      yield* during(0.2, (t) => { w.lift = base * (1 - t); });
      w.lift = 0;
      yield* tell(w, 'binnenKlaar', 2.4);
    },

    // He takes something from the arcade that was still connected. See js/speler.js
    * speelknop(w) {
      const { dir } = w;
      const gate = place(door);
      yield* walkTo(w, (gate.left + gate.right) / 2);
      talk(w, ['Even iets halen.', 'Just getting something.'], 1.6);
      yield* idle(w, 1.6);
      const inside = (from, to) => during(1.2, (t, time) => {
        w.deep = mix(from, to, t);
        w.pose = walking(w, time);
      });
      yield* inside(0, 1);
      yield* during(1, () => {});
      shake();
      yield* during(0.8, () => {});
      yield* inside(1, 0);
      w.deep = 0;
      w.dir = dir;
      talk(w, ['Kijk, een play-knop. Zat bijna niet vast.', 'Look, a play button. It was barely attached.'], 2.6);
      yield* during(2.6, () => { w.pose = { rightArm: 165, leftArm: -165 }; });
      speler?.drop(w.x + dir * 95, 240);
      talk(w, ['Oeps.', 'Oops.'], 1.4);
      yield* idle(w, 1.6);
      talk(w, ['Niet indrukken. :3', 'Do not press it. :3'], 2.4);
      yield* idle(w, 2.4);
    },

    // Suddenly he holds a piece of the page, like a tool
    * tool(w) {
      const { dir } = w;
      yield* walkTo(w, clamp(w.x, 130, width() - 130));
      w.dir = dir;
      yield* tell(w, 'toolBegin');
      const things = ['.sign', '.now-playing', '.about-me', '.sans', '.windows li:nth-child(1) a', '.windows li:nth-child(2) a', '.windows li:nth-child(3) a', '.windows li:nth-child(4) a', '.door h2'];
      const el = pick(things.map((one) => building.querySelector(one)).filter((one) => !one.matches('.held')));
      const thing = hold(el);
      const small = Math.min(1, (170 * size()) / 0.75 / thing.big);
      const arm = w.parts.find((layer) => layer.part === 'rightArm').pivot;
      // In his hand: where that is follows from his shoulder and the angle of his arm
      const carry = (angle, pose = {}) => {
        const turn = (angle * Math.PI) / 180;
        const reach = 84 + (thing.wide * small * 0.35) / size();
        w.pose = { ...pose, rightArm: angle, body: 0 };
        thing.at(w.x + w.dir * (arm[0] - 65 - Math.sin(turn) * reach) * size(), w.lane + w.lift + (252 - arm[1] - Math.cos(turn) * reach) * size(), (angle + 90) * w.dir, small);
      };
      shake();
      yield* during(1, (t, time) => carry(-90 + (time < 0.5 ? snap(time, 0.05) * 30 : 0)));
      talk(w, choose(SAYS, 'toolVast'), 2.4);
      yield* during(2.4, (t, time) => carry(-90, Avatar.move(w.person.avatar, 'idle', time / 2.6)));
      news(w, 'tool');
      const from = w.x;
      const to = clamp(from + dir * 240, 130, width() - 130);
      yield* during(Math.max(0.1, Math.abs(to - from) / 110), (t, time) => {
        w.x = mix(from, to, t);
        carry(-90, walking(w, time / 2));
      });
      for (let i = 0; i < 4; i++) { // a sword, a hammer, everything is a sword
        yield* during(0.36, (t) => carry(t < 0.35 ? mix(-90, -185, t / 0.35) : mix(-185, -55, Math.min(1, (t - 0.35) / 0.25))));
        if (i % 2) shake();
      }
      yield* during(0.6, (t, time) => carry(-90 + snap(time, 0.04) * 60 * t));
      thing.drop();
      if (el.matches('.sign, .case')) crook(el);
      yield* land(w);
      yield* tell(w, 'toolKlaar', 2.4);
    },

    // The sign comes down on him, and then his size is wrong
    * plat(w) {
      const sign = building.querySelector('.sign');
      const box = place(sign);
      yield* walkTo(w, clamp(w.x, box.left + 80, box.right - 80));
      yield* tell(w, 'platBegin');
      const thing = hold(sign);
      yield* during(0.5, (t, time) => thing.at(thing.x, thing.up, snap(time, 0.05) * 3)); // it wobbles
      const half = (box.high - box.low) / 2;
      const floor = w.lane + half;
      let isFlat = false;
      yield* during(0.45, (t) => {
        const up = mix(thing.up, floor, t * t);
        thing.at(thing.x, up, 0);
        if (up - half < w.lane + tall()) isFlat = true;
        const left = clamp((up - half - w.lane) / tall(), 0.06, 1);
        w.pose = isFlat ? { high: left, wide: 1 + (1 - left) * 0.8 } : { ...BLOCKY };
      });
      shake();
      yield* during(0.9, () => {});
      thing.drop(); // back on the wall in one frame, almost right
      crook(sign);
      const flat = { high: 0.06, wide: 1.8 };
      yield* during(0.8, () => { w.pose = flat; });
      talk(w, choose(SAYS, 'platVast'), 2.4);
      yield* during(2.4, () => { w.pose = flat; });
      news(w, 'plat');
      // He can still walk
      const from = w.x;
      const to = clamp(from + w.dir * 170, 70, width() - 70);
      yield* during(3, (t, time) => {
        w.x = mix(from, to, t);
        w.pose = { ...walking(w, time), ...flat, high: 0.06 + Math.abs(snap(time, 0.14)) * 0.05 };
      });
      yield* during(1.3, (t, time) => { // his size does not know any more
        const s = snap(time, 0.13);
        w.pose = { ...BLOCKY, high: s > 0 ? 1.3 : 0.2, wide: s > 0 ? 0.3 : 1.6 };
      });
      yield* land(w);
      yield* tell(w, 'platKlaar', 2.4);
    },

    // He sits down, but not on something
    * zitten(w) {
      const { dir } = w;
      yield* tell(w, 'zittenBegin');
      const sit = { rightLeg: -88, leftLeg: -84, rightArm: -20, leftArm: -14 };
      const low = -36 * size(); // his bottom is lower than his feet were
      w.lift = low + 34;
      yield* during(0.9, () => { w.pose = sit; });
      news(w, 'zitten');
      const from = w.x;
      const to = clamp(from + dir * 330, 90, width() - 90);
      const high = Math.min(330, home.clientHeight * 0.4);
      yield* during(5.5, (t, time) => { // and off he goes, chair or no chair
        w.x = mix(from, to, t) + snap(time, 0.08) * 1.5;
        w.lift = mix(low + 34, high, smooth(t)) + snap(time, 0.08, 1) * 1.5;
        w.pose = { ...sit, spin: -t * 40 + (t > 0.6 ? snap(time, 0.1, 2) * 50 * (t - 0.6) : 0) };
      });
      const top = w.lift;
      yield* during(0.5, (t) => {
        w.lift = top * (1 - t * t);
        w.pose = { ...BLOCKY };
      });
      w.lift = 0;
      yield* ragdoll(w);
      yield* tell(w, 'zittenKlaar', 2.4);
    },

    // Down and up again, faster and faster, until the bench does not know where it is any more. It stays where it ends up
    * bank(w) {
      const { dir } = w;
      const isOwn = !bench.isThere; // no room for it here: then it is only there for this
      if (isOwn) {
        const spot = clamp(w.x + dir * 90, 75, width() - 75);
        bench.el.hidden = false;
        yield* during(0.45, (t) => { bench.at(spot, 420 * (1 - t * t)); w.pose = { head: -16 }; });
        shake();
      }
      yield* tell(w, 'bankBegin', 2.6);
      yield* walkTo(w, bench.x);
      w.dir = bench.x > width() / 2 ? -1 : 1;
      const sit = { rightLeg: -88, leftLeg: -84, rightArm: -20, leftArm: -14 };
      const seat = () => SEAT - w.lane - 30 * size();
      const chances = [0.22, 0.3, 0.35, 0.4]; // together about four in five
      let isGone = false;
      for (let i = 0; i < chances.length && !isGone; i++) {
        const slow = 1 - i * 0.22;
        yield* during(0.3 * slow, (t) => { w.lift = mix(0, seat(), t); w.pose = { rightLeg: -88 * t, leftLeg: -84 * t }; });
        yield* during(0.65 * slow, () => { w.lift = seat(); w.pose = sit; });
        isGone = Math.random() < chances[i];
        const up = () => during(0.16, (t) => { w.lift = seat() * (1 - t) + 26 * 4 * t * (1 - t); w.pose = { ...BLOCKY, rightLeg: -60 * (1 - t), leftLeg: -60 * (1 - t) }; });
        if (i > 1) for (let n = 0; n < 3; n++) { // like somebody who hits a key very fast
          yield* up();
          yield* during(0.09, () => { w.lift = seat(); w.pose = sit; });
        }
        yield* up();
        w.lift = 0;
        if (isGone) break;
        yield* during(0.4, (t, time) => { bench.at(bench.x, 0, snap(time, 0.05) * (2 + i * 3) * (1 - t)); w.pose = { head: 14 }; });
        bench.at(bench.x);
        if (i < chances.length - 1) {
          talk(w, choose(SAYS, 'bankBijna'), 1.3);
          yield* idle(w, 1.3);
        }
        if (i === 1) news(w, 'bank');
      }
      const from = w.x;
      const to = freeSpot(from);
      const jumps = [mix(from, to, 0.4), from, width() - from, to, from, mix(from, to, 0.7)].map((x) => clamp(x, 75, width() - 75));
      w.pose = sit;
      yield* during(0.85, (t, time) => { // everywhere at once, he in any case
        const i = Math.min(jumps.length - 1, Math.floor(t * jumps.length));
        const high = Math.abs(snap(time, 0.14, i)) * 150;
        w.x = jumps[i];
        w.lift = seat() + high;
        w.pose = { ...sit, spin: snap(time, 0.14, 4) * 60 };
        if (isGone) bench.at(jumps[i], high, snap(time, 0.14, 4) * 60);
      });
      w.x = to;
      if (isGone) {
        yield* during(0.3, (t) => { const high = 110 * (1 - t * t); bench.at(to, high); w.lift = seat() + high; w.pose = sit; });
        shake();
        talk(w, choose(SAYS, 'bankMee'), 2.4);
        yield* during(2.5, (t, time) => { w.pose = { ...sit, rightArm: -150 + Math.sin(time * 12) * 14, head: Math.sin(time * 6) * 6 }; });
        news(w, 'bank');
        yield* during(0.25, (t) => { w.lift = seat() * (1 - t); w.pose = { rightLeg: -88 * (1 - t), leftLeg: -84 * (1 - t) }; });
      } else { // still sitting, on nothing
        yield* during(0.8, () => { w.lift = seat() + 60; w.pose = sit; });
        const high = w.lift;
        yield* during(0.25, (t) => { w.lift = high * (1 - t * t); w.pose = BLOCKY; });
        w.lift = 0;
        yield* ragdoll(w);
      }
      w.lift = 0;
      yield* tell(w, isGone ? 'bankKlaar' : 'bankMis', 2.4);
      w.dir = dir;
      if (isOwn) setTimeout(() => { if (!bench.isThere) bench.el.hidden = true; }, 12000);
    },

    // The connection is bad. There is no connection
    * lag(w) {
      const { dir } = w;
      yield* walkTo(w, clamp(w.x, 180, width() - 180));
      w.dir = dir;
      yield* tell(w, 'lagBegin');
      news(w, 'lag');
      const from = w.x;
      const room = clamp(dir > 0 ? width() - 60 - from : from - 60, 60, 190);
      for (const [far, wait] of [[0.7, 0.5], [1, 0.8], [0.5, 0.25], [0.9, 0.9]]) {
        yield* during(far * 1.5, (t, time) => {
          const late = Math.floor(time / 0.16) * 0.16; // few frames
          w.x = from + dir * room * far * Math.min(1, late / (far * 1.5));
          w.pose = walking(w, late);
        });
        yield* during(wait, () => {}); // stands still in the middle of a step
        w.x = from; // and he is back
        yield* during(0.2, () => {});
      }
      yield* during(1, (t, time) => { // everything he missed, at once
        w.x = from + dir * room * (snap(time, 0.07) + 1) * 0.5;
        w.pose = { ...walking(w, time * 5), wide: snap(time, 0.07, 1) > 0 ? 1 : -1 };
      });
      w.x = from + dir * room;
      yield* land(w);
      yield* tell(w, 'lagKlaar', 2.4);
    },
  };

  // ---------- the friend ----------
  const isInside = (w) => w.x > 40 && w.x < width() - 40;
  // The street is wider than the screen, see js/wereld.js: nobody starts something where you do not look
  function isSeen(w) {
    const view = window.Wereld?.view();
    return !view || (w.x > view.left + 40 && w.x < view.right - 40);
  }

  function* watch(b, w) {
    const { dir } = b;
    const speed = b.speed * 1.9;
    let time = 0;
    let quiet = 0; // seconds that he has been talking
    let isWalking = !isInside(b);
    while (w.act && !w.isFree && !b.isLast) {
      const dt = yield;
      time += dt;
      const goal = clamp(w.x, 60, width() - 60);
      const away = Math.abs(goal - b.x);
      if (quiet > 0) {
        quiet -= dt;
        if (quiet <= 0) w.isAnswered = true;
      }
      if (away > 260) isWalking = true;
      if (away < 150 || quiet > 0) isWalking = false;
      if (away > 1) b.dir = Math.sign(goal - b.x);
      if (isWalking) {
        stride(b, speed, dt);
      } else {
        b.pose = { ...Avatar.move(b.person.avatar, 'idle', time / 2.6) };
        if (w.lift > 100) b.pose.head = -20; // looks up at him
      }
      if (w.news && quiet <= 0 && isInside(b) && w.talk <= 0) {
        talk(b, choose(FRIEND_SAYS, w.news), 2.6);
        w.news = null;
        quiet = 2.6;
      }
    }

    // Afterwards. He is his best friend, so it mostly ends with a high five
    if (b.isLast && w.act) {
      let side = b.x < w.x ? -1 : 1;
      if (!isInside({ x: w.x + side * 84 })) side = -side;
      yield* walkTo(b, w.x + side * 84, speed);
      b.dir = -side;
      w.dir = side;
      talk(b, choose(FRIEND_SAYS, 'klaar'), 2.8);
      yield* idle(b, 2.9);
      talk(w, choose(SAYS, 'antwoord'), 2.3);
      yield* idle(b, 2.4);
      if (Math.random() < 0.7) yield* during(0.8, (t) => {
        const up = Math.sin(Math.min(1, t * 1.25) * Math.PI);
        b.lift = w.lift = up * 26;
        b.pose = { rightArm: -128 * up, leftArm: 20 * up, leftLeg: 20 * up, head: -6 * up };
        w.order = b.pose;
      });
      b.lift = w.lift = 0;
      w.order = null;
      w.isFree = true;
    }

    // And he cleans up
    for (const el of building.querySelectorAll('.crooked')) {
      if (!el.classList.contains('crooked')) continue; // somebody else was first
      const box = place(el);
      yield* walkTo(b, clamp((box.left + box.right) / 2, 60, width() - 60), speed);
      talk(b, choose(FRIEND_SAYS, 'recht'), 2.4);
      yield* during(1, (t) => { b.pose = { rightArm: 160 * smooth(Math.min(1, t * 2)), leftArm: -160 * smooth(Math.min(1, t * 2)), head: -10 }; });
      el.classList.remove('crooked');
      yield* during(0.7, (t) => { b.pose = { rightArm: 160 * (1 - t), leftArm: -160 * (1 - t) }; });
      yield* idle(b, 0.7);
    }
    b.dir = dir;
  }

  // A friend on the street comes to look as soon as there is something to see
  function join(b) {
    const w = walkers.find((one) => one.friends && one.act && !one.isFree && !one.friends.includes(b));
    if (!w) return;
    if (!w.isWatched) { // not today: at most a remark while he walks on
      if (!w.news || w.talk > 0 || !isInside(b)) return;
      w.news = null;
      if (Math.random() < 0.6) say(b, choose(FRIEND_SAYS, 'voorbij'), 2.6);
      return;
    }
    w.friends.push(b);
    begin(b, watch(b, w));
    b.scene = w.scene;
  }

  // ---------- not too much at the same time ----------
  // Everybody who starts something by himself asks hasRoom first: at most MOST scenes on the street, not next to each other,
  // and a moment of rest in between. Who was asked in the console does not have to. A scene is a number, the same one for
  // everybody who is in it: who begins while somebody else is moving belongs to him
  const APART = 420; // pixels
  const REST = [7000, 3500]; // milliseconds after a scene has started, and after one is over
  let scene = 0; // of the one who moves now
  let scenes = 0;
  let quietUntil = 0;
  const busy = () => walkers.filter((one) => one.act && !one.isPlayer);
  const rest = (time) => { quietUntil = Math.max(quietUntil, performance.now() + time); };
  function hasRoom(w) {
    if (performance.now() < quietUntil || others?.isStage()) return false;
    const actors = busy();
    if (new Set(actors.map((one) => one.scene)).size >= (width() > 1100 ? 2 : 1)) return false;
    return actors.every((one) => Math.abs(one.x - w.x) > APART);
  }

  // ---------- start and stop ----------
  function begin(w, act) {
    w.scene = scene;
    if (!w.isPlayer) rest(REST[0]);
    Object.assign(w, { act, lift: 0, scale: 1, wall: null, floor: null, poke: null, room: null, wait: 0, jump: 0, wave: 0, talk: 0, visits: false, isLast: false });
    w.pose = Avatar.move(w.person.avatar, 'idle', 0);
  }

  function* breaking(w, kind) {
    const { dir } = w;
    yield* GLITCHES[kind](w);
    unlock('sloper');
    // The friend has the last word
    const friend = w.friends[0];
    if (friend) {
      friend.isLast = true;
      for (let time = 0; time < 22 && !w.isFree; time += yield) w.pose = w.order || Avatar.move(w.person.avatar, 'idle', time / 2.6);
    }
    w.isFree = true;
    w.dir = dir;
  }

  function start(w, { kind, isWatched = Math.random() < WATCHED }) {
    Object.assign(w, { friends: [], news: null, order: null, isFree: false, isAnswered: false, isCalled: false, isWatched });
    begin(w, breaking(w, kind));
    w.plan = null;
    // Not on the street? He hears it, and comes
    const friends = own.filter(isFriend);
    w.isCalled = isWatched && friends.length > 0;
    if (w.isCalled && !walkers.some((other) => isFriend(other.person))) {
      add(pick(friends), w.x < width() / 2 ? 'left' : 'right').catch(() => {}); // he was on his way already
    }
  }

  const kinds = Object.keys(GLITCHES);
  let wanted = null; // asked for in the console
  function plan(w, { kind, isWatched, isAsked } = {}) {
    const chosen = kind || window.Afwisseling.choose(kinds, { group: 'sloper' });
    if (!chosen) return;
    w.plan = { kind: chosen, isWatched, isAsked, x: width() * between(0.22, 0.78) };
    w.visits = false;
  }

  // mieles.sloop('muur', true): with his friend. false: without. Nothing: you will see
  window.mieles.sloop = (kind, isWatched) => {
    unlock('console');
    if (kind && !kinds.includes(kind)) return kinds.join(', ');
    if (isCalm) return '🧘';
    const w = walkers.find((one) => isBreaker(one.person) && one.going !== 'in');
    if (w) {
      if (!w.act) plan(w, { kind, isWatched, isAsked: true });
    } else {
      wanted = { kind, isWatched, isAsked: true };
      const person = own.find(isBreaker) || { avatar: window.Figuren?.avatar('mieles') || Avatar.load(), name: 'Mielesgames', lines: BREAKER_LINES };
      add(person, 'left').catch(() => {}); // he was on his way already
    }
    return '🔨';
  };

  // The play button, in js/speler.js
  const speler = window.Speler?.({ home, road, door, walkers, add, say, size, begin, clamp, pick, shake });

  // More friends, in js/vrienden.js
  const others = window.Vrienden?.({ home, building, road, walkers, own, add, say, size, isCalm, begin, during, idle, walkTo, walking, land, snap, hold, shake, isInside, isSeen, clamp, mix, pick, width, speler, hasRoom, isEmpty: () => !busy().length });

  return {
    // The lines for this person, or nothing
    lines: (person) => (isBreaker(person) ? BREAKER_LINES : isFriend(person) ? FRIEND_LINES : others?.lines(person)),
    // Somebody new on the street
    meet(w) {
      others?.meet(w);
      if (!isBreaker(w.person) || (!wanted && Math.random() > CHANCE)) return;
      plan(w, wanted || {});
      wanted = null;
    },
    // Every frame. True: this file moves him now
    move(w, dt) {
      scene = w.act ? w.scene : ++scenes;
      if (others?.isBusy(w)) w.plan = null;
      if (!w.act && w.plan && isBreaker(w.person) && w.going === 'walk' && w.wait <= 0 && (w.x - w.plan.x) * w.dir >= 0 && isInside(w) && isSeen(w) && (w.plan.isAsked || hasRoom(w))) start(w, w.plan);
      if (!w.act && isFriend(w.person) && w.going === 'walk' && w.wait <= 0) join(w);
      others?.move(w);
      if (!w.act) return false;
      if (w.act.next(dt).done) {
        Object.assign(w, { act: null, pose: null, lift: 0, scale: 1, wall: null, floor: null, poke: null, room: null });
        if (!w.isPlayer) rest(REST[1]);
      }
      return true;
    },
  };
};
