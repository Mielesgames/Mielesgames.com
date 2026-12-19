// The teapot on /418. It is drawn in blocks of 1 pixel on a canvas of 64 by 48, and css/eggs.css makes it big.

const canvas = document.querySelector('.teapot canvas');
const screen = canvas.getContext('2d');
let ctx = screen;
// The pot is drawn on a canvas of its own and then turned, otherwise you see seams between the rows
const potCanvas = document.createElement('canvas');
potCanvas.width = 64;
potCanvas.height = 40;
const potCtx = potCanvas.getContext('2d');
const says = document.querySelector('.teapot-says');
const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const NO_COFFEE = [
  ['Nee.', 'No.'],
  ['Ik ben een theepot. Het staat er toch?', 'I am a teapot. It says so right there.'],
  ['Koffie is het apparaat hiernaast. Dat is trouwens stuk.', 'Coffee is the machine next door. Which is broken, by the way.'],
  ['Je mag het blijven vragen. Het blijft thee.', 'You can keep asking. It will keep being tea.'],
  ['Ik heb er met mijn deksel over nagedacht. Nee.', 'I have put my lid to it. Still no.'],
  ['Heb je het al eens uit en weer aan gezet?', 'Have you tried turning it off and on again?'],
];
const TEA = [
  ['Eindelijk. Iemand met smaak.', 'Finally. Someone with taste.'],
  ['Nog een kopje? Je hebt toch niks te doen.', 'Another cup? You have nothing to do anyway.'],
  ['Pas op, het is 100 graden. Of 0x64.', 'Careful, it is 100 degrees. Or 0x64.'],
  ['Dit was het laatste zakje. Van de hele site.', 'That was the last tea bag. Of the whole site.'],
];
let coffees = 0;
let teas = 0;
let tilt = 0; // 0: standing, 1: pouring
let pouring = 0; // seconds to go
let cup = 0; // how full, 0 to 1
let shake = 0;
let steam = [];

const block = (x, y, w, h, color) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
};

// [x, y, width] of every row of the pot, seen from the middle
const BODY = [[-7, 0, 14], [-10, 1, 20], [-12, 2, 24], [-13, 3, 26], [-14, 4, 28], [-14, 5, 28], [-15, 6, 30], [-15, 7, 30], [-15, 8, 30], [-15, 9, 30], [-14, 10, 28], [-14, 11, 28], [-13, 12, 26], [-11, 13, 22], [-8, 14, 16]];
const SPOUT = [[-18, 9, 5], [-20, 8, 5], [-21, 7, 4], [-22, 6, 4], [-22, 5, 3], [-23, 4, 3], [-24, 3, 4], [-25, 2, 4]];
const HANDLE = [[14, 3, 5], [18, 4, 3], [20, 5, 2], [21, 6, 2], [21, 7, 2], [21, 8, 2], [20, 9, 2], [18, 10, 3], [13, 11, 6]];

function pot(x, y, now) {
  ctx = potCtx;
  ctx.clearRect(0, 0, 64, 40);
  ctx.save();
  ctx.translate(32, 12);
  for (const [px, py, w] of [...SPOUT, ...HANDLE]) block(px, py, w, 1, '#8a5c00');
  for (const [px, py, w] of BODY) {
    block(px, py, w, 1, '#e0a020');
    block(px + w - 4, py, 4, 1, '#ad7600');
    if (py > 2 && py < 9) block(px + 3, py, 2, 1, '#f6d06a');
  }
  // Lid with a knob, it rattles when the pot is annoyed
  const lid = shake > 0 ? -Math.abs(Math.round(Math.sin(now / 35) * 2)) : 0;
  block(-8, -2 + lid, 16, 2, '#ad7600');
  block(-2, -5 + lid, 4, 3, '#400000');
  // Face
  const blink = now % 3400 < 130;
  block(-7, 5, 2, blink ? 1 : 3, '#1d1336');
  block(1, 5, 2, blink ? 1 : 3, '#1d1336');
  if (shake > 0) {
    block(-8, 3, 3, 1, '#1d1336');
    block(1, 3, 3, 1, '#1d1336');
    block(-5, 10, 5, 1, '#1d1336');
  } else {
    block(-5, 9, 1, 1, '#1d1336');
    block(-4, 10, 3, 1, '#1d1336');
    block(-1, 9, 1, 1, '#1d1336');
  }
  ctx.restore();
  ctx = screen;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(-tilt * 0.5);
  ctx.drawImage(potCanvas, -32, -12);
  ctx.restore();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  pouring = Math.max(0, pouring - dt);
  shake = Math.max(0, shake - dt);
  tilt += ((pouring > 0 ? 1 : 0) - tilt) * Math.min(1, dt * 7);
  const flows = pouring > 0.3 && tilt > 0.8;
  if (flows) cup = Math.min(1, cup + dt * 0.8);
  else if (pouring === 0) cup = Math.max(0, cup - dt * 0.05); // you drink it, of course

  ctx.clearRect(0, 0, 64, 48);
  block(4, 44, 56, 2, '#6b4a1e');
  block(4, 46, 56, 2, '#4a3416');
  // Cup
  block(7, 36, 12, 8, '#f4f1ea');
  block(19, 38, 2, 1, '#f4f1ea');
  block(20, 39, 1, 2, '#f4f1ea');
  block(19, 41, 2, 1, '#f4f1ea');
  const tea = Math.round(cup * 5);
  if (tea) block(8, 41 - tea + 1, 10, tea, '#8a4b14');
  if (flows) block(13, 24, 1, 37 - 24 + (5 - tea), '#a85c1a');

  const wobble = shake > 0 && !isCalm ? Math.round(Math.sin(now / 28)) : 0;
  pot(38 + wobble - tilt * 2, 29 - tilt * 12, now);

  if (!isCalm && Math.random() < dt * 5) steam.push({ x: tilt > 0.3 || cup > 0.2 ? 9 + Math.random() * 7 : 12 + Math.random() * 3, y: cup > 0.2 ? 34 : 30, life: 1.6 });
  steam = steam.filter((s) => (s.life -= dt) > 0);
  for (const s of steam) {
    s.y -= dt * 7;
    ctx.globalAlpha = Math.min(0.5, s.life * 0.4);
    block(s.x + Math.sin(s.y / 2) * 1.5, s.y, 2, 2, 'white');
    ctx.globalAlpha = 1;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

document.getElementById('coffee').addEventListener('click', () => {
  shake = 0.6;
  says.innerHTML = Eggs.both(NO_COFFEE[Math.min(coffees++, NO_COFFEE.length - 1)]);
});
document.getElementById('tea').addEventListener('click', () => {
  if (pouring > 0) return;
  pouring = 1.9;
  cup = 0;
  says.innerHTML = Eggs.both(TEA[Math.min(teas++, TEA.length - 1)]);
});
says.innerHTML = Eggs.both(['Wat mag het zijn?', 'What will it be?']);
