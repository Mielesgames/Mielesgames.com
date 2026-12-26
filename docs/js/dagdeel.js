// The homepage has the same time of day as the visitor: a morning, a day, a sunset, an evening and a night. Loaded in the head, so
// the sky is right before you see it. css/home.css does the colours with html[data-deel], and at night people are tired: js/slaap.js.
//
//   Dagdeel.part()          'ochtend', 'dag', 'schemer', 'avond' or 'nacht'
//   Dagdeel.hour()          the hour of the visitor, or the one that was asked for
//   Dagdeel.isShut('bakery')  a building with opening hours: SHUT
//   the event 'dagdeel' on window: it is another part of the day now
//
// To look at another time: mieles.tijd(12) in the console, mieles.tijd() for the real one, or /?uur=12.
window.Dagdeel = (() => {
  const PARTS = [[7, 'ochtend'], [9, 'dag'], [17, 'schemer'], [19, 'avond'], [23, 'nacht']]; // from this hour
  const SHUT = { bakery: [22, 7] }; // closed from, until
  // What somebody on the street says about it, now and then
  const LINES = {
    ochtend: [['Goedemorgen! Denk ik.', 'Good morning! I think.'], ['Niet praten. Eerst koffie.', 'Do not talk. Coffee first.'], ['De zon is er al. Uitslover.', 'The sun is up already. Show-off.'], ['Ik ben wakker. Mijn benen nog niet.', 'I am awake. My legs are not.']],
    dag: [['Wat is dat gele ding daarboven?', 'What is that yellow thing up there?'], ['Lekker weertje, hè?', 'Nice weather, right?'], ['Overdag zie je pas hoe scheef alles hangt.', 'By day you can see how crooked everything is.'], ['Hoor jij niet op school te zitten? Of op je werk?', 'Should you not be at school? Or at work?']],
    schemer: [['Mooi hè, die lucht. Zelf gekleurd.', 'Pretty sky, right? Coloured it myself.'], ['Bijna etenstijd. Of was dat net?', 'Almost dinner time. Or was that just now?'], ['De zon gaat naar huis. Ik zo ook.', 'The sun is going home. So am I, soon.']],
    avond: [['Gezellig, al die lampjes.', 'Cosy, all those little lights.'], ['Nog één rondje. Dan naar bed.', 'One more round. Then to bed.'], ['Zie je die maan? Die kijkt terug.', 'See that moon? It is looking back.']],
    nacht: [['Waarom ben JIJ nog wakker?', 'Why are YOU still awake?'], ['*gaap* Hoi. *gaap*', '*yawn* Hi. *yawn*'], ['Sst. De straat slaapt.', 'Shh. The street is asleep.'], ['Ik tel schapen. Ik ben er een kwijt.', 'I am counting sheep. I lost one.'], ['Morgen moet ik vroeg op. Vandaag dus.', 'I have to get up early tomorrow. That is today.']],
  };
  let asked = null;
  const given = new URLSearchParams(location.search).get('uur');
  if (given && Number(given) >= 0 && Number(given) < 24) asked = Number(given);

  const hour = () => asked ?? new Date().getHours();
  const part = () => PARTS.filter(([from]) => hour() >= from).pop()?.[1] || 'nacht';
  const isShut = (art) => Boolean(SHUT[art]) && (hour() >= SHUT[art][0] || hour() < SHUT[art][1]);

  let shown = '';
  function show() {
    const now = `${part()} ${Object.keys(SHUT).filter(isShut)}`;
    if (now === shown) return;
    shown = now;
    document.documentElement.dataset.deel = part();
    dispatchEvent(new Event('dagdeel'));
  }
  show();
  setInterval(show, 20000);
  document.addEventListener('visibilitychange', show); // a laptop that was asleep

  addEventListener('DOMContentLoaded', () => {
    if (window.mieles) window.mieles.tijd = (at) => {
      window.Eggs?.unlock('console');
      asked = Number(at) >= 0 && Number(at) < 24 && at !== null && at !== '' ? Math.floor(Number(at)) : null;
      show();
      return `${hour()}:00, ${part()}`;
    };
  });

  return { hour, part, isShut, lines: () => LINES[part()], isNight: () => part() === 'nacht' };
})();
