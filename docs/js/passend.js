// The homepage on a phone: everything from the header to the street fits on the screen. It does that by saying that the screen
// is wider than it is (the viewport), so the browser makes it all smaller and nothing on the street has to know about it.
// With - and + at the bottom you choose something else, and two fingers work too. Loaded in the head, right after the viewport, or you see it jump.
(() => {
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="viewport"]');
  if (!matchMedia('(pointer: coarse)').matches) return;
  const KEY = 'mieles-zoom';
  const STEPS = [0.65, 0.8, 1, 1.25, 1.6]; // 1: it fits exactly
  let step = 2;
  try { const kept = Number(sessionStorage.getItem(KEY) ?? 2); if (STEPS[kept]) step = kept; } catch { /* then it just fits */ }
  let extra = 1; // when it was still a bit too high
  let width = 0;

  const isWide = () => matchMedia('(orientation: landscape)').matches;
  const screenWidth = () => Math[isWide() ? 'max' : 'min'](screen.width, screen.height); // an iPhone does not turn these around
  // How wide the page has to be to be as high as the screen. The numbers are the height of css/home.css, a bit too high
  function fitting() {
    const ratio = root.clientHeight / root.clientWidth;
    let wide = ratio > 0.5 ? 720 / (ratio - 0.41) : Infinity;
    if (wide > 700) wide = ratio > 0.5 ? Math.max(701, 840 / (ratio - 0.26)) : Infinity;
    if (wide > 1000) wide = Math.max(1001, 780 / ratio);
    return Math.max(screenWidth(), wide * extra);
  }
  function apply() {
    const next = Math.round(Math.min(screenWidth() / 0.3, Math.max(320, fitting() / STEPS[step])));
    if (next === width) return;
    width = next;
    meta.content = `width=${width}`;
  }
  apply();

  addEventListener('DOMContentLoaded', () => {
    const box = document.createElement('div');
    box.className = 'world-zoom';
    const button = (by, text, label) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.textContent = text;
      el.setAttribute('aria-label', label);
      el.addEventListener('click', () => zoom(by));
      box.append(el);
      return el;
    };
    const less = button(-1, '−', 'Uitzoomen / Zoom out');
    const more = button(1, '+', 'Inzoomen / Zoom in');
    document.querySelector('.world-frame').append(box);

    function check() {
      const isTall = root.scrollHeight > root.clientHeight + 1;
      if (isTall && step === 2 && extra < 1.3) { extra *= Math.max(1.02, Math.min(1.1, root.scrollHeight / root.clientHeight)); apply(); }
      root.classList.toggle('is-tall', isTall); // you can scroll: the header stays
      less.disabled = !step;
      more.disabled = step === STEPS.length - 1;
    }
    function zoom(by) {
      const next = Math.max(0, Math.min(STEPS.length - 1, step + by));
      if (next === step) return;
      step = next;
      try { sessionStorage.setItem(KEY, step); } catch { /* only now */ }
      apply();
      setTimeout(() => { check(); if (step > 2) scrollTo(0, root.scrollHeight); }, 120); // the street is what you want to see from nearby
    }
    let turned = isWide();
    let timer;
    addEventListener('resize', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (turned !== isWide()) { turned = isWide(); extra = 1; }
        apply();
        check();
      }, 100);
    });
    addEventListener('load', check);
    check();

    // Two fingers: the browser zooms in by itself. Zooming out further than everything is a step here
    let pinch = null;
    const between = ({ touches: [a, b] }) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    const isOut = () => !window.visualViewport || (visualViewport.scale * width) / screenWidth() < 1.05;
    addEventListener('touchstart', (event) => { if (event.touches.length === 2) pinch = { from: between(event), now: 0, isOut: isOut() }; }, { passive: true });
    addEventListener('touchmove', (event) => { if (pinch && event.touches.length === 2) pinch.now = between(event); }, { passive: true });
    addEventListener('touchend', () => {
      if (pinch?.isOut && pinch.now && pinch.now < pinch.from * 0.75) zoom(-1);
      pinch = null;
    }, { passive: true });
  });
})();