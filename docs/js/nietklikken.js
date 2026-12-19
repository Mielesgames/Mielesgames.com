// The "do not click" button on /about. It runs away from the pointer, and gives in after a while.

const button = document.querySelector('.do-not-click');
const label = button.querySelector('span');
const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const LINES = [
  ['Niet klikken', 'Do not click'],
  ['Mis.', 'Missed.'],
  ['Ik zei: niet klikken', 'I said: do not click'],
  ['Wat snap je niet aan niet?', 'Which part of not?'],
  ['Ik kan dit de hele dag', 'I can do this all day'],
  ['Heb je geen werk?', 'No work to do?'],
  ['Oké, ik word moe', 'Okay, I am getting tired'],
  ['Pfff…', 'Phew…'],
];
const PATIENCE = 20;
let dodges = 0;
let last = -1000;
let done = false;

const say = (pair) => { label.innerHTML = Eggs.both(pair); };

function dodge() {
  if (done || dodges >= PATIENCE || performance.now() - last < 140) return;
  last = performance.now();
  dodges++;
  say(LINES[Math.min(LINES.length - 1, Math.ceil((dodges / PATIENCE) * (LINES.length - 1)))]);
  if (dodges === PATIENCE) {
    button.style.transform = '';
    say(['Goed, goed. Klik dan.', 'Fine, fine. Click it then.']);
    return;
  }
  // Somewhere else in the panel, and not right next to where it is now
  const room = button.parentElement.getBoundingClientRect();
  const now = button.getBoundingClientRect();
  const [oldX, oldY] = (button.style.translate || '0 0').split(' ').map((v) => parseFloat(v) || 0);
  const home = { x: now.left - oldX, y: now.top - oldY };
  // Stay on the part of the panel that is on the screen, so nobody has to look for it
  const top = Math.max(room.top, 0);
  const bottom = Math.min(room.bottom, innerHeight);
  let x = 0;
  let y = 0;
  for (let i = 0; i < 12; i++) {
    x = room.left + Math.random() * Math.max(0, room.width - now.width);
    y = top + Math.random() * Math.max(0, bottom - top - now.height);
    if (Math.hypot(x - now.left, y - now.top) > 130) break;
  }
  button.style.translate = `${Math.round(x - home.x)}px ${Math.round(y - home.y)}px`;
}

// Not pointerenter: sometimes it lands right under the pointer, and then there is nothing to enter
button.addEventListener('pointermove', (event) => event.pointerType === 'mouse' && dodge());
// It just flew away from under your finger: do not open the link that was behind it
document.addEventListener('click', (event) => {
  if (button.contains(event.target) || performance.now() - last > 400) return;
  event.preventDefault();
  event.stopPropagation();
}, true);
button.addEventListener('click', (event) => {
  // With the keyboard there is nothing to run from, so it only complains a few times
  if (event.detail === 0 && dodges < PATIENCE) {
    dodges = Math.min(PATIENCE, dodges + 5);
    say(dodges >= PATIENCE ? ['Goed, goed. Klik dan.', 'Fine, fine. Click it then.'] : LINES[Math.ceil(dodges / 4)]);
    return;
  }
  if (dodges < PATIENCE) return dodge();
  if (done) return;
  done = true;
  button.style.translate = '';
  button.disabled = true;
  say(['Er gebeurt niks. Dat zei ik toch?', 'Nothing happens. I told you.']);
  Eggs.unlock('eigenwijs');
  setTimeout(() => say(['Oké, één prestatie dan.', 'Okay, one achievement then.']), 2600);
});

if (isCalm) button.style.transition = 'none';
