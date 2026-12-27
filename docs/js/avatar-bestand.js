// The file of an avatar: .mgavatar. Small, our own, and made to grow. Parts that the visitor drew are in it too.
//
//   4 bytes  MGAV
//   1 byte   version. Only goes up when an old site can not read the file at all anymore
//   1 byte   1 = the rest is compressed (deflate-raw), 0 = it is not
//   4 bytes  checksum (CRC-32) of the blocks, so a broken file is noticed
//   blocks   [kind: 1 byte] [length: 4 bytes] [content], see KIND. A kind that this site does not know is skipped, so a new
//            kind does not break anything
//
// It is not a secret: whoever reads this file can read an avatar too. But no other program knows what to do with it.
window.AvatarBestand = (() => {
  const EXTENSION = '.mgavatar';
  const VERSION = 1;
  const MAGIC = [0x4d, 0x47, 0x41, 0x56]; // MGAV
  const HEAD = 10;
  const MAX_FILE = 4e6;
  const MAX_BLOCKS = 16e6; // what is in it, so a small file can not fill the memory

  // These numbers are in the files of visitors: never change or reuse one, only add
  const KIND = {
    name: 1, // text
    skin: 2, // colour
    part: 3, // [part] [1 = with a colour, then 3 bytes] [name of the item]
    move: 4, // text, like walk=run
    odd: 5, // nothing: it being there is enough
    hat: 6, // text
    nature: 7, // text
    drawing: 17, // [id: 8 bytes] [how many parts] [those parts] [length of the body type] [body type, like big] [PNG]
    drawingName: 18, // [id: 8 bytes] [text]
    drawingFingers: 19, // [id: 8 bytes] [how many]
    // 16 was never used
  };
  const PART = { head: 1, torso: 2, rightArm: 3, leftArm: 4, rightLeg: 5, leftLeg: 6 };

  const text = (value) => new TextEncoder().encode(value);
  const read = (bytes) => new TextDecoder().decode(bytes);
  const toBytes = (colour) => [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16));
  const toColour = (bytes) => `#${[...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('')}`;

  function checksum(bytes) {
    let sum = -1;
    for (const byte of bytes) {
      sum ^= byte;
      for (let bit = 0; bit < 8; bit += 1) sum = (sum >>> 1) ^ (sum & 1 ? 0xedb88320 : 0);
    }
    return ~sum >>> 0;
  }

  async function through(bytes, stream, max = Infinity) {
    const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader();
    const pieces = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > max) {
        reader.cancel();
        throw new Error('too big');
      }
      pieces.push(value);
    }
    return new Uint8Array(await new Blob(pieces).arrayBuffer());
  }

  // An avatar as a file
  async function pack(input) {
    const avatar = Avatar.clean(input);
    const blocks = [];
    const add = (kind, content) => {
      const size = new DataView(new ArrayBuffer(4));
      size.setUint32(0, content.length);
      blocks.push(kind, ...new Uint8Array(size.buffer));
      for (const byte of content) blocks.push(byte); // a drawing is too long to push at once
    };
    if (avatar.name) add(KIND.name, text(avatar.name));
    add(KIND.skin, toBytes(avatar.skin));
    for (const part in PART) {
      const { item, color } = avatar.parts[part];
      add(KIND.part, [PART[part], ...(color ? [1, ...toBytes(color)] : [0]), ...text(item)]);
    }
    for (const kind in avatar.moves) add(KIND.move, text(`${kind}=${avatar.moves[kind]}`));
    if (avatar.odd) add(KIND.odd, []);
    if (avatar.hat) add(KIND.hat, text(avatar.hat));
    if (avatar.nature) add(KIND.nature, text(avatar.nature));
    const drawings = new Map(); // the same one can be on two arms
    for (const part in PART) {
      const one = Avatar.drawingOf(avatar, part);
      if (one) drawings.set(one, [...(drawings.get(one) || []), PART[part]]);
    }
    for (const [one, parts] of drawings) {
      const body = text(one.body);
      const id = one.id.match(/../g).map((pair) => parseInt(pair, 16));
      if (one.name) add(KIND.drawingName, [...id, ...text(one.name)]);
      if (one.fingers !== undefined) add(KIND.drawingFingers, [...id, one.fingers]);
      add(KIND.drawing, [...id,
        parts.length, ...parts, body.length, ...body, ...Uint8Array.from(atob(one.png.split(',')[1]), (letter) => letter.charCodeAt(0))]);
    }

    const plain = new Uint8Array(blocks);
    const small = window.CompressionStream ? await through(plain, new CompressionStream('deflate-raw')).catch(() => plain) : plain;
    const isSmaller = small.length < plain.length;
    const head = new DataView(new ArrayBuffer(HEAD));
    MAGIC.forEach((byte, i) => head.setUint8(i, byte));
    head.setUint8(4, VERSION);
    head.setUint8(5, isSmaller ? 1 : 0);
    head.setUint32(6, checksum(plain));
    return new Blob([head.buffer, isSmaller ? small : plain], { type: 'application/octet-stream' });
  }

  // Drawn on a canvas of our own, so only a picture of the right size comes out. Null: not a picture, or there is almost nothing
  // on it. Give no kind when that does not matter
  async function picture(bytes, kind) {
    try {
      const image = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = Avatar.drawings.SIZE;
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      return kind && !Avatar.drawings.isEnough(canvas, kind) ? null : canvas.toDataURL('image/png');
    } catch {
      return null;
    }
  }

  // A file as {avatar, drawings}. Also reads the .json files from before. Throws when it is not an avatar; error.isNewer when the
  // file is from a newer version of the site
  async function open(file) {
    if (file.size > MAX_FILE) throw new Error('too big');
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!MAGIC.every((byte, i) => bytes[i] === byte)) {
      const json = JSON.parse(read(bytes));
      if (!json || typeof json !== 'object' || !json.parts || typeof json.parts !== 'object') throw new Error('no avatar');
      return { avatar: Avatar.clean(json), drawings: [] };
    }
    if (bytes.length < HEAD || bytes[4] === 0) throw new Error('broken');
    if (bytes[4] > VERSION) throw Object.assign(new Error('newer'), { isNewer: true });
    const rest = bytes.subarray(HEAD);
    const blocks = bytes[5] === 1 ? await through(rest, new DecompressionStream('deflate-raw'), MAX_BLOCKS) : rest;
    if (checksum(blocks) !== new DataView(bytes.buffer).getUint32(6)) throw new Error('broken');

    const avatar = { parts: {}, moves: {} };
    const drawings = [];
    const drawn = [];
    const names = new Map();
    const fingers = new Map();
    const view = new DataView(blocks.buffer, blocks.byteOffset, blocks.length);
    for (let at = 0; at < blocks.length;) {
      const kind = blocks[at];
      const size = view.getUint32(at + 1);
      const content = blocks.subarray(at + 5, at + 5 + size);
      at += 5 + size;
      if (kind === KIND.name) avatar.name = read(content);
      else if (kind === KIND.skin) avatar.skin = toColour(content);
      else if (kind === KIND.odd) avatar.odd = true;
      else if (kind === KIND.hat) avatar.hat = read(content);
      else if (kind === KIND.nature) avatar.nature = read(content);
      else if (kind === KIND.drawing) drawn.push(content);
      else if (kind === KIND.drawingName) names.set(toColour(content.subarray(0, 8)).slice(1), read(content.subarray(8)));
      else if (kind === KIND.drawingFingers) fingers.set(toColour(content.subarray(0, 8)).slice(1), content[8]);
      else if (kind === KIND.move) {
        const [which, id] = read(content).split('=');
        avatar.moves[which] = id;
      } else if (kind === KIND.part) {
        const part = Object.keys(PART).find((key) => PART[key] === content[0]);
        const hasColour = content[1] === 1;
        if (part) avatar.parts[part] = { item: read(content.subarray(hasColour ? 5 : 2)), ...(hasColour && { color: toColour(content.subarray(2, 5)) }) };
      }
    }
    for (const content of drawn.slice(0, 6)) {
      const id = toColour(content.subarray(0, 8)).slice(1);
      const at = 9 + content[8];
      const parts = [...content.subarray(9, at)].map((number) => Object.keys(PART).find((key) => PART[key] === number)).filter((part) => avatar.parts[part]);
      const body = read(content.subarray(at + 1, at + 1 + content[at]));
      const png = parts.length && await picture(content.subarray(at + 1 + content[at]), Avatar.drawings.has(id) ? null : Avatar.drawings.KINDS[parts[0]]);
      const one = png && Avatar.drawings.clean({ id, kind: Avatar.drawings.KINDS[parts[0]], body, png, name: names.get(id), fingers: fingers.get(id), changed: Date.now(), isBought: true });
      if (!one) continue; // then that part is an ordinary one
      drawings.push(one);
      for (const part of parts) avatar.parts[part].drawing = id;
    }
    return { avatar: Avatar.clean(avatar), drawings };
  }

  // Just the avatar, for a page that only wants to show it
  async function unpack(file) {
    const { avatar, drawings } = await open(file);
    drawings.forEach(Avatar.drawings.show);
    return avatar;
  }

  return { EXTENSION, pack, open, unpack, checksum, through }; // the last two are for spel-bestand.js and schets-bestand.js too
})();
