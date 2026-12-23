// Paint: Bartjebro painted the building of the homepage, see the stunt "verf" in js/streken.js. Since then the colour is a
// setting in the language menu, for the header and the windows of every page. js/eggs.js loads this file on every page once
// somebody has seen it happen.
//
// To add a colour: a line in COLOURS. [Dutch, English], the colour of the header, the darker one, and the one of the paint.
window.Verf ||= (function () {
  const { read, write, both } = window.Eggs;
  const COLOURS = {
    paars: [['Paars', 'Purple'], null, null, '#6a4fb0'], // the way it always was
    groen: [['Groen', 'Green'], '#1f4d39', '#183f2e', '#2f9e63'],
    blauw: [['Blauw', 'Blue'], '#1f4468', '#183654', '#2f7fd0'],
    rood: [['Rood', 'Red'], '#692a2a', '#542020', '#c9423a'],
    roze: [['Roze', 'Pink'], '#6b2a55', '#561f43', '#d95aa6'],
  };
  const ON = 'verf';
  const FOUND = 'verf-gevonden';
  const root = document.documentElement;
  const now = () => { const id = read(ON, 'paars'); return Object.hasOwn(COLOURS, id) ? id : 'paars'; };
  let row = null;

  function show() {
    const id = now();
    const [, main, dark, paint] = COLOURS[id];
    if (main) {
      root.dataset.verf = id;
      root.style.setProperty('--purple', main);
      root.style.setProperty('--dark-purple', dark);
      root.style.setProperty('--verf', paint);
    } else {
      delete root.dataset.verf;
      for (const name of ['--purple', '--dark-purple', '--verf']) root.style.removeProperty(name);
    }
    for (const pot of row?.querySelectorAll('button') || []) pot.setAttribute('aria-pressed', pot.dataset.verf === id);
  }
  function set(id) {
    write(ON, id);
    show();
  }

  // A pot of paint, to choose. Also in the stunt
  function pot(id, choose) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'verf-pot';
    button.dataset.verf = id;
    button.style.setProperty('--pot', COLOURS[id][3]);
    button.innerHTML = `<span class="verf-name">${both(COLOURS[id][0])}</span>`;
    button.addEventListener('click', () => choose(id));
    return button;
  }

  function addRow() {
    const list = document.querySelector('.language-choice');
    if (!list || row) return;
    row = document.createElement('div');
    row.className = 'verf-row';
    row.innerHTML = `<b>${both(['Verf', 'Paint'])}</b>`;
    for (const id of Object.keys(COLOURS)) row.append(pot(id, set));
    list.after(row);
  }

  if (!document.querySelector('link[href$="css/verf.css"]')) {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = '/css/verf.css';
    document.head.append(style);
  }
  window.addEventListener('storage', (event) => { if (event.key === ON) show(); });
  if (read(FOUND, false)) {
    addRow();
    show();
  }

  return {
    COLOURS,
    now,
    set,
    pot,
    // Bartjebro has painted it. It stays like that
    find(id) {
      write(FOUND, true);
      addRow();
      set(id);
    },
  };
})();
