function mark(element, isCurrent) {
  if (isCurrent) element.setAttribute('aria-current', 'true');
  else element.removeAttribute('aria-current');
}

// The list: /games#name shows the arcade machine with id="name", without a name the first one
const machines = [...document.querySelectorAll('.machine')];

function showGame() {
  const game = machines.find((machine) => `#${machine.id}` === location.hash) ?? machines[0];
  for (const machine of machines) {
    machine.hidden = machine !== game;
  }
  for (const link of document.querySelectorAll('.game-list a')) {
    mark(link, link.hash === `#${game.id}`);
  }
  return game;
}

showGame();
window.addEventListener('hashchange', () => showGame().scrollIntoView({ block: 'nearest' }));

// "What is this?": screenshots you can swipe. They change by themselves until you touch something
for (const info of document.querySelectorAll('.game-info')) {
  const slides = info.querySelector('.slides');
  const dots = info.querySelector('.slide-dots');
  const count = slides.children.length;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timer;

  const current = () => Math.round(slides.scrollLeft / slides.clientWidth);

  function goTo(number) {
    const next = (number + count) % count;
    const isNeighbour = Math.abs(next - current()) === 1;
    slides.scrollTo({ left: next * slides.clientWidth, behavior: isNeighbour && !calm ? 'smooth' : 'instant' });
  }

  function showDots() {
    [...dots.children].forEach((dot, i) => mark(dot, i === current()));
  }

  for (let i = 0; i < count; i++) {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.ariaLabel = `${i + 1} / ${count}`;
    dot.addEventListener('click', () => goTo(i));
    dots.append(dot);
  }

  info.querySelector('.slide-previous').addEventListener('click', () => goTo(current() - 1));
  info.querySelector('.slide-next').addEventListener('click', () => goTo(current() + 1));
  slides.addEventListener('scroll', showDots);

  info.addEventListener('toggle', (event) => {
    clearInterval(timer);
    if (event.newState !== 'open') return;
    slides.scrollTo({ left: 0, behavior: 'instant' });
    showDots();
    if (!calm) timer = setInterval(() => goTo(current() + 1), 5000);
  });
  for (const action of ['pointerdown', 'keydown', 'wheel']) {
    info.addEventListener(action, () => clearInterval(timer), { passive: true });
  }
}
