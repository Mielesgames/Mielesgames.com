// Is every block of the editor explained somewhere in the lessons of docs/js/spel-cursus.js?
//
//   node scripts/oude-spellen/cursus.mjs
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
globalThis.window = globalThis;
for (const name of ['muziek', 'spel-plaatjes', 'spel-blokken', 'spel-voorbeelden', 'spel-lessen', 'spel-cursus']) (0, eval)(readFileSync(join(here, '..', '..', 'docs', 'js', `${name}.js`), 'utf8'));

const { BLOCKS, GAME } = Blokken;
const told = new Set();
let bad = 0;
const wrong = (text) => { console.log('FOUT', text); bad += 1; };
for (const { id, name, about, make, steps } of Cursus.lessons) {
  const game = make();
  for (const { type } of game.blocks) told.add(type);
  for (const step of steps) {
    for (const type of [step.type, step.to, step.next, ...(step.blocks || []), ...(step.kind === 'route' ? ['path'] : [])]) if (type) { if (BLOCKS[type]) told.add(type); else wrong(`${id}: ${type} is not a block`); }
    if (step.kind === 'set' && !BLOCKS[step.type].set[step.key]) wrong(`${id}: ${step.type} has no ${step.key}`);
    if (step.kind === 'game' && !GAME[step.key]) wrong(`${id}: a game has no ${step.key}`);
    for (const [x, y, w, h] of step.at || []) if (x + w > game.w || y + h > game.h) wrong(`${id}: ${step.type} lights up outside the world`);
    for (const text of [step.text, step.place, step.click]) if (text && (text.length !== 2 || !text[0] || !text[1])) wrong(`${id}: a text is not in two languages`);
  }
  if (name.length + about.length !== 4) wrong(`${id}: name`);
}
for (const type of Object.keys(BLOCKS)) if (!told.has(type)) wrong(`${type} is in no lesson`);
if (!bad) console.log('OK  ', `${Cursus.lessons.length} lessons, ${told.size} blocks`);
process.exitCode = bad ? 1 : 0;
