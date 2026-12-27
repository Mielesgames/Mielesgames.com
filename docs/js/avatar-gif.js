// An avatar that moves, as a .gif, and the window in the fitting room to save it.
//
//   AvatarGif.open({avatar, parts, name, file})   parts: from Avatar.layers(). file: also a button for this, {label, save}
//   const blob = await AvatarGif.make({avatar, parts, kinds: ['walk']}, (part) => …)      part: how far it is, 0 to 1
//   AvatarGif.small({size, high, colours: [[r, g, b], …], frames: [dots, …], delay})   a square gif of a drawing, see js/spel-plaatjes.js.
//     dots: a Uint8Array with a number for every dot: 0 is see-through, and 1 the first colour. delay: hundredths of a second
//
// The background is see-through. A gif has 256 colours at most: one is see-through, the others are the ones used most.
window.AvatarGif = (() => {
  const SIZE = 320;
  const DELAY = 5; // hundredths of a second for every frame: 20 frames per second
  const both = (nl, en) => `<span lang="nl">${nl}</span><span lang="en">${en}</span>`;
  const isDutch = () => document.documentElement.lang !== 'en';
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // In the middle, with room for a jump or a fall. Together they all have the same size
  function paint(canvas, { avatar, parts, kinds, line }, seconds) {
    const [kind, at] = line.at(seconds);
    const isSmall = kinds.length > 1 || kind === 'jump' || kind === 'attack';
    Bewegen.paint(canvas, parts, Bewegen.pose(avatar, kind, at), isSmall ? 0.84 : 0.95, 1, SIZE / 2, SIZE * 0.93);
  }

  // The dots of one frame as numbers of colours, packed the way a gif does (LZW)
  const table = new Int32Array(4096 * 256); // which code comes after a code and a colour, with the round it is from
  let round = 0;
  function pack(dots, out) {
    const block = [];
    let bits = 0;
    let count = 0;
    let size = 9;
    let next = 258;
    const write = (code) => {
      bits |= code << count;
      count += size;
      while (count >= 8) {
        block.push(bits & 255);
        bits >>>= 8;
        count -= 8;
        if (block.length === 255) { out.push(255, ...block); block.length = 0; }
      }
    };
    const clear = () => {
      write(256);
      round = round > 500000 ? table.fill(0) && 1 : round + 1;
      size = 9;
      next = 258;
    };
    clear();
    let last = dots[0];
    for (let i = 1; i < dots.length; i += 1) {
      const key = last * 256 + dots[i];
      if (table[key] >>> 12 === round) {
        last = table[key] & 4095;
        continue;
      }
      write(last);
      if (next < 4096) {
        table[key] = round * 4096 + next;
        if (next === 1 << size) size += 1;
        next += 1;
      } else clear();
      last = dots[i];
    }
    write(last);
    write(257);
    if (count) block.push(bits & 255);
    if (block.length) out.push(block.length, ...block);
    out.push(0);
  }

  const two = (number) => [number & 255, number >> 8];
  function begin(size, colours, high = size) {
    const letters = (text) => [...text].map((letter) => letter.charCodeAt(0));
    const palette = new Uint8Array(768);
    colours.forEach((colour, i) => palette.set(colour, (i + 1) * 3));
    return [
      new Uint8Array([...letters('GIF89a'), ...two(size), ...two(high), 0xf7, 0, 0, ...palette]),
      new Uint8Array([0x21, 0xff, 11, ...letters('NETSCAPE2.0'), 3, 1, 0, 0, 0]), // again and again
    ];
  }
  function small({ size, high = size, colours, frames, delay }) {
    const pieces = begin(size, colours, high);
    for (const dots of frames) {
      const out = [0x21, 0xf9, 4, 9, ...two(delay), 0, 0, 0x2c, 0, 0, 0, 0, ...two(size), ...two(high), 0, 8];
      pack(dots, out);
      pieces.push(Uint8Array.from(out));
    }
    return new Blob([...pieces, new Uint8Array([0x3b])], { type: 'image/gif' });
  }

  async function make({ avatar, parts, kinds }, progress = () => {}) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const line = Bewegen.after(kinds);
    const total = Math.max(1, Math.round((line.length * 100) / DELAY));
    const dotsOf = (i) => {
      paint(canvas, { avatar, parts, kinds, line }, (i * DELAY) / 100);
      return ctx.getImageData(0, 0, SIZE, SIZE).data;
    };
    let rested = performance.now();
    const rest = async (part) => { // so the page does not freeze
      if (performance.now() - rested < 40) return;
      progress(part);
      await new Promise((resolve) => { setTimeout(resolve); });
      rested = performance.now();
    };
    const bucket = (data, i) => ((data[i] >> 3) << 10) | ((data[i + 1] >> 3) << 5) | (data[i + 2] >> 3);

    // Which colours are there? A part of the frames is enough to know
    const often = new Float64Array(32768);
    const sums = new Float64Array(32768 * 3);
    const every = Math.ceil(total / 40);
    for (let i = 0; i < total; i += every) {
      const data = dotsOf(i);
      for (let at = 0; at < data.length; at += 4) {
        if (data[at + 3] < 128) continue;
        const b = bucket(data, at);
        often[b] += 1;
        for (let c = 0; c < 3; c += 1) sums[b * 3 + c] += data[at + c];
      }
      await rest((i / total) * 0.15);
    }
    const colours = [...often.keys()].filter((b) => often[b]).sort((a, b) => often[b] - often[a]).slice(0, 255).map((b) => [0, 1, 2].map((c) => Math.round(sums[b * 3 + c] / often[b])));
    const numbers = new Uint8Array(32768); // 0: not looked up yet
    const numberOf = (data, at) => {
      const b = bucket(data, at);
      if (!numbers[b]) {
        let best = Infinity;
        colours.forEach(([red, green, blue], i) => {
          const far = (red - data[at]) ** 2 + (green - data[at + 1]) ** 2 + (blue - data[at + 2]) ** 2;
          if (far < best) { best = far; numbers[b] = i + 1; }
        });
      }
      return numbers[b];
    };

    const pieces = begin(SIZE, colours);
    for (let i = 0; i < total; i += 1) {
      const data = dotsOf(i);
      let [left, top, right, bottom] = [SIZE, SIZE, -1, -1]; // only the piece with something in it
      for (let y = 0; y < SIZE; y += 1) {
        for (let x = 0; x < SIZE; x += 1) {
          if (data[(y * SIZE + x) * 4 + 3] < 128) continue;
          left = Math.min(left, x);
          right = Math.max(right, x);
          top = Math.min(top, y);
          bottom = y;
        }
      }
      if (right < 0) [left, top, right, bottom] = [0, 0, 0, 0];
      const wide = right - left + 1;
      const high = bottom - top + 1;
      const dots = new Uint8Array(wide * high);
      for (let y = 0; y < high; y += 1) {
        for (let x = 0; x < wide; x += 1) {
          const at = ((y + top) * SIZE + x + left) * 4;
          if (data[at + 3] >= 128) dots[y * wide + x] = numberOf(data, at);
        }
      }
      const out = [0x21, 0xf9, 4, 9, ...two(DELAY), 0, 0, 0x2c, ...two(left), ...two(top), ...two(wide), ...two(high), 0, 8]; // 9: wipe this frame before the next one
      pack(dots, out);
      pieces.push(Uint8Array.from(out));
      await rest(0.15 + (i / total) * 0.85);
    }
    pieces.push(new Uint8Array([0x3b]));
    return new Blob(pieces, { type: 'image/gif' });
  }

  function save(blob, name) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  // ---------- the window ----------
  function open({ avatar, parts, name, file = null }) {
    const all = Object.keys(Bewegen.KINDS);
    const text = (words) => words[isDutch() ? 0 : 1];
    const box = document.createElement('dialog');
    box.className = 'window gif-window';
    box.setAttribute('aria-labelledby', 'gif-title');
    box.innerHTML = `
      <div class="window-title">
        <h2 id="gif-title">${file ? both('Downloaden', 'Download') : both('Gif maken', 'Make a gif')}</h2>
        <button type="button" class="window-close" value="close">${both('Sluiten', 'Close')}</button>
      </div>
      <canvas width="${SIZE}" height="${SIZE}" aria-hidden="true"></canvas>
      <label>${both('Beweging', 'Move')}<select>
        <option value="">${text(['Alles achter elkaar', 'All of them in a row'])}</option>
        ${all.map((kind) => `<option value="${kind}">${text(Bewegen.KINDS[kind])}: ${text(Avatar.MOVES[kind].find(({ id }) => id === avatar.moves[kind]).name)}</option>`).join('')}
      </select></label>
      <button type="button" class="pixel-button" value="gif">${both('Gif downloaden', 'Download the gif')}</button>
      ${file ? `<button type="button" class="pixel-button gold" value="file">${file.label}</button>` : ''}
      <p class="status" role="status"></p>`;
    const canvas = box.querySelector('canvas');
    const select = box.querySelector('select');
    const status = box.querySelector('.status');
    let start = performance.now();
    let what = null;
    const choose = () => {
      const kinds = select.value ? [select.value] : all;
      what = { avatar, parts, kinds, line: Bewegen.after(kinds) };
      start = performance.now();
    };
    choose();
    select.addEventListener('change', choose);
    box.addEventListener('click', async (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.value === 'close') return box.close();
      button.disabled = select.disabled = true;
      try {
        if (button.value === 'file') status.innerHTML = await file.save();
        else {
          const kind = select.value;
          const blob = await make(what, (part) => { status.innerHTML = both(`Bezig: ${Math.round(part * 100)}%`, `Working: ${Math.round(part * 100)}%`); });
          if (!box.isConnected) return; // closed meanwhile
          save(blob, `${name}${kind ? `-${kind}` : ''}.gif`);
          status.innerHTML = both('De gif staat in je downloads.', 'The gif is in your downloads.');
        }
      } catch {
        status.innerHTML = both('Dat lukte niet. Probeer het nog eens.', 'That did not work. Try again.');
      }
      button.disabled = select.disabled = false;
    });
    box.addEventListener('close', () => box.remove());
    document.body.append(box);
    box.showModal();
    (function show() {
      if (!box.isConnected) return;
      requestAnimationFrame(show);
      paint(canvas, what, isCalm ? 0.4 : Math.max(0, performance.now() - start) / 1000);
    })();
  }

  return { open, make, small, save };
})();
