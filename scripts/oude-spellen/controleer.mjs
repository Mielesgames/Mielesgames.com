// Do games from older versions of the site still open, with everything in them?
//
//   node scripts/oude-spellen/controleer.mjs
//
// spel-v1.mggame has every block of version 1, with every setting on something else than its standard, and every input with a wire.
// Never change it. When Blokken.VERSION goes up: put a file made by the site that is online next to it, as spel-v<number>.mggame:
//
//   node scripts/oude-spellen/controleer.mjs maak <folder with the old js> <the new file>
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const [task, oldFolder, target] = process.argv.slice(2);
const js = oldFolder || join(dirname(dirname(here)), 'docs', 'js');
globalThis.window = globalThis;
globalThis.Avatar = { drawings: { KINDS: {} } };
for (const name of ['avatar-bestand', 'muziek', 'spel-plaatjes', 'spel-blokken', 'spel-bestand']) {
  const path = join(js, `${name}.js`);
  if (existsSync(path)) (0, eval)(readFileSync(path, 'utf8'));
}

if (task === 'maak') {
  const other = ({ kind, standard, options, min, max }) => ({ choice: () => Object.keys(options).at(-1), yes: () => !standard, number: () => (standard === max ? min : max), colour: () => '#123456', song: () => 1, pic: () => 1, who: () => -1, text: () => ['Hallo', 'Hello'], steps: () => Object.entries(Blokken.STEPS).map(([does, { set }]) => ({ does, ...all(set) })) })[kind]();
  const all = (set) => Object.fromEntries(Object.entries(set).map(([key, setting]) => [key, other(setting)]));
  const game = { ...all(Blokken.GAME), w: 60, h: 40, blocks: [], wires: [], songs: [] };
  game.pics = [{ id: 1, name: 'Slak', size: 16, colors: ['#7a4b22', '#ffffff'], frames: ['0', '01', '011'], isBack: true }];
  if (window.Muziek) game.songs = [{ ...Muziek.compose('happy', () => 0.3), id: 1, name: 'Lied' }, { ...Muziek.EFFECTS.quack, id: 2, name: 'Kwaak', kind: 'effect' }];
  const types = Object.keys(Blokken.BLOCKS);
  types.forEach((type, i) => {
    const { set, ins = {} } = Blokken.BLOCKS[type];
    game.blocks.push({ ...all(set), id: i + 1, type, x: (i % 15) * 3, y: Math.floor(i / 15) * 3, w: 2, h: 2 });
    for (const input of Object.keys(ins)) game.wires.push([types.indexOf('button') + 1, i + 1, input]);
  });
  writeFileSync(target, Buffer.from(await (await SpelBestand.pack(game)).arrayBuffer()));
  console.log(`${target}: ${game.blocks.length} blocks, ${game.wires.length} wires`);
} else {
  let bad = 0;
  for (const name of readdirSync(here).filter((one) => one.endsWith('.mggame'))) {
    const bytes = readFileSync(join(here, name));
    const content = bytes.subarray(10);
    const raw = JSON.parse(new TextDecoder().decode(bytes[5] ? await AvatarBestand.through(content, new DecompressionStream('deflate-raw')) : content));
    const lost = [];
    // A line in UPGRADES may change something on purpose: then say that here
    const compare = (old, now, where) => {
      if (old && typeof old === 'object') for (const key of Object.keys(old)) compare(old[key], now?.[key], `${where}.${key}`);
      else if (old !== now && where !== '.version') lost.push(`${where}: ${old} -> ${now}`);
    };
    try { compare(raw, await SpelBestand.open(new Blob([bytes])), ''); } catch (problem) { lost.push(`does not open: ${problem.message}`); }
    console.log(lost.length ? 'FOUT' : 'OK  ', name, `${raw.blocks.length} blocks`, lost.length ? `\n  ${lost.join('\n  ')}` : '');
    bad += lost.length;
  }
  process.exitCode = bad ? 1 : 0;
}
