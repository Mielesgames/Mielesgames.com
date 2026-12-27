function mark(element, isCurrent) {
  if (isCurrent) element.setAttribute('aria-current', 'true');
  else element.removeAttribute('aria-current');
}

// The row of arcade machines. /games#name starts at the machine with id="name", without a name at the first one
const arcade = document.querySelector('.arcade');
const row = arcade.querySelector('.machines');
const list = arcade.querySelector('.game-list');
const everything = [...row.querySelectorAll('.machine')].map((machine) => ({ machine, link: list.querySelector(`a[href="#${machine.id}"]`) }));
const isBuilding = ({ machine }) => machine.classList.contains('is-building');
const kinds = arcade.querySelectorAll('.game-kinds button');
// The machines of the category you chose, and their names in the list: choose() changes what is in here
const machines = everything.filter((one) => !isBuilding(one)).map((one) => one.machine);
const links = everything.filter((one) => !isBuilding(one)).map((one) => one.link);
const isCalm = matchMedia('(prefers-reduced-motion: reduce)');

let current; // The number of the machine in the middle
let goal; // The number of the machine that the row is moving to
let spring; // The animation frame of that movement
let rest; // The timer that waits until the scrolling stops
let held = false; // A finger or the mouse holds the row
let wheelDirection = 0; // The way a touchpad is scrolling
let isWalking = false; // Player 1 walks past the machines, and the row follows him: js/speelhalspeler.js

const step = () => machines[0].getBoundingClientRect().width;
const inRow = (number) => Math.max(0, Math.min(machines.length - 1, number));

function showCurrent(number) {
  if (current !== undefined) row.dataset.direction = number > current ? 'right' : 'left';
  current = number;
  machines.forEach((machine, i) => {
    mark(machine, i === number);
    mark(links[i], i === number);
    // A click on the buttons of another machine brings it to the middle
    machine.querySelector('.machine-controls').inert = i !== number;
  });
  showName(links[number]);
}

// On a big screen the list scrolls by itself: keep the name of the machine in the middle in sight, with one more around it
function showName(link) {
  if (list.scrollHeight <= list.clientHeight) return;
  const room = link.offsetHeight * 1.5;
  const top = Math.min(link.offsetTop - room, Math.max(list.scrollTop, link.offsetTop + link.offsetHeight + room - list.clientHeight));
  list.scrollTo({ top, behavior: isCalm.matches ? 'instant' : 'smooth' });
}
function fadeList() {
  list.style.setProperty('--above', `${Math.min(48, list.scrollTop)}px`);
  list.style.setProperty('--below', `${Math.min(48, Math.max(0, list.scrollHeight - list.clientHeight - list.scrollTop))}px`);
}
list.addEventListener('scroll', fadeList, { passive: true });

function update() {
  let place = row.scrollLeft / step();
  // Browsers round the scroll position, and the machine in the middle has to be exactly its own size
  if (Math.abs(place - Math.round(place)) * step() < 1) place = Math.round(place);
  machines.forEach((machine, i) => machine.style.setProperty('--distance', (i - place).toFixed(4)));
  arcade.style.setProperty('--walk', `${-row.scrollLeft}px`);

  const [from, to] = [Math.floor, Math.ceil].map((round) => links[inRow(round(place))]);
  const middle = (link) => link.offsetTop + link.offsetHeight / 2;
  list.style.setProperty('--pointer', `${middle(from) + (middle(to) - middle(from)) * (place - Math.floor(place))}px`);

  const nearest = inRow(Math.round(place));
  if (nearest !== current) showCurrent(nearest);
}

// Stops the movement, and leaves the row where it is
function stop() {
  cancelAnimationFrame(spring);
  goal = undefined;
  row.style.scrollSnapType = 'none';
}

function arrive(number) {
  stop();
  row.scrollLeft = number * step();
  row.style.scrollSnapType = '';
  update();
  settleSoon();
}

// Moves the row like it is on a spring. Speed is in pixels per second
function walkTo(number, speed = 0) {
  if (isCalm.matches) return arrive(inRow(number));
  stop();
  goal = inRow(number);
  let position = row.scrollLeft;
  let before = performance.now();

  spring = requestAnimationFrame(function move(now) {
    const end = goal * step();
    for (let time = Math.min(50, now - before); time > 0; time -= 4) {
      const seconds = Math.min(4, time) / 1000;
      speed += (190 * (end - position) - 21 * speed) * seconds;
      position += speed * seconds;
    }
    before = now;
    if (Math.abs(end - position) < 0.5 && Math.abs(speed) < 10) return arrive(goal);
    row.scrollLeft = position;
    spring = requestAnimationFrame(move);
  });
}

