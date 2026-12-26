// What somebody on the street of the homepage is like. Which natures there are, and which one an avatar has: NATURES and natureOf in
// js/avatar.js. The scenes that go with them are in js/toneel-karakter.js. Friends with a name have their own acts, so they only
// have a nature when the visitor chose one. In the console: mieles.karakter('gekkie').
window.Karakter = (function () {
  // lines: what he says after a click. speed: how fast he walks. head and body: how he holds himself, in degrees. thief: how
  // much more often he takes something than somebody else
  const LIKE = {
    vrolijk: {
      speed: 1.12, head: -5, thief: 0.4,
      lines: [['Hoi! Hoi hoi! Hoi!', 'Hi! Hi hi! Hi!'], ['Jij klikte precies goed!', 'That was an excellent click!'], ['Alles is leuk vandaag. Zelfs de stoep.', 'Everything is nice today. Even the pavement.'], ['Ik heb zin in straks!', 'I am looking forward to later!'], ['Kijk, een baksteen! En nog een!', 'Look, a brick! And another one!']],
    },
    mopperig: {
      speed: 1.05, head: 9, body: 5, thief: 0.4,
      lines: [['Wat.', 'What.'], ['Was dat nou nodig?', 'Was that really necessary?'], ['Ik was net bijna vrolijk. Bijna.', 'I was almost happy just now. Almost.'], ['Vroeger klikten mensen netter.', 'People used to click more politely.'], ['Prima. PRIMA.', 'Fine. FINE.']],
    },
    verlegen: { speed: 1, thief: 0 },
    slaperig: {
      speed: 0.72, head: 13, body: 4, thief: 0.2,
      lines: [['Nog vijf minuutjes...', 'Five more minutes...'], ['*gaap* Wat zei je? Ik ook.', '*yawn* What did you say? Me too.'], ['Ik loop alleen omdat het bergaf gaat.', 'I only walk because it goes downhill.'], ['Mijn kussen mist mij.', 'My pillow misses me.'], ['Slaapwandelen telt als sport.', 'Sleepwalking counts as sport.']],
    },
    stoer: {
      speed: 0.95, body: -6, head: -3, thief: 0.6,
      lines: [['Handtekening? Eentje dan.', 'Autograph? Just the one.'], ['Ik zweet nooit. Ik glim.', 'I never sweat. I shine.'], ['Ik kan een deur openen. Met één hand.', 'I can open a door. With one hand.'], ['Rustig. Ik ben er.', 'Relax. I am here.'], ['Dat was geen struikelen. Dat was stijl.', 'I did not trip. That was style.']],
    },
    ondeugend: {
      speed: 1.05, head: 4, body: 3, thief: 5,
      lines: [['Ik heb niks gedaan. Nog niet.', 'I did nothing. Not yet.'], ['Je veter is los! Hihi. Je hebt geen veters.', 'Your lace is undone! Hehe. You have no laces.'], ['Kijk daar! ...Niks. Hihi.', 'Look over there! ...Nothing. Hehe.'], ['Heb jij je sleutels nog? Vraag het voor een vriend.', 'Do you still have your keys? Asking for a friend.'], ['Wie, ik?', 'Who, me?']],
    },
    gekkie: {
      speed: 0.95, sway: 7, thief: 0.4,
      lines: [['Is dit de lift naar beneden?', 'Is this the lift going down?'], ['Ik heb een vraag. Het antwoord is ja.', 'I have a question. The answer is yes.'], ['Als het donker is, waar gaat de kleur dan heen?', 'When it is dark, where do the colours go?'], ['Ik kan tot tien tellen. Zeven!', 'I can count to ten. Seven!'], ['Vandaag is mijn verjaardag niet! Hoera!', 'Today is not my birthday! Hooray!'], ['Wie heeft de maan uitgezet? O, hij is op.', 'Who turned off the moon? Oh, it is up.']],
    },
  };

  const isFriend = (person) => Boolean(window.Figuren?.idOf(person.name));
  // Null for a friend who has nothing chosen, and for the ones who have to do something else already
  function of(person) {
    if (!person?.avatar || person.role || person.isPlain) return null;
    if (!person.avatar.nature && (isFriend(person) || person.isSprite)) return null;
    return Avatar.natureOf(person.avatar);
  }
  const like = (person) => LIKE[of(person)] || {};

  if (window.mieles) {
    window.mieles.karakter = (kind) => {
      window.Eggs.unlock('console');
      const scenes = Object.entries(window.Toneel?.scenes || {}).filter(([, one]) => one.nature === kind && !one.sees).map(([name]) => name);
      if (kind === 'verlegen') return window.mieles.introvert?.() ?? '🫣';
      if (!scenes.length) return Object.keys(LIKE).join(', ');
      return window.mieles.voorbij(scenes[Math.floor(Math.random() * scenes.length)]);
    };
  }

  return {
    of,
    speed: (person) => like(person).speed || 1,
    thief: (person) => like(person).thief ?? 1,
    lines: (person) => like(person).lines || null,
    // How he holds himself while he walks or stands
    hold(person, pose, time) {
      const { head = 0, body = 0, sway = 0 } = like(person);
      if (!head && !body && !sway) return null;
      return { ...pose, head: (pose.head || 0) + head + (sway ? Math.sin(time * 1.7) * sway : 0), body: (pose.body || 0) + body };
    },
  };
})();
