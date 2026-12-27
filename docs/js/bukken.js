// Player 1 ducks and slides: on the street (js/speler.js), in the rooms (js/binnen.js) and in the arcade (js/speelhalspeler.js).
// Down while he stands still or crawls: he ducks. Down while he walks: he slides, and after that he ducks until you let go.
// How it looks is chosen in the fitting room: crouch and slide in MOVES of js/avatar.js.
//
//   const low = window.Bukken();
//   const pace = low.step(dt, { down, way, can });   // way: -1, 0 or 1. can: he stands on the floor
//   w.x += pace * SPEED * dt;                        // 1 is walking
//   if (low.amount) w.pose = low.pose(avatar);
window.Bukken = function () {
  const CRAWL = 0.42;
  const FAST = 1.75; // the start of a slide
  const SLOWER = 1.5; // per second
  const DOWN = 0.12; // seconds
  let amount = 0; // from 0, he stands, to 1
  let now = null; // { isSlide, dir, pace }
  let kind = 'crouch';
  let time = 0;
  let steps = 0;
  return {
    get amount() { return amount; },
    get isSliding() { return Boolean(now?.isSlide); },
    get code() { return !now ? 0 : now.isSlide ? 2 : 1; }, // for js/samen.js
    step(dt, { down, way, can }) {
      if (!can) now = null;
      else if (!now && down) {
        now = { isSlide: way !== 0, dir: way, pace: FAST };
        kind = now.isSlide ? 'slide' : 'crouch';
        time = steps = 0;
      } else if (now?.isSlide) {
        now.pace -= SLOWER * dt;
        if (now.pace < 0.45 || way === -now.dir) {
          now = down ? { isSlide: false } : null;
          if (now) kind = 'crouch';
        }
      } else if (now && !down) now = null;
      amount = Math.min(1, Math.max(0, amount + (now ? 1 : -1) * (dt / DOWN)));
      const pace = !now ? way : now.isSlide ? now.dir * now.pace : way * CRAWL;
      time += dt;
      steps += Math.abs(pace) * dt * 3;
      return pace;
    },
    pose: (avatar) => Avatar.move(avatar, kind, amount, kind === 'slide' ? time : steps),
    stop() { now = null; amount = 0; },
  };
};
