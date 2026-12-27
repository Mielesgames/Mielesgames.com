// The hand of the lessons on /spel: it draws a circle around what you need, and shows what to do with it: a tap, or a drag from here to
// there. That way you can follow a lesson without reading. What it should point at comes from the coach (spel-eerste.js).
//
//   const hand = Handje({ root, hint, onWindow })     onWindow(): a window opened or closed. hint() gives null, { el } or { rect: [x, y, w, h], from: [x, y], to: [x, y] }, in the window
//   hand.start()   hand.stop()              to is only there when you have to drag
//   hand.now()                              where it points: { x, y, to, el }, or null. For a test
window.Handje = ({ root, hint, onWindow }) => {
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)');
  const layer = document.createElement('div');
  layer.className = 'maker-hand';
  layer.setAttribute('aria-hidden', 'true');
  layer.popover = 'manual'; // so it can lie over an open window too
  layer.innerHTML = '<svg><defs><marker id="hand-tip" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0l10 5-10 5z"/></marker></defs><line marker-end="url(#hand-tip)"/></svg><b></b><i>👆</i>';
  root.append(layer);
  const [line, ring, hand] = ['line', 'b', 'i'].map((one) => layer.querySelector(one));
  let frame = 0;
  let nextLook = 0;
  let found = null;
  let isDown = false;
  let quietUntil = 0;
  let lastWindow = null;
  let lastEl = null;

  // Not in the way while you are doing it yourself
  addEventListener('pointerdown', () => { isDown = true; }, true);
  for (const name of ['pointerup', 'pointercancel']) addEventListener(name, () => { isDown = false; quietUntil = performance.now() + 350; }, true);

  function look() {
    const one = root.hidden ? null : hint();
    if (!one?.el) { lastEl = null; return one; }
    const { el } = one;
    if (el !== lastEl) { lastEl = el; el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    const { left, top, width, height } = el.getBoundingClientRect();
    const [x, y] = [left + width / 2, top + height / 2];
    const there = document.elementFromPoint(x, y);
    if (!width || !(there && (el.contains(there) || there.contains(el)))) return null; // something lies over it, or it is scrolled away
    return { el, rect: [left, top, width, height], from: [x, y] };
  }
  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (now > nextLook) {
      nextLook = now + 100;
      found = look();
      const top = root.querySelector('dialog[open]');
      if (top !== lastWindow) { // over the window that just opened
        lastWindow = top;
        layer.hidePopover();
        layer.showPopover();
        onWindow();
      }
    }
    const isShown = Boolean(found) && !isDown && now > quietUntil;
    layer.style.visibility = isShown ? 'visible' : 'hidden';
    if (!isShown) return;
    const { rect: [x, y, w, h], from, to, el } = found;
    const room = 9;
    Object.assign(ring.style, { left: `${x - room}px`, top: `${y - room}px`, width: `${w + room * 2}px`, height: `${h + room * 2}px` });
    line.style.display = to ? '' : 'none';
    const part = isCalm.matches ? 1 : (now % 2000) / 2000;
    let [px, py] = from;
    if (el) py = y + h - Math.min(8, h / 4); // below the words on the button
    let away = 0;
    if (to) {
      for (const [name, value] of Object.entries({ x1: from[0], y1: from[1], x2: to[0], y2: to[1] })) line.setAttribute(name, value);
      const way = Math.max(0, Math.min(1, (part - 0.2) / 0.55));
      const soft = way * way * (3 - 2 * way);
      px += (to[0] - from[0]) * soft;
      py += (to[1] - from[1]) * soft;
      away = part < 0.12 || part > 0.88 ? 14 : 0;
    } else if (!isCalm.matches) away = 9 + 9 * Math.cos((now / 1000) * Math.PI * 2);
    const isBelow = py + 64 > innerHeight; // no room under it: then from above
    hand.textContent = isBelow ? '👇' : '👆';
    hand.style.transform = `translate(${px}px, ${py}px) translate(-50%, ${isBelow ? `calc(-100% - ${away}px)` : `${away}px`})`;
  }
  return {
    start() { if (!frame) { layer.showPopover(); lastWindow = root.querySelector('dialog[open]'); frame = requestAnimationFrame(draw); } },
    stop() { cancelAnimationFrame(frame); frame = 0; found = null; layer.style.visibility = 'hidden'; if (layer.matches(':popover-open')) layer.hidePopover(); },
    now: () => found && { x: found.from[0], y: found.from[1], to: found.to || null, el: found.el || null },
  };
};
