// Drawing while you play, in a block 'draw' of a .mggame: the game waits, the block comes into view, and you draw in it with a
// finger or the mouse. js/spel.js opens this when the engine says so (g.draws). What the lines become is in js/spel-motor.js.
//
//   const pen = SpelTeken({ stage, canvas, both, button, sound });
//   pen.open(b, scale, done)      b: the block. done(lines) when it is finished, or done('keep') when nothing changed
//   pen.camera(view, passed)      the view that shows the whole block, while pen.isOn
//   pen.paint(c, view, ratio)     everything else a bit dark, and the lines on top
//   pen.key(event)                Enter and Escape: done, Z: one line back
window.SpelTeken = ({ stage, canvas, both, button, sound }) => {
  const top = () => (innerWidth <= 700 ? 140 : 76); // pixels for the text above, and the buttons below
  const LOW = 104;
  const TEXTS = {
    solid: ['Teken iets om op te lopen.', 'Draw something to walk on.'],
    loose: ['Teken iets. Na Klaar valt het naar beneden.', 'Draw something. After Done it falls down.'],
    bounce: ['Teken een trampoline.', 'Draw a trampoline.'],
    ice: ['Teken een glijbaan van ijs.', 'Draw a slide of ice.'],
    ladder: ['Teken een ladder. Je klimt met omhoog.', 'Draw a ladder. You climb with up.'],
    lava: ['Teken lava. Pas op je tenen!', 'Draw lava. Mind your toes!'],
  };
  let block = null;
  let lines = [];
  let line = null; // the one he draws now
  let pointer = null;
  let isChanged = false;
  let isDry = false; // no ink any more, and that was said
  let done = null;
  let view = null; // what you see now, it slides to the block
  let size = 40;

  const box = document.createElement('div');
  box.className = 'box-draw';
  box.hidden = true;
  const hint = document.createElement('p');
  const bar = document.createElement('div');
  const ink = document.createElement('i');
  ink.className = 'box-ink';
  ink.append(document.createElement('b'));
  const back = button(both('↶ Terug', '↶ Undo'), '', () => undo());
  const wipe = button(both('Wissen', 'Wipe'), '', () => { lines = []; isChanged = true; show(); });
  const ready = button(both('Klaar', 'Done'), 'is-ready', () => close());
  bar.append(ink, back, wipe, ready);
  box.append(hint, bar);
  stage.append(box);

  const used = () => lines.reduce((sum, one) => sum + Motor.longOf(one), 0);
  function show() {
    const left = block.ink ? Math.max(0, 1 - used() / block.ink) : 1;
    ink.hidden = !block.ink;
    ink.firstChild.style.width = `${left * 100}%`;
    ink.classList.toggle('is-low', left < 0.15);
    back.disabled = wipe.disabled = !lines.length;
  }
  function undo() {
    if (line || !lines.length) return;
    lines.pop();
    isChanged = true;
    sound('undo');
    show();
  }
  function open(b, scale, end) {
    block = b;
    lines = b.strokes.map((one) => one.map((point) => [...point]));
    line = pointer = view = null;
    isChanged = false;
    done = end;
    size = scale;
    const often = b.times - b.drawn;
    hint.innerHTML = both(...TEXTS[b.makes]) + (b.times ? both(` Je mag nog ${often} keer.`, ` You can do this ${often} more ${often === 1 ? 'time' : 'times'}.`) : '');
    box.hidden = false;
    show();
  }
  function stop() {
    block = line = pointer = null;
    box.hidden = true;
  }
  function close() {
    if (!block) return;
    const all = isChanged ? lines : 'keep';
    stop();
    done(all);
  }
  function key(event) {
    const { code } = event;
    if (code === 'Escape' || (code === 'Enter' && !box.contains(event.target))) {
      event.preventDefault();
      if (!event.repeat) close();
    } else if (code === 'KeyZ' || code === 'Backspace') {
      event.preventDefault();
      undo();
    }
  }

  // ---------- the finger ----------
  const place = (event) => [event.clientX / view.scale + view.x, event.clientY / view.scale + view.y];
  function add(event) {
    const t = Motor.THICK / 2;
    const keep = (n, low, high) => Math.min(high - t, Math.max(low + t, n));
    const [px, py] = place(event);
    const next = [keep(px, block.x, block.x + block.w), keep(py, block.y, block.y + block.h)];
    const last = line.at(-1);
    if (!last) { line.push(next); return; }
    const way = Math.hypot(next[0] - last[0], next[1] - last[1]);
    if (way < 0.07) return;
    const left = block.ink ? block.ink - used() : Infinity;
    if (left <= 0.02) {
      if (!isDry) sound('bad');
      isDry = true;
      return;
    }
    const part = Math.min(1, left / way);
    line.push([last[0] + (next[0] - last[0]) * part, last[1] + (next[1] - last[1]) * part]);
    show();
  }
  canvas.addEventListener('pointerdown', (event) => {
    if (!block || !view || pointer !== null || event.button > 0) return;
    const [x, y] = place(event);
    const room = 24 / view.scale; // a bit next to it is fine
    if (x < block.x - room || y < block.y - room || x > block.x + block.w + room || y > block.y + block.h + room) return;
    if (block.ink && used() >= block.ink - 0.02) { sound('bad'); return; }
    event.preventDefault();
    pointer = event.pointerId;
    canvas.setPointerCapture(pointer);
    isDry = false;
    line = [];
    lines.push(line);
    isChanged = true;
    add(event);
    show();
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!block || event.pointerId !== pointer) return;
    for (const one of event.getCoalescedEvents?.() || []) add(one);
    add(event);
  });
  for (const end of ['pointerup', 'pointercancel']) {
    canvas.addEventListener(end, (event) => { if (event.pointerId === pointer) pointer = line = null; });
  }

  // ---------- on the screen ----------
  function camera(now, passed) {
    const [wide, high] = [innerWidth, innerHeight - top() - LOW];
    const fits = Math.min((wide - 32) / block.w, (high - 12) / block.h);
    const scale = Math.min(fits, Math.max(size, 46));
    const goal = { scale, x: block.x + block.w / 2 - wide / 2 / scale, y: block.y + block.h / 2 - (top() + high / 2) / scale };
    view ||= { ...now };
    const part = pointer !== null ? 0 : 1 - Math.exp(-passed * 12); // it does not move under your finger
    for (const name of ['scale', 'x', 'y']) view[name] += (goal[name] - view[name]) * part;
    return view;
  }
  function paint(c, { scale, x, y }, ratio) {
    const [left, up, w, h] = [(block.x - x) * scale, (block.y - y) * scale, block.w * scale, block.h * scale];
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.beginPath();
    c.rect(0, 0, innerWidth, innerHeight);
    c.rect(left, up, w, h);
    c.fillStyle = '#120b24a0';
    c.fill('evenodd');
    c.lineWidth = 4;
    c.strokeStyle = '#ffe14d';
    c.strokeRect(left - 2, up - 2, w + 4, h + 4);
    c.setTransform(ratio * scale, 0, 0, ratio * scale, -x * scale * ratio, -y * scale * ratio);
    SpelBeeld.sketch(c, lines, block, 1);
  }

  return { open, stop, camera, paint, key, get isOn() { return Boolean(block); } };
};
