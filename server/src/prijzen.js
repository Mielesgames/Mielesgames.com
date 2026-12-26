// The achievements of one member, so they are the same on every device: {got: {id: when}, wis}. docs/js/profiel.js sends them.
// wis is when he started over on /prestaties: what he had before that is gone, also on a device that did not know yet.
const MOST = 200;
const DAY = 86400000;

// A date that can be true, as text. Else null
function when(input) {
  const time = typeof input === 'string' ? Date.parse(input) : NaN;
  return time > Date.UTC(2024, 0) && time < Date.now() + DAY ? new Date(time).toISOString() : null;
}

// Both together. Has he one twice, then the first time counts
export function mergePrizes(old, input) {
  const wis = [when(old?.wis), when(input?.wis)].filter(Boolean).sort().at(-1) || null;
  const got = {};
  for (const list of [old?.got, input?.got]) {
    if (!list || typeof list !== 'object') continue;
    for (const [id, date] of Object.entries(list).slice(0, MOST)) {
      const time = when(date);
      if (!time || !/^[a-z0-9-]{1,30}$/.test(id) || (wis && time <= wis)) continue;
      if (!Object.hasOwn(got, id) || time < got[id]) got[id] = time;
    }
  }
  return { got: Object.fromEntries(Object.entries(got).slice(0, MOST)), wis };
}
