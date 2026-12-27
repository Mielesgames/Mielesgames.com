// What does docs/js/spel-herstel.js get out of a damaged .mggame? Breaks games in all kinds of ways, always the same ones.
//
//   node scripts/oude-spellen/kapot.mjs
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
globalThis.window = globalThis;
globalThis.Avatar = { drawings: { KINDS: {} } };
for (const name of ['avatar-bestand', 'muziek', 'spel-plaatjes', 'spel-blokken', 'spel-bestand', 'spel-herstel', 'spel-voorbeelden']) (0, eval)(readFileSync(join(here, '..', '..', 'docs', 'js', `${name}.js`), 'utf8'));

let seed = 7;
const random = (max) => { seed = (seed * 16807) % 2147483647; return seed % max; };
let bad = 0;
const check = (name, isGood, more = '') => { console.log(isGood ? 'OK  ' : 'FOUT', name, more); bad += !isGood; };

const games = Voorbeelden.list.map(({ make }) => make());
games[0].songs = [{ ...Muziek.compose('happy', () => 0.3), id: 1, name: 'Lied' }];
games[0].pics = [{ id: 1, name: 'Kat', size: 16, colors: ['#ff8800', '#000000'], frames: ['0.1.'.repeat(64)] }];
const files = await Promise.all(games.map(async (game) => new Uint8Array(await (await SpelBestand.pack(game)).arrayBuffer())));
const rescue = (bytes) => SpelHerstel.open(new Blob([bytes]));
const change = (bytes, work) => { const copy = bytes.slice(); work(copy); return copy; };
const same = (a, b) => JSON.stringify(Blokken.clean(a)) === JSON.stringify(Blokken.clean(b));
const total = games.reduce((sum, { blocks }) => sum + blocks.length, 0);

// Only the outside
for (const [name, work] of Object.entries({ MGGM: (b) => { b[0] = 0; }, version: (b) => { b[4] = 200; }, packed: (b) => { b[5] = 0; }, checksum: (b) => { b[7] ^= 255; } })) {
  const got = await Promise.all(files.map((bytes) => rescue(change(bytes, work))));
  check(`head: ${name}`, got.every((one, i) => one && same(one.game, Blokken.clean(games[i])) && one.isWhole === (name !== 'checksum')));
}
const crlf = files.map((bytes) => new Uint8Array([...bytes.slice(0, 10), ...[...bytes.slice(10)].flatMap((byte) => (byte === 10 ? [13, 10] : [byte]))]));
const back = await Promise.all(crlf.map(rescue));
check('\\n became \\r\\n', back.every((one, i) => one && same(one.game, Blokken.clean(games[i]))));
check('without the first 10 bytes', (await Promise.all(files.map((bytes) => rescue(bytes.slice(10))))).every((one, i) => one?.blocks === games[i].blocks.length));

// A piece of the end is gone
for (const part of [0.95, 0.75, 0.5]) {
  const got = await Promise.all(files.map((bytes) => rescue(bytes.slice(0, Math.floor(bytes.length * part)))));
  const saved = got.reduce((sum, one) => sum + (one?.blocks || 0), 0);
  check(`${part * 100}% of the file`, saved / total > part - 0.35 && got.every((one) => !one?.isWhole), `${Math.round((saved / total) * 100)}% of the blocks`);
}

// One wrong byte somewhere
let saved = 0;
let nothing = 0;
let slowest = 0;
const TIMES = 300;
for (let i = 0; i < TIMES; i += 1) {
  const which = i % files.length;
  const from = performance.now();
  const one = await rescue(change(files[which], (bytes) => { bytes[10 + random(bytes.length - 10)] ^= 1 + random(255); }));
  slowest = Math.max(slowest, performance.now() - from);
  if (one) { saved += one.blocks / games[which].blocks.length; Blokken.clean(one.game); } else nothing += 1;
}
check('one wrong byte', saved / TIMES > 0.4, `${Math.round((saved / TIMES) * 100)}% of the blocks, nothing at all ${nothing} of ${TIMES}, slowest ${Math.round(slowest)} ms`);

// The same, in a file that was saved: that is not compressed
let kept = 0;
let worst = 1;
const loose = await Promise.all(games.map(async (game) => new Uint8Array(await (await SpelBestand.pack(game, true)).arrayBuffer())));
for (let i = 0; i < TIMES; i += 1) {
  const which = i % loose.length;
  const one = await rescue(change(loose[which], (bytes) => { bytes[10 + random(bytes.length - 10)] ^= 1 + random(255); }));
  const part = (one?.blocks || 0) / games[which].blocks.length;
  kept += part;
  worst = Math.min(worst, part);
}
check('one wrong byte in a saved file', kept / TIMES > 0.98 && worst > 0.8, `${(kept / TIMES * 100).toFixed(1)}% of the blocks, worst ${Math.round(worst * 100)}%`);

// Not a game at all
const noise = Uint8Array.from({ length: 20000 }, () => random(256));
check('something else gives nothing', (await rescue(noise)) === null && (await rescue(new Uint8Array(3))) === null && (await rescue(new TextEncoder().encode('hallo'.repeat(99)))) === null);
const newer = new TextEncoder().encode(JSON.stringify({ ...games[0], version: Blokken.VERSION + 1 }));
const file = new Uint8Array(10 + newer.length);
file.set([77, 71, 71, 77, Blokken.VERSION + 1, 0]);
file.set(newer, 10);
check('a newer game is not damaged', (await rescue(file)) === null);
process.exitCode = bad ? 1 : 0;
