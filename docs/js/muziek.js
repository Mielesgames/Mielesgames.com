// Music and sounds that a visitor made, for the games on /spel. Everything is made by the browser itself: there are no sound
// files, so a song is only a few numbers in the .mggame. The window to make them is in spel-muziek.js.
//
//   music   { id, name, kind: 'music', loud, tempo, bars, scale, root, layers: { beep: [[step, pitch, length], …], … } }
//           16 steps in a bar. pitch: 60 is the middle C, and one more is the next key of a piano. For drums: the row in DRUMS
//   effect  { id, name, kind: 'effect', loud, shape, from, to, long, wobble, hop }
//
//   Muziek.wake()                      // after a click: before that a browser does not allow sound
//   const one = Muziek.play(song, { loop: true });  one.stop();  one.update(song);  one.step()
//   Muziek.hold(true)                  // everything waits, until hold(false)
//   Muziek.clean(list)                 // safe and complete, also from a file of somebody else
window.Muziek = (() => {
  const LAYERS = {
    beep: { name: ['Piep', 'Beep'], color: '#c4cd26' },
    flute: { name: ['Fluit', 'Flute'], color: '#6fd0ff' },
    bell: { name: ['Bel', 'Bell'], color: '#ffd84a' },
    string: { name: ['Snaar', 'String'], color: '#ff9b5e' },
    bass: { name: ['Bas', 'Bass'], color: '#b18cff' },
    drums: { name: ['Drums', 'Drums'], color: '#ff7d9c' },
  };
  const DRUMS = [['Boem', 'Kick'], ['Tik', 'Snare'], ['Klap', 'Clap'], ['Tss', 'Hat'], ['Tsss', 'Open hat'], ['Tom laag', 'Low tom'], ['Tom hoog', 'High tom'], ['Bekken', 'Crash']];
  const SCALES = {
    easy: { name: ['Makkelijk: klinkt altijd goed', 'Easy: always sounds good'], notes: [0, 2, 4, 7, 9] },
    major: { name: ['Vrolijk', 'Happy'], notes: [0, 2, 4, 5, 7, 9, 11] },
    minor: { name: ['Spannend', 'Tense'], notes: [0, 2, 3, 5, 7, 8, 10] },
    all: { name: ['Alle noten', 'All notes'], notes: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
  };
  const SHAPES = { square: ['Piep', 'Beep'], sine: ['Zacht', 'Soft'], sawtooth: ['Scherp', 'Sharp'], triangle: ['Hol', 'Hollow'], noise: ['Ruis', 'Noise'] };
  const EFFECT = { from: [24, 108], to: [24, 108], long: [0.05, 2], wobble: [0, 100], hop: [0, 24] };
  const LOW = 48;
  const HIGH = 84;
  const BAR = 16;
  const BARS = [1, 2, 4, 8];
  const MAX = { songs: 20, notes: 600 };

  // ---------- safe and complete ----------
  const number = (value, min, max, standard) => (typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : standard);
  const oneOf = (list, value) => (typeof value === 'string' && Object.hasOwn(list, value) ? value : Object.keys(list)[0]);
  function cleanSong(one) {
    const song = { id: one.id, name: (typeof one.name === 'string' ? one.name : '').replace(/\p{Cc}/gu, ' ').slice(0, 40), kind: one.kind === 'effect' ? 'effect' : 'music', loud: number(one.loud, 0, 100, 70) };
    if (song.kind === 'effect') {
      song.shape = oneOf(SHAPES, one.shape);
      for (const [key, standard] of Object.entries({ from: 60, to: 72, long: 0.3, wobble: 0, hop: 0 })) song[key] = number(one[key], ...EFFECT[key], standard);
      return song;
    }
    song.tempo = Math.round(number(one.tempo, 50, 220, 110));
    song.bars = BARS.includes(one.bars) ? one.bars : 2;
    song.scale = oneOf(SCALES, one.scale);
    song.root = Math.round(number(one.root, 0, 11, 0));
    song.layers = {};
    for (const layer of Object.keys(LAYERS)) {
      const isDrums = layer === 'drums';
      const seen = new Set();
      song.layers[layer] = (Array.isArray(one.layers?.[layer]) ? one.layers[layer] : []).slice(0, MAX.notes).filter((note) => {
        if (!Array.isArray(note) || !note.slice(0, 3).every(Number.isInteger)) return false;
        const [step, pitch, long] = note;
        const isGood = step >= 0 && step < 8 * BAR && long >= 1 && long <= 8 * BAR && (isDrums ? pitch >= 0 && pitch < DRUMS.length : pitch >= LOW && pitch <= HIGH) && !seen.has(`${step} ${pitch}`);
        seen.add(`${step} ${pitch}`);
        return isGood;
      }).map(([step, pitch, long]) => [step, pitch, long]);
    }
    return song;
  }
  function clean(list) {
    const ids = new Set();
    return (Array.isArray(list) ? list : []).slice(0, MAX.songs).filter((one) => {
      const isGood = one && typeof one === 'object' && Number.isInteger(one.id) && one.id > 0 && one.id < 10000 && !ids.has(one.id);
      if (isGood) ids.add(one.id);
      return isGood;
    }).map(cleanSong);
  }

  // ---------- making sound ----------
  const pitchOf = (note) => 440 * 2 ** ((note - 69) / 12);
  const noises = new WeakMap(); // for every audio context: two seconds of noise
  function noise(ctx) {
    if (!noises.has(ctx)) {
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      noises.set(ctx, buffer);
    }
    const source = ctx.createBufferSource();
    source.buffer = noises.get(ctx);
    source.loop = true;
    return source;
  }
  // A gain that goes up fast, stays at a level while the note is held, and dies out
  function envelope(ctx, out, at, long, loud, { attack = 0.005, level = 0.6, fall = 0.12, end = 0.08 } = {}) {
    const gain = ctx.createGain();
    const { gain: value } = gain;
    value.setValueAtTime(0.0001, at);
    value.linearRampToValueAtTime(loud, at + attack);
    value.exponentialRampToValueAtTime(Math.max(0.0001, loud * level), at + Math.max(attack + 0.01, Math.min(long, attack + fall)));
    if (long > attack + fall) value.setValueAtTime(Math.max(0.0001, loud * level), at + long);
    value.exponentialRampToValueAtTime(0.0001, at + Math.max(long, attack + 0.02) + end);
    gain.connect(out);
    return gain;
  }
  function tone(ctx, out, type, from, at, long, to = from) {
    const one = ctx.createOscillator();
    one.type = type;
    one.frequency.setValueAtTime(from, at);
    if (to !== from) one.frequency.exponentialRampToValueAtTime(to, at + long);
    one.connect(out);
    one.start(at);
    one.stop(at + long + 0.3);
    return one;
  }
  function hiss(ctx, out, at, long, loud, type, frequency) {
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(loud, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + long);
    const source = noise(ctx);
    source.connect(filter).connect(gain).connect(out);
    source.start(at, Math.random());
    source.stop(at + long + 0.02);
  }
  function thump(ctx, out, at, long, loud, from, to) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(loud, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + long);
    gain.connect(out);
    tone(ctx, gain, 'sine', from, at, long, to);
  }
  const DRUM = [
    (c, o, at) => thump(c, o, at, 0.22, 0.6, 150, 45),
    (c, o, at) => { hiss(c, o, at, 0.16, 0.22, 'bandpass', 1900); thump(c, o, at, 0.09, 0.2, 220, 150); },
    (c, o, at) => { for (const wait of [0, 0.012, 0.026]) hiss(c, o, at + wait, wait ? 0.12 : 0.03, 0.2, 'bandpass', 1300); },
    (c, o, at) => hiss(c, o, at, 0.045, 0.12, 'highpass', 7500),
    (c, o, at) => hiss(c, o, at, 0.26, 0.1, 'highpass', 7000),
    (c, o, at) => thump(c, o, at, 0.28, 0.4, 120, 70),
    (c, o, at) => thump(c, o, at, 0.22, 0.36, 210, 130),
    (c, o, at) => hiss(c, o, at, 0.9, 0.13, 'highpass', 4500),
  ];
  const VOICE = {
    beep: (c, o, f, at, long) => tone(c, envelope(c, o, at, long, 0.075), 'square', f, at, long),
    flute(c, o, f, at, long) {
      const gain = envelope(c, o, at, long, 0.17, { attack: 0.035, level: 0.8, end: 0.12 });
      tone(c, gain, 'triangle', f, at, long);
    },
    bell(c, o, f, at) {
      tone(c, envelope(c, o, at, 0.05, 0.15, { attack: 0.002, end: 0.9 }), 'sine', f, at, 0.95);
      tone(c, envelope(c, o, at, 0.03, 0.05, { attack: 0.002, end: 0.3 }), 'sine', f * 3, at, 0.35);
    },
    string(c, o, f, at, long) {
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(9000, f * 9), at);
      filter.frequency.exponentialRampToValueAtTime(f * 2, at + 0.35);
      filter.connect(envelope(c, o, at, long, 0.13, { level: 0.35, fall: 0.3, end: 0.15 }));
      tone(c, filter, 'sawtooth', f, at, long);
    },
    bass: (c, o, f, at, long) => tone(c, envelope(c, o, at, long, 0.3, { level: 0.7 }), 'triangle', f / 4, at, long), // two octaves lower than it is drawn
  };
  function note(c, out, layer, pitch, at, long) {
    if (layer === 'drums') DRUM[pitch](c, out, at);
    else VOICE[layer](c, out, pitchOf(pitch), at, long);
  }
  // How long it takes, in seconds
  function effect(c, out, { shape, from, to, long, wobble, hop }, at) {
    const gain = envelope(c, out, at, long * 0.6, shape === 'noise' ? 0.4 : shape === 'square' || shape === 'sawtooth' ? 0.12 : 0.28, { level: 0.75, fall: long * 0.3, end: long * 0.4 });
    let source;
    let value;
    if (shape === 'noise') { // here the pitch is what is left of the noise
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      source = noise(c);
      source.connect(filter).connect(gain);
      value = filter.frequency;
    } else {
      source = c.createOscillator();
      source.type = shape;
      source.connect(gain);
      value = source.frequency;
    }
    const by = shape === 'noise' ? 4 : 1;
    value.setValueAtTime(pitchOf(from) * by, at);
    if (hop) { // up in one go, like a coin
      const half = at + Math.min(0.09, long * 0.4);
      value.setValueAtTime(pitchOf(from + hop) * by, half);
      value.exponentialRampToValueAtTime(pitchOf(to + hop) * by, at + long);
    } else value.exponentialRampToValueAtTime(pitchOf(to) * by, at + long);
    if (wobble && source.detune) {
      const shake = c.createOscillator();
      const size = c.createGain();
      shake.frequency.value = 5 + wobble / 8;
      size.gain.value = wobble * 6;
      shake.connect(size).connect(source.detune);
      shake.start(at);
      shake.stop(at + long + 0.1);
    }
    source.start(at);
    source.stop(at + long + 0.1);
    return long + 0.1;
  }

  // ---------- playing ----------
  let ctx = null;
  let master = null;
  let isMuted = false;
  const players = new Set();
  function wake() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const limit = ctx.createDynamicsCompressor(); // many notes at once do not crackle
      master = ctx.createGain();
      master.gain.value = isMuted ? 0 : 1;
      master.connect(limit).connect(ctx.destination);
    }
    ctx.resume();
    return ctx;
  }
  const hold = (isHeld) => { if (ctx) isHeld ? ctx.suspend() : ctx.resume(); };
  function mute(value) { isMuted = value; if (master) master.gain.value = value ? 0 : 1; }
  const stepTime = ({ tempo }) => 60 / tempo / 4;
  // Every step of the song: which notes begin there
  function steps(song) {
    const all = Array.from({ length: song.bars * BAR }, () => []);
    for (const [layer, notes] of Object.entries(song.layers)) for (const [step, pitch, long] of notes) all[step]?.push([layer, pitch, long]);
    return all;
  }
  const volume = ({ loud }) => (loud / 70) ** 1.5;

  function play(song, { loop = false } = {}) {
    if (!ctx) return null;
    const isEffect = song.kind === 'effect';
    if (isEffect && [...players].filter((one) => one.id === song.id).length > 5) return null; // twenty coins at once
    const out = ctx.createGain();
    out.gain.value = volume(song);
    out.connect(master);
    let timer = 0;
    let all = isEffect ? null : steps(song);
    let next = 0; // the step that comes
    let at = ctx.currentTime + 0.03;
    const started = [];  // [step, time] of what you hear about now
    const me = {
      id: song.id,
      stop() {
        if (!players.delete(me)) return;
        clearInterval(timer);
        out.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
        setTimeout(() => out.disconnect(), 400);
      },
      update(to) { song = to; all = steps(to); out.gain.value = volume(to); if (next >= all.length) next = 0; },
      step() { while (started.length > 1 && started[1][1] <= ctx.currentTime) started.shift(); return started[0]?.[0] ?? 0; },
      isPlaying: () => players.has(me),
    };
    players.add(me);
    if (isEffect) {
      const again = () => { while (at < ctx.currentTime + 0.2) at += effect(ctx, out, song, at) - (loop ? 0.1 : 0); };
      if (loop) { again(); timer = setInterval(again, 60); } else {
        const long = effect(ctx, out, song, at);
        const end = at + long;
        timer = setInterval(() => { if (ctx.currentTime > end) me.stop(); }, 100);
      }
      return me;
    }
    const more = () => { // a little ahead, because a timer is not precise
      if (ctx.currentTime > at + 0.5) at = ctx.currentTime + 0.05; // the browser was busy
      while (at < ctx.currentTime + 0.25) {
        if (next >= all.length) {
          if (!loop) { if (ctx.currentTime > at + 0.6) me.stop(); return; }
          next = 0;
        }
        for (const [layer, pitch, long] of all[next]) note(ctx, out, layer, pitch, at, long * stepTime(song) * 0.95);
        started.push([next, at]);
        next += 1;
        at += stepTime(song);
      }
    };
    more();
    timer = setInterval(more, 60);
    return me;
  }
  const stopAll = () => { for (const one of [...players]) one.stop(); };
  // One note, to hear what you place
  function taste(layer, pitch, song) {
    wake();
    const out = ctx.createGain();
    out.gain.value = volume(song);
    out.connect(master);
    note(ctx, out, layer, pitch, ctx.currentTime + 0.01, 0.2);
    setTimeout(() => out.disconnect(), 1500);
  }
  // The whole song at once, without playing it
  function render(song) {
    const seconds = song.kind === 'effect' ? song.long + 0.3 : song.bars * BAR * stepTime(song) + 1;
    const offline = new OfflineAudioContext(1, Math.ceil(seconds * 22050), 22050);
    const out = offline.createGain();
    out.gain.value = volume(song);
    out.connect(offline.destination);
    if (song.kind === 'effect') effect(offline, out, song, 0);
    else steps(song).forEach((notes, i) => { for (const [layer, pitch, long] of notes) note(offline, out, layer, pitch, i * stepTime(song), long * stepTime(song) * 0.95); });
    return offline.startRendering();
  }

  // ---------- a surprise ----------
  // A song that fits together: chords, a bass below it, a melody that comes back, and drums
  const MOODS = {
    happy: { name: ['Vrolijk', 'Happy'], scale: 'major', tempo: [120, 150], chords: [[0, 4, 5, 3], [0, 3, 4, 3], [0, 5, 3, 4]], lead: 'beep', bass: [0, 6, 8, 14], kick: [0, 8], snare: [4, 12], hat: [2, 6, 10, 14], busy: 0.62 },
    tense: { name: ['Spannend', 'Tense'], scale: 'minor', tempo: [100, 135], chords: [[0, 0, 5, 4], [0, 5, 6, 4], [0, 3, 0, 4]], lead: 'string', bass: [0, 2, 4, 6, 8, 10, 12, 14], kick: [0, 6, 8], snare: [12], hat: [0, 4, 8, 12], busy: 0.45 },
    calm: { name: ['Rustig', 'Calm'], scale: 'major', tempo: [70, 90], chords: [[0, 3, 0, 4], [0, 5, 3, 4], [3, 0, 4, 0]], lead: 'flute', bass: [0, 8], kick: [], snare: [], hat: [], busy: 0.35 },
  };
  function compose(mood, random = Math.random) {
    const pick = (list) => list[Math.floor(random() * list.length)];
    const { scale, tempo, chords, lead, bass, kick, snare, hat, busy } = MOODS[mood];
    const root = Math.floor(random() * 8);
    const { notes } = SCALES[scale];
    const pitch = (degree, octave) => 12 * (octave + Math.floor(degree / 7)) + root + notes[((degree % 7) + 7) % 7];
    const fits = (one) => { while (one > HIGH) one -= 12; while (one < LOW) one += 12; return one; };
    const layers = Object.fromEntries(Object.keys(LAYERS).map((key) => [key, []]));
    const chosen = pick(chords);
    // When the melody has a note: one rhythm for bar 1 and 3, another for 2 and 4
    const rhythm = () => { const list = [0]; for (let at = 2; at < BAR; at += 2) if (random() < (at % 4 ? busy : busy + 0.25)) list.push(at); return list; };
    const rhythms = [rhythm(), rhythm()];
    const steps_ = [0, 1].map(() => Array.from({ length: 8 }, () => pick([-1, -1, 0, 1, 1, 2]))); // how the melody goes on, so it comes back
    chosen.forEach((chord, bar) => {
      const from = bar * BAR;
      for (const at of bass) layers.bass.push([from + at, fits(pitch(chord, 4) + (at === 14 && random() < 0.5 ? 12 : 0)), mood === 'calm' ? 7 : 2]);
      const beats = rhythms[bar % 2];
      let degree = chord + pick([0, 2, 4]);
      beats.forEach((at, i) => {
        const end = beats[i + 1] ?? BAR;
        if (i) degree += steps_[bar % 2][i];
        if (at % 8 === 0 && ![0, 2, 4].includes((((degree - chord) % 7) + 7) % 7)) degree += 1; // on the beat a note of the chord
        if (bar === 3 && i === beats.length - 1) degree = 7; // it comes home
        layers[lead].push([from + at, fits(pitch(degree, 5)), Math.max(1, Math.min(end - at, mood === 'calm' ? 6 : 3))]);
      });
      if (mood !== 'tense') [0, 2, 4, 2].forEach((up, i) => layers.bell.push([from + i * 4 + (mood === 'calm' ? 2 : 0), fits(pitch(chord + up, 5)), 2]));
      for (const [row, list] of [[0, kick], [1, snare], [3, hat]]) for (const at of list) layers.drums.push([from + at, row, 1]);
      if (bar === 3 && kick.length) for (const [at, row] of [[13, 6], [14, 6], [15, 5]]) layers.drums.push([from + at, row, 1]);
    });
    return { kind: 'music', loud: 60, tempo: Math.round(tempo[0] + random() * (tempo[1] - tempo[0])), bars: 4, scale, root, layers };
  }
  const EFFECTS = {
    coin: { name: ['Munt', 'Coin'], shape: 'square', from: 83, to: 83, long: 0.35, hop: 5 },
    jump: { name: ['Sprong', 'Jump'], shape: 'square', from: 60, to: 79, long: 0.18 },
    laser: { name: ['Laser', 'Laser'], shape: 'sawtooth', from: 98, to: 50, long: 0.22 },
    boom: { name: ['Knal', 'Bang'], shape: 'noise', from: 72, to: 30, long: 0.7 },
    drop: { name: ['Druppel', 'Drop'], shape: 'sine', from: 64, to: 88, long: 0.12 },
    quack: { name: ['Kwaak', 'Quack'], shape: 'sawtooth', from: 62, to: 55, long: 0.2, wobble: 45 },
    ghost: { name: ['Spook', 'Ghost'], shape: 'sine', from: 74, to: 62, long: 1.4, wobble: 25 },
    win: { name: ['Gelukt', 'Success'], shape: 'triangle', from: 72, to: 84, long: 0.6, hop: 7 },
  };
  function invent(random = Math.random) {
    const [low, high] = [36 + random() * 30, 60 + random() * 40];
    const isUp = random() < 0.5;
    return { shape: Object.keys(SHAPES)[Math.floor(random() * 5)], from: Math.round(isUp ? low : high), to: Math.round(isUp ? high : low), long: Math.round((0.08 + random() ** 2 * 0.9) * 100) / 100, wobble: random() < 0.35 ? Math.round(random() * 80) : 0, hop: random() < 0.3 ? 3 + Math.floor(random() * 10) : 0 };
  }

  return { LAYERS, DRUMS, SCALES, SHAPES, EFFECT, EFFECTS, MOODS, BAR, BARS, LOW, HIGH, MAX, clean, cleanSong, wake, hold, mute, play, stopAll, taste, render, compose, invent };
})();
