// Scenes for js/toneel.js that fit everything that lies on the street (sees: '*'). They talk to it, and it never answers.
window.Toneel.add({
  art: {
    'grond-paraplu': '<svg viewBox="0 0 100 100"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="none" d="M50 40v48q0 8 8 8t8-8"/><path fill="#d8433b" d="M4 50C6 20 28 8 50 8s44 12 46 42q-8-8-15 0-8-9-15 0-8-9-16 0-8-9-16 0-7-9-15 0-7-8-15 0z"/><path fill="none" d="M50 8V2"/></g></svg>',
    'grond-hoedje': '<svg viewBox="0 0 50 60"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round"><path fill="#c4cd26" d="M25 10l20 46H5z"/><path stroke="#d8433b" stroke-width="6" d="M17 32l14 10M12 46l10 8"/><circle cx="25" cy="8" r="6" fill="#d8433b"/></g></svg>',
    'grond-camera': '<svg viewBox="0 0 60 44"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round"><path fill="#4a4060" d="M3 11h14l4-8h18l4 8h14v30H3z"/><circle cx="30" cy="25" r="10" fill="#9fd4e8"/></g><circle cx="50" cy="17" r="2.5" fill="#d8433b"/></svg>',
    'grond-flits': '<svg viewBox="0 0 80 80"><path fill="#fffbe0" d="M40 0l8 26 24-14-14 24 22 4-22 6 14 22-24-12-8 24-8-24-24 12 14-22L0 40l22-4L8 12l24 14z"/></svg>',
    'grond-dekentje': '<svg viewBox="0 0 90 34"><path fill="#4f7fc4" stroke="#1d1336" stroke-width="4" stroke-linejoin="round" d="M4 31Q8 6 26 8q20-9 38 0 18-2 22 23z"/><path fill="none" stroke="#fff6d8" stroke-width="4" d="M10 22q34-12 70 0"/></svg>',
    'grond-munt': '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="#e9b44c" stroke="#1d1336" stroke-width="4"/><path fill="none" stroke="#8a5a2b" stroke-width="4" d="M20 11v18"/></svg>',
  },
  scenes: {
    'grond-paraplu': {
      sees: '*',
      play: [
        { who: 0, pose: { head: -20 }, for: 0.4 }, [0, 'Straks gaat het regenen.', 'It is going to rain later.', 1.7],
        { prop: 'p', art: 'grond-paraplu', size: 92, on: 'hand', who: 0 }, { who: 0, pose: { rightArm: -80, body: 8 }, for: 0.4 },
        [0, 'Hier, {it}. Kom er maar onder.', 'Here, {it}. Get under this.', 1.9], { wait: 1.6 },
        { pick: [
          [{ prop: 'p', to: { dx: 420, up: 420 }, for: 1.3, spin: 500, fade: 0 }, { prop: 'p', gone: true }, { who: 0, rest: true }, [0, 'Daar gaat onze paraplu.', 'There goes our umbrella.', 1.7]],
          [[0, 'Nee hoor, ik word graag nat.', 'No no, I like getting wet.', 1.8], { who: 0, tremble: 0.7 }, { wait: 1 }, { who: 0, tremble: 0 }, { prop: 'p', gone: true }, { who: 0, rest: true }, [0, 'Het regent helemaal niet.', 'It is not raining at all.', 1.7]],
        ] },
      ],
    },
    'grond-kopen': {
      sees: '*',
      play: [
        [0, 'Wat moet dat kosten, {it}?', 'How much for this, {it}?', 1.8], { wait: 1.1 },
        { prop: 'm', art: 'grond-munt', size: 26, on: 'hand', who: 0 }, { who: 0, pose: { rightArm: -80 }, for: 0.3 }, [0, 'Twee euro.', 'Two euros.', 1.1], { wait: 1.2 },
        [0, 'Oké, drie.', 'Okay, three.', 1.1], { wait: 1.2 }, [0, 'VIJF. Laatste bod.', 'FIVE. Final offer.', 1.4], { wait: 1.4 },
        { prop: 'm', gone: true }, { who: 0, rest: true },
        [0, [['Wat een onderhandelaar.', 'What a negotiator.'], ['Hij zei niks en ik zat al op vijf.', 'It said nothing and I was at five already.'], ['Ik vraag het wel aan de verkoper. Is er een verkoper?', 'I will ask the seller. Is there a seller?']], 2.2],
      ],
    },
    'grond-steen-papier': {
      sees: '*',
      play: [
        [0, 'Steen, papier, schaar!', 'Rock, paper, scissors!', 1.5, { who: 0, tremble: 0.5 }], { who: 0, tremble: 0 }, { who: 0, pose: { rightArm: -85 }, for: 0.2 }, { wait: 0.8 },
        [0, 'Ik heb schaar. Jij hebt... {it}.', 'I have scissors. You have... {it}.', 2.1], { wait: 0.8 },
        { pick: [
          [[0, 'Wint dat van schaar?', 'Does that beat scissors?', 1.5], { wait: 1 }, [0, 'Het staat niet in de regels. Jij wint.', 'It is not in the rules. You win.', 2]],
          [[0, 'GEWONNEN!', 'I WIN!', 1.3, { do: 'win juichen', for: 1.5 }], [0, 'Eindelijk iemand van wie ik win.', 'Finally somebody I can beat.', 1.9]],
          [[0, 'Alweer gelijkspel.', 'Another draw.', 1.5], [0, 'Morgen verder. Zelfde plek.', 'Same time tomorrow. Same place.', 1.8]],
        ] },
        { who: 0, rest: true },
      ],
    },
    'grond-foto': {
      sees: '*',
      play: [
        [0, 'Niet bewegen!', 'Do not move!', 1.2], { prop: 'c', art: 'grond-camera', size: 40, on: 'hand', who: 0 }, { who: 0, pose: { rightArm: -95, body: 14 }, for: 0.4 },
        { wait: 0.6 }, { prop: 'f', art: 'grond-flits', size: 70, on: 'ground', who: 0, dx: 60, up: 90 }, { prop: 'f', fade: 0, for: 0.3 }, { prop: 'f', gone: true },
        [0, [['Prachtig. Niet geknipperd.', 'Beautiful. Did not even blink.'], ['Perfect. Een natuurtalent.', 'Perfect. A natural.']], 1.6],
        { who: 0, walk: -40 }, { who: 0, pose: { rightArm: -95, body: 30 }, for: 0.4 }, [0, 'En nu een gekke!', 'And now a silly one!', 1.4], { wait: 1.2 },
        { prop: 'f', art: 'grond-flits', size: 70, on: 'ground', who: 0, dx: 60, up: 90 }, { prop: 'f', fade: 0, for: 0.3 }, { prop: 'f', gone: true },
        { prop: 'c', gone: true }, { who: 0, rest: true }, [0, [['Precies dezelfde foto.', 'Exactly the same photo.'], ['Mijn duim staat erop. Twee keer.', 'My thumb is in it. Twice.']], 1.9],
      ],
    },
    'grond-de-weg': {
      sees: '*',
      play: [
        [0, 'Pardon, {it}. Weet jij de weg?', 'Excuse me, {it}. Do you know the way?', 2], { wait: 1.4 }, [0, 'Aha.', 'Aha.', 0.9], { wait: 0.9 }, [0, 'En dan links?', 'And then left?', 1.2], { wait: 1.3 },
        { who: 0, turn: true }, { who: 0, walk: 130 }, { who: 0, do: 'idle rondkijken', for: 1.2 }, { who: 0, turn: true }, { who: 0, walk: 130 },
        [0, [['Dat was niet links.', 'That was not left.'], ['Je komt hier zelf ook niet vandaan, hè?', 'You are not from here either, are you?'], ['Dank je. Ik ben er al.', 'Thanks. I am already there.']], 2],
      ],
    },
    'grond-geheim': {
      sees: '*',
      play: [
        { who: 0, do: 'idle rondkijken', for: 1.2 }, [0, 'Kun jij een geheim bewaren?', 'Can you keep a secret?', 1.7], { who: 0, pose: { body: 34, head: 10 }, for: 0.5 },
        [0, 'Psst psst psst.', 'Psst psst psst.', 1.6], { wait: 0.4 }, [0, 'Niet doorvertellen!', 'Do not tell anybody!', 1.4], { who: 0, rest: true }, { who: 0, turn: true }, { who: 0, walk: 90 },
        { wait: 0.7 }, { who: 0, turn: true }, { who: 0, walk: 90, speed: 2 },
        [0, [['Je hebt het al verteld, hè?', 'You told somebody already, did you not?'], ['Ik was vergeten wat het was. Weet jij het nog?', 'I forgot what it was. Do you remember?'], ['Nu jij.', 'Now you.']], 2.1],
      ],
    },
    'grond-tillen': {
      sees: '*',
      play: [
        [0, 'Dames en heren: {it}.', 'Ladies and gentlemen: {it}.', 1.9], { who: 0, pose: { body: 30, rightArm: -62, leftArm: -62 }, for: 0.5 }, { prop: 'it', to: { on: 'hand' }, for: 0.4 },
        { who: 0, tremble: 1 }, [0, 'HNNNNNG!', 'HNNNNNG!', 1.2], { who: 0, pose: { rightArm: -165, leftArm: -165 }, for: 0.9 }, { wait: 0.8 },
        { who: 0, tremble: 0 }, [0, 'WERELDRECORD!', 'WORLD RECORD!', 1.3], { who: 0, pose: { body: 25, rightArm: -60, leftArm: -60 }, for: 0.5 }, { prop: 'it', to: { dx: 90 }, for: 0.3 }, { shake: true }, { who: 0, rest: true },
        [0, [['Het woog eigenlijk niks.', 'It actually weighed nothing.'], ['Au. Mijn rug. Au.', 'Ow. My back. Ow.'], ['Niemand keek, hè?', 'Nobody was watching, were they?']], 1.8],
      ],
    },
    'grond-verstoppertje': {
      sees: '*',
      play: [
        [0, 'Ik tel. Jij verstopt je.', 'I count. You hide.', 1.6], { who: 0, turn: true }, { who: 0, pose: { rightArm: -140, leftArm: -140, head: 14 }, for: 0.3 },
        [0, 'Drie... twee...', 'Three... two...', 1.7], [0, 'Anderhalf...', 'One and a half...', 1.3], [0, 'IK KOM!', 'HERE I COME!', 1], { who: 0, rest: true }, { who: 0, turn: true }, { wait: 0.5 },
        { pick: [
          [[0, 'Gevonden.', 'Found you.', 1.1], [0, 'Je moet wel van je plek komen.', 'You do have to leave your spot.', 1.9]],
          [{ who: 0, do: 'idle rondkijken', for: 1.4 }, [0, 'Waar is hij nou?', 'Now where did it go?', 1.5], { wait: 0.8 }, [0, 'Goed verstopt, zeg.', 'What a hiding place.', 1.6]],
          [[0, 'Achter {it} kijk ik als laatste.', 'I will look behind {it} last.', 2]],
        ] },
      ],
    },
    'grond-mop': {
      sees: '*',
      mix: { mop: [['Het is groen en het springt. Een sprinkhaan!', 'It is green and it jumps. A grasshopper!'], ['Wat is bruin en plakkerig? Een stokje!', 'What is brown and sticky? A stick!'], ['Ik ken een mop over een lift. Hij gaat niet op.', 'I know a joke about a lift. It has its ups and downs.']] },
      play: [
        [0, 'Ik heb een mop voor je.', 'I have a joke for you.', 1.5], [0, '{mop}', '{mop}', 2.8], { wait: 1.5 },
        [0, [['Moeilijke zaal.', 'Tough crowd.'], ['Hij lacht vanbinnen.', 'It is laughing on the inside.'], ['Neem gerust de tijd.', 'Take your time.']], 1.7],
        { who: 0, do: 'win juichen', for: 1.2 }, [0, 'Ik vond hem goed.', 'I liked it.', 1.4],
      ],
    },
    'grond-dansje': {
      sees: '*',
      play: [
        { who: 0, pose: { body: 35, rightArm: -60 }, for: 0.5 }, [0, 'Mag ik deze dans?', 'May I have this dance?', 1.7], { who: 0, do: 'idle dansen', for: 2.2 },
        [0, 'Jij leidt!', 'You lead!', 1.2, { do: 'idle dansen', for: 1.4 }], { wait: 0.5 },
        [0, [['Dat ging mooi gelijk.', 'We were perfectly in sync.'], ['Je stond op mijn tenen. Geeft niet.', 'You stepped on my toes. It is fine.'], ['Iets losser in de heupen.', 'A bit looser in the hips.']], 1.9], { who: 0, rest: true },
      ],
    },
    'grond-jarig': {
      sees: '*',
      play: [
        [0, 'Wacht. Ben jij vandaag jarig?', 'Wait. Is it your birthday today?', 1.8], { wait: 1 }, [0, 'Je ontkent het niet!', 'You are not denying it!', 1.4],
        { prop: 'h', art: 'grond-hoedje', size: 34, on: 'hand', who: 0 }, { who: 0, pose: { body: 20, rightArm: -72 }, for: 0.4 }, { prop: 'h', to: { who: 0, dx: 90, up: 52 }, for: 0.4, arc: 30 }, { who: 0, rest: true },
        [0, '♪ Lang zal {it} leeeeven ♪', '♪ Happy birthday, dear {it} ♪', 2.4, { do: 'win juichen', for: 2.2 }], { wait: 0.6 },
        [0, [['Mijn hoedje moet ik wel terug.', 'I do need the hat back.'], ['Er is geen taart. Sorry.', 'There is no cake. Sorry.']], 1.7], { prop: 'h', to: { who: 0, on: 'head' }, for: 0.4, arc: 50 }, { wait: 1.2 }, { prop: 'h', gone: true },
      ],
    },
    'grond-slaapliedje': {
      sees: '*',
      play: [
        [0, 'Zo laat nog buiten?', 'Still out this late?', 1.5], { prop: 'd', art: 'grond-dekentje', size: 88, on: 'hand', who: 0 }, { who: 0, pose: { body: 26, rightArm: -66 }, for: 0.4 }, { prop: 'd', to: { who: 0, dx: 90 }, for: 0.5, arc: 30 }, { who: 0, rest: true },
        [0, '♪ Slaap, {it}, slaap ♪', '♪ Sleep, {it}, sleep ♪', 2.2], { who: 0, pose: { head: 16, body: 6 }, for: 0.9 }, [0, '♪ Daar buiten loopt een... ♪', '♪ And counting all the... ♪', 1.9], { who: 0, pose: { head: 26, body: 14 }, for: 0.9 }, [0, 'Zzzz.', 'Zzzz.', 1.9],
        { who: 0, jump: 30, for: 0.4 }, { who: 0, rest: true }, [0, [['Ik sliep niet!', 'I was not asleep!'], ['Het werkt. Bij mij.', 'It works. On me.']], 1.5], { prop: 'd', to: { who: 0, on: 'hand' }, for: 0.4 }, { prop: 'd', gone: true },
      ],
    },
  },
});