function settleSoon(direction) {
  clearTimeout(rest);
  rest = setTimeout(settle, 120, direction);
}

row.addEventListener('scroll', () => {
  update();
  settleSoon(wheelDirection);
});

// After scrolling: to the nearest machine, and its name goes in the address
function settle(direction = 0) {
  wheelDirection = 0;
  if (held || isWalking || goal !== undefined) return;
  const place = row.scrollLeft / step();
  const number = inRow(Math.round(place + direction * 0.35));
  if (Math.abs(place - number) > 0.01) return walkTo(number);
  row.style.scrollSnapType = '';
  if (location.hash !== `#${machines[number].id}` && (location.hash || number > 0)) {
    history.replaceState(null, '', `#${machines[number].id}`);
  }
}

// Swiping on a touchscreen is normal scrolling
row.addEventListener('touchstart', () => {
  held = true;
  if (goal !== undefined) stop();
}, { passive: true });
for (const end of ['touchend', 'touchcancel']) {
  row.addEventListener(end, (event) => {
    held = event.touches.length > 0;
    settleSoon();
  });
}

// Dragging with the mouse
let drag;
row.addEventListener('pointerdown', (event) => {
  drag = undefined;
  if (event.pointerType !== 'mouse' || event.button !== 0 || isWalking) return;
  drag = { x: event.clientX, scroll: row.scrollLeft, time: event.timeStamp, speed: 0, moved: false };
});
row.addEventListener('pointermove', (event) => {
  if (!drag || event.buttons !== 1) return;
  if (!drag.moved) {
    if (Math.abs(event.clientX - drag.x) < 6) return;
    stop();
    held = drag.moved = true;
    drag.x = event.clientX;
    drag.scroll = row.scrollLeft;
    row.setPointerCapture(event.pointerId);
    row.classList.add('dragging');
  }
  const before = row.scrollLeft;
  row.scrollLeft = drag.scroll + drag.x - event.clientX;
  const seconds = Math.max(1, event.timeStamp - drag.time) / 1000;
  drag.speed += ((row.scrollLeft - before) / seconds - drag.speed) * Math.min(1, seconds * 25);
  drag.time = event.timeStamp;
});
row.addEventListener('lostpointercapture', (event) => {
  if (!drag?.moved) return;
  held = false;
  row.classList.remove('dragging');
  const speed = event.timeStamp - drag.time > 80 ? 0 : drag.speed;
  const direction = Math.sign(row.scrollLeft - drag.scroll);
  walkTo(Math.round((row.scrollLeft + speed * 0.2) / step() + direction * 0.25), speed);
});
row.addEventListener('dragstart', (event) => event.preventDefault());

// A click on a machine further away brings it to the middle. A click after dragging does nothing,
// but the Enter key is also a click (with detail 0)
row.addEventListener('click', (event) => {
  if (drag?.moved && event.detail > 0) {
    event.preventDefault();
    return;
  }
  const number = machines.indexOf(event.target.closest('.cabinet')?.parentElement);
  if (number >= 0 && number !== current) walkTo(number);
});

// The scroll wheel. Up and down scrolls the page, but on a big screen there is nothing to scroll: then it moves the row
let lastSmall = -Infinity;
arcade.addEventListener('wheel', (event) => {
  const page = document.documentElement;
  const isSideways = event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY);
  if (event.ctrlKey || (!isSideways && page.scrollHeight > page.clientHeight)) return;
  if (!isSideways && list.contains(event.target) && list.scrollHeight > list.clientHeight) return; // the list itself scrolls
  event.preventDefault();
  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
  // A touchpad sends many small steps, the row follows them. A mouse sends one big step for every click of the wheel
  const isSmall = event.deltaMode === 0 && Math.abs(delta) < 50;
  if (isSmall) lastSmall = event.timeStamp;
  if (event.timeStamp - lastSmall > 300) {
    walkTo((goal ?? current) + Math.sign(delta));
    return;
  }
  stop();
  wheelDirection = Math.sign(delta);
  row.scrollLeft += delta;
  settleSoon(wheelDirection);
}, { passive: false });

