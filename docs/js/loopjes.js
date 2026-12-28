// The way somebody walks (chosen in the fitting room) does something on the street of the homepage. A ninja sprints, rubber
// bounces over people, and skipping and yawning are contagious. For everybody who walks past, also in the lands next to the
// homepage. js/home.js loads this and calls move() every frame for somebody who has no act.
//
// It only changes: w.boost (times his speed), w.lift (how high) and w.walkAs (walks like that for a while).
// In the console: mieles.loopje('ninja').
window.Loopjes = function ({ walkers, add, say, pick, isCalm, isQuiet }) {
  const { unlock } = window.Eggs;
  const between = (a, b) => a + Math.random() * (b - a);
  const walkOf = (w) => w.person.avatar.moves?.walk || 'gewoon';
  const isFree = (w) => !w.act && !w.away && !w.isPlayer && w.going === 'walk' && w.wait <= 0;
  const passing = (w, far) => walkers.find((one) => one !== w && isFree(one) && Math.abs(one.x - w.x) < far && !w.touched.has(one));

  // rest: seconds between two times. lasts: how long. during: from 0 to 1. Without lasts it happens to somebody he passes
  const PERKS = {
    ninja: { rest: [2, 5], lasts: 0.9, during: (w, t) => { w.boost = 1 + 2.6 * Math.sin(t * Math.PI); } },
    paard: { rest: [3, 6], lasts: 1.2, during: (w, t) => { w.boost = 1 + 1.5 * Math.sin(t * Math.PI); w.lift = Math.max(0, Math.sin(t * Math.PI * 3)) * 34; }, line: ['Hihihihi!', 'Neeeeigh!'], chance: 0.4 },
    sluipen: { rest: [2, 5], lasts: 1.3, during: (w, t) => { w.boost = t < 0.8 ? 0.05 : 1; }, line: ['(Sst.)', '(Shh.)'], chance: 0.35 },
    moonwalk: { rest: [3, 6], lasts: 1.4, during: (w, t) => { w.boost = 1 + 2 * Math.sin(t * Math.PI); }, line: ['♪', '♪'], chance: 0.6 },
    rubber: { rest: [1.5, 4], lasts: 1, during: (w, t) => { w.lift = 118 * 4 * t * (1 - t); w.boost = 1.9; }, line: ['Boing.', 'Boing.'], chance: 0.35 },
    huppel: { touch: 90, hit(w, other) { infect(other, 'huppel', 5); if (Math.random() < 0.6) reply(other, 'huppel', 2); } },
    zombie: { touch: 80, hit(w, other) { say(w, ['*gaaaap*', '*yaaaawn*'], 1.6); infect(other, 'zombie', 5); setTimeout(() => { if (isFree(other)) reply(other, 'zombie', 2); }, 900); } },
    stoer: { touch: 110, hit(w, other) { other.dir = Math.sign(w.x - other.x) || 1; other.wait = 1.8; if (Math.random() < 0.4) reply(other, 'stoer', 1.8); } }, // most of them only look
  };
  // What the other one says: first what you did not hear for a while
  const REPLIES = {
    stoer: [
      ['Wauw.', 'Wow.'], ['Hoe loopt hij zó?', 'How does he walk like THAT?'], ['Die heeft geoefend.', 'That took practice.'], ['Zijn benen hebben er zin in.', 'His legs are up for it.'],
      ['Ik hoor er muziek bij.', 'I can hear the music.'], ['Dat ga ik thuis ook proberen.', 'I am going to try that at home.'], ['Niet kijken. Niet kijken. Ik kijk.', 'Do not look. Do not look. I am looking.'],
      ['Is de stoep van hem?', 'Does he own the pavement?'], ['Ik loop ineens heel saai.', 'Suddenly my walk is very boring.'], ['Zo liep mijn opa ook. Per ongeluk.', 'My grandpa walked like that. By accident.'],
    ],
    huppel: [
      ['Waarom huppel ik?', 'Why am I skipping?'], ['Hup hup hup!', 'Hop hop hop!'], ['O nee. Dit is leuk.', 'Oh no. This is fun.'], ['Mijn benen doen dit. Niet ik.', 'My legs are doing this. Not me.'],
      ['Hoe zet je dit uit?', 'How do I turn this off?'], ['Ik was op weg naar iets serieus.', 'I was on my way to something serious.'],
    ],
    zombie: [
      ['*gaap*', '*yawn*'], ['Nog... vijf... minuten...', 'Five... more... minutes...'], ['Ik was net nog wakker.', 'I was awake a moment ago.'], ['Is het al bedtijd?', 'Is it bedtime yet?'], ['Koffie. Waar is koffie.', 'Coffee. Where is coffee.'],
    ],
  };
  function reply(w, kind, seconds) {
    const at = window.Afwisseling ? window.Afwisseling.choose(REPLIES[kind].map((_, i) => i), { group: `loopje ${kind}`, must: true }) : REPLIES[kind].indexOf(pick(REPLIES[kind]));
    say(w, REPLIES[kind][at], seconds);
  }
  // Not for somebody who walks in a special way himself
  function infect(w, id, seconds) {
    if (walkOf(w) !== 'gewoon') return;
    w.walkAs = id;
    w.walkTime = seconds;
  }

  function move(w, dt) {
    if (w.isPlayer || isCalm) return;
    w.touched ??= new Set();
    w.boost = 1;
    if (w.walkAs && (w.walkTime -= dt) <= 0) w.walkAs = null;
    if (w.walkAs) w.boost = Avatar.MOVES.walk.find((one) => one.id === w.walkAs).speed || 1;
    const perk = PERKS[walkOf(w)];
    if (!perk) return;
    if (w.perkTime > 0) { // busy. Also when somebody clicks on him in the air: then he lands first
      w.perkTime -= dt;
      const t = Math.min(1, 1 - w.perkTime / perk.lasts);
      if (t >= 1) w.lift = 0;
      else perk.during(w, t);
      return;
    }
    if (!isFree(w)) return;
    if (perk.touch) {
      const other = passing(w, perk.touch);
      if (!other) return;
      w.touched.add(other); // once is enough
      perk.hit(w, other);
      return;
    }
    w.perkRest ??= between(0.5, 2);
    if ((w.perkRest -= dt) > 0) return;
    w.perkRest = between(...perk.rest);
    w.perkTime = perk.lasts;
    if (perk.line && w.talk <= 0 && isQuiet(w) && Math.random() < perk.chance) say(w, perk.line, 1);
  }

  window.mieles.loopje = (kind) => {
    unlock('console');
    if (!PERKS[kind]) return Object.keys(PERKS).join(', ');
    if (isCalm) return '🧘';
    window.Wereld?.center();
    const avatar = Avatar.random();
    avatar.moves = { ...avatar.moves, walk: kind };
    add({ avatar, lines: [['Zo loop ik nou eenmaal.', 'This is just how I walk.']], isPlain: true }, 'left').catch(() => {});
    return '👟';
  };

  return { move };
};
