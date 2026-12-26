// A button to quit in the middle of a game, back to its own machine in the arcade. Every game has a link with class="back" (or
// id="back") on its title and end screen: when you can see none of those, this button is there.
// The first press asks if you are sure, because in most games you are clicking all the time.
//
//   <script src="js/stoppen.js" data-in="#hud" data-class="hb" data-style="top:62px;left:10px"></script>
//
//   data-in     where the button goes, else in the body    data-class  classes of the game itself, else it is round and dark
//   data-style  the place on the screen
(function () {
  const { in: place, class: looks, style } = document.currentScript.dataset;
  const nl = () => { // read again: some games have a language button
    try { return (localStorage.getItem('language') || navigator.language).startsWith('nl'); } catch { return navigator.language.startsWith('nl'); }
  };
  const button = document.createElement('button');
  button.type = 'button';
  button.hidden = true;
  button.className = `quit ${looks || 'quit-round'}`;
  button.style.cssText = style || '';
  const css = document.createElement('style');
  css.textContent = `
    .quit[hidden] { display: none !important; }
    .quit-round { position: fixed; z-index: 6; box-sizing: border-box; min-width: 44px; height: 44px; padding: 0 12px; border: 2px solid #ffffff55; border-radius: 22px; background: #120b24b3; color: white; font: 700 16px/1 system-ui, sans-serif; cursor: pointer; }
    .quit-round:hover { background: #120b24; }
    .quit.is-sure { width: auto !important; padding: 0 12px !important; border-radius: 12px; background: #b3261e !important; color: white !important; }
    .quit:focus-visible { outline: 3px solid white; outline-offset: 2px; }`;
  document.head.append(css);

  let timer;
  function ask(isSure) {
    clearTimeout(timer);
    button.classList.toggle('is-sure', isSure);
    const word = nl() ? 'Stoppen' : 'Quit';
    button.textContent = isSure ? `${word}?` : '✕';
    button.setAttribute('aria-label', isSure ? `${word}?` : word);
    button.title = word;
    if (isSure) timer = setTimeout(() => ask(false), 3000);
  }
  // The game must not do anything with this press
  for (const type of ['pointerdown', 'mousedown', 'touchstart', 'keydown', 'click']) button.addEventListener(type, (event) => event.stopPropagation());
  button.addEventListener('click', () => {
    if (button.classList.contains('is-sure')) {
      location.href = `/games#${(window.Adres?.path() ?? location.pathname).split('/').pop().replace('.html', '')}`;
      return;
    }
    ask(true);
    button.blur(); // or the space bar of the game presses it again
  });

  document.addEventListener('DOMContentLoaded', () => {
    (document.querySelector(place || 'body')).append(button);
    ask(false);
    const isSeen = (el) => el.getClientRects().length > 0;
    setInterval(() => {
      const isHidden = [...document.querySelectorAll('.back, #back')].some(isSeen);
      if (isHidden === button.hidden) return;
      button.hidden = isHidden;
      ask(false);
    }, 250);
  });
})();
