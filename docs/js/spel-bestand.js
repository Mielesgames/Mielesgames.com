// The file of a game: .mggame. Made like .mgavatar (avatar-bestand.js), and it uses the same checksum and compression.
//
//   4 bytes  MGGM, or MGGA for a .mgasset: a thing to use again in another game (js/spel-spullen.js). The rest is the same
//   1 byte   version, the same number as in the content: see VERSION in spel-blokken.js
//   1 byte   1 = the rest is compressed (deflate-raw), 0 = it is not
//   4 bytes  checksum (CRC-32) of the content
//   content  the game as JSON: only settings, blocks and wires, see spel-blokken.js. Never code
//
// A file to keep is not compressed: when something in it breaks, spel-herstel.js still gets nearly everything out. One to send is.
window.SpelBestand = (() => {
  const EXTENSION = '.mggame';
  const ASSET = '.mgasset';
  const MAGIC = { [EXTENSION]: [0x4d, 0x47, 0x47, 0x4d], [ASSET]: [0x4d, 0x47, 0x47, 0x41] }; // MGGM and MGGA
  const HEAD = 10;
  const MAX_FILE = 1e6;
  const MAX_CONTENT = 4e6; // what is in it, so a small file can not fill the memory
  const { checksum, through } = window.AvatarBestand;

  const MAX_LOOSE = 5e5;
  async function pack(input, isToKeep = false, extension = EXTENSION) {
    const { wires, blocks, songs, pics, ...settings } = Blokken.clean(input);
    const content = new TextEncoder().encode(JSON.stringify({ ...settings, wires, blocks, songs, pics })); // the end breaks off first: that is the least needed
    const isSmall = typeof CompressionStream === 'function' && !(isToKeep && content.length < MAX_LOOSE);
    const rest = isSmall ? await through(content, new CompressionStream('deflate-raw')) : content;
    const file = new Uint8Array(HEAD + rest.length);
    file.set([...MAGIC[extension], Blokken.VERSION, isSmall ? 1 : 0]);
    new DataView(file.buffer).setUint32(6, checksum(content));
    file.set(rest, HEAD);
    return new Blob([file], { type: 'application/octet-stream' });
  }

  // Throws when it is not a game, or a broken one. 'other': a thing where a game should be, or the other way around
  async function open(file, extension = EXTENSION) {
    if (file.size > MAX_FILE) throw new Error('too big');
    const bytes = new Uint8Array(await file.arrayBuffer());
    const isKind = (one) => MAGIC[one].every((byte, i) => bytes[i] === byte);
    if (bytes.length > HEAD && isKind(extension === ASSET ? EXTENSION : ASSET)) throw new Error('other');
    if (bytes.length <= HEAD || !isKind(extension)) throw new Error('no game');
    if (bytes[4] > Blokken.VERSION) throw new Error('newer');
    const rest = bytes.slice(HEAD);
    if (!bytes[5] && rest.length > MAX_CONTENT) throw new Error('too big');
    const content = bytes[5] ? await through(rest, new DecompressionStream('deflate-raw'), MAX_CONTENT)
      .catch((problem) => { throw problem.message === 'too big' ? problem : new Error('broken'); }) : rest;
    if (checksum(content) !== new DataView(bytes.buffer).getUint32(6)) throw new Error('broken');
    return Blokken.read(JSON.parse(new TextDecoder().decode(content)));
  }

  return { EXTENSION, ASSET, pack, open };
})();