// The arrow keys go to the next machine, or to the next screenshot when "What is this?" is open
document.addEventListener('keydown', (event) => {
  const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (!direction || event.altKey || event.ctrlKey || event.metaKey) return;
  const open = document.querySelector('.window:popover-open');
  if (open && !open.matches('.game-info')) return;
  event.preventDefault();
  if (open) open.querySelector(direction < 0 ? '.slide-previous' : '.slide-next').click();
  else walkTo((goal ?? current) + direction);
});

for (const { machine, link } of everything) link.addEventListener('click', (event) => {
  if (event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  walkTo(machines.indexOf(machine));
  row.scrollIntoView({ block: 'nearest', behavior: isCalm.matches ? 'instant' : 'smooth' });
});

// The categories: data-kind of a machine has one or more of them. '' is everything. Nothing there yet? Then the machine that
// is under construction stands there
function choose(kind) {
  const before = machines[goal ?? current];
  let shown = everything.filter((one) => !isBuilding(one) && (!kind || one.machine.dataset.kind.split(' ').includes(kind)));
  if (!shown.length) shown = everything.filter(isBuilding);
  for (const one of everything) {
    one.machine.hidden = one.link.parentElement.hidden = !shown.includes(one);
    mark(one.machine, false);
    mark(one.link, false);
  }
  list.querySelector('li:not(:has(a))').hidden = Boolean(kind);
  machines.splice(0, machines.length, ...shown.map((one) => one.machine));
  links.splice(0, links.length, ...shown.map((one) => one.link));
  for (const button of kinds) button.setAttribute('aria-pressed', button.dataset.kind === kind);
  current = undefined;
  delete row.dataset.direction;
  arrive(Math.max(0, machines.indexOf(before)));
  fadeList();
}
for (const button of kinds) button.addEventListener('click', () => choose(button.dataset.kind));

// Player 1 walks around: then it is a real hall, with machines as big as the people (.is-hal in css/speelhal.css). tall: how high
// the people are, in pixels
function hall(on, tall) {
  const number = goal ?? current;
  arcade.classList.toggle('is-hal', on);
  if (on) arcade.style.setProperty('--mens', `${Math.round(tall)}px`);
  if (number !== undefined) arrive(number);
}
const hallTall = () => Math.max(150, Math.min(480, (innerHeight - 76) * (matchMedia('(pointer: coarse), (max-width: 700px)').matches ? 0.34 : 0.4)));

window.Arcade = {
  machines,
  hall,
  hallTall,
  walk(on) {
    isWalking = on;
    if (on) stop();
    else settleSoon();
  },
};

function fromAddress() {
  const one = everything.find(({ machine }) => `#${machine.id}` === location.hash);
  if (one && !machines.includes(one.machine)) choose(isBuilding(one) ? 'samen' : ''); // it is in another category
  return inRow(machines.indexOf(one?.machine));
}
window.addEventListener('hashchange', () => walkTo(fromAddress()));

// He comes in through the door of the homepage (js/speelhalspeler.js): the hall is there right away
try {
  if (sessionStorage.getItem('mieles-loopt') === 'binnen' && !isCalm.matches) hall(true, hallTall());
} catch {
  // No storage
}
arrive(fromAddress());
// The images of the machines further away load when the page is ready, so they are there when you get to them
window.addEventListener('load', () => {
  for (const image of row.querySelectorAll('.machine-screen img')) {
    if (image.offsetWidth) image.loading = 'eager'; // Not the ones in the other language
  }
});

// Another size of the screen, or other names in the list
const sizes = new ResizeObserver(() => {
  arrive(goal ?? current);
  fadeList();
});
for (const element of [row, ...everything.map((one) => one.link)]) sizes.observe(element);

// "What is this?": screenshots you can swipe. They change by themselves until you touch something
for (const info of document.querySelectorAll('.game-info')) {
  const slides = info.querySelector('.slides');
  const dots = info.querySelector('.slide-dots');
  const count = slides.children.length;
  let timer;

  const current = () => Math.round(slides.scrollLeft / slides.clientWidth);

  function goTo(number) {
    const next = (number + count) % count;
    const isNeighbour = Math.abs(next - current()) === 1;
    slides.scrollTo({ left: next * slides.clientWidth, behavior: isNeighbour && !isCalm.matches ? 'smooth' : 'instant' });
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
    if (!isCalm.matches) timer = setInterval(() => goTo(current() + 1), 5000);
  });
  for (const action of ['pointerdown', 'keydown', 'wheel', 'click']) {
    info.addEventListener(action, () => clearInterval(timer), { passive: true });
  }
}
