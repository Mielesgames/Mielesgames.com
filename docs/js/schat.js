// The treasure hunt on /schat: a map in five pieces. Every piece is an achievement you can get on any day
// (see ACHIEVEMENTS in js/eggs.js). With all five the chest opens.

(function () {
  const { ACHIEVEMENTS, both, has, unlock } = window.Eggs;
  const $ = (id) => document.getElementById(id);
  // The place of each piece on the map, in percent, in the order of the route
  const PIECES = [
    { id: 'verdwaald', x: 14, y: 74 },
    { id: 'kip', x: 32, y: 34 },
    { id: 'theepot', x: 50, y: 66 },
    { id: 'eigenwijs', x: 67, y: 28 },
    { id: 'console', x: 86, y: 60 },
  ];

  let isOpen = false;
  function show() {
    const found = PIECES.filter(({ id }) => has(id));
    $('treasure-map').innerHTML = PIECES.map(({ id, x, y }, i) => `<span class="${has(id) ? 'found' : ''}" style="left: ${x}%; top: ${y}%">${has(id) ? 'X' : i + 1}</span>`).join('');
    $('treasure-list').innerHTML = PIECES.map(({ id }) => {
      const piece = ACHIEVEMENTS.find((a) => a.id === id);
      return `<li class="${has(id) ? 'found' : ''}">${has(id) ? `${piece.icon} ${both(piece.name)}` : both(piece.hint)}</li>`;
    }).join('');
    const isComplete = found.length === PIECES.length;
    $('treasure-count').innerHTML = both(isComplete ? ['De kaart is compleet.', 'The map is complete.'] : [`Je hebt ${found.length} van de ${PIECES.length} stukken van de kaart.`, `You have ${found.length} of the ${PIECES.length} pieces of the map.`]);
    $('treasure-open').hidden = !isComplete || isOpen;
    $('treasure').hidden = !isOpen;
  }

  $('treasure-open').addEventListener('click', () => {
    isOpen = true;
    unlock('schat');
    show();
    $('treasure').focus();
  });
  addEventListener('prestatie', show);
  addEventListener('storage', show);
  show();
})();
