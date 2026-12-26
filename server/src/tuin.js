// The garden of Nog Een Wormpje of one member, so it is the same on every device. docs/js/nogeenwormpje.js sends it, and
// checks it again when it comes back. Only numbers and names of things you can buy, nothing somebody else ever sees.
const NUMBERS = ['bank', 'total', 'clicks', 'gold', 'birds', 'compost', 'at'];
const isName = (id) => typeof id === 'string' && /^[a-z]{1,20}\d{0,2}$/.test(id);

export function cleanGarden(input) {
  if (!input || typeof input !== 'object') return null;
  const garden = { owned: {}, bought: [], isCheat: input.isCheat === true };
  for (const key of NUMBERS) {
    if (!Number.isFinite(input[key]) || input[key] < 0) return null;
    garden[key] = input[key];
  }
  garden.at = Math.min(garden.at, Date.now());
  for (const [id, count] of Object.entries(input.owned || {}).slice(0, 40)) if (isName(id) && Number.isSafeInteger(count) && count > 0) garden.owned[id] = count;
  if (Array.isArray(input.bought)) garden.bought = [...new Set(input.bought.filter(isName))].slice(0, 120);
  return garden;
}
