// Things that fall, tumble and bump into each other, for spel-motor.js. It knows nothing about blocks or the screen.
//
//   const body = Botsen.body({ x, y, pts or r, weight, grip, bounce });   pts: a convex shape, clockwise on the screen
//     or parts: a list of convex shapes that are one thing, like a line that somebody drew
//   Botsen.step(bodies, fixed, { gravity, drag, memory, onHit });         1/60 of a second
//
// A body is plain data: cx, cy, a (its middle and angle), vx, vy, va (how fast), im and ii (one divided by how heavy it is and by
// how hard it turns). Something that never moves has 0 for those. memory is a Map that stays between the steps, so a tower stands
// still. The method is the one of Box2D: a step in four small ones, and every contact pushes until nothing goes into each other.
window.Botsen = (() => {
  const SMALL = 4;
  const H = 1 / 60 / SMALL;
  const SLOP = 0.01; // this deep is fine, or things would shake
  const FASTEST = 45;
  const soft = (hertz) => {
    const omega = 2 * Math.PI * hertz;
    const a1 = 20 + H * omega;
    const a2 = H * omega * a1;
    return { rate: omega / a1, mass: a2 / (1 + a2), less: 1 / (1 + a2) };
  };
  const MOVING = soft(30);
  const FIXED = soft(60);

  // ---------- shapes ----------
  const rect = (w, h) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  function middleOf(pts) {
    let [area, x, y] = [0, 0, 0];
    pts.forEach(([ax, ay], i) => {
      const [bx, by] = pts[(i + 1) % pts.length];
      const part = ax * by - bx * ay;
      area += part / 2;
      x += ((ax + bx) * part) / 6;
      y += ((ay + by) * part) / 6;
    });
    return { area, x: x / area, y: y / area };
  }
  function body({ x, y, r = 0, pts = null, parts = null, weight = 1, grip = 0.6, bounce = 0, isFixed = false, more = {} }) {
    const one = { cx: x, cy: y, a: 0, vx: 0, vy: 0, va: 0, im: 0, ii: 0, r, pts, grip, bounce, ...(parts ? { parts } : {}), ...more };
    if (isFixed) return one;
    if (parts) {
      const all = parts.map((one_) => body({ x: 0, y: 0, pts: one_, weight })); // every part by itself
      const mass_ = all.reduce((sum, { im }) => sum + 1 / im, 0);
      const [mx, my] = ['cx', 'cy'].map((key) => all.reduce((sum, part) => sum + part[key] / part.im, 0) / mass_);
      one.parts = parts.map((list) => list.map(([px, py]) => [px - mx, py - my]));
      one.cx += mx;
      one.cy += my;
      one.im = 1 / mass_;
      one.ii = 1 / all.reduce((sum, part) => sum + 1 / part.ii + ((part.cx - mx) ** 2 + (part.cy - my) ** 2) / part.im, 0);
      return one;
    }
    let mass = Math.PI * r * r * weight;
    let turn = (mass * r * r) / 2;
    if (!r) {
      const at = middleOf(pts);
      one.pts = pts.map(([px, py]) => [px - at.x, py - at.y]);
      one.cx += at.x;
      one.cy += at.y;
      mass = at.area * weight;
      turn = 0;
      one.pts.forEach(([ax, ay], i) => {
        const [bx, by] = one.pts[(i + 1) % pts.length];
        turn += ((ax * by - bx * ay) * (ax * ax + ax * bx + bx * bx + ay * ay + ay * by + by * by)) / 12;
      });
      turn *= weight;
    }
    one.im = 1 / mass;
    one.ii = 1 / turn;
    return one;
  }
  // Where it is now: its corners, and the box around it
  function place(b) {
    if (b.parts) {
      const list = b.parts.map((pts, n) => ({ ...place({ cx: b.cx, cy: b.cy, a: b.a, pts }), b, n }));
      const [x, y] = [Math.min(...list.map((one) => one.x)), Math.min(...list.map((one) => one.y))];
      return { b, list, x, y, w: Math.max(...list.map((one) => one.x + one.w)) - x, h: Math.max(...list.map((one) => one.y + one.h)) - y };
    }
    if (b.r) return { b, r: b.r, x: b.cx - b.r, y: b.cy - b.r, w: b.r * 2, h: b.r * 2 };
    const [cos, sin] = [Math.cos(b.a), Math.sin(b.a)];
    const pts = b.pts.map(([x, y]) => [b.cx + x * cos - y * sin, b.cy + x * sin + y * cos]);
    let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, y] of pts) { left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y); }
    return { b, pts, x: left, y: top, w: right - left, h: bottom - top };
  }
  const normal = ([ax, ay], [bx, by]) => { const long = Math.hypot(bx - ax, by - ay); return [(by - ay) / long, (ax - bx) / long]; };

  // ---------- touching ----------
  // The side of P that is the furthest away from Q
  function furthest(P, Q) {
    let best = { gap: -Infinity, i: 0, n: null };
    for (let i = 0; i < P.length; i += 1) {
      const n = normal(P[i], P[(i + 1) % P.length]);
      let gap = Infinity;
      for (const [x, y] of Q) gap = Math.min(gap, (x - P[i][0]) * n[0] + (y - P[i][1]) * n[1]);
      if (gap > best.gap) best = { gap, i, n };
    }
    return best;
  }
  // Where A and B touch: the direction from A to B, and one or two points with how far they are apart (below 0: into each other)
  function meet(A, B, reach) {
    if (A.r && B.r) {
      const [dx, dy] = [B.b.cx - A.b.cx, B.b.cy - A.b.cy];
      const way = Math.hypot(dx, dy) || 1e-6;
      const gap = way - A.r - B.r;
      if (gap > reach) return null;
      const n = [dx / way, dy / way];
      return { n, points: [{ x: A.b.cx + n[0] * (A.r + gap / 2), y: A.b.cy + n[1] * (A.r + gap / 2), gap, id: 0 }] };
    }
    if (A.r || B.r) {
      const [ball, shape] = A.r ? [A, B] : [B, A];
      const at = [ball.b.cx, ball.b.cy];
      let { gap, i, n } = furthest(shape.pts, [at]);
      if (gap - ball.r > reach) return null;
      const [p, q] = [shape.pts[i], shape.pts[(i + 1) % shape.pts.length]];
      const along = (at[0] - p[0]) * (q[0] - p[0]) + (at[1] - p[1]) * (q[1] - p[1]);
      const corner = gap <= 0 ? null : along < 0 ? p : along > (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 ? q : null;
      if (corner) {
        gap = Math.hypot(at[0] - corner[0], at[1] - corner[1]);
        n = [(at[0] - corner[0]) / gap, (at[1] - corner[1]) / gap];
      }
      gap -= ball.r;
      if (gap > reach) return null;
      const points = [{ x: at[0] - n[0] * (ball.r + gap / 2), y: at[1] - n[1] * (ball.r + gap / 2), gap, id: 0 }];
      return { n: A.r ? [-n[0], -n[1]] : n, points };
    }
    const one = furthest(A.pts, B.pts);
    if (one.gap > reach) return null;
    const two = furthest(B.pts, A.pts);
    if (two.gap > reach) return null;
    const isTurned = two.gap > one.gap + 0.002;
    const { i, n } = isTurned ? two : one;
    const [P, Q] = isTurned ? [B.pts, A.pts] : [A.pts, B.pts];
    const [p1, p2] = [P[i], P[(i + 1) % P.length]];
    let [side, least] = [0, Infinity];
    for (let j = 0; j < Q.length; j += 1) {
      const m = normal(Q[j], Q[(j + 1) % Q.length]);
      const same = m[0] * n[0] + m[1] * n[1];
      if (same < least) [side, least] = [j, same];
    }
    const t = [-n[1], n[0]];
    const on = ([x, y]) => x * t[0] + y * t[1];
    let [from, to] = [Q[side], Q[(side + 1) % Q.length]];
    const [low, high] = [on(p1), on(p2)].sort((a, b) => a - b);
    const cut = ([ax, ay], [bx, by], where) => { const part = (where - on([ax, ay])) / (on([bx, by]) - on([ax, ay])); return [ax + (bx - ax) * part, ay + (by - ay) * part]; };
    const [f, g] = [on(from), on(to)];
    if (Math.max(f, g) < low || Math.min(f, g) > high) return null;
    const [a, b] = [from, to];
    if (f < low) from = cut(a, b, low); else if (f > high) from = cut(a, b, high);
    if (g < low) to = cut(a, b, low); else if (g > high) to = cut(a, b, high);
    const points = [];
    [from, to].forEach(([x, y], end) => {
      const gap = (x - p1[0]) * n[0] + (y - p1[1]) * n[1];
      if (gap <= reach) points.push({ x: x - (n[0] * gap) / 2, y: y - (n[1] * gap) / 2, gap, id: (isTurned ? 64 : 0) + i * 8 + side * 2 + end });
    });
    return points.length ? { n: isTurned ? [-n[0], -n[1]] : n, points } : null;
  }
  const isNear = (a, b, reach) => a.x < b.x + b.w + reach && b.x < a.x + a.w + reach && a.y < b.y + b.h + reach && b.y < a.y + a.h + reach;
  // Is this box (x, y, w, h) in this body? less: a bit smaller, so just touching is not in it
  function isIn(box, b, less = 0.03) {
    const at = place(b);
    if (!isNear(at, box, -less)) return false;
    const [x, y, w, h] = [box.x + less, box.y + less, box.w - less * 2, box.h - less * 2];
    const me = place({ cx: 0, cy: 0, a: 0, pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] });
    return (at.list || [at]).some((one) => isNear(one, me, 0) && Boolean(meet(me, one, 0)));
  }

  // How deep this box is in this body, and the shortest way out for the box: { x, y, deep }, or null. For a body of parts: the deepest one
  function wayOut(box, b, less = 0.03) {
    const at = place(b);
    if (!isNear(at, box, -less)) return null;
    const [x, y, w, h] = [box.x + less, box.y + less, box.w - less * 2, box.h - less * 2];
    const me = { x, y, w, h, pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] };
    let best = null;
    for (const one of at.list || [at]) {
      if (!isNear(one, me, 0)) continue;
      let deep;
      let n; // from the body to the box
      if (one.r) {
        const hit = meet(me, { ...one, b }, 0);
        if (!hit) continue;
        deep = -hit.points[0].gap;
        n = [-hit.n[0], -hit.n[1]];
      } else {
        const [mine, its] = [furthest(me.pts, one.pts), furthest(one.pts, me.pts)];
        if (mine.gap >= 0 || its.gap >= 0) continue;
        [deep, n] = mine.gap > its.gap ? [-mine.gap, [-mine.n[0], -mine.n[1]]] : [-its.gap, its.n];
      }
      if (!best || deep > best.deep) best = { x: n[0] * deep, y: n[1] * deep, deep };
    }
    return best;
  }

  // ---------- one moment ----------
  // drag: how much it slows down by itself, for a game seen from above. onHit(a, b, speed, x, y) is before they bounce
  function step(bodies, fixed, { gravity = 0, drag = 0, memory = new Map(), onHit = null } = {}) {
    const spread = (b) => { const at = place(b); return at.list || [at]; };
    const all = bodies.flatMap(spread).sort((a, b) => a.x - b.x);
    const still = fixed.flatMap(spread);
    const contacts = [];
    const add = (A, B) => {
      if (A.b === B.b) return;
      const reach = Math.min(0.8, (Math.hypot(A.b.vx - B.b.vx, A.b.vy - B.b.vy) + Math.abs(A.b.va) + Math.abs(B.b.va)) / 60) + 0.04;
      if (!isNear(A, B, reach)) return;
      const hit = meet(A, B, reach);
      if (!hit) return;
      const [a, b] = [A.b, B.b];
      const [nx, ny] = hit.n;
      let hardest = 0;
      let where = null;
      for (const { x, y, gap, id } of hit.points) {
        const [ax, ay, bx, by] = [x - a.cx, y - a.cy, x - b.cx, y - b.cy];
        const [an, bn, at, bt] = [ax * ny - ay * nx, bx * ny - by * nx, ax * nx + ay * ny, bx * nx + by * ny];
        const speed = (b.vx - b.va * by - a.vx + a.va * ay) * nx + (b.vy + b.va * bx - a.vy - a.va * ax) * ny;
        const key = `${a.key}.${A.n || 0}|${b.key}.${B.n || 0}|${id}`;
        const [push, rub] = memory.get(key) || [0, 0];
        contacts.push({ a, b, nx, ny, ax, ay, bx, by, gap, key, push, rub, most: 0, speed, isFixed: !a.im || !b.im,
          heavy: 1 / (a.im + b.im + a.ii * an * an + b.ii * bn * bn), heavyRub: 1 / (a.im + b.im + a.ii * at * at + b.ii * bt * bt),
          grip: Math.sqrt(a.grip * b.grip), bounce: Math.max(a.bounce, b.bounce), belt: (b.belt || 0) - (a.belt || 0) });
        if (-speed > hardest && gap + speed / 60 <= 0.01) { hardest = -speed; where = [x, y]; }
      }
      if (hardest > 1.5) onHit?.(a, b, hardest, ...where);
    };
    all.forEach((A, i) => {
      for (let j = i + 1; j < all.length && all[j].x <= A.x + A.w + 0.84; j += 1) add(A, all[j]);
      for (const B of still) add(A, B);
    });

    const from = new Map(bodies.map((b) => [b, [b.cx, b.cy, b.a]]));
    const turned = (x, y, by) => [x - y * by, y + x * by]; // only a little, so without sin and cos
    const pushBy = (c, px, py) => {
      const { a, b } = c;
      a.vx -= px * a.im; a.vy -= py * a.im; a.va -= (c.ax * py - c.ay * px) * a.ii;
      b.vx += px * b.im; b.vy += py * b.im; b.va += (c.bx * py - c.by * px) * b.ii;
    };
    const moved = (b) => { const old = from.get(b); return old ? [b.cx - old[0], b.cy - old[1], b.a - old[2]] : [0, 0, 0]; };
    function solve(isGentle) {
      for (const c of contacts) {
        const { a, b, nx, ny } = c;
        const [mx, my, ma] = moved(a);
        const [ox, oy, oa] = moved(b);
        const [ax, ay] = turned(c.ax, c.ay, ma);
        const [bx, by] = turned(c.bx, c.by, oa);
        const gap = c.gap + (ox + bx - c.bx - mx - ax + c.ax) * nx + (oy + by - c.by - my - ay + c.ay) * ny;
        const { rate, mass, less } = c.isFixed ? FIXED : MOVING;
        let [bias, heavy, let_] = [0, 1, 0];
        if (gap > 0) bias = gap / H;
        else if (!isGentle) [bias, heavy, let_] = [Math.max(rate * Math.min(0, gap + SLOP), -4), mass, less];
        const speed = (b.vx - b.va * c.by - a.vx + a.va * c.ay) * nx + (b.vy + b.va * c.bx - a.vy - a.va * c.ax) * ny;
        const push = Math.max(0, c.push - c.heavy * heavy * (speed + bias) - let_ * c.push);
        const more = push - c.push;
        c.push = push;
        c.most = Math.max(c.most, push);
        pushBy(c, more * nx, more * ny);
        const [tx, ty] = [-ny, nx];
        const along = (b.vx - b.va * c.by - a.vx + a.va * c.ay) * tx + (b.vy + b.va * c.bx - a.vy - a.va * c.ax) * ty + c.belt * tx;
        const rub = Math.max(-c.grip * c.push, Math.min(c.grip * c.push, c.rub - c.heavyRub * along));
        const by_ = rub - c.rub;
        c.rub = rub;
        pushBy(c, by_ * tx, by_ * ty);
      }
    }
    for (let i = 0; i < SMALL; i += 1) {
      for (const b of bodies) {
        if (!b.im) continue;
        if (!b.isHeld) b.vy += gravity * H;
        const slower = Math.max(0, 1 - H * (drag + 0.05));
        b.vx *= slower;
        b.vy *= slower;
        b.va *= Math.max(0, 1 - H * (drag + (b.r ? 1.2 : 0.4)));
        const speed = Math.hypot(b.vx, b.vy);
        if (speed > FASTEST) { b.vx *= FASTEST / speed; b.vy *= FASTEST / speed; }
        b.va = Math.max(-25, Math.min(25, b.va));
      }
      for (const c of contacts) pushBy(c, c.push * c.nx - c.rub * c.ny, c.push * c.ny + c.rub * c.nx);
      solve(false);
      for (const b of bodies) if (b.im) { b.cx += b.vx * H; b.cy += b.vy * H; b.a += b.va * H; }
      solve(true);
    }
    for (const c of contacts) { // the bounce
      if (!c.bounce || c.speed > -2 || !c.most) continue;
      const { a, b, nx, ny } = c;
      const speed = (b.vx - b.va * c.by - a.vx + a.va * c.ay) * nx + (b.vy + b.va * c.bx - a.vy - a.va * c.ax) * ny;
      const push = Math.max(-c.push, -c.heavy * (speed + c.bounce * c.speed));
      pushBy(c, push * nx, push * ny);
    }
    memory.clear();
    for (const c of contacts) if (c.push > 0) memory.set(c.key, [c.push, c.rub]);
  }

  return { rect, body, place, isIn, wayOut, step };
})();
