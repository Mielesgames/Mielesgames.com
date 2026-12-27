// A .mggame that is damaged: gets out of it what is still there. spel-bestand.js reads a good one, and this is only for after that failed.
//
// The browser gives nothing at all when something in a compressed file is wrong, so there is a small unpacker of our own here
// that goes on. After that every block, wire and song that is still readable is picked out of the text. What comes out goes
// through Blokken.read() like any other file, so it is just as safe. It can be wrong: always tell the visitor.
window.SpelHerstel = (() => {
  const HEAD = 10;
  const MAX_FILE = 1e6;
  const MAX_CONTENT = 4e6;

  // ---------- unpacking (deflate), and never giving up ----------
  const SIZES = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
  const SIZE_BITS = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  const BACKS = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  const BACK_BITS = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  const ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

  function codes(lengths) {
    const count = new Array(16).fill(0);
    for (const length of lengths) count[length] += 1;
    count[0] = 0;
    const from = [0];
    for (let i = 1; i < 16; i += 1) from[i] = from[i - 1] + count[i - 1];
    const symbols = [];
    lengths.forEach((length, symbol) => { if (length) symbols[from[length]++] = symbol; });
    return { count, symbols };
  }

  function unpack(source) {
    const out = [];
    let at = 0; // in bits
    const end = source.length * 8;
    const bits = (many) => {
      let value = 0;
      for (let i = 0; i < many; i += 1, at += 1) {
        if (at >= end) throw new Error('end');
        value |= ((source[at >> 3] >> (at & 7)) & 1) << i;
      }
      return value;
    };
    const symbol = ({ count, symbols }) => {
      let code = 0;
      let first = 0;
      let index = 0;
      for (let length = 1; length < 16; length += 1) {
        code |= bits(1);
        if (code - count[length] < first) return symbols[index + code - first];
        index += count[length];
        first = (first + count[length]) << 1;
        code <<= 1;
      }
      return -1;
    };
    try {
      for (let isLast = 0; !isLast;) {
        isLast = bits(1);
        const kind = bits(2);
        if (kind === 3) break;
        if (kind === 0) {
          at = (at + 7) & ~7;
          const size = bits(16);
          bits(16);
          for (let i = 0; i < size && out.length < MAX_CONTENT; i += 1) out.push(bits(8));
          continue;
        }
        let letters;
        let backs;
        if (kind === 1) {
          letters = codes(Array.from({ length: 288 }, (_, i) => (i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)));
          backs = codes(new Array(30).fill(5));
        } else {
          const [many, manyBacks, manyLengths] = [bits(5) + 257, bits(5) + 1, bits(4) + 4];
          const small = new Array(19).fill(0);
          for (let i = 0; i < manyLengths; i += 1) small[ORDER[i]] = bits(3);
          const table = codes(small);
          const lengths = [];
          while (lengths.length < many + manyBacks) {
            const one = symbol(table);
            if (one < 0) return new Uint8Array(out); // without this table nothing can be read
            if (one < 16) lengths.push(one);
            else {
              const [value, times] = one === 16 ? [lengths.at(-1) || 0, 3 + bits(2)] : [0, one === 17 ? 3 + bits(3) : 11 + bits(7)];
              for (let i = 0; i < times; i += 1) lengths.push(value);
            }
          }
          letters = codes(lengths.slice(0, many));
          backs = codes(lengths.slice(many, many + manyBacks));
        }
        while (out.length < MAX_CONTENT) {
          const one = symbol(letters);
          if (one === 256) break;
          if (one < 0 || one > 285) continue; // nonsense: it often makes sense again a bit further
          if (one < 256) { out.push(one); continue; }
          const size = SIZES[one - 257] + bits(SIZE_BITS[one - 257]);
          const which = symbol(backs);
          if (which < 0 || which > 29) continue;
          const back = BACKS[which] + bits(BACK_BITS[which]);
          for (let i = 0; i < size; i += 1) out.push(out[out.length - back] ?? 63);
        }
      }
    } catch {
      // The end of the file came too early: this is what there was
    }
    return new Uint8Array(out);
  }

  // ---------- picking out what is still good ----------
  const parse = (text) => { try { return JSON.parse(text); } catch { return undefined; } };
  const VALUE = '-?\\d+(?:\\.\\d+)?|true|false|null|"(?:[^"\\\\]|\\\\.)*"|\\[(?:"(?:[^"\\\\]|\\\\.)*",?)*\\]';
  function pairs(text) { // "key":value, one by one
    const found = {};
    for (const [, key, value] of text.matchAll(new RegExp(`"(\\w{1,20})":(${VALUE})(?=[,}])`, 'g'))) {
      const one = parse(value);
      if (one !== undefined && !Object.hasOwn(found, key)) found[key] = one;
    }
    return found;
  }
  function whole(text) { // the {...} that this begins with, or null when it does not end
    let deep = 0;
    let isText = false;
    for (let i = 0; i < text.length; i += 1) {
      const letter = text[i];
      if (isText) {
        if (letter === '\\') i += 1;
        else if (letter === '"') isText = false;
      } else if (letter === '"') isText = true;
      else if (letter === '{' || letter === '[') deep += 1;
      else if ((letter === '}' || letter === ']') && !--deep) return text.slice(0, i + 1);
    }
    return null;
  }

  function pick(text) {
    const starts = [...text.matchAll(/\{"id":/g)].map(({ index }) => index);
    const top = pairs(text.slice(0, starts[0] ?? text.length)); // before the first block or song
    const game = { version: top.version, songs: [], pics: [], blocks: [], wires: [] };
    for (const key of Object.keys(Blokken.GAME)) if (Object.hasOwn(top, key)) game[key] = top[key];
    let lost = 0;
    starts.forEach((start, i) => {
      const piece = text.slice(start, starts[i + 1]);
      const good = parse(whole(piece) ?? '');
      const one = good || pairs(piece);
      if (Object.hasOwn(Blokken.BLOCKS, one.type) && [one.id, one.x, one.y].every(Number.isInteger)) game.blocks.push(one);
      else if (good && ['music', 'effect'].includes(one.kind)) game.songs.push(one);
      else if (good && Array.isArray(one.frames)) game.pics.push(one);
      else { lost += 1; return; }
      if (!good) lost += 1; // a part of it
    });
    const ids = new Set(game.blocks.map(({ id }) => id));
    for (const [, from, to, input] of text.matchAll(/\[(\d{1,9}),(\d{1,9}),"(\w{1,20})"\]/g)) if (ids.has(+from) && ids.has(+to)) game.wires.push([+from, +to, input]);
    // The size is gone: then as big as what is in it, or everything ends up at the edge
    const size = (at, long) => game.blocks.reduce((most, one) => Math.max(most, one[at] + (Number.isInteger(one[long]) ? one[long] : 1)), 1);
    game.w ??= size('x', 'w');
    game.h ??= size('y', 'h');
    return { game, lost };
  }

  // {game, isWhole, blocks, wires, lost}. isWhole: only the outside was damaged, so nothing is missing. Null: there was nothing left,
  // or it is not damaged but too new
  async function open(file) {
    if (file.size > MAX_FILE) return null;
    const bytes = new Uint8Array(await file.arrayBuffer());
    const sum = bytes.length > HEAD ? new DataView(bytes.buffer).getUint32(6) : null;
    const isOurs = [0x4d, 0x47, 0x47, 0x4d].every((byte, i) => bytes[i] === byte);
    const rest = bytes.slice(HEAD);
    const unix = []; // a mail program or an old copier can put a \r before every \n
    rest.forEach((byte, i) => { if (byte !== 13 || rest[i + 1] !== 10) unix.push(byte); });
    const tries = [() => unpack(rest), () => rest, () => unpack(unix), ...(isOurs ? [] : Array.from({ length: 16 }, (_, i) => () => unpack(bytes.slice(i))))]; // the beginning is gone
    let best = null;
    for (const make of tries) {
      const content = make();
      const text = new TextDecoder().decode(content);
      if (!text.includes('"id":')) continue;
      const all = parse(text);
      if (all?.version > Blokken.VERSION) return null;
      const isWhole = Boolean(all) && AvatarBestand.checksum(content) === sum;
      const { game, lost } = all && Array.isArray(all.blocks) ? { game: all, lost: 0 } : pick(text);
      if (!Number.isInteger(game.version) || game.version < 1 || game.version > Blokken.VERSION) game.version = bytes[4] >= 1 && bytes[4] <= Blokken.VERSION ? bytes[4] : Blokken.VERSION;
      let one;
      try { one = Blokken.read(game); } catch { continue; }
      if (one.blocks.length && (!best || isWhole || one.blocks.length > best.blocks)) best = { game: one, isWhole, blocks: one.blocks.length, wires: one.wires.length, lost };
      if (isWhole) break;
    }
    return best;
  }

  return { open };
})();
