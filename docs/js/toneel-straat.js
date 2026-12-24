// Scenes for things that get another life on the street: the sandwich that nobody took (rots in js/toneel.js), and the blanket
// of Sans (js/sans.js), on him or next to him.
window.Toneel.add({
  art: {
    'schimmel-boterham': '<svg viewBox="0 -26 90 76"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="#9aa35a" d="M18 6h28q-4 6 2 11H18z"/><path fill="#c9c46a" d="M14 17h34q-4 5 0 9H22z"/><path fill="#8b9a55" d="M18 26h30q-2 6 6 10H18z"/><path fill="#d9ddc4" d="M3 36h84L74 48H16z"/></g><g fill="#5fae6c"><circle cx="24" cy="6" r="6"/><circle cx="33" cy="3" r="5"/><circle cx="41" cy="7" r="4"/><circle cx="20" cy="30" r="5"/><circle cx="46" cy="32" r="5"/><circle cx="66" cy="38" r="4"/></g><g fill="#b9e0bd"><circle cx="24" cy="5" r="2"/><circle cx="34" cy="2" r="2"/><circle cx="46" cy="31" r="2"/></g><g fill="none" stroke="#8fcf7a" stroke-width="3" stroke-linecap="round"><path class="stank" d="M22-6q-6-5 0-9t0-9"/><path class="stank" d="M38-6q-6-5 0-9t0-9"/></g></svg>',
    'schimmel-ogen': '<svg viewBox="0 -26 90 76"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="#6f9a4d" d="M10 36C4 14 18 0 34 0s28 14 24 36z"/><path fill="#d9ddc4" d="M3 36h84L74 48H16z"/></g><g fill="#5fae6c"><circle cx="16" cy="22" r="6"/><circle cx="50" cy="16" r="6"/><circle cx="34" cy="5" r="5"/><circle cx="66" cy="38" r="4"/></g><circle cx="27" cy="18" r="6" fill="#fff"/><circle cx="42" cy="18" r="6" fill="#fff"/><circle cx="28" cy="19" r="2.5" fill="#1d1336"/><circle cx="43" cy="19" r="2.5" fill="#1d1336"/><path fill="none" stroke="#1d1336" stroke-width="3" stroke-linecap="round" d="M29 28q6 4 12 0"/><g fill="none" stroke="#8fcf7a" stroke-width="3" stroke-linecap="round"><path class="stank" d="M22-8q-6-4 0-8t0-8"/><path class="stank" d="M44-8q-6-4 0-8t0-8"/></g></svg>',
    'sans-deken': '<svg viewBox="0 0 120 44"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="#a33a4a" d="M4 40Q8 20 28 22 40 4 60 14q22-10 32 8 20-2 24 18z"/></g><path fill="none" stroke="#e9b44c" stroke-width="5" d="M30 24q4 8 0 14M60 16q-6 12 2 22M90 23q-4 8 2 15M12 33q48-14 96 0"/></svg>',
    'straat-vlag': '<svg viewBox="0 0 40 60"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path fill="none" d="M8 4v54"/><path fill="#fff" d="M8 6h28l-6 9 6 9H8z"/></g></svg>',
  },
  things: {
    schimmel: { art: 'schimmel-boterham', size: 66, name: ['een groene boterham', 'a green sandwich'], rots: 'schimmel-leeft' },
    'schimmel-leeft': { art: 'schimmel-ogen', size: 70, name: ['een boterham met ogen', 'a sandwich with eyes'] },
    'sans-deken': { art: 'sans-deken', size: 130, name: ['een deken', 'a blanket'], isLight: true },
  },
  scenes: {
    'schimmel-ruiken': {
      sees: 'schimmel',
      play: [
        { who: 0, pose: { head: -12 }, for: 0.4 }, [0, '*snuf* Wat ruik ik?', '*sniff* What is that smell?', 1.6],
        { who: 0, pose: { body: 30, head: 12 }, for: 0.6 }, { wait: 0.6 },
        { who: 0, jump: 50, walk: -45, for: 0.5 }, [0, 'JAKKES! Hij is groen!', 'YUCK! It is green!', 1.6, { pose: { rightArm: -150, leftArm: 20 }, for: 0.2 }],
        [0, [['Een minuut! Hij lag er één minuut!', 'One minute! It was there for one minute!'], ['Dit was kaas. Hoop ik.', 'This was cheese. I hope.'], ['Nu met extra groente.', 'Now with extra greens.']], 2.2], { who: 0, rest: true },
      ],
    },
    'schimmel-seconden': {
      sees: 'schimmel',
      play: [
        [0, 'Ooh. Een boterham!', 'Ooh. A sandwich!', 1.4], { who: 0, pose: { body: 34, rightArm: -58 }, for: 0.5 },
        [0, 'Vijfsecondenregel.', 'Five-second rule.', 1.5], { prop: 'it', to: { on: 'hand' }, for: 0.4 }, { who: 0, pose: { rightArm: -110 }, for: 0.4 }, { wait: 0.9 },
        { who: 0, tremble: 1 }, [0, 'Het waren er meer dan vijf.', 'It was more than five.', 1.9], { who: 0, tremble: 0 },
        { who: 0, pose: { rightArm: -92, head: -14, body: -8 }, for: 0.3 }, [0, 'Groenbak. Hij is al groen.', 'Compost bin. It is dressed for it.', 2],
        { prop: 'it', to: { dx: 240, up: 300 }, for: 0.8, spin: 720, fade: 0 }, { prop: 'it', gone: true }, { who: 0, rest: true }, [0, 'Handen wassen. Nu.', 'Washing my hands. Now.', 1.6],
      ],
    },
    'schimmel-vlag': {
      sees: 'schimmel',
      play: [
        [0, 'Afzetten, dit gebied.', 'Seal off this area.', 1.6], { prop: 'v', art: 'straat-vlag', size: 34, on: 'hand', who: 0 }, { who: 0, pose: { rightArm: -80 }, for: 0.4 },
        { prop: 'v', to: { dx: 40 }, for: 0.5, arc: 40 }, { who: 0, rest: true }, [0, 'Hierbij is het een natuurgebied.', 'I hereby declare it a nature reserve.', 2.2],
        { who: 0, pose: { rightArm: 160 }, for: 0.4 }, { wait: 1 }, { who: 0, rest: true }, [0, 'Niet voeren.', 'Do not feed it.', 1.4],
      ],
    },
    'schimmel-henk': {
      sees: 'schimmel-leeft',
      play: [
        [0, 'Er kijkt iemand naar mij.', 'Somebody is looking at me.', 1.7], { who: 0, do: 'idle rondkijken', for: 1.2 }, { who: 0, pose: { body: 28, head: 12 }, for: 0.5 },
        [0, 'O. Hoi. Jij was toch lunch?', 'Oh. Hi. Were you not lunch?', 1.9], { prop: 'it', scale: 1.15, for: 0.25 }, { prop: 'it', scale: 1, for: 0.25 },
        [0, [['Ik noem je Henk.', 'I will call you Hank.'], ['Jij heet vanaf nu Bram. Van boterham.', 'Your name is Sandy now. From sandwich.']], 1.8], { who: 0, rest: true },
        { who: 0, pose: { rightArm: 145 }, for: 0.3 }, [0, 'Niet te laat naar bed!', 'Do not stay up too late!', 1.7], { who: 0, rest: true },
      ],
    },
    'schimmel-staren': {
      sees: 'schimmel-leeft',
      play: [
        { who: 0, pose: { body: 22, head: 10 }, for: 0.5 }, [0, 'Knipper eens?', 'Can you blink?', 1.3], { wait: 1.6 },
        { prop: 'it', scale: 1.2, for: 0.12 }, { prop: 'it', scale: 1, for: 0.2 }, { who: 0, jump: 80, walk: -60, for: 0.6 }, { shake: true },
        [0, 'HIJ LEEFT!', 'IT IS ALIVE!', 1.4, { do: 'win juichen', for: 1.4 }], [0, 'En ik wilde daar een hap van.', 'And I wanted a bite of that.', 2], { who: 0, rest: true },
      ],
    },

    // ---------- Sans is asleep, under a blanket ----------
    'sans-ingestopt': {
      sees: 'sans-ingestopt',
      near: 140,
      play: [
        [0, 'Aww. Iemand heeft hem ingestopt.', 'Aww. Somebody tucked him in.', 2.1], { who: 0, pose: { rightArm: -150, leftArm: 150, head: 10 }, for: 0.4 }, { wait: 0.6 },
        { sans: ['lekker warm.', 'nice and warm.'], for: 1.8 }, { who: 0, rest: true }, [0, 'Hij praat in zijn slaap.', 'He talks in his sleep.', 1.9],
      ],
    },
    'sans-ssst': {
      sees: 'sans-ingestopt',
      near: 140,
      play: [
        { who: 0, pose: { rightArm: -140, head: 10 }, for: 0.4 }, [0, 'Ssst. Hij slaapt.', 'Shh. He is asleep.', 1.7], [0, 'Jij ook. Zachtjes scrollen.', 'You too. Scroll quietly.', 2],
        { who: 0, rest: true }, { who: 0, walk: 90, speed: 0.6, as: 'ninja' }, { wait: 0.3 }, { shake: true }, { who: 0, jump: 40, for: 0.5 }, [0, 'OEPS! Sorry! SORRY!', 'OOPS! Sorry! SORRY!', 1.5], { sans: ['ik ben wakker. al jaren.', 'i am awake. have been for years.'], for: 2.2 },
      ],
    },
    'sans-ook-koud': {
      sees: 'sans-ingestopt',
      near: 140,
      play: [
        { who: 0, tremble: 1 }, [0, 'Brrr. Mag ik er ook onder?', 'Brrr. Is there room for me?', 1.9], { sans: ['nee.', 'no.'], for: 1.3 },
        { who: 0, tremble: 0 }, [0, 'Eerlijk is eerlijk.', 'Fair enough.', 1.5],
      ],
    },
    'sans-botten': {
      sees: 'sans-ingestopt',
      near: 140,
      play: [
        { who: 0, pose: { body: 16, head: 10 }, for: 0.4 }, [0, 'Kan een skelet het koud hebben?', 'Can a skeleton be cold?', 2], { sans: ['het tocht tussen mijn ribben.', 'there is a draught between my ribs.'], for: 2.3 },
        { who: 0, rest: true }, [0, 'Daar had ik niet aan gedacht.', 'I had not thought of that.', 1.9],
      ],
    },

    // ---------- the poster of the thief who got away: js/boef.js ----------
    'opsporing-buurman': {
      sees: 'opsporing',
      play: [
        { who: 0, pose: { body: 14, head: 8 }, for: 0.4 }, [0, 'Die ken ik! Dat is mijn buurman!', 'I know him! That is my neighbour!', 2.1], { wait: 0.7 },
        [0, 'Nee. Mijn buurman heeft een nek.', 'No. My neighbour has a neck.', 1.9], { who: 0, rest: true },
      ],
    },
    'opsporing-koekjes': {
      sees: 'opsporing',
      play: [
        [0, 'Hoeveel koekjes?!', 'How many biscuits?!', 1.5, { do: 'win juichen', for: 1.3 }], { who: 0, do: 'idle rondkijken', for: 1.4 },
        [0, 'Heb jij hem gezien?', 'Have you seen him?', 1.6], [0, 'Jij krijgt tien procent. De kruimels.', 'You get ten percent. The crumbs.', 2.2], { who: 0, rest: true },
      ],
    },
    'opsporing-foto': {
      sees: 'opsporing',
      play: [
        { who: 0, pose: { head: -8, rightArm: -150 }, for: 0.4 }, [0, [['Streng, maar goed belicht.', 'Stern, but well lit.'], ['Mijn paspoortfoto is erger.', 'My passport photo is worse.'], ['Ik wil ook een poster. Waarvoor? Verzin iets.', 'I want a poster too. What for? Make something up.']], 2.3], { who: 0, rest: true },
      ],
    },

    // ---------- and when it fell off ----------
    'sans-deken-terug': {
      sees: 'sans-deken',
      play: [
        [0, 'Hé. Er is een deken gevallen.', 'Hey. A blanket fell down.', 1.8], { who: 0, pose: { body: 38, rightArm: -58, leftArm: -50 }, for: 0.5 }, { prop: 'it', to: { on: 'hand' }, for: 0.4 }, { who: 0, pose: { rightArm: -95 }, for: 0.4 },
        [0, 'Die is vast van hem.', 'That must be his.', 1.5], { prop: 'it', gone: true }, { sans: 'blanket' }, { who: 0, rest: true }, { wait: 0.8 }, { sans: ['dank je. ik lag er goed bij.', 'thanks. i was comfortable anyway.'], for: 2.2 },
      ],
    },
    'sans-deken-cape': {
      sees: 'sans-deken',
      play: [
        [0, 'Gratis cape!', 'Free cape!', 1.3], { who: 0, pose: { body: 38, rightArm: -58 }, for: 0.4 }, { prop: 'it', to: { on: 'head', up: -40 }, for: 0.5 }, { who: 0, pose: { rightArm: -170, leftArm: 30 }, for: 0.3 },
        { who: 0, jump: 70, for: 0.7, pose: { rightArm: -170, leftArm: 30 } }, [0, 'Dekenman redt de dag!', 'Blanket Boy saves the day!', 1.8], { wait: 0.6 },
        [0, 'Hij kriebelt.', 'It itches.', 1.3], { prop: 'it', to: { dx: 70 }, for: 0.5, ease: 'fall' }, { who: 0, rest: true }, [0, 'Dekenman is met pensioen.', 'Blanket Boy has retired.', 1.8], { prop: 'it', leave: 'sans-deken' },
      ],
    },
  },
});
