// The file of a sketch: .mgschets. For a drawing that is not finished, see Tekenen.sketches in js/tekenen.js.
// The head is the one of js/avatar-bestand.js, with other letters. After it comes JSON:
//
//   4 bytes  MGSK
//   1 byte   version. Only goes up when an old site can not read the file at all anymore
//   1 byte   1 = the rest is compressed (deflate-raw), 0 = it is not
//   4 bytes  checksum (CRC-32) of the JSON
//   JSON     {body, isPair, isFlipped, moves, boxes: [{part, id, png}]}, or {part, id, png} instead of boxes for one part
window.SchetsBestand = (() => {
  const EXTENSION = '.mgschets';
  const VERSION = 1;
  const MAGIC = [0x4d, 0x47, 0x53, 0x4b]; // MGSK
  const HEAD = 10;
  const MAX_FILE = 2e6;
  const { checksum, through } = AvatarBestand;

  // Only what belongs in a sketch, or null
  function clean(input) {
    const { body, isPair, isFlipped, moves } = input || {};
    const { KINDS, clean: cleanDrawing } = Avatar.drawings;
    const isId = (id) => typeof id === 'string' && /^[0-9a-f]{16}$/.test(id);
    const one = (box) => (Object.hasOwn(KINDS, box?.part) && cleanDrawing({ id: '0'.repeat(16), kind: KINDS[box.part], body, png: box.png }) ? { part: box.part, id: isId(box.id) ? box.id : null, png: box.png } : null);
    const isSheet = Array.isArray(input?.boxes);
    const boxes = (isSheet ? input.boxes.slice(0, 6) : [input]).map(one);
    if (!boxes.length || boxes.includes(null) || new Set(boxes.map(({ part }) => part)).size < boxes.length) return null;
    const known = Object.entries(moves || {}).filter(([kind, id]) => Object.hasOwn(Avatar.MOVES, kind) && Avatar.MOVES[kind].some((move) => move.id === id));
    return { ...(isSheet ? { boxes } : boxes[0]), ...(isSheet && input.isEdit === true && { isEdit: true }), body, isPair: isPair === true, isFlipped: isFlipped === true, moves: Object.fromEntries(known) };
  }

  async function pack(sketch) {
    const plain = new TextEncoder().encode(JSON.stringify(clean(sketch)));
    const small = window.CompressionStream ? await through(plain, new CompressionStream('deflate-raw')).catch(() => plain) : plain;
    const isSmaller = small.length < plain.length;
    const head = new DataView(new ArrayBuffer(HEAD));
    MAGIC.forEach((byte, i) => head.setUint8(i, byte));
    head.setUint8(4, VERSION);
    head.setUint8(5, isSmaller ? 1 : 0);
    head.setUint32(6, checksum(plain));
    return new Blob([head.buffer, isSmaller ? small : plain], { type: 'application/octet-stream' });
  }

  // Is this file a sketch? Its name does not matter
  async function is(file) {
    const bytes = new Uint8Array(await file.slice(0, 4).arrayBuffer());
    return MAGIC.every((byte, i) => bytes[i] === byte);
  }

  // Throws when it is broken; error.isNewer when the file is from a newer version of the site
  async function open(file) {
    if (file.size > MAX_FILE) throw new Error('too big');
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (bytes.length < HEAD || bytes[4] === 0) throw new Error('broken');
    if (bytes[4] > VERSION) throw Object.assign(new Error('newer'), { isNewer: true });
    const rest = bytes.subarray(HEAD);
    const plain = bytes[5] === 1 ? await through(rest, new DecompressionStream('deflate-raw'), MAX_FILE) : rest;
    if (checksum(plain) !== new DataView(bytes.buffer).getUint32(6)) throw new Error('broken');
    const sketch = clean(JSON.parse(new TextDecoder().decode(plain)));
    if (!sketch) throw new Error('no sketch');
    return sketch;
  }

  return { EXTENSION, pack, is, open };
})();
