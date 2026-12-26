// The Miebux of one member. docs/js/miebux.js sends them, and has the same merge(). Every device only writes down what it
// earned itself, so two devices that earn at the same time never lose anything:
//
//   devices  {device: {in, out}}      paid  the achievements he got Miebux for
//   days     the days he got a stamp  today {day, n: {device: {reason: how many}}}, for the most you can earn in a day
//   bought   {what he bought in the shop: what he paid for it}
const DAY = 86400000;
const FIRST = 20812; // 25 December 2026, in days since 1970: there were no stamps before that
const MOST = { devices: 200, paid: 200, days: 3000, bought: 500, amount: 1e7 };

const amount = (input) => (Number.isFinite(input) ? Math.min(MOST.amount, Math.max(0, Math.floor(input))) : 0);
const isId = (id) => /^[a-z0-9-]{1,30}$/.test(id);
const entries = (input) => (input && typeof input === 'object' && !Array.isArray(input) ? Object.entries(input).filter(([id]) => isId(id)) : []);
const isDay = (day) => Number.isInteger(day) && day >= FIRST && day <= Math.floor((Date.now() + 14 * 3600000) / DAY); // it is tomorrow already in Kiribati

export function cleanPurse(input) {
  const devices = entries(input?.devices).map(([id, one]) => [id, { in: amount(one?.in), out: amount(one?.out) }]);
  const list = (what, test) => [...new Set(Array.isArray(input?.[what]) ? input[what].filter(test) : [])].slice(0, MOST[what]);
  const today = isDay(input?.today?.day) ? input.today : { day: 0, n: {} };
  return {
    devices: Object.fromEntries(devices.sort((a, b) => b[1].in - a[1].in).slice(0, MOST.devices)),
    paid: list('paid', (id) => typeof id === 'string' && isId(id)).sort(),
    days: list('days', isDay).sort((a, b) => a - b),
    today: { day: today.day, n: Object.fromEntries(entries(today.n).slice(0, MOST.devices).map(([id, reasons]) => [id, Object.fromEntries(entries(reasons).slice(0, 10).map(([reason, n]) => [reason, amount(n)]))])) },
    bought: Object.fromEntries(entries(input?.bought).slice(0, MOST.bought).map(([id, price]) => [id, amount(price)])),
  };
}

const most = (a = {}, b = {}) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((key) => [key, Math.max(a[key] || 0, b[key] || 0)]));
const mostOfAll = (a, b) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((key) => [key, most(a[key], b[key])]));

export function mergePurses(a, b) {
  return cleanPurse({
    devices: mostOfAll(a.devices, b.devices),
    paid: [...a.paid, ...b.paid],
    days: [...a.days, ...b.days],
    today: a.today.day === b.today.day ? { day: a.today.day, n: mostOfAll(a.today.n, b.today.n) } : a.today.day > b.today.day ? a.today : b.today,
    bought: most(a.bought, b.bought),
  });
}
