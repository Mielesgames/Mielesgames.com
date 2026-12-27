// The map of player 1 (js/speler.js): a button at the top of the homepage, with every place he has been. There he can go right
// away, also when he is not on the street yet. It is not there until he has been player 1 once, so that stays a surprise.
//
// A new room of js/binnen.js or js/zee.js: also a line in PLACES. With isSecret nothing on the map says that it is there, until he
// found it. What he found is kept in this browser (key 'plekken').
window.Kaart = function ({ travel, letGo }) {
  const { both, read, write, has, toast } = window.Eggs;
  const KEY = 'plekken';
  const PLACES = [
    { id: 'straat', icon: '🏙️', name: ['De straat', 'The street'] },
    { id: 'bakery', icon: '🍪', name: ['Koekjeswinkel', 'Biscuit shop'] },
    { id: 'garage', icon: '🔧', name: ['Garage', 'Garage'] },
    { id: 'barn', icon: '🐔', name: ['Schuur', 'Barn'] },
    { id: 'wc', icon: '🚽', isSecret: true, name: ['Wc-hokje', 'Toilet cubicle'] },
    { id: 'bureau', icon: '👮', isSecret: true, name: ['Politiebureau', 'Police station'] },
    { id: 'honderd', icon: '🙈', isSecret: true, name: ['Deur 100', 'Door 100'] },
    { id: 'krijt', icon: '🖍️', isSecret: true, name: ['In de tekening', 'Inside the drawing'] },
    { id: 'dak', icon: '🪜', isSecret: true, name: ['Het dak', 'The roof'] },
    { id: 'arena', icon: '🥊', isSecret: true, name: ['De Arena', 'The Arena'] },
    { id: 'cel', icon: '🔒', isSecret: true, name: ['De cel', 'The cell'] },
    { id: 'dek', icon: '⛵', name: ['Het schip', 'The ship'] },
    { id: 'palm', icon: '🥥', name: ['Kokoseiland', 'Coconut Island'] },
    { id: 'ijs', icon: '🐧', name: ['Glijeiland', 'Slippery Island'] },
    { id: 'paddo', icon: '🍄', name: ['Springeiland', 'Bouncy Island'] },
  ];
  let known = read(KEY, []);
  if (!Array.isArray(known)) known = [];
  if (has('speler') && !known.includes('straat')) known = ['straat', ...known]; // he was here before there was a map

  const frame = document.querySelector('.world-frame');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'map-button';
  button.setAttribute('aria-label', 'Kaart / Map');
  button.setAttribute('popovertarget', 'map');
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" shape-rendering="crispEdges"><path fill="#fff3d6" d="M2 4h6v16H2zM16 4h6v16h-6z"/><path fill="#e8c983" d="M8 6h8v16H8z"/><path fill="#3f9b52" d="M4 7h3v4H4zM17 13h4v4h-4z"/><path fill="#d9484a" d="M10 10h2v2h2v2h2v2h-2v-2h-2v-2h-2zM14 10h2v2h-2zM10 14h2v2h-2z"/></svg>';
  const list = document.createElement('div');
  list.className = 'window map';
  list.id = 'map';
  list.popover = 'auto';
  list.setAttribute('aria-labelledby', 'map-title');
  frame.append(button, list);

  function show() {
    button.hidden = !known.length;
    const listed = PLACES.filter(({ id, isSecret }) => !isSecret || known.includes(id));
    const open = PLACES.filter(({ isSecret }) => !isSecret);
    const count = open.filter(({ id }) => known.includes(id)).length;
    const secrets = listed.length - open.length;
    const more = secrets ? [` En ${secrets} ${secrets === 1 ? 'geheime' : 'geheimen'}.`, ` And ${secrets} ${secrets === 1 ? 'secret' : 'secrets'}.`] : ['', ''];
    list.innerHTML = `<div class="window-title"><h2 id="map-title">${both(['Kaart', 'Map'])}</h2><button class="window-close" popovertarget="map" popovertargetaction="hide">${both(['Sluiten', 'Close'])}</button></div>
      <p>${both([`${count} van de ${open.length} plekken gevonden.${more[0]}`, `Found ${count} of the ${open.length} places.${more[1]}`])}</p>
      <div class="map-places">${listed.map(({ id, icon, name, isSecret }) => (known.includes(id)
        ? `<button type="button" data-place="${id}"${isSecret ? ' class="is-secret"' : ''}><span aria-hidden="true">${icon}</span>${both(name)}</button>`
        : `<button type="button" disabled><span aria-hidden="true">❔</span>???</button>`)).join('')}</div>`;
  }
  list.addEventListener('beforetoggle', letGo); // a key that is down stays down otherwise
  list.addEventListener('click', (event) => {
    const { place } = event.target.closest('[data-place]')?.dataset || {};
    if (!place) return;
    list.hidePopover();
    button.blur(); // or space opens the map again, instead of jumping
    travel(place);
  });
  show();

  return {
    // He is there. The first time it goes on the map
    found(id) {
      const place = PLACES.find((one) => one.id === id);
      if (!place || known.includes(id)) return;
      known = [...known, id];
      write(KEY, known);
      show();
      button.classList.remove('is-new');
      void button.offsetWidth; // so it starts again
      button.classList.add('is-new');
      if (id !== 'straat') toast(place.icon, both(place.isSecret ? ['Geheime plek gevonden!', 'Secret place found!'] : ['Nieuw op je kaart!', 'New on your map!']), both(place.name));
    },
  };
};
