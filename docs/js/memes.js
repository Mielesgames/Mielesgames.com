// Memesgames: Max and Tomsom taped it over the sign of the homepage, see js/stunts.js. Since then it is a setting in the
// language menu. js/eggs.js loads this file on every page once somebody has seen it happen.
window.Memes ||= (function () {
  const { read, write, both } = window.Eggs;
  const ON = 'memes';
  const FOUND = 'memes-gevonden';
  const NAME = 'Mielesgames';
  const isOn = () => read(ON, false) === true;
  let button = null;

  // The sign on the building, and the name in the header of every page
  function places() {
    const name = document.querySelector('.header-name');
    if (name && !name.querySelector('.site-name')) {
      const text = [...name.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.nodeValue.trim() === NAME);
      if (text) {
        const span = document.createElement('span');
        span.className = 'site-name';
        span.textContent = NAME;
        text.replaceWith(span);
      }
    }
    return document.querySelectorAll('.sign h1, .header-name .site-name');
  }

  function show() {
    const on = isOn();
    for (const el of places()) {
      if (Boolean(el.querySelector('.stunt-memes')) !== on) el.innerHTML = on ? '<span class="stunt-memes">Memes</span>games' : NAME;
    }
    button?.setAttribute('aria-pressed', on);
  }
  function set(on) {
    write(ON, on);
    show();
  }

  function addButton() {
    const list = document.querySelector('.language-choice');
    if (!list || button) return;
    button = document.createElement('button');
    button.type = 'button';
    button.className = 'memes-switch';
    button.innerHTML = `Memesgames <small class="memes-on">${both(['aan', 'on'])}</small><small class="memes-off">${both(['uit', 'off'])}</small>`;
    button.addEventListener('click', () => set(!isOn()));
    list.after(button);
  }

  if (!document.querySelector('link[href$="css/memes.css"]')) {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = '/css/memes.css';
    document.head.append(style);
  }
  window.addEventListener('storage', (event) => { if (event.key === ON) show(); });
  if (read(FOUND, false)) {
    addButton();
    show();
  }

  return {
    set,
    // The friends have put it on the sign. It stays there
    find() {
      write(FOUND, true);
      addButton();
      set(true);
    },
  };
})();
