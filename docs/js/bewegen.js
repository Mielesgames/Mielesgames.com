// How long the moves of js/avatar.js take, and how to paint them so the feet stay in the same place. For the fitting room
// (js/avatar-editor.js), the drawing tool (js/tekenen.js) and the gif (js/avatar-gif.js).
//
//   Bewegen.pose(avatar, 'walk', seconds)              the pose, a number of seconds after its start
//   Bewegen.paint(canvas, parts, pose, scale, zoom, middle, ground)
//   Bewegen.after(['idle', 'walk'])                    them one after another: {length, at(seconds): [kind, seconds]}
window.Bewegen = (() => {
  const KINDS = {
    idle: ['Stilstaan', 'Idle'], walk: ['Lopen', 'Walking'], jump: ['Springen', 'Jumping'], fly: ['Vliegen', 'Flying'],
    crouch: ['Bukken', 'Ducking'], slide: ['Glijden', 'Sliding'],
    swim: ['Zwemmen', 'Swimming'], attack: ['Aanvallen', 'Attack'], win: ['Winnen', 'Winning'], death: ['Game over', 'Game over'],
  };
  // Seconds that a move takes, and the seconds after it before it starts again
  const TIMES = { idle: [2.6, 0], walk: [1.1, 0], jump: [0.8, 0.5], fly: [1.2, 0], crouch: [2, 0.5], slide: [1.2, 0.6], swim: [1.7, 0], attack: [0.7, 0.6], win: [1, 0], death: [1.8, 0.7] };
  const FEET = Avatar.HEIGHT - 12; // where the ground is, in avatar units
  const JUMP = 80; // how high, in avatar units

  // A jump goes up here, in a game that is up to the game
  function pose(avatar, kind, seconds) {
    if (kind === 'crouch' || kind === 'slide') { // down, on for a while, and up again. Ducking: first still, and then some steps
      const down = Math.max(0, Math.min(1, seconds / 0.18, (TIMES[kind][0] - seconds) / 0.18));
      return Avatar.move(avatar, kind, down, kind === 'slide' ? seconds : Math.max(0, seconds - 0.7) * 1.4);
    }
    const t = seconds / TIMES[kind][0];
    const p = Avatar.move(avatar, kind, t);
    if (kind === 'jump' && t < 1) p.y = (p.y || 0) - JUMP * 4 * t * (1 - t);
    return p;
  }

  // Zoom makes room for falling over
  function paint(target, parts, p, scale, zoom, middle, ground) {
    const ctx = target.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, target.width, target.height);
    ctx.translate(middle, ground);
    ctx.scale(scale * zoom, scale * zoom);
    ctx.translate(-Avatar.WIDTH / 2, -FEET);
    // Falls to one side: then the middle of the avatar moves to the middle of the picture
    if (p.body) ctx.translate(-Math.sin((p.body * Math.PI) / 180) * 120 * Math.min(1, Math.abs(p.body) / 80), 0);
    if (p.stretch) ctx.translate(-(p.stretch.rightArm - 1) * 48, 0); // room for the long arm
    Avatar.paint(ctx, parts, p);
  }

  // A loop goes round twice: some moves are only the same again after two times. With more than one kind the long ones go once
  function after(kinds) {
    const list = kinds.map((kind) => {
      const [length, rest] = TIMES[kind];
      return [kind, Avatar.LOOPS.includes(kind) ? length * (kinds.length > 1 && length > 1.5 ? 1 : 2) : length + rest];
    });
    const length = list.reduce((sum, [, seconds]) => sum + seconds, 0);
    return {
      length,
      at(seconds) {
        let left = seconds % length;
        for (const [kind, long] of list) {
          if (left < long) return [kind, left];
          left -= long;
        }
        return [list[0][0], 0];
      },
    };
  }

  return { KINDS, TIMES, FEET, pose, paint, after };
})();
